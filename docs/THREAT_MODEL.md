# Threat Model

Status: **Levels 1–5 implemented threat model review (2026-12-25).** The table marks which
mitigations exist in code and tests, and which remain owner decisions or future work. This is a
developer self-review, not a security certification; see `docs/evidence/security-review.md`.
Production deployment remains blocked (ADR-005, ADR-007).

## 1. Assets and data

- User-submitted feedback: event selection, rating (1–5), free-text comment (up to 1,000 chars).
- Seeded sample events (fictional).
- SQLite database file (`data/event-feedback.sqlite` by default, Git-ignored; persistent disk at
  G6).
- Application availability and integrity (no spam floods, no tampered records).
- Secrets/configuration: environment variables, future deployment credentials (none present).
- Reviewer view: list of attendee comments, potentially sensitive.

## 2. Actors

- Event attendee (untrusted input source; uses browser or direct HTTP client).
- Event organizer/reviewer (viewer of feedback; demo mode unauthenticated locally).
- Anonymous internet user (if deployed publicly; may abuse endpoints).
- Malicious or careless insider/developer (could leak secrets or data via logs/Git).
- Automated scanners/bots (spam submissions, credential stuffing on future access control).

## 3. Threats and mitigations

| # | Threat | Example | Mitigation | Status |
|---|---|---|---|---|
| T1 | Cross-site scripting (XSS) | Comment contains `<script>` or `<img onerror>`; review page renders it | All dynamic DOM via `textContent`/safe DOM APIs; no `innerHTML` for user/sample data; hostile payload e2e test and production-like smoke | Implemented + tested |
| T2 | SQL injection | `eventId` or query params with SQL syntax | Parameterized `better-sqlite3` prepared statements; strict Zod string/integer validation; integration tests with SQLi-shaped payloads | Implemented + tested |
| T3 | Input validation bypass | `rating: "5"`, `rating: 7`, whitespace comment, 2k-char comment, extra fields | Authoritative shared Zod 4 schemas (`createFeedbackSchema` strict, trimmed comment 1–1,000, integer rating 1–5, `toFieldErrors` own-property map); server rejects with 400 `fieldErrors`, no insert | Implemented + tested |
| T4 | Oversized/malformed requests | Huge JSON body or broken JSON crashes server or exhausts memory | `express.json({ limit: '16kb' })`; canonical 400 `INVALID_JSON` / 413 `PAYLOAD_TOO_LARGE`; error handler sanitizes | Implemented + tested |
| T5 | Spam / abuse / denial of service | Bot floods `POST /api/feedback` or heavy pagination queries | In-memory fixed-window throttle per client IP on POST only (default 30/60s; headers + `Retry-After`; bounded bucket map with pruning); pagination max 100; index-backed queries; no unbounded list | Implemented + tested (single-process throttle only; distributed limiter not present) |
| T6 | Unauthorized feedback review / privacy breach | Anonymous user reads all feedback on a public deployment | Review defaults to local development/test demo only; `NODE_ENV=production` returns 403 `FORBIDDEN` fail-closed until ADR-005-approved access control exists; no public deployment | Implemented + tested; owner decision pending |
| T7 | Privacy over-collection | Collecting names/emails/IPs unnecessarily; long retention | Schema stores only `event_id`, `rating`, trimmed `comment`, server UTC `created_at`; no identifying columns; no raw comment logging; retention policy is owner decision ADR-005 | Implemented schema; retention decision pending |
| T8 | Secret leakage | `.env` or tokens committed; secrets in bundle/logs | `.gitignore` excludes `.env`, `data/`, `*.sqlite`; `.env.example` placeholders only; no secrets consumed by web bundle; baseline secret scan passes (98 files, 0 findings); dedicated scanner not installed | Implemented baseline; dedicated scanner unavailable |
| T9 | Sensitive log disclosure | Raw feedback, credentials, SQL, stack traces in logs/errors | Central error handler returns canonical envelope only; API logs structured metadata (`api_started`, `shutdown_requested`, sanitized error metadata) and never raw comments/bodies; code self-reviewed | Implemented; self-review only |
| T10 | Reviewer access control gaps | Missing or misconfigured auth bypass | ADR-005 decision required; production route fails closed unconditionally (no config can currently enable it); tests assert 403 in production | Fail-closed implemented; real access mechanism blocked on owner |
| T11 | Dependency vulnerabilities | Vulnerable npm package | `npm audit --audit-level=high` gate; lockfile; review before upgrades | Pass at L5 (`found 0 vulnerabilities`); continuous monitoring absent (no remote CI) |
| T12 | Transport/interception | Plain HTTP exposes comments | Default bind `127.0.0.1`; HTTPS required at G6 on approved host; no wildcard CORS | Local only; G6 blocked |
| T13 | Data loss / corruption | SQLite file lost, migration failure, disk failure | Forward-only transactional migrations with `schema_migrations`; idempotent seeds; backup/restore/rollback procedure documented in `docs/DEPLOYMENT.md`; backups verified at G6 staging | Migrations tested; backups/restore untested until G6 |
| T14 | Mass assignment / data tampering | Client sends `id`, `createdAt`, or other fields | Strict schema rejects unknown fields (`Unknown field.`); id/timestamp generated by DB; one insert per valid request | Implemented + tested |
| T15 | Duplicate submission confusion | Double click or retry creates duplicates shown as success | Submit/reset/inputs disabled while POST pending (`aria-busy`); pending guard ignores extra submits (e2e asserts one POST); success shown only after 201 receipt; separate retries remain separate requests by design (no idempotency keys) | Implemented + tested |
| T16 | Supply chain / malicious script | Untrusted dependency or post-install script | Minimal dependencies, committed lockfile, no global installs/remote scripts; Playwright browsers installed from official package | Mitigated by review; no SCA tool |

