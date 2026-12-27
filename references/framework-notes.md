# Framework and Tooling Notes

All versions below were resolved locally by npm on 2026-12-25 and recorded in `package-lock.json`.
`package.json` carries caret ranges; the lockfile pins the exact versions actually installed.

## Runtime and package manager

| Tool | Version | Source / notes |
|---|---|---|
| Node.js | v22.23.2 | Installed locally; pinned in `.node-version` and `package.json#engines` (`>=22.23.2 <23`). Node 22 is an LTS line per the official release page listed in `source-register.md`. |
| npm | 11.6.2 | Bundled with Node; used for workspaces and lockfile (`packageManager` field). |
| Git | 2.55.0.windows.3 | Local repository initialized on branch `main`; no remote configured. |
| Python | 3.14.0 | Present on machine but **not required** by this project. |

## Project dependencies (actual resolved versions)

| Package | Version | Used by | Purpose |
|---|---|---|---|
| `typescript` | 6.0.3 | root, contracts, api, web (dev) | Strict type checking and builds |
| `vite` | 8.4.6 | web (dev) | Dev server with `/api` proxy; production build |
| `express` | 5.3.0 | api | HTTP server, routing, static serving |
| `@types/express` | 5.0.6 | api (dev) | Express 5 typings |
| `zod` | 4.6.7 | contracts, api | Shared schema validation and type inference |
| `tsx` | 4.23.16 | api (dev) | TypeScript execution/watch for API dev |
| `@types/node` | 26.6.12 | root, api (dev) | Node typings (running runtime is Node 22; APIs used are compatible) |
| `eslint` | 10.17.0 | root (dev) | Flat-config linting |
| `@eslint/js` | 10.0.1 | root (dev) | ESLint recommended base config |
| `typescript-eslint` | 8.77.0 | root (dev) | TypeScript ESLint configs/parser |
| `eslint-config-prettier` | 10.2.0 | root (dev) | Disables conflicting stylistic lint rules |
| `globals` | 17.15.1 | root (dev) | Browser/Node global definitions |
| `prettier` | 3.10.3 | root (dev) | Formatting and `format:check` |
| `vitest` | 5.1.2 | root (dev) | Unit and integration tests |
| `supertest` | 7.3.2 + `@types/supertest` 7.2.1 | root (dev) | In-process HTTP assertions for API tests |
| `@playwright/test` | 1.66.1 | root (dev) | Browser E2E tests and webServer harness |
| `@axe-core/playwright` | 4.14.1 | root (dev) | Automated accessibility scans |
| `concurrently` | 10.1.0 | root (dev) | Runs API and web dev servers together |
| `better-sqlite3` | 13.2.0 | api | Synchronous SQLite driver (L3 persistence, migrations, seeds) |
| `@types/better-sqlite3` | 9.6.0 | api (dev) | TypeScript typings for `better-sqlite3` |
| `@vitest/coverage-v8` | 5.1.2 | root (dev) | Vitest v8 line/statement/function coverage with ≥80% thresholds on core modules |
| `lucide` | 1.96.0 | web | Local Lucide SVG icons (tree-shaken `createElement` imports; bundled, no CDN) |
| `@fontsource-variable/inter` | 5.3.2 | web | Locally bundled Inter Variable webfont (`woff2` assets, no external font host) |

## Stack notes relevant to implementation

- **ESM everywhere:** all workspaces use `"type": "module"`. API and contracts compile with
  `module: NodeNext` / `moduleResolution: NodeNext`; relative imports in TypeScript source include
  `.js` extensions (e.g. `./routes/system.js`).
- **Shared contracts build order:** `@event-feedback/contracts` must be built before API/web
  typecheck, tests, or builds. Root scripts run `npm run build:contracts` first.
- **Vite dev proxy:** `frontend/vite.config.ts` reads repository-root `.env` via `loadEnv` and
  proxies `/api` to `API_PROXY_TARGET` (default `http://127.0.0.1:3001`). No CORS wildcard.
- **Production-like serving:** `backend/api/dist/server.js` serves `frontend/dist` statically when it
  exists, so the single deployable process serves both UI and API on the same origin.
- **API middleware order:** request id → JSON parser (16kb limit) → `/api` router → static web
  assets → `/api` 404 handler → central error handler. `x-powered-by` is disabled.
- **Zod 4:** schemas use `.strict()` objects and `z.record(z.string(), z.string())`; both API and
  web parse responses with the shared schemas.
- **TypeScript 6 + ESLint 10:** both are newer major versions than older tutorials assume; the
  flat config in `eslint.config.js` and NodeNext/bundler tsconfigs are the source of truth.
  TypeScript 6 may emit deprecation warnings for older tsconfig options in future; current
  configs produce clean typecheck output (see `docs/SCAFFOLD_VALIDATION.md`).
- **Playwright:** browser binaries are not npm packages; run `npx playwright install chromium`
  once. `playwright.config.ts` starts `tests/support/e2e-server.mjs`, which deletes stale temp
  SQLite/WAL/SHM files under the OS temp directory (`event-feedback-e2e`) and boots
  `backend/api/dist/server.js` with `NODE_ENV=test` on port 3001 (`workers: 1`, `fullyParallel:
  false`, `FEEDBACK_RATE_LIMIT_MAX=1000`). Run `npm run build` before browser suites after web
  changes.
- **SQLite (implemented, L3):** `better-sqlite3@^13.2.0` verified with Node 22.23.2
  (ADR-002). `openDatabase` enables `PRAGMA foreign_keys = ON`, WAL journaling for file databases,
  and `busy_timeout = 5000`. Paths: `DATABASE_PATH` default `data/event-feedback.sqlite`
  (Git-ignored), `:memory:` for some tests, temp files for integration/Playwright runs.
- **API middleware order (current):** request id → JSON parser (16kb limit) → `/api` system,
  `/api/events`, `/api/feedback` routers (feedback POST throttle in front of validation/write) →
  static web assets from `frontend/dist` when present → `/api` 404 handler → central error handler.
  `x-powered-by` is disabled. `GET /api/feedback` returns 403 when `NODE_ENV=production`.
- **Frontend design system (2026-12-25 redesign):** `frontend/src/styles/main.css` is a small
  `@import` entry point for `tokens.css` (tokens, shell, nav, buttons, state/empty panels, footer),
  `home.css`, `events.css`, `feedback.css`, `review.css`, and `motion.css`. Inter Variable is
  imported at the top of `frontend/src/main.ts` so Vite fingerprints and bundles the `woff2`
  files. Icons use `lucide`'s `createElement` in `frontend/src/components/icons.ts` (rendered
  `aria-hidden="true"`, `focusable="false"`). Motion helpers live in
  `frontend/src/components/effects.ts` (pointer spotlight via CSS custom properties, one-shot
  IntersectionObserver reveal, `MutationObserver` for async-rendered nodes) and
  `frontend/src/components/blur-text.ts` (word-stagger heading). Animations use only
  transform/filter/background so text contrast is never lowered mid-animation, and
  `prefers-reduced-motion: reduce` disables them. Photos under `frontend/public/images/events/`
  are local Unsplash-licensed copies (see `references/event-image-credits.md`).
- **CI:** `.github/workflows/ci.yml` is a proposed workflow using `actions/checkout@v4` and
  `actions/setup-node@v4`; it has not executed remotely because no GitHub remote is authorized yet.
