import { z } from 'zod';

/** Stable API identifier returned by the welcome endpoint. */
export const API_ID = 'event-feedback-management-system-api' as const;

/** Response contract for GET /api (welcome endpoint). */
export const apiInfoSchema = z
  .object({
    apiId: z.literal(API_ID),
    name: z.literal('Event Feedback Management System API'),
    version: z.string().min(1),
    message: z.string().min(1),
  })
  .strict();

/** Response contract for GET /api/health. 503 responses use status "unavailable". */
export const healthStatusSchema = z.enum(['ok', 'unavailable']);

export const healthResponseSchema = z
  .object({
    status: healthStatusSchema,
  })
  .strict();

/** Canonical error envelope for all JSON API errors. */
export const apiErrorSchema = z
  .object({
    error: z
      .object({
        code: z.string().min(1),
        message: z.string().min(1),
        requestId: z.string().min(1).optional(),
        fieldErrors: z.record(z.string(), z.string()).optional(),
      })
      .strict(),
  })
  .strict();

/* -------------------------------------------------------------------------- */
/* Product limits, messages, and rating labels (shared by API, web, and tests) */
/* -------------------------------------------------------------------------- */

export const MIN_COMMENT_LENGTH = 1;
export const MAX_COMMENT_LENGTH = 1000;
export const MAX_EVENT_ID_LENGTH = 64;
export const MAX_EVENT_TITLE_LENGTH = 120;
export const MAX_EVENT_DESCRIPTION_LENGTH = 500;
export const DEFAULT_FEEDBACK_PAGE_LIMIT = 20;
export const MAX_FEEDBACK_PAGE_LIMIT = 100;

export const RATING_VALUES = [1, 2, 3, 4, 5] as const;
export type Rating = (typeof RATING_VALUES)[number];

export const RATING_LABELS: Readonly<Record<Rating, string>> = {
  1: 'Poor',
  2: 'Fair',
  3: 'Good',
  4: 'Very good',
  5: 'Excellent',
};

/** Field-level messages shared by server validation and browser UX hints. */
export const FEEDBACK_MESSAGES = {
  eventRequired: 'Select an event.',
  eventInvalid: 'Select a valid event.',
  ratingInvalid: 'Choose a rating from 1 to 5.',
  commentRequired: 'Enter a comment.',
  commentTooLong: 'Comment must be 1,000 characters or fewer (after trimming).',
  unknownField: 'Unknown field.',
  bodyNotObject: 'Request body must be a JSON object.',
  queryInvalid: 'Query parameters are invalid.',
} as const;

/* -------------------------------------------------------------------------- */
/* Events                                                                      */
/* -------------------------------------------------------------------------- */

const isoDatePattern = /^\d{4}-\d{2}-\d{2}$/;

/** A stored or seeded event summary returned by GET /api/events. */
export const eventSchema = z
  .object({
    id: z.string().min(1).max(MAX_EVENT_ID_LENGTH),
    title: z.string().min(1).max(MAX_EVENT_TITLE_LENGTH),
    description: z.string().max(MAX_EVENT_DESCRIPTION_LENGTH).nullable(),
    eventDate: z.string().regex(isoDatePattern, 'Expected an ISO date (YYYY-MM-DD).').nullable(),
  })
  .strict();

export const eventsResponseSchema = z
  .object({
    events: z.array(eventSchema),
  })
  .strict();

/* -------------------------------------------------------------------------- */
/* Feedback submission                                                         */
/* -------------------------------------------------------------------------- */

export const feedbackEventIdSchema = z
  .string({ error: FEEDBACK_MESSAGES.eventRequired })
  .trim()
  .min(1, FEEDBACK_MESSAGES.eventRequired)
  .max(MAX_EVENT_ID_LENGTH, FEEDBACK_MESSAGES.eventInvalid);

export const feedbackRatingSchema = z
  .number({ error: FEEDBACK_MESSAGES.ratingInvalid })
  .int(FEEDBACK_MESSAGES.ratingInvalid)
  .min(1, FEEDBACK_MESSAGES.ratingInvalid)
  .max(5, FEEDBACK_MESSAGES.ratingInvalid);

export const feedbackCommentSchema = z
  .string({ error: FEEDBACK_MESSAGES.commentRequired })
  .trim()
  .min(MIN_COMMENT_LENGTH, FEEDBACK_MESSAGES.commentRequired)
  .max(MAX_COMMENT_LENGTH, FEEDBACK_MESSAGES.commentTooLong);

/**
 * Authoritative request body contract for POST /api/feedback.
 * Trims the comment and event id; rejects unknown fields (no mass assignment).
 */
export const createFeedbackSchema = z
  .object({
    eventId: feedbackEventIdSchema,
    rating: feedbackRatingSchema,
    comment: feedbackCommentSchema,
  })
  .strict();

/** Server-generated UTC timestamp format written to SQLite (millisecond precision). */
export const utcTimestampPattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

