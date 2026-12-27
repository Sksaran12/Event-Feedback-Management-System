# Roadmap

Planning units are **focused work sessions** (estimates, not calendar deadlines). Each level
depends on acceptance of the previous gate. No dates are committed. Status values:
`DONE` (gate accepted), `SCAFFOLDED` (structure exists, gate not accepted), `IMPLEMENTED` (built
with automated checks recorded; gate review/acceptance pending), `PENDING` (not started),
`BLOCKED`.

Current phase: **Levels 1–5 implemented locally (2026-12-25) with automated evidence in
`docs/evidence/g5-acceptance-report.md`; owner gate acceptance not recorded. G6 release is
BLOCKED on owner decisions ADR-005 (review access/privacy/retention) and ADR-007
(hosting/backup), and explicit owner authorization.** Nothing has been pushed or deployed.

| Gate | Milestone | Estimate | Status |
|---|---|---|---|
| G0 | Repository bootstrap | 1–2 sessions | SCAFFOLDED — evidence in `docs/SCAFFOLD_VALIDATION.md`; owner acceptance not separately recorded |
| G1 / L1 | Frontend pages | 1–2 sessions | IMPLEMENTED — evidence in `docs/evidence/g1-acceptance.md`; pages later rewired to the real API at L4; G1 gate acceptance not separately recorded |
| G2 / L2 | Backend setup | 1–2 sessions | IMPLEMENTED — contracts, routes, validation, throttle, tests; evidence in `docs/evidence/g5-acceptance-report.md` |
| G3 / L3 | Database basics | 1–2 sessions | IMPLEMENTED — `better-sqlite3`, migrations, seeds, repositories, persistence tests |
| G4 / L4 | Frontend/backend integration | 1–2 sessions | IMPLEMENTED — real POST/GET wiring, review page, states, e2e + a11y tests |
| G5 / L5 | Final touch and review | 1–2 sessions | IMPLEMENTED (automated checks + developer self-review); independent human audits and owner G5 acceptance not recorded |
| G6 | Authorized release | separate decision | BLOCKED — owner decisions ADR-005/ADR-007 required; production review route fails closed |

> Authorization note: Levels 2–5 were implemented in sequence following the owner's pasted
> Level 1–5 task list (recorded in `decision.md`). This is work authorization, not acceptance of
> ADR-001–007 or authorization to deploy.

## G0 — Bootstrap (SCAFFOLDED; evidence recorded)

| Task | Description | Owner role | Status | Evidence |
|---|---|---|---|---|
| G0-T01 | Workspace inspection, runtime/tool/skill audit | Product & Architecture Lead | DONE | `Ponytail.rtk`, `references/framework-notes.md` |
| G0-T02 | Governance files and ADR register | Product & Architecture Lead | DONE | `AGENTS.md`, `memory.md`, `decision.md`, `workflows.md`, `standards.config`, `Test.lint` |
| G0-T03 | Repository scaffold, tooling config, lockfile | QA/Security/Release Engineer | DONE | `package.json`, `package-lock.json`, configs |
| G0-T04 | Minimal runnable web/API smoke skeleton | Frontend & Integration + Backend & Data Engineers | DONE | `backend/api/src/*`, `frontend/*`, `backend/contracts/src/index.ts` |
| G0-T05 | Baseline tests and validation scripts | QA/Security/Release Engineer | DONE | `tests/*`, `scripts/*`, `docs/SCAFFOLD_VALIDATION.md` |
| G0-T06 | Reference register and docs | Product & Architecture Lead | DONE | `docs/*`, `references/*` |
| G0-T07 | Owner acceptance of G0 handoff and authorization for L1 | Project Owner | DONE (authorization given in conversation; formal G0 acceptance not separately recorded) | `decision.md` log |

## L1 / G1 — Frontend pages (IMPLEMENTED; rewired to API at L4)

| Task ID | Description | Owner role | Status | Acceptance evidence |
|---|---|---|---|---|
| L1-T01 | Requirements → UI flow, page structure, state matrix | UI/UX & Accessibility Engineer | IMPLEMENTED | Semantic shell + editorial paper-form design (revised 2026-12-25 at owner request) |
| L1-T02 | Semantic shell, navigation, active page indication | Frontend & Integration Engineer | IMPLEMENTED | `tests/e2e/navigation.spec.ts`, `tests/accessibility/pages.spec.ts`; FR-01 |
| L1-T03 | Events list with empty/error states | Frontend & Integration Engineer | IMPLEMENTED (now from API) | `frontend/src/pages/events-page.ts`, `tests/e2e/navigation.spec.ts`; FR-02 |
| L1-T04 | Feedback form: labels, constraints, validation, states | Frontend & Integration Engineer | IMPLEMENTED (now shared contracts + API) | `frontend/src/pages/feedback-page.ts`, `tests/e2e/feedback.spec.ts`; FR-03, FR-10 |
| G1 | Gate review (design, responsive, keyboard, FR-01–FR-03 UI criteria) | UI/UX & Accessibility Engineer + QA | IMPLEMENTED — formal acceptance not recorded | `docs/evidence/g1-acceptance.md`; manual review recorded as developer self-review at L5 |

