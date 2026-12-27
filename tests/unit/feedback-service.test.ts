import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { SqliteDatabase } from '../../backend/api/src/db/database.js';
import { openDatabase } from '../../backend/api/src/db/database.js';
import { runMigrations } from '../../backend/api/src/db/migrations.js';
import { runSeeds } from '../../backend/api/src/db/seeds.js';
import { createFeedback, listFeedback } from '../../backend/api/src/services/feedback-service.js';

let db: SqliteDatabase;

beforeEach(() => {
  db = openDatabase(':memory:');
  runMigrations(db);
  runSeeds(db);
});

afterEach(() => {
  db.close();
});

describe('feedback service business rules', () => {
  it('creates one persisted record for valid input, trimming text', () => {
    const outcome = createFeedback(db, {
      eventId: ' evt-seed-001 ',
      rating: 4,
      comment: '  Clear and useful.  ',
    });
    expect(outcome.ok).toBe(true);
    if (outcome.ok) {
      expect(outcome.receipt).toMatchObject({
        id: 1,
        eventId: 'evt-seed-001',
        rating: 4,
        comment: 'Clear and useful.',
      });
      expect(outcome.receipt.createdAt).toMatch(/Z$/);
    }
    const total = db.prepare('SELECT COUNT(*) AS total FROM feedback').get() as { total: number };
    expect(total.total).toBe(1);
  });

  it('returns a 400 validation outcome with field errors and writes nothing', () => {
    const outcome = createFeedback(db, { eventId: '', rating: 9, comment: '   ' });
    expect(outcome.ok).toBe(false);
    if (!outcome.ok) {
      expect(outcome.status).toBe(400);
      expect(outcome.code).toBe('VALIDATION_ERROR');
      expect(outcome.fieldErrors).toMatchObject({
        eventId: 'Select an event.',
        rating: 'Choose a rating from 1 to 5.',
        comment: 'Enter a comment.',
      });
    }
    const total = db.prepare('SELECT COUNT(*) AS total FROM feedback').get() as { total: number };
    expect(total.total).toBe(0);
  });

  it('rejects non-object bodies with a 400 body field error', () => {
    for (const body of [null, undefined, 'text', 42, ['a']]) {
      const outcome = createFeedback(db, body);
      expect(outcome.ok).toBe(false);
      if (!outcome.ok) {
        expect(outcome.status).toBe(400);
        expect(outcome.code).toBe('VALIDATION_ERROR');
        expect('fieldErrors' in outcome && outcome.fieldErrors.body).toBeTruthy();
      }
    }
  });

  it('returns 404 UNKNOWN_EVENT for an event that does not exist', () => {
    const outcome = createFeedback(db, {
      eventId: 'evt-does-not-exist',
      rating: 3,
      comment: 'Valid comment.',
    });
    expect(outcome).toEqual({
      ok: false,
      status: 404,
      code: 'UNKNOWN_EVENT',
      message: 'The selected event does not exist.',
    });
    const total = db.prepare('SELECT COUNT(*) AS total FROM feedback').get() as { total: number };
    expect(total.total).toBe(0);
  });

  it('lists feedback with defaults, filters, and validation failures', () => {
    createFeedback(db, { eventId: 'evt-seed-001', rating: 4, comment: 'One.' });
    createFeedback(db, { eventId: 'evt-seed-002', rating: 5, comment: 'Two.' });

    const all = listFeedback(db, {});
    expect(all.ok).toBe(true);
    if (all.ok) {
      expect(all.page.items).toHaveLength(2);
      expect(all.page.pagination).toEqual({ limit: 20, offset: 0, total: 2, hasMore: false });
    }

    const filtered = listFeedback(db, { eventId: 'evt-seed-002', limit: '10', offset: '0' });
    expect(filtered.ok).toBe(true);
    if (filtered.ok) {
      expect(filtered.page.items).toHaveLength(1);
      expect(filtered.page.items[0]?.eventTitle).toBe('Campus Web Dev Workshop');
      expect(filtered.page.pagination).toEqual({ limit: 10, offset: 0, total: 1, hasMore: false });
    }

    const invalid = listFeedback(db, { limit: '0' });
    expect(invalid.ok).toBe(false);
    if (!invalid.ok) {
      expect(invalid.status).toBe(400);
      expect(invalid.code).toBe('VALIDATION_ERROR');
      expect(invalid.fieldErrors.limit).toBeTruthy();
    }
  });
});
