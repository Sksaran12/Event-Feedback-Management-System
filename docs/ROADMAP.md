# Roadmap

Planning units are **focused work sessions** (estimates, not calendar deadlines). Each level
depends on acceptance of the previous gate. No dates are committed. Status values:
`DONE` (gate accepted), `SCAFFOLDED` (structure exists, gate not accepted), `IMPLEMENTED` (built
with automated checks recorded; gate review/acceptance pending), `PENDING` (not started),
`BLOCKED`.

Current phase: **G0 scaffold complete (evidence in `docs/SCAFFOLD_VALIDATION.md`); Level 1 / G1
frontend pages implemented and awaiting gate review. Owner authorized Level 1 only; Levels 2–5 are
NOT authorized.**

| Gate | Milestone | Estimate | Status |
|---|---|---|---|
| G0 | Repository bootstrap | 1–2 sessions | SCAFFOLDED — evidence in `docs/SCAFFOLD_VALIDATION.md`; awaiting owner review |
| G1 / L1 | Frontend pages | 1–2 sessions | IMPLEMENTED — automated checks in `docs/evidence/g1-acceptance.md`; G1 gate review pending |
| G2 / L2 | Backend setup | 1–2 sessions | PENDING — requires owner authorization after G1 |
| G3 / L3 | Database basics | 1–2 sessions | PENDING |
| G4 / L4 | Frontend/backend integration | 1–2 sessions | PENDING |
| G5 / L5 | Final touch and review | 1–2 sessions | PENDING |
| G6 | Authorized release | separate decision | BLOCKED — owner decisions ADR-005/ADR-007 required |

## G0 — Bootstrap (DONE at scaffold level, awaiting acceptance)

| Task | Description | Owner role | Depends on | Status | Evidence |
|---|---|---|---|---|---|
| G0-T01 | Workspace inspection, runtime/tool/skill audit | Product & Architecture Lead | — | DONE | `Ponytail.rtk`, `references/framework-notes.md` |
| G0-T02 | Governance files and ADR register | Product & Architecture Lead | T01 | DONE | `AGENTS.md`, `memory.md`, `decision.md`, `workflows.md`, `standards.config`, `Test.lint` |
| G0-T03 | Repository scaffold, tooling config, lockfile | QA/Security/Release Engineer | T02 | DONE | `package.json`, `package-lock.json`, tsconfigs, ESLint/Prettier/Vitest/Playwright configs |
| G0-T04 | Minimal runnable web/API smoke skeleton | Frontend & Integration + Backend & Data Engineers | T03 | DONE | `apps/api/src/*`, `apps/web/*`, `packages/contracts/src/index.ts` |
| G0-T05 | Baseline tests and validation scripts | QA/Security/Release Engineer | T04 | DONE | `tests/*`, `scripts/*`, `docs/SCAFFOLD_VALIDATION.md` |
| G0-T06 | Reference register and docs | Product & Architecture Lead | T01 | DONE | `docs/*`, `references/*` |
| G0-T07 | Owner acceptance of G0 handoff and authorization for L1 | Project Owner | T01–T06 | BLOCKED (owner action) | Pending owner response |

## L1 / G1 — Frontend pages (IMPLEMENTED 2026-12-25 — gate review pending)

Deliverables: Home page with title/description; Home–Events–Feedback navigation with accessible
active state; Events page with sample seeded event cards and feedback action; Feedback page with
accessible basic form (event select, rating, comment), visible labels, constraints, error/success
states; responsive layout at 320px/tablet/desktop.

