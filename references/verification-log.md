# Verification Log

Date: 2026-12-25. This log records what was actually checked during G0 and what remains
unverified. Command-level gate evidence is recorded in `docs/SCAFFOLD_VALIDATION.md`.

## 1. Source URL reachability check (2026-12-25)

Method: `curl.exe -s -o NUL -L --max-time 25 -A "Mozilla/5.0" -w "%{http_code}" <url>` from the
workspace. Two URLs returned `000` on the first pass (timeout) and were retried individually.

| URL | First pass | Retry | Disposition |
|---|---|---|---|
| https://nodejs.org/en/about/previous-releases | 200 | — | Reachable |
| https://www.typescriptlang.org/docs/handbook/intro | 200 | — | Reachable |
| https://vite.dev/guide/ | 200 | — | Reachable |
| https://expressjs.com/advanced/best-practice-security/ | 200 | — | Reachable |
| https://sqlite.org/foreignkeys.html | 200 | — | Reachable |
| https://docs.npmjs.com/cli/commands/npm-ci/ | 200 | — | Reachable |
| https://eslint.org/docs/latest/use/getting-started/ | 200 | — | Reachable |
| https://vitest.dev/guide/ | 000 (timeout) | 200 | Reachable; content fetched and checked (Vitest v5.1.2 docs; requires Vite >=6.4.0, Node >=22.12.0) |
| https://playwright.dev/docs/intro | 200 | — | Reachable |
| https://github.com/dequelabs/axe-core | 000 (timeout) | 200 | Reachable on retry |
| https://git-scm.com/docs | 200 | — | Reachable |
| https://owasp.org/projects/asvs | 200 | — | Reachable |
| https://www.w3.org/TR/WCAG22/ | 200 | — | Reachable |

Limitations: HTTP 200 only confirms the starting page is reachable; specific sections/versions of
standards were not fully audited, and no compliance conclusion is drawn. No third-party docs were
vendored.

## 2. Runtime and compatibility checks

| Check | Method | Result |
|---|---|---|
| Node runtime | `node --version` | v22.23.2 (matches `.node-version`) |
| npm | `npm --version` | 11.6.2 |
| Git | `git --version` | 2.55.0.windows.3 |
| Python | `python --version` | 3.14.0 (not required by project) |
| Vitest requirements | Docs page (2026-12-25) + resolved versions | Vitest 5.1.2 requires Vite >=6.4.0 and Node >=22.12.0; project has Vite 8.4.6 and Node 22.23.2 → compatible |
| Lockfile + install | `npm install`, `npm ci`, `npm audit` | See `docs/SCAFFOLD_VALIDATION.md` (G0-03/G0-06) |
| Tool availability | `Get-Command` for gh, docker, sqlite3, ponytail, rtk, gitleaks, opencode | Only `opencode` found; others unavailable (recorded in `Ponytail.rtk`) |
| Skills/MCP enumeration | Inspected OpenCode config keys and skills directories; never printed secret values | `devrelay-gateway` MCP available; skill inventory recorded in `Ponytail.rtk` |

## 3. What remains unverified / offline

- Remote CI execution (`.github/workflows/ci.yml` proposed; no GitHub remote or `gh` CLI).
- GitHub Actions versions `actions/checkout@v4` / `actions/setup-node@v4` were not fetched or
  pinned to commit SHAs (workflow not active).
- SQLite driver compatibility and foreign-key behavior in code (no driver installed yet; L3).
- Product functionality FR-01–FR-11 (not implemented at G0; only scaffold smoke checks exist).
- Dedicated secret scanning / SAST (gitleaks, semgrep not installed; heuristic baseline only).
- Full WCAG 2.2 AA / OWASP ASVS compliance (not audited; only entry pages verified).
- Deployment platform behavior, HTTPS, persistent disk, backup/restore (G6; no provider selected).
