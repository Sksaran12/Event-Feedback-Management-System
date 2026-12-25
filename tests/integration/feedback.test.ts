import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  MAX_COMMENT_LENGTH,
  apiErrorSchema,
  feedbackListResponseSchema,
  feedbackReceiptSchema,
  feedbackItemSchema,
  type FeedbackListResponse,
} from '@event-feedback/contracts';
import {
  countRows,
  createDatabaseFixture,
  createTestApp,
  type DatabaseFixture,
} from './helpers.js';

let fixture: DatabaseFixture;

beforeEach(() => {
  fixture = createDatabaseFixture();
});

afterEach(() => {
  fixture.dispose();
});

function defaultApp() {
  return createTestApp(fixture.db);
}

function postRaw(app: ReturnType<typeof createTestApp>, raw: string) {
  return request(app).post('/api/feedback').set('Content-Type', 'application/json').send(raw);
}

function postFeedback(
  app: ReturnType<typeof createTestApp>,
  body: Record<string, unknown> = {
    eventId: 'evt-seed-001',
    rating: 4,
    comment: 'Great speakers and useful demos.',
  },
) {
  return postRaw(app, JSON.stringify(body));
}

function setTimestamp(id: number, createdAt: string): void {
  fixture.db.prepare('UPDATE feedback SET created_at = ? WHERE id = ?').run(createdAt, id);
}

async function getList(
  app: ReturnType<typeof createTestApp>,
  query = '',
): Promise<FeedbackListResponse> {
  const response = await request(app).get(`/api/feedback${query}`).expect(200);
  return feedbackListResponseSchema.parse(response.body);
}

describe('POST /api/feedback — accepted submissions', () => {
  it('inserts exactly one row and returns 201 with the saved record', async () => {
    const app = defaultApp();
    const response = await postFeedback(app).expect(201);

    expect(response.headers['content-type']).toMatch(/application\/json/);
    expect(response.headers['x-request-id']).toBeTruthy();
    const receipt = feedbackReceiptSchema.parse(response.body);
    expect(receipt.id).toBe(1);
    expect(receipt.eventId).toBe('evt-seed-001');
    expect(receipt.rating).toBe(4);
    expect(receipt.comment).toBe('Great speakers and useful demos.');
    expect(receipt.createdAt).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
    expect(countRows(fixture.db, 'feedback')).toBe(1);

    const row = fixture.db.prepare('SELECT * FROM feedback WHERE id = ?').get(receipt.id);
    expect(row).toMatchObject({
      id: 1,
      event_id: 'evt-seed-001',
      rating: 4,
      comment: 'Great speakers and useful demos.',
      created_at: receipt.createdAt,
    });
  });

  it('trims surrounding whitespace from eventId and comment', async () => {
    const response = await postFeedback(defaultApp(), {
      eventId: '  evt-seed-002  ',
      rating: 5,
      comment: '  Helpful workshop.  \n',
    }).expect(201);
    const receipt = feedbackReceiptSchema.parse(response.body);
    expect(receipt.eventId).toBe('evt-seed-002');
    expect(receipt.comment).toBe('Helpful workshop.');
  });

  it('accepts rating boundaries 1 and 5 and 1,000 trimmed comment characters', async () => {
    const app = defaultApp();
    const longest = `  ${'a'.repeat(MAX_COMMENT_LENGTH)}  `;
    const first = await postFeedback(app, {
      eventId: 'evt-seed-001',
      rating: 1,
      comment: longest,
    }).expect(201);
    const firstReceipt = feedbackReceiptSchema.parse(first.body);
    expect(firstReceipt.rating).toBe(1);
    expect(firstReceipt.comment).toHaveLength(MAX_COMMENT_LENGTH);

    const second = await postFeedback(app, {
      eventId: 'evt-seed-004',
      rating: 5,
      comment: 'Excellent.',
    }).expect(201);
    const secondReceipt = feedbackReceiptSchema.parse(second.body);
    expect(secondReceipt.id).toBeGreaterThan(firstReceipt.id);
    expect(countRows(fixture.db, 'feedback')).toBe(2);
  });

  it('creates a separate row for each valid request', async () => {
    const app = defaultApp();
    await postFeedback(app, { eventId: 'evt-seed-001', rating: 4, comment: 'First.' }).expect(201);
    await postFeedback(app, { eventId: 'evt-seed-001', rating: 4, comment: 'Second.' }).expect(201);
    expect(countRows(fixture.db, 'feedback')).toBe(2);
  });

  it('stores hostile text literally without executing or corrupting SQL', async () => {
    const app = defaultApp();
    const hostile = `<script>alert("x")</script> & <img src=x onerror=alert(1)> '; DROP TABLE feedback; --`;
    const response = await postFeedback(app, {
      eventId: 'evt-seed-003',
      rating: 3,
      comment: `  ${hostile}  `,
    }).expect(201);
    expect(feedbackReceiptSchema.parse(response.body).comment).toBe(hostile);

    const list = await getList(app);
    expect(list.items[0]?.comment).toBe(hostile);
    expect(response.headers['content-type']).toMatch(/application\/json/);
    expect(countRows(fixture.db, 'feedback')).toBe(1);
  });

  it('treats SQL-injection-shaped event ids as ordinary unknown ids (404, no write)', async () => {
    const response = await postFeedback(defaultApp(), {
      eventId: "evt-seed-001' OR '1'='1",
      rating: 4,
      comment: 'Injection attempt.',
    }).expect(404);
    const body = apiErrorSchema.parse(response.body);
    expect(body.error.code).toBe('UNKNOWN_EVENT');
    expect(body.error.fieldErrors).toBeUndefined();
    expect(response.text).not.toMatch(/sqlite|syntax|select |insert /i);
    expect(countRows(fixture.db, 'feedback')).toBe(0);
    expect(countRows(fixture.db, 'events')).toBe(4);
  });
});

