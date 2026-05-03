import 'dotenv/config';
import path from 'node:path';

function env(name: string, fallback?: string): string {
  const v = process.env[name];
  if (v === undefined || v === '') {
    if (fallback !== undefined) return fallback;
    throw new Error(`Missing required env var: ${name}`);
  }
  return v;
}

export const config = {
  port: Number(env('PORT', '3001')),
  nodeEnv: env('NODE_ENV', 'development'),
  corsOrigin: env('CORS_ORIGIN', 'http://localhost:5173')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  jwt: {
    secret: env('JWT_SECRET', 'dev-secret-change-me'),
    accessTtl: env('JWT_ACCESS_TTL', '1h'),
    refreshTtl: env('JWT_REFRESH_TTL', '30d'),
  },
  anthropic: {
    apiKey: process.env.ANTHROPIC_API_KEY ?? '',
    modelMain: env('ANTHROPIC_MODEL_MAIN', 'claude-sonnet-4-5'),
    modelFast: env('ANTHROPIC_MODEL_FAST', 'claude-haiku-4-5'),
  },
  dataDir: path.resolve(env('DATA_DIR', './data')),
};

export type AppConfig = typeof config;
