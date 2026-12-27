# Deployment and Operations

Status: **Proposed — nothing has been deployed.** Production exposure is blocked by owner decisions
ADR-005 (review access/privacy) and ADR-007 (hosting/deployment), plus gate G6. Do not deploy the
local demo mode to the public internet.

## 1. Proposed deployment model (ADR-007)

Single deployable web service:

- Runs the built API (`node backend/api/dist/server.js`, `npm start`) which also serves built frontend
  assets from `frontend/dist` at the same origin when present.
- SQLite database file stored on a persistent disk/volume outside the repository (configured by
  `DATABASE_PATH`).
- HTTPS terminated by the hosting platform or reverse proxy.
- Reviewer access restricted by an approved mechanism per ADR-005. Today `NODE_ENV=production`
  makes `GET /api/feedback` return **403 `FORBIDDEN`** unconditionally (fail-closed) and therefore
  also breaks the browser Review page in production; an approved access mechanism must be designed
  and implemented before G6.

Alternative models (split static frontend + hosted database) require a new/superseding ADR.

## 2. Environment configuration

| Variable | Local default | Production guidance |
|---|---|---|
| `NODE_ENV` | `development` | `production` (disables review route fail-closed) |
| `API_HOST` | `127.0.0.1` | Host platform binding (e.g. `0.0.0.0`) as configured by the platform |
| `API_PORT` | `3001` | Platform-provided port (e.g. map `PORT` into `API_PORT`) |
| `DATABASE_PATH` | `data/event-feedback.sqlite` (relative paths resolve from repo root; `:memory:` supported for tests) | Persistent disk path outside the repository, e.g. `/var/lib/efms/feedback.sqlite` |
| `FEEDBACK_RATE_LIMIT_WINDOW_MS` | `60000` | Tune for expected traffic; per process, in-memory |
| `FEEDBACK_RATE_LIMIT_MAX` | `30` | Positive integer attempts per client per window |
| `API_PROXY_TARGET` | `http://127.0.0.1:3001` | Not used in production (same-origin) |

`.env` is ignored by Git. `.env.example` holds placeholders only. Secret management uses the
approved hosting platform's secret store (owner decision at G6).

## 3. Build and start commands

```bash
npm ci
npm run build          # contracts -> API -> web
NODE_ENV=production npm start
```

Health check for the platform: `GET /api/health` returns 200 `{ "status": "ok" }` while the
database answers a lightweight query, and 503 `{ "status": "unavailable" }` when the database is
unavailable. The response never includes credentials, database paths, or stack details.

On every start the server runs pending migrations and idempotent seeds automatically (logged as
`appliedMigrations` / `seededEvents` counts). Startup fails if the database cannot be opened or an
environment variable is invalid.

## 4. Database operations

- **Migrations:** forward-only versioned SQL under `backend/database/migrations`, applied by
  `npm run db:migrate` (or automatically on server start). Each migration runs inside a
  transaction and is recorded in `schema_migrations`. Always back up the SQLite file before running
  migrations on any non-local data.
- **Seeds:** `npm run db:seed` is deterministic and idempotent (4 fictional sample events only);
  never used to load real feedback.
- **Backups:** take a consistent SQLite backup (file snapshot while the service is stopped, or
  SQLite `.backup`) before every migration and on a documented schedule; store backups outside the
  app directory with restricted access; test restore at least once before G6.
- **Restore/rollback:**
  1. Stop the service or put it in maintenance mode.
  2. Restore the pre-migration database file/backup to the persistent disk path.
  3. Redeploy the previous application artifact/version.
  4. Start the service and verify `/api/health` plus the core feedback submission/review path.
- Migration rollback strategy prefers restoring the backup over destructive down-migrations.

## 5. Release gate checklist (G5/G6)

1. `npm run validate:scaffold`, `format:check`, `lint`, `typecheck`, `build`, `test:unit`,
   `test:integration`, `test:coverage`, `test:e2e`, `test:a11y`, `security:audit`,
   `security:secrets`, `db:migrate`, `db:seed` all PASS with evidence — **recorded for L5/G6
   preparation in `docs/evidence/g5-acceptance-report.md`.**
2. `docs/evidence/security-review.md`, `docs/evidence/accessibility-manual-review.md`,
   `docs/evidence/g5-acceptance-report.md` present and complete (G5 acceptance). — Self-review
   artifacts exist with honest scope limits; independent human audit and owner G5 acceptance are
   **not recorded**.
3. Owner accepts ADR-005 (access/privacy/retention) and ADR-007 (hosting/costs/backup), recorded in
   `decision.md`. — **Pending owner decision.**
4. Staging deployment smoke test recorded at `docs/evidence/deployment-smoke-test.md` (HTTPS,
   health, submit feedback, review access control, persistence across restart). — Only a **local
   production-like smoke test** is recorded; staging does not exist.
4a. A local SQLite backup/restore drill passed on a temporary database
    (`docs/evidence/backup-restore-drill.md`); **platform persistent-disk and staging-host backup
    verification remain pending** (ADR-007).
5. Explicit owner authorization with the word `AUTHORIZED` recorded in
   `docs/evidence/g6-owner-authorization.md`. — **Not present by design.**
6. `npm run validate:release` exits 0. — Currently exits 1 (missing G5/G6 evidence bundle,
   expected).
7. Only then deploy to the approved production environment; verify health and core path; monitor
   logs for errors without sensitive payloads.

No external accounts, domains, or cloud resources have been created. No CI has executed remotely;
`.github/workflows/ci.yml` is a proposed workflow that runs only if/when GitHub is the approved
host.

## 6. Operations baseline

- **Logs:** structured single-line JSON (`api_started`, `shutdown_requested`, sanitized error
  metadata). Never log comments, credentials, tokens, or full request bodies.
- **Graceful shutdown:** SIGINT/SIGTERM closes the HTTP server; force-exit after 10s if connections
  do not drain (implemented in `backend/api/src/server.ts`).
- **Monitoring:** platform health probe on `/api/health`; correlate errors via `X-Request-Id`.
  No metrics/tracing stack exists.
- **Security headers:** `backend/api/src/middleware/security-headers.ts` sets CSP, `nosniff`,
  `no-referrer`, `X-Frame-Options: DENY`, `Permissions-Policy`, and HSTS only for secure requests.
  TLS termination and `trust proxy` still require platform review.
- **Throttle:** in-memory fixed-window per direct client IP on `POST /api/feedback` only; resets on
  restart; requires `trust proxy` review when placed behind a reverse proxy.
- **Privacy:** no real attendee data before ADR-005 acceptance; synthetic data only in
  development/testing. Retention/deletion obligations are owner decisions.
