# Project Memory

> Durable, accurate project knowledge. Facts vs assumptions are marked. Last updated: 2026-12-25.

## Project snapshot

- **Name:** Event Feedback Management System (`event-feedback-management-system`)
- **Purpose:** Teaching-oriented full-stack app for collecting attendee feedback (event, rating
  1–5, comment) and reviewing persisted feedback. See `docs/PRD.md`.
- **Repository root:** `F:\WEB_DEVELOPMENT_COURSE\My PROJECT\Event Feedback Management System`
  (local Git repository initialized on branch `main`; no remote configured; nothing pushed).
- **Source PRD file kept at root:** `Event_Feedback_System_Master_PRD_and_Execution_Prompt.md`
  (copy stored at `docs/PRD.md`).

## Approved scope and stack

- **Facts:** Scope is the MVP defined in `docs/PRD.md` §1.3–1.4 (FR-01–FR-11). Out-of-scope items
  are listed in `AGENTS.md`.
- **Owner authorization record:** Owner authorized G0 scaffold and Level 1 frontend pages, then
  pasted the Level 1–5 task list (pages, backend routes, SQLite persistence, integration,
  test/finalize workflow incl. UI improvement, debugging, testing, end-to-end review) as the next
  instruction. This was treated as authorization to implement and test Levels 2–5 locally, stopping
  before any deployment. It is not acceptance of the ADR register and not authorization to push,
  publish, create accounts, or deploy. Recorded in `decision.md` log.
- **Implemented stack (ADR-001, ADR-006):** Node.js 22.23.2 (pinned `.node-version`; engines
  `>=22.23.2 <23`), npm 11.6.2 workspaces, TypeScript 6 strict, Vite 8.4.6 + vanilla TS web,
  Express 5.3 API, shared Zod 4.6 contracts (`@event-feedback/contracts`), ESLint 10 flat config,
  Prettier 3, Vitest 5.1.2 + Supertest, Playwright 1.66 + axe-core 4.14.
- **Persistence (ADR-002, implemented at L3):** SQLite via `better-sqlite3@^13.2.0`
  (+ `@types/better-sqlite3@^9.6.0` dev dep in `apps/api`), verified with Node 22.23.2. Default
  `DATABASE_PATH=data/event-feedback.sqlite` resolved from repo root (absolute paths and
  `:memory:` preserved; `data/`/`*.sqlite` Git-ignored). `PRAGMA foreign_keys = ON` on every
  connection; WAL mode enabled by `openDatabase` (see `apps/api/src/db/database.ts`).
- **ADR status:** ADR-001, 002, 003, 004, 006 are implemented as Proposals whose owner acceptance
  is still pending. ADR-005 (review access/privacy/retention) and ADR-007 (hosting/deployment)
  remain **Proposed; owner decision required** before release or any real-user data collection.

## Current phase

- **Levels 1–5 implemented locally (2026-12-25); automated gates pass; formal owner gate
  acceptance not separately recorded; G6 release is BLOCKED on ADR-005/ADR-007 and explicit owner
  authorization.** Nothing has been deployed, published, or pushed.

## Completed work with evidence (2026-12-25)

### G0 scaffold (committed: `3cd536e`, memory update `7fba16a`)

- Repository scaffold, governance files, tooling, lockfile, runnable welcome/health skeleton,
  baseline tests/scripts; actual checks in `docs/SCAFFOLD_VALIDATION.md`.

### Level 1 frontend (committed: `9fa56bb`, editorial redesign `323735e`)

- Hash-routed Home, Events, Feedback, Not-found pages with skip link, `aria-current` nav, route
  announcer, focus management, client validation, error summary/inline errors, editorial
  paper-form design. Evidence: `docs/evidence/g1-acceptance.md`. At L4 the client-only sample-data
  module was removed and pages were wired to the real API.

### Levels 2–5 (implemented 2026-12-25; uncommitted at time of writing — see Git history)

- **Shared contracts (`packages/contracts/src/index.ts`):** events, feedback submission (strict;
  trimmed eventId/comment, integer rating 1–5, comment 1–1,000), receipt, list item, pagination,
  query (`eventId`, `limit` 1–100 default 20, `offset` ≥0), limits/labels/messages,
  `toFieldErrors` (Map + `Object.fromEntries`, safe against `__proto__`).
