import { describe, expect, it } from 'vitest';
import {
  MAX_COMMENT_LENGTH,
  createFeedbackSchema,
  eventSchema,
  eventsResponseSchema,
  feedbackListResponseSchema,
  feedbackQuerySchema,
  feedbackReceiptSchema,
  paginationSchema,
  toFieldErrors,
} from '@event-feedback/contracts';

const validInput = {
  eventId: 'evt-seed-001',
  rating: 4,
  comment: 'Great speakers and useful demos.',
};

function fieldErrorsFor(schema: { safeParse: (v: unknown) => unknown }, value: unknown) {
  const result = schema.safeParse(value) as
    { success: true } | { success: false; error: Parameters<typeof toFieldErrors>[0] };
  expect(result.success).toBe(false);
  return result.success ? {} : toFieldErrors(result.error);
}

describe('createFeedbackSchema', () => {
  it('accepts valid input and trims eventId and comment', () => {
    const parsed = createFeedbackSchema.parse({
      eventId: '  evt-seed-002 ',
      rating: 5,
      comment: '  Helpful workshop.  ',
    });
    expect(parsed).toEqual({
      eventId: 'evt-seed-002',
      rating: 5,
      comment: 'Helpful workshop.',
    });
  });

  it.each([1, 5])('accepts rating boundary %s', (rating) => {
    expect(createFeedbackSchema.safeParse({ ...validInput, rating }).success).toBe(true);
  });

  it.each([0, 6, -1, 2.5, '5', null, true, [4], { value: 4 }])(
    'rejects invalid rating %j',
    (rating) => {
      const errors = fieldErrorsFor(createFeedbackSchema, { ...validInput, rating });
      expect(errors).toEqual({ rating: 'Choose a rating from 1 to 5.' });
    },
  );

  it.each(['', '   ', '\n\t'])('rejects blank/whitespace comment %j', (comment) => {
    const errors = fieldErrorsFor(createFeedbackSchema, { ...validInput, comment });
    expect(errors).toEqual({ comment: 'Enter a comment.' });
  });

  it('accepts a 1,000-character trimmed comment and rejects 1,001', () => {
    const atLimit = { ...validInput, comment: `  ${'a'.repeat(MAX_COMMENT_LENGTH)}  ` };
    const parsed = createFeedbackSchema.parse(atLimit);
    expect(parsed.comment).toHaveLength(MAX_COMMENT_LENGTH);

    const errors = fieldErrorsFor(createFeedbackSchema, {
      ...validInput,
      comment: 'a'.repeat(MAX_COMMENT_LENGTH + 1),
    });
    expect(errors).toEqual({
      comment: 'Comment must be 1,000 characters or fewer (after trimming).',
    });
  });

  it.each(['', '   '])('rejects blank eventId %j', (eventId) => {
    const errors = fieldErrorsFor(createFeedbackSchema, { ...validInput, eventId });
    expect(errors).toEqual({ eventId: 'Select an event.' });
  });

  it('rejects non-string and overly long event ids', () => {
    expect(fieldErrorsFor(createFeedbackSchema, { ...validInput, eventId: 7 })).toEqual({
      eventId: 'Select an event.',
    });
    const longId = 'e'.repeat(65);
    expect(fieldErrorsFor(createFeedbackSchema, { ...validInput, eventId: longId })).toEqual({
      eventId: 'Select a valid event.',
    });
  });

  it('reports all missing fields', () => {
    expect(fieldErrorsFor(createFeedbackSchema, {})).toEqual({
      eventId: 'Select an event.',
      rating: 'Choose a rating from 1 to 5.',
      comment: 'Enter a comment.',
    });
  });

  it('rejects unknown fields (including __proto__) without prototype pollution', () => {
    expect(fieldErrorsFor(createFeedbackSchema, { ...validInput, createdAt: 'x' })).toEqual({
      createdAt: 'Unknown field.',
    });
    const errors = fieldErrorsFor(
      createFeedbackSchema,
      JSON.parse(
        '{"eventId":"evt-seed-001","rating":4,"comment":"ok","__proto__":{"polluted":true}}',
      ),
    );
    expect(errors).toEqual({ ['__proto__']: 'Unknown field.' });
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });

  it('rejects non-object input', () => {
    expect(createFeedbackSchema.safeParse(null).success).toBe(false);
    expect(createFeedbackSchema.safeParse([]).success).toBe(false);
    expect(createFeedbackSchema.safeParse('text').success).toBe(false);
  });
});

