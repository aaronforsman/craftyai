import { config } from '../config.js';
import { createJsonRepo } from '../db/jsonRepo.js';
import { hashPin } from '../auth/pin.js';
import { newId, nowIso } from '../util/ids.js';
import { log } from '../util/log.js';

async function main() {
  const repo = createJsonRepo(config.dataDir);

  const username = 'elaina';
  const existing = await repo.users.findByUsername(username);
  if (existing) {
    log.info('Demo user already exists — skipping seed.', { username });
    return;
  }

  const pin = '1234';
  const user = {
    id: newId('u'),
    username,
    displayName: 'Elaina',
    pinHash: await hashPin(pin),
    createdAt: nowIso(),
    failedLogins: 0,
  };
  await repo.users.create(user);
  await repo.memory.upsert({
    userId: user.id,
    projectHistory: [],
    supplyAffinity: ['paper', 'paint'],
    flaggedPreferences: [],
  });
  log.info('Seeded demo user.', { username, pin });
}

main().catch((err) => {
  log.error('seed failed', { err: err?.message ?? String(err) });
  process.exit(1);
});