- **Backend (`apps/api/src`):**
  - `GET /api`, `GET /api/health` (runs lightweight DB query; 200 `ok` / 503 `unavailable`),
    `GET /api/events`, `POST /api/feedback` (201 receipt; 400 `VALIDATION_ERROR` + `fieldErrors`;
    404 `UNKNOWN_EVENT` incl. FK-race mapping; 413; 429 `RATE_LIMITED`), `GET /api/feedback`
    (paginated/filtered newest-first `created_at DESC, id DESC`; 400 invalid query; 403
    `FORBIDDEN` whenever `NODE_ENV=production`), static serving of `apps/web/dist` when present,
    canonical error envelope, unknown `/api` 404, structured metadata-only logs, graceful shutdown.
  - In-memory fixed-window throttle (`middleware/rate-limit.ts`) on `POST /api/feedback` only,
    keyed by `req.ip` with bounded tracked clients; headers `RateLimit-Limit`,
    `RateLimit-Remaining`, and `Retry-After` on 429; defaults 30 attempts / 60,000 ms via
    `FEEDBACK_RATE_LIMIT_MAX` / `FEEDBACK_RATE_LIMIT_WINDOW_MS`; disabled with `rateLimit: false`
    in tests and raised to 1000 for Playwright.
  - Startup (`server.ts`) opens DB, runs migrations + seeds on every boot (idempotent), builds app
    with `createApp({ db, nodeEnv, feedbackRateLimit })`; `loadEnv` validates env and loads
    optional root `.env` without overriding existing vars.
- **Database (`database/`, `apps/api/src/db`, `repositories`):**
  - `0001_create_events.sql` (events with title/description/event_date CHECKs),
    `0002_create_feedback.sql` (feedback FK to events ON UPDATE CASCADE ON DELETE RESTRICT, rating
    integer/range CHECK, comment length CHECK using SQLite trim whitespace set, `created_at`
    default `strftime('%Y-%m-%dT%H:%M:%fZ','now')`, two ordering/filter indexes).
  - `migrations.ts` (`schema_migrations`, filename `NNNN_*.sql`, per-migration transactions),
    `seeds.ts` + `seeds/events.json` (4 fictional events `evt-seed-001`…`004`,
    `ON CONFLICT(id) DO NOTHING`), `migrate-cli.ts`/`seed-cli.ts` with root `db:migrate`/`db:seed`.
  - Repositories use parameterized prepared statements only.
- **Frontend (`apps/web/src`):**
  - `services/api.ts`: typed client (`fetchApiInfo`, `fetchHealth`, `fetchEvents`,
    `createFeedback`, `fetchFeedback`) parsing via contracts, exact expected status (201 for POST),
    `ApiError` with `code`/`status`/`fieldErrors`/`requestId`, network → `NETWORK_ERROR`, malformed
    → `INVALID_RESPONSE`.
  - `pages/events-page.ts`: async load with loading panel, focused error + retry, empty state,
    list of ruled rows with feedback links.
  - `pages/feedback-page.ts`: loads events with loading/error/retry; shared-schema validation
    (`features/feedback/validation.ts`); error summary (`#feedback-error-summary`, role=alert,
    focusable, links focus fields) + inline errors; server fieldErrors mapped only for known keys;
    404 `UNKNOWN_EVENT` → event field; 429/network/other errors → `#feedback-submit-error` panel
    with retry and retained values; pending state disables controls, sets `aria-busy`, focuses
    `#feedback-pending`, ignores duplicate submits; success only after 201 → resets form, shows
    focused `#feedback-success` receipt (Event, Rating, Comment, Saved UTC time) with links
    `#feedback-success-review` (`#/review?event=<id>`), `#/review`, `#feedback-another`.
  - `pages/review-page.ts`: new Review page at `#/review?event=`; loads events + first page
    (limit 10) in parallel; filter select `#review-event`, count `#review-count`, cards
    `.feedback-card` (kicker `Response #<id>`, event `h2`, rating label, comment, UTC time),
    `#review-load-more`/`#review-more-error`/`#review-end`, empty/filtered-empty states
    (`#review-clear-filter`, `Share your feedback`), loading/focused error/retry, stale-request
    token guard.
  - `pages/home-page.ts` rewritten copy (local demo, review link); `router.ts` review route and
    `ROUTE_TITLES.review`; `main.ts` review route wiring; `index.html` Review nav link; footer
    "Teaching project · Fictional sample events · Local demo"; removed
    `src/data/sample-events.ts`.
  - `styles/main.css`: editorial paper-form design extended with disabled states, success panel,
    pending notice, state panels, review page and responsive rules at 320/768/1280px.
