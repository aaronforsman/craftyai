import type {
  Memory,
  Message,
  Project,
  SafetyEvent,
  User,
} from './types.js';

export interface UsersRepo {
  list(): Promise<User[]>;
  findById(id: string): Promise<User | null>;
  findByUsername(username: string): Promise<User | null>;
  create(user: User): Promise<User>;
  update(id: string, patch: Partial<User>): Promise<User>;
}

export interface ProjectsRepo {
  listByUser(userId: string): Promise<Project[]>;
  findById(id: string): Promise<Project | null>;
  create(project: Project): Promise<Project>;
  update(id: string, patch: Partial<Project>): Promise<Project>;
  delete(id: string): Promise<void>;
}

export interface MessagesRepo {
  listByProject(projectId: string): Promise<Message[]>;
  append(message: Message): Promise<Message>;
}

export interface MemoryRepo {
  get(userId: string): Promise<Memory>;
  upsert(memory: Memory): Promise<Memory>;
}

export interface SafetyEventsRepo {
  log(event: SafetyEvent): Promise<void>;
}

export interface Repo {
  users: UsersRepo;
  projects: ProjectsRepo;
  messages: MessagesRepo;
  memory: MemoryRepo;
  safetyEvents: SafetyEventsRepo;
}
