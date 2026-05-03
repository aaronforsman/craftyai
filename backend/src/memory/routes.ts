import { Router } from 'express';
import { requireAuth, getAuth } from '../auth/middleware.js';
import type { Repo } from '../db/repo.js';

export function createMeRouter(repo: Repo): Router {
  const r = Router();
  r.use(requireAuth);

  r.get('/', async (req, res) => {
    const { userId } = getAuth(req);
    const user = await repo.users.findById(userId);
    if (!user) {
      res.status(404).json({ error: 'not_found' });
      return;
    }
    res.json({
      user: {
        id: user.id,
        username: user.username,
        displayName: user.displayName,
      },
    });
  });

  r.get('/memory', async (req, res) => {
    const { userId } = getAuth(req);
    const memory = await repo.memory.get(userId);
    res.json({ memory });
  });

  return r;
}
