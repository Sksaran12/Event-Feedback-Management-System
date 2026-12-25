import {
  DEFAULT_FEEDBACK_PAGE_LIMIT,
  createFeedbackSchema,
  feedbackListResponseSchema,
  feedbackQuerySchema,
  feedbackReceiptSchema,
  toFieldErrors,
  type FeedbackInput,
  type FeedbackListResponse,
  type FeedbackReceipt,
  type FieldErrors,
} from '@event-feedback/contracts';
import type { SqliteDatabase } from '../db/database.js';
import { findEventById } from '../repositories/events-repository.js';
import {
  insertFeedback,
  listFeedback as listFeedbackRecords,
} from '../repositories/feedback-repository.js';

export type CreateFeedbackOutcome =
  | { readonly ok: true; readonly receipt: FeedbackReceipt }
  | {
      readonly ok: false;
      readonly status: 400;
      readonly code: 'VALIDATION_ERROR';
      readonly message: string;
      readonly fieldErrors: FieldErrors;
    }
  | {
      readonly ok: false;
      readonly status: 404;
      readonly code: 'UNKNOWN_EVENT';
      readonly message: string;
    };

export type ListFeedbackOutcome =
  | { readonly ok: true; readonly page: FeedbackListResponse }
  | {
      readonly ok: false;
      readonly status: 400;
      readonly code: 'VALIDATION_ERROR';
      readonly message: string;
      readonly fieldErrors: FieldErrors;
    };

function isForeignKeyViolation(error: unknown): boolean {
  if (!(error instanceof Error)) {
    return false;
  }
  const code = (error as Error & { code?: unknown }).code;
  return code === 'SQLITE_CONSTRAINT_FOREIGNKEY' || code === 'SQLITE_CONSTRAINT';
}

/**
 * Validates raw POST /api/feedback input against the shared contract, confirms
 * the event exists, and inserts exactly one row. Invalid input or an unknown
 * event performs no write.
 */
export function createFeedback(db: SqliteDatabase, rawBody: unknown): CreateFeedbackOutcome {
  if (typeof rawBody !== 'object' || rawBody === null || Array.isArray(rawBody)) {
    return {
      ok: false,
      status: 400,
      code: 'VALIDATION_ERROR',
      message: 'Request body must be a JSON object.',
      fieldErrors: { body: 'Request body must be a JSON object.' },
    };
  }

  const parsed = createFeedbackSchema.safeParse(rawBody);
  if (!parsed.success) {
    return {
      ok: false,
      status: 400,
      code: 'VALIDATION_ERROR',
      message: 'The request contains invalid feedback fields.',
      fieldErrors: toFieldErrors(parsed.error),
    };
  }

  const input: FeedbackInput = parsed.data;
  if (findEventById(db, input.eventId) === undefined) {
    return {
      ok: false,
      status: 404,
      code: 'UNKNOWN_EVENT',
      message: 'The selected event does not exist.',
    };
  }

  try {
    const receipt = feedbackReceiptSchema.parse(insertFeedback(db, input));
    return { ok: true, receipt };
  } catch (error) {
    if (isForeignKeyViolation(error)) {
      return {
        ok: false,
        status: 404,
        code: 'UNKNOWN_EVENT',
        message: 'The selected event does not exist.',
      };
    }
    throw error;
  }
}

/**
 * Validates review query parameters and returns one newest-first page of
 * feedback joined with event titles. Unknown event filters return an empty page.
 */
export function listFeedback(db: SqliteDatabase, rawQuery: unknown): ListFeedbackOutcome {
  const parsed = feedbackQuerySchema.safeParse(rawQuery);
  if (!parsed.success) {
    return {
      ok: false,
      status: 400,
      code: 'VALIDATION_ERROR',
      message: 'Query parameters are invalid.',
      fieldErrors: toFieldErrors(parsed.error),
    };
  }

  const query = parsed.data;
  const limit = query.limit ?? DEFAULT_FEEDBACK_PAGE_LIMIT;
  const offset = query.offset ?? 0;
  const page = listFeedbackRecords(
    db,
    query.eventId !== undefined ? { eventId: query.eventId, limit, offset } : { limit, offset },
  );

  const payload = feedbackListResponseSchema.parse({
    items: page.items,
    pagination: {
      limit,
      offset,
      total: page.total,
      hasMore: offset + page.items.length < page.total,
    },
  });
  return { ok: true, page: payload };
}
