import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { SqliteDatabase } from './database.js';

/** Repository-root `backend/database/migrations` directory (works from src and dist). */
export const MIGRATIONS_DIR = fileURLToPath(
  new URL('../../../../backend/database/migrations', import.meta.url),
);

export interface MigrationResult {
  readonly applied: readonly string[];
  readonly alreadyApplied: readonly string[];
}

interface VersionRow {
  version: string;
}

/**
 * Applies pending `NNNN_*.sql` migrations in filename order inside a transaction
 * each, tracking applied versions in `schema_migrations`. Re-running is safe.
 */
export function runMigrations(
  db: SqliteDatabase,
  migrationsDir: string = MIGRATIONS_DIR,
): MigrationResult {
  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version TEXT PRIMARY KEY,
      applied_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    )
  `);

  const rows = db.prepare('SELECT version FROM schema_migrations').all() as VersionRow[];
  const appliedSet = new Set(rows.map((row) => row.version));
  const files = readdirSync(migrationsDir)
    .filter((file) => file.endsWith('.sql'))
    .sort();

  const applied: string[] = [];
  const alreadyApplied: string[] = [];
  const recordMigration = db.prepare('INSERT INTO schema_migrations (version) VALUES (?)');

  for (const file of files) {
    if (!/^\d{4}_[a-z0-9_]+\.sql$/.test(file)) {
      throw new Error(`Unexpected migration filename: ${file}`);
    }
    const version = file.slice(0, -'.sql'.length);
    if (appliedSet.has(version)) {
      alreadyApplied.push(version);
      continue;
    }
    const sql = readFileSync(join(migrationsDir, file), 'utf8');
    db.exec('BEGIN IMMEDIATE');
    try {
      db.exec(sql);
      recordMigration.run(version);
      db.exec('COMMIT');
    } catch (error) {
      if (db.inTransaction) {
        db.exec('ROLLBACK');
      }
      throw error;
    }
    applied.push(version);
  }

  return { applied, alreadyApplied };
}
