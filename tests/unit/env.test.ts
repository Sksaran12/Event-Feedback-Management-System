import { basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { DEFAULT_DATABASE_PATH, loadEnv, type AppEnv } from '../../backend/api/src/config/env.js';

const REPO_ROOT = resolve(fileURLToPath(new URL('../../', import.meta.url)));

describe('API environment configuration', () => {
  it('provides safe local defaults when no variables are set', () => {
    const env: AppEnv = loadEnv({});
    expect(env.NODE_ENV).toBe('development');
    expect(env.API_HOST).toBe('127.0.0.1');
    expect(env.API_PORT).toBe(3001);
    expect(env.DATABASE_PATH).toBe(DEFAULT_DATABASE_PATH);
    expect(env.DATABASE_PATH).toBe(resolve(REPO_ROOT, 'data', 'event-feedback.sqlite'));
    expect(basename(env.DATABASE_PATH)).toBe('event-feedback.sqlite');
    expect(env.FEEDBACK_RATE_LIMIT_WINDOW_MS).toBe(60_000);
    expect(env.FEEDBACK_RATE_LIMIT_MAX).toBe(30);
  });

  it('resolves relative database paths from the repository root, not the cwd', () => {
    const env = loadEnv({ DATABASE_PATH: 'data/custom-test.sqlite', NODE_ENV: 'test' });
    expect(env.DATABASE_PATH).toBe(resolve(REPO_ROOT, 'data', 'custom-test.sqlite'));
    expect(env.NODE_ENV).toBe('test');
  });

  it('keeps :memory: and absolute database paths unchanged', () => {
    expect(loadEnv({ DATABASE_PATH: ':memory:' }).DATABASE_PATH).toBe(':memory:');
    const absolute = resolve(REPO_ROOT, 'tmp-dir', 'feedback.sqlite');
    expect(loadEnv({ DATABASE_PATH: absolute }).DATABASE_PATH).toBe(absolute);
  });

  it('coerces numeric strings for port and throttle settings', () => {
    const env = loadEnv({
      API_PORT: '4000',
      FEEDBACK_RATE_LIMIT_WINDOW_MS: '120000',
      FEEDBACK_RATE_LIMIT_MAX: '5',
    });
    expect(env.API_PORT).toBe(4000);
    expect(env.FEEDBACK_RATE_LIMIT_WINDOW_MS).toBe(120_000);
    expect(env.FEEDBACK_RATE_LIMIT_MAX).toBe(5);
  });

  it.each([
    ['API_PORT', 'abc'],
    ['API_PORT', '70000'],
    ['API_PORT', '0'],
    ['NODE_ENV', 'staging'],
    ['API_HOST', '   '],
    ['DATABASE_PATH', '   '],
    ['FEEDBACK_RATE_LIMIT_MAX', '0'],
    ['FEEDBACK_RATE_LIMIT_WINDOW_MS', '-5'],
  ])('rejects invalid %s=%s without echoing the value', (key, value) => {
    let thrown: unknown;
    try {
      loadEnv({ [key]: value });
    } catch (error) {
      thrown = error;
    }
    expect(thrown).toBeInstanceOf(Error);
    const message = (thrown as Error).message;
    expect(message).toContain('Invalid environment configuration');
    expect(message).toContain(key);
    expect(message).not.toContain(value.trim() === '' ? 'never-matches' : value);
  });
});
