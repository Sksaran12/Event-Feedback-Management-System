#!/usr/bin/env node
/**
 * Boots the built API for Playwright against a fresh temporary SQLite database.
 * Removes stale database, WAL, and shared-memory files before the server starts.
 */
import { rmSync } from 'node:fs';

const databasePath = process.env.DATABASE_PATH;
if (databasePath === undefined || databasePath === '') {
  console.error('DATABASE_PATH must be set for the Playwright web server.');
  process.exit(1);
}

for (const suffix of ['', '-wal', '-shm']) {
  rmSync(`${databasePath}${suffix}`, { force: true });
}

await import('../../backend/api/dist/server.js');
