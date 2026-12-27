import type { FeedbackItem, FeedbackReceipt } from '@event-feedback/contracts';
import type { SqliteDatabase } from '../db/database.js';

export interface NewFeedbackRecord {
  readonly eventId: string;
  readonly rating: number;
  readonly comment: string;
}

export interface FeedbackListQuery {
  readonly eventId?: string;
  readonly limit: number;
  readonly offset: number;
}

export interface FeedbackPage {
  readonly items: FeedbackItem[];
  readonly total: number;
}

/**
 * Inserts one feedback row (parameterized) and reads back the stored record
 * including the database-generated id and UTC timestamp.
 */
export function insertFeedback(db: SqliteDatabase, input: NewFeedbackRecord): FeedbackReceipt {
  const info = db
    .prepare('INSERT INTO feedback (event_id, rating, comment) VALUES (?, ?, ?)')
    .run(input.eventId, input.rating, input.comment);
  const id = Number(info.lastInsertRowid);
  const row = db
    .prepare(
      `SELECT id, event_id AS eventId, rating, comment, created_at AS createdAt
       FROM feedback WHERE id = ?`,
    )
    .get(id) as FeedbackReceipt | undefined;
  if (row === undefined) {
    throw new Error('Inserted feedback row could not be read back.');
  }
  return row;
}

/**
 * Returns one newest-first page of feedback joined with event titles.
 * Ordering is `created_at DESC, id DESC` for a stable tiebreaker.
 */
export function listFeedback(db: SqliteDatabase, query: FeedbackListQuery): FeedbackPage {
  const eventId = query.eventId;
  const totalRow =
    eventId !== undefined
      ? (db.prepare('SELECT COUNT(*) AS total FROM feedback WHERE event_id = ?').get(eventId) as {
          total: number;
        })
      : (db.prepare('SELECT COUNT(*) AS total FROM feedback').get() as { total: number });

  const baseSelect = `
    SELECT f.id AS id,
           f.event_id AS eventId,
           e.title AS eventTitle,
           f.rating AS rating,
           f.comment AS comment,
           f.created_at AS createdAt
    FROM feedback f
    JOIN events e ON e.id = f.event_id
  `;
  const orderAndPage = ' ORDER BY f.created_at DESC, f.id DESC LIMIT ? OFFSET ?';
  const rows =
    eventId !== undefined
      ? (db
          .prepare(`${baseSelect} WHERE f.event_id = ?${orderAndPage}`)
          .all(eventId, query.limit, query.offset) as FeedbackItem[])
      : (db
          .prepare(`${baseSelect}${orderAndPage}`)
          .all(query.limit, query.offset) as FeedbackItem[]);

  return { items: rows, total: totalRow.total };
}
