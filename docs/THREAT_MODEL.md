# Threat Model

Status: G0 baseline (planning artifact). It describes threats and planned mitigations; only the
G0 controls listed in §4 are implemented and tested. Not a security certification.

## 1. Assets and data

- User-submitted feedback: event selection, rating (1–5), free-text comment (up to 1,000 chars).
- Seeded sample events (fictional).
- SQLite database file (persistent feedback data) — created from L3.
- Application availability and integrity (no spam floods, no tampered records).
- Secrets/configuration: environment variables, future deployment credentials.
- Reviewer view: list of attendee comments, potentially sensitive.

## 2. Actors

- Event attendee (untrusted input source; uses browser or direct HTTP client).
- Event organizer/reviewer (authorized viewer of feedback).
- Anonymous internet user (if deployed publicly; may abuse endpoints).
- Malicious or careless insider/developer (could leak secrets or data via logs/Git).
- Automated scanners/bots (spam submissions, credential stuffing on future access control).

## 3. Threats and mitigations

| # | Threat | Example | Mitigation (planned/implemented) | Phase |
|---|---|---|---|---|
| T1 | Cross-site scripting (XSS) | Comment contains `<script>` or event handler attributes; review page renders it | Render untrusted text with `textContent` / safe DOM APIs, never `innerHTML`; strict JSON contract; test with hostile payloads | L1/L4/L5 |
| T2 | SQL injection | `eventId` or query params crafted with SQL syntax | Parameterized statements only; validate types at boundary; integration tests with injection payloads | L3 |
| T3 | Input validation bypass | `rating: "5"`, `rating: 7`, whitespace comment, 10k-char comment, extra fields | Server-authoritative Zod schemas in shared contracts, strict objects, trimmed comment length 1–1,000, integer rating 1–5, field-level errors | L2/L4 |
| T4 | Oversized/malformed requests | Huge JSON body or broken JSON crashes server or exhausts memory | `express.json({ limit: '16kb' })`, canonical 400/413 handlers — **implemented and tested at G0**; request rate limiting planned | G0 / L2+ |
| T5 | Spam / abuse / denial of service | Bot floods `POST /api/feedback` or heavy pagination queries | Rate limiting/throttling (429) before public submission; request body limits; pagination max 100; index-backed queries | L2–L5 |
| T6 | Unauthorized feedback review / privacy breach | Anonymous user reads all feedback on a public deployment | Review defaults to local/demo only; production must **fail closed** until owner accepts ADR-005 access-control mechanism; no real deployment authorized | Pre-release / G6 |
| T7 | Privacy over-collection | Collecting names/emails/IPs unnecessarily; long retention | Schema collects only event, rating, trimmed comment; no identifying columns; never log raw comments; retention policy owner decision ADR-005 | L3 / Pre-release |
| T8 | Secret leakage | `.env` or tokens committed; secrets in bundle/logs | `.gitignore` excludes `.env`; `.env.example` placeholders only; no secrets in client bundle or error responses; baseline secret scan; dedicated scanner pending | G0+ |
| T9 | Sensitive log disclosure | Raw feedback, credentials, SQL, stack traces in logs/errors | Structured logs with event/method/path/requestId/errorName only; sanitized error envelope; no stack traces to clients | G0+ |
| T10 | Reviewer access control gaps | Missing or misconfigured auth bypass | ADR-005 decision required; production startup fails closed if access config missing; tests for 401/403; explicit authorization at G6 | L5/G6 |
| T11 | Dependency vulnerabilities | Vulnerable npm package | `npm audit --audit-level=high` gate; lockfile; review upgrades; known exploitable critical/high issues block release | G0+ |
| T12 | Transport/interception | Plain HTTP exposes credentials/comments | HTTPS at deployment (owner-approved host); secure headers; no wildcard CORS | G6 |
| T13 | Data loss / corruption | SQLite file lost, migration failure, disk failure | Persistent disk, versioned forward-only migrations, backup before migration, restore/rollback procedure, idempotent seeds | L3 / G6 |
| T14 | Mass assignment / data tampering | Client sends `id`, `createdAt`, or other fields | Strict schema rejects unknown fields; id/timestamp generated server-side; one insert per valid request | L2/L3 |
| T15 | Duplicate submission confusion | Double click or retry creates duplicates shown as success | Disable submit while request pending in UI; duplicate rows acknowledged as separate requests unless an approved idempotency mechanism is built and tested | L4 |
| T16 | Supply chain / malicious script | Untrusted dependency or post-install script | Keep dependencies minimal, lockfile reviewed, no unreviewed global installs/remote scripts | G0+ |

## 4. Implemented G0 controls (verified by smoke tests)

- Request id (`X-Request-Id`) for correlation; `x-powered-by` disabled.
- JSON body size limit 16kb with 413 `PAYLOAD_TOO_LARGE`; malformed JSON 400 `INVALID_JSON`.
- Canonical sanitized error envelope for 404/400/413/500; centralized error handler does not leak
  stack traces or paths; logs only structured metadata.
- Environment variables validated at startup (Zod) with safe local defaults.
- `.env` and SQLite/database artifacts ignored by Git; `.env.example` contains placeholders only.
- Dependency audit gate (`npm run security:audit`), baseline secret scan (`npm run security:secrets`).
- Default bind host `127.0.0.1` (local only); no CORS wildcard.
- Shell page renders text via `textContent` and has a basic accessible structure; axe smoke test.

## 5. Open risks / owner decisions

- **ADR-005:** reviewer access mechanism, privacy notice, retention/deletion policy — unresolved.
  Until accepted, production review exposure is prohibited and must fail closed.
- **ADR-007:** hosting environment, HTTPS, backup/restore responsibilities, secret management — unresolved.
- No dedicated secret scanner (gitleaks) or SAST/DAST tool installed; baseline scan is heuristic.
- Rate limiting and secure HTTP headers are not yet implemented (planned L2+).
- No authentication exists anywhere yet; this is acceptable only for local demo mode.

## 6. Verification plan

Threat-to-test mapping is maintained in `docs/TEST_PLAN.md` §4. Security review evidence at G5 is
recorded in `docs/evidence/security-review.md`. Threat model is revisited whenever scope, data
fields, access policy, or deployment changes.
