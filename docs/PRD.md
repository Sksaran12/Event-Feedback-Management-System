# Full-Stack Event Feedback Management System
## Master PRD, Engineering Governance & Repository Bootstrap Prompt

**Version:** 1.0  
**Date:** 25 December 2026  
**Status:** Ready for repository bootstrap; implementation and release remain subject to gates  
**Repository slug:** `event-feedback-management-system`  
**Source of product scope:** Supplied project overview, “PRD file of that project.docx”  
**Intended operator:** An AI coding assistant or engineering team working in an authorized project workspace

---

## 0. Operator instructions — execute, do not simply describe

Act as the responsible technical lead for this project. Treat this document as a single executable master specification. Your immediate objective is to inspect the available workspace, establish a clean, maintainable project repository, create the governance and technical documentation listed below, configure working developer tooling, and validate the bootstrap.

**Default execution mode: SCAFFOLD ONLY.** Prepare the repository for actual implementation, run the scaffold checks, and present evidence. Do not silently implement all five feature levels, publish a repository, or deploy a live application. Begin feature development only when the owner authorizes it. If the owner explicitly requests full implementation, execute Levels 1–5 in order and stop at any failed quality gate.

### Operating protocol

1. Read the complete PRD, inspect the workspace and existing instructions, detect the Git repository, runtime versions, lockfiles, available tools, skills, and MCP servers.
2. Identify conflicts, missing requirements, existing work, and irreversible actions. Preserve existing files and conventions unless a change is approved. Do not overwrite or delete unrelated files.
3. If there is no existing project repository, create an appropriately named project folder within the authorized workspace. If there is an existing project repository, work within it instead of nesting a second repository.
4. Record proposed defaults and decisions before implementing. Only ask questions when answers materially affect scope, data privacy, architecture compatibility, costs, credentials, or deployment.
5. Create the repository scaffold, governance files, developer tooling, tests and technical reference index described in this document.
6. Run the actual validation commands, record their exit codes and evidence, resolve failures, and report blocked checks honestly. A file's existence does not establish that a feature works.
7. Provide the final repository tree, change summary, gate status, remaining risks, exact startup commands, and the next approved work item. Never claim testing, access, deployment, skills, or agent availability that has not been verified.

**Authority:** Follow system, organizational and repository permission rules. Within the authorized project, the owner-approved PRD and `AGENTS.md` govern execution. Use `decision.md` for accepted architectural decisions; use the more specific approved technical specification for implementation. Report conflicts, rather than inventing a resolution that changes product scope.

---

## 1. Product requirements document

### 1.1 Problem and objective

Event organizers need a simple way to collect attendee feedback and retrieve submitted feedback for review. Build a small full-stack web application that teaches and demonstrates the complete flow from accessible frontend form to backend API, persistent database, and feedback display.

The original project overview defines five learning levels: frontend pages, backend setup, database basics, frontend/backend integration, and final testing/review. Preserve these levels and their learning outcomes.

### 1.2 Users and jobs to be done

| User | Need |
|---|---|
| Event attendee | Find an event, submit meaningful feedback, receive clear confirmation or a useful error. |
| Event organizer/reviewer | View persisted feedback associated with an event and verify submissions are accurately recorded. |
| Developer/maintainer | Run, test, debug, extend, and deploy the system using documented procedures. |

### 1.3 Scope

**MVP in scope**

- Home page with the project title, purpose, and primary navigation.
- Events page with a small set of seeded sample events.
- Feedback page with a feedback submission form and an entry point to submit for a selected event.
- Backend welcome and health endpoints; event and feedback API routes.
- Persistent database storage and retrieval of submitted feedback.
- A feedback review page or section displaying records, event context, and submission time.
- Required-field validation in both the browser and the server, accessible success and error states, and consistent navigation.
- Responsive styling, meaningful empty/loading/error states, working integration, and end-to-end verification.

**Out of scope unless separately approved:** user registration, public social profiles, payment, analytics dashboards, event creation/editing, notification services, uploads, feedback edit/delete UI, multi-tenant organizations, mobile apps, cloud accounts, and external integrations. A deployment access-control decision is mandatory before public release; do not quietly expand the MVP into a custom identity system.

### 1.4 Requirement and acceptance matrix

