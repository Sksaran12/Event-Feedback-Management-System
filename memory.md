# Project Memory

> Durable, accurate project knowledge. Facts vs assumptions are marked. Last updated: 2026-12-25.

## Project snapshot

- **Name:** Event Feedback Management System (`event-feedback-management-system`)
- **Purpose:** Teaching-oriented full-stack app for collecting attendee feedback (event, rating
  1–5, comment) and reviewing persisted feedback. See `docs/PRD.md`.
- **Repository root:** `F:\WEB_DEVELOPMENT_COURSE\My PROJECT\Event Feedback Management System`
  (local Git repository initialized on branch `main`; no remote configured).
- **Source PRD file kept at root:** `Event_Feedback_System_Master_PRD_and_Execution_Prompt.md`
  (copy stored at `docs/PRD.md`).

## Approved scope and stack

- **Facts:** Scope is the MVP defined in `docs/PRD.md` §1.3–1.4 (FR-01–FR-11). Out-of-scope items
  are listed in AGENTS.md.
- **Owner authorization record:** The owner authorized G0 scaffold (completed and committed) and
  then directed proceeding with **Level 1 (G1) frontend pages only**, keeping frontend and backend
  separate. Levels 2–5 have **not** been authorized or started.
- **Proposed defaults implemented so far (awaiting explicit owner acceptance of ADRs):**
  - ADR-001: Node.js 22.23.2 + npm workspaces; Vite vanilla TypeScript frontend; Express 5 +
    TypeScript API; shared contracts package; SQLite planned for L3.
  - ADR-002: SQLite with versioned SQL migrations and idempotent seeds (not implemented at G0/L1).
  - ADR-003: REST JSON API with canonical error envelope (welcome/health only so far).
  - ADR-004: Zod schemas shared through `packages/contracts`.
  - ADR-006: ESLint 10 flat config, Prettier 3, Vitest 5, Supertest, Playwright + axe-core.
  - ADR-005 (review access/privacy) and ADR-007 (deployment model) remain **Proposed; owner
    decision required** before release or any real-user data collection.

## Current phase

- **Level 1 / G1 — Frontend pages implemented (2026-12-25); awaiting G1 gate review/acceptance and
  owner authorization to start Level 2.**
- Levels 2–5 are **not** started: no product API routes, no database, no migrations/seeds, no
  persistence, no review page, no deployment. G0 remains accepted at scaffold level.

## Completed work with evidence (2026-12-25)

### G0 scaffold (committed: `3cd536e`, memory update `7fba16a`)

- Repository scaffold created: root governance files, `apps/web`, `apps/api`,
  `packages/contracts`, `database/`, `tests/`, `scripts/`, `docs/`, `references/`,
  `.github/workflows/ci.yml`.
- Dependency lockfile generated (`package-lock.json`) with npm 11.6.2; versions recorded in
  `references/framework-notes.md`.
- Runnable G0 skeleton: Express `GET /api` welcome, `GET /api/health`, JSON 404 envelope, request-id
  header, 16kb JSON body limit, centralized error handler, graceful shutdown; Vite shell page
  showing API connection status.
- Automated baseline tests: unit contracts tests, integration API smoke tests, Playwright e2e smoke
  and axe-core accessibility smoke.
- Policy manifests created: `Ponytail.rtk`, `standards.config`, `Test.lint`.
- Validation tooling: `scripts/validate-scaffold.mjs`, `scripts/release-check.mjs`,
  `scripts/secret-scan.mjs`.
- Actual command results are recorded in `docs/SCAFFOLD_VALIDATION.md`.
- Local Git commits on branch `main` (no remote, nothing pushed). Run `npm ci` after checkout;
  `node_modules/`, `dist/`, `.env`, `*.sqlite`, Playwright reports are Git-ignored.

### Level 1 frontend (implemented, awaiting G1 gate acceptance)

- **Scope kept frontend-only:** changes live in `apps/web`, new tests under `tests/`, and docs.
  `apps/api` and `packages/contracts` were **not** modified; the existing skeleton API endpoints
  remain the only backend behavior.
- **App shell (`apps/web/index.html`, `apps/web/src/main.ts`):** skip link to `main`, header brand,
  primary nav (Home · Events · Feedback) with `aria-current="page"`, in-main route announcer live
  region, footer, hash-based client router (`apps/web/src/router.ts`) with per-route `document.title`
  and focus management on route change (focus moves to the page `h1`; initial load does not steal
  focus); unknown hash routes render an accessible not-found page.
- **Home page (`src/pages/home-page.ts`):** project title, purpose, "How it works" steps, about
  section, sample-data notice, and existing live API status panel (`#api-status`, `#health-status`).
