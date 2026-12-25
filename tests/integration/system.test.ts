import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  API_ID,
  apiErrorSchema,
  apiInfoSchema,
  healthResponseSchema,
} from '@event-feedback/contracts';
import { createDatabaseFixture, createTestApp, type DatabaseFixture } from './helpers.js';

let fixture: DatabaseFixture;

beforeEach(() => {
  fixture = createDatabaseFixture();
});

afterEach(() => {
  fixture.dispose();
});

describe('API smoke skeleton and health readiness', () => {
  it('GET /api returns the documented welcome payload', async () => {
    const response = await request(createTestApp(fixture.db)).get('/api').expect(200);
    expect(response.headers['content-type']).toMatch(/application\/json/);
    expect(response.headers['x-request-id']).toBeTruthy();
    expect(response.headers['x-powered-by']).toBeUndefined();

    const body = apiInfoSchema.parse(response.body);
    expect(body.apiId).toBe(API_ID);
  });

  it('GET /api/health returns the documented readiness payload', async () => {
    const response = await request(createTestApp(fixture.db)).get('/api/health').expect(200);
    expect(response.headers['x-request-id']).toBeTruthy();
    expect(healthResponseSchema.parse(response.body)).toEqual({ status: 'ok' });
  });

  it('GET /api/health returns 503 unavailable when the database is closed', async () => {
    const app = createTestApp(fixture.db);
    fixture.db.close();

    const response = await request(app).get('/api/health').expect(503);
    expect(healthResponseSchema.parse(response.body)).toEqual({ status: 'unavailable' });
    expect(response.headers['x-request-id']).toBeTruthy();
    expect(response.body).not.toHaveProperty('error');
    expect(response.text).not.toMatch(/sqlite|database|stack/i);
  });

  it('unknown API routes return the canonical 404 error envelope', async () => {
    const response = await request(createTestApp(fixture.db))
      .get('/api/does-not-exist')
      .expect(404);
    const body = apiErrorSchema.parse(response.body);
    expect(body.error.code).toBe('NOT_FOUND');
    expect(body.error.requestId).toBe(response.headers['x-request-id']);
  });

  it('malformed JSON returns INVALID_JSON without crashing', async () => {
    const response = await request(createTestApp(fixture.db))
      .post('/api')
      .set('Content-Type', 'application/json')
      .send('{"broken":')
      .expect(400);
    const body = apiErrorSchema.parse(response.body);
    expect(body.error.code).toBe('INVALID_JSON');
    expect(body.error.requestId).toBe(response.headers['x-request-id']);
  });

  it('oversized JSON bodies are rejected with 413 PAYLOAD_TOO_LARGE', async () => {
    const response = await request(createTestApp(fixture.db))
      .post('/api')
      .set('Content-Type', 'application/json')
      .send(JSON.stringify({ padding: 'x'.repeat(20_000) }))
      .expect(413);
    expect(apiErrorSchema.parse(response.body).error.code).toBe('PAYLOAD_TOO_LARGE');
  });
});
