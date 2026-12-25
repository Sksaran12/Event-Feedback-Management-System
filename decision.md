# Architecture Decision Register

Format per ADR: ID, date, status (Proposed / Accepted / Superseded), context, options, chosen
approach, rationale/trade-offs, impact, owner, evidence, follow-up. All initial records are
**Proposed**; the G0 scaffold implements the recommended defaults so the repository is runnable,
but the owner must accept or change them before the corresponding implementation level begins.

Last updated: 2026-12-25

---

## ADR-001 — Application stack and repository layout

- **Date:** 2026-12-25
- **Status:** Proposed (default implemented in G0 scaffold)
- **Context:** The PRD requires a teaching-oriented full-stack app with accessible frontend,
  Express API, persistent SQLite database, shared validation, and isolated tests. No prior project
  repository or framework constraint existed in the workspace.
- **Options:**
  1. Vite + vanilla TypeScript frontend, Express + TypeScript API, npm workspaces, shared contracts
     package (PRD recommended default).
  2. Next.js full-stack React app.
  3. Separate frontend/backend repositories.
- **Chosen approach:** Option 1. npm workspaces: `apps/web` (Vite 8, vanilla TS),
  `apps/api` (Express 5, TS, ESM), `packages/contracts` (Zod 4 schemas/types). Node.js 22.23.2
  pinned via `.node-version` and `engines`.
- **Rationale / trade-offs:** Smallest stack satisfying the scope, clear separation of transport,
  business rules, and persistence, low framework overhead for teaching. Trade-off: no React
  component ecosystem; shared contracts must be built before consumers.
- **Impact:** Repository structure, scripts, CI workflow, and all later code.
- **Owner:** Product & Architecture Lead; acceptance by project owner.
- **Evidence:** `package.json`, workspace `package.json` files, `docs/SCAFFOLD_VALIDATION.md`.
- **Follow-up:** Owner acceptance before Level 1; revisit only via new ADR.

## ADR-002 — SQLite persistence, migrations, and seeds

- **Date:** 2026-12-25
- **Status:** Proposed (implementation deferred to L3)
- **Context:** MVP needs persistent storage of feedback and events, restart persistence, FK
  integrity, and deterministic seeds; initial data model in PRD §2.3.
- **Options:**
  1. SQLite via `better-sqlite3` with versioned SQL migrations under `database/migrations`.
  2. Node built-in `node:sqlite` (`DatabaseSync`).
  3. Hosted Postgres/SQLite service (rejected for MVP cost/complexity).
- **Chosen approach:** SQLite file on persistent disk; driver choice to be finalized at L3 after a
  compatibility check against the installed Node version (preference: maintained synchronous
  driver such as `better-sqlite3`, falling back to `node:sqlite` if native builds are blocked).
  `PRAGMA foreign_keys = ON` on every connection and verified by test; versioned SQL migrations;
  idempotent deterministic seeds (≥3 fictional events); `feedback(event_id)` + ordering index;
  UTC `created_at` generated server-side.
- **Rationale / trade-offs:** Single deployable service, no external service for MVP. Trade-off:
  single-writer and disk-durability operational requirements (backup/restore documented in
  `docs/DEPLOYMENT.md`).
- **Impact:** L3 schema, API repository, tests, deployment disk requirements.
- **Owner:** Backend & Data Engineer.
- **Evidence:** `docs/DATA_MODEL.md`; database folders reserved at G0.
- **Follow-up:** Finalize driver + migration tooling at L3; record benchmark/restart persistence
  test evidence.

## ADR-003 — API contract and error envelope

- **Date:** 2026-12-25
- **Status:** Proposed (skeleton welcome/health implemented; product routes planned L2–L4)
- **Context:** Frontend and backend need a predictable JSON API for welcome, health, events,
  feedback submission, and paginated feedback review with clear status codes.
- **Options:**
  1. REST JSON with canonical error envelope `{error:{code,message,requestId?,fieldErrors?}}`.
  2. GraphQL or tRPC.
