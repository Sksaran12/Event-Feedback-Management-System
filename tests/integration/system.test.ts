import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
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

  it('sets safe baseline response headers on API responses', async () => {
    const response = await request(createTestApp(fixture.db)).get('/api').expect(200);
    expect(response.headers['x-content-type-options']).toBe('nosniff');
    expect(response.headers['referrer-policy']).toBe('no-referrer');
    expect(response.headers['x-frame-options']).toBe('DENY');
    expect(response.headers['permissions-policy']).toBe('camera=(), microphone=(), geolocation=()');
    const csp = String(response.headers['content-security-policy']);
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("script-src 'self'");
    expect(csp).toContain("connect-src 'self'");
    expect(csp).not.toContain('ws:');
    expect(response.headers['strict-transport-security']).toBeUndefined();

    const devCsp = String(
      (
        await request(createTestApp(fixture.db, { nodeEnv: 'development' }))
          .get('/api')
          .expect(200)
      ).headers['content-security-policy'],
    );
    expect(devCsp).toContain("connect-src 'self' ws: wss:");
  });

  it('hardens CSP in production and emits HSTS only on secure requests', async () => {
    const app = createTestApp(fixture.db, { nodeEnv: 'production' });
    const plain = await request(app).get('/api/health').expect(200);
    expect(String(plain.headers['content-security-policy'])).toContain("connect-src 'self'");
    expect(String(plain.headers['content-security-policy'])).not.toContain('ws:');
    expect(plain.headers['strict-transport-security']).toBeUndefined();

    // Express trusts the forwarded protocol only when explicitly configured by the deployment.
    app.set('trust proxy', 1);
    const secure = await request(app)
      .get('/api/health')
      .set('X-Forwarded-Proto', 'https')
      .expect(200);
    expect(secure.headers['strict-transport-security']).toBe('max-age=31536000; includeSubDomains');
  });

  it('applies security headers to canonical error responses too', async () => {
    const response = await request(createTestApp(fixture.db)).get('/api/missing').expect(404);
    expect(response.headers['x-content-type-options']).toBe('nosniff');
    expect(response.headers['content-security-policy']).toContain("default-src 'self'");
  });

  it.skipIf(!existsSync(resolve('frontend/dist/index.html')))(
    'serves the built HTML shell with no-cache and critical styles',
    async () => {
      const response = await request(createTestApp(fixture.db)).get('/').expect(200);
      expect(response.headers['cache-control']).toContain('no-cache');
      expect(response.text).toContain('class="app-boot"');
      expect(response.text).toContain('Critical shell styles');
      expect(response.text).toContain('/favicon.svg');
      expect(response.text).toContain('viewBox="0 0 40 40"');
    },
  );
});
