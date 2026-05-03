import { Mutex } from 'async-mutex';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import type {
  Repo,
  UsersRepo,
  ProjectsRepo,
  MessagesRepo,
  MemoryRepo,
  SafetyEventsRepo,
} from './repo.js';
import type {
  Memory,
  Message,
  Project,
  SafetyEvent,
  User,
} from './types.js';

const fileLocks = new Map<string, Mutex>();

function lockFor(file: string): Mutex {
  let m = fileLocks.get(file);
  if (!m) {
    m = new Mutex();
    fileLocks.set(file, m);
  }
  return m;
}

async function readJson<T>(file: string, fallback: T): Promise<T> {
  try {
    const buf = await fs.readFile(file, 'utf8');
    if (!buf.trim()) return fallback;
    return JSON.parse(buf) as T;
  } catch (err: any) {
    if (err.code === 'ENOENT') return fallback;
    throw err;
  }
}

async function writeJsonAtomic(file: string, data: unknown): Promise<void> {
  await fs.mkdir(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(data, null, 2), 'utf8');
  await fs.rename(tmp, file);
}

async function withFile<T, R>(
  file: string,
  fallback: T,
  fn: (data: T) => Promise<{ data: T; result: R } | { data?: undefined; result: R }>
): Promise<R> {
  return lockFor(file).runExclusive(async () => {
    const data = await readJson<T>(file, fallback);
    const out = await fn(data);
    if (out.data !== undefined) {
      await writeJsonAtomic(file, out.data);
    }
    return out.result;
  });
}

export function createJsonRepo(dataDir: string): Repo {
  const usersFile = path.join(dataDir, 'users.json');
  const projectsFile = path.join(dataDir, 'projects.json');
  const messagesFile = path.join(dataDir, 'messages.json');
  const memoriesFile = path.join(dataDir, 'memories.json');
  const safetyFile = path.join(dataDir, 'safety_events.json');

  const users: UsersRepo = {
    async list() {
      return readJson<User[]>(usersFile, []);
    },
    async findById(id) {
      const all = await readJson<User[]>(usersFile, []);
      return all.find((u) => u.id === id) ?? null;
    },
    async findByUsername(username) {
      const all = await readJson<User[]>(usersFile, []);
      const lower = username.toLowerCase();
      return all.find((u) => u.username.toLowerCase() === lower) ?? null;
    },
    async create(user) {
      return withFile<User[], User>(usersFile, [], async (list) => {
        if (list.some((u) => u.username.toLowerCase() === user.username.toLowerCase())) {
          throw new Error('USERNAME_TAKEN');
        }
        const next = [...list, user];
        return { data: next, result: user };
      });
    },
    async update(id, patch) {
      return withFile<User[], User>(usersFile, [], async (list) => {
        const idx = list.findIndex((u) => u.id === id);
        if (idx === -1) throw new Error('USER_NOT_FOUND');
        const updated: User = { ...list[idx], ...patch, id: list[idx].id };
        const next = [...list];
        next[idx] = updated;
        return { data: next, result: updated };
      });
    },
  };

  const projects: ProjectsRepo = {
    async listByUser(userId) {
      const all = await readJson<Project[]>(projectsFile, []);
      return all
        .filter((p) => p.userId === userId)
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    },
    async findById(id) {
      const all = await readJson<Project[]>(projectsFile, []);
      return all.find((p) => p.id === id) ?? null;
    },
    async create(project) {
      return withFile<Project[], Project>(projectsFile, [], async (list) => {
        const next = [...list, project];
        return { data: next, result: project };
      });
    },
    async update(id, patch) {
      return withFile<Project[], Project>(projectsFile, [], async (list) => {
        const idx = list.findIndex((p) => p.id === id);
        if (idx === -1) throw new Error('PROJECT_NOT_FOUND');
        const updated: Project = {
          ...list[idx],
          ...patch,
          id: list[idx].id,
          updatedAt: new Date().toISOString(),
        };
        const next = [...list];
        next[idx] = updated;
        return { data: next, result: updated };
      });
    },
    async delete(id) {
      await withFile<Project[], void>(projectsFile, [], async (list) => {
        const next = list.filter((p) => p.id !== id);
        return { data: next, result: undefined };
      });
    },
  };

  const messages: MessagesRepo = {
    async listByProject(projectId) {
      const all = await readJson<Message[]>(messagesFile, []);
      return all
        .filter((m) => m.projectId === projectId)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    },
    async append(message) {
      return withFile<Message[], Message>(messagesFile, [], async (list) => {
        const next = [...list, message];
        return { data: next, result: message };
      });
    },
  };

  const memory: MemoryRepo = {
    async get(userId) {
      const all = await readJson<Memory[]>(memoriesFile, []);
      const found = all.find((m) => m.userId === userId);
      return (
        found ?? {
          userId,
          projectHistory: [],
          supplyAffinity: [],
          flaggedPreferences: [],
        }
      );
    },
    async upsert(mem) {
      return withFile<Memory[], Memory>(memoriesFile, [], async (list) => {
        const idx = list.findIndex((m) => m.userId === mem.userId);
        const next = [...list];
        if (idx === -1) next.push(mem);
        else next[idx] = mem;
        return { data: next, result: mem };
      });
    },
  };

  const safetyEvents: SafetyEventsRepo = {
    async log(event) {
      await withFile<SafetyEvent[], void>(safetyFile, [], async (list) => {
        const next = [...list, event];
        return { data: next, result: undefined };
      });
    },
  };

  return { users, projects, messages, memory, safetyEvents };
}