- **Chosen approach:** Option 1. `GET /api` welcome, `GET /api/health` readiness, planned
  `GET /api/events`, `POST /api/feedback` (201), `GET /api/feedback?eventId=&limit=&offset=`
  (paginated, default 20, max 100). 400 validation, 404 unknown event/route, 413 oversized body,
  429 throttle, 401/403 review access when applicable. JSON body limit 16kb at G0; business rules
  and pagination specified in `docs/API.md` and PRD §2.4.
- **Rationale / trade-offs:** Simple, teachable, cacheable GETs, precise status codes. Trade-off:
  no built-in realtime or schema negotiation.
- **Impact:** `packages/contracts`, `apps/api/src/routes`, `apps/web/src/services/api.ts`.
- **Owner:** Backend & Data Engineer + Frontend & Integration Engineer.
- **Evidence:** `apps/api/src/routes/system.ts`, `packages/contracts/src/index.ts`,
  `tests/integration/system.test.ts`.
- **Follow-up:** Add events/feedback schemas and contract tests at L2–L4.

## ADR-004 — Runtime validation strategy

- **Date:** 2026-12-25
- **Status:** Proposed (skeleton schemas implemented)
- **Context:** Validation must be enforced server-side and shared with the frontend without
  duplicated shapes.
- **Options:**
  1. Zod schemas in `packages/contracts` exported with inferred TypeScript types.
  2. Hand-written validators per layer.
  3. Validation library coupled to a backend framework.
- **Chosen approach:** Option 1: Zod 4 in the shared contracts workspace; backend validates all
  request bodies/queries at the route boundary; frontend may reuse schemas for client hints only
  (server remains authoritative). Field limits and messages defined in `docs/API.md`.
- **Rationale / trade-offs:** One source of truth, strong TypeScript inference, small runtime
  footprint. Trade-off: adds runtime dependency to both bundles.
- **Impact:** Contracts package, API middleware/validation, web forms, unit tests.
- **Owner:** Backend & Data Engineer.
- **Evidence:** `packages/contracts/src/index.ts`, `tests/unit/contracts.test.ts`.
- **Follow-up:** Define feedback/event schemas with field-level errors at L2; target ≥80% validator
  coverage.

## ADR-005 — Review access control, privacy, and retention — OWNER DECISION REQUIRED

- **Date:** 2026-12-25
- **Status:** Proposed (owner approval required; no default is authorized for production)
- **Context:** `GET /api/feedback` and the review view expose attendee comments. The PRD requires
  minimal data collection and states the review route defaults to local development/demo only;
  no authentication system is in scope. Retention/deletion obligations must be decided before
  collecting real user data.
- **Options:**
  1. Local/demo mode only (no public deployment); reviewer route unauthenticated on localhost.
  2. Deploy with an approved reviewer access-control mechanism (e.g., platform-level SSO/basic
     auth proxy, signed session) — design must be approved before release.
  3. Public feedback publication with privacy/moderation controls (not recommended for MVP).
- **Chosen approach:** Pending owner decision. G0 makes **no** access-control claim. Until an
  option is accepted and implemented/tested, production mode must fail closed on the review route
  and the application must not be exposed publicly.
- **Rationale / trade-offs:** Privacy and security trade-offs have product/legal implications and
  cannot be guessed by an agent.
- **Impact:** Review endpoint auth, deployment configuration, retention/backup policy, privacy
  notice, anti-abuse throttling for public submission.
- **Owner:** Project owner (decision); QA/Security Lead (verification).
- **Evidence:** `docs/THREAT_MODEL.md`, `docs/DEPLOYMENT.md`.
- **Follow-up:** Owner records decision before any public deployment (G6) and before real-user
  data collection.

## ADR-006 — Dependency and quality tooling

- **Date:** 2026-12-25
- **Status:** Proposed (implemented in G0 scaffold)
- **Context:** Need reproducible installs, strict types, formatting, lint, unit/integration tests,
  browser tests, accessibility checks, dependency audit, and secret scanning.