describe('POST /api/feedback — rejected submissions', () => {
  const base = { eventId: 'evt-seed-001', rating: 4, comment: 'Useful session.' };

  it.each([
    ['empty comment', { ...base, comment: '' }],
    ['whitespace-only comment', { ...base, comment: '   \n\t  ' }],
    ['comment over 1,000 characters', { ...base, comment: 'a'.repeat(MAX_COMMENT_LENGTH + 1) }],
    ['non-string comment', { ...base, comment: 123 }],
    ['null comment', { ...base, comment: null }],
  ])('rejects %s without writing', async (_label, body) => {
    const response = await postFeedback(defaultApp(), body).expect(400);
    const error = apiErrorSchema.parse(response.body);
    expect(error.error.code).toBe('VALIDATION_ERROR');
    expect(error.error.requestId).toBe(response.headers['x-request-id']);
    expect(error.error.fieldErrors?.comment).toBeTruthy();
    expect(countRows(fixture.db, 'feedback')).toBe(0);
  });

  it('uses the specific message for overlong comments', async () => {
    const response = await postFeedback(defaultApp(), {
      ...base,
      comment: 'a'.repeat(MAX_COMMENT_LENGTH + 1),
    }).expect(400);
    expect(apiErrorSchema.parse(response.body).error.fieldErrors).toEqual({
      comment: 'Comment must be 1,000 characters or fewer (after trimming).',
    });
  });

  it.each([0, 6, -1, 2.5, '5', null, true, [5], { value: 5 }])(
    'rejects invalid rating %j without writing',
    async (rating) => {
      const response = await postFeedback(defaultApp(), { ...base, rating }).expect(400);
      const error = apiErrorSchema.parse(response.body);
      expect(error.error.code).toBe('VALIDATION_ERROR');
      expect(error.error.fieldErrors).toEqual({ rating: 'Choose a rating from 1 to 5.' });
      expect(countRows(fixture.db, 'feedback')).toBe(0);
    },
  );

  it.each(['', '   ', 123, null, 'x'.repeat(65)])(
    'rejects invalid eventId %j without writing',
    async (eventId) => {
      const response = await postFeedback(defaultApp(), { ...base, eventId }).expect(400);
      const error = apiErrorSchema.parse(response.body);
      expect(error.error.code).toBe('VALIDATION_ERROR');
      expect(error.error.fieldErrors?.eventId).toBeTruthy();
      expect(countRows(fixture.db, 'feedback')).toBe(0);
    },
  );

  it('reports every missing field at once', async () => {
    const response = await postFeedback(defaultApp(), {}).expect(400);
    const error = apiErrorSchema.parse(response.body);
    expect(error.error.code).toBe('VALIDATION_ERROR');
    expect(Object.keys(error.error.fieldErrors ?? {}).sort()).toEqual([
      'comment',
      'eventId',
      'rating',
    ]);
    expect(countRows(fixture.db, 'feedback')).toBe(0);
  });

  it.each(['id', 'createdAt', 'eventTitle', 'name', 'email'])(
    'rejects the unknown field %s (strict schema, no mass assignment)',
    async (extraField) => {
      const response = await postFeedback(defaultApp(), {
        ...base,
        [extraField]: 'injected',
      }).expect(400);
      const error = apiErrorSchema.parse(response.body);
      expect(error.error.code).toBe('VALIDATION_ERROR');
      expect(error.error.fieldErrors?.[extraField]).toBe('Unknown field.');
      expect(countRows(fixture.db, 'feedback')).toBe(0);
    },
  );

  it('rejects a __proto__ key without prototype pollution', async () => {
    const raw = `{"eventId":"evt-seed-001","rating":4,"comment":"ok","__proto__":{"polluted":true}}`;
    const response = await postRaw(defaultApp(), raw).expect(400);
    const error = apiErrorSchema.parse(response.body);
    expect(error.error.code).toBe('VALIDATION_ERROR');
    expect(response.text).toContain('"__proto__":"Unknown field."');
    expect(Object.hasOwn(response.body.error.fieldErrors, '__proto__')).toBe(true);
    expect(countRows(fixture.db, 'feedback')).toBe(0);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    expect(Object.getPrototypeOf(response.body.error.fieldErrors)).toBe(Object.prototype);
  });

  it('returns 404 UNKNOWN_EVENT for a missing event and writes nothing', async () => {
    const response = await postFeedback(defaultApp(), {
      eventId: 'evt-does-not-exist',
      rating: 4,
      comment: 'Good event.',
    }).expect(404);
    const error = apiErrorSchema.parse(response.body);
    expect(error.error.code).toBe('UNKNOWN_EVENT');
    expect(error.error.requestId).toBe(response.headers['x-request-id']);
    expect(error.error.fieldErrors).toBeUndefined();
    expect(response.text).not.toMatch(/sqlite|foreign key|select |insert /i);
    expect(countRows(fixture.db, 'feedback')).toBe(0);
  });

  it('rejects non-object JSON bodies with VALIDATION_ERROR', async () => {
    const response = await postRaw(defaultApp(), JSON.stringify(['evt-seed-001', 4, 'ok'])).expect(
      400,
    );
    const error = apiErrorSchema.parse(response.body);
    expect(error.error.code).toBe('VALIDATION_ERROR');
    expect(error.error.fieldErrors).toEqual({ body: 'Request body must be a JSON object.' });
    expect(countRows(fixture.db, 'feedback')).toBe(0);
  });

  it('rejects malformed JSON with INVALID_JSON and no write', async () => {
    const response = await postRaw(defaultApp(), '{"eventId":').expect(400);
    expect(apiErrorSchema.parse(response.body).error.code).toBe('INVALID_JSON');
    expect(countRows(fixture.db, 'feedback')).toBe(0);
  });

  it('rejects non-JSON content types with VALIDATION_ERROR', async () => {
    const response = await request(defaultApp())
      .post('/api/feedback')
      .set('Content-Type', 'text/plain')
      .send('eventId=evt-seed-001&rating=4&comment=hello')
      .expect(400);
    expect(apiErrorSchema.parse(response.body).error.code).toBe('VALIDATION_ERROR');
    expect(countRows(fixture.db, 'feedback')).toBe(0);
  });

  it('rejects bodies larger than 16kb with PAYLOAD_TOO_LARGE and no write', async () => {
    const response = await postFeedback(defaultApp(), {
      eventId: 'evt-seed-001',
      rating: 4,
      comment: 'a'.repeat(20_000),
    }).expect(413);
    expect(apiErrorSchema.parse(response.body).error.code).toBe('PAYLOAD_TOO_LARGE');
    expect(countRows(fixture.db, 'feedback')).toBe(0);
  });
});

