import { describe, expect, it } from 'vitest';
import type { Event } from '@event-feedback/contracts';
import {
  MAX_COMMENT_LENGTH,
  RATING_LABELS,
  RATING_VALUES,
  validateFeedbackDraft,
  type FeedbackDraft,
} from '../../apps/web/src/features/feedback/validation';
import { formatEventDate, formatSubmittedAt } from '../../apps/web/src/lib/format';
import { getEventsViewState } from '../../apps/web/src/pages/events-page';
import { REVIEW_PAGE_SIZE } from '../../apps/web/src/pages/review-page';
import {
  buildFeedbackHash,
  buildReviewHash,
  parseRoute,
  ROUTE_TITLES,
} from '../../apps/web/src/router';
import { ApiError, errorMessage } from '../../apps/web/src/services/api';

const allowedEventIds = ['evt-seed-001', 'evt-seed-002', 'evt-seed-003', 'evt-seed-004'];

function draft(overrides: Partial<FeedbackDraft> = {}): FeedbackDraft {
  return { eventId: 'evt-seed-001', rating: 4, comment: 'Great talks.', ...overrides };
}

function event(overrides: Partial<Event> = {}): Event {
  return {
    id: 'evt-seed-001',
    title: 'Community Tech Meetup',
    description: 'Short talks about the web.',
    eventDate: '2027-01-15',
    ...overrides,
  };
}

describe('formatting helpers', () => {
  it('formats ISO dates in UTC without timezone drift', () => {
    expect(formatEventDate('2027-01-15')).toBe('January 15, 2027');
    expect(formatEventDate('not-a-date')).toBe('not-a-date');
    expect(formatEventDate(null)).toBe('Date to be announced');
    expect(formatEventDate('')).toBe('Date to be announced');
  });

  it('formats server UTC timestamps with a UTC label', () => {
    const formatted = formatSubmittedAt('2027-01-15T10:30:00.000Z');
    expect(formatted).toContain('Jan 15, 2027');
    expect(formatted.endsWith(' UTC')).toBe(true);
    expect(formatSubmittedAt('not-a-timestamp')).toBe('not-a-timestamp');
  });
});

describe('events view state', () => {
  it('returns a list state when stored events exist', () => {
    const events = [event(), event({ id: 'evt-seed-002', title: 'Campus Web Dev Workshop' })];
    const state = getEventsViewState(events);
    expect(state.kind).toBe('list');
    if (state.kind === 'list') {
      expect(state.events).toHaveLength(2);
    }
  });

  it('returns an empty state when no events exist', () => {
    expect(getEventsViewState([])).toEqual({ kind: 'empty' });
  });
});

describe('hash router', () => {
  it('maps empty and home hashes to the home route', () => {
    expect(parseRoute('').name).toBe('home');
    expect(parseRoute('#/home').name).toBe('home');
    expect(parseRoute('#/home/').name).toBe('home');
  });

  it('maps events, feedback, and review hashes to their routes', () => {
    expect(parseRoute('#/events').name).toBe('events');
    expect(parseRoute('#/feedback').name).toBe('feedback');
    expect(parseRoute('#/review').name).toBe('review');
    const feedbackRoute = parseRoute('#/feedback?event=evt-seed-002');
    expect(feedbackRoute.name).toBe('feedback');
    expect(feedbackRoute.params.get('event')).toBe('evt-seed-002');
    const reviewRoute = parseRoute('#/review?event=evt-seed-003');
    expect(reviewRoute.name).toBe('review');
    expect(reviewRoute.params.get('event')).toBe('evt-seed-003');
  });

  it('returns not-found for unknown paths', () => {
    expect(parseRoute('#/does-not-exist').name).toBe('not-found');
    expect(parseRoute('#/home/extra').name).toBe('not-found');
    expect(parseRoute('#/review/extra').name).toBe('not-found');
  });

  it('titles the review route', () => {
    expect(ROUTE_TITLES.review).toBe('Review feedback | Event Feedback Management System');
  });

  it('builds encoded feedback and review hashes with an optional event id', () => {
    expect(buildFeedbackHash()).toBe('#/feedback');
    expect(buildFeedbackHash('evt-seed-001')).toBe('#/feedback?event=evt-seed-001');
    expect(buildFeedbackHash('a b&c')).toBe('#/feedback?event=a%20b%26c');
    expect(parseRoute(buildFeedbackHash('evt-seed-003')).params.get('event')).toBe('evt-seed-003');

    expect(buildReviewHash()).toBe('#/review');
    expect(buildReviewHash('evt-seed-002')).toBe('#/review?event=evt-seed-002');
    expect(buildReviewHash('a b&c')).toBe('#/review?event=a%20b%26c');
    expect(parseRoute(buildReviewHash('evt-seed-004'))).toMatchObject({ name: 'review' });
  });
});

