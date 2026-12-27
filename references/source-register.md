# Source Register

Official primary sources consulted/verified for the G0 scaffold. All URLs were accessed on
**2026-12-25**; HTTP reachability results are from `curl` (final status after redirects) and are
recorded in `verification-log.md`. Reachability of a page is **not** a claim that the entire
standard was applied or audited.

| # | Source | Exact official URL | Relevant version/section | Accessed | Verification result | Project use | Related FR / ADR / check | License / usage note |
|---|---|---|---|---|---|---|---|---|
| 1 | Node.js previous releases / release lifecycle | https://nodejs.org/en/about/previous-releases | Node 22 LTS line; installed v22.23.2 | 2026-12-25 | HTTP 200; page reachable; Node 22 chosen as the local LTS runtime | Runtime pin `.node-version`, `engines.node` | ADR-001, ADR-006; G0-03 | Node website content; linked, not copied |
| 2 | TypeScript Handbook | https://www.typescriptlang.org/docs/handbook/intro | TS 6.0.3 (installed); strict mode / NodeNext | 2026-12-25 | HTTP 200 reachable | `tsconfig.base.json`, workspace TS configs, types | ADR-001, ADR-004; G0-04 | Linked only |
| 3 | Vite Guide | https://vite.dev/guide/ | Vite 8.4.6 (installed); dev server proxy, build | 2026-12-25 | HTTP 200 reachable | `frontend/vite.config.ts`, dev proxy `/api`, production build | ADR-001; G0-04/05 | Linked only |
| 4 | Express Security Best Practices | https://expressjs.com/advanced/best-practice-security/ | Express 5.3.0 (installed); `x-powered-by` disable, body limits, production hardening | 2026-12-25 | HTTP 200 reachable | `backend/api/src/app.ts` (`disable('x-powered-by')`, JSON limit), error handling; TLS/headers planned | ADR-003; standards.config security; G0-05 | Linked only |
| 5 | SQLite Foreign Key Support | https://sqlite.org/foreignkeys.html | SQLite foreign key pragma and enforcement semantics | 2026-12-25 | HTTP 200 reachable | Planned `PRAGMA foreign_keys = ON` on every connection + FK test | ADR-002; docs/DATA_MODEL.md; L3 | Public SQLite documentation; linked only |
| 6 | npm CLI `npm ci` documentation | https://docs.npmjs.com/cli/commands/npm-ci/ | npm 11.6.2 installed; clean install from lockfile | 2026-12-25 | HTTP 200 reachable | `npm ci` reproducible install gate | ADR-006; standards.config code; G0-03 | npm docs; linked only |
| 7 | ESLint — Getting Started | https://eslint.org/docs/latest/use/getting-started/ | ESLint 10.17.0 (installed); flat config `eslint.config.js` | 2026-12-25 | HTTP 200 reachable | `eslint.config.js`, `npm run lint` | ADR-006; G0-04 | Linked only |
| 8 | Vitest Guide — Getting Started | https://vitest.dev/guide/ | Vitest 5.1.2 (installed); requires Vite >=6.4 and Node >=22.12; `vitest run` | 2026-12-25 | Initial curl timed out; retry HTTP 200. Docs state Node >=22.12 and Vite >=6.4 requirements, satisfied by Node 22.23.2 + Vite 8.4.6 | `vitest.config.ts`, `test:unit`, `test:integration` | ADR-006; G0-05 | Linked only |
| 9 | Playwright — Installation/Intro | https://playwright.dev/docs/intro | Playwright 1.66.1 (installed); browser install and test runner | 2026-12-25 | HTTP 200 reachable | `playwright.config.ts`, `test:e2e`, `test:a11y` | ADR-006; G0-05 | Linked only |
| 10 | axe-core (Deque Labs) repository | https://github.com/dequelabs/axe-core | axe-core via `@axe-core/playwright` 4.14.1 (installed) | 2026-12-25 | Initial curl timed out; retry HTTP 200 reachable | Automated accessibility smoke and future scans | ADR-006; standards.config accessibility; G0-05 | MPL-2.0 (dependency license; linked only, not vendored) |
| 11 | Git Reference | https://git-scm.com/docs | Git 2.55.0 (installed); local init, ignore, status, diff | 2026-12-25 | HTTP 200 reachable | Local repository hygiene, `.gitignore` checks | G0-06 | Linked only |
| 12 | OWASP ASVS project | https://owasp.org/projects/asvs | Starting point for applicable verification requirements (no specific version audited) | 2026-12-25 | HTTP 200 reachable | `standards.config` security category, `references/security-accessibility.md`, threat model | ADR-005; security requirements; L5/G5 | Linked only; no compliance claim |
| 13 | W3C WCAG 2.2 | https://www.w3.org/TR/WCAG22/ | WCAG 2.2 Recommendation as accessibility target (Level AA applicable criteria) | 2026-12-25 | HTTP 200 reachable | Accessibility requirements in standards.config, TEST_PLAN, manual review | FR-10; ADR-006; L1–L5/G5 | W3C document; linked only |

## Additional sources to add once selected

- Official documentation for the chosen SQLite driver (L3).
- Official documentation for the CI provider once a remote host is authorized (currently GitHub
  Actions workflow is only proposed).
- Official documentation for the approved deployment platform and security scanner.
