# Test Plan

Status: G0 defines the testing foundation and baseline scaffold smoke checks. Level 1 adds
frontend-only unit, browser, responsive, and axe-core tests for FR-01–FR-03 / FR-10 (see §2a and
`docs/evidence/g1-acceptance.md`). Remaining FR-01–FR-11 product test cases are **planned** and
must be implemented at their respective levels. A test existing in this document is not evidence
that it ran; only recorded command results count.

## 1. Test layers and tooling

| Layer | Tool | Location | Command | Phase |
|---|---|---|---|---|
| Unit | Vitest 5 | `tests/unit` | `npm run test:unit` | G0 baseline; expands L2+ |
| Integration | Vitest + Supertest | `tests/integration` | `npm run test:integration` | G0 baseline; expands L2–L4 |
| Browser E2E | Playwright 1.66 | `tests/e2e` | `npm run test:e2e` | G0 smoke; expands L1–L5 |
| Accessibility | Playwright + axe-core 4.14 | `tests/accessibility` | `npm run test:a11y` | G0 smoke; expands L1–L5 |
| Static checks | Prettier, ESLint, tsc | repo | `format:check`, `lint`, `typecheck` | G0+ |
| Build/smoke | Vite, tsc, node | `apps/*` | `build`, plus `start` smoke | G0+ |
| Security | npm audit, baseline secret scan | `scripts/secret-scan.mjs` | `security:audit`, `security:secrets` | G0+ |
| Manual | Reviews and scripts | `docs/evidence/*` | recorded at G5 | L5/G5 |

Coverage target: ≥80% line coverage for core validators/services once implemented (L2+); report
coverage per phase; never game coverage with meaningless tests.

## 2. G0 scaffold smoke tests (implemented)

| Test ID | File | What it proves | FR relation |
|---|---|---|---|
| G0-U01 | `tests/unit/contracts.test.ts` | Welcome/health/error schemas accept valid payloads and reject malformed ones | Contracts foundation only |
| G0-I01 | `tests/integration/system.test.ts` | `GET /api` 200 contract payload, request id header, no `X-Powered-By` | Skeleton of FR-04 |
| G0-I02 | `tests/integration/system.test.ts` | `GET /api/health` 200 `{status:'ok'}` | Skeleton of FR-04 |
| G0-I03 | `tests/integration/system.test.ts` | Unknown `/api/*` → 404 canonical envelope with request id | Skeleton of FR-04/09 |
| G0-I04 | `tests/integration/system.test.ts` | Malformed JSON → 400 `INVALID_JSON` | Skeleton of FR-09 |
| G0-I05 | `tests/integration/system.test.ts` | >16kb JSON body → 413 `PAYLOAD_TOO_LARGE` | Skeleton of FR-09/11 |
| G0-E01 | `tests/e2e/smoke.spec.ts` | Shell page loads, shows API connected + health ready | Skeleton only |
| G0-E02 | `tests/e2e/smoke.spec.ts` | Skip link receives focus and moves focus to `main` | Keyboard foundation |
| G0-A01 | `tests/accessibility/smoke.spec.ts` | Axe-core scan of shell page reports zero violations | A11y foundation |

These smoke tests prove **only** that the scaffold skeleton runs. They do **not** satisfy FR-01–FR-11
product acceptance.

## 2a. Level 1 frontend tests (implemented 2026-12-25, browser-only scope)

