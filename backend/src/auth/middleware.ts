import type { NextFunction, Request, Response } from 'express';
import { verifyToken } from './jwt.js';

declare module 'express-serve-static-core' {
  interface Request {
    userId?: string;
    username?: string;
  }
}

export type AuthedRequest = Request & { userId: string; username: string };

export function getAuth(req: Request): { userId: string; username: string } {
  if (!req.userId || !req.username) {
    throw new Error('AUTH_NOT_INITIALIZED');
  }
  return { userId: req.userId, username: req.username };
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'unauthorized' });
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  try {
    const payload = verifyToken(token);
    if (payload.type !== 'access') {
      res.status(401).json({ error: 'invalid_token' });
      return;
    }
    req.userId = payload.sub;
    req.username = payload.username;
    next();
  } catch {
    res.status(401).json({ error: 'invalid_token' });
  }
}
