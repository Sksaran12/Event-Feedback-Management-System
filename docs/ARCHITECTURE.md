# Architecture

Status: G0 scaffold baseline plus Level 1 frontend pages (implemented 2026-12-25, awaiting G1 gate
review). Backend/database items below are **planned** unless marked implemented.

## 1. System context

```text
Attendee / Reviewer
       |
  Accessible web pages (apps/web, Vite + vanilla TypeScript)
       |
  Typed HTTP client (apps/web/src/services/api.ts) -> /api/*
       |
  Express routes (apps/api/src/routes) -> middleware (request id, JSON limit, errors)
       |
  [L2+] validation with packages/contracts -> feedback service -> repository
       |
  [L3+] parameterized SQL via SQLite driver -> persistent SQLite database
       |
  [L3+] Versioned migrations (database/migrations) + deterministic seeds (database/seeds)
```

Shared contracts (`packages/contracts`) hold Zod schemas and inferred TypeScript types used by the
API (authoritative server-side validation) and the web client (response validation / hints).

## 2. Repository components

| Path | Responsibility | G0 state |
|---|---|---|
| `apps/web` | Vite 8 + vanilla TypeScript + semantic HTML/CSS. Pages, components, API client, styles. | L1: hash-routed pages (Home, Events, Feedback, Not found), sample events data, client-only feedback validation, API client for welcome/health status. |
| `apps/api` | Express 5 + TypeScript API, env validation, middleware, routes, future services/repositories/db. | Welcome `GET /api`, readiness `GET /api/health`, 404 JSON envelope, error handler, request id, 16kb JSON limit, graceful shutdown implemented. |
| `packages/contracts` | Shared Zod schemas/types (`@event-feedback/contracts`). | Welcome/health/error contracts implemented; product schemas planned L2/L4. |
| `database` | Versioned SQL migrations and deterministic seeds. | Reserved empty folders (`.gitkeep`); no DB at G0. |
| `tests` | Unit, integration, e2e, accessibility, fixtures. | Baseline scaffold smoke tests implemented. |
| `scripts` | Scaffold validator, release evidence check, baseline secret scan. | Implemented. |
| `docs`, `references` | Governance, contracts, plans, validation evidence, source register. | Populated at G0. |

## 3. Request flow (current implementation)

1. Client calls `GET /api` or `GET /api/health` (through Vite proxy on 5173 in dev, or same origin
   on 3001 in production-like mode).
2. `requestIdMiddleware` assigns a UUID to `req.requestId` and sets `X-Request-Id` on the response.
3. `express.json({ limit: '16kb' })` parses JSON bodies; malformed JSON or oversized bodies are
   passed to the central error handler.
4. `systemRouter` returns contract-validated JSON payloads (`apiInfoSchema`, `healthResponseSchema`).
5. Unknown `/api/*` paths return the canonical 404 error envelope.
6. `errorHandler` maps known body-parser errors to `INVALID_JSON` (400) / `PAYLOAD_TOO_LARGE`
   (413) and maps any unexpected error to `INTERNAL_ERROR` (500) without leaking stack traces; it
   logs only structured metadata (event name, method, path, request id, error name).
7. In production-like mode (`apps/api/dist/server.js`), static files from `apps/web/dist` are served
   on the same origin when present.

Planned flow for feedback submission (L2–L4): route → contract validation → service (business
rules, event existence) → repository (parameterized insert) → 201 response with saved id and UTC
timestamp; only after a successful server response does the UI show confirmation.

## 4. Boundaries and design rules

- Routes/middleware handle HTTP only; business rules live in services; SQL lives in repositories.
- Browser UI never accesses database internals; it only calls the documented HTTP API.
- Validation is authoritative on the server using shared Zod schemas; client-side validation is a
  UX convenience only. L1 has an interim browser-only validator (`apps/web/src/features/feedback/validation.ts`)
  because the submission endpoint does not exist until L2/L4; it is not a security boundary.
- Errors use one envelope: `{ "error": { "code", "message", "requestId"?, "fieldErrors"? } }`.
- No wildcard CORS: development uses the Vite proxy; production uses same-origin.
- Environment configuration is validated at API startup (`apps/api/src/config/env.ts`).
- Static skeleton at G0 is intentionally small; no product routes exist before their authorized
  level (see `docs/ROADMAP.md`).

## 5. Key architecture decisions

See `decision.md`: ADR-001 stack/layout, ADR-002 SQLite persistence/migrations, ADR-003 API
contract, ADR-004 validation, ADR-005 review access/privacy (owner decision pending), ADR-006
tooling, ADR-007 deployment (owner decision pending).

## 6. Planned evolution by level

| Level | Architectural additions |
|---|---|
| L1 | Web pages (Home, Events, Feedback) with navigation, accessible form, seeded sample events in the client; no backend persistence. |
| L2 | Express events/feedback routes, validation contracts, feedback receipt endpoint, review display skeleton; interim data marked nonpersistent. |
| L3 | SQLite driver, SQL migrations, seeds, feedback repository, event/rating constraints, indices, restart-persistence test; remove interim persistence. |
| L4 | Real frontend ↔ API integration: POST submission, GET review list, loading/error/retry states, e2e tests. |
| L5 | Final UI polish, accessibility/security reviews, production-like smoke test, release documentation. |
| G6 | Approved hosting/deployment (requires ADR-005 and ADR-007 acceptance). |
