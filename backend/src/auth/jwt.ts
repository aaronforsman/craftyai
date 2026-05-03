import jwt, { SignOptions } from 'jsonwebtoken';
import { config } from '../config.js';

export interface JwtPayload {
  sub: string;
  username: string;
  type: 'access' | 'refresh';
}

export function signAccessToken(user: { id: string; username: string }): string {
  return jwt.sign(
    { sub: user.id, username: user.username, type: 'access' } satisfies JwtPayload,
    config.jwt.secret,
    { expiresIn: config.jwt.accessTtl } as SignOptions,
  );
}

export function signRefreshToken(user: { id: string; username: string }): string {
  return jwt.sign(
    { sub: user.id, username: user.username, type: 'refresh' } satisfies JwtPayload,
    config.jwt.secret,
    { expiresIn: config.jwt.refreshTtl } as SignOptions,
  );
}

export function verifyToken(token: string): JwtPayload {
  return jwt.verify(token, config.jwt.secret) as JwtPayload;
}
