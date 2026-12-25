import type { NextFunction, Request, Response } from 'express';
import { createErrorBody } from './api-error.js';

export interface RateLimitOptions {
  /** Window length in milliseconds. */
  readonly windowMs: number;
  /** Maximum attempts allowed per client key within one window. */
  readonly max: number;
}

/** Default submission throttle: 30 attempts per minute per client address. */
export const DEFAULT_FEEDBACK_RATE_LIMIT: RateLimitOptions = {
  windowMs: 60_000,
  max: 30,
};

interface WindowBucket {
  count: number;
  resetAt: number;
}

const MAX_TRACKED_CLIENTS = 1_000;

/**
 * In-memory fixed-window limiter keyed by the direct client address. State is
 * process-local, never persisted, and pruned so memory stays bounded. Used to
 * blunt accidental or scripted feedback floods before validation and writes.
 */
export function createRateLimiter(options: RateLimitOptions) {
  const buckets = new Map<string, WindowBucket>();

  function pruneExpired(now: number): void {
    for (const [key, bucket] of buckets) {
      if (bucket.resetAt <= now) {
        buckets.delete(key);
      }
    }
  }

  return function rateLimitMiddleware(req: Request, res: Response, next: NextFunction): void {
    const now = Date.now();
    if (buckets.size >= MAX_TRACKED_CLIENTS) {
      pruneExpired(now);
    }
    const key = req.ip ?? req.socket.remoteAddress ?? 'unknown';
    let bucket = buckets.get(key);
    if (bucket === undefined || bucket.resetAt <= now) {
      bucket = { count: 0, resetAt: now + options.windowMs };
      buckets.set(key, bucket);
    }
    bucket.count += 1;

    const remaining = Math.max(0, options.max - bucket.count);
    res.setHeader('RateLimit-Limit', String(options.max));
    res.setHeader('RateLimit-Remaining', String(remaining));

    if (bucket.count > options.max) {
      const retryAfterSeconds = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSeconds));
      res
        .status(429)
        .json(
          createErrorBody(
            'RATE_LIMITED',
            'Too many feedback submissions. Please wait and try again.',
            req.requestId,
          ),
        );
      return;
    }
    next();
  };
}
