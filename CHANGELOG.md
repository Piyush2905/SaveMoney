# Changelog

## 1.0.0 - 2026-05-25

- Prepared SaveMoney for public portfolio release hygiene.
- Hardened local auth/session handling and removed password hashes from app-facing user models.
- Clarified budget summary calculations and required savings logic.
- Moved alert evaluation out of dashboard reads and into explicit spending-change/manual flows.
- Added expense date picking, expense filters, CSV category mapping, and import feedback.
- Hardened the optional Express proxy with Helmet, rate limiting, safer CORS, validation, and scraper SSRF protections.
- Added lint, formatting, tests, CI, documentation, and environment examples.