| ID | Requirement | Acceptance criterion |
|---|---|---|
| FR-01 | Home and navigation | Home, Events, and Feedback links work; feedback review is discoverable; the active page is indicated accessibly. |
| FR-02 | Events | Seeded events display consistently, each with a recognizable title and a feedback action; empty/error states are handled. |
| FR-03 | Feedback form | Attendee can choose a valid event, rating, and comment; fields have visible labels, constraints, and accessible errors. |
| FR-04 | Backend | Welcome and readiness endpoints respond as documented; routes and HTTP status codes are predictable. |
| FR-05 | Submission | Valid data creates exactly one record for that request; invalid or unknown-event inputs are rejected without a database write. |
| FR-06 | Persistence | Saved data remains available after application restart when the same persistent SQLite volume is used. |
| FR-07 | Review | Feedback list is retrieved from the backend, shows event/rating/comment/date, and does not expose secrets or unintended personal data. |
| FR-08 | Integration | Frontend sends actual API requests; a successful submission is shown only after a successful server response. |
| FR-09 | Failure handling | Network/server failure retains form contents, communicates the problem, and allows intentional retry; no fake success. |
| FR-10 | UI & accessibility | Core pages work at 320px, tablet and desktop widths; keyboard navigation, focus, form errors and visible contrast are checked. |
| FR-11 | Release safety | No public exposure until review access, privacy, storage, security and deployment controls are decided and tested. |

### 1.5 Proposed product defaults (owner-reviewable)

The source overview does not define a feedback schema, exact fields, API contract, access policy, stack, or hosting provider. Use these sensible defaults unless existing approved project constraints require otherwise:

- Feedback fields: event selection, integer rating from 1 to 5, and required trimmed comment of 1–1,000 characters. Do not collect names, emails, phone numbers or other unnecessary identifying details.
- Seed three or more fictional sample events with deterministic IDs. Clearly identify seed data; do not fabricate real event records.
- Review defaults to a local development/demo experience only. A production review route must either be protected by an approved reviewer access-control mechanism or explicitly approved as public feedback publication with privacy/moderation controls.
- Do not expose the local demo mode to the public internet. In production mode, fail closed on review access if the access-control decision or configuration is missing. Public submission, if enabled, requires anti-abuse controls.
- MVP feedback is read/create only; edit/delete and retention automation are separate scope decisions. The owner must determine retention and deletion obligations before real-user collection.

### 1.6 Non-functional requirements

| Area | Required baseline |
|---|---|
| Reliability | Deterministic builds, repeatable migrations, isolated tests, explicit health/readiness checks, predictable error responses. |
| Performance | Paginated review response (default 20, maximum 100); indexes for event/order queries; no unbounded list retrieval. Record local benchmark conditions if performance is measured. |
| Security | Server-side input validation, prepared SQL statements, restricted access, safe output rendering, rate and body size limits, secret hygiene, dependency scanning. |
| Privacy | Minimal data, synthetic development/test data, no comments or sensitive payloads in ordinary logs, documented access and retention policy. |
| Accessibility | Target WCAG 2.2 Level AA for applicable core-page criteria; automated checks plus manual review, not an unsupported compliance claim. |
| Maintainability | Strict typing, modular responsibilities, documented API contracts, reproducible scripts, versioned decisions, tests and evidence. |
| Operations | Environment validation, persistent storage and backups, structured logs, graceful shutdown, deployment verification, rollback and recovery instructions. |

**Success is evaluated by accepted requirements and evidence, not by a cosmetic demo or a high test count.**

---

## 2. Architecture and tool policy

### 2.1 Recommended default stack

Choose the smallest stack that fulfills the teaching-oriented full-stack scope. This is a proposal, not a stack mandated by the original overview.

| Layer | Default |
|---|---|
| Runtime | A supported Node.js LTS release; confirm compatibility before pinning the actual version. |
| Frontend | Vite, vanilla TypeScript, semantic HTML and CSS. Use a framework only if an existing project or an accepted decision requires it. |
| Backend | Express with TypeScript; REST JSON; centralized error handling. |
| Database | SQLite through a maintained, compatible driver, versioned SQL migrations and deterministic seeds. |
| Validation | Shared TypeScript contract/schema package; one explicit runtime validation strategy using a suitable maintained library or small tested validators. |
| Tooling | npm workspaces and one committed lockfile, ESLint, formatting check, TypeScript strict mode, Vitest for unit/integration tests, Playwright for browser tests, axe-core accessibility checks. |
| Version control | Git, small reviewable changes, protected main branch where repository hosting supports it. |
| CI/CD | Provider-neutral commands; GitHub Actions only when GitHub is the selected host. Do not provision external services without authorization. |
| Deployment | One deployable web service with built frontend served at the same origin as the API; persistent SQLite disk, HTTPS and restricted reviewer access. Use another database/hosting design only by documented decision if multi-instance or ephemeral storage is needed. |