| Task ID | Description | Owner role | Depends on | Estimate | Status | Acceptance evidence |
|---|---|---|---|---|---|---|
| L1-T01 | Requirements → UI flow, page structure, state matrix | UI/UX & Accessibility Engineer | G0 accepted | 0.25 | IMPLEMENTED | Semantic shell + page/state structure in `apps/web`; editorial paper-form design (revised 2026-12-25 at owner request after generic first pass); error summary + inline errors |
| L1-T02 | Semantic shell, navigation, active page indication | Frontend & Integration Engineer | L1-T01 | 0.5 | IMPLEMENTED | `tests/e2e/navigation.spec.ts`, `tests/accessibility/pages.spec.ts`; FR-01 |
| L1-T03 | Events list from synthetic sample data + empty/error states | Frontend & Integration Engineer | L1-T02 | 0.5 | IMPLEMENTED | `apps/web/src/pages/events-page.ts`, `tests/unit/web-foundation.test.ts`, `tests/e2e/navigation.spec.ts`; FR-02 |
| L1-T04 | Feedback form: labels, constraints, client validation, states | Frontend & Integration Engineer | L1-T01, L1-T02 | 0.75 | IMPLEMENTED | `apps/web/src/pages/feedback-page.ts`, `apps/web/src/features/feedback/validation.ts`, `tests/unit/web-foundation.test.ts`, `tests/e2e/feedback.spec.ts`, `tests/accessibility/pages.spec.ts`; FR-03, FR-10 |
| G1 | Gate review (design, responsive, keyboard, FR-01–FR-03 UI criteria) | UI/UX & Accessibility Engineer + QA | L1-T01–T04 | 0.25 | IMPLEMENTED — gate acceptance pending | Automated checks recorded in `docs/evidence/g1-acceptance.md`; manual keyboard/contrast/zoom review not yet performed (planned L5) |

Interim data at L1 is synthetic UI sample data only and must be marked nonpersistent; no fake API
success. At L1 the events/feedback actions are browser-only and the submit button is labelled
"Check my feedback" with a "Preview only — not sent or saved" result; there is no empty/error UI
state for a missing API yet because no events API exists before L2.

## L2 / G2 — Backend setup (PENDING)

Deliverables: Express server start, `GET /api`, `GET /api/health`, `POST /api/feedback` receipt
endpoint, contract/validation tests, review display route skeleton; interim in-memory/fixture data
explicitly marked nonpersistent.

| Task ID | Description | Owner role | Depends on | Estimate | Status | Acceptance evidence |
|---|---|---|---|---|---|---|
| L2-T01 | Contracts: feedback/event schemas, validation rules, field errors | Backend & Data Engineer | G1 accepted | 0.5 | PENDING | Unit tests ≥80% validators; FR-03/FR-05 |
| L2-T02 | Events API (`GET /api/events`) with fixture data marked interim | Backend & Data Engineer | L2-T01 | 0.5 | PENDING | Integration tests; FR-02 |
| L2-T03 | Feedback receipt endpoint (in-memory interim), status codes, 404 unknown event | Backend & Data Engineer | L2-T01 | 0.75 | PENDING | Integration tests; FR-04/FR-05 |
| L2-T04 | Health readiness + error envelope + request limits/throttle baseline | Backend & Data Engineer + QA | L2-T03 | 0.5 | PENDING | Integration tests; FR-04/FR-09 |
| G2 | Gate review: API contract tests, validation, no fake persistence claim | Backend & Data Engineer + QA | L2-T01–T04 | 0.25 | PENDING | Gate evidence |

## L3 / G3 — Database basics (PENDING)

Deliverables: SQLite driver, migrations, seeds, `feedback`/`events` tables with constraints and
indexes, `db:migrate` / `db:seed` root scripts, insert and retrieve list, restart persistence test;
remove interim persistence.

| Task ID | Description | Owner role | Depends on | Estimate | Status | Acceptance evidence |
|---|---|---|---|---|---|---|
| L3-T01 | Finalize SQLite driver decision (ADR-002) and verify Node 22.23.2 compatibility | Backend & Data Engineer | G2 accepted | 0.25 | PENDING | ADR update + compatibility note |
| L3-T02 | Migrations `0001`/`0002`, `schema_migrations`, FK pragma, indexes | Backend & Data Engineer | L3-T01 | 0.5 | PENDING | `db:migrate` repeat test |
| L3-T03 | Idempotent deterministic seeds (≥3 fictional events) | Backend & Data Engineer | L3-T02 | 0.25 | PENDING | Seed rerun produces identical rows |
| L3-T04 | Repository with parameterized queries, pagination/filtering; replace fixtures | Backend & Data Engineer | L3-T02, L3-T03 | 0.75 | PENDING | Integration + DB constraint tests; FR-05–FR-07 |
| L3-T05 | Restart persistence and temp-database isolation tests | QA/Security/Release Engineer | L3-T04 | 0.5 | PENDING | Test logs; FR-06 |
| G3 | Gate review: persistence, migrations, seeds, constraints | Backend & Data Engineer + QA | L3-T01–T05 | 0.25 | PENDING | Gate evidence |

