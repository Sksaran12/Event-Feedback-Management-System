import { z } from 'zod';

/** Stable API identifier returned by the welcome endpoint. */
export const API_ID = 'event-feedback-management-system-api' as const;

/** Response contract for GET /api (scaffold welcome endpoint). */
export const apiInfoSchema = z
  .object({
    apiId: z.literal(API_ID),
    name: z.literal('Event Feedback Management System API'),
    version: z.string().min(1),
    message: z.string().min(1),
  })
  .strict();

/** Response contract for GET /api/health. 503 responses use status "unavailable". */
export const healthStatusSchema = z.enum(['ok', 'unavailable']);

export const healthResponseSchema = z
  .object({
    status: healthStatusSchema,
  })
  .strict();

/** Canonical error envelope for all JSON API errors. */
export const apiErrorSchema = z
  .object({
    error: z
      .object({
        code: z.string().min(1),
        message: z.string().min(1),
        requestId: z.string().min(1).optional(),
        fieldErrors: z.record(z.string(), z.string()).optional(),
      })
      .strict(),
  })
  .strict();

export type ApiInfo = z.infer<typeof apiInfoSchema>;
export type HealthStatus = z.infer<typeof healthStatusSchema>;
export type HealthResponse = z.infer<typeof healthResponseSchema>;
export type ApiError = z.infer<typeof apiErrorSchema>;
