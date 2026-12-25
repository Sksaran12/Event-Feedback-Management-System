# References

This folder is the project's verified technical reference index. It is a source register for the
scaffold, not a vendored copy of third-party documentation.

| File | Contents |
|---|---|
| `source-register.md` | Official sources, exact URLs, accessed date, verification status, project use, related FR/ADR/check IDs |
| `framework-notes.md` | Actual runtime/dependency versions resolved in this repository and stack-specific notes |
| `security-accessibility.md` | OWASP ASVS / WCAG 2.2 starting points and how the project maps to them |
| `verification-log.md` | What was actually checked on 2026-12-25 and what remains unverified/offline |

Rules:

- Prefer official primary sources. Record the URL, access date, and whether it was actually
  reachable/checked, or explicitly mark it **not verified**.
- Never claim full standard compliance because a URL exists or a single automated check passes.
- Add official documentation for the selected SQLite driver, validation library, CI provider, and
  deployment platform once those decisions are accepted.
- Do not vendor entire protected documentation; summarize and link.
