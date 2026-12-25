import express, { type Express } from 'express';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { errorHandler } from './middleware/error-handler.js';
import { createErrorBody } from './middleware/api-error.js';
import { requestIdMiddleware } from './middleware/request-id.js';
import { systemRouter } from './routes/system.js';

const MAX_JSON_BODY = '16kb';

/**
 * Builds the Express application. Business routes, validation and persistence
 * are intentionally deferred to Levels 2-4 per the roadmap.
 */
export function createApp(): Express {
  const app = express();
  app.disable('x-powered-by');

  app.use(requestIdMiddleware);
  app.use(express.json({ limit: MAX_JSON_BODY }));

  app.use('/api', systemRouter);

  // In production-like start, serve the built frontend from the same origin.
  const webDist = fileURLToPath(new URL('../../web/dist', import.meta.url));
  if (existsSync(webDist)) {
    app.use(express.static(webDist));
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
