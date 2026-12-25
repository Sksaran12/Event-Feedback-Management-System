import { createApp } from './app.js';
import { loadEnv } from './config/env.js';
import { openDatabase } from './db/database.js';
import { runMigrations } from './db/migrations.js';
import { runSeeds } from './db/seeds.js';

const env = loadEnv();
const db = openDatabase(env.DATABASE_PATH);

// Safe on every start: migrations and seeds are deterministic and idempotent.
const migrations = runMigrations(db);
const seeds = runSeeds(db);

const app = createApp({
  db,
  nodeEnv: env.NODE_ENV,
  feedbackRateLimit: {
    windowMs: env.FEEDBACK_RATE_LIMIT_WINDOW_MS,
    max: env.FEEDBACK_RATE_LIMIT_MAX,
  },
});

const server = app.listen(env.API_PORT, env.API_HOST, () => {
  console.log(
    JSON.stringify({
      level: 'info',
      event: 'api_started',
      host: env.API_HOST,
      port: env.API_PORT,
      nodeEnv: env.NODE_ENV,
      appliedMigrations: migrations.applied.length,
      seededEvents: seeds.inserted,
    }),
  );
});

const shutdown = (signal: NodeJS.Signals): void => {
  console.log(JSON.stringify({ level: 'info', event: 'shutdown_requested', signal }));
  server.close(() => {
    if (db.open) {
      db.close();
    }
    process.exit(0);
  });
  // Force exit if connections do not drain in time.
  const timer = setTimeout(() => process.exit(1), 10_000);
  timer.unref();
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
