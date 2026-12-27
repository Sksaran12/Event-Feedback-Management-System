# Security Review — G5 (Developer Self-Review)

**Project:** Event Feedback Management System
**Date:** 2026-12-25 (updated 2026-12-27 for G6 preparation hardening)
**Scope:** Local MVP through Level 5 (Express API, shared contracts, SQLite persistence, static
web client). No production deployment exists.
**Author:** Developer self-review by the implementing agent (not an independent security audit or
penetration test).
**Verdict:** Available automated security gates pass (dependency audit 0 vulnerabilities; baseline
secret scan 0 findings; injection/validation/XSS/access-denial tests pass). No high/critical
finding identified in this self-review. **Production exposure remains prohibited** until ADR-005
and ADR-007 are accepted and implemented; residual risks are listed below.

## 1. Checks executed

| Check | Command | Result |
|---|---|---|
| Dependency audit | `npm run security:audit` (`npm audit --audit-level=high`) | Exit 0 — `found 0 vulnerabilities` (2026-12-25). |
| Baseline secret scan | `npm run security:secrets` (`node scripts/secret-scan.mjs`) | Exit 0 — 0 findings (see final gate log in `docs/evidence/g5-acceptance-report.md` for file count). Heuristic baseline only; gitleaks/trufflehog not installed. |
| Strict types / lint / format / build | `typecheck`, `lint`, `format:check`, `build` | Exit 0 each (actual run recorded in `g5-acceptance-report.md`). |
| Integration security cases | `npm run test:integration` | Exit 0 — 5 files, 84 tests passing (see `tests/integration/{system,events,feedback,database,logging}.test.ts`), including security headers and log redaction. |
| Core coverage | `npm run test:coverage` | Exit 0 — 91.98% lines / 92.08% statements / 93.93% functions; ≥80% thresholds enforced on core validators/services/middleware/persistence/config. |
| Browser security cases | `npm run test:e2e` | Exit 0 — 29 tests passing, including hostile HTML-like comment rendered as inert text and failure/duplicate-submit states. |
| Production fail-closed check | Local production-like smoke (`docs/evidence/deployment-smoke-test.md`) | `GET /api/feedback` with `NODE_ENV=production` → `403 FORBIDDEN` canonical envelope. |
| `.env` hygiene | `validate:scaffold` ENV checks + `git status` | No `.env` file present; `.env.example` contains placeholders only; `.env`, `data/`, `*.sqlite` Git-ignored. |

## 2. Threat review against implemented controls

