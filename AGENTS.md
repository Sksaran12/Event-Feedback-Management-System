# AGENTS.md — Engineering Rules

**Project:** Event Feedback Management System (`event-feedback-management-system`)
**Status:** G0 scaffold. Levels 1–5 are NOT authorized yet.
**Authority:** `docs/PRD.md` (owner-supplied Master PRD), this file, `decision.md`, and `standards.config`.

## 1. Purpose and boundaries

Build a small full-stack teaching application that lets event attendees submit feedback
(event, rating 1–5, comment) and lets an organizer/reviewer view persisted feedback for an event.

- **In scope (MVP, later levels):** home page, seeded events, accessible feedback form, Express API
  (`/api`, `/api/health`, `/api/events`, `POST /api/feedback`, `GET /api/feedback`), SQLite
  persistence with migrations/seeds, feedback review view, validation, error/empty/loading states,
  tests, docs.
- **Out of scope unless separately approved:** accounts/registration, social profiles, payments,
  analytics dashboards, event creation/editing, notifications, uploads, feedback edit/delete UI,
  multi-tenancy, mobile apps, external integrations.
- **G0 scaffold only:** do not implement Level 1–5 product features, do not deploy, push, or
  publish anything without explicit owner authorization.

## 2. Repository layout

```text
README.md          Quick start, commands, local URLs, environment variables
AGENTS.md          Engineering rules (this file)
frontend/          Vite + vanilla TypeScript frontend (pages, components, styles, assets)
backend/api/       Express + TypeScript API (config, routes, services, repositories, db)
backend/contracts/ Shared Zod schemas and types (@event-feedback/contracts)
backend/database/  Versioned SQL migrations and deterministic seeds (L3)
tests/             unit, integration, e2e, accessibility, fixtures, support
scripts/           scaffold validator, release check, secret scan
docs/              PRD, architecture, API, data model, roadmap, test plan, threat model, deployment, validation
references/        Official source register, framework/security notes, verification log
Ponytail.rtk       Skill/MCP audit manifest (project-defined JSON)
standards.config   Enforceable engineering standard profile (project-defined JSON)
Test.lint          Test/lint/type/security gate contract (project-defined JSON)
```

This `frontend/` + `backend/` layout (owner-authorized 2026-12-27) supersedes the illustrative
directory tree in the Master PRD; `backend/contracts` is the shared Zod contract package consumed
by both frontend and backend through `@event-feedback/contracts`.

Read every applicable instruction file before modifying code. If a subdirectory later adds a
narrower `AGENTS.md`, follow it for that subtree. Never overwrite or delete unrelated files.

## 3. Stack and approved commands

Approved stack (see ADR-001, ADR-006; proposed defaults implemented in G0):
Node.js 22.23.2 (pinned in `.node-version`), npm workspaces, TypeScript strict, Vite (vanilla TS),
Express 5, Zod shared contracts, Vitest, Supertest, Playwright + axe-core, ESLint 10 flat config,
Prettier 3, SQLite (driver decision pending at L3).

| Command | Purpose |
|---|---|
| `npm ci` | Reproducible install from `package-lock.json` |
| `npm run dev` | Run API (3001) + web dev server (5173, `/api` proxied) |
| `npm run build` | Build contracts → API → web |
| `npm start` | Run production-like single service on API host/port |
| `npm run format:check` / `npm run format` | Check / apply Prettier formatting |
| `npm run lint` | ESLint zero errors |
| `npm run typecheck` | Strict TypeScript across workspaces |
| `npm run test:unit` / `npm run test:integration` | Vitest unit / integration tests |
| `npm run test:e2e` / `npm run test:a11y` | Playwright browser / axe-core checks |
| `npm run security:audit` | `npm audit --audit-level=high` |
| `npm run security:secrets` | Baseline local secret scan (`scripts/secret-scan.mjs`) |
| `npm run validate:scaffold` | G0 scaffold structure/manifest/link validation |
| `npm run validate:release` | Fail-closed release evidence check (expected non-zero until G5/G6) |

`db:migrate` and `db:seed` do **not** exist yet; they are added and tested at Level 3.

## 4. Coding standards

- Strict TypeScript everywhere. No unexplained `any`, no `@ts-ignore`, no disabled lint rules, no
  suppressed errors, no silently swallowed exceptions.
- Meaningful names, small cohesive functions, typed boundaries. Apply KISS, YAGNI, DRY, and
  proportionate SOLID; avoid speculative abstraction layers.
- Keep HTTP transport (routes/middleware), business rules (services), and persistence
  (repositories) separate. Do not couple browser UI to database internals.
