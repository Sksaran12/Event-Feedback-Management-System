# Architecture

Status: **Levels 1–5 implemented (2026-12-25)** — frontend pages, Express API, shared Zod
contracts, SQLite persistence with migrations/seeds, frontend↔backend integration, and review
page. G6 deployment is not done and remains blocked on owner decisions ADR-005 (review
access/privacy/retention) and ADR-007 (hosting).

## 1. System context

```text
Attendee / Reviewer (browser, hash routes: #/home, #/events, #/feedback, #/review)
       |
  Accessible web pages (frontend, Vite + vanilla TypeScript)
       |
  Typed HTTP client (frontend/src/services/api.ts) -> /api/*
       |
  Express routes (backend/api/src/routes: system, events, feedback)
       |  middleware: X-Request-Id, express.json(16kb), in-memory POST throttle, error handler
       |
  Business rules (backend/api/src/services/feedback-service.ts) + validation (backend/contracts)
       |
  Repositories (parameterized better-sqlite3 statements) -> persistent SQLite file
       |
  Versioned migrations (backend/database/migrations) + deterministic seeds (backend/database/seeds/events.json)
```

Shared contracts (`backend/contracts`) hold Zod 4 schemas and inferred TypeScript types used by
the API (authoritative server-side validation and response parsing) and the web client (UX
validation hints and response/error validation).

## 2. Repository components

| Path | Responsibility | Current state |
|---|---|---|
| `frontend` | Vite 8 + vanilla TypeScript + semantic HTML/CSS. Pages, router, API client, states, styles. | L4/L5: hash routes Home, Events, Feedback, Review, Not found; real API integration (loading/error/retry/empty/success/pending states); shared validation; safe DOM rendering; responsive Inter + indigo card-based SaaS UI with bundled webfont/icons and local event imagery. |
| `backend/api` | Express 5 + TypeScript API. Config, middleware, routes, services, repositories, SQLite db/migrations/seeds. | `GET /api`, `GET /api/health` (DB-aware 200/503), `GET /api/events`, `POST /api/feedback` (201/400/404/413/429), `GET /api/feedback` (paginated/filtered; 403 fail-closed in production), static built web assets, canonical error envelope, graceful shutdown. |
| `backend/contracts` | Shared Zod schemas/types (`@event-feedback/contracts`). | Welcome/health/error, events, feedback submission, receipt, list item, pagination, query schemas, limits/messages, `toFieldErrors`. |
| `database` | Versioned SQL migrations and deterministic seeds. | `0001_create_events.sql`, `0002_create_feedback.sql`, `seeds/events.json` (4 fictional events). |
| `tests` | Unit, integration, e2e, accessibility, support helpers. | Unit (validators/service/env/web foundation), integration (system/events/feedback/database), Playwright e2e (smoke, navigation, feedback, review), a11y axe scans. |
| `scripts` | Scaffold validator, release evidence check, baseline secret scan. | Implemented; `validate:release` fails closed until G5/G6 evidence exists. |
| `docs`, `references` | Governance, contracts, plans, evidence, source register. | Updated through L5. |

## 3. Request flow

1. Browser calls `/api/*` (through Vite proxy on 5173 in dev, or same origin on 3001 in
   production-like mode).
2. `securityHeadersMiddleware` sets baseline response headers (CSP, `nosniff`, `Referrer-Policy`,
   `X-Frame-Options`, `Permissions-Policy`, conditional HSTS); `requestIdMiddleware` assigns a UUID
   to `req.requestId` and sets `X-Request-Id`.
3. `express.json({ limit: '16kb' })` parses JSON bodies; malformed/oversized bodies go to the
   central error handler (`INVALID_JSON` 400 / `PAYLOAD_TOO_LARGE` 413).
4. `GET /api` and `GET /api/health` (`systemRouter`) return contract-parsed payloads; health runs a
   lightweight database query and returns 200 `ok` or 503 `unavailable`.
5. `GET /api/events` lists stored seeded events.
6. `POST /api/feedback` runs the in-memory per-client throttle (429 `RATE_LIMITED` with
   `Retry-After`), then `createFeedback` validates the body with `createFeedbackSchema` (400
   `VALIDATION_ERROR` + `fieldErrors`), confirms the event exists (404 `UNKNOWN_EVENT`), inserts
   one row via a prepared statement, and returns the 201 receipt validated with
   `feedbackReceiptSchema`.
7. `GET /api/feedback` returns 403 `FORBIDDEN` when `NODE_ENV=production`; otherwise validates
   `eventId`/`limit`/`offset` (400), queries newest-first with limit/offset and optional event
   filter, and returns `{ items, pagination }` validated with `feedbackListResponseSchema`.
8. Unknown `/api/*` paths return the canonical 404 error envelope.
9. `errorHandler` maps body-parser errors and unexpected errors to the canonical envelope
   (`INTERNAL_ERROR` 500) without leaking stack traces; it logs only structured metadata (event
   name, method, path, request id, error name).
10. In production-like start (`node backend/api/dist/server.js`), built assets from `frontend/dist`
    are served on the same origin when present.

Web flow: each route render is async; pages set `aria-busy` on their content region and show a
loading state, then list/empty/form, or a focused error panel with retry. Feedback submission
shows success only after a 201 receipt, disables the form while pending (preventing duplicate
submits), retains entries on failure, and clears the form only after a confirmed save. The review
page loads events and the first page (limit 10) in parallel, supports event filtering and
"Load more" pagination with inline retry, and announces counts/end-of-list via live regions.

## 4. Boundaries and design rules

- Routes/middleware handle HTTP only; business rules live in services; SQL lives in repositories.
- Browser UI never accesses database internals; it only calls the documented HTTP API.
- Validation is authoritative on the server using shared Zod schemas; client validation reuses
  the same schemas for immediate UX hints and is not a security boundary.
- Errors use one envelope: `{ "error": { "code", "message", "requestId"?, "fieldErrors"? } }`.
- No wildcard CORS: development uses the Vite proxy; production uses same-origin.
- Environment configuration is validated at API startup (`backend/api/src/config/env.ts`).
- All dynamic DOM content renders through `textContent`/safe DOM APIs, never `innerHTML`.
- Production review is fail-closed (403) until ADR-005 is accepted and implemented.

## 5. Key architecture decisions

See `decision.md`: ADR-001 stack/layout, ADR-002 SQLite persistence/migrations (implemented with
`better-sqlite3`), ADR-003 API contract, ADR-004 validation, ADR-005 review access/privacy (owner
decision pending), ADR-006 tooling, ADR-007 deployment (owner decision pending).

## 6. Evolution by level

| Level | Architectural additions | State |
|---|---|---|
| L1 | Web pages (Home, Events, Feedback) with navigation, accessible form, client sample events; no persistence. | Implemented; later rewired to API data at L4. |
| L2 | Express events/feedback routes, shared validation contracts, feedback receipt endpoint, canonical errors, throttle. | Implemented (SQLite-backed from the start; no interim in-memory persistence). |
| L3 | `better-sqlite3` driver, SQL migrations, seeds, repositories, constraints, indexes, restart-persistence test. | Implemented. |
| L4 | Real frontend↔API integration: POST submission, GET review list with filters/pagination, loading/error/retry states, e2e + a11y tests. | Implemented. |
| L5 | UI review/polish, full checks, self-review evidence, production-like smoke, release docs. | Implemented with recorded evidence; manual independent audits not claimed. |
| G6 | Approved hosting/deployment (requires ADR-005 and ADR-007 acceptance and explicit owner authorization). | BLOCKED — owner decisions pending; production review route fails closed. |
