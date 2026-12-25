# Event Feedback Management System

A teaching-oriented full-stack web application for collecting attendee feedback for events and
reviewing submitted feedback. Built with Vite + vanilla TypeScript (web), Express + TypeScript
(API), shared Zod contracts, and (from Level 3) SQLite persistence.

> **Status: Level 1 frontend pages implemented (2026-12-25), pending G1 gate review.** The
> repository builds on the accepted G0 scaffold with Home, Events, and Feedback pages using
> synthetic sample data and browser-only validation. **Levels 2–5 are not implemented yet**:
> nothing is sent to the API or saved to a database, and there is no review page yet. See
> `docs/ROADMAP.md`, `docs/evidence/g1-acceptance.md`, and `docs/SCAFFOLD_VALIDATION.md`.

## Requirements

- Node.js `22.23.2` (pinned in `.node-version`; Node 22 LTS)
- npm `11.6.2` (bundled with Node)
- Git
- Playwright Chromium browser for browser/accessibility checks: `npx playwright install chromium`

## Quick start

```bash
npm ci                    # reproducible install from package-lock.json
cp .env.example .env      # optional: defaults work without a .env file
npm run dev               # API on http://127.0.0.1:3001, web on http://localhost:5173
```

Open `http://localhost:5173` once the API logs `api_started` (on a slow first start under
`concurrently` the API can take 10–20 seconds; a Vite 502 on `/api/*` before then is expected).
The Vite dev server proxies `/api` to `http://127.0.0.1:3001` (configurable via
`API_PROXY_TARGET`). No wildcard CORS is used.

Level 1 pages (hash routes, no server rewrite needed):

- `http://localhost:5173/#/home` — Home with project title, purpose, and steps
- `http://localhost:5173/#/events` — fictional sample events with “Give feedback” links
- `http://localhost:5173/#/feedback` — accessible feedback form (browser-only validation and an
  honest non-persistent preview; nothing is sent or saved yet)

Production-like local run (single service, same origin):

```bash
npm run build
npm start                 # http://127.0.0.1:3001  (serves API + built web from apps/web/dist)
```

## Commands

| Command | What it does |
|---|---|
| `npm ci` | Clean reproducible install from the committed lockfile |
| `npm run dev` | Build contracts, then run API (watch) and Vite dev server concurrently |
| `npm run build` | Build contracts → API (`tsc`) → web (`vite build`) |
| `npm start` | Run the built API which also serves built web assets |
| `npm run format:check` / `npm run format` | Check / apply Prettier formatting |
| `npm run lint` | ESLint over the repository |
| `npm run typecheck` | Strict TypeScript in all workspaces |
| `npm run test:unit` | Vitest unit tests (`tests/unit`) |
| `npm run test:integration` | Vitest + Supertest API tests (`tests/integration`) |
| `npm run test:e2e` | Playwright browser smoke tests (`tests/e2e`) |
| `npm run test:a11y` | Playwright + axe-core accessibility smoke (`tests/accessibility`) |
| `npm run security:audit` | `npm audit --audit-level=high` |
| `npm run security:secrets` | Baseline heuristic secret scan over Git-visible files |
| `npm run validate:scaffold` | Validate required paths, manifests, script links, docs, Git hygiene |
| `npm run validate:release` | Fail-closed release evidence check (expected to fail until G5/G6) |

`npm run db:migrate` and `npm run db:seed` are **pending Level 3** and intentionally do not exist
yet. Existing commands and gate expectations are registered in `Test.lint`.

## Environment variables

Copy `.env.example` to `.env` if you want to override defaults. `.env` is ignored by Git and is
loaded by the API without overriding variables already set in the environment.

| Variable | Default | Used by |
|---|---|---|
| `NODE_ENV` | `development` | API (`development`/`test`/`production`) |
| `API_HOST` | `127.0.0.1` | API bind host |
| `API_PORT` | `3001` | API port (web dev proxy targets this via `API_PROXY_TARGET`) |
| `API_PROXY_TARGET` | `http://127.0.0.1:3001` | Vite dev-server proxy target |

No real credentials belong in this repository.

## What exists now (Level 1)

