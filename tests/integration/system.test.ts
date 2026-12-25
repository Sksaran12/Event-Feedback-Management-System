import request from 'supertest';
import { describe, expect, it } from 'vitest';
import {
  API_ID,
  apiErrorSchema,
  apiInfoSchema,
  healthResponseSchema,
} from '@event-feedback/contracts';
import { createApp } from '../../apps/api/src/app.js';

const app = createApp();

describe('G0 API smoke skeleton', () => {
  it('GET /api returns the documented welcome payload', async () => {
    const response = await request(app).get('/api').expect(200);
    expect(response.headers['content-type']).toMatch(/application\/json/);
    expect(response.headers['x-request-id']).toBeTruthy();
    expect(response.headers['x-powered-by']).toBeUndefined();

    const body = apiInfoSchema.parse(response.body);
    expect(body.apiId).toBe(API_ID);
  });

  it('GET /api/health returns the documented readiness payload', async () => {
    const response = await request(app).get('/api/health').expect(200);
    expect(healthResponseSchema.parse(response.body)).toEqual({ status: 'ok' });
  });

  it('unknown API routes return the canonical 404 error envelope', async () => {
    const response = await request(app).get('/api/does-not-exist').expect(404);
    const body = apiErrorSchema.parse(response.body);
    expect(body.error.code).toBe('NOT_FOUND');
    expect(body.error.requestId).toBe(response.headers['x-request-id']);
  });

  it('malformed JSON returns INVALID_JSON without crashing', async () => {
    const response = await request(app)
      .post('/api')
      .set('Content-Type', 'application/json')
      .send('{"broken":')
      .expect(400);
    expect(apiErrorSchema.parse(response.body).error.code).toBe('INVALID_JSON');
  });

  it('oversized JSON bodies are rejected with 413 PAYLOAD_TOO_LARGE', async () => {
    const response = await request(app)
      .post('/api')
      .set('Content-Type', 'application/json')
      .send(JSON.stringify({ padding: 'x'.repeat(20_000) }))
      .expect(413);
    expect(apiErrorSchema.parse(response.body).error.code).toBe('PAYLOAD_TOO_LARGE');
  });
});
