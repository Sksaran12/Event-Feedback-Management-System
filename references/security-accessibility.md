# Security and Accessibility Notes

Status: starting-point mapping for the scaffold. This file is not a compliance claim. Full
standards were not audited; only the official entry points listed in `source-register.md` were
checked for reachability on 2026-12-25.

## Security baseline — OWASP ASVS starting point

Target: apply the ASVS controls relevant to a small, low-risk teaching MVP that stores feedback
comments. No certification or complete ASVS verification is claimed.

| Area | Project requirement | How it is checked | Phase |
|---|---|---|---|
| Input validation | Server-side schema validation for all request input; strict schemas reject unknown fields; length/type/bound checks | Unit tests on shared Zod schemas; integration 400/404 tests | G0 skeleton; L2 full |
| Body/request limits | JSON body limit 16kb; 413 handling; pagination max 100; throttle public submission | Integration test for 413 (G0); rate-limit tests L2+ | G0 / L2+ |
| SQL injection prevention | Parameterized SQL statements only; no string-built SQL | Integration tests with injection payloads | L3 |
| Output safety | Untrusted comments rendered as text (`textContent`), never HTML; JSON content type; no reflected HTML | E2E with hostile payload; code review | L1/L4/L5 |
| Error handling / logging | Canonical sanitized envelope; no stack traces/SQL/secrets; logs contain only request metadata | Integration tests assert envelope; review of logger | G0+ |
| Secrets management | `.env` ignored by Git; `.env.example` placeholders; no secrets in bundles/logs; baseline secret scan; dedicated scanner pending | `git check-ignore`, `npm run security:secrets` | G0+ |
| Dependencies | Lockfile; `npm audit --audit-level=high`; review upgrades | `npm run security:audit` | G0+ |
| Access control / privacy | Review route restricted per ADR-005; production fails closed; minimal data collection; retention policy owner decision | Manual review + integration 401/403 tests once implemented | Pre-release |
| Transport / headers | HTTPS at deployment; `x-powered-by` disabled (G0); secure headers (planned L2+) | `curl -I`/integration checks; deployment review | G0 / G6 |
| Database integrity | FK enforcement, CHECK constraints, UTC timestamps, migrations/backups | Integration + persistence tests | L3 |
| Graceful shutdown / readiness | SIGINT/SIGTERM shutdown; `/api/health` | Integration smoke + manual start/stop | G0 / L3+ |

Prohibited release exceptions (see `standards.config`): known exploitable critical/high
vulnerabilities, exposed secrets, failed core workflow, unresolved reviewer access.

## Accessibility target — WCAG 2.2 Level AA

Scope: applicable core-page criteria (home, events, feedback form, review view). Automated axe
checks plus manual review are required; automated results alone are not sufficient and no
conformance claim is made.

| Criterion area | Project requirement | Check |
|---|---|---|
| 1.x Perceivable | Semantic HTML landmarks (`header`, `main`, `footer`, `nav`), text alternatives for non-text content, labels for inputs | axe + manual review |
| 1.4 Contrast / reflow | Normal text ≥ 4.5:1, large text/UI ≥ 3:1; usable at 320px width and 200% zoom without loss of content | Manual contrast tooling + responsive checks |
| 2.1 Keyboard | All functionality keyboard operable; visible focus indicator; logical tab order; skip link | Manual keyboard traversal; Playwright focus test |
| 2.4 Navigable | Page titles, unique h1, landmarks, descriptive link/button names, `aria-current="page"` for active navigation | axe + manual |
| 2.5 Pointer | Clickable targets with adequate size/spacing; no motion-only interaction | Manual |
| 3.3 Input assistance | Visible labels (not placeholder-only), constraints described, accessible error identification and announcements, values retained on error | Browser tests + manual |
| 4.1 Compatible | Correct roles/names/states for custom widgets; live regions for status/error messages | axe + screen-reader smoke check |
| 2.3 / 2.2 Motion | Respect `prefers-reduced-motion`; no unavoidable flashing/motion | Manual + CSS review |

## Current G0 evidence

- Shell page has `lang="en"`, viewport meta, header/main/footer landmarks, single h1, skip link,
  status live regions, focus-visible outline, high-contrast status colors.
- axe-core smoke test passes against the built shell (see `docs/SCAFFOLD_VALIDATION.md`).
- No forms, product pages, or review views exist yet; those require manual accessibility review at
  their milestones.

## Items deliberately NOT claimed

- Full OWASP ASVS verification or certification.
- Full WCAG 2.2 AA conformance for the final product (product pages do not exist yet).
- Screen-reader testing across multiple AT/browser combinations (manual review at L5).
- Dedicated SAST/DAST/secret scanner coverage.
