import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  MAX_COMMENT_LENGTH,
  feedbackListResponseSchema,
  feedbackReceiptSchema,
} from '@event-feedback/contracts';
import { openDatabase, type SqliteDatabase } from '../../backend/api/src/db/database.js';
import { runMigrations } from '../../backend/api/src/db/migrations.js';
import { loadSeedEvents, runSeeds } from '../../backend/api/src/db/seeds.js';
import {
  countRows,
  createDatabaseFixture,
  createTestApp,
  type DatabaseFixture,
} from './helpers.js';

const openFixtures: DatabaseFixture[] = [];

function track(fixture: DatabaseFixture): DatabaseFixture {
  openFixtures.push(fixture);
  return fixture;
}

afterEach(() => {
  while (openFixtures.length > 0) {
    openFixtures.pop()?.dispose();
  }
});

function makeEmptyDb(): { db: SqliteDatabase; dir: string; closeAll(): void } {
  const dir = mkdtempSync(join(tmpdir(), 'efms-db-'));
  const db = openDatabase(join(dir, 'migrations.sqlite'));
  return {
    db,
    dir,
    closeAll() {
      if (db.open) {
        db.close();
      }
      rmSync(dir, { recursive: true, force: true });
    },
  };
}

describe('SQLite migrations', () => {
  it('applies 0001 and 0002 once, tracks versions, and is repeatable', () => {
    const { db, closeAll } = makeEmptyDb();
    try {
      const first = runMigrations(db);
      expect(first).toEqual({
        applied: ['0001_create_events', '0002_create_feedback'],
        alreadyApplied: [],
      });

      const second = runMigrations(db);
      expect(second).toEqual({
        applied: [],
        alreadyApplied: ['0001_create_events', '0002_create_feedback'],
      });

      const versions = db
        .prepare('SELECT version FROM schema_migrations ORDER BY version')
        .all() as { version: string }[];
      expect(versions.map((row) => row.version)).toEqual([
        '0001_create_events',
        '0002_create_feedback',
      ]);
      const appliedAt = db.prepare('SELECT applied_at FROM schema_migrations LIMIT 1').get() as {
        applied_at: string;
      };
      expect(appliedAt.applied_at).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);

      const objects = db
        .prepare("SELECT type, name FROM sqlite_master WHERE type IN ('table', 'index')")
        .all() as { type: string; name: string }[];
      const names = new Set(objects.map((row) => row.name));
      for (const expected of [
        'events',
        'feedback',
        'schema_migrations',
        'idx_feedback_event_created',
        'idx_feedback_created',
      ]) {
        expect(names.has(expected), `missing ${expected}`).toBe(true);
      }
    } finally {
      closeAll();
    }
  });

  it('rolls back a failing migration and records nothing for it', () => {
    const dir = mkdtempSync(join(tmpdir(), 'efms-migrations-'));
    const db = openDatabase(join(dir, 'broken.sqlite'));
    try {
      writeFileSync(
        join(dir, '0001_broken.sql'),
        'CREATE TABLE partial (id INTEGER); SELECT nope;',
      );
      expect(() => runMigrations(db, dir)).toThrow();
      const versions = db.prepare('SELECT version FROM schema_migrations').all();
      expect(versions).toEqual([]);
      const tables = db
        .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'partial'")
        .all();
      expect(tables).toEqual([]);
    } finally {
      db.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('rejects migration files that do not follow the NNNN_name.sql convention', () => {
    const dir = mkdtempSync(join(tmpdir(), 'efms-migrations-'));
    const db = openDatabase(join(dir, 'bad-name.sqlite'));
    try {
      writeFileSync(join(dir, 'readme.sql'), 'SELECT 1;');
      expect(() => runMigrations(db, dir)).toThrow(/Unexpected migration filename/);
    } finally {
      db.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe('deterministic seed events', () => {
  it('loads at least three fictional events with unique deterministic ids', () => {
    const events = loadSeedEvents();
    expect(events.length).toBeGreaterThanOrEqual(3);
    const ids = events.map((event) => event.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const event of events) {
      expect(event.id).toMatch(/^evt-seed-\d{3}$/);
      expect(event.title.trim().length).toBeGreaterThan(0);
      expect(event.description ?? '').not.toBe('');
      expect(event.eventDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it('is idempotent and never overwrites existing rows', () => {
    const fixture = track(createDatabaseFixture({ seed: false }));
    expect(runSeeds(fixture.db)).toEqual({ inserted: 4, skipped: 0 });
    expect(runSeeds(fixture.db)).toEqual({ inserted: 0, skipped: 4 });
    expect(countRows(fixture.db, 'events')).toBe(4);

    fixture.db
      .prepare('UPDATE events SET title = ? WHERE id = ?')
      .run('Organizer-renamed event', 'evt-seed-001');
    expect(runSeeds(fixture.db)).toEqual({ inserted: 0, skipped: 4 });
    const row = fixture.db.prepare('SELECT title FROM events WHERE id = ?').get('evt-seed-001') as {
      title: string;
    };
    expect(row.title).toBe('Organizer-renamed event');
  });

  it('does not start a write transaction when all seed events already exist', () => {
    const fixture = track(createDatabaseFixture({ seed: false }));
    expect(runSeeds(fixture.db)).toEqual({ inserted: 4, skipped: 0 });
    const transactionSpy = vi.spyOn(fixture.db, 'transaction');
    expect(runSeeds(fixture.db)).toEqual({ inserted: 0, skipped: 4 });
    expect(transactionSpy).not.toHaveBeenCalled();
    transactionSpy.mockRestore();
  });
});

describe('database integrity rules', () => {
  it('enforces foreign keys on the application connection', () => {
    const fixture = track(createDatabaseFixture());
    const pragma = fixture.db.pragma('foreign_keys', { simple: true });
    expect(pragma).toBe(1);

    expect(() =>
      fixture.db
        .prepare('INSERT INTO feedback (event_id, rating, comment) VALUES (?, ?, ?)')
        .run('evt-missing', 4, 'Orphan feedback.'),
    ).toThrow(/FOREIGN KEY constraint failed/);
    expect(countRows(fixture.db, 'feedback')).toBe(0);

    fixture.db
      .prepare('INSERT INTO feedback (event_id, rating, comment) VALUES (?, ?, ?)')
      .run('evt-seed-001', 4, 'Valid feedback.');
    expect(() => fixture.db.prepare('DELETE FROM events WHERE id = ?').run('evt-seed-001')).toThrow(
      /FOREIGN KEY constraint failed/,
    );

    fixture.db
      .prepare('UPDATE events SET id = ? WHERE id = ?')
      .run('evt-seed-001-renamed', 'evt-seed-001');
    const row = fixture.db
      .prepare('SELECT event_id FROM feedback WHERE comment = ?')
      .get('Valid feedback.') as { event_id: string };
    expect(row.event_id).toBe('evt-seed-001-renamed');
  });

  it('rejects invalid rating values at the database level', () => {
    const fixture = track(createDatabaseFixture());
    const insert = fixture.db.prepare(
      'INSERT INTO feedback (event_id, rating, comment) VALUES (?, ?, ?)',
    );
    for (const rating of [0, 6, -1, 2.5, 'five', null]) {
      expect(
        () => insert.run('evt-seed-001', rating, 'Comment.'),
        `rating ${String(rating)}`,
      ).toThrow(/constraint failed/);
    }
    expect(countRows(fixture.db, 'feedback')).toBe(0);
  });

  it('rejects blank, whitespace-only, and overlong comments at the database level', () => {
    const fixture = track(createDatabaseFixture());
    const insert = fixture.db.prepare(
      'INSERT INTO feedback (event_id, rating, comment) VALUES (?, ?, ?)',
    );
    for (const comment of ['', '   ', ' \n ', '\t\r\n', null]) {
      expect(() => insert.run('evt-seed-001', 4, comment), `comment ${String(comment)}`).toThrow(
        /constraint failed/,
      );
    }
    expect(() => insert.run('evt-seed-001', 4, 'a'.repeat(MAX_COMMENT_LENGTH + 1))).toThrow(
      /constraint failed/,
    );
    expect(countRows(fixture.db, 'feedback')).toBe(0);
  });
});

describe('restart persistence', () => {
  it('keeps saved feedback across a connection close and reopen of the same file', async () => {
    const fixture = track(createDatabaseFixture());
    const firstApp = createTestApp(fixture.db);

    const created = await request(firstApp)
      .post('/api/feedback')
      .send({ eventId: 'evt-seed-002', rating: 4, comment: 'Persisted across restart.' })
      .expect(201);
    const receipt = feedbackReceiptSchema.parse(created.body);
    fixture.close();

    const reopened = openDatabase(fixture.dbPath);
    try {
      expect(runMigrations(reopened)).toEqual({
        applied: [],
        alreadyApplied: ['0001_create_events', '0002_create_feedback'],
      });
      expect(runSeeds(reopened)).toEqual({ inserted: 0, skipped: 4 });

      const secondApp = createTestApp(reopened);
      const listed = await request(secondApp).get('/api/feedback').expect(200);
      const page = feedbackListResponseSchema.parse(listed.body);
      expect(page.items).toEqual([
        {
          id: receipt.id,
          eventId: receipt.eventId,
          eventTitle: 'Campus Web Dev Workshop',
          rating: receipt.rating,
          comment: receipt.comment,
          createdAt: receipt.createdAt,
        },
      ]);
      expect(page.pagination).toEqual({ limit: 20, offset: 0, total: 1, hasMore: false });

      const events = await request(secondApp).get('/api/events').expect(200);
      expect((events.body as { events: unknown[] }).events).toHaveLength(4);
    } finally {
      reopened.close();
    }
  });
});
