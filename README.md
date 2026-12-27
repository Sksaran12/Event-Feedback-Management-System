# Event Feedback Management System

A teaching-oriented full-stack web application for collecting attendee feedback for events and
reviewing saved feedback. Built with Vite + vanilla TypeScript (web), Express 5 + TypeScript (API),
shared Zod 4 contracts, and SQLite persistence via `better-sqlite3`.

> **Status: Levels 1–5 implemented locally (2026-12-25); automated checks passing; G6 deployment
> BLOCKED on owner decisions.** Home, Events, Feedback, and Review pages are wired to the API and
> SQLite database. `NODE_ENV=production` fails closed on the review endpoint (`403 FORBIDDEN`)
> until ADR-005 (review access/privacy/retention) is decided and implemented. See
> `docs/evidence/g5-acceptance-report.md`, `docs/SCAFFOLD_VALIDATION.md`, and `docs/ROADMAP.md`.
> Nothing has been deployed or pushed.

## Requirements

- Node.js `22.23.2` (pinned in `.node-version`; Node 22 LTS)
- npm `11.6.2` (bundled with Node)
- Git
- Playwright Chromium browser for browser/accessibility checks: `npx playwright install chromium`
- `better-sqlite3` installs a native binary; Node 22.23.2 on Windows/Linux/macOS is supported by
  prebuilt binaries in the lockfile (verified locally by the test/build gates).

## Quick start

```bash
npm ci                    # reproducible install from package-lock.json
cp .env.example .env      # optional: defaults work without a .env file
npm run dev               # API on http://127.0.0.1:3001, web on http://localhost:5173
```

Open `http://localhost:5173` once the API logs `api_started` (on a slow first start under
`concurrently` the API can take 10–20 seconds; a Vite 502 on `/api/*` before then is expected).
The Vite dev server proxies `/api` to `http://127.0.0.1:3001` (configurable via
`API_PROXY_TARGET`). No wildcard CORS is used.

Pages (hash routes, no server rewrite needed):

- `http://localhost:5173/#/home` — Home with title, purpose, steps, and live API status
- `http://localhost:5173/#/events` — stored fictional events from `GET /api/events` with
  “Give feedback” links (loading/error/retry/empty states)
- `http://localhost:5173/#/feedback` — accessible feedback form (optional `?event=evt-seed-…`
  preselects the event); validates via shared contracts, sends `POST /api/feedback`, shows the
  saved receipt only after 201, retains entries on failure with retry, and blocks duplicate submits
  while pending
- `http://localhost:5173/#/review` — local/demo feedback review list from `GET /api/feedback`
  (optional `?event=evt-seed-…` filter); newest first, 10 per page, event filter, “Load more” with
  inline retry, loading/error/empty states. Local demo only — production returns 403.

On startup the API opens SQLite at `DATABASE_PATH` (default `data/event-feedback.sqlite`, ignored
by Git), applies pending migrations, and inserts deterministic fictional seeds idempotently.

Production-like local run (single service, same origin):

```bash
npm run build
npm start                 # http://127.0.0.1:3001  (serves API + built web from frontend/dist)
```

Local demo review requires non-production mode (`NODE_ENV=development` or `test`); with
`NODE_ENV=production` the review endpoint and page fail closed with 403 until ADR-005 is accepted.

## Commands