- **Events page (`src/pages/events-page.ts`):** four deterministic fictional sample events
  (`evt-seed-001` … `evt-seed-004` in `src/data/sample-events.ts`) shown as ruled rows with title,
  date (`<time>`), description, "Sample event" label and per-event "Give feedback" links to
  `#/feedback?event=<id>`; empty-state branch implemented and unit tested.
- **Feedback page (`src/pages/feedback-page.ts`):** event select, rating radios 1–5, comment
  textarea with live trimmed character counter (1–1,000 characters), `noValidate` form with
  client-side validation (`src/features/feedback/validation.ts`); on invalid submit shows a
  focusable error summary (`role="alert"`, `tabindex="-1"`, links focus fields without changing the
  route) plus inline errors and `aria-invalid`; on valid submit shows a focused "Preview only —
  your feedback was not sent or saved" region. **No request is made on submit** (Playwright asserts
  zero non-GET requests).
- **Safe DOM helpers (`src/lib/dom.ts`):** all dynamic content goes through `textContent`/
  `setAttribute`; no `innerHTML` with user/sample data.
- **Styling (`src/styles/main.css`):** editorial paper-form design (revised 2026-12-25 at owner
  request — the first generic blue/slate card-grid pass was rejected as feeling AI-generated).
  Warm paper background, ink text, system serif headings, one vermilion accent, hairline rules;
  Home with typographic two-column hero + three-column ruled steps; Events as full-width ruled
  rows; Feedback as two-column layout with paper-sheet form, numbered fields (01–03) and five-box
  rating scale. No cards, pills, shadows, external fonts or assets. Responsive at
  320px/tablet/desktop, visible focus, reduced-motion handling via `prefers-reduced-motion`.
- **Tests added:** `tests/unit/web-foundation.test.ts` (sample data, router, events view state,
  validator boundaries), `tests/e2e/navigation.spec.ts` (home/nav/active state/not-found/events
  selection), `tests/e2e/feedback.spec.ts` (errors, summary focus links, whitespace/overlong/limit
  comment, valid preview with no POST, reset, responsive overflow), `tests/accessibility/pages.spec.ts`
  (axe scans for Home, Events, Feedback initial/error/preview, Not found). Existing G0 smoke tests
  remain and pass.
- **Actual check results:** recorded in `docs/evidence/g1-acceptance.md`.
- **Not verified yet:** manual keyboard/screen-reader/contrast/zoom accessibility review and final
  UI polish are scheduled for L5; coverage tracking for core validators starts at L2 (shared Zod
  contracts).

## Known conventions and constraints

- Node pinned to `22.23.2` in `.node-version` and `package.json#engines`.
- All workspace packages are ESM (`"type": "module"`); relative imports in API/contracts use `.js`
  extensions (NodeNext). Web imports are extensionless (Bundler resolution).
- `@event-feedback/contracts` must be built before API/web typecheck/tests/build; root scripts do
  this (`build:contracts`).
- Local URLs: web dev server `http://localhost:5173`, API `http://127.0.0.1:3001` (dev proxy
  `/api` → `API_PROXY_TARGET`), production-like `http://127.0.0.1:3001`.
- Level 1 navigation uses hash routes (`#/home`, `#/events`, `#/feedback`), so no server rewrite is
  required; backend remains unchanged. Browser tests load the built bundle served by the API on
  port 3001 (`npm run build` required before `test:e2e` / `test:a11y`).
- Browser feedback validation at L1 is interim UX-only code; server-authoritative validation via
  shared Zod schemas is planned for L2/L4.

## Outstanding blockers / open items

- G1 gate acceptance by the owner and explicit authorization to begin Level 2.
- Owner decisions: ADR-005 (review access, privacy, retention), ADR-007 (hosting/deployment
  provider), explicit acceptance of ADR-001..004/006.
- `db:migrate` / `db:seed` scripts do not exist until Level 3.
- `npm run validate:release` fails closed until G5/G6 evidence exists (expected).
- Secret scanning uses a local baseline heuristic (`scripts/secret-scan.mjs`); dedicated tools
  (gitleaks/trufflehog) were not installed and no remote CI exists.
- Manual accessibility review (keyboard-only full flow, screen reader, 200% zoom, reduced motion)
  is **not done**; automated axe scans are necessary but not sufficient.

## Next prioritized task

- **Next phase:** Level 2 / G2 — Backend setup (owners: Backend & Data Engineer with QA/Security):
  define shared event/feedback Zod contracts and validators, add `GET /api/events` and
  `POST /api/feedback` receipt endpoint with contract tests and canonical error envelopes, keep
  interim data explicitly non-persistent and marked as such. **Blocked on owner authorization to
  start Level 2** and G1 acceptance. See `docs/ROADMAP.md`, `docs/API.md`, `docs/TEST_PLAN.md`.