At bootstrap, verify the installed runtime, dependency compatibility, license and maintenance status; record the chosen versions in the lockfile, runtime-version file, and decision log. Use local project-pinned tools, not uncontrolled global installations or unreviewed remote shell scripts. If network/package access is blocked, still create the documented source/config scaffold and mark dependency installation and dependent checks BLOCKED.

### 2.2 Logical architecture

```text
Attendee / Reviewer
        |
  Accessible web pages (apps/web)
        |
  typed HTTP client -> /api/*
        |
Express routes -> request validation -> feedback service
        |
Repository / parameterized SQL -> SQLite persistent database
        |
Versioned migrations + seed data

Shared API request/response schemas (packages/contracts)
Tests + CI -> lint, type, unit, integration, browser, security, release gates
```

During development, configure the frontend development server to proxy `/api` to the local backend. In production, use same-origin API requests where practical. Do not introduce permissive wildcard CORS merely to fix a development configuration problem.

### 2.3 Initial data model

| Table | Fields and constraints |
|---|---|
| `events` | `id` primary key; `title` required; optional description and event date if displayed. |
| `feedback` | `id` primary key; `event_id` required foreign key to events; `rating` integer with CHECK 1–5; `comment` required nonblank, bounded length; `created_at` server-generated UTC timestamp. |

Use migrations, enable and test SQLite foreign-key enforcement on applicable connections, add an index suitable for event filtering and newest-first retrieval, and make seed operations idempotent. Never place real feedback, database files, credentials, or local test artifacts in Git. Use a separate temporary database per isolated integration run.

### 2.4 Proposed API contract

| Method and path | Contract |
|---|---|
| GET `/api` | 200: backend welcome/readiness-neutral message and API identifier. |
| GET `/api/health` | 200 when ready; 503 if a required dependency is unavailable; no credential, database path, or stack disclosure. |
| GET `/api/events` | 200: list of seeded or stored event summaries. |
| POST `/api/feedback` | Body: `{eventId, rating, comment}`. 201 after a successful insert, including the saved ID and timestamp; 400 invalid input; 404 unknown event; 413 oversized body; 429 throttled when applicable. |
| GET `/api/feedback?eventId=&limit=&offset=` | 200: authorized, paginated records and pagination metadata; 400 invalid parameters; 401/403 access denied where authentication/authorization applies. |

Expose consistent JSON errors, for example `{error:{code,message,fieldErrors?}}`. Specify ordering with a stable tiebreaker, maximum field lengths, pagination behavior, and public vs reviewer-only fields in `docs/API.md`. Use a request identifier for troubleshooting without logging raw feedback. Sanitize errors and do not reflect executable HTML. For uncertain network retries, do not promise exactly-once processing across distinct requests unless an idempotency mechanism is deliberately implemented and tested.

---

## 3. Repository scaffold and naming rules

Generate the following tree. It is the default **minimum intended structure**, not permission to overwrite an existing repo. Create meaningful baseline configuration, executable scripts, documentation, and a minimal runnable web/API smoke skeleton. Track reserved empty folders with `.gitkeep` where needed. Do not add fake implementations just to populate directories.

