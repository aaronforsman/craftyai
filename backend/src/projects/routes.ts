import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, getAuth } from '../auth/middleware.js';
import type { Repo } from '../db/repo.js';
import type { Project, ProjectState, ProjectStatus } from '../db/types.js';
import { newId, nowIso } from '../util/ids.js';
import type { Message } from '../db/types.js';

const CreateSchema = z.object({
  title: z.string().optional(),
  emoji: z.string().optional(),
});

const PatchSchema = z.object({
  status: z.enum(['in-progress', 'finished', 'abandoned']).optional(),
  currentState: z.enum(['INVENTORY', 'SUGGESTION', 'MAKING', 'RESCUE', 'COMPLETE']).optional(),
  currentStepIndex: z.number().int().nonnegative().optional(),
  title: z.string().optional(),
  emoji: z.string().optional(),
});

const OPENING_GREETING_NEW =
  "Hey! I'm CraftyAI. Tell me what you've got around — supplies, an idea, even just a vibe — and we'll figure out something awesome to make.";

export function createProjectsRouter(repo: Repo): Router {
  const r = Router();
  r.use(requireAuth);

  r.get('/', async (req, res) => {
    const { userId } = getAuth(req);
    const projects = await repo.projects.listByUser(userId);
    res.json({ projects });
  });

  r.post('/', async (req, res) => {
    const { userId } = getAuth(req);
    const parsed = CreateSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      res.status(400).json({ error: 'invalid_body' });
      return;
    }
    const project: Project = {
      id: newId('p'),
      userId,
      title: parsed.data.title ?? 'New project',
      status: 'in-progress',
      flowOrigin: 'UNCLEAR',
      plan: null,
      supplyInventory: [],
      currentState: 'INVENTORY',
      currentStepIndex: 0,
      emoji: parsed.data.emoji,
      createdAt: nowIso(),
      updatedAt: nowIso(),
    };
    await repo.projects.create(project);

    // Seed an opening assistant greeting so the chat isn't empty.
    const greeting: Message = {
      id: newId('m'),
      projectId: project.id,
      role: 'assistant',
      content: OPENING_GREETING_NEW,
      createdAt: nowIso(),
    };
    await repo.messages.append(greeting);

    res.status(201).json({ project });
  });

  r.get('/:id', async (req, res) => {
    const { userId } = getAuth(req);
    const project = await repo.projects.findById(req.params.id);
    if (!project || project.userId !== userId) {
      res.status(404).json({ error: 'not_found' });
      return;
    }
    res.json({ project });
  });

  r.patch('/:id', async (req, res) => {
    const { userId } = getAuth(req);
    const parsed = PatchSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'invalid_body' });
      return;
    }
    const project = await repo.projects.findById(req.params.id);
    if (!project || project.userId !== userId) {
      res.status(404).json({ error: 'not_found' });
      return;
    }
    const patch: Partial<Project> = {};
    if (parsed.data.status) patch.status = parsed.data.status as ProjectStatus;
    if (parsed.data.currentState) patch.currentState = parsed.data.currentState as ProjectState;
    if (parsed.data.currentStepIndex !== undefined)
      patch.currentStepIndex = parsed.data.currentStepIndex;
    if (parsed.data.title !== undefined) patch.title = parsed.data.title;
    if (parsed.data.emoji !== undefined) patch.emoji = parsed.data.emoji;

    const updated = await repo.projects.update(project.id, patch);

    // If finishing, mirror to memory.
    if (patch.status === 'finished') {
      const mem = await repo.memory.get(userId);
      const history = mem.projectHistory.map((p) =>
        p.projectId === updated.id ? { ...p, status: 'finished' as const, date: updated.updatedAt } : p,
      );
      await repo.memory.upsert({ ...mem, projectHistory: history });
    }
    res.json({ project: updated });
  });

  r.delete('/:id', async (req, res) => {
    const { userId } = getAuth(req);
    const project = await repo.projects.findById(req.params.id);
    if (!project || project.userId !== userId) {
      res.status(404).json({ error: 'not_found' });
      return;
    }
    await repo.projects.delete(project.id);
    res.json({ ok: true });
  });

  return r;
}
