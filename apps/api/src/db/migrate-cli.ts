import { loadEnv } from '../config/env.js';
import { openDatabase } from './database.js';
import { runMigrations } from './migrations.js';

/** Applies pending SQL migrations to the configured database. */
const env = loadEnv();
const db = openDatabase(env.DATABASE_PATH);
try {
  const result = runMigrations(db);
  console.log(
    JSON.stringify({
      event: 'db_migrate',
      applied: result.applied,
      alreadyApplied: result.alreadyApplied,
    }),
  );
} finally {
  db.close();
}
