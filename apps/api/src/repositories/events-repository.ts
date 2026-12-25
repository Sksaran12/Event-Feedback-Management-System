import type { Event } from '@event-feedback/contracts';
import type { SqliteDatabase } from '../db/database.js';

interface EventRow {
  id: string;
  title: string;
  description: string | null;
  eventDate: string | null;
}

function toEvent(row: EventRow): Event {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    eventDate: row.eventDate,
  };
}

/** Lists seeded/stored events in deterministic id order. */
export function listEvents(db: SqliteDatabase): Event[] {
  const rows = db
    .prepare('SELECT id, title, description, event_date AS eventDate FROM events ORDER BY id ASC')
    .all() as EventRow[];
  return rows.map(toEvent);
}

/** Finds one event by id, or undefined when it does not exist. */
export function findEventById(db: SqliteDatabase, eventId: string): Event | undefined {
  const row = db
    .prepare('SELECT id, title, description, event_date AS eventDate FROM events WHERE id = ?')
    .get(eventId) as EventRow | undefined;
  return row === undefined ? undefined : toEvent(row);
}