- **Options:**
  1. npm workspaces + lockfile; TypeScript strict; ESLint flat config + Prettier; Vitest +
     Supertest; Playwright + axe-core; `npm audit`; baseline local secret scan script.
  2. Yarn/pnpm; Jest; custom scripts.
- **Chosen approach:** Option 1. Actual resolved versions recorded in `package-lock.json` and
  `references/framework-notes.md`. GitHub Actions workflow `.github/workflows/ci.yml` is provided
  as proposed CI (inactive until a remote repository/host is authorized).
- **Rationale / trade-offs:** Standard, low-friction toolchain with one lockfile. Trade-off:
  baseline secret scanner is heuristic; dedicated scanners (gitleaks) and remote CI are not yet
  provisioned.
- **Impact:** Root `package.json`, `eslint.config.js`, `prettier.config.js`, `vitest.config.ts`,
  `playwright.config.ts`, `.github/workflows/ci.yml`.
- **Owner:** QA, Security & Release Engineer.
- **Evidence:** `package-lock.json`, `Test.lint`, `docs/SCAFFOLD_VALIDATION.md`.
- **Follow-up:** Add approved secret scanner and remote CI once hosting is authorized; add
  `db:migrate`/`db:seed` entries to `Test.lint` at L3.

## ADR-007 — Deployment model and hosting — OWNER DECISION REQUIRED

- **Date:** 2026-12-25
- **Status:** Proposed (owner approval required; nothing deployed)
- **Context:** G6 requires an approved hosting provider, single-service vs split deployment,
  HTTPS, persistent SQLite disk, backup/restore, and access control.
- **Options:**
  1. Single web service serving built frontend + API on same origin with a persistent disk for
     SQLite (PRD default).
  2. Split static frontend + API service with managed database (higher cost/complexity).
- **Chosen approach:** Pending owner decision; default proposal is option 1 behind HTTPS with
  restricted reviewer access per ADR-005 and automated backups. No cloud accounts, domains, or
  deployments have been created.
- **Rationale / trade-offs:** Cost, ops complexity, data residency, and privacy responsibilities
  belong to the owner.
- **Impact:** `docs/DEPLOYMENT.md`, environment variables, backups, release gates G5/G6.
- **Owner:** Project owner (decision); QA/Security Lead (evidence); Release owner (authorization).
- **Evidence:** `docs/DEPLOYMENT.md`.
- **Follow-up:** Accept/change before G6; `npm run validate:release` must pass with evidence in
  `docs/evidence/`.

---

## Decision & authorization log (non-ADR)

- **2026-12-25 — Owner authorized Level 1 frontend pages only.** Scope: Home, Events, Feedback pages
  in `apps/web` with synthetic browser-only sample data and client-side validation, keeping the
  frontend and backend separated. This is a work authorization, not acceptance of ADR-001–007.
  Outcome: Level 1 pages, tests, and `docs/evidence/g1-acceptance.md`; backend (`apps/api`,
  `packages/contracts`) unchanged. Awaiting G1 gate review and authorization for Level 2.
- **2026-12-25 — Level 1 design revised at owner request.** The initial generic slate/blue
  card-grid UI was rejected ("like AI generated, not simple"). Owner selected the **editorial
  paper-form** direction and confirmed scope stays **Level 1 redesign only** (no Level 2+ API,
  database, or integration work in this pass). Shell, Home, Events, Feedback, and Not-found pages
  were rebuilt on warm paper, ink text, serif headings, hairline rules, one vermilion accent; tests
  and `docs/evidence/g1-acceptance.md` updated. Levels 2–5 remain unauthorized.

---

## Integration cycle (each feature cycle)

1. Define requirement ID and contract (update `packages/contracts`, `docs/API.md`).
2. Agree interfaces and file ownership between roles.
3. Implement unit-tested pieces (validators, services, repositories).
4. Integrate frontend ↔ API ↔ database.
5. Run contract, integration, browser, and accessibility checks with recorded evidence.
6. Review security and accessibility; record decision changes in this file.
7. Update `memory.md` and relevant documentation.
8. Supersede ADRs transparently when the approach changes.
