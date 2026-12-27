# Workflows — Development, Testing, Debugging, Delivery

All commands run from the repository root unless stated otherwise. Actual runtime versions are in
`references/framework-notes.md`; only the commands listed in `Test.lint` are executable gates.

## 1. Prerequisites

- Node.js `22.23.2` (see `.node-version`; `node --version`), npm `11.6.2` (bundled with Node).
- Git (repository initialized on branch `main`; no remote configured).
- Python 3.x is **not** required for this project.
- Browser binaries for Playwright are required once for `npm run test:e2e` / `npm run test:a11y`:
  `npx playwright install chromium`. Without them those checks are BLOCKED.
- `better-sqlite3` installs a native binary; Node 22.23.2 matches the lockfile's prebuilt/compiled
  dependency in this workspace.

## 2. Clean bootstrap (reproducible install)

```bash
npm ci            # installs exactly from package-lock.json
cp .env.example .env   # optional; defaults work with no .env file
```

If `.env` exists it is ignored by Git and loaded by `backend/api/src/config/env.ts` via
`process.loadEnvFile` without overriding already-exported variables.

## 3. Local development

```bash
npm run dev
```

Runs `build:contracts`, then concurrently:

- API: `tsx watch backend/api/src/server.ts` on `http://127.0.0.1:3001` (opens SQLite at
  `DATABASE_PATH`, applies pending migrations and idempotent seeds on start)
- Web: Vite dev server on `http://localhost:5173`; `/api` requests are proxied to
  `API_PROXY_TARGET` (default `http://127.0.0.1:3001`). No wildcard CORS is enabled.

Pages (hash routes): `http://localhost:5173/#/home`, `#/events`, `#/feedback` (optional
`?event=evt-seed-…`), `#/review` (optional `?event=evt-seed-…`). Feedback submission persists to
SQLite and appears in the Review page (local/demo mode only; production returns 403).

Individual processes: `npm run dev:api`, `npm run dev:web`.

### Environment variables (`.env.example`)

| Variable | Default | Used by |
|---|---|---|
| `NODE_ENV` | `development` | API (`development`/`test`/`production`; production fails closed on review) |
| `API_HOST` | `127.0.0.1` | API bind host |
| `API_PORT` | `3001` | API port |
| `DATABASE_PATH` | `data/event-feedback.sqlite` | SQLite file path (`:memory:` supported; relative paths resolve from repo root) |
| `FEEDBACK_RATE_LIMIT_WINDOW_MS` | `60000` | POST throttle window (positive integer ms) |
| `FEEDBACK_RATE_LIMIT_MAX` | `30` | POST attempts per client IP per window |
| `API_PROXY_TARGET` | `http://127.0.0.1:3001` | Vite dev proxy target |

Never commit `.env` or real credentials; `data/` and `*.sqlite` are Git-ignored.

## 4. Build and production-like start

```bash
npm run build     # contracts -> API (tsc) -> web (vite build to frontend/dist)
npm start         # node backend/api/dist/server.js serves API + built web on same origin
```

Local URL: `http://127.0.0.1:3001` (override with `API_HOST`/`API_PORT`). In production-like mode
the API serves `frontend/dist` when present and answers `/api/*`. This is **not** a deployment.
Graceful shutdown: SIGINT/SIGTERM close the HTTP server (10s force-exit timer).

Note: `NODE_ENV=production` makes `GET /api/feedback` return `403 FORBIDDEN` until ADR-005 access
control is approved and implemented, so the Review page only works in local development/test mode.

## 5. Quality checks

```bash
npm run format:check     # prettier --check .
npm run format           # write formatting
npm run lint             # eslint .
npm run typecheck        # builds contracts, runs tsc --noEmit in all workspaces
npm run test:unit        # vitest run tests/unit
npm run test:integration # vitest run tests/integration (temp SQLite DBs)
npm run test:e2e         # playwright test tests/e2e (needs `npm run build` first; see §4)
npm run test:a11y        # playwright test tests/accessibility (axe-core scans)
npm run security:audit   # npm audit --audit-level=high
npm run security:secrets # baseline secret scan over Git-visible files
npm run validate:scaffold
npm run validate:release # expected non-zero (fail-closed) until G6 evidence exists
```