| Command | What it does |
|---|---|
| `npm ci` | Clean reproducible install from the committed lockfile |
| `npm run dev` | Build contracts, then run API (watch) and Vite dev server concurrently |
| `npm run build` | Build contracts → API (`tsc`) → web (`vite build`) |
| `npm start` | Run the built API which also serves built web assets |
| `npm run db:migrate` | Apply pending SQL migrations to `DATABASE_PATH` (idempotent) |
| `npm run db:seed` | Insert deterministic fictional events (idempotent) |
| `npm run format:check` / `npm run format` | Check / apply Prettier formatting |
| `npm run lint` | ESLint over the repository |
| `npm run typecheck` | Strict TypeScript in all workspaces |
| `npm run test:unit` | Vitest unit tests (`tests/unit`) |
| `npm run test:integration` | Vitest + Supertest API/DB tests (`tests/integration`) |
| `npm run test:e2e` | Playwright browser tests against the built app with an isolated temp DB (`tests/e2e`) |
| `npm run test:a11y` | Playwright + axe-core accessibility scans (`tests/accessibility`) |
| `npm run security:audit` | `npm audit --audit-level=high` |
| `npm run security:secrets` | Baseline heuristic secret scan over Git-visible files |
| `npm run validate:scaffold` | Validate required paths, manifests, script links, docs, Git hygiene |
| `npm run validate:release` | Fail-closed release evidence check (expected to fail until G6 authorization) |

If `npm run dev` reports `'concurrently' is not recognized`, dev dependencies were pruned from
`node_modules`; restore them with `npm install --include=dev` (or `npm ci`). On Windows without
Visual Studio C++ build tools, if `better-sqlite3` fails to build, run
`npm install --include=dev --ignore-scripts` to use its bundled prebuilt binary. If a fresh
database is being created, close DB Browser for SQLite (or any other SQLite writer) first so it
does not hold a lock during the initial seed write; an already-seeded database can be browsed while
the dev server runs.

All gate commands (including `db:migrate`/`db:seed`) are registered in `Test.lint`. Run
`npm run build` before `test:e2e`/`test:a11y` when frontend sources changed. Browser suites start
their own server on port 3001 and use a fresh temp SQLite database under the OS temp directory
(`tests/support/e2e-server.mjs`), so make sure ports 3001 is free.

## Environment variables

Copy `.env.example` to `.env` if you want to override defaults. `.env` is ignored by Git and is
loaded by the API without overriding variables already set in the environment.

| Variable | Default | Used by |
|---|---|---|
| `NODE_ENV` | `development` | API (`development`/`test`/`production`; production disables review) |
| `API_HOST` | `127.0.0.1` | API bind host |
| `API_PORT` | `3001` | API port (web dev proxy targets this via `API_PROXY_TARGET`) |
| `DATABASE_PATH` | `data/event-feedback.sqlite` | SQLite file path (relative resolves from repo root; `:memory:` supported) |
| `FEEDBACK_RATE_LIMIT_WINDOW_MS` | `60000` | In-memory POST throttle window |
| `FEEDBACK_RATE_LIMIT_MAX` | `30` | Max POST attempts per client IP per window |
| `API_PROXY_TARGET` | `http://127.0.0.1:3001` | Vite dev-server proxy target |

No real credentials belong in this repository. `FEEDBACK_RATE_LIMIT_MAX`/window must be positive
integers; invalid configuration fails startup with a field-name message (no values echoed).

## What exists now

- **Design — editorial paper form:** warm paper background, ink text, serif display headings, one
  vermilion accent, hairline rules, no external fonts/assets. Masthead with wordmark and inline
  navigation (Home · Events · Feedback · Review); responsive at 320px/tablet/desktop with visible
  focus, skip link, reduced-motion handling, and focused error panels/summaries.
- **Web (`frontend`):**
  - Hash router with per-route `document.title`, focus to page `h1` on route change, route
    announcer live region, active nav via `aria-current="page"`, accessible not-found page.
  - Typed API client (`src/services/api.ts`) using shared Zod contracts, `ApiError` codes/status/
    fieldErrors/requestId, strict expected-status handling (201 for POST).
  - Home, Events, Feedback, Review pages with loading/empty/error/retry/success/pending states and
    safe DOM rendering (`textContent` only).
  - Shared feedback validation (`src/features/feedback/validation.ts`) reusing contract schemas.