At L1 the pages used synthetic client-only sample data and a preview-only submit. At L4
`frontend/src/data/sample-events.ts` was removed; Events/Feedback/Review now use the API and SQLite
database. The L1 history remains in Git commits `9fa56bb` and `323735e`. On 2026-12-25 the owner
requested a modern event-tech SaaS redesign; the editorial theme was replaced across Home, Events,
Feedback, and Review with Inter typography, indigo accents, cards, Lucide icons, and locally
vendored event photos (recorded in `decision.md` and `references/event-image-credits.md`).

## L2 / G2 — Backend setup (IMPLEMENTED)

Deliverables: Express server start, `GET /api`, `GET /api/health` (DB-aware), shared Zod contracts
and field errors, `GET /api/events`, `POST /api/feedback` receipt endpoint with 201/400/404/413/429,
canonical error envelopes, in-memory rate throttle, contract/integration tests. No interim
in-memory persistence was added; routes were built directly against the L3 SQLite repository.

| Task ID | Description | Owner role | Status | Evidence |
|---|---|---|---|---|
| L2-T01 | Contracts: feedback/event schemas, validation rules, field errors | Backend & Data Engineer | IMPLEMENTED | `backend/contracts/src/index.ts`; `tests/unit/product-contracts.test.ts` |
| L2-T02 | Events API (`GET /api/events`) from seeded SQLite events | Backend & Data Engineer | IMPLEMENTED | `backend/api/src/routes/events.ts`; `tests/integration/events.test.ts` |
| L2-T03 | Feedback receipt endpoint, status codes, 404 unknown event | Backend & Data Engineer | IMPLEMENTED | `backend/api/src/routes/feedback.ts`, `services/feedback-service.ts`; `tests/integration/feedback.test.ts` |
| L2-T04 | Health readiness + error envelope + limits/throttle | Backend & Data Engineer + QA | IMPLEMENTED | `routes/system.ts`, `middleware/rate-limit.ts`, `middleware/error-handler.ts`; integration tests |
| G2 | Gate review: API contract tests, validation | Backend & Data Engineer + QA | IMPLEMENTED — formal acceptance not recorded | `docs/evidence/g5-acceptance-report.md` |

## L3 / G3 — Database basics (IMPLEMENTED)

Deliverables: SQLite driver (`better-sqlite3@^13.2.0`), migrations `0001`/`0002` with
`schema_migrations` and transactional application, idempotent `backend/database/seeds/events.json`
(4 fictional events), `db:migrate` / `db:seed` root scripts, parameterized repositories,
`PRAGMA foreign_keys = ON`, DB CHECK constraints, indexes, temp-DB isolation, restart persistence
test.

| Task ID | Description | Owner role | Status | Evidence |
|---|---|---|---|---|
| L3-T01 | Finalize SQLite driver (ADR-002) and verify Node 22.23.2 compatibility | Backend & Data Engineer | IMPLEMENTED | `decision.md` ADR-002; `backend/api/package.json`; lockfile |
| L3-T02 | Migrations `0001`/`0002`, `schema_migrations`, FK pragma, indexes | Backend & Data Engineer | IMPLEMENTED | `backend/database/migrations/*.sql`, `backend/api/src/db/migrations.ts`; `tests/integration/database.test.ts` |
| L3-T03 | Idempotent deterministic seeds (≥3 fictional events) | Backend & Data Engineer | IMPLEMENTED | `backend/database/seeds/events.json`, `backend/api/src/db/seeds.ts`; integration + CLI runs |
| L3-T04 | Repository with parameterized queries, pagination/filtering | Backend & Data Engineer | IMPLEMENTED | `backend/api/src/repositories/*.ts`; `tests/integration/*.test.ts` |
| L3-T05 | Restart persistence and temp-database isolation tests | QA/Security/Release Engineer | IMPLEMENTED | `tests/integration/database.test.ts`; `tests/support/e2e-server.mjs` |
| G3 | Gate review: persistence, migrations, seeds, constraints | Backend & Data Engineer + QA | IMPLEMENTED — formal acceptance not recorded | `docs/evidence/g5-acceptance-report.md` |

## L4 / G4 — Frontend/backend integration (IMPLEMENTED)

Deliverables: typed API client using contracts, real `POST /api/feedback` with success only after
201, loading/error/retry states with retained form entries, pending duplicate-submit protection,
real `GET /api/feedback` review page with event filter and "Load more" pagination, review link in
primary navigation, e2e and axe tests including network failure and hostile-comment rendering.

