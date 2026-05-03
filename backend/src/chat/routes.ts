import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, getAuth } from '../auth/middleware.js';
import type { Repo } from '../db/repo.js';
import type { LLM } from '../ai/types.js';
import { runChatTurn } from './engine.js';
import { openSseStream } from '../util/sse.js';
import { log } from '../util/log.js';

const MessageSchema = z.object({
  message: z.string().min(1).max(2000),
});

export function createChatRouter(repo: Repo, llm: LLM): Router {
  const r = Router();
  r.use(requireAuth);

  r.get('/:projectId/history', async (req, res) => {
    const { userId } = getAuth(req);
    const project = await repo.projects.findById(req.params.projectId);
    if (!project || project.userId !== userId) {
      res.status(404).json({ error: 'not_found' });
      return;
    }
    const history = await repo.messages.listByProject(project.id);
    res.json({ project, history });
  });

  r.post('/:projectId/message', async (req, res) => {
    const { userId } = getAuth(req);
    const parsed = MessageSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'invalid_body' });
      return;
    }
    const project = await repo.projects.findById(req.params.projectId);
    if (!project || project.userId !== userId) {
      res.status(404).json({ error: 'not_found' });
      return;
    }

    const sse = openSseStream(res);
    try {
      await runChatTurn({
        repo,
        llm,
        args: { userId, project, rawMessage: parsed.data.message, sse },
      });
    } catch (err) {
      log.error('chat turn failed', { err: (err as Error).message });
      sse.send('error', { message: 'something_went_wrong' });
      sse.end();
    }
  });

  r.post('/:projectId/stuck', async (req, res) => {
    const { userId } = getAuth(req);
    const project = await repo.projects.findById(req.params.projectId);
    if (!project || project.userId !== userId) {
      res.status(404).json({ error: 'not_found' });
      return;
    }
    const sse = openSseStream(res);
    try {
      await runChatTurn({
        repo,
        llm,
        args: {
          userId,
          project,
          rawMessage: "I'm stuck",
          forceRescue: true,
          sse,
        },
      });
    } catch (err) {
      log.error('rescue turn failed', { err: (err as Error).message });
      sse.send('error', { message: 'something_went_wrong' });
      sse.end();
    }
  });

  return r;
}