```text
event-feedback-management-system/
├── AGENTS.md
├── memory.md
├── decision.md
├── workflows.md
├── Ponytail.rtk
├── standards.config
├── Test.lint
├── README.md
├── .gitignore
├── .editorconfig
├── .env.example
├── .node-version
├── package.json
├── package-lock.json
├── tsconfig.base.json
├── eslint.config.js
├── prettier.config.js
├── apps/
│   ├── web/
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   ├── vite.config.ts
│   │   ├── index.html
│   │   └── src/
│   │       ├── main.ts
│   │       ├── pages/
│   │       ├── components/
│   │       ├── services/
│   │       └── styles/
│   └── api/
│       ├── package.json
│       ├── tsconfig.json
│       └── src/
│           ├── app.ts
│           ├── server.ts
│           ├── config/
│           ├── routes/
│           ├── middleware/
│           ├── services/
│           ├── repositories/
│           └── db/
├── packages/
│   └── contracts/
│       ├── package.json
│       ├── tsconfig.json
│       └── src/
├── database/
│   ├── migrations/
│   └── seeds/
├── tests/
│   ├── unit/
│   ├── integration/
│   ├── e2e/
│   ├── fixtures/
│   └── accessibility/
├── scripts/
│   ├── validate-scaffold.mjs
│   └── release-check.mjs
├── docs/
│   ├── PRD.md
│   ├── ARCHITECTURE.md
│   ├── API.md
│   ├── DATA_MODEL.md
│   ├── ROADMAP.md
│   ├── TEST_PLAN.md
│   ├── THREAT_MODEL.md
│   ├── DEPLOYMENT.md
│   └── SCAFFOLD_VALIDATION.md
├── references/
│   ├── README.md
│   ├── source-register.md
│   ├── framework-notes.md
│   ├── security-accessibility.md
│   └── verification-log.md
└── .github/
    └── workflows/
        └── ci.yml                 # only if GitHub is selected
```

Add further tool-native files only when required, such as Vitest/Playwright configuration or a deployment manifest for an approved provider. Ensure module configuration, build output paths, workspace dependencies, and scripts agree. Prefer lowercase directory names and consistent TS naming; the three explicitly requested unconventional file names are preserved.

**Naming correction:** The standard agent-instruction filename is `AGENTS.md`, not `Agent.md`. Use `memory.md` rather than `momory.md`, and `references/` rather than `refenrecs/`. Treat `Ponytail.rtk`, `standards.config`, and `Test.lint` as project-defined policy manifests unless an actual installed tool documents those filenames/formats. They do not magically configure tools. Never invent a Ponytail or RTK CLI, plugin, syntax, or installation.

---

## 4. Mandatory governance files and content

Create these files with project-specific content. Do not merely copy generic boilerplate. Any policy stated in a manifest must be mapped to a real check, documented manual procedure, or explicitly pending capability.

### 4.1 `AGENTS.md` — engineering rules

Include project purpose and boundaries; repository layout; stack and approved commands; coding standards; security, privacy and accessibility constraints; test expectations; change ownership; instructions for reading/updating memory and decisions; and the definition of done.

Mandatory rules:

- Read applicable repository instructions before modifications. Respect narrower instructions in subdirectories where present and approved.
- Use strict TypeScript, meaningful names, small cohesive functions, typed boundaries, dependency inversion where useful, KISS, YAGNI and DRY; apply SOLID proportionately rather than introducing needless abstraction layers.
- Keep HTTP transport, business rules and persistence separate. Do not couple browser UI to database internals.
- Validate at trust boundaries; never trust client validation. Parameterize SQL; use safe DOM rendering; never expose secrets through client bundles or logs.
- No unexplained `any`, disabled lints, suppressed errors, placeholder credentials, silent exception swallowing, skipped test suites, unsafe generated SQL, or unrelated refactors.
- For code changes: update impacted contracts/tests/docs, run relevant checks, review diff, and communicate residual risks.
- Never alter Git history, push, publish, rotate secrets, migrate a real database, or deploy without authority.
- Always distinguish scaffold smoke checks from completed product acceptance. No invented PASS results.

### 4.2 `memory.md` — durable project memory

Use this as accurate project knowledge, not a raw conversation history. Sections: project snapshot; approved scope and stack; current phase; completed work with evidence; known conventions and constraints; outstanding blockers; next prioritized task; last update date.

Update after each accepted milestone or meaningful discovery. Mark facts vs assumptions. Reference ADR IDs and requirement IDs rather than duplicating decisions. Do not store secrets, private payloads, sensitive logs, or generated credentials. Remove stale assumptions when resolved.

### 4.3 `decision.md` — architecture decision register and integration cycle

Use numbered ADR-style entries: ID, date, status (Proposed/Accepted/Superseded), context, options, chosen approach, rationale/trade-offs, impact, owner, evidence, follow-up.

Create initial proposed records for stack, SQLite persistence/migrations, API contract, validation, review access/privacy, dependency tooling, and deployment model. Do not mark owner-dependent decisions accepted without approval.

For each feature integration cycle: define requirement and contract → agree interfaces → implement unit-tested pieces → integrate frontend/API/database → run contract/integration/browser checks → review security and accessibility → record decision changes and evidence → update memory and docs. Supersede decisions transparently.

### 4.4 `workflows.md` — development, testing, debugging and delivery

