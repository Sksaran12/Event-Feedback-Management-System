import { loadEnv } from '../config/env.js';
import { openDatabase } from './database.js';
import { runSeeds } from './seeds.js';

/** Inserts missing deterministic sample events into the configured database. */
const env = loadEnv();
const db = openDatabase(env.DATABASE_PATH);
try {
  const result = runSeeds(db);
  console.log(
    JSON.stringify({
      event: 'db_seed',
      inserted: result.inserted,
      skipped: result.skipped,
    }),
  );
} finally {
  db.close();
}