const feedbackRecordFields = {
  id: z.number().int().positive(),
  eventId: z.string().min(1).max(MAX_EVENT_ID_LENGTH),
  rating: z.number().int().min(1).max(5),
  comment: z.string().min(1).max(MAX_COMMENT_LENGTH),
  createdAt: z.string().regex(utcTimestampPattern, 'Expected a UTC ISO-8601 timestamp.'),
};

/** Response contract for a successfully saved feedback record (POST /api/feedback). */
export const feedbackReceiptSchema = z.object(feedbackRecordFields).strict();

/** A feedback record joined with its event title for review listings. */
export const feedbackItemSchema = z
  .object({
    ...feedbackRecordFields,
    eventTitle: z.string().min(1).max(MAX_EVENT_TITLE_LENGTH),
  })
  .strict();

export const paginationSchema = z
  .object({
    limit: z.number().int().min(1).max(MAX_FEEDBACK_PAGE_LIMIT),
    offset: z.number().int().min(0),
    total: z.number().int().min(0),
    hasMore: z.boolean(),
  })
  .strict();

/** Response contract for GET /api/feedback. */
export const feedbackListResponseSchema = z
  .object({
    items: z.array(feedbackItemSchema),
    pagination: paginationSchema,
  })
  .strict();

/* -------------------------------------------------------------------------- */
/* Feedback review query string                                                */
/* -------------------------------------------------------------------------- */

const limitParamSchema = z
  .string({ error: 'limit must be a single whole number from 1 to 100.' })
  .regex(/^\d+$/, 'limit must be a whole number from 1 to 100.')
  .transform(Number)
  .pipe(
    z
      .number()
      .int('limit must be a whole number from 1 to 100.')
      .min(1, 'limit must be a whole number from 1 to 100.')
      .max(MAX_FEEDBACK_PAGE_LIMIT, 'limit must be a whole number from 1 to 100.'),
  );

const offsetParamSchema = z
  .string({ error: 'offset must be a single whole number of 0 or more.' })
  .regex(/^\d+$/, 'offset must be a whole number of 0 or more.')
  .transform(Number)
  .pipe(
    z
      .number()
      .int('offset must be a whole number of 0 or more.')
      .min(0, 'offset must be a whole number of 0 or more.'),
  );

/** Query contract for GET /api/feedback?eventId=&limit=&offset=. */
export const feedbackQuerySchema = z
  .object({
    eventId: z
      .string({ error: 'eventId must be a single non-empty string.' })
      .trim()
      .min(1, 'eventId must not be empty.')
      .max(MAX_EVENT_ID_LENGTH, 'eventId is too long.')
      .optional(),
    limit: limitParamSchema.optional(),
    offset: offsetParamSchema.optional(),
  })
  .strict();

/* -------------------------------------------------------------------------- */
/* Validation error mapping                                                    */
/* -------------------------------------------------------------------------- */

export type FieldErrors = Record<string, string>;

/**
 * Flattens a ZodError into the API's `fieldErrors` map (first message per field).
 * Unknown-key issues are reported per offending key.
 */
export function toFieldErrors(error: z.ZodError): FieldErrors {
  const fields = new Map<string, string>();
  for (const issue of error.issues) {
    if (issue.code === 'unrecognized_keys') {
      for (const key of issue.keys) {
        if (!fields.has(key)) {
          fields.set(key, FEEDBACK_MESSAGES.unknownField);
        }
      }
      continue;
    }
    const field = issue.path.length > 0 ? String(issue.path[0]) : '_';
    if (!fields.has(field)) {
      fields.set(field, issue.message);
    }
  }
  if (fields.size === 0) {
    fields.set('_', 'Invalid input.');
  }
  // Object.fromEntries defines own data properties, so keys such as
  // "__proto__" from hostile input cannot mutate a prototype.
  return Object.fromEntries(fields);
}

/* -------------------------------------------------------------------------- */
/* Inferred types                                                              */
/* -------------------------------------------------------------------------- */

export type ApiInfo = z.infer<typeof apiInfoSchema>;
export type HealthStatus = z.infer<typeof healthStatusSchema>;
export type HealthResponse = z.infer<typeof healthResponseSchema>;
export type ApiError = z.infer<typeof apiErrorSchema>;

export type Event = z.infer<typeof eventSchema>;
export type EventsResponse = z.infer<typeof eventsResponseSchema>;

export type FeedbackInput = z.infer<typeof createFeedbackSchema>;
export type FeedbackReceipt = z.infer<typeof feedbackReceiptSchema>;
export type FeedbackItem = z.infer<typeof feedbackItemSchema>;
export type Pagination = z.infer<typeof paginationSchema>;
export type FeedbackListResponse = z.infer<typeof feedbackListResponseSchema>;
export type FeedbackQuery = z.infer<typeof feedbackQuerySchema>;
