# G1 Acceptance Evidence — Level 1 Frontend Pages

**Project:** Event Feedback Management System
**Date:** 2026-12-25
**Scope:** Level 1 / G1 frontend pages only (Home, Events, Feedback) with synthetic browser-only
sample data, per owner authorization. Backend (`apps/api`, `packages/contracts`) unchanged.
**Verdict:** **IMPLEMENTED — automated checks pass; awaiting G1 gate acceptance and owner
authorization for Level 2.** Not a G5 release acceptance and not FR-01–FR-11 complete.

> Evidence rule: only commands actually executed in this workspace are recorded. A file's
> existence proves nothing about product behavior. Automated axe scans do not replace manual
> accessibility review.

## 1. Summary matrix

| Check ID | Requirement | Command / method | Result | Evidence |
|---|---|---|---|---|
| G1-01 | Formatting | `npm run format:check` | PASS (exit 0) | "All matched files use Prettier code style!" |
| G1-02 | Lint | `npm run lint` | PASS (exit 0) | ESLint clean, no disabled rules |
| G1-03 | Types | `npm run typecheck` | PASS (exit 0) | contracts, API, web strict `tsc --noEmit` |
| G1-04 | Unit tests | `npm run test:unit` | PASS (exit 0) | Vitest 5.1.2: 2 files, 26/26 tests passed |
| G1-05 | Integration regression | `npm run test:integration` | PASS (exit 0) | Vitest 5.1.2: 1 file, 5/5 tests passed (G0 API unchanged) |
| G1-06 | Production build | `npm run build` | PASS (exit 0) | contracts + API `tsc`; Vite build 110 modules → `apps/web/dist` |
| G1-07 | Browser E2E | `npm run test:e2e` | PASS (exit 0) | Playwright 1.66.1: 14/14 passed (2 G0 smoke + 4 navigation + 8 feedback/responsive) |
| G1-08 | Automated a11y | `npm run test:a11y` | PASS (exit 0) | Playwright + axe-core: 5/5 passed, zero violations in scanned states |
| G1-09 | Dependency audit | `npm run security:audit` | PASS (exit 0) | `found 0 vulnerabilities` |
| G1-10 | Secret scan (baseline) | `npm run security:secrets` | PASS (exit 0) | 71 text files inspected against 6 heuristic rules |
| G1-11 | Scaffold integrity | `npm run validate:scaffold` | PASS (exit 0) | 158 checks passed, 0 failed |
| G1-12 | Release fail-closed | `npm run validate:release` | FAIL (exit 1, expected) | Missing G5/G6 evidence only; release remains blocked |

## 2. Deliverables vs PRD Level 1 (FR-01–FR-03, FR-10 UI criteria)

| Requirement | What was implemented | Evidence |
|---|---|---|
| FR-01 — Home page (title, purpose, description) | Home at `#/home`: `h1` "Event Feedback Management System", purpose lead copy, "How it works" steps, about section, Level 1 sample-data notice, live API status panel (`#api-status`, `#health-status`). | `apps/web/src/pages/home-page.ts`; `tests/e2e/navigation.spec.ts`; `tests/e2e/smoke.spec.ts` |
| FR-01 — Navigation with active indication | Persistent header nav: Home · Events · Feedback; `aria-current="page"` on active link only; skip link to `main`; per-route `document.title`; focus moves to page `h1` on route change (not on first load); route announcer live region inside `main`; accessible not-found page for unknown hashes. | `apps/web/index.html`, `apps/web/src/main.ts`, `apps/web/src/router.ts`; `tests/e2e/navigation.spec.ts` L1-E01–E03 |
| FR-02 — Events page with seeded sample events | Four fictional deterministic events (`evt-seed-001`…`evt-seed-004`) with titles, UTC-formatted `<time datetime>` dates, descriptions, "Sample event" badge and per-event "Give feedback" links that preselect the event on the feedback page. Empty-state branch implemented and unit-tested. All data marked fictional/non-persistent. | `apps/web/src/data/sample-events.ts`, `apps/web/src/pages/events-page.ts`; `tests/unit/web-foundation.test.ts`; `tests/e2e/navigation.spec.ts` L1-E04 |
| FR-03 — Feedback form labels, constraints, states | Event select, rating radio group 1–5, comment textarea with live trimmed counter (1–1,000 chars), all labelled and required-marked. Client validation rejects empty/whitespace comment, overlong comment, invalid/unknown event, missing/invalid rating. Error state: focusable `role="alert"` summary with field links + inline field errors + `aria-invalid`. Valid state: focused "Preview only — your feedback was not sent or saved" preview. No `POST` occurs. | `apps/web/src/pages/feedback-page.ts`, `apps/web/src/features/feedback/validation.ts`; `tests/unit/web-foundation.test.ts`; `tests/e2e/feedback.spec.ts` L1-E05–E08 |
| FR-10 — Responsive/keyboard/focus (automated portion) | Layout with skip link, landmarks, labelled controls, visible focus styles, `prefers-reduced-motion` handling; no horizontal overflow at 320px, 768px, 1280px in normal/error/preview states; zero axe violations on scanned pages/states. | `apps/web/src/styles/main.css`; `tests/e2e/feedback.spec.ts` L1-E09; `tests/accessibility/pages.spec.ts` L1-A01 |