- Validate at trust boundaries using schemas from `backend/contracts`; never trust client
  validation. Share contract types instead of duplicating shapes.
- Parameterized SQL only; never build queries from user input. Use safe DOM APIs (`textContent`)
  rather than injecting HTML. Never expose secrets through client bundles, logs, or error bodies.
- Formatting is owned by Prettier; do not hand-format against `prettier.config.js`.
- No placeholder credentials, no fake lockfiles, no no-op "success" scripts.

## 5. Security, privacy, and accessibility constraints

- Security baseline: OWASP ASVS applicable controls (see `standards.config`), input length limits,
  body size limit (16kb at G0), rate limiting before public submission, safe error envelopes
  (`{ error: { code, message, requestId?, fieldErrors? } }`), no stack traces or database details
  in responses, dependency audit, secret scan.
- Privacy: collect only event, rating, and trimmed comment (1–1,000 characters later). No names,
  emails, phone numbers, or other unnecessary identifiers. Never log raw feedback or secrets.
  Development/test data must be synthetic and clearly marked.
- Review route defaults to local development/demo only. Production review access is an **open owner
  decision (ADR-005)**; production mode must fail closed until an access-control mechanism is
  approved. Never expose the demo mode to the public internet.
- Accessibility target: WCAG 2.2 Level AA for applicable core-page criteria. Every UI change must
  preserve semantic landmarks, visible labels, keyboard/focus behavior, error announcements,
  prefers-reduced-motion handling, and responsive reflow at 320px/tablet/desktop. Automated axe
  checks are necessary but not sufficient; manual review must be recorded.
- Distinguish scaffold smoke checks from product acceptance. No invented PASS results.

## 6. Testing expectations

- Unit tests: validators (blank/whitespace, unknown types, rating boundaries 1–5, length limits),
  business rules, error mapping. Target ≥80% line coverage for core validators/services once they
  exist.
- Integration tests: welcome/readiness, events, POST success/invalid/unknown-event, GET
  pagination/filtering/access control, foreign keys, persistent insert/retrieve with temporary
  databases, migration/seed repeatability.
- Browser/a11y tests: navigation, event selection, invalid form, successful submission, persisted
  review, loading/error/empty states, network failure retry, no duplicate submit while pending,
  axe-core scans plus manual keyboard/focus checks.
- Security tests: validation bypass, SQL injection, hostile comment text, reviewer access
  boundaries, request/rate limits, error redaction.
- Every new behavior needs at least one meaningful automated test. A file's existence proves
  nothing.

## 7. Change ownership and collaboration

- One owner per work item. The five roles are Product & Architecture Lead, UI/UX & Accessibility
  Engineer, Backend & Data Engineer, Frontend & Integration Engineer, and QA/Security/Release
  Engineer (see `docs/PRD.md` §5). Any parallel work is allowed only after contracts are agreed;
  never edit shared files simultaneously without coordination.
- Handoffs state: task ID, changed paths, summary, contract changes, checks run with results,
  residual risks, next owner.
- Never alter Git history, push, publish, rotate secrets, migrate a real database, create external
  accounts, or deploy without explicit owner authority.

## 8. Memory and decision logs

- Read `memory.md` and `decision.md` before starting work.
- Update `memory.md` after each accepted milestone or meaningful discovery: facts vs assumptions,
  evidence paths, blockers, next task. Never store secrets, private payloads, or sensitive logs.
- Record architectural choices in `decision.md` as numbered ADRs with status
  `Proposed`/`Accepted`/`Superseded`; supersede transparently, never rewrite silently. Owner-dependent
  decisions (access/privacy, retention, deployment provider) must remain `Proposed` until the owner
  approves.

## 9. Definition of done

A change is done only when:

1. Acceptance criteria for its requirement ID(s) are met and demonstrable with evidence.
2. Code is strictly typed, formatted, lint-clean, and builds.
3. Relevant unit/integration/browser/a11y/security tests exist and pass (or are honestly recorded
   as BLOCKED with cause).
4. Contracts, docs (`docs/API.md`, `docs/DATA_MODEL.md`, `docs/TEST_PLAN.md`, etc.), `memory.md`,
   and `decision.md` are updated as applicable.
5. Security, privacy, and accessibility implications have been reviewed.
6. Residual risks and manual checks are disclosed in the handoff.

Scaffold done (G0) is defined in `docs/PRD.md` §9. Product done requires FR-01–FR-11 evidence across
Levels 1–5. Production ready additionally requires accepted ADR-005/ADR-007 and G6 owner
authorization.
