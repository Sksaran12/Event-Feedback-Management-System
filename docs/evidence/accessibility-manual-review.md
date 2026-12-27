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
| Automated WCAG rules | `npm run test:a11y` (Playwright 1.66.1 + axe-core 4.14.1) — 12 tests in `tests/accessibility/smoke.spec.ts` and `tests/accessibility/pages.spec.ts` | Exit 0, 12/12 passed, zero automatically detectable violations on: shell/home after API resolves; events list, events error and empty states; feedback initial and client validation error; feedback pending and saved receipt; feedback events-load failure and submit network failure; review list with saved feedback; review error and empty (all-events + filtered) states; not-found; reduced-motion state; 200%-zoom equivalent viewport across all routes. |
| Keyboard/skip link | `tests/e2e/smoke.spec.ts` (`Tab` → skip link focused → Enter → `main` focused) | Passed (automated). |
| Route focus + active nav | `tests/e2e/navigation.spec.ts`: nav switching Home→Events→Feedback→Review→Home asserts focus moves to page `h1`, route announcer text updates, `aria-current="page"` follows active link | Passed (automated). |
| Mobile hamburger menu | At ≤640px, `#nav-toggle` (`aria-expanded`, `aria-controls="primary-nav"`, label changes Open/Close menu) discloses the Primary nav; `display: none` removes closed links from the tab order, Escape closes and returns focus to the toggle, route selection closes it, and an axe scan covers the expanded state at 320px. | Passed (automated e2e + axe). |
| Success popup | `frontend/src/components/toast.ts` renders `#feedback-success-toast` after a confirmed 201 with `role="status"`, `aria-live="polite"`, `aria-atomic="true"`, and a labelled dismiss button; it does not steal focus from `#feedback-success`, dismissal returns focus there, and the axe scan covers it in the saved-receipt state. | Passed (automated e2e + axe). |
| Form labels & error association | `tests/e2e/feedback.spec.ts`: empty submit → `#feedback-error-summary` (role=alert, tabindex=-1) is focused with heading and 3 links; links focus event select, first rating radio, and comment textarea without changing route; inline errors visible; `aria-invalid="true"` on invalid fields; counter text `N / 1,000 characters` | Passed (automated). |
| Error announcement / focus on server failures | `tests/e2e/feedback.spec.ts`: `#feedback-submit-error` and `#feedback-pending` focused; error panel headings focused on events/review load failures; `#review-more-error` focused after failed pagination | Passed (automated). |
| Pending state disclosure | `tests/e2e/feedback.spec.ts`: while POST pending, submit text `Sending feedback…`, all controls disabled, `#feedback-pending` status visible/focused, form `aria-busy="true"` | Passed (automated). |
| Empty/loading states | `tests/e2e/navigation.spec.ts`, `tests/e2e/review.spec.ts`: loading panels have role/status and visible "Loading ……" text; empty states use headings (`No feedback yet`, `No feedback for this event yet`, `No events available yet`) and links; `aria-busy` on content regions | Passed (automated). |
| Hostile content rendering | `tests/e2e/review.spec.ts`: `<img src=x onerror=…> <script>…</script>` comment rendered as inert text, no `img`/`script` elements created, no flag executed | Passed (automated). |
| Responsive/reflow (no horizontal overflow) | `tests/e2e/feedback.spec.ts`, `tests/e2e/review.spec.ts`: `document.documentElement.scrollWidth - clientWidth <= 0` at 320×640, 768×1024, 1280×800 on Home, Events, Feedback, Review, Not-found; 320px feedback error summary, success receipt, server-error panel, and long unbroken review comments | Passed (automated). |
| Visual self-review | Temporary Playwright screenshots (outside repo, `%TEMP%/efms-screenshots`) at 1280×900 for Home/Events/Feedback/Review + success state, and 320×800 for Home/Events/Feedback/Feedback error/Review, viewed by the agent | Hierarchy/readability/no clipping observed at 320px, 768px, 1280px; not an independent visual design audit. |
| Reduced motion | Stylesheet + browser emulation: `@media (prefers-reduced-motion: reduce)` in `frontend/src/styles/motion.css` sets animation/transition durations to 0.01ms, `scroll-behavior: auto`, removes blur/float/reveal transforms, and the effects helpers skip spotlight bindings and reveal transitions under the same media query (`frontend/src/components/effects.ts`). `tests/accessibility/pages.spec.ts` emulates `reducedMotion: 'reduce'` and asserts `animationName === 'none'` for aurora, blur-word, and hero-float, plus zero axe violations on Home and Events. | Automated emulation PASS (2026-12-27); no OS-level human reduced-motion session performed. |
| Focus visibility | Stylesheet: global `:focus-visible { outline: 3px solid var(--brand-600); outline-offset: 2px; }`; `[tabindex='-1']:focus { outline: none; }` intentionally suppresses the outline only for programmatically focused targets (skip target `main`, headings, error panels), which have their own visible panel/border styling. Inputs/selects/buttons/links/rating cards retain focus-visible outlines. | CSS inspection only; not visually verified with a real keyboard session by a human. |
| Transition contrast regression | During G6 preparation, the axe test for the feedback pending/success state exposed a transient 1.31:1 contrast flash on the selected rating label when the form resets after submit: `.rating-option` transitioned `background-color` over 150ms while `.rating-word` changed colour instantly. Removed the `background-color` transition so background and text switch in the same frame (`frontend/src/styles/feedback.css`); border/shadow transitions remain. | Fixed and covered by `tests/accessibility/pages.spec.ts` ("feedback pending and saved receipt states"). |
| Color contrast | Relative-luminance calculation (Node script) on the SaaS design tokens in `frontend/src/styles/tokens.css`: ink `#0f172a` on white 17.85:1, on bg `#f8fafc` 17.06:1, on brand-50 `#eef2ff` 15.97:1; secondary `#334155` on white 10.35:1, on bg 9.90:1, on surface-muted `#f1f5f9` 9.45:1; muted `#475569` on white 7.58:1, on bg 7.24:1, on surface-muted 6.92:1, on brand-50 6.78:1, on `#f5f3ff` 6.91:1; brand-700 `#4338ca` on brand-50 7.07:1 and on white 7.90:1; brand-800 `#3730a3` on brand-50 8.88:1 and on brand-100 `#e0e7ff` 8.06:1; white on primary brand-600 `#4f46e5` 6.29:1, on brand-700 7.90:1; success-strong `#065f46` on success-bg `#ecfdf5` 7.29:1; `#064e3b` on success-bg 9.23:1; error `#b91c1c` on error-bg `#fef2f2` 5.91:1; error-strong `#991b1b` on error-bg 7.60:1; `#7f1d1d` on error-bg 9.16:1. Decorative borders `#e2e8f0`/`#cbd5e1` are non-text structural lines; the brand-500 icon accent (`#6366f1` on white 4.47:1) is used only on decorative `aria-hidden` SVG icons, never for text. | All calculated text pairs meet WCAG 2.2 AA (≥4.5:1 normal, ≥3:1 large). Calculation is developer-performed, not a calibrated audit. |
| Landmarks/structure | `index.html` + page renderers inspected: skip link, `header`/`nav` labelled "Primary", `main` with `tabindex="-1"`, `footer`, one `h1` per route, sectioned `h2`s, labelled filter select (`Filter by event`), labelled form controls, `role="status"`/`role="alert"` live regions. | Confirmed by code/tests and axe scans; no heading-order failures reported in scanned states. |

