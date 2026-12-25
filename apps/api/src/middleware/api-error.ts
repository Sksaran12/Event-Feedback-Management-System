import type { ApiError } from '@event-feedback/contracts';

export function createErrorBody(
  code: string,
  message: string,
  requestId?: string,
  fieldErrors?: Record<string, string>,
): ApiError {
  const error: ApiError['error'] = { code, message };
  if (requestId) {
    error.requestId = requestId;
  }
  if (fieldErrors) {
    error.fieldErrors = fieldErrors;
  }
  return { error };
}