| Test ID | File | What it proves | FR relation |
|---|---|---|---|
| L1-U01 | `tests/unit/web-foundation.test.ts` | ≥3 deterministic sample events with `evt-seed-00x` ids, unique ids, titles/descriptions; lookup by id; UTC date formatting | FR-02 foundation |
| L1-U02 | `tests/unit/web-foundation.test.ts` | Events view state returns list for sample events and empty state for `[]` | FR-02 foundation (empty state) |
| L1-U03 | `tests/unit/web-foundation.test.ts` | Hash route parsing (`''`, `#/home`, `#/events`, `#/feedback?event=…`, unknown → not-found) and feedback hash builder encoding | FR-01 foundation |
| L1-U04 | `tests/unit/web-foundation.test.ts` | Feedback validator: ratings 1–5 labels; accepts valid draft and trims comment; boundary ratings 1 and 5; rejects `null`, 0, 6, 2.5, `NaN`; rejects missing/whitespace/unknown event; rejects blank/whitespace comment; accepts 1,000 trimmed chars, rejects 1,001; reports all invalid fields at once | FR-03, FR-10 foundation |
| L1-E01 | `tests/e2e/navigation.spec.ts` | Home shows title, purpose, sample-data notice, active Home nav (`aria-current="page"`); titles per route | FR-01 |
| L1-E02 | `tests/e2e/navigation.spec.ts` | Primary nav switches Events/Feedback/Home; focus moves to page `h1`; route announcer updates; `aria-current` follows page | FR-01, FR-10 |
| L1-E03 | `tests/e2e/navigation.spec.ts` | Unknown hash route shows accessible not-found page, no active nav item, "Go to Home" recovers | FR-01 |
| L1-E04 | `tests/e2e/navigation.spec.ts` | Events page shows 4 fictional sample events as rows (`Sample event` label, `<time datetime>`, titles) and "Give feedback" links; selecting one preselects the event on the feedback page | FR-02 |
| L1-E05 | `tests/e2e/feedback.spec.ts` | Empty submit shows focused error summary with 3 links + inline errors + `aria-invalid`; summary links focus the matching field without changing route; no preview | FR-03, FR-10 |
| L1-E06 | `tests/e2e/feedback.spec.ts` | Whitespace-only comment rejected with one error; overlong (1,001) comment rejected and counter shows `1,001 / 1,000`; exactly 1,000 trimmed chars accepted; entries retained | FR-03 |
| L1-E07 | `tests/e2e/feedback.spec.ts` | Valid submit (via Events → "Give feedback") shows focused "Preview only — your feedback was not sent or saved" with trimmed comment/rating/event; zero non-GET network requests | FR-03, FR-10 (honest non-persistence) |
| L1-E08 | `tests/e2e/feedback.spec.ts` | Editing hides stale preview; "Clear form" resets fields, counter, messages, focus | FR-03 |
| L1-E09 | `tests/e2e/feedback.spec.ts` | No horizontal overflow at 320/768/1280px on Home, Events, Feedback; error and preview states fit at 320px | FR-10 (responsive) |
| L1-A01 | `tests/accessibility/pages.spec.ts` | Zero automated axe violations on Home (after API status resolves), Events, Feedback initial/error/preview, and Not-found | FR-10 (automated only) |

Scope limits (honest): these tests cover a browser-only L1 form using synthetic data. No backend
submission, persistence, error-from-server, or review-list behavior exists yet, so FR-04–FR-09 and
FR-11 are not tested here. Automated axe checks do not replace the manual accessibility review
scheduled for L5.

## 3. Planned product test cases mapped to requirements

