import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Express } from 'express';
import { createApp } from '../../backend/api/src/app.js';
import { openDatabase, type SqliteDatabase } from '../../backend/api/src/db/database.js';
import { runMigrations } from '../../backend/api/src/db/migrations.js';
import { runSeeds } from '../../backend/api/src/db/seeds.js';
import type { RateLimitOptions } from '../../backend/api/src/middleware/rate-limit.js';
import type { NodeEnvironment } from '../../backend/api/src/routes/feedback.js';

export interface DatabaseFixture {
  readonly db: SqliteDatabase;
  readonly dbPath: string;
  readonly tempDir: string;
  /** Closes the connection without deleting the temp directory. */
  close(): void;
  /** Closes (if open) and removes the temp directory. */
  dispose(): void;
}

export interface DatabaseFixtureOptions {
  /** Skip seed events (default: seeds are applied). */
  readonly seed?: boolean;
  /** File name inside the temp directory (default: feedback-test.sqlite). */
  readonly fileName?: string;
}

/** Creates an isolated, migrated (and optionally seeded) temporary SQLite database. */
export function createDatabaseFixture(options: DatabaseFixtureOptions = {}): DatabaseFixture {
  const tempDir = mkdtempSync(join(tmpdir(), 'efms-test-'));
  const dbPath = join(tempDir, options.fileName ?? 'feedback-test.sqlite');
  const db = openDatabase(dbPath);
  runMigrations(db);
  if (options.seed !== false) {
    runSeeds(db);
  }
  return {
    db,
    dbPath,
    tempDir,
    close() {
      if (db.open) {
        db.close();
      }
    },
    dispose() {
      if (db.open) {
        db.close();
      }
      rmSync(tempDir, { recursive: true, force: true });
    },
  };
}

export interface TestAppOptions {
  readonly nodeEnv?: NodeEnvironment;
  readonly rateLimit?: RateLimitOptions | false;
}

/** Builds the API app against a test database with throttling off by default. */
export function createTestApp(db: SqliteDatabase, options: TestAppOptions = {}): Express {
  return createApp({
    db,
    nodeEnv: options.nodeEnv ?? 'test',
    feedbackRateLimit: options.rateLimit ?? false,
  });
}

/** Counts rows in a table; table names are supplied only by test code. */
export function countRows(db: SqliteDatabase, table: 'events' | 'feedback'): number {
  const row = db.prepare(`SELECT COUNT(*) AS total FROM ${table}`).get() as { total: number };
  return row.total;
}
