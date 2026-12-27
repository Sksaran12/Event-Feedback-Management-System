# Project Memory

> Durable, accurate project knowledge. Facts vs assumptions are marked. Last updated: 2026-12-27.

## Project snapshot

- **Name:** Event Feedback Management System (`event-feedback-management-system`)
- **Purpose:** Teaching-oriented full-stack app for collecting attendee feedback (event, rating
  1–5, comment) and reviewing persisted feedback. See `docs/PRD.md`.
- **Repository root:** `F:\WEB_DEVELOPMENT_COURSE\My PROJECT\Event Feedback Management System`
  (Git branch `main`; on 2026-12-27 owner supplied
  `https://github.com/Sksaran12/Event-Feedback-Management-System.git` as `origin` and explicitly
  authorized pushing the local code; commit `cf032c9` pushed to `origin/main`. Still nothing
  deployed or published as a service).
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
  (+ `@types/better-sqlite3@^9.6.0` dev dep in `backend/api`), verified with Node 22.23.2. Default
  `DATABASE_PATH=data/event-feedback.sqlite` resolved from repo root (absolute paths and
  `:memory:` preserved; `data/`/`*.sqlite` Git-ignored). `PRAGMA foreign_keys = ON` on every
  connection; WAL mode enabled by `openDatabase` (see `backend/api/src/db/database.ts`).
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

### Level 1 frontend (committed: `9fa56bb`, editorial redesign `323735e`, SaaS redesign 2026-12-25/26)

- Hash-routed Home, Events, Feedback, Not-found pages with skip link, `aria-current` nav, route
  announcer, focus management, client validation, error summary/inline errors. Evidence:
  `docs/evidence/g1-acceptance.md`. At L4 the client-only sample-data module was removed and pages
  were wired to the real API.
- **Fact (owner-requested SaaS redesign, uncommitted working tree):** replaced the beige/serif
  editorial theme with an Inter + indigo (`#4f46e5`) card-based event-tech SaaS UI across Home,
  Events, Feedback, Review, Not-found, and the sticky shell. Added `@fontsource-variable/inter`
  (5.3.2), `lucide` (1.96.0), four locally vendored Unsplash-licensed event photos
  (`frontend/public/images/events/`, credits in `references/event-image-credits.md`), and vanilla
  TS motion helpers under `frontend/src/components/{icons,blur-text,effects}.ts`. Styles split
  into `frontend/src/styles/{tokens,home,events,feedback,review,motion}.css` via `main.css`.
  Redundant technical copy removed; demo and privacy disclosures retained. All IDs, routes,
  labels, API calls, database schemas, validation, and behaviors preserved.
- **Redesign gate rerun (2026-12-26, actual results):** format:check 0, lint 0, typecheck 0,
  build 0, test:unit 83/83, test:integration 80/80, test:e2e 29/29, test:a11y 10/10,
  security:audit 0 vulnerabilities, security:secrets 112 files / 0 findings,
  validate:scaffold 160/160 all exit 0; `validate:release` remains exit 1 (expected, G6 blocked).
  Visual self-review at 1280/320 found and fixed minor Events note/footer spacing and 320px hero
  overlay crowding (`events.css`, `home.css`); full gate rerun (browser suites on isolated port
  3013/temp DB because a separate session held port 3001) passed with no regressions.
  Docs updated: `decision.md`, `docs/ARCHITECTURE.md`, `docs/ROADMAP.md`,
  `docs/evidence/g5-acceptance-report.md`, `docs/evidence/accessibility-manual-review.md`,
  `references/framework-notes.md`.

### Levels 2–5 (implemented 2026-12-25; uncommitted at time of writing — see Git history)

- **Shared contracts (`backend/contracts/src/index.ts`):** events, feedback submission (strict;
  trimmed eventId/comment, integer rating 1–5, comment 1–1,000), receipt, list item, pagination,
  query (`eventId`, `limit` 1–100 default 20, `offset` ≥0), limits/labels/messages,
  `toFieldErrors` (Map + `Object.fromEntries`, safe against `__proto__`).
