# Test Plan

Status: **Levels 1–5 automated tests implemented and passing in this workspace (2026-12-25).**
Actual command results are recorded in `docs/evidence/g5-acceptance-report.md`; manual reviews are
recorded (with honest scope limits) in `docs/evidence/accessibility-manual-review.md` and
`docs/evidence/security-review.md`. A test existing in this document is not evidence that it ran;
only recorded command results count.

## 1. Test layers and tooling

| Layer | Tool | Location | Command | Phase |
|---|---|---|---|---|
| Unit | Vitest 5.1.2 | `tests/unit` | `npm run test:unit` | G0 baseline; expanded L2–L4 |
| Integration | Vitest + Supertest + temp SQLite | `tests/integration` | `npm run test:integration` | G0 baseline; expanded L2–L4 |
| Browser E2E | Playwright 1.66 + built app | `tests/e2e` | `npm run test:e2e` | G0 smoke; expanded L1–L5 |
| Accessibility | Playwright + axe-core 4.14 | `tests/accessibility` | `npm run test:a11y` | G0 smoke; expanded L1–L5 |
| Static checks | Prettier, ESLint 10, tsc strict | repo | `format:check`, `lint`, `typecheck` | G0+ |
| Build/smoke | tsc, Vite 8, node | `apps/*` | `build`, `start`, production-like smoke | G0+ |
| Database tooling | tsx CLIs + temp SQLite | `backend/database/*` | `db:migrate`, `db:seed` | L3+ |
| Security | npm audit, baseline secret scan | `scripts/secret-scan.mjs` | `security:audit`, `security:secrets` | G0+ |
| Coverage | Vitest v8 coverage (`@vitest/coverage-v8` 5.1.2) | `vitest.config.ts` | `npm run test:coverage` | G5/G6 prep |
| Manual | Self-review + checklists | `docs/evidence/*` | recorded at G5 | L5/G5 |

Coverage target: ≥80% line coverage for core validators/services. Instrumented with
`@vitest/coverage-v8` and enforced by thresholds (`lines`, `statements`, `functions` ≥80%) on
`backend/contracts/src`, `backend/api/src/{config,db,middleware,repositories,services}`, and
`frontend/src/features`. Browser DOM/fetch modules (`frontend/src/lib/dom.ts`,
`frontend/src/services/api.ts`, pages, components) are exercised by Playwright e2e/a11y rather than
Vitest. Measured result: **92.11% lines, 92.24% statements, 94.11% functions** (see
`docs/evidence/g5-acceptance-report.md`).

## 2. G0 scaffold smoke tests (implemented, still passing)

