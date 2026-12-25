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
  are listed in AGENTS.md. Execution mode authorized for this cycle: **SCAFFOLD ONLY (G0)**.
- **Assumption/proposed defaults implemented in G0 (awaiting owner acceptance):**
  - ADR-001: Node.js 22.23.2 + npm workspaces; Vite vanilla TypeScript frontend; Express 5 +
    TypeScript API; shared contracts package; SQLite planned for L3.
  - ADR-002: SQLite with versioned SQL migrations and idempotent seeds (not implemented at G0).
  - ADR-003: REST JSON API with canonical error envelope.
  - ADR-004: Zod schemas shared through `packages/contracts`.
  - ADR-006: ESLint 10 flat config, Prettier 3, Vitest 5, Supertest, Playwright + axe-core.
  - ADR-005 (review access/privacy) and ADR-007 (deployment model) remain **Proposed; owner
    decision required** before release.

## Current phase

- **G0 Bootstrap — scaffold complete, awaiting owner review/acceptance of the G0 handoff.**
- Levels 1–5 have **not** started. No product pages, routes, database, or deployment exist yet.

## Completed work with evidence (2026-12-25)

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
- Local Git commit `3cd536e` on branch `main` ("chore: bootstrap G0 scaffold for Event Feedback
  Management System", 71 tracked files, no remote, nothing pushed). Run `npm ci` after checkout;
  `node_modules/`, `dist/`, `.env`, `*.sqlite`, Playwright reports are Git-ignored.

## Known conventions and constraints

- Node pinned to `22.23.2` in `.node-version` and `package.json#engines`.
- All workspace packages are ESM (`"type": "module"`); relative imports in API/contracts use `.js`
  extensions (NodeNext).
- `@event-feedback/contracts` must be built before API/web typecheck/tests/build; root scripts do
  this (`build:contracts`).
- Local URLs: web dev server `http://localhost:5173`, API `http://127.0.0.1:3001` (dev proxy
  `/api` → `API_PROXY_TARGET`), production-like `http://127.0.0.1:3001`.
- G0 test coverage is deliberately limited to scaffold smoke checks; it does **not** satisfy
  FR-01–FR-11.

## Outstanding blockers / open items

- Owner decisions: ADR-005 (review access, privacy, retention), ADR-007 (hosting/deployment
  provider), acceptance of ADR-001..004/006, and explicit authorization to begin Level 1.
- `db:migrate` / `db:seed` scripts do not exist until Level 3.
- `npm run validate:release` fails closed until G5/G6 evidence exists (expected at G0).
- Secret scanning uses a local baseline heuristic (`scripts/secret-scan.mjs`); dedicated tools
  (gitleaks/trufflehog) were not installed and no remote CI exists.
- Playwright browser smoke status is recorded in `docs/SCAFFOLD_VALIDATION.md` (see G0-05).

## Next prioritized task

- **Next phase:** Level 1 / G1 — Frontend pages (Home, Events, Feedback form skeleton with seeded
  sample events), pending owner authorization. Owner role: UI/UX & Accessibility Engineer with
  Frontend & Integration Engineer. Estimate: 1–2 focused work sessions. Acceptance: FR-01–FR-03
  UI-level criteria with responsive/keyboard/label evidence. See `docs/ROADMAP.md`.
