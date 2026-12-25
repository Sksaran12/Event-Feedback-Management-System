# Event Feedback Management System

A teaching-oriented full-stack web application for collecting attendee feedback for events and
reviewing submitted feedback. Built with Vite + vanilla TypeScript (web), Express + TypeScript
(API), shared Zod contracts, and (from Level 3) SQLite persistence.

> **Status: G0 scaffold only (2026-12-25).** The repository contains governance, tooling, a
> minimal runnable web/API smoke skeleton, and baseline tests. Product features (Levels 1–5) are
> **not implemented yet** and await owner authorization. See `docs/ROADMAP.md` and
> `docs/SCAFFOLD_VALIDATION.md`.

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

## What exists at G0

- `GET /api` — welcome JSON payload validated against the shared contract.
- `GET /api/health` — `{ "status": "ok" }` readiness for the skeleton process.
- JSON 404 envelope for unknown `/api` routes, `INVALID_JSON` (400) and `PAYLOAD_TOO_LARGE` (413)
  handling for a 16kb JSON body limit, `X-Request-Id` response header, no `X-Powered-By`.
- Minimal accessible shell page that displays live API connection/health status.
- Baseline unit, integration, browser, and axe-core smoke checks.

**Not present yet:** product pages/navigation (L1), events and feedback API routes (L2), database,
migrations, seeds (L3), real form integration (L4), final styling/security/accessibility review
(L5), deployment (G6).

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
- [references/](references/README.md) — official source register and verification log
- `Ponytail.rtk`, `standards.config`, `Test.lint` — project-defined JSON policy manifests

## License / use

Private teaching project (`UNLICENSED` in `package.json`). Do not deploy or expose publicly until
the release gates and owner decisions in `decision.md` (ADR-005, ADR-007) are complete.
