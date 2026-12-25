import { Router } from 'express';
import {
  API_ID,
  apiInfoSchema,
  healthResponseSchema,
  type ApiInfo,
  type HealthResponse,
} from '@event-feedback/contracts';
import { isDatabaseHealthy, type SqliteDatabase } from '../db/database.js';

/** Welcome and readiness routes mounted at `/api`. */
export function createSystemRouter(db: SqliteDatabase): Router {
  const router = Router();

  // GET /api - welcome endpoint (readiness-neutral).
  router.get('/', (_req, res) => {
    const payload: ApiInfo = apiInfoSchema.parse({
      apiId: API_ID,
      name: 'Event Feedback Management System API',
      version: '0.1.0',
      message: 'Event Feedback Management System API is running.',
    });
    res.status(200).json(payload);
  });

  // GET /api/health - ready only while the database connection answers; no
  // paths, credentials, or driver details are disclosed in the response.
  router.get('/health', (_req, res) => {
    const healthy = isDatabaseHealthy(db);
    const payload: HealthResponse = healthResponseSchema.parse({
      status: healthy ? 'ok' : 'unavailable',
    });
    res.status(healthy ? 200 : 503).json(payload);
  });

  return router;
}
