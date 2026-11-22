# Pipeline test results: Phase 4 build verification (2026-11-22)

Local-harness results only; live execution pending tunnel recovery.

- Read Total Pages simulation: 15 items emitted for "of 15" fixture, `{page: 1..15}` — PASS (fan-out correct, no embedded-array trap).
- Extract Titles & Links simulation: 2/2 cards parsed, fields bound (title, country, category, deadline, badge, page), badge-less card handled — PASS.
- Build & Validate simulation: Masters row accepted with absolute URL + listing fields; PhD-only row dropped — PASS.
- Detect Duplicates simulation: identical deadline -> `__noCandidates` sentinel; changed deadline -> `__deadlineUpdate` + `__storedDeadline` — PASS.
- Parse node vs staged: staged `article_parse.js` body is exact substring of node code + driver tail present — PASS.
- Live listing check (fetch 2026-11-22): `of 24` marker found, 12/12 cards match selector, `?page=2` distinct (1 pinned overlap) — PASS.
- `test_article_parse.js`: ALL PASS. `test_normalize_deadline.js`: ALL PASS (incl. "Dec 15th, 2026" ordinal).
- `test_clean_ai.js`: FAILS on missing `scripts/new_clean_ai.js` (pre-existing breakage, unrelated to Phase 4, not touched).

Convergence audit: Update Tracker Deadline -> Scrape Pass Complete edge added (all-updates terminal state converges); Deadline Changed? false -> Any Survivors?; Detect -> Deadline Changed?; all 50 nodes connected, only Daily at 09:00 + Config unreached (expected triggers).