Document exact commands from actual scripts for clean bootstrap, local development, environment setup, migrations and seed, test database reset (local/test only, explicit guard), test layers, lint and format, build and production-like start.

Include a debugging workflow: reproduce with synthetic data; record expected/actual; inspect browser network and safe backend logs; check validation and database migration/constraints; isolate smallest failing component; add regression test; fix root cause; rerun relevant checks; document outcome.

Include release workflow: freeze candidate; run gates; review configuration/secrets/access policy; backup DB where applicable; migrate safely; deploy to approved staging; smoke test; obtain authorization; deploy to approved production; verify health and core path; monitor; rollback/recover if necessary. No fake environment, live migration, or destructive reset.

### 4.5 `Ponytail.rtk` — skill and MCP audit manifest

Use a clearly declared, machine-readable JSON format if no tool-native format is discovered. Required fields: schemaVersion, lastAuditedAt, environment, skills, mcpServers, localTools, approvedCapabilities, permissionBoundaries, findings, blockers, and nextAudit.

- Inventory only actual available skills/MCP servers, with real names, version if observable, source, purpose, required permissions, status (available/not available/not verified), and approved usage.
- Audit each capability for least privilege, data handling, external write actions, secrets, side effects, trustworthiness, and scope compatibility.
- Desired skills/capabilities: repository inspection, architecture, frontend design/A11Y, API/SQL development, testing, security review, documentation, CI/CD and debugging. These are capability requirements, not claims that specific plugins are installed.
- Discover relevant built-in tooling before suggesting additional dependencies or connectors. Do not install skill packages or MCP servers without authorization. Do not copy secret configuration values into this file.
- If Ponytail or RTK is an actual tool in this workspace, inspect its official documentation, validate its correct native configuration separately and record the relation to this manifest. If not found, mark it NOT AVAILABLE and use the manifest plus ordinary tools.
- Audit on bootstrap, relevant environment/tool/config changes, and before release. Do not run an invented `--audit` command.

### 4.6 `standards.config` — enforceable project standard profile

If no native schema exists, create a parseable JSON policy manifest, with a declared version and explicit mappings from each policy to CI scripts or manual checks. Required categories:

- Design principles: proportionate SOLID, KISS, YAGNI, DRY, separation of concerns.
- Code: strict typing, lint zero errors (and no new unresolved warnings), consistent formatting, deterministic lockfile, meaningful error handling.
- Security: applicable OWASP ASVS controls, input validation, parameterized queries, safe browser rendering, headers, TLS at deployment, access control, throttling, request limits, log redaction, dependency and secret scanning.
- Accessibility: WCAG 2.2 AA target and applicable automated/manual criteria.
- Operations: environment schema, readiness, persistent storage, migration/backup/restore, graceful shutdown, rollback, observability and no sensitive logs.
- Release: mandatory pass/block semantics, evidence paths and owner-approved exceptions with expiry and remediation; no exception for known exploitable critical vulnerabilities, exposed secrets, failed core workflow, or unresolved reviewer access.

Use real `tsconfig`, ESLint, formatter, dependency scanner, test runner and CI config files to enforce applicable checks; this manifest is not a substitute.

### 4.7 `Test.lint` — test, lint, type and security gate contract

Use parseable JSON if there is no real native format. Declare each check's ID, category, command, phase, required/optional status, expected outcome, and evidence location. Include scaffold validation, formatting, lint, typecheck, unit, integration, build, browser, accessibility, dependency audit, secret scan, and manual security/release reviews.

Ensure every executable command in this manifest exists and actually runs the intended check. Define PASS (executed and succeeded), FAIL (executed and failed), BLOCKED (cannot run), and NOT_APPLICABLE (justification required). Unexecuted checks are never PASS. A script that merely prints “success” is not validation.

### 4.8 `README.md` and `docs/`

README must contain purpose, quick start, requirements, actual commands, local URLs, environment variables, data/migration instructions, project status, and links to the relevant docs. Make a fresh clone usable without undocumented setup.

Document the PRD, architecture/components and request flow, endpoint contracts and examples, schema/migrations, phased roadmap, test cases mapped to FR IDs, threat model, deployment and rollback, and validation evidence in their dedicated files. Keep docs synchronized with accepted changes. Clearly mark proposed/unimplemented product portions.

---

## 5. Five specialized pipeline roles — design to deploy

