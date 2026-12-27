# G1 Acceptance Evidence — Level 1 Frontend Pages

**Project:** Event Feedback Management System
**Date:** 2026-12-25
**Scope:** Level 1 / G1 frontend pages only (Home, Events, Feedback) with synthetic browser-only
sample data, per owner authorization. Backend (`backend/api`, `backend/contracts`) unchanged.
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
| G1-06 | Production build | `npm run build` | PASS (exit 0) | contracts + API `tsc`; Vite build 110 modules → `frontend/dist` |
| G1-07 | Browser E2E | `npm run test:e2e` | PASS (exit 0) | Playwright 1.66.1: 14/14 passed (2 G0 smoke + 4 navigation + 8 feedback/responsive) |
| G1-08 | Automated a11y | `npm run test:a11y` | PASS (exit 0) | Playwright + axe-core: 5/5 passed, zero violations in scanned states |
| G1-09 | Dependency audit | `npm run security:audit` | PASS (exit 0) | `found 0 vulnerabilities` |
| G1-10 | Secret scan (baseline) | `npm run security:secrets` | PASS (exit 0) | 71 text files inspected against 6 heuristic rules |
| G1-11 | Scaffold integrity | `npm run validate:scaffold` | PASS (exit 0) | 158 checks passed, 0 failed |
| G1-12 | Release fail-closed | `npm run validate:release` | FAIL (exit 1, expected) | Missing G5/G6 evidence only; release remains blocked |

## 2. Deliverables vs PRD Level 1 (FR-01–FR-03, FR-10 UI criteria)

| Requirement | What was implemented | Evidence |
|---|---|---|
| FR-01 — Home page (title, purpose, description) | Home at `#/home`: `h1` "Event Feedback Management System", purpose lead copy, "How it works" steps, about section, Level 1 sample-data notice, live API status panel (`#api-status`, `#health-status`). | `frontend/src/pages/home-page.ts`; `tests/e2e/navigation.spec.ts`; `tests/e2e/smoke.spec.ts` |
| FR-01 — Navigation with active indication | Persistent header nav: Home · Events · Feedback; `aria-current="page"` on active link only; skip link to `main`; per-route `document.title`; focus moves to page `h1` on route change (not on first load); route announcer live region inside `main`; accessible not-found page for unknown hashes. | `frontend/index.html`, `frontend/src/main.ts`, `frontend/src/router.ts`; `tests/e2e/navigation.spec.ts` L1-E01–E03 |
| FR-02 — Events page with seeded sample events | Four fictional deterministic events (`evt-seed-001`…`evt-seed-004`) shown as ruled rows with `Sample event` label, titles, UTC-formatted `<time datetime>` dates, descriptions and "Give feedback" links that preselect the event on the feedback page. Empty-state branch implemented and unit-tested. All data marked fictional/non-persistent. | `frontend/src/data/sample-events.ts`, `frontend/src/pages/events-page.ts`; `tests/unit/web-foundation.test.ts`; `tests/e2e/navigation.spec.ts` L1-E04 |
| FR-03 — Feedback form labels, constraints, states | Event select, rating radio group 1–5, comment textarea with live trimmed counter (1–1,000 chars), all labelled and required-marked. Client validation rejects empty/whitespace comment, overlong comment, invalid/unknown event, missing/invalid rating. Error state: focusable `role="alert"` summary with field links + inline field errors + `aria-invalid`. Valid state: focused "Preview only — your feedback was not sent or saved" preview. No `POST` occurs. | `frontend/src/pages/feedback-page.ts`, `frontend/src/features/feedback/validation.ts`; `tests/unit/web-foundation.test.ts`; `tests/e2e/feedback.spec.ts` L1-E05–E08 |
| FR-10 — Responsive/keyboard/focus (automated portion) | Layout with skip link, landmarks, labelled controls, visible focus styles, `prefers-reduced-motion` handling; no horizontal overflow at 320px, 768px, 1280px in normal/error/preview states; zero axe violations on scanned pages/states. | `frontend/src/styles/main.css`; `tests/e2e/feedback.spec.ts` L1-E09; `tests/accessibility/pages.spec.ts` L1-A01 |

## 3. Design/UI flow check (L1-T01)

- **Direction (revised 2026-12-25 at owner's request): editorial paper form.** After an initial
  generic-looking pass (slate/blue card grid) was rejected by the owner as feeling AI-generated and
  not simple enough, the Level 1 shell and all pages were rebuilt around a simple print-editorial
  language:
  - Warm paper background (`#f4efe3`), ink text (`#1c1a16`), one vermilion accent (`#a8321f`),
    hairline rules; system serif display headings (Iowan/Palatino/Georgia stack) with sans UI text;
    no external fonts or assets.
  - Masthead with a square "EF" mark, serif wordmark and inline text navigation (active page shown
    by weight and an accent underline).
  - Home: two-column typographic hero (large serif title left, purpose + actions + quiet sample
    note right), three-column ruled "How it works" band, two-column "About this project" with the
    API status as lines rather than cards.
  - Events: full-width ruled rows (date & label · title + description · "Give feedback →" action)
    instead of a card grid.
  - Feedback: two-column layout — editorial intro with "Before you start" brief on the left, a
    paper-sheet form on the right with numbered fields (01 Event, 02 Rating, 03 Comment), a
    five-box rating scale that inverts to ink when selected, inline errors and a ruled preview slip.
  - Removed template-style elements: card grid, shadows, pill badges, blue "SaaS" palette, repeated
    notice banners. Sample-data/non-persistence wording kept but reduced to one quiet note per page.
- UI/UX guidance consulted from the local `ui-ux-pro-max` skill (no new dependencies): focusable
  error summary at the top of the form with field links, inline field errors, high contrast.
- Visual self-review performed via Playwright screenshots (temporary local files outside the
  repository, not committed): Home, Events, Feedback initial/error/preview at 1280×900 plus Home,
  Events, Feedback at 320×640. Layouts showed clear hierarchy, readable contrast, and no
  clipping/overflow.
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
  validators/services from L2; the interim L1 validator (`frontend/src/features/feedback/validation.ts`)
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