## 4. Implemented controls verified by tests (L5)

- Request id (`X-Request-Id`) for correlation; `x-powered-by` disabled; canonical sanitized error
  envelope for 400/403/404/413/429/500/503.
- 16kb JSON limit and body-parser error mapping.
- Shared strict validation on POST body and GET query; field-level errors; own-property
  `fieldErrors` safe against `__proto__`.
- Parameterized SQL only; `PRAGMA foreign_keys = ON` verified; DB CHECK constraints verified.
- Production review fail-closed 403; local demo review usable only in development/test.
- In-memory submission throttle with 429 + `Retry-After` plus rate-limit headers.
- Safe DOM rendering of hostile HTML-like comments (inert text).
- Secrets hygiene: no `.env` present, `.env.example` placeholders only, secret scan pass, database
  files ignored.
- Dependency audit pass; environment configuration validated at startup with safe defaults.

## 5. Open risks / owner decisions

- **ADR-005:** reviewer access mechanism, privacy notice, retention/deletion policy — unresolved;
  production review exposure prohibited until accepted, and the route must be redesigned to use
  the accepted mechanism (current production behavior is unconditional 403).
- **ADR-007:** hosting environment, HTTPS, backup/restore responsibilities, secret management,
  costs — unresolved.
- No dedicated secret scanner (gitleaks/trufflehog) or SAST/DAST tool installed; scans are
  baseline/heuristic.
- Rate limiter is in-memory per process; behind a proxy, `req.ip` requires correct `trust proxy`
  configuration (not set) and resets on restart; distributed/multi-instance limiting is not
  present.
- No security headers middleware beyond removing `X-Powered-By` (CSP/HSTS/etc. deferred to
  deployment/proxy hardening at G6).
- No authentication exists anywhere; acceptable only for local demo mode.
- Automated dependency monitoring/CI is inactive because no remote is authorized.

## 6. Verification plan

Threat-to-test mapping is maintained in `docs/TEST_PLAN.md` §4. Security self-review evidence at G5
is recorded in `docs/evidence/security-review.md`. Revisit whenever scope, data fields, access
policy, or deployment changes.
