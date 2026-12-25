import { Router, type RequestHandler } from 'express';
import type { SqliteDatabase } from '../db/database.js';
import { createErrorBody } from '../middleware/api-error.js';
import { createRateLimiter, type RateLimitOptions } from '../middleware/rate-limit.js';
import { createFeedback, listFeedback } from '../services/feedback-service.js';

export type NodeEnvironment = 'development' | 'test' | 'production';

export interface FeedbackRouterOptions {
  readonly db: SqliteDatabase;
  readonly nodeEnv: NodeEnvironment;
  /** `false` disables throttling (tests only). */
  readonly rateLimit: RateLimitOptions | false;
}

/**
 * `POST /api/feedback` and `GET /api/feedback` (review listing).
 *
 * Review access follows pending ADR-005: local development/test ("demo mode")
 * may list feedback; production always fails closed with 403 FORBIDDEN until
 * the owner approves a reviewer access-control mechanism.
 */
export function createFeedbackRouter(options: FeedbackRouterOptions): Router {
  const router = Router();

  const submitHandlers: RequestHandler[] = [];
  if (options.rateLimit !== false) {
    submitHandlers.push(createRateLimiter(options.rateLimit));
  }
  submitHandlers.push((req, res) => {
    const outcome = createFeedback(options.db, req.body as unknown);
    if (!outcome.ok) {
      const fieldErrors = 'fieldErrors' in outcome ? outcome.fieldErrors : undefined;
      res
        .status(outcome.status)
        .json(createErrorBody(outcome.code, outcome.message, req.requestId, fieldErrors));
      return;
    }
    res.status(201).json(outcome.receipt);
  });
  router.post('/', ...submitHandlers);

  if (options.nodeEnv === 'production') {
    router.get('/', (req, res) => {
      res
        .status(403)
        .json(
          createErrorBody(
            'FORBIDDEN',
            'Feedback review is disabled in production until reviewer access control is approved and configured.',
            req.requestId,
          ),
        );
    });
  } else {
    router.get('/', (req, res) => {
      const outcome = listFeedback(options.db, req.query);
      if (!outcome.ok) {
        res
          .status(outcome.status)
          .json(createErrorBody(outcome.code, outcome.message, req.requestId, outcome.fieldErrors));
        return;
      }
      res.status(200).json(outcome.page);
    });
  }

  return router;
}
