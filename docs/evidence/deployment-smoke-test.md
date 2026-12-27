# Deployment Smoke Test — Local Production-Like Run (NOT staging)

**Project:** Event Feedback Management System
**Date:** 2026-12-25
**Verdict:** Local production-like smoke run **PASSED** against `node backend/api/dist/server.js` on
`127.0.0.1:3101` with a temporary SQLite database outside the repository. **No staging or
production environment exists; the staging smoke test required for G6 was NOT performed**, and
`docs/evidence/g6-owner-authorization.md` is intentionally absent. G6 remains BLOCKED on owner
decisions ADR-005 and ADR-007 and explicit authorization.

## 1. Method

- `npm run build` produced `backend/api/dist` and `frontend/dist`.
- A fresh temp directory (`%TEMP%/efms-smoke`) held the SQLite file and logs. Server started with
  `node backend/api/dist/server.js`, env: `DATABASE_PATH=<temp>/smoke.sqlite`, `API_HOST=127.0.0.1`,
  `API_PORT=3101`, first `NODE_ENV=production`, later restarted with `NODE_ENV=development` on the
  same database file.
- Requests issued with `curl.exe`; server stopped forcefully between runs and checked that port
  3101 had no listener afterwards.
- Not a load test, not HTTPS, not behind a reverse proxy, not on an approved hosting platform.

## 2. Observed results — first boot (`NODE_ENV=production`, fresh DB)

Startup log (stdout only, stderr empty):

```json
{"level":"info","event":"api_started","host":"127.0.0.1","port":3101,"nodeEnv":"production","appliedMigrations":2,"seededEvents":4}
```

| Probe | Response |
|---|---|
| `GET /` | 200; HTML contains title `Event Feedback Management System` and built asset reference `/assets/index-…` |
| `GET /api/health` | 200 `{"status":"ok"}` |
| `GET /api/events` | 200; 4 events (`evt-seed-001` Community Tech Meetup … `evt-seed-004` Design Systems Roundtable) |
| `POST /api/feedback` valid `{"eventId":"evt-seed-001","rating":5,"comment":"  Production-like smoke feedback.  "}` | 201 `{"id":1,"eventId":"evt-seed-001","rating":5,"comment":"Production-like smoke feedback.","createdAt":"2026-12-25T06:02:00.593Z"}` (trimmed comment, server UTC timestamp) |
| `GET /api/feedback` (production fail-closed) | 403 `{"error":{"code":"FORBIDDEN","message":"Feedback review is disabled in production until reviewer access control is approved and configured.","requestId":"…"}}` |
| `POST /api/feedback` unknown event `evt-missing` | 404 `{"error":{"code":"UNKNOWN_EVENT","message":"The selected event does not exist.","requestId":"…"}}` |
| `POST /api/feedback` invalid rating type `"5"` | 400 `{"error":{"code":"VALIDATION_ERROR","message":"The request contains invalid feedback fields.","requestId":"…","fieldErrors":{"rating":"Choose a rating from 1 to 5."}}}` |
| `POST /api/feedback` hostile HTML-like comment `<script>alert(1)</script> hostile smoke text` | 201 `{"id":2,"eventId":"evt-seed-001","rating":4,"comment":"<script>alert(1)</script> hostile smoke text","createdAt":"2026-12-25T06:02:00.809Z"}` (stored/echoed literally) |
| `GET /api/unknown` | 404 `{"error":{"code":"NOT_FOUND","message":"The requested API resource was not found.","requestId":"…"}}` |

No stack traces, SQL, database paths, or request payload dumps appeared in responses or stdout/
stderr logs.

## 3. Observed results — restart on same DB (`NODE_ENV=development`, local demo mode)

Startup log:

```json
{"level":"info","event":"api_started","host":"127.0.0.1","port":3101,"nodeEnv":"development","appliedMigrations":0,"seededEvents":0}
```

| Probe | Response |
|---|---|
| `GET /api/feedback?eventId=evt-seed-001&limit=5&offset=0` | 200 with `items` length 2, `total: 2`, `hasMore: false`; first item id 2 (hostile text), second item id 1 (production-like smoke feedback), both with `eventTitle: "Community Tech Meetup"`, newest first |
| `GET /api/feedback?limit=0` | 400 `VALIDATION_ERROR` with `fieldErrors.limit = "limit must be a whole number from 1 to 100."` |
| Port 3101 after shutdown | no listening socket |

Interpretation: records persisted across process restart on the same SQLite file; idempotent
startup applied no new migrations and inserted no duplicate seeds.

## 4. Not performed / still required for G6

- No approved hosting provider, domain, HTTPS/TLS termination, reverse proxy, or secret store
  (ADR-007 pending).
- No reviewer access-control mechanism (ADR-005 pending); production review route intentionally
  returns 403 for all requests, so the Review page cannot function in production yet.
- No backup/restore drill, no migration-on-backup exercise, no persistent-volume configuration.
- No staging smoke test on the approved hosting environment (the file
  `docs/evidence/g6-owner-authorization.md` is intentionally absent;
  `npm run validate:release` exits 1).
- No load/soak testing or multi-instance rate-limit verification.
- No real user data was created; all smoke data is synthetic and stored only in the OS temp dir.
