import { Router } from 'express';
import { z } from 'zod';
import type { Repo } from '../db/repo.js';
import type { User } from '../db/types.js';
import { newId, nowIso } from '../util/ids.js';
import { hashPin, isValidPin, isValidUsername, verifyPin } from './pin.js';
import { signAccessToken, signRefreshToken, verifyToken } from './jwt.js';

const LOCKOUT_THRESHOLD = 5;
const LOCKOUT_DURATION_MIN = 5;

const SignupSchema = z.object({
  username: z.string(),
  displayName: z.string().min(1).max(40),
  pin: z.string(),
});

const LoginSchema = z.object({
  username: z.string(),
  pin: z.string(),
});

const RefreshSchema = z.object({
  refreshToken: z.string(),
});

export function createAuthRouter(repo: Repo): Router {
  const r = Router();

  r.post('/signup', async (req, res) => {
    const parsed = SignupSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'invalid_body' });
      return;
    }
    const { username, displayName, pin } = parsed.data;
    if (!isValidUsername(username)) {
      res.status(400).json({ error: 'invalid_username', message: 'Pick a name 3-20 letters or numbers.' });
      return;
    }
    if (!isValidPin(pin)) {
      res.status(400).json({ error: 'invalid_pin', message: 'Your PIN should be 4 digits.' });
      return;
    }
    const existing = await repo.users.findByUsername(username);
    if (existing) {
      res.status(409).json({ error: 'username_taken', message: 'That name is already taken — try another!' });
      return;
    }
    const user: User = {
      id: newId('u'),
      username,
      displayName,
      pinHash: await hashPin(pin),
      createdAt: nowIso(),
      failedLogins: 0,
    };
    await repo.users.create(user);
    await repo.memory.upsert({
      userId: user.id,
      projectHistory: [],
      supplyAffinity: [],
      flaggedPreferences: [],
    });
    res.status(201).json({
      user: { id: user.id, username: user.username, displayName: user.displayName },
      accessToken: signAccessToken(user),
      refreshToken: signRefreshToken(user),
    });
  });

  r.post('/login', async (req, res) => {
    const parsed = LoginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'invalid_body' });
      return;
    }
    const { username, pin } = parsed.data;
    const user = await repo.users.findByUsername(username);
    if (!user) {
      res.status(401).json({ error: 'invalid_credentials', message: "We couldn't find that account." });
      return;
    }
    if (user.lockoutUntil && new Date(user.lockoutUntil) > new Date()) {
      res.status(423).json({
        error: 'locked',
        message: `Too many tries! Take a quick break and try again in ${LOCKOUT_DURATION_MIN} minutes.`,
      });
      return;
    }
    const ok = await verifyPin(pin, user.pinHash);
    if (!ok) {
      const failed = user.failedLogins + 1;
      const patch: Partial<User> = { failedLogins: failed };
      if (failed >= LOCKOUT_THRESHOLD) {
        patch.lockoutUntil = new Date(Date.now() + LOCKOUT_DURATION_MIN * 60_000).toISOString();
        patch.failedLogins = 0;
      }
      await repo.users.update(user.id, patch);
      res.status(401).json({ error: 'invalid_credentials', message: "That PIN doesn't match." });
      return;
    }
    if (user.failedLogins !== 0 || user.lockoutUntil) {
      await repo.users.update(user.id, { failedLogins: 0, lockoutUntil: undefined });
    }
    res.json({
      user: { id: user.id, username: user.username, displayName: user.displayName },
      accessToken: signAccessToken(user),
      refreshToken: signRefreshToken(user),
    });
  });

  r.post('/refresh', async (req, res) => {
    const parsed = RefreshSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'invalid_body' });
      return;
    }
    try {
      const payload = verifyToken(parsed.data.refreshToken);
      if (payload.type !== 'refresh') {
        res.status(401).json({ error: 'invalid_token' });
        return;
      }
      const user = await repo.users.findById(payload.sub);
      if (!user) {
        res.status(401).json({ error: 'invalid_token' });
        return;
      }
      res.json({
        accessToken: signAccessToken(user),
        refreshToken: signRefreshToken(user),
      });
    } catch {
      res.status(401).json({ error: 'invalid_token' });
    }
  });

  r.post('/logout', async (_req, res) => {
    // Stateless JWT — client discards tokens.
    res.json({ ok: true });
  });

  return r;
}