- **Backend (`backend/api/src`):**
  - `GET /api`, `GET /api/health` (runs lightweight DB query; 200 `ok` / 503 `unavailable`),
    `GET /api/events`, `POST /api/feedback` (201 receipt; 400 `VALIDATION_ERROR` + `fieldErrors`;
    404 `UNKNOWN_EVENT` incl. FK-race mapping; 413; 429 `RATE_LIMITED`), `GET /api/feedback`
    (paginated/filtered newest-first `created_at DESC, id DESC`; 400 invalid query; 403
    `FORBIDDEN` whenever `NODE_ENV=production`), static serving of `frontend/dist` when present,
    canonical error envelope, unknown `/api` 404, structured metadata-only logs, graceful shutdown.
  - In-memory fixed-window throttle (`middleware/rate-limit.ts`) on `POST /api/feedback` only,
    keyed by `req.ip` with bounded tracked clients; headers `RateLimit-Limit`,
    `RateLimit-Remaining`, and `Retry-After` on 429; defaults 30 attempts / 60,000 ms via
    `FEEDBACK_RATE_LIMIT_MAX` / `FEEDBACK_RATE_LIMIT_WINDOW_MS`; disabled with `rateLimit: false`
    in tests and raised to 1000 for Playwright.
  - Startup (`server.ts`) opens DB, runs migrations + seeds on every boot (idempotent), builds app
    with `createApp({ db, nodeEnv, feedbackRateLimit })`; `loadEnv` validates env and loads
    optional root `.env` without overriding existing vars.
- **Database (`database/`, `backend/api/src/db`, `repositories`):**
  - `0001_create_events.sql` (events with title/description/event_date CHECKs),
    `0002_create_feedback.sql` (feedback FK to events ON UPDATE CASCADE ON DELETE RESTRICT, rating
    integer/range CHECK, comment length CHECK using SQLite trim whitespace set, `created_at`
    default `strftime('%Y-%m-%dT%H:%M:%fZ','now')`, two ordering/filter indexes).
  - `migrations.ts` (`schema_migrations`, filename `NNNN_*.sql`, per-migration transactions),
    `seeds.ts` + `seeds/events.json` (4 fictional events `evt-seed-001`…`004`,
    `ON CONFLICT(id) DO NOTHING`), `migrate-cli.ts`/`seed-cli.ts` with root `db:migrate`/`db:seed`.
  - Repositories use parameterized prepared statements only.
- **Frontend (`frontend/src`):**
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

### G6 preparation — owner-independent hardening (2026-12-27, uncommitted)

- **Facts:** `backend/api/src/middleware/security-headers.ts` adds CSP (`default-src 'self'`,
  `frame-ancestors 'none'`, `script-src 'self'`; `'unsafe-inline'` styles only for CSS custom
  properties), `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`,
  `X-Frame-Options: DENY`, `Permissions-Policy`, and HSTS only when `req.secure`. Wired in
  `backend/api/src/app.ts`; integration tests in `tests/integration/system.test.ts`.
- **Facts:** Added `@vitest/coverage-v8@5.1.2`, `npm run test:coverage`, Vitest alias to contracts
  TS source, and ≥80% lines/statements/functions thresholds on core modules (91.98% lines measured,
  167 tests pass). Added `tests/integration/logging.test.ts` (structured logs, no feedback text or
  database path leaked) and 2 a11y tests (`prefers-reduced-motion` emulation + 200%-zoom reflow).
- **Facts:** Local SQLite backup/restore drill passed on a temp DB using compiled
  `openDatabase`/`runMigrations`/`runSeeds` and `db.backup()`; evidence
  `docs/evidence/backup-restore-drill.md` (explicitly local, not staging/production).
- **Facts:** Governance/evidence updated (`Test.lint`, `standards.config`, `docs/TEST_PLAN.md`,
  `docs/DEPLOYMENT.md`, `docs/ARCHITECTURE.md`, `docs/ROADMAP.md`, `docs/evidence/*`,
  `references/framework-notes.md`, `decision.md`). `validate:release` remains exit 1 (fail-closed)
  because `docs/evidence/g6-owner-authorization.md` is intentionally absent.
- **Assumption:** On Windows, `child.kill('SIGTERM')` terminates a spawned Node process without
  running its SIGTERM handler, so the logging test does not assert the `shutdown_requested` line.

### Frontend/backend folder restructure (2026-12-27, owner-authorized)

- **Facts:** Product code now lives in `frontend/` (Vite web app) and
  `backend/api/`, `backend/contracts/` (shared Zod package `@event-feedback/contracts`),
  `backend/database/` (migrations + seeds). Cross-cutting `tests/`, `scripts/`, `docs/`,
  `references/` and root governance/config files stay at the repository root. `AGENTS.md` §2
  documents this layout as superseding the PRD's illustrative tree. npm workspaces are
  `["frontend", "backend/api", "backend/contracts"]`.