| FR | Planned test cases (level) | Layer | Evidence expected |
|---|---|---|---|
| FR-01 Home & navigation | Home shows title/purpose; Home/Events/Feedback links work; review link discoverable; active page indicated with `aria-current` (L1) | E2E + a11y | Playwright results; axe scan |
| FR-02 Events | Seeded events render consistently with title + feedback action; empty state; API error state (L1/L2/L4) | Unit + integration + E2E | Fixture/DB tests; browser tests |
| FR-03 Feedback form | Labels associated; event select required; rating 1–5; comment trimmed 1–1000 chars; blank/whitespace rejected with accessible errors (L1/L2/L4) | Unit + E2E + a11y | Validator unit tests; browser error state |
| FR-04 Backend | `GET /api` welcome; `GET /api/health` 200/503 when DB unavailable; predictable routes/status codes (L2/L3) | Integration | Supertest results |
| FR-05 Submission | Valid POST inserts exactly one row and returns 201 with id/timestamp; invalid types/bounds/blank comment → 400 with fieldErrors, no insert; unknown event → 404, no insert; hostile-looking HTML stored as text and never executed (L2/L3/L4) | Integration + E2E | DB row-count assertions; API tests |
| FR-06 Persistence | Insert via API, close server/DB, reopen same SQLite file, record still returned; migrations repeatable; seeds idempotent; temp DB per test run (L3) | Integration | Restart persistence test log |
| FR-07 Review | `GET /api/feedback` paginated (default 20, max 100), filtered by event, ordered newest-first with stable tiebreaker; shows event, rating, comment, createdAt; no secrets/extra PII; invalid query → 400; unauthorized access → 401/403 where access control applies (L2/L3/L4) | Integration + E2E | API + browser results |
| FR-08 Integration | Form sends real POST via fetch; confirmation appears only after 201; review list fetched from backend after submission (L4) | E2E | Playwright real-flow test |
| FR-09 Failure handling | Network failure/server 500: form contents retained, visible error announced, retry works, no fake success; double-submit prevented while pending (L4) | E2E (route interception) + integration | Playwright failure tests |
| FR-10 UI & accessibility | Core pages usable at 320px/tablet/desktop; keyboard traversal and visible focus; labels; error announcements; contrast; reduced motion (L1–L5) | Axe + E2E + manual | axe results + `docs/evidence/accessibility-manual-review.md` |
| FR-11 Release safety | No public exposure before access/privacy/storage/security/deployment decisions tested; production review route fails closed until ADR-005 accepted; `validate:release` passes only with evidence (L5/G6) | Integration + review + release script | `docs/evidence/*`, release checklist |

## 4. Security test cases (planned, mapped to threats)

- Validation bypass attempts: wrong types (`rating: "5"`, `rating: 2.5`, `rating: null`), blank or
  whitespace-only comments, >1,000-char comment, extra unknown fields, oversized body (413).
- SQL injection payloads in `comment` and `eventId` are stored/retrieved literally and do not alter
  SQL behavior (parameterized statements).
- Safe output: `<script>alert(1)</script>` and `<img onerror=...>` comments render as text in the
  review UI (no DOM execution; verified in Playwright).
- Reviewer access boundary: unauthenticated/unauthorized requests to review route are denied per
  accepted ADR-005; production fails closed if configuration missing.
- Rate limit/throttle tests for submission endpoint (once implemented).
- Error redaction: 500 responses contain only canonical envelope; logs contain no raw comments,
  credentials, SQL, or DB paths.
- Dependency audit and secret scan gates in CI/local.

## 5. Accessibility test approach

- Automated: axe-core scan of each core page/state (L1–L5) via `npm run test:a11y`; zero
  serious/critical violations acceptable at G5 (all violations ideally zero).
- Manual (recorded at L5): full keyboard-only traversal of Home → Events → Feedback → Review;
  visible focus; skip link; form error announcement via `role="alert"`/`aria-live`; label and
  accessible name verification; color contrast check; 200% zoom/reflow at 320px; reduced-motion
  check. Document what could not be evaluated.

## 6. Test data and environment rules

- Use synthetic feedback/events only. Seed events are fictional and deterministic.
- Integration tests at L3+ use an isolated temporary SQLite database per run (never the dev
  database); clean up in teardown.
- Browser tests run against the production-like built server (`npm run build` then Playwright
  `webServer` starts `node apps/api/dist/server.js`) so the real built assets are exercised.
- Playwright browser binaries must be installed once (`npx playwright install chromium`); if
  unavailable, browser/a11y checks are BLOCKED and must be reported honestly.

## 7. Gate exit criteria

- G0: scaffold checks pass as recorded in `docs/SCAFFOLD_VALIDATION.md`.
- G1–G4: milestone tests pass with no documented bypass; lint/type/build green.
- G5: all FR tests pass; zero unresolved high/critical security findings; manual a11y and security
  reviews recorded; coverage target met or gap documented; production-like smoke recorded.