## L4 / G4 — Frontend/backend integration (PENDING)

Deliverables: Real form `POST` with success confirmation only after 201; actual `GET /api/feedback`
review display; required-field validation; failure/retry with form contents retained; real e2e
tests; review page discoverable from navigation.

| Task ID | Description | Owner role | Depends on | Estimate | Status | Acceptance evidence |
|---|---|---|---|---|---|---|
| L4-T01 | Typed web API client for events/feedback (POST/GET) with contract parsing | Frontend & Integration Engineer | G3 accepted | 0.5 | PENDING | Unit tests; FR-08 |
| L4-T02 | Wire feedback form states (loading/error/success/retry, disable while pending) | Frontend & Integration Engineer | L4-T01 | 0.75 | PENDING | Browser tests; FR-03/FR-08/FR-09 |
| L4-T03 | Feedback review page/section from real API (event, rating, comment, time, pagination) | Frontend & Integration Engineer | L4-T01 | 0.75 | PENDING | Browser tests; FR-07 |
| L4-T04 | E2E + a11y tests for full flow and network failure states | QA/Security/Release Engineer | L4-T02, L4-T03 | 0.75 | PENDING | Playwright evidence; FR-08–FR-10 |
| G4 | Gate review: real integrated flow, no mocks replacing acceptance | Frontend & Backend Leads + QA | L4-T01–T04 | 0.25 | PENDING | Gate evidence |

## L5 / G5 — Final touch and review (PENDING)

Deliverables: styling polish, navigation/data accuracy confirmation, complete acceptance run,
manual accessibility and security review, production-like smoke test, release documentation.

| Task ID | Description | Owner role | Depends on | Estimate | Status | Acceptance evidence |
|---|---|---|---|---|---|---|
| L5-T01 | UI polish, responsive refinement, empty/loading/error visuals | UI/UX & Accessibility Engineer | G4 accepted | 0.5 | PENDING | Screenshots/notes; FR-10 |
| L5-T02 | Manual accessibility review (keyboard, focus, contrast, SR, zoom/reflow) | UI/UX & Accessibility Engineer | L5-T01 | 0.5 | PENDING | `docs/evidence/accessibility-manual-review.md` |
| L5-T03 | Security review, threat model validation, dependency/secret scans | QA/Security/Release Engineer | G4 accepted | 0.5 | PENDING | `docs/evidence/security-review.md`; FR-11 |
| L5-T04 | Production-like build/start smoke and full FR-01–FR-11 acceptance report | QA/Security/Release Engineer | L5-T01–T03 | 0.5 | PENDING | `docs/evidence/g5-acceptance-report.md` |
| G5 | Gate review: release candidate acceptance | QA/Security/Release Engineer | L5-T01–T04 | 0.25 | PENDING | Gate evidence |

## G6 — Authorized release (BLOCKED)

Prerequisites (owner actions): accept ADR-005 (access, privacy, retention), accept ADR-007
(hosting provider, costs, HTTPS, persistent disk, backups/restore), verify configuration and
staging smoke tests, record explicit `AUTHORIZED` decision in `docs/evidence/g6-owner-authorization.md`.
`npm run validate:release` must pass. No public deployment is authorized by G0 or G5 alone.

## Gate quality criteria reference

- **G0:** governance/docs/manifests parse; scripts map to real tools; clean install/build/lint/
  typecheck and skeleton smoke checks pass; Git ignore verified; fresh setup reproducible.
- **G1–G4:** milestone functional criteria + associated tests + lint/type/build/security checks +
  docs/contracts updated; stop at documented blockers.
- **G5:** all in-scope FR acceptance tests pass; no unresolved critical/high exploitable security
  issue; no serious/critical automated a11y violations in tested core states; manual checks
  recorded; no exposed secrets; production-like build/start smoke evidence.
- **G6:** G5 accepted + owner approvals + staging smoke + backup/restore/rollback verified +
  explicit authorization.
