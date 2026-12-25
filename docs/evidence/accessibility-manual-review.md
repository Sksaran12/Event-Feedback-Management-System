# Accessibility Review — G5 (Developer Self-Review)

**Project:** Event Feedback Management System
**Date:** 2026-12-25
**Scope:** Levels 4–5 product pages (`#/home`, `#/events`, `#/feedback`, `#/review`, not-found).
**Author:** Developer self-review by the implementing agent (not an independent human audit).
**Verdict:** Automated axe-core scans pass with zero violations across scanned states; targeted
keyboard/focus/label/live-region behavior is covered by automated Playwright tests; contrast
ratios calculated from the stylesheet meet WCAG AA for all text pairs; responsive layout at
320/768/1280px shows no horizontal overflow. **Independent manual screen-reader, zoom, and
usability review was NOT performed and remains an open G5/G6 item.**

## 1. What was checked and how

| Area | Method | Result |
|---|---|---|
| Automated WCAG rules | `npm run test:a11y` (Playwright 1.66.1 + axe-core 4.14.1) — 10 tests in `tests/accessibility/smoke.spec.ts` and `tests/accessibility/pages.spec.ts` | Exit 0, 10/10 passed, zero automatically detectable violations on: shell/home after API resolves; events list, events error and empty states; feedback initial and client validation error; feedback pending and saved receipt; feedback events-load failure and submit network failure; review list with saved feedback; review error and empty (all-events + filtered) states; not-found. |
| Keyboard/skip link | `tests/e2e/smoke.spec.ts` (`Tab` → skip link focused → Enter → `main` focused) | Passed (automated). |
| Route focus + active nav | `tests/e2e/navigation.spec.ts`: nav switching Home→Events→Feedback→Review→Home asserts focus moves to page `h1`, route announcer text updates, `aria-current="page"` follows active link | Passed (automated). |
| Form labels & error association | `tests/e2e/feedback.spec.ts`: empty submit → `#feedback-error-summary` (role=alert, tabindex=-1) is focused with heading and 3 links; links focus event select, first rating radio, and comment textarea without changing route; inline errors visible; `aria-invalid="true"` on invalid fields; counter text `N / 1,000 characters` | Passed (automated). |
| Error announcement / focus on server failures | `tests/e2e/feedback.spec.ts`: `#feedback-submit-error` and `#feedback-pending` focused; error panel headings focused on events/review load failures; `#review-more-error` focused after failed pagination | Passed (automated). |
| Pending state disclosure | `tests/e2e/feedback.spec.ts`: while POST pending, submit text `Sending feedback…`, all controls disabled, `#feedback-pending` status visible/focused, form `aria-busy="true"` | Passed (automated). |
| Empty/loading states | `tests/e2e/navigation.spec.ts`, `tests/e2e/review.spec.ts`: loading panels have role/status and visible "Loading ……" text; empty states use headings (`No feedback yet`, `No feedback for this event yet`, `No events available yet`) and links; `aria-busy` on content regions | Passed (automated). |
| Hostile content rendering | `tests/e2e/review.spec.ts`: `<img src=x onerror=…> <script>…</script>` comment rendered as inert text, no `img`/`script` elements created, no flag executed | Passed (automated). |
| Responsive/reflow (no horizontal overflow) | `tests/e2e/feedback.spec.ts`, `tests/e2e/review.spec.ts`: `document.documentElement.scrollWidth - clientWidth <= 0` at 320×640, 768×1024, 1280×800 on Home, Events, Feedback, Review, Not-found; 320px feedback error summary, success receipt, server-error panel, and long unbroken review comments | Passed (automated). |
| Visual self-review | Temporary Playwright screenshots (outside repo, `%TEMP%/efms-screenshots`) at 1280×900 for Home/Events/Feedback/Review + success state, and 320×800 for Home/Events/Feedback/Feedback error/Review, viewed by the agent | Hierarchy/readability/no clipping observed at 320px, 768px, 1280px; not an independent visual design audit. |
| Reduced motion | Stylesheet inspection: `@media (prefers-reduced-motion: reduce)` sets animation/transition durations to 0.01ms and `scroll-behavior: auto` for all elements/pseudo-elements (`apps/web/src/styles/main.css`). Loading spinner animation is covered. | Present in CSS; not tested with an OS-level reduced-motion emulation session in this review. |
| Focus visibility | Stylesheet: global `:focus-visible { outline: 3px solid var(--accent); outline-offset: 2px; }`; `[tabindex='-1']:focus { outline: none; }` intentionally suppresses outline only for programmatically focused targets (skip target `main`, headings, error panels) which have their own visible panel/border styling. Inputs/selects/buttons/links retain focus-visible outlines. | CSS inspection only; not visually verified with a real keyboard session by a human. |
| Color contrast | Relative-luminance calculation (Node script) on stylesheet tokens: ink `#1c1a16` on paper `#f4efe3` 15.14:1; ink-soft `#443e35` on paper 9.21:1; ink-muted `#635b4e` on paper 5.83:1, on paper-sheet `#fbf8f0` 6.31:1, on paper-deep `#ebe4d3` 5.28:1; accent `#a8321f` on paper 5.83:1, on paper-sheet 6.30:1; accent-dark `#7f2315` on paper 8.50:1; paper `#f4efe3` on ink button 15.14:1; error text `#8f2416` on error-wash `#f6e2da` 6.91:1; sage `#2f5d44` on sage-wash `#e8efe4` 6.46:1. Decorative rule `#c9bea9` on paper 1.60:1 is non-text hairline decoration; inputs/buttons use ink/accent borders. | All calculated text pairs meet WCAG 2.2 AA (≥4.5:1 normal, ≥3:1 large). Calculation is developer-performed, not a calibrated audit. |
| Landmarks/structure | `index.html` + page renderers inspected: skip link, `header`/`nav` labelled "Primary", `main` with `tabindex="-1"`, `footer`, one `h1` per route, sectioned `h2`s, labelled filter select (`Filter by event`), labelled form controls, `role="status"`/`role="alert"` live regions. | Confirmed by code/tests and axe scans; no heading-order failures reported in scanned states. |

## 2. Not verified / limitations

- **No independent manual accessibility audit** (screen-reader session such as NVDA/VoiceOver,
  human keyboard-only walkthrough, 200% browser zoom/forced-colors check, touch/switch access).
  These remain open before any claim of full WCAG 2.2 AA conformance or G6 release.
- Automated axe scans cover the listed states only; they do not prove absence of all
  accessibility barriers.
- Reduced-motion behavior was verified by stylesheet inspection, not with OS-level emulation.
- Focus-visible styling for programmatically focused regions (`tabindex="-1"`) is intentionally
  outline-free; visible panel styling is present, but no human usability check was performed.
- The review page's `Review` navigation link is discoverable, but the production review route is
  disabled (403) until ADR-005 is decided; production behavior was not accessibility-reviewed in a
  browser.

## 3. Disposition

- Automated evidence: PASS (`npm run test:a11y` 10/10, `npm run test:e2e` 29/29 on 2026-12-25; see
  `docs/evidence/g5-acceptance-report.md`).
- Manual review status: **developer self-review recorded; independent human audit NOT done.**
- Follow-up owner: UI/UX & Accessibility Engineer / QA before G6 production release.
