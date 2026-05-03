import express from 'express';
import cors from 'cors';
import { config } from './config.js';
import { createJsonRepo } from './db/jsonRepo.js';
import { getLLM } from './ai/llm.js';
import { createAuthRouter } from './auth/routes.js';
import { createProjectsRouter } from './projects/routes.js';
import { createMeRouter } from './memory/routes.js';
import { createChatRouter } from './chat/routes.js';
import { log } from './util/log.js';

async function main() {
  const repo = createJsonRepo(config.dataDir);
  const llm = getLLM();

  const app = express();
  app.use(
    cors({
      origin: (origin, cb) => {
        if (!origin) return cb(null, true);
        if (config.corsOrigin.includes(origin) || config.corsOrigin.includes('*')) {
          return cb(null, true);
        }
        return cb(new Error('CORS rejected'));
      },
      credentials: true,
    }),
  );
  app.use(express.json({ limit: '256kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, llm: config.anthropic.apiKey ? 'anthropic' : 'mock' });
  });

  app.use('/api/auth', createAuthRouter(repo));
  app.use('/api/me', createMeRouter(repo));
  app.use('/api/projects', createProjectsRouter(repo));
  app.use('/api/chat', createChatRouter(repo, llm));

  app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    log.error('unhandled error', { err: err?.message ?? String(err) });
    if (res.headersSent) return;
    res.status(500).json({ error: 'internal_error' });
  });

  app.listen(config.port, () => {
    log.info('CraftyAI backend listening', {
      port: config.port,
      env: config.nodeEnv,
      llm: config.anthropic.apiKey ? 'anthropic' : 'mock',
    });
  });
}

main().catch((err) => {
  log.error('boot failed', { err: err?.message ?? String(err) });
  process.exit(1);
});