- **Facts:** Updated all relative URLs (`backend/api/src/app.ts` static frontend dist,
  `backend/api/src/db/{migrations,seeds}.ts`, `backend/api/src/config/env.ts`,
  `frontend/vite.config.ts`, `frontend/tsconfig.json`, tests, `scripts/validate-scaffold.mjs`)
  and docs. Full gates rerun after the move: format:check, lint, typecheck, build, test:unit
  (83), test:integration (84), test:coverage (167, 91.98% lines), test:e2e (29), test:a11y (12),
  security:audit, security:secrets, validate:scaffold (161), db:migrate/db:seed all PASS;
  `validate:release` still exits 1 (fail-closed). Committed and pushed to `origin/main`.
- **Note:** Ignored build artifacts in old `apps/` and `packages/` folders may remain locally
  while another session's dev servers hold file locks; they are Git-ignored and unused.

- **Success popup (2026-12-27):** `frontend/src/components/toast.ts` adds an accessible,
  dismissible `#feedback-success-toast` (`role="status"`, `aria-live="polite"`) displayed after a
  confirmed 201 alongside the inline receipt; focus stays on `#feedback-success` and dismissal
  returns focus there. Styled in `frontend/src/styles/feedback.css` with reduced-motion support.
  E2E 30/30, a11y 12/12 pass; `docs/TEST_PLAN.md` and evidence docs updated.
- **Mobile hamburger menu (2026-12-27):** at ≤640px, `#nav-toggle` with `Menu`/`X` Lucide icons
  discloses the Primary nav via `.primary-nav.is-open` (CSS-only mobile visibility so desktop nav
  stays inline); `aria-expanded`/`aria-controls`, Escape/outside-click/route-change dismissal, and
  focus return implemented in `frontend/src/main.ts`, styled in `frontend/src/styles/tokens.css`.
  E2E 31/31, a11y 13/13 pass.
- **Dev startup fix (2026-12-27):** `npm run dev` failed with `'concurrently' is not recognized`
  because root devDependencies had been pruned from `node_modules`; restored via
  `npm install --include=dev --ignore-scripts` (avoids a `better-sqlite3` node-gyp rebuild that
  needs Visual Studio C++ tools on Windows; bundled prebuild loads cleanly). Also added a read-only
  pre-check in `backend/api/src/db/seeds.ts` so startup does not open a write transaction when all
  seed events already exist — this lets `npm run dev` start even while DB Browser for SQLite is
  viewing an already-seeded database. Verified `npm run dev`: `localhost:5173` 200,
  `localhost:5173/api/events` 200, `127.0.0.1:3001/api` 200; coverage 168 tests / 92.11% lines,
  E2E 31/31, a11y 13/13 pass. Documented in `README.md`.
- **Custom brand logo + initial-load/cache fix (2026-12-27):** replaced `CalendarHeart` icon mark
  with a bespoke inline SVG monogram (calendar frame + feedback speech bubble on an indigo→violet
  gradient tile) in `frontend/index.html`, plus `frontend/public/favicon.svg`. Added critical
  inline shell CSS and an `.app-boot` loading placeholder in `index.html` to eliminate the
  unstyled/empty HTML flash; `runAfterPageLoad` now starts on `DOMContentLoaded` instead of `load`;
  `backend/api/src/app.ts` sets `Cache-Control: no-cache` on `index.html` and immutable caching
  on Vite-hashed `/assets/*`. Coverage 169 tests / 92.11% lines, E2E 31/31, a11y 13/13 pass.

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
- Coverage target (≥80% lines/statements/functions on core modules) is now measured and enforced
  (`npm run test:coverage`: 91.98% lines); browser DOM/fetch modules remain covered by Playwright
  e2e rather than Vitest coverage.
- Baseline secret scan is heuristic; no gitleaks/trufflehog/SAST/DAST; no remote CI executed.
- Rate limiter is in-memory per process; no `trust proxy` config (platform/G6 review required).
  Baseline security headers middleware is implemented; TLS termination remains a G6 item.
- `npm run validate:release` fails closed (exit 1) until G6 evidence exists (expected).

## Next prioritized task

- **Owner decision point (G5/G6) — all owner-independent hardening is now done.** Review evidence
  in `docs/evidence/g5-acceptance-report.md`, `security-review.md`,
  `accessibility-manual-review.md`, and `backup-restore-drill.md`; decide ADR-005 (reviewer access,
  privacy, retention) and ADR-007 (hosting, TLS/proxy, persistent disk, backup scheduling) in
  `decision.md`; then either (a) accept the local-only teaching demo as-is, or (b) implement the
  approved reviewer access mechanism and platform hardening, run a staging smoke + platform
  backup/restore drill, record explicit `AUTHORIZED` in
  `docs/evidence/g6-owner-authorization.md`, and pass `npm run validate:release`. Independent human
  accessibility/security audits remain open. Until then, do not deploy, push, or expose the demo
  publicly.