Playwright runs its own server on port 3001 (`tests/support/e2e-server.mjs`) with a fresh temp
SQLite DB under the OS temp directory; make sure ports 3001/5173 are free before running it.
Test layers and gate mappings are defined in `docs/TEST_PLAN.md` and `Test.lint`.

## 6. Database migrations and seeds

`npm run db:migrate` builds contracts then runs `tsx src/db/migrate-cli.ts` in `backend/api`;
`npm run db:seed` runs `tsx src/db/seed-cli.ts`. Both honor `DATABASE_PATH` (set a temp path for
experiments so the default local DB stays clean) and are also run automatically on server start.

1. Back up any non-local SQLite file before migrating.
2. Apply pending versioned migrations (`db:migrate`); applied versions are recorded in
   `schema_migrations` and repeat runs apply nothing.
3. Apply deterministic seeds (`db:seed`): 4 fictional events inserted `ON CONFLICT(id) DO NOTHING`.
4. Run integration tests against temporary per-run databases only (never the dev DB).
5. To reset a local/test database, delete the local/test SQLite file (including `-wal`/`-shm`)
   only when it is clearly under `data/` or an OS temp directory; never delete real data without
   backup and owner approval.

## 7. Debugging workflow

1. Reproduce the problem with **synthetic** data; write down expected vs actual behavior.
2. Inspect the browser devtools Network tab (request URL, method, status, response envelope) and
   safe backend logs (structured JSON lines with `event`, `method`, `path`, `requestId`, error
   name only). Do not paste feedback content or secrets into logs/issues.
3. Check validation at the boundary (contract schema, field limits) and database state
   (migrations applied, constraints, foreign key enforcement, temp DB path).
4. Isolate the smallest failing layer: unit validator/service → integration route → browser flow.
5. Add a failing regression test first, fix the root cause, and rerun the relevant checks
   (`typecheck`, `lint`, targeted tests, then full gate). Rebuild (`npm run build`) before browser
   suites when web sources changed.
6. Record the outcome, root cause, and any ADR/memory updates.

## 8. Release workflow (G5 → G6, not yet applicable)

1. Freeze release candidate; confirm all mandatory checks in `Test.lint` pass and FR-01–FR-11
   acceptance evidence is linked in `docs/evidence/g5-acceptance-report.md`.
2. Independent security & accessibility audits, dependency audit, secret scan; no known
   exploitable critical/high issues, no exposed secrets, no serious automated a11y violations.
3. Owner accepts ADR-005 (access/privacy/retention) and ADR-007 (hosting/deployment), and the
   approved reviewer access-control mechanism is implemented and tested.
4. Review production configuration (`NODE_ENV=production`, `API_HOST=0.0.0.0`, HTTPS termination,
   reviewer access control, `trust proxy`/throttle strategy, security headers, backups); back up
   the SQLite database.
5. Run migrations safely against the approved staging environment; deploy to staging; execute the
   documented HTTPS smoke tests (health, submit feedback, review access control, persistence across
   restart) and record results in `docs/evidence/deployment-smoke-test.md` (replacing the current
   local-only smoke record).
6. Obtain explicit owner authorization recorded in `docs/evidence/g6-owner-authorization.md`.
7. Deploy to the approved production environment; verify `/api/health` and the core feedback path;
   monitor safe logs.
8. Rollback/recovery: redeploy previous artifact and restore the pre-migration database backup per
   `docs/DEPLOYMENT.md`. Never perform a live migration or destructive reset without approval and
   backup.

`npm run validate:release` fails closed until the evidence files exist and contain an explicit
`AUTHORIZED` owner decision. It currently exits 1 because `g6-owner-authorization.md` is absent.