These are **five distinct responsibilities**, not automatic permission to create five concurrent subagents. Use actual agents only if supported and authorized; otherwise perform the roles sequentially as explicit review passes. One coordinating lead owns the integrated result.

| Role | Responsibilities | Inputs and outputs | Gate authority |
|---|---|---|---|
| 1. Product & Architecture Lead | Requirements, constraints, risk, task breakdown, interfaces and integration planning. | PRD → requirement matrix, roadmap, ADRs, contracts, task ownership. | Accepts design readiness; escalates owner decisions. |
| 2. UI/UX & Accessibility Engineer | User flow, page structure, responsive design, semantic UI, form states, keyboard and screen-reader considerations. | Requirements and contract → UI design and frontend visual/accessibility acceptance notes. | Reviews design and accessibility readiness. |
| 3. Backend & Data Engineer | API, validation, service logic, persistence, migrations, tests, security controls. | Accepted contracts → API/data implementation, migration/test evidence. | Reviews API, data and persistence integrity. |
| 4. Frontend & Integration Engineer | Accessible frontend implementation, API client, navigation, submission/review integration, error handling and build. | UI spec and API contract → integrated user flow and browser evidence. | Reviews end-to-end integration readiness. |
| 5. QA, Security & Release Engineer | Independent review, regression, lint/type/build, accessibility/security checks, deployment and rollback readiness. | Integrated candidate → verification report, defects, release checklist, go/no-go recommendation. | Can block release; cannot authorize production deployment on owner's behalf. |

### Collaboration protocol

- Lead assigns one owner per work item and declares file ownership, interfaces, dependencies, and acceptance criteria. No simultaneous edits of shared files unless explicitly coordinated.
- Parallel work is permitted only after contracts are agreed; e.g., UI and backend can advance separately with a mock contract during development, but mocks must not replace real integration acceptance.
- Use short handoffs: task ID, changed paths, implementation summary, contract changes, checks actually run/results, unresolved risks, and next owner.
- Review changes independently where possible. If only one agent exists, perform a separate self-review and disclose that it was not independent.
- Resolve disagreements against PRD, accepted ADRs, evidence and owner constraints. Escalate scope, cost, privacy and security trade-offs instead of guessing.
- Maintain a single integration branch/working tree strategy; resolve conflicts deliberately, run checks after merge, and update memory/decisions. No hidden deployments or uncontrolled agent permissions.

---

## 6. Project schedule — sequential levels and quality gates

Use estimated **focused work sessions** as planning units, not guaranteed durations or invented calendar deadlines. Update estimates after repository inspection. Each level depends on prior gate acceptance; work may be split into small tasks with explicit owners.

| Order | Milestone / estimate | Deliverables and required evidence |
|---|---|---|
| G0 | Bootstrap (1–2 sessions) | Governance files, actual tool inventory, runnable skeleton, source index, dependency lock, docs, scaffold checks and a validation report. |
| L1 / G1 | Frontend pages (1–2) | Home/title/description, Home–Events–Feedback navigation, sample events view, basic accessible feedback form. Verify responsive layout, links, labels and initial states. |
| L2 / G2 | Backend setup (1–2) | Server start, welcome and health route, feedback receipt endpoint, review display route/page skeleton, contract/validation tests. Any interim in-memory or fixture data explicitly marked nonpersistent. |
| L3 / G3 | Database basics (1–2) | Database/migrations/seeds, feedback table, insert and retrieve list, constraints and restart persistence test. Remove interim persistence. |
| L4 / G4 | Frontend/backend integration (1–2) | Real form POST, successful response confirmation, actual GET review, required-field validation, failure/retry and real end-to-end flow tests. |
| L5 / G5 | Final touch and review (1–2) | Improve styling, confirm navigation and data accuracy, run complete acceptance, manual accessibility and security review, production-like smoke test and release documentation. |
| G6 | Authorized release (separate decision) | Approved hosting and review policy, staging evidence, backups/recovery, secure configuration, release owner authorization and verified deployment. |

Within every phase: plan → design/contract → build → test → review → document → sign off. Keep `docs/ROADMAP.md` updated with task IDs, dependencies, role, estimated effort, status, evidence and blockers. Do not set calendar dates without an agreed start date and capacity.

---

## 7. Developer tooling and executable quality gates

Create and verify at least these root scripts (adapt internals to the actual selected stack and make README, manifests, CI and commands consistent).

