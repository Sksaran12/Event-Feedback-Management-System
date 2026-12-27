import {
  apiErrorSchema,
  apiInfoSchema,
  createFeedbackSchema,
  eventsResponseSchema,
  feedbackListResponseSchema,
  feedbackReceiptSchema,
  healthResponseSchema,
  type ApiInfo,
  type Event,
  type FeedbackInput,
  type FeedbackListResponse,
  type FeedbackReceipt,
  type HealthResponse,
} from '@event-feedback/contracts';

export interface ApiErrorOptions {
  readonly code: string;
  readonly message: string;
  /** HTTP status, or null when the request never reached the server. */
  readonly status: number | null;
  readonly fieldErrors?: Readonly<Record<string, string>>;
  readonly requestId?: string;
}

/** Typed failure surfaced by the API client (network, HTTP, or invalid payload). */
export class ApiError extends Error {
  readonly code: string;
  readonly status: number | null;
  readonly fieldErrors: Readonly<Record<string, string>>;
  readonly requestId: string | undefined;

  constructor(options: ApiErrorOptions) {
    super(options.message);
    this.name = 'ApiError';
    this.code = options.code;
    this.status = options.status;
    this.fieldErrors = options.fieldErrors ?? {};
    this.requestId = options.requestId;
  }
}

const NETWORK_ERROR_MESSAGE = 'We could not reach the server. Check your connection and try again.';
const UNEXPECTED_RESPONSE_MESSAGE = 'The server returned an unexpected response. Please try again.';

/** Returns a safe, user-facing message for any error. */
export function errorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError && error.message.length > 0) {
    return error.message;
  }
  return fallback;
}

interface SchemaLike<T> {
  safeParse(value: unknown): { success: true; data: T } | { success: false };
}

function parsePayload<T>(schema: SchemaLike<T>, payload: unknown, status: number | null): T {
  const parsed = schema.safeParse(payload);
  if (!parsed.success) {
    throw new ApiError({
      code: 'INVALID_RESPONSE',
      message: UNEXPECTED_RESPONSE_MESSAGE,
      status,
    });
  }
  return parsed.data;
}

interface RequestOptions {
  readonly method?: 'GET' | 'POST';
  readonly body?: unknown;
  readonly expectedStatus: number;
}

async function requestJson(path: string, options: RequestOptions): Promise<unknown> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  let body: string | undefined;
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(options.body);
  }

  let response: Response;
  try {
    const init: RequestInit = { method: options.method ?? 'GET', headers };
    if (body !== undefined) {
      init.body = body;
    }
    response = await fetch(path, init);
  } catch {
    throw new ApiError({ code: 'NETWORK_ERROR', message: NETWORK_ERROR_MESSAGE, status: null });
  }

  let payload: unknown;
  let hasJson: boolean;
  try {
    payload = await response.json();
    hasJson = true;
  } catch {
    hasJson = false;
  }

  if (!response.ok) {
    const parsedError = apiErrorSchema.safeParse(payload);
    if (parsedError.success) {
      const { code, message, fieldErrors, requestId } = parsedError.data.error;
      throw new ApiError({
        code,
        message,
        status: response.status,
        ...(fieldErrors !== undefined ? { fieldErrors } : {}),
        ...(requestId !== undefined ? { requestId } : {}),
      });
    }
    throw new ApiError({
      code: 'HTTP_ERROR',
      message: 'The server could not complete the request. Please try again.',
      status: response.status,
    });
  }

  if (!hasJson || response.status !== options.expectedStatus) {
    throw new ApiError({
      code: 'INVALID_RESPONSE',
      message: UNEXPECTED_RESPONSE_MESSAGE,
      status: response.status,
    });
  }
  return payload;
}

/** GET /api - welcome payload used by the home status panel. */
export async function fetchApiInfo(): Promise<ApiInfo> {
  const payload = await requestJson('/api', { expectedStatus: 200 });
  return parsePayload(apiInfoSchema, payload, 200);
}

/** GET /api/health - accepts 200 ready and 503 unavailable readiness payloads. */
export async function fetchHealth(): Promise<HealthResponse> {
  let response: Response;
  try {
    response = await fetch('/api/health', { headers: { Accept: 'application/json' } });
  } catch {
    throw new ApiError({ code: 'NETWORK_ERROR', message: NETWORK_ERROR_MESSAGE, status: null });
  }
  if (response.status !== 200 && response.status !== 503) {
    throw new ApiError({
      code: 'HTTP_ERROR',
      message: 'The health check could not be completed. Please try again.',
      status: response.status,
    });
  }
  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new ApiError({
      code: 'INVALID_RESPONSE',
      message: UNEXPECTED_RESPONSE_MESSAGE,
      status: response.status,
    });
  }
  return parsePayload(healthResponseSchema, payload, response.status);
}

/** GET /api/events - stored (seeded) sample events for the events page and form. */
export async function fetchEvents(): Promise<Event[]> {
  const payload = await requestJson('/api/events', { expectedStatus: 200 });
  return parsePayload(eventsResponseSchema, payload, 200).events;
}

/** POST /api/feedback - resolves only after the server confirms 201 Created. */
export async function createFeedback(input: FeedbackInput): Promise<FeedbackReceipt> {
  const body = createFeedbackSchema.parse(input);
  const payload = await requestJson('/api/feedback', {
    method: 'POST',
    body,
    expectedStatus: 201,
  });
  return parsePayload(feedbackReceiptSchema, payload, 201);
}

export interface FeedbackListParams {
  readonly eventId?: string;
  readonly limit?: number;
  readonly offset?: number;
}

/** GET /api/feedback - newest-first review listing with pagination. */
export async function fetchFeedback(
  params: FeedbackListParams = {},
): Promise<FeedbackListResponse> {
  const search = new URLSearchParams();
  if (params.eventId !== undefined && params.eventId !== '') {
    search.set('eventId', params.eventId);
  }
  if (params.limit !== undefined) {
    search.set('limit', String(params.limit));
  }
  if (params.offset !== undefined) {
    search.set('offset', String(params.offset));
  }
  const query = search.toString();
  const payload = await requestJson(`/api/feedback${query === '' ? '' : `?${query}`}`, {
    expectedStatus: 200,
  });
  return parsePayload(feedbackListResponseSchema, payload, 200);
}