describe('feedbackQuerySchema', () => {
  it('accepts an empty query and numeric strings', () => {
    expect(feedbackQuerySchema.parse({})).toEqual({});
    expect(
      feedbackQuerySchema.parse({
        eventId: '  evt-seed-002 ',
        limit: '25',
        offset: '0',
      }),
    ).toEqual({ eventId: 'evt-seed-002', limit: 25, offset: 0 });
    expect(feedbackQuerySchema.parse({ limit: '1', offset: '999' })).toEqual({
      limit: 1,
      offset: 999,
    });
    expect(feedbackQuerySchema.parse({ limit: '100' })).toEqual({ limit: 100 });
  });

  it.each(['0', '101', '-1', '1.5', 'abc', '', ' 5 '])('rejects invalid limit %j', (limit) => {
    const errors = fieldErrorsFor(feedbackQuerySchema, { limit });
    expect(errors.limit).toBeTruthy();
  });

  it.each(['-1', '1.5', 'abc', ''])('rejects invalid offset %j', (offset) => {
    const errors = fieldErrorsFor(feedbackQuerySchema, { offset });
    expect(errors.offset).toBeTruthy();
  });

  it('rejects repeated parameters, empty eventId, and unknown keys', () => {
    expect(fieldErrorsFor(feedbackQuerySchema, { limit: ['1', '2'] })).toHaveProperty('limit');
    expect(fieldErrorsFor(feedbackQuerySchema, { offset: ['0', '1'] })).toHaveProperty('offset');
    expect(fieldErrorsFor(feedbackQuerySchema, { eventId: '' })).toHaveProperty('eventId');
    expect(fieldErrorsFor(feedbackQuerySchema, { eventId: ['a', 'b'] })).toHaveProperty('eventId');
    expect(fieldErrorsFor(feedbackQuerySchema, { sort: 'oldest' })).toEqual({
      sort: 'Unknown field.',
    });
  });
});

describe('event and feedback response contracts', () => {
  const event = {
    id: 'evt-seed-001',
    title: 'Community Tech Meetup',
    description: 'Short talks.',
    eventDate: '2027-01-15',
  };

  it('accepts valid events, nullable optional fields, and event lists', () => {
    expect(eventSchema.parse(event)).toEqual(event);
    expect(eventSchema.parse({ ...event, description: null, eventDate: null })).toMatchObject({
      description: null,
      eventDate: null,
    });
    expect(eventsResponseSchema.parse({ events: [event] }).events).toHaveLength(1);
    expect(eventsResponseSchema.parse({ events: [] }).events).toEqual([]);
  });

  it('rejects malformed events and extra keys', () => {
    expect(eventSchema.safeParse({ ...event, title: '' }).success).toBe(false);
    expect(eventSchema.safeParse({ ...event, eventDate: '15-01-2027' }).success).toBe(false);
    expect(eventSchema.safeParse({ ...event, extra: true }).success).toBe(false);
    expect(eventsResponseSchema.safeParse({ events: [event], total: 1 }).success).toBe(false);
  });

  it('validates a saved feedback receipt', () => {
    const receipt = {
      id: 1,
      eventId: 'evt-seed-001',
      rating: 4,
      comment: 'Great.',
      createdAt: '2026-12-25T10:00:00.000Z',
    };
    expect(feedbackReceiptSchema.parse(receipt)).toEqual(receipt);
    expect(feedbackReceiptSchema.safeParse({ ...receipt, id: 0 }).success).toBe(false);
    expect(feedbackReceiptSchema.safeParse({ ...receipt, rating: 6 }).success).toBe(false);
    expect(feedbackReceiptSchema.safeParse({ ...receipt, createdAt: '2026-12-25' }).success).toBe(
      false,
    );
    expect(feedbackReceiptSchema.safeParse({ ...receipt, eventTitle: 'x' }).success).toBe(false);
  });

  it('validates pagination and feedback list responses', () => {
    const pagination = { limit: 20, offset: 0, total: 1, hasMore: false };
    expect(paginationSchema.parse(pagination)).toEqual(pagination);
    expect(paginationSchema.safeParse({ ...pagination, limit: 101 }).success).toBe(false);
    expect(paginationSchema.safeParse({ ...pagination, hasMore: 'no' }).success).toBe(false);

    const list = {
      items: [
        {
          id: 1,
          eventId: 'evt-seed-001',
          eventTitle: 'Community Tech Meetup',
          rating: 4,
          comment: 'Great.',
          createdAt: '2026-12-25T10:00:00.000Z',
        },
      ],
      pagination,
    };
    expect(feedbackListResponseSchema.parse(list)).toEqual(list);
    expect(
      feedbackListResponseSchema.safeParse({ items: list.items, pagination: {}, extra: 1 }).success,
    ).toBe(false);
  });
});
