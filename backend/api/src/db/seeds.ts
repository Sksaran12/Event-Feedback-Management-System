import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { eventSchema, type Event } from '@event-feedback/contracts';
import type { SqliteDatabase } from './database.js';

/** Deterministic fictional sample events (no real events, no attendee data). */
export const SEEDS_FILE = fileURLToPath(
  new URL('../../../../backend/database/seeds/events.json', import.meta.url),
);

const seedEventsSchema = z.array(eventSchema).min(1);

/** Loads and validates the fictional seed events from `backend/database/seeds/events.json`. */
export function loadSeedEvents(filePath: string = SEEDS_FILE): Event[] {
  const raw: unknown = JSON.parse(readFileSync(filePath, 'utf8'));
  return seedEventsSchema.parse(raw);
}

export interface SeedResult {
  readonly inserted: number;
  readonly skipped: number;
}

/**
 * Inserts any missing seed events; existing rows are left untouched, so
 * re-running seeds (or restarting the API) is idempotent.
 */
export function runSeeds(
  db: SqliteDatabase,
  events: readonly Event[] = loadSeedEvents(),
): SeedResult {
  const insert = db.prepare(`
    INSERT INTO events (id, title, description, event_date)
    VALUES (@id, @title, @description, @eventDate)
    ON CONFLICT(id) DO NOTHING
  `);
  const insertAll = db.transaction((items: readonly Event[]): number => {
    let inserted = 0;
    for (const event of items) {
      const info = insert.run({
        id: event.id,
        title: event.title,
        description: event.description,
        eventDate: event.eventDate,
      });
      if (info.changes > 0) {
        inserted += 1;
      }
    }
    return inserted;
  });
  const inserted = insertAll(events);
  return { inserted, skipped: events.length - inserted };
}
