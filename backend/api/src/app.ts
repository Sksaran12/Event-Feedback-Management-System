import express, { type Express } from 'express';
import { existsSync } from 'node:fs';
import { sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { SqliteDatabase } from './db/database.js';
import { errorHandler } from './middleware/error-handler.js';
import { createErrorBody } from './middleware/api-error.js';
import { DEFAULT_FEEDBACK_RATE_LIMIT, type RateLimitOptions } from './middleware/rate-limit.js';
import { requestIdMiddleware } from './middleware/request-id.js';
import { securityHeadersMiddleware } from './middleware/security-headers.js';
import { createEventsRouter } from './routes/events.js';
import { createFeedbackRouter, type NodeEnvironment } from './routes/feedback.js';
import { createSystemRouter } from './routes/system.js';

const MAX_JSON_BODY = '16kb';

export interface AppOptions {
  /** Open SQLite connection (migrated; see `runMigrations`). */
  readonly db: SqliteDatabase;
  /** Defaults to `development`; `production` fails the review route closed. */
  readonly nodeEnv?: NodeEnvironment;
  /** Submission throttle; defaults to 30 requests/minute per client. */
  readonly feedbackRateLimit?: RateLimitOptions | false;
}

/**
 * Builds the Express application: welcome/health, events, feedback submission
 * and review listing, optional static frontend assets, and the canonical JSON
 * error envelope. Persistence is injected so tests can use temporary databases.
 */
export function createApp(options: AppOptions): Express {
  const app = express();
  const nodeEnv = options.nodeEnv ?? 'development';
  const rateLimit =
    options.feedbackRateLimit === undefined
      ? DEFAULT_FEEDBACK_RATE_LIMIT
      : options.feedbackRateLimit;

  app.disable('x-powered-by');

  app.use(securityHeadersMiddleware({ nodeEnv }));
  app.use(requestIdMiddleware);
  app.use(express.json({ limit: MAX_JSON_BODY }));

  app.use('/api', createSystemRouter(options.db));
  app.use('/api/events', createEventsRouter(options.db));
  app.use('/api/feedback', createFeedbackRouter({ db: options.db, nodeEnv, rateLimit }));

  // In production-like start, serve the built frontend from the same origin.
  const webDist = fileURLToPath(new URL('../../../frontend/dist', import.meta.url));
  if (existsSync(webDist)) {
    // HTML must always revalidate so a cached shell never pairs with stale assets;
    // Vite-fingerprinted assets under /assets/ can be cached immutably.
    app.use(
      express.static(webDist, {
        setHeaders(res, filePath) {
          if (filePath.endsWith('index.html')) {
            res.setHeader('Cache-Control', 'no-cache');
          } else if (filePath.includes(`${sep}assets${sep}`)) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          }
        },
      }),
    );
  }

  // Unknown API routes return the canonical JSON error envelope.
  app.use('/api', (req, res) => {
    res
      .status(404)
      .json(
        createErrorBody('NOT_FOUND', 'The requested API resource was not found.', req.requestId),
      );
  });

  app.use(errorHandler);

  return app;
}
