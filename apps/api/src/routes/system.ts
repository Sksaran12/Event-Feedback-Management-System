import { Router } from 'express';
import {
  API_ID,
  apiInfoSchema,
  healthResponseSchema,
  type ApiInfo,
  type HealthResponse,
} from '@event-feedback/contracts';

export const systemRouter = Router();

// GET /api - welcome endpoint (readiness-neutral).
systemRouter.get('/', (_req, res) => {
  const payload: ApiInfo = apiInfoSchema.parse({
    apiId: API_ID,
    name: 'Event Feedback Management System API',
    version: '0.1.0',
    message: 'Event Feedback Management System API is running.',
  });
  res.status(200).json(payload);
});

// GET /api/health - 200 when the process is ready. No dependency checks exist yet (L3+).
systemRouter.get('/health', (_req, res) => {
  const payload: HealthResponse = healthResponseSchema.parse({ status: 'ok' });
  res.status(200).json(payload);
});