describe('GET /api/feedback — review listing', () => {
  it('returns an empty page with default pagination when nothing was submitted', async () => {
    const response = await request(defaultApp()).get('/api/feedback').expect(200);
    expect(feedbackListResponseSchema.parse(response.body)).toEqual({
      items: [],
      pagination: { limit: 20, offset: 0, total: 0, hasMore: false },
    });
  });

  it('returns newest-first feedback joined with event titles and stable ties', async () => {
    const app = defaultApp();
    await postFeedback(app, { eventId: 'evt-seed-001', rating: 1, comment: 'Oldest.' }).expect(201);
    await postFeedback(app, { eventId: 'evt-seed-002', rating: 2, comment: 'Newest A.' }).expect(
      201,
    );
    await postFeedback(app, { eventId: 'evt-seed-003', rating: 3, comment: 'Middle.' }).expect(201);
    await postFeedback(app, { eventId: 'evt-seed-002', rating: 5, comment: 'Newest B.' }).expect(
      201,
    );

    setTimestamp(1, '2027-01-01T10:00:00.000Z');
    setTimestamp(2, '2027-01-03T10:00:00.000Z');
    setTimestamp(3, '2027-01-02T10:00:00.000Z');
    setTimestamp(4, '2027-01-03T10:00:00.000Z');

    const page = await getList(app);
    expect(page.items.map((item) => item.id)).toEqual([4, 2, 3, 1]);
    expect(page.items.map((item) => item.comment)).toEqual([
      'Newest B.',
      'Newest A.',
      'Middle.',
      'Oldest.',
    ]);
    expect(page.items[0]).toEqual({
      id: 4,
      eventId: 'evt-seed-002',
      eventTitle: 'Campus Web Dev Workshop',
      rating: 5,
      comment: 'Newest B.',
      createdAt: '2027-01-03T10:00:00.000Z',
    });
    for (const item of page.items) {
      expect(feedbackItemSchema.parse(item)).toEqual(item);
      expect(Object.keys(item).sort()).toEqual([
        'comment',
        'createdAt',
        'eventId',
        'eventTitle',
        'id',
        'rating',
      ]);
    }
    expect(page.pagination).toEqual({ limit: 20, offset: 0, total: 4, hasMore: false });
  });

  it('filters by eventId and keeps pagination totals scoped to that event', async () => {
    const app = defaultApp();
    await postFeedback(app, { eventId: 'evt-seed-001', rating: 4, comment: 'One A.' }).expect(201);
    await postFeedback(app, { eventId: 'evt-seed-002', rating: 2, comment: 'Two A.' }).expect(201);
    await postFeedback(app, { eventId: 'evt-seed-001', rating: 5, comment: 'One B.' }).expect(201);

    const filtered = await getList(app, '?eventId=evt-seed-001&limit=1&offset=0');
    expect(filtered.items).toHaveLength(1);
    expect(filtered.items[0]?.eventId).toBe('evt-seed-001');
    expect(filtered.items[0]?.comment).toBe('One B.');
    expect(filtered.pagination).toEqual({ limit: 1, offset: 0, total: 2, hasMore: true });

    const secondPage = await getList(app, '?eventId=evt-seed-001&limit=1&offset=1');
    expect(secondPage.items[0]?.comment).toBe('One A.');
    expect(secondPage.pagination).toEqual({ limit: 1, offset: 1, total: 2, hasMore: false });
  });

  it('returns an empty page for an unknown event filter', async () => {
    await postFeedback(defaultApp(), {
      eventId: 'evt-seed-001',
      rating: 4,
      comment: 'Stored.',
    }).expect(201);
    const page = await getList(defaultApp(), '?eventId=evt-missing');
    expect(page).toEqual({
      items: [],
      pagination: { limit: 20, offset: 0, total: 0, hasMore: false },
    });
  });

  it('paginates with limit/offset, reports hasMore, and accepts limit=100', async () => {
    const app = defaultApp();
    for (let index = 1; index <= 5; index += 1) {
      await postFeedback(app, {
        eventId: 'evt-seed-001',
        rating: 4,
        comment: `Entry ${index}.`,
      }).expect(201);
    }

    const first = await getList(app, '?limit=2&offset=0');
    expect(first.items.map((item) => item.comment)).toEqual(['Entry 5.', 'Entry 4.']);
    expect(first.pagination).toEqual({ limit: 2, offset: 0, total: 5, hasMore: true });

    const second = await getList(app, '?limit=2&offset=2');
    expect(second.items.map((item) => item.comment)).toEqual(['Entry 3.', 'Entry 2.']);
    expect(second.pagination).toEqual({ limit: 2, offset: 2, total: 5, hasMore: true });

    const last = await getList(app, '?limit=2&offset=4');
    expect(last.items.map((item) => item.comment)).toEqual(['Entry 1.']);
    expect(last.pagination).toEqual({ limit: 2, offset: 4, total: 5, hasMore: false });

    const beyond = await getList(app, '?limit=2&offset=10');
    expect(beyond.items).toEqual([]);
    expect(beyond.pagination).toEqual({ limit: 2, offset: 10, total: 5, hasMore: false });

    const max = await getList(app, '?limit=100');
    expect(max.items).toHaveLength(5);
    expect(max.pagination).toEqual({ limit: 100, offset: 0, total: 5, hasMore: false });
  });

  it.each([
    ['?limit=0', 'limit'],
    ['?limit=101', 'limit'],
    ['?limit=abc', 'limit'],
    ['?limit=1.5', 'limit'],
    ['?limit=-1', 'limit'],
    ['?limit=', 'limit'],
    ['?limit=1&limit=2', 'limit'],
    ['?offset=-1', 'offset'],
    ['?offset=abc', 'offset'],
    ['?offset=1.5', 'offset'],
    ['?offset=', 'offset'],
    ['?offset=1&offset=2', 'offset'],
    ['?eventId=', 'eventId'],
    ['?eventId=a&eventId=b', 'eventId'],
    ['?sort=oldest', 'sort'],
    ['?page=2', 'page'],
  ])('rejects invalid query %s with VALIDATION_ERROR on %s', async (query, field) => {
    const response = await request(defaultApp()).get(`/api/feedback${query}`).expect(400);
    const error = apiErrorSchema.parse(response.body);
    expect(error.error.code).toBe('VALIDATION_ERROR');
    expect(error.error.requestId).toBe(response.headers['x-request-id']);
    expect(error.error.fieldErrors?.[field]).toBeTruthy();
  });

  it('fails closed with 403 FORBIDDEN in production mode and leaks no feedback', async () => {
    const devApp = defaultApp();
    await postFeedback(devApp, {
      eventId: 'evt-seed-001',
      rating: 5,
      comment: 'Private note that must not appear.',
    }).expect(201);

    const prodApp = createTestApp(fixture.db, { nodeEnv: 'production' });
    const response = await request(prodApp).get('/api/feedback').expect(403);
    const error = apiErrorSchema.parse(response.body);
    expect(error.error.code).toBe('FORBIDDEN');
    expect(error.error.requestId).toBe(response.headers['x-request-id']);
    expect(response.text).not.toContain('Private note');

    const withQuery = await request(prodApp).get('/api/feedback?limit=1').expect(403);
    expect(apiErrorSchema.parse(withQuery.body).error.code).toBe('FORBIDDEN');

    // Submitting feedback is still allowed; only review is gated.
    await postFeedback(prodApp, {
      eventId: 'evt-seed-002',
      rating: 4,
      comment: 'Still accepted.',
    }).expect(201);
  });
});