- **Design — editorial paper form:** warm paper background, ink text, serif display headings, one
  vermilion accent, hairline rules and no cards/pills/shadows or external fonts. Masthead with
  wordmark (EF) and inline nav; Home uses a two-column typographic hero with a three-column ruled
  "How it works" section; Events is a full-width ruled list of rows (date · title/description ·
  action); Feedback is a two-column layout with a paper-sheet form, numbered fields (01–03) and a
  five-box rating scale. Fully responsive at 320px/tablet/desktop with visible focus and
  reduced-motion support.
- **Pages (hash-routed SPA in `apps/web`):**
  - Home (`#/home`): title, purpose, “How it works” steps, API status panel, active navigation.
  - Events (`#/events`): four fictional sample events (`evt-seed-001` … `evt-seed-004`) shown as
    ruled rows with dates, descriptions, a “Sample event” label and per-event “Give feedback” links;
    empty state branch covered by unit tests.
  - Feedback (`#/feedback`, optional `?event=evt-seed-002` preselects the event): accessible form
    with event select, 1–5 rating radios, trimmed comment (1–1,000 characters, live counter),
    focus-managed error summary, inline field errors, and a clearly labelled
    **“Preview only — your feedback was not sent or saved”** state. No network request is made on
    submit; saving and server validation arrive at Levels 2–4.
  - Page-not-found view for unknown hash routes; accessible navigation with `aria-current`,
    route-change focus/announcement, skip link, and responsive layout at 320px/tablet/desktop.
- **Frontend-only validation:** `apps/web/src/features/feedback/validation.ts` (interim; shared
  server-authoritative Zod contracts are added at Level 2).
- **Sample data:** `apps/web/src/data/sample-events.ts` (synthetic, deterministic, not stored).
- **Existing G0 backend skeleton (unchanged at Level 1):**
  - `GET /api` — welcome JSON payload validated against the shared contract.
  - `GET /api/health` — `{ "status": "ok" }` readiness for the skeleton process.
  - JSON 404 envelope for unknown `/api` routes, `INVALID_JSON` (400) and `PAYLOAD_TOO_LARGE` (413)
    handling for a 16kb JSON body limit, `X-Request-Id` response header, no `X-Powered-By`.

**Not present yet:** product API routes and server validation (L2), SQLite database, migrations,
seeds, `db:migrate` / `db:seed` (L3), real form submission and feedback review page/section (L2–L4),
final styling/security/accessibility review (L5), deployment (G6). `npm run validate:release`
fails closed until G5/G6 evidence exists.

Frontend and backend stay separate: Level 1 changes live under `apps/web`, tests, and docs; the
Express API and contracts are untouched except for the existing welcome/health endpoints.

## Data and migrations

No database exists at G0. At Level 3, versioned SQL migrations and deterministic seeds will live
under `database/migrations` and `database/seeds`; the planned schema is in `docs/DATA_MODEL.md`.
Never commit database files or real feedback. Development/test data must be synthetic.

## Project documentation

- [docs/PRD.md](docs/PRD.md) — full Master PRD (authoritative scope and gates)
- [AGENTS.md](AGENTS.md) — engineering rules and definition of done
- [memory.md](memory.md) — durable project memory and current phase
- [decision.md](decision.md) — architecture decision register (ADRs, pending owner decisions)
- [workflows.md](workflows.md) — bootstrap, dev, testing, debugging, and release workflows
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — components, request flow, boundaries
- [docs/API.md](docs/API.md) — implemented and planned endpoint contracts
- [docs/DATA_MODEL.md](docs/DATA_MODEL.md) — planned schema, constraints, migrations, seeds
- [docs/ROADMAP.md](docs/ROADMAP.md) — phased plan, owners, estimates, status, evidence
- [docs/TEST_PLAN.md](docs/TEST_PLAN.md) — test cases mapped to FR-01–FR-11
- [docs/THREAT_MODEL.md](docs/THREAT_MODEL.md) — assets, threats, mitigations
- [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) — proposed deployment, rollback, recovery
- [docs/SCAFFOLD_VALIDATION.md](docs/SCAFFOLD_VALIDATION.md) — actual G0 validation evidence
- [docs/evidence/g1-acceptance.md](docs/evidence/g1-acceptance.md) — actual G1 checks and criteria
  evidence (frontend pages)
- [references/](references/README.md) — official source register and verification log
- `Ponytail.rtk`, `standards.config`, `Test.lint` — project-defined JSON policy manifests

## License / use

Private teaching project (`UNLICENSED` in `package.json`). Do not deploy or expose publicly until
the release gates and owner decisions in `decision.md` (ADR-005, ADR-007) are complete.