| Command | Purpose |
|---|---|
| `npm ci` | Clean reproducible install after an actual lockfile exists. |
| `npm run dev` | Start frontend and backend with documented local URLs and API proxy. |
| `npm run db:migrate`, `npm run db:seed` | Apply versioned migrations and deterministic local seed when database level is enabled. |
| `npm run format:check`, `npm run lint`, `npm run typecheck` | Check formatter, lint and strict types. |
| `npm run test:unit`, `npm run test:integration` | Run meaningful automated tests, isolated from real data. |
| `npm run test:e2e`, `npm run test:a11y` | Run configured browser and accessibility checks after required browser dependencies are installed. |
| `npm run build`, `npm start` | Build production assets and run production-like application. |
| `npm run security:audit` | Run actual dependency audit at agreed severity; document network/tool constraints. |
| `npm run security:secrets` | Run an available, approved secret scan; block or explicitly report unavailable capability. |
| `npm run validate:scaffold` | Programmatically validate required paths, manifest schemas, script linkage, documentation and basic project structure. |
| `npm run validate:release` | Aggregate applicable mandatory release checks; fail on missing evidence or unauthorized release prerequisites. |

At G0, provide implemented, working commands for the scaffold. For later-phase commands not yet implementable, document them as pending in `Test.lint` and roadmap rather than creating no-op success scripts. A later-phase command becomes required at its designated gate. Do not include a fake lockfile; generate it using the real package manager. If installation is unavailable, mark G0 BLOCKED or partial and explain how to resume.

### Testing and gate requirements

- Unit tests: validators (blank/whitespace, unknown types, rating boundaries, length limits), business rules and error mapping.
- Integration tests: welcome/readiness, events, POST success/invalid/unknown event, GET pagination/filtering/access control, persistent insert/retrieval and database constraints; use temporary databases and test migration/seed repeatability.
- Browser tests: navigation, selecting an event, invalid form, successful submission, persisted review, visible loading/error/empty states and network failures. Verify the real API-backed path and no duplicate submit while a request is pending.
- Accessibility: axe-core automated scans of applicable rendered pages and core states, plus manual keyboard/focus traversal, labels, error announcements, contrast and responsive reflow. Document what could not be evaluated.
- Security: test validation bypass, SQL injection prevention through parameterized access, safe output for hostile-looking comment text, reviewer access boundaries, request/rate limits, error redaction, dependency findings and leaked secrets.
- Coverage: propose at least 80% line coverage for core validators/services if achievable; document per-phase coverage and critical-path scenarios. Do not game coverage, add meaningless tests or treat percentage alone as acceptance.

**G0 (scaffold):** All required governance/docs paths and applicable manifests parse; root scripts correspond to actual tools; clean install/build/lint/typecheck and meaningful skeleton smoke tests pass if dependencies are available; pristine setup is reproducible; check Git ignore rules and review actual diff. A scaffold smoke test proves the skeleton only, not FR-01–11.

**G1–G4 (incremental):** Each milestone's functional criteria pass; associated tests pass; applicable lint/type/build/security checks pass; interfaces and docs updated. Stop or record a documented blocker before moving forward.

**G5 (release candidate):** All in-scope FR acceptance tests pass; no unresolved critical/high security issues without appropriate documented low-risk disposition (known exploitable critical issues always block); no serious/critical automated accessibility issues in tested core states; manual checks recorded; no exposed secrets; core persistence and browser flow pass; supported runtime/dependency evidence and production-like build/start recorded.

**G6 (release):** G5 accepted; owner approves access and retention, hosting, costs, migration, backup/restore and rollbacks; deployment configuration verified, staging smoke passed, and deployment explicitly authorized. No public deployment based solely on G0 or G5.

CI should perform a clean install and required checks for its phase on changes to the integration branch or pull request. Use real failure exit codes, no `continue-on-error` for mandatory gates, and least-privileged CI credentials. Do not print secrets in logs. A remote CI run is not PASS until evidence exists.

---

## 8. Verified technical references — `./references/`

Populate the reference directory **inside this project**, not a separate unrelated repository. The following official documentation pages were located during preparation of this prompt; verify availability, applicable version/section, and compatibility again during execution. Never claim that the entire standard or current project compliance has been verified merely because a URL exists.