| Test ID | File | What it proves | FR relation |
|---|---|---|---|
| G0-U01 | `tests/unit/contracts.test.ts` | Welcome/health/error schemas accept valid payloads and reject malformed ones | Contracts foundation only |
| G0-I01 | `tests/integration/system.test.ts` | `GET /api` 200 contract payload, request id header, no `X-Powered-By` | Skeleton of FR-04 |
| G0-I02 | `tests/integration/system.test.ts` | `GET /api/health` 200 `{status:'ok'}`; 503 when DB unavailable | FR-04 |
| G0-I03 | `tests/integration/system.test.ts` | Unknown `/api/*` → 404 canonical envelope with request id | Skeleton of FR-04/09 |
| G0-I04 | `tests/integration/system.test.ts` | Malformed JSON → 400 `INVALID_JSON` | Skeleton of FR-09 |
| G0-I05 | `tests/integration/system.test.ts` | >16kb JSON body → 413 `PAYLOAD_TOO_LARGE` | Skeleton of FR-09/11 |
| G5-I01 | `tests/integration/system.test.ts` | Safe baseline headers (CSP, `nosniff`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`), dev/prod CSP split, conditional HSTS, headers on error envelopes | FR-11 |
| G5-I02 | `tests/integration/logging.test.ts` | Spawned server logs structured JSON metadata only; submitted feedback sentinel and error codes/paths absent from logs | FR-11 |
| G0-E01 | `tests/e2e/smoke.spec.ts` | Shell page loads, shows API connected + health ready | Skeleton only |
| G0-E02 | `tests/e2e/smoke.spec.ts` | Skip link receives focus and moves focus to `main` | Keyboard foundation |
| G0-A01 | `tests/accessibility/smoke.spec.ts` | Axe-core scan of shell page reports zero violations | A11y foundation |

## 3. Product tests by level (implemented)

### Level 1 — Pages/navigation (rewritten at L4 to use the live API)

| Test ID | File | What it proves | FR |
|---|---|---|---|
| L1-U01 | `tests/unit/web-foundation.test.ts` | UTC date/timestamp formatting helpers | FR-02, FR-07 |
| L1-U02 | `tests/unit/web-foundation.test.ts` | Events view state: list and empty state | FR-02 |
| L1-U03 | `tests/unit/web-foundation.test.ts` | Hash route parsing incl. `#/review?event=`, feedback/review hash builders, titles | FR-01 |
| L1-U04 | `tests/unit/web-foundation.test.ts` | Feedback validation via shared contracts: ratings 1–5 labels/boundaries, rejects null/0/6/2.5/NaN, blank/whitespace comment, unknown event, 1,000 vs 1,001 trimmed chars, multi-field errors | FR-03, FR-10 |
| L1-E01–E03 | `tests/e2e/navigation.spec.ts` | Home content/nav active state; nav switching Home↔Events↔Feedback↔Review with focus h1, `aria-current`, announcer; not-found recovery | FR-01, FR-10 |
| L1-E04–E06 | `tests/e2e/navigation.spec.ts` | Events list loaded from `GET /api/events` (4 rows, dates, descriptions, feedback links); link preselects event on feedback form; loading/error/retry; empty state | FR-02, FR-09 |

### Level 2 — Backend contracts, routes, validation

| Test ID | File | What it proves | FR |
|---|---|---|---|
| L2-U01 | `tests/unit/product-contracts.test.ts` | Event/feedback/receipt/list/query schemas: strict objects, rating integer 1–5, trimmed comment 1–1,000, unknown fields rejected, `__proto__` safe `toFieldErrors`, query limit/offset bounds, pagination schema | FR-03, FR-05, FR-07 |
| L2-U02 | `tests/unit/feedback-service.test.ts` | Service outcomes: 400 `VALIDATION_ERROR` + fieldErrors without writes, 404 `UNKNOWN_EVENT`, 201 receipt on valid input, query validation errors, list mapping/pagination | FR-05, FR-07 |
| L2-U03 | `tests/unit/env.test.ts` | Environment schema/loader defaults, invalid env rejected, relative `DATABASE_PATH` resolution, `:memory:` preserved | FR-04 |
| L2-I01 | `tests/integration/events.test.ts` | `GET /api/events` returns 4 seeded events with contract shape | FR-02 |
| L2-I02–I04 | `tests/integration/feedback.test.ts` | `POST /api/feedback`: 201 + one row; 400 field errors for blank/whitespace, rating 0/6/2.5/"5", overlong comment, missing/unknown/`__proto__` fields (no writes); 404 unknown event and SQLi-shaped eventId (no writes); 413 oversized; 429 throttle with headers/`Retry-After` and recovery | FR-05, FR-09, FR-11 |
| L2-I05–I06 | `tests/integration/feedback.test.ts` | `GET /api/feedback`: newest-first ordering with stable id tiebreaker, event filter, pagination limit/offset/hasMore/total, invalid query → 400, unknown event filter → empty 200, production → 403 `FORBIDDEN` | FR-07, FR-11 |

### Level 3 — SQLite persistence

| Test ID | File | What it proves | FR |
|---|---|---|---|
| L3-I01 | `tests/integration/database.test.ts` | `runMigrations` creates `schema_migrations`/tables/indexes; repeat run applies nothing; `runSeeds` idempotent (4 inserted then 0 inserted/4 skipped, no write transaction when already seeded); FK pragma ON and direct invalid FK insert fails; CHECK constraints reject non-integer/out-of-range rating, blank whitespace comment, overlong comment | FR-06 |
| L3-I02 | `tests/integration/database.test.ts` | Restart persistence: insert feedback into a temp file DB, close app/connection, reopen same file, record still listed; `:memory:` and per-test temp directory isolation | FR-06 |
| L3-I03 | `db:migrate` / `db:seed` CLIs | Fresh temp DB: migrate applies `0001`/`0002`, rerun applies none; seed inserts 4, rerun skips 4 (actual output recorded in evidence) | FR-06 |

### Level 4 — Frontend↔backend integration

| Test ID | File | What it proves | FR |
|---|---|---|---|
| L4-E01–E03 | `tests/e2e/feedback.spec.ts` | Empty submit → focused error summary (3 links) + inline errors + `aria-invalid`, no POST; summary links focus fields without route change; whitespace-only and 1,001-char comment rejected, exactly 1,000 trimmed chars accepted and saved trimmed | FR-03, FR-10 |
| L4-E04 | `tests/e2e/feedback.spec.ts` | Full flow Home → Events → Give feedback → valid submit sends exactly one POST, shows focused success receipt only after 201 (Event/Rating/Comment/Saved time), form clears, receipt links to review with record visible | FR-03, FR-05, FR-08 |
| L4-E04b | `tests/e2e/feedback.spec.ts` | Confirmed save shows a dismissible success popup (`role="status"`, `aria-live="polite"`) with "Feedback saved" and record number without stealing focus; dismiss restores focus to the inline receipt | FR-03, FR-08, FR-10 |
| L4-E05 | `tests/e2e/feedback.spec.ts` | Editing clears stale success receipt; Clear form resets fields/counter/messages/focus | FR-03 |
| L4-E06 | `tests/e2e/feedback.spec.ts` | Server 404 `UNKNOWN_EVENT` mapped to event field; 400 `VALIDATION_ERROR` server `fieldErrors` shown; retry succeeds; values kept | FR-05, FR-09 |
| L4-E07–E08 | `tests/e2e/feedback.spec.ts` | 429 `RATE_LIMITED` message + retry; network abort → focused error with values retained, retry saves; form usable again | FR-09 |
| L4-E09 | `tests/e2e/feedback.spec.ts` | Pending state disables submit/reset/select/radios/textarea, shows focused `Sending feedback…`/pending notice, `aria-busy=true`; programmatic duplicate submits while pending cause no extra POST | FR-09 |
| L4-E10 | `tests/e2e/feedback.spec.ts` | Feedback page `GET /api/events` failure → focused error panel, retry loads form with 5 select options and focused select | FR-09 |
| L4-E11–E13 | `tests/e2e/feedback.spec.ts` | No horizontal overflow on Home/Events/Feedback/Review/Not-found at 320/768/1280px; 320px error/success/server-error states fit | FR-10 |
| L4-E14–E18 | `tests/e2e/review.spec.ts` | Review lists persisted feedback newest-first with event title, response id, rating/label, comment, UTC `<time>`; event filter + all-events restore; pagination (10 per page) with failed "Load more" inline error + retry, count updates, end-of-list message and focus; loading/error/retry + empty/all-events/filtered empty states with clear-filter and pre-linked share links; long comments fit at 320px | FR-07, FR-09, FR-10 |
| L4-E19 | `tests/e2e/review.spec.ts` | Hostile `<script>`/`<img onerror>` comment is rendered as inert text (no `img`/`script` elements, no executed flag) | FR-05, FR-11 |

### Automated accessibility scans (axe-core)

| Test ID | File | Scanned states | FR |
|---|---|---|---|
| L4-A01–A08 | `tests/accessibility/pages.spec.ts` | Home (after API resolves); Events list, error and empty states; Feedback initial + client validation error; Feedback pending + success receipt; Feedback events-load failure + submit network failure; Review list with saved feedback, error and empty states; Not-found page | FR-10 |
| G5-A01–A02 | `tests/accessibility/pages.spec.ts` | `prefers-reduced-motion: reduce` emulation disables decorative animations with zero axe violations; 200% zoom equivalent viewport (640×360 @2x) reflows without horizontal overflow or axe violations on all core routes | FR-10 |

## 4. Security test cases and status

- Validation bypass attempts (wrong types, bounds, whitespace/overlong comment, unknown fields,
  oversized body, `__proto__` keys): **covered** by `tests/unit/product-contracts.test.ts`,
  `tests/integration/feedback.test.ts`, `tests/unit/feedback-service.test.ts`.
- SQL-injection-shaped `eventId` and comment payloads: **covered** (`feedback.test.ts` asserts
  404/201, no writes on invalid; parameterized statements only).
- Safe output: `<script>`/`<img onerror>` comment: **covered** in `tests/e2e/review.spec.ts` (and
  stored/returned literally in production-like smoke).
- Production review fail-closed 403: **covered** in `tests/integration/feedback.test.ts` and
  production-like smoke.
- Rate limit/throttle 429 + headers + recovery: **covered** in `tests/integration/feedback.test.ts`
  and `tests/e2e/feedback.spec.ts` (intercepted 429).
- Error redaction: **covered** for canonical envelopes (no stack/SQL/path in integration tests);
  log content reviewed by self-review (`docs/evidence/security-review.md`) — raw comments are not
  logged by the API code.
- Safe HTTP response headers: **covered** by `tests/integration/system.test.ts` (CSP with
  `default-src 'self'`, `frame-ancestors 'none'`, no inline scripts; `nosniff`, `no-referrer`,
  `X-Frame-Options: DENY`, `Permissions-Policy`; conditional HSTS only on secure requests).
- Log redaction: **covered** by `tests/integration/logging.test.ts` (sentinel feedback comment,
  error codes, and database path absent from captured stdout/stderr; all lines valid structured
  JSON).
- Dependency audit and secret scan gates: **pass** (`found 0 vulnerabilities`; heuristic baseline
  secret scan only).
- Reviewer access control beyond production fail-closed / local demo: **not implemented** —
  blocked on owner decision ADR-005; production exposure prohibited.

## 5. Accessibility test approach

- Automated: axe-core scans across all core pages and key states listed above (`npm run test:a11y`),
  plus `prefers-reduced-motion: reduce` emulation and 200%-zoom equivalent viewport reflow checks;
  zero violations observed in executed scans. Automated scans are necessary but not sufficient.
- Manual/self-review (developer, not independent): recorded in
  `docs/evidence/accessibility-manual-review.md` — keyboard traversal, skip link, focus
  management, labels/names, live-region error announcements, CSS contrast calculation, 320px
  reflow, reduced-motion handling, and 200% zoom check if performed; anything not actually checked
  is listed as not verified.

## 6. Test data and environment rules

- Synthetic feedback/events only; seeded events are fictional and deterministic.
- Integration tests use `:memory:` or isolated temp SQLite files per test/run; browser suites launch
  `tests/support/e2e-server.mjs`, which deletes stale SQLite/WAL/SHM files under OS temp
  (`%TEMP%/event-feedback-e2e`) before starting the built API, so every run begins from the four
  seeds and never touches `data/event-feedback.sqlite`.
- Browser tests run against the production-like built server on `127.0.0.1:3001` (`npm run build`
  required first); Playwright uses `workers: 1`, `fullyParallel: false`, and raises the throttle to
  1000 for the run.
- Browser binaries installed via `npx playwright install chromium`; if unavailable, browser/a11y
  checks are BLOCKED and reported honestly.

## 7. Gate exit criteria

- G0–G4: automated checks pass with recorded evidence; lint/type/build green. (Status: evidence
  recorded in `docs/SCAFFOLD_VALIDATION.md`, `docs/evidence/g1-acceptance.md`, and
  `docs/evidence/g5-acceptance-report.md`; owner gate acceptance not separately recorded.)
- G5: all in-scope FR tests pass; no unresolved high/critical security findings in available checks;
  no axe violations in scanned core states; manual self-review recorded with gaps; production-like
  smoke recorded. (Status: `docs/evidence/g5-acceptance-report.md`; independent human audit not
  claimed.)
- G6: G5 accepted + owner ADR-005/ADR-007 decisions + staging smoke + backup/restore/rollback
  verified + explicit `AUTHORIZED` owner record. (Status: **BLOCKED**; `npm run validate:release`
  exits 1 by design.)