## 3. Design/UI flow check (L1-T01)

- UI/UX guidance consulted from the local `ui-ux-pro-max` skill (no new dependencies/fonts added):
  clean minimal slate palette with blue accent, card-based layout, primary/secondary actions,
  focusable error summary at the top of the form with field links and inline errors.
- Visual self-review performed via Playwright CLI screenshots (temporary local files outside the
  repository, not committed): Home, Events, Feedback at 1280×900 and Home at 320×640. Layouts showed
  clear hierarchy, consistent spacing, readable contrast, and no clipping/overflow.
- This is a developer self-review, not an independent design acceptance or manual accessibility
  audit.

## 4. Tests added or updated

| File | Coverage |
|---|---|
| `tests/unit/web-foundation.test.ts` | 21 new unit tests: sample-event invariants/lookup/UTC date formatting; events list/empty view state; hash router parse/build; validator boundaries (event, rating 0/1/5/6/2.5/NaN/null, blank/whitespace comment, 1,000 vs 1,001 trimmed chars, multi-field errors) |
| `tests/e2e/navigation.spec.ts` | 4 browser tests: Home content + active nav; nav switching with focus/title/announcer/`aria-current`; not-found recovery; Events list + "Give feedback" preselect |
| `tests/e2e/feedback.spec.ts` | 8 browser tests: empty-submit error summary + focus links; whitespace/overlong/limit comment; valid local preview with zero non-GET requests; stale preview hide + reset; responsive overflow at 320/768/1280px and 320px error/preview states |
| `tests/accessibility/pages.spec.ts` | 4 axe-core scans: Home (after API status), Events, Feedback initial/error/preview, Not found |
| Existing G0 tests | Left intact and passing: `tests/unit/contracts.test.ts`, `tests/integration/system.test.ts`, `tests/e2e/smoke.spec.ts`, `tests/accessibility/smoke.spec.ts` |

## 5. Scope limits, residual risks, and not-yet-verified items

- **No persistence and no backend integration:** feedback is validated and previewed in the browser
  only; no `POST /api/feedback`, no database, no review page. Wording in the UI states this
  explicitly ("Preview only — your feedback was not sent or saved").
- **Manual accessibility checks not yet performed:** keyboard-only full flow, screen reader
  announcement of error summary/route changes, 200% zoom/reflow, and color-contrast measurement are
  scheduled for L5 (`docs/evidence/accessibility-manual-review.md`). The automated axe scans are
  necessary but not sufficient.
- **Coverage target not yet measured:** the ≥80% coverage target applies to core shared
  validators/services from L2; the interim L1 validator (`apps/web/src/features/feedback/validation.ts`)
  will be superseded by shared Zod schemas at L2/L4.
- **No server error/loading/retry states at L1:** the events/feedback UI has no server-error state
  because no product API exists yet; these arrive at L4.
- **Secret scanning is a heuristic baseline**, not gitleaks/trufflehog; no remote CI or deployment
  exists.
- **Owner decisions still pending:** ADR-005 (review access/privacy/retention) and ADR-007
  (deployment/hosting), plus explicit acceptance of ADR-001..004/006. Nothing was pushed or
  deployed.

## 6. Gate status and next step

- **G1:** implemented with automated evidence above; awaiting owner/G1 gate acceptance.
- **Next (requires owner authorization):** Level 2 / G2 — shared event/feedback contracts and
  server validation, `GET /api/events`, `POST /api/feedback` receipt endpoint (explicitly
  non-persistent interim data), canonical error envelopes, contract/integration tests. See
  `docs/ROADMAP.md` §L2.
- **Release:** `npm run validate:release` remains fail-closed (exit 1) until G5/G6 evidence exists.
