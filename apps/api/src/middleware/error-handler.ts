import type { NextFunction, Request, Response } from 'express';
import { createErrorBody } from './api-error.js';

interface BodyParserError extends Error {
  status?: number;
  type?: string;
}

/** Central error handler: maps known failures to the canonical JSON envelope. */
export function errorHandler(err: unknown, req: Request, res: Response, next: NextFunction): void {
  if (res.headersSent) {
    next(err);
    return;
  }

  const candidate = err as BodyParserError;
  const status = typeof candidate?.status === 'number' ? candidate.status : 500;

  if (candidate?.type === 'entity.too.large' || status === 413) {
    res
      .status(413)
      .json(createErrorBody('PAYLOAD_TOO_LARGE', 'Request body is too large.', req.requestId));
    return;
  }

  if (candidate?.type === 'entity.parse.failed' || (status === 400 && err instanceof SyntaxError)) {
    res
      .status(400)
      .json(createErrorBody('INVALID_JSON', 'Request body must be valid JSON.', req.requestId));
    return;
  }

  // Do not leak stack traces, SQL, credentials, or request payloads.
  console.error(
    JSON.stringify({
      level: 'error',
      event: 'unhandled_request_error',
      method: req.method,
      path: req.path,
      requestId: req.requestId,
      errorName: err instanceof Error ? err.name : 'UnknownError',
    }),
  );
  res
    .status(500)
    .json(createErrorBody('INTERNAL_ERROR', 'An unexpected error occurred.', req.requestId));
}
