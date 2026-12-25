# API Contract

Base URL (dev): `/api` via Vite proxy on `http://localhost:5173` or directly on
`http://127.0.0.1:3001`. Production-like: same origin on the API host/port.

All JSON responses use `Content-Type: application/json`. Every response includes an `X-Request-Id`
header. No `X-Powered-By` header is sent.

Status legend: **Implemented (G0)** = exists in the scaffold skeleton and is covered by smoke
tests. **Planned (L2–L4)** = specified here; must not be treated as existing until implemented and
tested at the named gate.

**Level 1 note (2026-12-25):** No API changes were made at Level 1. The frontend uses hash routes
(`#/home`, `#/events`, `#/feedback`) and client-only synthetic sample data; it calls only the
existing `GET /api` and `GET /api/health` endpoints for the Home status panel. `GET /api/events`,
`POST /api/feedback`, and `GET /api/feedback` below remain planned.

## Error envelope (implemented)

```json
{
  "error": {
    "code": "NOT_FOUND",
    "message": "The requested API resource was not found.",
    "requestId": "uuid",
    "fieldErrors": { "field": "optional message" }
  }
}
```

- `code`: stable machine-readable string (`NOT_FOUND`, `INVALID_JSON`, `PAYLOAD_TOO_LARGE`,
  `INTERNAL_ERROR` at G0; `VALIDATION_ERROR`, `UNKNOWN_EVENT`, `RATE_LIMITED`, `UNAUTHORIZED`,
  `FORBIDDEN` planned).
- `message`: safe human-readable message; never stack traces, SQL, credentials, or payload echoes.
- `requestId`: optional but always included for implemented error paths.
- `fieldErrors`: optional map for validation failures (planned L2).
- Error responses never reflect executable HTML.

## Implemented endpoints (G0)

### `GET /api`

Welcome endpoint (readiness-neutral).

**200 OK**

```json
{
  "apiId": "event-feedback-management-system-api",
  "name": "Event Feedback Management System API",
  "version": "0.1.0",
  "message": "Event Feedback Management System API is running."
}
```

Contract: `apiInfoSchema` in `packages/contracts/src/index.ts` (strict object).

### `GET /api/health`

Readiness check for the current process.

**200 OK** `{ "status": "ok" }`

When required dependencies exist (L3+ database) and are unavailable, this endpoint must return
**503** `{ "status": "unavailable" }` with no credential, database path, or stack disclosure.

Contract: `healthResponseSchema`.

### Unknown `/api/*` routes (implemented)

**404 Not Found** with the canonical envelope and code `NOT_FOUND`.

### Request body handling (implemented middleware)

- JSON body limit: **16 kb** (`express.json({ limit: '16kb' })`).
- Malformed JSON → **400** `INVALID_JSON`.
- Body larger than limit → **413** `PAYLOAD_TOO_LARGE`.

## Planned endpoints (NOT implemented yet)

### `GET /api/events` — Planned L2

**200 OK**

```json
{
  "events": [
    {
      "id": "evt-seed-001",
      "title": "Community Tech Meetup",
      "description": "Optional short description",
      "eventDate": "2026-01-15"
    }
  ]
}
```

- Deterministic fictional seed events (at least three), clearly marked as sample data (L3 seeds
  replace interim fixture data). Empty list returns `{ "events": [] }` with 200.

### `POST /api/feedback` — Planned L2 (validation), persistent at L3/L4

Request body:

```json
{ "eventId": "evt-seed-001", "rating": 4, "comment": "Great speakers and useful demos." }
```

| Field | Rules |
|---|---|
| `eventId` | Required non-empty string; must reference an existing event. |
| `rating` | Required integer from 1 to 5 inclusive (reject strings, floats, booleans, null). |
| `comment` | Required string; trimmed non-empty; 1–1,000 characters after trimming. |

Responses:

- **201 Created** — exactly one record inserted for that request:
  ```json
  {
    "id": 1,
    "eventId": "evt-seed-001",
    "rating": 4,
    "comment": "Great speakers and useful demos.",
    "createdAt": "2026-12-25T10:00:00.000Z"
  }
  ```
  `createdAt` is a server-generated UTC ISO-8601 timestamp. Response echoes the saved trimmed
  comment and rating.
- **400 Bad Request** — `VALIDATION_ERROR` with `fieldErrors` keyed by field name (e.g. blank
  comment, rating 0/6/2.5/"5", comment over 1,000 characters, missing/unknown fields).
- **404 Not Found** — `UNKNOWN_EVENT` when `eventId` does not exist; no insert occurs.
- **413 Payload Too Large** — body beyond limit.
- **429 Too Many Requests** — when submission throttling is enabled (planned L2+).
- **500 Internal Server Error** — generic `INTERNAL_ERROR`; no partial/duplicate record. Uncertain
  network retries are not promised exactly-once processing unless an idempotency mechanism is
  deliberately designed and tested.

### `GET /api/feedback?eventId=&limit=&offset=` — Planned L2/L3/L4

Query parameters:

| Parameter | Rules | Default |
|---|---|---|
| `eventId` | Optional non-empty string; filters to one event. Unknown event id returns 200 with empty list (or 400 if malformed). | none |
| `limit` | Integer 1–100 | 20 |
| `offset` | Integer ≥ 0 | 0 |

Ordering: newest first by `created_at DESC, id DESC` (stable tiebreaker).

**200 OK**

```json
{
  "items": [
    {
      "id": 1,
      "eventId": "evt-seed-001",
      "eventTitle": "Community Tech Meetup",
      "rating": 4,
      "comment": "Great speakers and useful demos.",
      "createdAt": "2026-12-25T10:00:00.000Z"
    }
  ],
  "pagination": { "limit": 20, "offset": 0, "total": 1, "hasMore": false }
}
```

- **400 Bad Request** — invalid `limit`/`offset` (non-integer, 0, >100, negative offset).
- **401/403** — access denied when reviewer access control applies (ADR-005). Production must fail
  closed until the owner approves an access mechanism; local demo mode is not for public exposure.
- Reviewer-only fields (if later introduced) must be documented here; public exposure is not
  assumed.

## Validation and shared contracts

`packages/contracts` owns runtime Zod schemas and exported types. Backend validation is
authoritative; client validation is only for UX. Product schemas (`eventSchema`,
`createFeedbackSchema`, `feedbackItemSchema`, `paginationSchema`) are added at L2 together with
unit tests for blank/whitespace comments, rating boundaries, unknown types, and length limits.

## HTTP status code summary

| Status | When |
|---|---|
| 200 | Successful GET |
| 201 | Feedback created |
| 400 | Invalid JSON, query params, or body validation failure |
| 401 / 403 | Reviewer access denied where access control applies |
| 404 | Unknown API route or unknown event on submission |
| 413 | JSON body exceeds 16kb limit |
| 429 | Rate limit exceeded (public submission, planned) |
| 500 | Unexpected server error (sanitized) |
| 503 | Health check when a required dependency is unavailable (L3+) |
