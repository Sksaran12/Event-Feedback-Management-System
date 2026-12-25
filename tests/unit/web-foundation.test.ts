import { describe, expect, it } from 'vitest';
import {
  findSampleEvent,
  formatEventDate,
  SAMPLE_EVENTS,
} from '../../apps/web/src/data/sample-events';
import {
  MAX_COMMENT_LENGTH,
  RATING_LABELS,
  RATING_VALUES,
  validateFeedbackDraft,
  type FeedbackDraft,
} from '../../apps/web/src/features/feedback/validation';
import { getEventsViewState } from '../../apps/web/src/pages/events-page';
import { buildFeedbackHash, parseRoute } from '../../apps/web/src/router';

const allowedEventIds = SAMPLE_EVENTS.map((event) => event.id);

function draft(overrides: Partial<FeedbackDraft> = {}): FeedbackDraft {
  return { eventId: 'evt-seed-001', rating: 4, comment: 'Great talks.', ...overrides };
}

describe('Level 1 sample events', () => {
  it('provides at least three deterministic fictional seed events', () => {
    expect(SAMPLE_EVENTS.length).toBeGreaterThanOrEqual(3);
    const ids = SAMPLE_EVENTS.map((event) => event.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const event of SAMPLE_EVENTS) {
      expect(event.id).toMatch(/^evt-seed-\d{3}$/);
      expect(event.title.trim().length).toBeGreaterThan(0);
      expect(event.description.trim().length).toBeGreaterThan(0);
    }
  });

  it('finds events by id and returns undefined for unknown ids', () => {
    expect(findSampleEvent('evt-seed-001')?.title).toBe('Community Tech Meetup');
    expect(findSampleEvent('evt-unknown')).toBeUndefined();
  });

  it('formats ISO dates in UTC without timezone drift', () => {
    expect(formatEventDate('2027-01-15')).toBe('January 15, 2027');
    expect(formatEventDate('not-a-date')).toBe('not-a-date');
  });
});

describe('Level 1 events view state', () => {
  it('returns a list state when events exist', () => {
    const state = getEventsViewState(SAMPLE_EVENTS);
    expect(state.kind).toBe('list');
    if (state.kind === 'list') {
      expect(state.events).toHaveLength(SAMPLE_EVENTS.length);
    }
  });

  it('returns an empty state when no events exist', () => {
    expect(getEventsViewState([])).toEqual({ kind: 'empty' });
  });
});

describe('Level 1 hash router', () => {
  it('maps empty and home hashes to the home route', () => {
    expect(parseRoute('').name).toBe('home');
    expect(parseRoute('#/home').name).toBe('home');
    expect(parseRoute('#/home/').name).toBe('home');
  });

  it('maps events and feedback hashes to their routes', () => {
    expect(parseRoute('#/events').name).toBe('events');
    expect(parseRoute('#/feedback').name).toBe('feedback');
    const route = parseRoute('#/feedback?event=evt-seed-002');
    expect(route.name).toBe('feedback');
    expect(route.params.get('event')).toBe('evt-seed-002');
  });

  it('returns not-found for unknown paths', () => {
    expect(parseRoute('#/does-not-exist').name).toBe('not-found');
    expect(parseRoute('#/home/extra').name).toBe('not-found');
  });

  it('builds encoded feedback hashes with an optional event id', () => {
    expect(buildFeedbackHash()).toBe('#/feedback');
    expect(buildFeedbackHash('evt-seed-001')).toBe('#/feedback?event=evt-seed-001');
    expect(buildFeedbackHash('a b&c')).toBe('#/feedback?event=a%20b%26c');
    expect(parseRoute(buildFeedbackHash('evt-seed-003')).params.get('event')).toBe('evt-seed-003');
  });
});

describe('Level 1 feedback validation', () => {
  it('exposes ratings 1 to 5 with labels', () => {
    expect(RATING_VALUES).toEqual([1, 2, 3, 4, 5]);
    for (const rating of RATING_VALUES) {
      expect(RATING_LABELS[rating].trim().length).toBeGreaterThan(0);
    }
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
    expect(validateFeedbackDraft(draft({ eventId: '   ' }), allowedEventIds).errors.eventId).toBe(
      'Select an event.',
    );
    expect(
      validateFeedbackDraft(draft({ eventId: 'evt-unknown' }), allowedEventIds).errors.eventId,
    ).toBe('Select a valid sample event.');
    expect(validateFeedbackDraft(draft(), []).errors.eventId).toBe('Select a valid sample event.');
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