- **Tests:**
  - Unit: `tests/unit/{contracts,product-contracts,feedback-service,env,web-foundation}.test.ts`
    — 5 files / 83 tests passing.
  - Integration: `tests/integration/{system,events,feedback,database}.test.ts` — 4 files / 80 tests
    passing; temp DBs (`:memory:` / per-test temp dir), restart persistence, FK/CHECK constraints,
    SQLi-shaped payloads, `__proto__` handling, production 403, throttle.
  - E2E: `tests/e2e/{smoke,navigation,feedback,review}.spec.ts` — 29 tests passing against built
    app served by `tests/support/e2e-server.mjs` on port 3001 with fresh temp DB
    (`%TEMP%/event-feedback-e2e`, stale DB/WAL/SHM removed before boot; `playwright.config.ts`
    `workers: 1`, `fullyParallel: false`, `FEEDBACK_RATE_LIMIT_MAX=1000`), including hostile HTML
    inert rendering and network/429/500 failure + retry + duplicate-submit prevention.
  - Accessibility: `tests/accessibility/{smoke,pages}.spec.ts` — 10 tests passing; axe-core zero
    violations across home, events (list/error/empty), feedback (initial/validation/pending/success/
    events-load failure/submit failure), review (list/error/empty), not-found.
  - `tests/support/e2e-helpers.ts` shared helpers (`submitViaApi`, `horizontalOverflow`,
    `errorEnvelope`, `UTC_TIMESTAMP_PATTERN`, `runToken`).
- **Actual check results (2026-12-25):** recorded in `docs/evidence/g5-acceptance-report.md`:
  format:check, lint, typecheck, build, test:unit (83), test:integration (80), test:e2e (29),
  test:a11y (10), security:audit (0 vulnerabilities), security:secrets (98 files, 0 findings),
  validate:scaffold (158 checks), db:migrate/db:seed (temp DB) all exit 0; validate:release exit 1
  as designed.
- **Production-like smoke (local only):** `docs/evidence/deployment-smoke-test.md` — built API
  serves built web assets; health 200; events 4; POST valid 201 trimmed receipt; POST unknown 404;
  POST invalid rating 400 with fieldErrors; hostile HTML stored/returned literally; GET feedback
  in production 403 fail-closed; restart in development on same temp DB still lists 2 records;
  invalid `limit=0` 400; no raw payloads/paths in server logs.
- **Screenshots:** temporary PNGs at `C:\Users\manda\AppData\Local\Temp\efms-screenshots` (outside
  repo, not committed) at 1280/768/320 for Home, Events, Feedback, Review, plus 320 error state and
  1280 success state; developer visual review noted clean hierarchy/no clipping.

## Known conventions and constraints

- Node pinned to `22.23.2` in `.node-version` and `package.json#engines`.
- All workspace packages are ESM (`"type": "module"`); relative imports in API/contracts use `.js`
  extensions (NodeNext). Web imports are extensionless (Bundler resolution).
- `@event-feedback/contracts` must be built before API/web typecheck/tests/build; root scripts do
  this (`build:contracts`).
- Local URLs: web dev server `http://localhost:5173`, API `http://127.0.0.1:3001` (dev proxy
  `/api` → `API_PROXY_TARGET`), production-like `http://127.0.0.1:3001`.
- Frontend uses hash routes (`#/home`, `#/events`, `#/feedback`, `#/review`), so no server rewrite
  is required; built assets are served by the API on port 3001 for `npm start` and Playwright.
- Browser tests require `npm run build` after frontend changes and free ports 3001/5173; the temp
  DB used by Playwright is outside the repo and reset on each run.
- Do not create `docs/evidence/g6-owner-authorization.md` or write fabricated authorization;
  `validate:release` must stay fail-closed until owner decides ADR-005/ADR-007 and authorizes G6.

## Outstanding blockers / open items

- **Owner decisions:** ADR-005 (review access mechanism, privacy notice, retention/deletion) and
  ADR-007 (hosting, costs, HTTPS, persistent disk, backups); explicit acceptance of ADR-001–004/006.
- G6 deployment/staging smoke/backup-restore drill/explicit `AUTHORIZED` record — all pending;
  production review endpoint currently returns 403 unconditionally until ADR-005 is implemented.
- Formal owner acceptance of G0–G5 gates has not been recorded separately; evidence is recorded.
- Independent human accessibility audit (screen reader, 200% zoom, full keyboard session) and
  independent security audit were **not** performed; only developer self-review + automated checks
  are recorded (`docs/evidence/accessibility-manual-review.md`, `security-review.md`).
- Coverage instrumentation is not configured; ≥80% coverage target is unmeasured (disclosed gap).
- Baseline secret scan is heuristic; no gitleaks/trufflehog/SAST/DAST; no remote CI executed.
- Rate limiter is in-memory per process; no `trust proxy` config; no CSP/security headers
  middleware beyond removing `X-Powered-By`.
- `npm run validate:release` fails closed (exit 1) until G6 evidence exists (expected).

## Next prioritized task

- **Owner decision point (G5/G6):** review evidence in `docs/evidence/g5-acceptance-report.md`,
  decide ADR-005 and ADR-007 in `decision.md`, then authorize one of: (a) local-only teaching demo
  as-is, or (b) implement the approved reviewer access mechanism and production hardening (auth,
  `trust proxy`, security headers, backups, staging smoke) before recording explicit
  `AUTHORIZED` G6 release evidence and running `npm run validate:release`. Until then, do not
  deploy, push, or expose the demo publicly.
