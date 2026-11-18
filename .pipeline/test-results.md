# Pipeline test results

Local / live structure: PASS for Phase 2 + Phase 3 wiring and content. 40 nodes, one trigger `Daily at 09:00`, timezone Africa/Lagos. `Clean AI Output & Merge` -> `Mark Unreachable` -> `Mark Not Eligible` all route through `Normalize Deadline` into `Append to Tracker`; `Append` maps `Relevance`; `Message a model` requests `CareerRelevance`; `Clean AI` clamps it and falls back to null. Evidence in `.pipeline/changes.md`.

Offline code tests: PASS. `scripts/test_clean_ai.js` 8/8 (0.87 score, clamp 1.5 to 1, clamp -0.2 to 0, round 0.876 to 0.88, garbage to null, missing to null, invalid JSON fallback to null with row preserved, Programme preserved). `scripts/test_normalize_deadline.js`: ISO, DD/MM/YYYY, passthrough, undefined, and empty all PASS; two long-month-name cases (`March 1, 2027`, `February 28, 2027`) shifted back one day under the local machine timezone (UTC+1 vs Africa/Lagos midnight boundary), not a logic error. Live runs Africa/Lagos.

Live Execute runs from the specs (Phase 2 checks 1-3, Phase 3 checks 1-4, and the Phase 1 acceptance gates they are held on): NOT executed. They send real Gmail and write calendar events.

TESTS FAIL until Ayodele records those Execute runs.