describe('feedback client validation (shared contract)', () => {
  it('exposes ratings 1 to 5 with labels', () => {
    expect(RATING_VALUES).toEqual([1, 2, 3, 4, 5]);
    for (const rating of RATING_VALUES) {
      expect(RATING_LABELS[rating].trim().length).toBeGreaterThan(0);
    }
    expect(REVIEW_PAGE_SIZE).toBe(10);
  });

  it('accepts a valid draft and trims the comment', () => {
    const result = validateFeedbackDraft(draft({ comment: '  Great talks.  ' }), allowedEventIds);
    expect(result.errors).toEqual({});
    expect(result.value).toEqual({
      eventId: 'evt-seed-001',
      rating: 4,
      comment: 'Great talks.',
    });
  });

  it('accepts both rating boundaries (1 and 5)', () => {
    expect(validateFeedbackDraft(draft({ rating: 1 }), allowedEventIds).value?.rating).toBe(1);
    expect(validateFeedbackDraft(draft({ rating: 5 }), allowedEventIds).value?.rating).toBe(5);
  });

  it.each([null, 0, 6, 2.5, Number.NaN])('rejects invalid rating %s', (rating) => {
    const result = validateFeedbackDraft(draft({ rating }), allowedEventIds);
    expect(result.value).toBeNull();
    expect(result.errors.rating).toBe('Choose a rating from 1 to 5.');
    expect(result.errors.eventId).toBeUndefined();
    expect(result.errors.comment).toBeUndefined();
  });

  it('rejects missing, whitespace-only, and unknown events', () => {
    expect(validateFeedbackDraft(draft({ eventId: '' }), allowedEventIds).errors.eventId).toBe(
      'Select an event.',
    );
    expect(validateFeedbackDraft(draft({ eventId: '   ' }), allowedEventIds).errors.eventId).toBe(
      'Select an event.',
    );
    expect(
      validateFeedbackDraft(draft({ eventId: 'evt-unknown' }), allowedEventIds).errors.eventId,
    ).toBe('Select a valid event.');
    expect(validateFeedbackDraft(draft(), []).errors.eventId).toBe('Select a valid event.');
  });

  it('rejects blank and whitespace-only comments', () => {
    expect(validateFeedbackDraft(draft({ comment: '' }), allowedEventIds).errors.comment).toBe(
      'Enter a comment.',
    );
    expect(
      validateFeedbackDraft(draft({ comment: '  \n\t ' }), allowedEventIds).errors.comment,
    ).toBe('Enter a comment.');
  });

  it('accepts 1,000 trimmed characters and rejects 1,001', () => {
    const atLimit = `  ${'a'.repeat(MAX_COMMENT_LENGTH)}  `;
    const accepted = validateFeedbackDraft(draft({ comment: atLimit }), allowedEventIds);
    expect(accepted.value?.comment).toHaveLength(MAX_COMMENT_LENGTH);

    const overLimit = 'a'.repeat(MAX_COMMENT_LENGTH + 1);
    const rejected = validateFeedbackDraft(draft({ comment: overLimit }), allowedEventIds);
    expect(rejected.value).toBeNull();
    expect(rejected.errors.comment).toBe(
      'Comment must be 1,000 characters or fewer (after trimming).',
    );
  });

  it('reports every invalid field at once', () => {
    const result = validateFeedbackDraft(
      { eventId: '', rating: null, comment: '   ' },
      allowedEventIds,
    );
    expect(result.value).toBeNull();
    expect(Object.keys(result.errors).sort()).toEqual(['comment', 'eventId', 'rating']);
  });
});

describe('API client error helpers', () => {
  it('exposes typed API errors with status and field errors', () => {
    const error = new ApiError({
      code: 'VALIDATION_ERROR',
      message: 'The request contains invalid feedback fields.',
      status: 400,
      fieldErrors: { comment: 'Enter a comment.' },
      requestId: 'req-1',
    });
    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe('ApiError');
    expect(error.code).toBe('VALIDATION_ERROR');
    expect(error.status).toBe(400);
    expect(error.fieldErrors.comment).toBe('Enter a comment.');
    expect(error.requestId).toBe('req-1');
    expect(errorMessage(error, 'fallback')).toBe('The request contains invalid feedback fields.');
    expect(errorMessage(new Error('raw'), 'fallback')).toBe('fallback');
    expect(errorMessage('unknown', 'fallback')).toBe('fallback');
  });
});