| Task ID | Description | Owner role | Status | Evidence |
|---|---|---|---|---|
| L4-T01 | Typed web API client for events/feedback (POST/GET) with contract parsing | Frontend & Integration Engineer | IMPLEMENTED | `frontend/src/services/api.ts`; `tests/unit/web-foundation.test.ts` |
| L4-T02 | Wire feedback form states (loading/error/success/retry, disable while pending) | Frontend & Integration Engineer | IMPLEMENTED | `frontend/src/pages/feedback-page.ts`; `tests/e2e/feedback.spec.ts`; FR-03/FR-08/FR-09 |
| L4-T03 | Feedback review page from real API (filter, pagination, states) | Frontend & Integration Engineer | IMPLEMENTED | `frontend/src/pages/review-page.ts`; `tests/e2e/review.spec.ts`; FR-07 |
| L4-T04 | E2E + a11y tests for full flow and failure states | QA/Security/Release Engineer | IMPLEMENTED | `tests/e2e/*.spec.ts`, `tests/accessibility/pages.spec.ts`; FR-08–FR-10 |
| G4 | Gate review: real integrated flow | Frontend & Backend Leads + QA | IMPLEMENTED — formal acceptance not recorded | `docs/evidence/g5-acceptance-report.md` |

## L5 / G5 — Final touch and review (IMPLEMENTED, automated + self-review)

Deliverables: UI polish and responsive/state visuals reviewed via 320/768/1280 screenshots,
complete acceptance run (all gates), developer self-review of accessibility and security,
production-like local smoke test (production fail-closed 403, restart persistence), release
documentation.

| Task ID | Description | Owner role | Status | Acceptance evidence |
|---|---|---|---|---|
| L5-T01 | UI polish, responsive refinement, empty/loading/error visuals | UI/UX & Accessibility Engineer | IMPLEMENTED | `frontend/src/styles/*.css`; SaaS redesign verified at 320/768/1280 (temp screenshots, not committed); `docs/evidence/g5-acceptance-report.md` §3 |
| L5-T02 | Accessibility review (keyboard, focus, contrast, reduced motion, zoom/reflow) | UI/UX & Accessibility Engineer | IMPLEMENTED as developer self-review + automated reduced-motion/200%-zoom checks; independent human audit NOT done | `docs/evidence/accessibility-manual-review.md`, `tests/accessibility/pages.spec.ts` |
| L5-T03 | Security review, threat model validation, security headers, log redaction, coverage, dependency/secret scans | QA/Security/Release Engineer | IMPLEMENTED as developer self-review | `docs/evidence/security-review.md`, `npm run test:coverage` |
| L5-T04 | Production-like build/start smoke, local backup/restore drill, FR-01–FR-11 acceptance report | QA/Security/Release Engineer | IMPLEMENTED (local only) | `docs/evidence/deployment-smoke-test.md`, `docs/evidence/backup-restore-drill.md`, `docs/evidence/g5-acceptance-report.md` |
| G5 | Gate review: release candidate acceptance | QA/Security/Release Engineer | IMPLEMENTED (self-review) — independent audits and owner acceptance NOT recorded | Evidence bundle G5 present; `validate:release` still fails on missing G6 artifacts |

### G6 preparation completed locally (2026-12-27, owner-independent work)

- Security response headers middleware + integration tests (`backend/api/src/middleware/security-headers.ts`,
  `tests/integration/system.test.ts`).
- Vitest v8 coverage instrumentation with ≥80% thresholds (`npm run test:coverage`: 91.98% lines
  on core modules).
- Automated log-redaction test (`tests/integration/logging.test.ts`).
- Automated `prefers-reduced-motion` and 200%-zoom reflow checks (`tests/accessibility/pages.spec.ts`).
- Local SQLite backup/restore drill (`docs/evidence/backup-restore-drill.md`; local temp DB only).

## G6 — Authorized release (BLOCKED)

Prerequisites (owner actions): accept ADR-005 (access control mechanism, privacy notice,
retention/deletion), accept ADR-007 (hosting provider, costs, HTTPS, persistent disk,
backups/restore), implement the approved reviewer access mechanism and production configuration,
verify staging smoke and backup/restore drill, record explicit `AUTHORIZED` decision in
`docs/evidence/g6-owner-authorization.md`. `npm run validate:release` must pass. No public
deployment is authorized by G0 or G5 alone; today `npm run validate:release` exits 1 (missing
`g6-owner-authorization.md`, and `deployment-smoke-test.md` documents only local smoke, not staging).

## Gate quality criteria reference

- **G0:** governance/docs/manifests parse; scripts map to real tools; clean install/build/lint/
  typecheck and skeleton smoke checks pass; Git ignore verified; fresh setup reproducible.
- **G1–G4:** milestone functional criteria + associated tests + lint/type/build/security checks +
  docs/contracts updated; stop at documented blockers.
- **G5:** all in-scope FR acceptance tests pass; no unresolved critical/high exploitable security
  issue; no axe violations in tested core states; manual checks recorded (self-review with gaps
  disclosed); no exposed secrets; production-like build/start smoke evidence.
- **G6:** G5 accepted + owner approvals + staging smoke + backup/restore/rollback verified +
  explicit authorization.
