import { Router } from 'express';
import { eventsResponseSchema } from '@event-feedback/contracts';
import type { SqliteDatabase } from '../db/database.js';
import { listEvents } from '../repositories/events-repository.js';

/** `GET /api/events` - deterministic list of stored (seeded) events. */
export function createEventsRouter(db: SqliteDatabase): Router {
  const router = Router();

  router.get('/', (_req, res) => {
    const payload = eventsResponseSchema.parse({ events: listEvents(db) });
    res.status(200).json(payload);
  });

  return router;
}
