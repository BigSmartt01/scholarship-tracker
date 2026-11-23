# Pipeline test results: Phase 4 Stage 3 live runs (2026-11-22/23)

## Execution 26 (pre extractor fix) — status `success`, 2m22s, all 50 nodes

Evidence pulled from the n8n SQLite `execution_data` blob (MCP `get_workflow_execution`
with `includeData` exceeds the 16MB tool payload because full page HTMLs are stored;
the DB copy at `$TEMP\n8n_exec.db` was parsed with the 7301-entry reference table).

- `Read Total Pages`: 15 items `{page: 1..15}` from the `of 15` marker. PASS.
- `Fetch Listing Page N`: 15/15 tasks `success` (1.4–11.5s each). Page HTMLs are
  15 DISTINCT pages (href sets differ per task), each 12 cards x 2 hrefs = 24
  matches; task14 = real last partial page (228KB, 2 cards). Pagination loop
  wiring (`Fetch ?page={{$json.page}}`, done/loop outputs, Wait 2s) is CORRECT.
  No off-by-one: task order matches loop emission order pages 1..15.
- `Fetch Listing Page 1`: 1.09MB page-1 HTML, `of 15` marker present. PASS.
- Extractor BUG found: output was 14 cards `{page 1: 12, page 0: 2}` instead of
  ~170. Root cause: `$('Fetch Listing Page N').all()` returns only the fetch
  node's LATEST run in n8n 2.48.4, not every loop iteration. The done-branch
  `$input` provably holds all 15 HTMLs in iteration order (loop task15 done
  output = 15 HTML blobs, first = FetchN task0's bytes). Fix applied (see below).
- `Build & Validate Link List`: 12 survivors from the 14 input cards (2 dupes of
  page-1 pinned cards dropped). Gates held on real data.
- `Detect Duplicates` (1380 existing rows read): 5 out — 4x `__deadlineUpdate`
  (Warwick 30/01/2027 vs stored 2027-01-30, SOAS 26/02/2027 vs 2027-02-26,
  Karolinska 24/02/2027 vs 2027-02-24, Imperial Aeronautics 01/03/2027 vs
  2027-03-01) + 1x AI-band (Erasmus Journalism, similarity 0.625, AI ruled
  `aiDupe: false`). NOTE: the 4 "updates" are listing `DD/MM/YYYY` vs stored
  ISO `YYYY-MM-DD` — same calendar date, different string. Update-on-change
  compares raw strings, so FORMAT-ONLY differences trigger Sheets writes.
  Follow-up: normalize both sides before compare (or accept 1 cosmetic write
  per row, after which stored == listing and they go quiet).
- `Deadline Changed?` -> `Update Tracker Deadline` (Sheets update op, Deadline
  only): `success`, 0 output items (normal for update op). True-branch taken by
  all 4; convergence edge `Update Tracker Deadline -> Scrape Pass Complete`
  present and traversed.
- Survivor path end-to-end: Erasmus Journalism -> AI dupe false -> Fetch Detail
  (2.4s) -> Parse -> Masters Programme? PASS (Degree Level
  "Postgraduate, Masters") -> Still Eligible? PASS -> `Append to Tracker`
  success -> `Normalize Deadline` -> `Scrape Pass Complete` lastNodeExecuted.
  Masters gate holds on the new site's labels.
- Reminder chain also executed (disabled nodes still run on manual execute):
  `Prepare Reminders` 85 items -> `Email Reminder Due?` 4 rows. Reminders stay
  DISABLED and workflow stays UNPUBLISHED until go-live — no change made.
- Infra: executions 24/25 wedged at the trigger by a stuck task runner
  (`Offer expired` rejections in `n8n-ngrok` logs); container restarted
  (data persisted on `n8n_data` volume), wedge cleared, execution 26 ran clean.
  Executions 24/25 are pre-restart artifacts, superseded.

## Fix applied after execution 26

`Extract Titles & Links` rewritten: parses the done-branch `$input` (15 HTMLs,
index+1 = page number) instead of `$('...').all()`; fetch-node reads kept as
fallback for manual single-page runs only. Verified in Node harness (index
pages, non-HTML skipped), pushed live as `Phase 4 fix: extractor done-branch
input`. Full re-run launched as execution 31.

## Execution 31 (post-fix re-run) — status `error` (transient infra, not code)

Started 2026-11-22T23:38Z. Extractor fix CONFIRMED live: 170 cards, pages
1..15, `Build & Validate Link List` 92 survivors. Run died downstream at
`Read Existing Rows`: Google Sheets `ECONNRESET` socket hang-up after 115s.
Upstream (extract -> build) fully green; superseded by later runs.

## Execution 32 — `crashed` (container restart artifact)

Execution 31's wedge recurred: task runner threw `Offer expired` rejections
and the run sat at the trigger. `docker restart n8n-ngrok` (data persisted)
killed it mid-run at 2026-11-23T11:26Z. Not a workflow fault.

## Execution 33 — status `error` (Sheets per-minute quota)

14 pages, 168 cards, 97 survivors, all fetches green. `Read Existing Rows`
hit `Quota exceeded for quota metric 'Read requests'` (back-to-back runs 31-33
plus the crash-restart retries saturated the per-minute budget).

## Execution 34 — status `error` (site flake, hardened after)

Site returned a Next.js error page (`__next_error__`) for listing page 3 and
the HTTP node has no retry, so the run aborted 20s in. Fix: `retryOnFail`
+ `maxTries: 3` + 2s wait added to `Fetch Listing Page 1` and
`Fetch Listing Page N` (live + repo mirror). Retry flags the repo carried
were legacy top-level fields the live nodes never had.

## Executions 36/37 — status `error` (Sheets quota again)

Both green through Build (36: 6 pages visible at that instant, 72 cards,
53 survivors; 37: 14 pages, 168 cards, 101 survivors) but died at
`Read Existing Rows` on the same per-minute quota. Fix: `retryOnFail` +
`maxTries: 5` + 5s wait on `Read Existing Rows` (live + repo mirror).
Execution 38 then proved the retry works (Sheets read succeeded in 71s).

## Execution 38 — deep pass, one transient AI 502

14 pages, 168 cards, 86 survivors; `Detect` emitted ~40 `__deadlineUpdate`
items; `Update Tracker Deadline` success; 8 rows appended end-to-end
(Masters PASS, Still Eligible PASS, Append, Normalize, Scrape Pass Complete).
Only failure: one `AI Dupe Check` call returned Anthropic HTTP 502. That node
had no retry flags. Fix: `retryOnFail` + `maxTries: 4` + 3s wait on
`AI Dupe Check` (live + repo mirror).

Run 38 also proved the update loop: EVERY one of the ~40 "deadline changes"
was format-only (`01/12/2026` listing vs `2026-12-01` stored, same date).
Fix: `Detect Duplicates` now normalizes both sides (`normDeadline`:
`DD/MM/YYYY` -> ISO, ISO passes through, everything else untouched) before
comparing, and update items carry the ISO deadline so the Sheets write lands
in ISO and stays quiet next run. Node-simulation verified: format-only pair
-> exact-drop, genuine change -> update with ISO value, new URL -> survivor.
Pushed live, mirrored in repo.

## Execution 39 — status `success` (2026-11-23T12:46Z -> 13:08Z, ~22min)

Full green pass on the final code. Stage 3 acceptance evidence:

- Pagination: `Read Total Pages` 14 items (site shows `of 14`); 14/14
  `Fetch Listing Page N` success; `Extract` 168 cards, 12 per page 1..14.
- Build: 97 survivors; Masters Category pre-gate held upstream.
- Detect: 28 out — 5 `__deadlineUpdate` + AI-band rest. All 5 updates are
  GENUINE normalizations (listing ISO vs stored long-form e.g.
  `2027-02-27` vs `February 27, 2027` from an older scrape); all landed as
  ISO via `Update Tracker Deadline` (success). The ~40/run phantom loop
  from run 38 is gone: format-only pairs now exact-drop.
- Survivor path: `Any Survivors?` 23 -> detail pipeline; `Masters Programme?`
  23 pass / 0 drop (Degree Levels all contain Masters; mixed Masters+PhD and
  Masters+Undergrad kept per spec; no PhD-only / Bachelor-only rows);
  `Still Eligible?` all pass; 21 `Append to Tracker` success (plus updates);
  `Normalize Deadline` outputs ISO or `Not Specified`.
- Fill-rate spot check (23 appended rows): Programme/University/Country/
  Benefits/Deadline/Relevance populated; Field + Documents Required present
  on most (absent only where the detail page lacks them). Known cosmetic
  issues (pre-existing parser behavior, not Phase 4): HTML entities pass
  through undecoded (`&amp;`, `Sa�d`), some Field values noisy
  (`Home Science,`, over-long joined tokens). Follow-up, not a blocker.
- Priority / Days Left: Sheets-formula-driven over the Deadline column;
  all appended + updated deadlines are ISO or `Not Specified`, so the
  formulas compute. No null/Priority anomalies in appended payloads
  (Priority set downstream by sheet logic).
- Reminder chain executed on the manual run as in execution 26
  (`Email Reminder Due?` 5/107). Reminder nodes stay DISABLED, workflow
  stays UNPUBLISHED — go-live NOT authorized, untouched.
- Infra notes: task-runner `Offer expired` bursts recurred mid-run
  (t+320s, t+380-400s, t+600s) but execution progressed between bursts and
  completed; no restart needed. Site page count moves between runs
  (24 -> 15 -> 14); loop adapts via the `of N` marker each run.