| Threat (see `docs/THREAT_MODEL.md`) | Review finding | Status |
|---|---|---|
| T1 XSS in review/list output | All dynamic text written via `textContent`/safe DOM APIs; no `innerHTML` for data. e2e test stores `<img onerror>`/`<script>` comment and asserts no elements created/executed. | Mitigated + tested. |
| T2 SQL injection | Repositories use `better-sqlite3` prepared statements with bound parameters only; no SQL string concatenation with input. Integration test posts SQLi-shaped `eventId`/comment; 404 no-write / literal storage. | Mitigated + tested. |
| T3 Validation bypass | Authoritative Zod 4 strict schema on `POST` (trimmed non-empty eventId/comment; comment ≤1,000; integer rating 1–5; unknown keys rejected, no mass assignment) and query schema for `GET` (`eventId` max 64; `limit` 1–100 whole number; `offset` ≥0 whole number; strict). `toFieldErrors` builds an own-property map via `Map`/`Object.fromEntries`; `__proto__` key test passes with no prototype pollution. | Mitigated + tested. |
| T4 Oversized/malformed bodies | `express.json({ limit: '16kb' })`; malformed JSON → 400 `INVALID_JSON`; oversized → 413 `PAYLOAD_TOO_LARGE`; canonical envelope without stack/SQL/paths. | Mitigated + tested. |
| T5 Spam/DoS | In-memory fixed-window throttle on `POST /api/feedback` only (default 30 / 60s per `req.ip`; bounded tracked-client map with pruning; headers + `Retry-After`; 429 `RATE_LIMITED` before validation/write). Pagination capped at 100; indexed ordering. | Partially mitigated: single-process memory only; resets on restart; `trust proxy` not configured; no global body/connection-level DoS protection beyond JSON size. |
| T6/T10 Reviewer privacy & access | Development/test review is unauthenticated local demo only. `NODE_ENV=production` returns unconditional 403 on `GET /api/feedback`; no configuration currently enables production review. Default host binding is `127.0.0.1`. Integration + smoke assert 403. | Fail-closed implemented; real access control blocked on ADR-005. Local demo must not be exposed publicly. |
| T7 Privacy over-collection | Schema/API store only `event_id`, `rating`, trimmed `comment`, server UTC `created_at`; no identity columns; no IP persisted (throttle keeps IP keys in memory only, not logged/stored by app code). | Mitigated in schema; retention/deletion policy owner decision ADR-005. |
| T8 Secret leakage | No secrets in repo; `.env` ignored and absent; `.env.example` placeholders; web bundle has no server env; API does not expose env values in errors/health. | Baseline mitigated; dedicated scanner and platform secret store at G6. |
| T9 Log/error disclosure | Central error handler returns only canonical envelope (`code`, safe `message`, `requestId`, optional `fieldErrors`); unexpected errors → generic `INTERNAL_ERROR` 500. Server logs contain only structured metadata (`api_started`, `shutdown_requested`, sanitized error metadata); no raw comments, bodies, SQL, or database paths appear in API source logging. | Mitigated + automated log-content assertion (`tests/integration/logging.test.ts`). |
| T11 Dependency vulnerabilities | `npm audit --audit-level=high` clean; lockfile committed; minimal dependencies. | Clean at review time; no continuous monitoring without remote CI. |
| T13 Data loss/integrity | Forward-only transactional migrations tracked in `schema_migrations`; idempotent seeds; FK enforcement (`PRAGMA foreign_keys = ON`) and CHECK constraints tested; WAL journaling + busy_timeout for file DBs. Backups/restore not yet drilled. | Migrations/constraints tested; backup/restore and persistent disk at G6. |
| T14 Mass assignment | Strict `createFeedbackSchema` rejects unknown keys with `fieldErrors` `"Unknown field."`; id/createdAt generated server-side. | Mitigated + tested. |
| T15 Duplicate submit | UI disables form controls and ignores further submits while POST pending; success shown only after 201. e2e asserts one POST despite programmatic second submit. | Mitigated + tested; retries after uncertain network failure are separate records by design (no idempotency keys). |

## 3. Residual risks and gaps

- **ADR-005 unresolved:** no reviewer authentication/authorization mechanism exists; production
  fails closed (403), which is safe but means the Review page is unusable in production until an
  approved design is implemented and tested.
- **ADR-007 unresolved:** no HTTPS/TLS termination, hosting, secret store, or backup/restore
  process exists; default local HTTP on `127.0.0.1` only.
- **No independent security audit / penetration test / SAST / DAST.** No gitleaks/trufflehog.
- **Security headers middleware implemented** (`backend/api/src/middleware/security-headers.ts`):
  CSP (`default-src 'self'`, `frame-ancestors 'none'`, `script-src 'self'`, inline styles only for
  CSS custom properties), `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`,
  `X-Frame-Options: DENY`, `Permissions-Policy`, and HSTS only when Express considers the request
  secure. Platform TLS termination and `trust proxy` review remain G6 deployment items.
- **Throttle limitations:** per-process in-memory; resets on restart; direct `req.ip` only (no
  `trust proxy` configuration); not a distributed rate limiter.
- **No CSRF concern currently** because the API is same-origin JSON-only with no cookie-based
  auth; revisit if cookie/session access control (ADR-005) is added.
- **Uncertain network retries** can create separate feedback rows (no idempotency keys); UI
  prevents accidental double clicks only.
- **No remote CI or automated dependency monitoring**; audit results are point-in-time.
- A local SQLite backup/restore drill passed on a temporary database
  (`docs/evidence/backup-restore-drill.md`), but persistent-disk and platform backup verification
  remain G6 items.
- `npm run validate:release` remains fail-closed (exit 1) because G6 authorization is absent.

## 4. Disposition

- Automated gates: PASS on 2026-12-25 (see `docs/evidence/g5-acceptance-report.md`).
- Self-review conclusion: no identified high/critical vulnerability in the local MVP; several
  production-hardening items and owner decisions are required before G6.
- Independent audit status: **NOT performed**; required before production if the owner pursues
  public deployment.
