import { describe, expect, it } from 'vitest';
import {
  API_ID,
  apiErrorSchema,
  apiInfoSchema,
  healthResponseSchema,
} from '@event-feedback/contracts';

describe('scaffold API contracts', () => {
  it('accepts a valid welcome payload', () => {
    const parsed = apiInfoSchema.parse({
      apiId: API_ID,
      name: 'Event Feedback Management System API',
      version: '0.1.0',
      message: 'running',
    });
    expect(parsed.apiId).toBe(API_ID);
  });

  it('rejects a welcome payload with missing fields', () => {
    const result = apiInfoSchema.safeParse({ apiId: API_ID });
    expect(result.success).toBe(false);
  });

  it('accepts only known health statuses', () => {
    expect(healthResponseSchema.safeParse({ status: 'ok' }).success).toBe(true);
    expect(healthResponseSchema.safeParse({ status: 'degraded' }).success).toBe(false);
  });

  it('validates the canonical error envelope', () => {
    const parsed = apiErrorSchema.parse({
      error: { code: 'NOT_FOUND', message: 'Missing resource.', requestId: 'req-1' },
    });
    expect(parsed.error.code).toBe('NOT_FOUND');

    const missingCode = apiErrorSchema.safeParse({ error: { message: 'Missing resource.' } });
    expect(missingCode.success).toBe(false);
  });

  it('rejects empty error codes and messages', () => {
    expect(apiErrorSchema.safeParse({ error: { code: '', message: 'x' } }).success).toBe(false);
    expect(apiErrorSchema.safeParse({ error: { code: 'X', message: '' } }).success).toBe(false);
  });
});
