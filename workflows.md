# Workflows — Development, Testing, Debugging, Delivery

All commands run from the repository root unless stated otherwise. Actual runtime versions are in
`references/framework-notes.md`; only the commands listed in `Test.lint` are executable gates.

## 1. Prerequisites

- Node.js `22.23.2` (see `.node-version`; `node --version`), npm `11.6.2` (bundled with Node).
- Git (repository initialized on branch `main`; no remote configured).
- Python 3.x is **not** required for this project (the earlier UI UX Pro Max skill is unrelated).
- Browser binaries for Playwright are required once for `npm run test:e2e` / `npm run test:a11y`:
  `npx playwright install chromium`. Without them those checks are BLOCKED.

## 2. Clean bootstrap (reproducible install)

```bash
npm ci            # installs exactly from package-lock.json (after a lockfile exists - it is committed)
cp .env.example .env   # optional; defaults work with no .env file
```

If `.env` exists it is ignored by Git and loaded by `apps/api/src/config/env.ts` via
`process.loadEnvFile` without overriding already-exported variables.

## 3. Local development

```bash
npm run dev
```

Runs `build:contracts`, then concurrently:

- API: `tsx watch apps/api/src/server.ts` on `http://127.0.0.1:3001` (`GET /api`, `GET /api/health`)
- Web: Vite dev server on `http://localhost:5173`; `/api` requests are proxied to
  `API_PROXY_TARGET` (default `http://127.0.0.1:3001`). No wildcard CORS is enabled.

Level 1 web pages (hash routes, sample data only): `http://localhost:5173/#/home`,
`http://localhost:5173/#/events`, `http://localhost:5173/#/feedback`. Nothing typed into the
feedback form is sent or saved at Level 1.

Individual processes: `npm run dev:api`, `npm run dev:web`.

### Environment variables (`.env.example`)

| Variable | Default | Used by |
|---|---|---|
| `NODE_ENV` | `development` | API (`development`/`test`/`production`) |
| `API_HOST` | `127.0.0.1` | API bind host |
| `API_PORT` | `3001` | API port |
| `API_PROXY_TARGET` | `http://127.0.0.1:3001` | Vite dev proxy |

Never commit `.env` or real credentials.

## 4. Build and production-like start

```bash
npm run build     # contracts -> API (tsc) -> web (vite build to apps/web/dist)
npm start         # node apps/api/dist/server.js serves API + built web on same origin
```

Local URL: `http://127.0.0.1:3001` (override with `API_HOST`/`API_PORT`). In production-like mode
the API serves `apps/web/dist` when present and answers `/api/*`. This is **not** a deployment.
Graceful shutdown: SIGINT/SIGTERM close the HTTP server (10s force-exit timer).

## 5. Quality checks

```bash
npm run format:check     # prettier --check .
npm run format           # write formatting
npm run lint             # eslint .
npm run typecheck        # builds contracts, runs tsc --noEmit in all workspaces
npm run test:unit        # vitest run tests/unit (contracts + Level 1 web foundation)
npm run test:integration # vitest run tests/integration (supertest API smoke)
npm run test:e2e         # playwright test tests/e2e (needs `npm run build` first; see §4)
npm run test:a11y        # playwright test tests/accessibility (axe-core scans)
npm run security:audit   # npm audit --audit-level=high
npm run security:secrets # baseline secret scan over Git-visible files
npm run validate:scaffold
npm run validate:release # expected non-zero (fail-closed) until G5/G6 evidence exists
```

Test layers and gate mappings are defined in `docs/TEST_PLAN.md` and `Test.lint`.

## 6. Database migrations and seeds (Level 3 — NOT YET AVAILABLE)

No `db:migrate`, `db:seed`, database files, or SQLite driver are implemented at G0; the
`database/migrations` and `database/seeds` folders are reserved. At Level 3 these commands will be
added as real scripts, recorded in `Test.lint`, and the procedure will be:

1. Apply versioned migrations to the local/dev SQLite file (`db:migrate`).
2. Apply deterministic, idempotent seeds (`db:seed`).
3. Run integration tests against temporary per-run databases only.
4. Reset local/test databases only with an explicit guard variable and only for local/test paths;
   never run destructive resets against real data.

## 7. Debugging workflow

1. Reproduce the problem with **synthetic** data; write down expected vs actual behavior.
2. Inspect the browser devtools Network tab (request URL, method, status, response envelope) and
   safe backend logs (structured JSON lines with `event`, `method`, `path`, `requestId`, error
   name only). Do not paste feedback content or secrets into logs/issues.
3. Check validation at the boundary (contract schema, field limits) and database state
   (migrations applied, constraints, foreign key enforcement) once L3 exists.
4. Isolate the smallest failing layer: unit validator/service → integration route → browser flow.
5. Add a failing regression test first, fix the root cause, and rerun the relevant checks
   (`typecheck`, `lint`, targeted tests, then full gate).
6. Record the outcome, root cause, and any ADR/memory updates.

## 8. Release workflow (G5 → G6, not yet applicable)

1. Freeze release candidate; confirm all mandatory checks in `Test.lint` pass and all FR-01–FR-11
   acceptance evidence is linked in `docs/SCAFFOLD_VALIDATION.md`/release evidence bundle.
2. Independent security & accessibility review, dependency audit, secret scan; no known
   exploitable critical/high issues, no exposed secrets, no serious automated a11y violations.
3. Owner accepts ADR-005 (access/privacy/retention) and ADR-007 (hosting/deployment).
4. Review production configuration (`NODE_ENV=production`, `API_HOST=0.0.0.0`, HTTPS termination,
   reviewer access control, body/rate limits); back up the SQLite database where applicable.
5. Run migrations safely against the approved staging environment; deploy to staging; execute the
   documented smoke tests and record results in `docs/evidence/deployment-smoke-test.md`.
6. Obtain explicit owner authorization recorded in `docs/evidence/g6-owner-authorization.md`.
7. Deploy to the approved production environment; verify `/api/health` and the core feedback path;
   monitor safe logs.
8. Rollback/recovery: redeploy previous artifact and restore the pre-migration database backup per
   `docs/DEPLOYMENT.md`. Never perform a live migration or destructive reset without approval and
   backup.

`npm run validate:release` fails closed until the evidence files exist and contain an explicit
`AUTHORIZED` owner decision.