| Reference | Authoritative starting URL | Use |
|---|---|---|
| Node.js release lifecycle | https://nodejs.org/en/about/previous-releases | Supported runtime selection. |
| TypeScript handbook | https://www.typescriptlang.org/docs/handbook/intro | Types and language conventions. |
| Vite guide | https://vite.dev/guide/ | Dev proxy, builds and frontend setup. |
| Express security guidance | https://expressjs.com/advanced/best-practice-security/ | Backend production/security baseline. |
| SQLite foreign keys | https://sqlite.org/foreignkeys.html | Data integrity and enforcement. |
| npm clean install | https://docs.npmjs.com/cli/commands/npm-ci/ | Lockfile-based repeatable installation. |
| ESLint | https://eslint.org/docs/latest/use/getting-started/ | Real lint configuration. |
| Vitest | https://vitest.dev/guide/ | Automated test runner setup. |
| Playwright | https://playwright.dev/docs/intro | Browser automation and E2E checks. |
| axe-core | https://github.com/dequelabs/axe-core | Automated accessibility checks. |
| Git reference | https://git-scm.com/docs | Version-control workflows. |
| OWASP ASVS | https://owasp.org/projects/asvs | Applicable security verification requirements. |
| W3C WCAG 2.2 | https://www.w3.org/TR/WCAG22/ | Accessibility criteria and target. |

Register source name, exact official URL, relevant version/section, accessed date, verification result, project use, related FR/ADR/check ID, and license or usage notes where relevant. In `verification-log.md`, record what was actually checked and what remains unverified/offline. Add official documentation for the actual selected SQLite driver, validation library, CI provider, security scanner and deployment platform once chosen. Prefer primary sources over copied tutorial snippets; do not vendor entire protected documentation or use stale snippets without checking compatibility.

---

## 9. Scaffold validation and required final handoff

After creating the scaffold, verify the actual filesystem tree, required governance content, manifest parseability, references, package workspace links, scripts, dependency/runtime compatibility, Git ignore behavior, and minimal runnable baseline. Inspect the repository status and diff. Run the checks in the active workspace and document evidence in `docs/SCAFFOLD_VALIDATION.md`.

### Validation report format

| Check ID | Phase | Command or manual method | Status | Exit code/evidence | Finding / corrective action |
|---|---|---|---|---|---|
| G0-01 | Scaffold | Required paths and policy schemas | Record actual status | Actual result | Findings |
| G0-02 | Scaffold | Tool/skill/MCP inventory and permissions | Record actual status | Actual result | Findings |
| G0-03 | Scaffold | Clean install, lockfile and compatibility | Record actual status | Actual result | Findings |
| G0-04 | Scaffold | Format, lint, types, build | Record each actual status | Actual result | Findings |
| G0-05 | Scaffold | Minimal frontend/backend smoke checks | Record actual status | Actual result | Findings |
| G0-06 | Scaffold | Docs, sources, Git hygiene, secret review | Record actual status | Actual result | Findings |

For failing cases, fix root causes and rerun. Never fabricate logs, output or tests. If blocked, state the exact missing runtime, dependency, permission, network access, owner decision, or tool, and the steps needed to resolve it.

### Deliver the operation handoff

1. **Project status:** READY FOR LEVEL 1 only if mandatory G0 checks passed; otherwise BLOCKED/PARTIAL with precise reasons and next actions.
2. **Repository:** verified root path, final tree, files added/modified, confirmed package versions and Git status.
3. **Governance:** all required files populated, source/decision log entries, actual skills/MCP inventory and unresolved decisions.
4. **Validation:** concise matrix of actual pass/fail/blocked checks with command results and evidence paths; identify what was not tested.
5. **Startup:** exact tested installation/dev instructions, local frontend/backend URLs, and environment example. Do not include real credentials.
6. **Roadmap:** next authorized phase, task owners, dependencies, estimated work sessions, and acceptance criteria.
7. **Release readiness:** explicitly distinguish scaffold readiness, MVP acceptance, and real production authorization. List security, privacy, hosting, or dependency blockers.

**Definition of scaffold done:** The repository can be understood, configured, reproduced, safely extended and checked by another developer; required G0 checks are demonstrably successful.  
**Definition of product done:** All included requirements FR-01–FR-11 meet their acceptance criteria, Levels 1–5 have evidence, and residual risks are disclosed.  
**Definition of production ready:** Product gates, access/privacy decisions, deployment and recovery gates have passed in the target environment, and the owner has authorized the release.

Execute Section 0 now in the authorized workspace. Stop after G0 handoff unless the owner explicitly authorizes the next implementation level.

---
*End of master prompt.*
