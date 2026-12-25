/**
 * Client-side feedback validation for the Level 1 frontend-only form.
 *
 * This is a UX check only. Server-authoritative validation arrives at Level 2
 * through the shared Zod contracts in packages/contracts.
 */
export const RATING_VALUES = [1, 2, 3, 4, 5] as const;
export type Rating = (typeof RATING_VALUES)[number];

export const RATING_LABELS: Readonly<Record<Rating, string>> = {
  1: 'Poor',
  2: 'Fair',
  3: 'Good',
  4: 'Very good',
  5: 'Excellent',
};

export const MIN_COMMENT_LENGTH = 1;
export const MAX_COMMENT_LENGTH = 1000;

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
  const errors: FeedbackFieldErrors = {};

  const eventId = draft.eventId.trim();
  if (eventId.length === 0) {
    errors.eventId = 'Select an event.';
  } else if (!allowedEventIds.includes(eventId)) {
    errors.eventId = 'Select a valid sample event.';
  }

  if (
    draft.rating === null ||
    !Number.isInteger(draft.rating) ||
    draft.rating < 1 ||
    draft.rating > 5
  ) {
    errors.rating = 'Choose a rating from 1 to 5.';
  }

  const comment = draft.comment.trim();
  if (comment.length < MIN_COMMENT_LENGTH) {
    errors.comment = 'Enter a comment.';
  } else if (comment.length > MAX_COMMENT_LENGTH) {
    errors.comment = 'Comment must be 1,000 characters or fewer (after trimming).';
  }

  if (Object.keys(errors).length > 0) {
    return { errors, value: null };
  }

  if (draft.rating === null || !isRating(draft.rating)) {
    return { errors: { rating: 'Choose a rating from 1 to 5.' }, value: null };
  }

  return {
    errors,
    value: {
      eventId,
      rating: draft.rating,
      comment,
    },
  };
}
