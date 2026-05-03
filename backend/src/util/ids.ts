import crypto from 'node:crypto';

export function newId(prefix = ''): string {
  const id = crypto.randomBytes(9).toString('base64url');
  return prefix ? `${prefix}_${id}` : id;
}

export function nowIso(): string {
  return new Date().toISOString();
}
