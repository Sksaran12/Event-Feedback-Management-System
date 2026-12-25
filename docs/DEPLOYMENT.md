# Deployment and Operations

Status: **Proposed — nothing has been deployed.** Production exposure is blocked by owner decisions
ADR-005 (review access/privacy) and ADR-007 (hosting/deployment), plus gates G5 and G6. Do not
deploy the local demo mode to the public internet.

## 1. Proposed deployment model (ADR-007)

Single deployable web service:

- Runs the built API (`node apps/api/dist/server.js`, `npm start`) which also serves built frontend
  assets from `apps/web/dist` at the same origin.
- SQLite database file stored on a persistent disk/volume outside the repository.
- HTTPS terminated by the hosting platform or reverse proxy.
- Reviewer access restricted by an approved mechanism per ADR-005; the production review route
  must fail closed if in production mode (`NODE_ENV=production`) without an approved access
  configuration.

Alternative models (split static frontend + hosted database) require a new/superseding ADR.

## 2. Environment configuration

| Variable | Local default | Production guidance |
|---|---|---|
| `NODE_ENV` | `development` | `production` |
| `API_HOST` | `127.0.0.1` | Host platform binding (e.g. `0.0.0.0`) as configured by the platform; never commit real values |
| `API_PORT` | `3001` | Platform-provided port (e.g. `PORT` mapped into `API_PORT`) |
| `API_PROXY_TARGET` | `http://127.0.0.1:3001` | Not used in production (same-origin) |

`.env` is ignored by Git. `.env.example` holds placeholders only. At L3, the SQLite database path
and any future secrets must be added as validated environment variables and to `.env.example` as
placeholders without real values. Secret management uses the approved hosting platform's secret
store (owner decision at G6).

## 3. Build and start commands

```bash
npm ci
npm run build        # contracts -> API -> web
NODE_ENV=production npm start
```

Health check for the platform: `GET /api/health` expects 200 `{ "status": "ok" }`; at L3+ it
returns 503 `{ "status": "unavailable" }` when the database is unavailable. The response never
includes credentials, database paths, or stack details.

## 4. Database operations (from Level 3)

- **Migrations:** forward-only versioned SQL under `database/migrations`, applied by
  `npm run db:migrate` (added at L3). Always back up the SQLite file before running migrations on
  any non-local data.
- **Seeds:** `npm run db:seed` is deterministic and idempotent (sample fictional events only);
  never used to load real feedback.
- **Backups:** take a consistent SQLite backup (file snapshot or `.backup`) before every migration
  and on a documented schedule; store backups outside the app directory with restricted access;
  test restore at least once before G6.
- **Restore/rollback:**
  1. Stop the service or put it in maintenance mode.
  2. Restore the pre-migration database file/backup to the persistent disk path.
  3. Redeploy the previous application artifact/version.
  4. Start the service and verify `/api/health` plus the core feedback submission/review path.
- Migration rollback strategy prefers restoring the backup over destructive down-migrations.

## 5. Release gate checklist (G5/G6)

1. `npm run validate:scaffold`, `format:check`, `lint`, `typecheck`, `test:unit`,
   `test:integration`, `test:e2e`, `test:a11y`, `security:audit`, `security:secrets` all PASS with
   evidence.
2. `docs/evidence/security-review.md`, `docs/evidence/accessibility-manual-review.md`,
   `docs/evidence/g5-acceptance-report.md` present and complete (G5 acceptance).
3. Owner accepts ADR-005 (access/privacy/retention) and ADR-007 (hosting/costs/backup), recorded in
   `decision.md`.
4. Staging deployment smoke test recorded at `docs/evidence/deployment-smoke-test.md` (HTTPS,
   health, submit feedback, review access control, persistence across restart).
5. Explicit owner authorization with the word `AUTHORIZED` recorded in
   `docs/evidence/g6-owner-authorization.md`.
6. `npm run validate:release` exits 0.
7. Only then deploy to the approved production environment; verify health and core path; monitor
   logs for errors without sensitive payloads.

No external accounts, domains, or cloud resources have been created. No CI has executed remotely;
`.github/workflows/ci.yml` is a proposed workflow that runs only if/when GitHub is the approved
host.

## 6. Operations baseline

- **Logs:** structured single-line JSON (`api_started`, `shutdown_requested`, error metadata).
  Never log comments, credentials, tokens, or full request bodies.
- **Graceful shutdown:** SIGINT/SIGTERM closes the HTTP server; force-exit after 10s if connections
  do not drain (implemented in `apps/api/src/server.ts`).
- **Monitoring:** platform health probe on `/api/health`; correlate errors via `X-Request-Id`.
- **Privacy:** no real attendee data before ADR-005 acceptance; synthetic data only in
  development/testing. Retention/deletion obligations are owner decisions.