describe('POST /api/feedback — throttling baseline', () => {
  it('returns 429 RATE_LIMITED after the configured limit without extra writes', async () => {
    const app = createTestApp(fixture.db, { rateLimit: { windowMs: 60_000, max: 2 } });
    const first = await postFeedback(app, {
      eventId: 'evt-seed-001',
      rating: 4,
      comment: 'First allowed.',
    }).expect(201);
    expect(first.headers['ratelimit-limit']).toBe('2');
    expect(first.headers['ratelimit-remaining']).toBe('1');
    expect(first.headers['retry-after']).toBeUndefined();

    const second = await postFeedback(app, {
      eventId: 'evt-seed-001',
      rating: 4,
      comment: 'Second allowed.',
    }).expect(201);
    expect(second.headers['ratelimit-remaining']).toBe('0');

    const third = await postFeedback(app, {
      eventId: 'evt-seed-001',
      rating: 4,
      comment: 'Should be throttled.',
    }).expect(429);
    const error = apiErrorSchema.parse(third.body);
    expect(error.error.code).toBe('RATE_LIMITED');
    expect(error.error.requestId).toBe(third.headers['x-request-id']);
    expect(Number(third.headers['retry-after'])).toBeGreaterThanOrEqual(1);
    expect(countRows(fixture.db, 'feedback')).toBe(2);

    // Reading the review list is not throttled by the submission limiter.
    const list = await getList(app);
    expect(list.items).toHaveLength(2);
  });

  it('counts invalid attempts toward the limit', async () => {
    const app = createTestApp(fixture.db, { rateLimit: { windowMs: 60_000, max: 2 } });
    await postFeedback(app, { eventId: '', rating: 4, comment: 'x' }).expect(400);
    await postFeedback(app, { eventId: '', rating: 4, comment: 'x' }).expect(400);
    const throttled = await postFeedback(app, {
      eventId: 'evt-seed-001',
      rating: 4,
      comment: 'Valid but over the limit.',
    }).expect(429);
    expect(apiErrorSchema.parse(throttled.body).error.code).toBe('RATE_LIMITED');
    expect(countRows(fixture.db, 'feedback')).toBe(0);
  });
});
