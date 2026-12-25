/**
 * Client-side feedback validation for UX only.
 *
 * The shared Zod contracts in `packages/contracts` are the single source of
 * truth for limits and messages; the API remains authoritative for every
 * submission and re-validates the request body.
 */
import {
  MAX_COMMENT_LENGTH,
  MIN_COMMENT_LENGTH,
  RATING_LABELS,
  RATING_VALUES,
  createFeedbackSchema,
  toFieldErrors,
  type Rating,
} from '@event-feedback/contracts';

export { MAX_COMMENT_LENGTH, MIN_COMMENT_LENGTH, RATING_LABELS, RATING_VALUES };
export type { Rating };

export interface FeedbackDraft {
  /** Selected event id, or an empty string when nothing is selected. */
  readonly eventId: string;
  /** Selected rating, or null when no rating has been chosen. */
  readonly rating: number | null;
  /** Raw textarea value; validated after trimming. */
  readonly comment: string;
}

export interface FeedbackFieldErrors {
  eventId?: string;
  rating?: string;
  comment?: string;
}

export interface ValidatedFeedback {
  readonly eventId: string;
  readonly rating: Rating;
  readonly comment: string;
}

export interface FeedbackValidationResult {
  readonly errors: FeedbackFieldErrors;
  /** Present only when there are no errors. */
  readonly value: ValidatedFeedback | null;
}

export function isRating(value: number): value is Rating {
  return RATING_VALUES.some((rating) => rating === value);
}

export function validateFeedbackDraft(
  draft: FeedbackDraft,
  allowedEventIds: readonly string[],
): FeedbackValidationResult {
  const parsed = createFeedbackSchema.safeParse({
    eventId: draft.eventId,
    rating: draft.rating ?? Number.NaN,
    comment: draft.comment,
  });

  if (parsed.success) {
    if (!allowedEventIds.includes(parsed.data.eventId)) {
      return { errors: { eventId: 'Select a valid event.' }, value: null };
    }
    if (!isRating(parsed.data.rating)) {
      return { errors: { rating: 'Choose a rating from 1 to 5.' }, value: null };
    }
    return {
      errors: {},
      value: {
        eventId: parsed.data.eventId,
        rating: parsed.data.rating,
        comment: parsed.data.comment,
      },
    };
  }

  const fieldErrors = toFieldErrors(parsed.error);
  const errors: FeedbackFieldErrors = {};
  if (fieldErrors.eventId !== undefined) {
    errors.eventId = draft.eventId.trim() === '' ? 'Select an event.' : 'Select a valid event.';
  }
  if (fieldErrors.rating !== undefined) {
    errors.rating = 'Choose a rating from 1 to 5.';
  }
  if (fieldErrors.comment !== undefined) {
    errors.comment = fieldErrors.comment;
  }
  return { errors, value: null };
}