## 2. Not verified / limitations

- **No independent manual accessibility audit** (screen-reader session such as NVDA/VoiceOver,
  human keyboard-only walkthrough, 200% browser zoom/forced-colors check, touch/switch access).
  These remain open before any claim of full WCAG 2.2 AA conformance or G6 release.
- Automated axe scans cover the listed states only; they do not prove absence of all
  accessibility barriers.
- Reduced-motion behavior is verified with Playwright media emulation, not with an OS-level human
  session; 200% zoom is approximated by a 640×360 viewport at 2× device scale factor plus the
  320px reflow test, not a human browser-zoom walkthrough.
- Focus-visible styling for programmatically focused regions (`tabindex="-1"`) is intentionally
  outline-free; visible panel styling is present, but no human usability check was performed.
- The review page's `Review` navigation link is discoverable, but the production review route is
  disabled (403) until ADR-005 is decided; production behavior was not accessibility-reviewed in a
  browser.

## 3. Disposition

- Automated evidence: PASS (`npm run test:a11y` 13/13, `npm run test:e2e` 31/31 on 2026-12-27; see
  `docs/evidence/g5-acceptance-report.md`).
- Manual review status: **developer self-review recorded; independent human audit NOT done.**
- Follow-up owner: UI/UX & Accessibility Engineer / QA before G6 production release.