- **API (`backend/api`):**
  - `GET /api` welcome, `GET /api/health` DB-aware readiness (200/503).
  - `GET /api/events`, `POST /api/feedback` (201 receipt; 400 `VALIDATION_ERROR` + `fieldErrors`;
    404 `UNKNOWN_EVENT`; 413; 429 throttle with headers), `GET /api/feedback` (paginated/filtered;
    400 invalid query; 403 in production).
  - Canonical error envelope, `X-Request-Id`, no `X-Powered-By`, 16kb JSON limit, structured
    metadata-only logs, graceful shutdown, static asset serving.
  - SQLite persistence with versioned migrations, deterministic seeds, parameterized repositories,
    `PRAGMA foreign_keys = ON`, DB CHECK constraints, and in-memory submission throttle.
- **Contracts (`backend/contracts`):** welcome/health/error plus events, feedback submission/
  receipt/list item, pagination, and review query Zod schemas, limits/labels/messages, and
  `toFieldErrors`.
- **Database:** `backend/database/migrations/0001_create_events.sql`,
  `0002_create_feedback.sql`, `backend/database/seeds/events.json` (4 fictional events).

**Not present / blocked:** deployment, hosting configuration, HTTPS, backups/restore drill,
reviewer authentication/access control (ADR-005), production operations (ADR-007), independent
human accessibility/security audits, remote CI. `npm run validate:release` fails closed until G5/G6
evidence and explicit owner authorization exist.

## Data and migrations

SQLite schema and constraints are documented in `docs/DATA_MODEL.md`; API details in
`docs/API.md`. Database files live under `data/` (Git-ignored) or an OS temp directory for tests;
never commit database files or real feedback. Development/test data is synthetic; seeds are
fictional events only.

## Project documentation

- [docs/PRD.md](docs/PRD.md) — full Master PRD (authoritative scope and gates)
- [AGENTS.md](AGENTS.md) — engineering rules and definition of done
- [memory.md](memory.md) — durable project memory and current phase
- [decision.md](decision.md) — architecture decision register (ADRs, pending owner decisions)
- [workflows.md](workflows.md) — bootstrap, dev, testing, debugging, and release workflows
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — components, request flow, boundaries
- [docs/API.md](docs/API.md) — implemented endpoint contracts
- [docs/DATA_MODEL.md](docs/DATA_MODEL.md) — schema, constraints, migrations, seeds
- [docs/ROADMAP.md](docs/ROADMAP.md) — phased plan, owners, status, evidence
- [docs/TEST_PLAN.md](docs/TEST_PLAN.md) — test cases mapped to FR-01–FR-11
- [docs/THREAT_MODEL.md](docs/THREAT_MODEL.md) — assets, threats, implemented mitigations
- [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) — proposed deployment, backups, rollback
- [docs/SCAFFOLD_VALIDATION.md](docs/SCAFFOLD_VALIDATION.md) — actual G0 validation evidence
- [docs/evidence/g1-acceptance.md](docs/evidence/g1-acceptance.md) — G1 frontend evidence
- [docs/evidence/g5-acceptance-report.md](docs/evidence/g5-acceptance-report.md) — L2–L5 checks,
  FR matrix, limitations
- [docs/evidence/accessibility-manual-review.md](docs/evidence/accessibility-manual-review.md) —
  developer self-review of keyboard/focus/contrast/zoom
- [docs/evidence/security-review.md](docs/evidence/security-review.md) — developer self-review of
  threats and security checks
- [docs/evidence/deployment-smoke-test.md](docs/evidence/deployment-smoke-test.md) — local
  production-like smoke results (staging not performed; G6 blocked)
- [references/](references/README.md) — official source register and verification log
- `Ponytail.rtk`, `standards.config`, `Test.lint` — project-defined JSON policy manifests

## License / use

Private teaching project (`UNLICENSED` in `package.json`). Do not deploy or expose publicly until
the release gates and owner decisions in `decision.md` (ADR-005, ADR-007) are complete.
