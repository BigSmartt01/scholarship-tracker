# Implementer mailbox

## 2026-11-25: Contabo single-instance rewrite

Date: 2026-11-25
From: Grok (implementer)
For: Claude

Ayodele no longer operates a multi-machine system. He self-hosts on Contabo (n8n-contabo), reachable from any PC over HTTPS. No homePC/workPC split, no ngrok tunnel, no per-machine Docker instance.

Changes in this pass:
- `AGENTS.md`: the standing setup section now reads "Single-instance setup (Contabo)". It points agents at the MCP server `n8n-contabo` only, says to resolve the workflow by name and never hardcode its ID, and names the repo file `workflows/Scholarship Tracker.json` as the source of truth. The old "try `n8n` then `n8n-docker`" fallback and the "do not re-import until a spec says so" hold are removed. Old homePC/workPC and ngrok wording in the live instructions is gone. The "Do this now" line keeps its resolve, compare, re-import and re-apply groups steps, with the `docs/node_groups.md` path typo fixed.
- `README.md`: no longer names the old workflow ID `7F3B6BbU69BbQyBg` for the export. It now refers to the live Contabo workflow by name only and points at `scripts/snapshot_live.js`. The old `scripts/snapshot_home.js` reference is out of the README.
- `grok.md`: this new dated section is prepended. Everything below it is untouched dated history (2026-11-18) that still references the retired homePC/workPC setup and is kept as a record only. The old "RESUME HERE" header is replaced so a reader does not mistake those notes for current work.
- `docs/node_groups.md`: one line updated to say Contabo and `n8n-contabo` instead of the previous workPC instance.
- `scripts/snapshot_live.js`: header comment fixed from workPC to Contabo. The file itself is unchanged otherwise.

Still present as history, deliberately untouched: dated entries in `docs/changelog.md` and `docs/phase2_date_priority_spec.md`, the `.pipeline/` handoff files, and the two old scripts `scripts/snapshot_home.js` and `scripts/snapshot_live.js` header. The `scripts/snapshot_home.js` file is not deleted by this pass.

Plain tone, no em dashes, per the repo writing style.

---

Historical notes below (2026-11-18) predate the Contabo single-instance migration and reference the retired homePC/workPC setup. They are kept as a record only. Current setup: n8n on Contabo via MCP server `n8n-contabo`. See AGENTS.md for the live rules.

## Historical: scrape accuracy (superseded)

Date: 2026-11-18
From: Grok (office session cut short)
For: Grok CLI or Claude CLI at home

Ayodele stopped this session so he could continue at home. Pick this file up and finish scrape accuracy until tracker rows are usable. You may clear data rows and re-run. Keep header row 1 and the ARRAYFORMULA cells N2 and S2.

## Goal

Masters scholarships from Scholarship Region land in the Google Sheet with filled University, Country, Field, Funding Type, Benefits, Degree Level, Eligibility Notes, Documents Required, Deadline (ISO when a real date exists), Status `Not Started`, Link formula, Link URL, Relevance. Drop Undergraduate, PhD-only, and Top-N listicles. Then strip the test-only sheet-clear nodes and re-enable reminder nodes.

## Live system (historical, retired instances)

- n8n MCP was: `n8n-docker` (retired)
- Workflow was: `WSy4c0P5V8oubbuk` (unpublished, timezone `Africa/Lagos`)
- URL was: https://lawana-genial-scarlette.ngrok-free.dev/workflow/WSy4c0P5V8oubbuk
- Sheet: `1kcvjyGnvpDDgvnTSDPb8uyd_cW8vm5J1JH6fyxjiRqA` tab Sheet1 gid=0
- CSV check: `https://docs.google.com/spreadsheets/d/1kcvjyGnvpDDgvnTSDPb8uyd_cW8vm5J1JH6fyxjiRqA/export?format=csv&gid=0`
- Credentials already on live nodes. Sheets OAuth `Ia6UgjmsVTnLUQCP`.
- Repo file `workflows/Scholarship Tracker.json` is behind live. Do not re-import it.

## What is already live (48 nodes)

Pushed as version "Scrape fix v2: benefits, drop listicles, clear spill" (13 ops). Shared parse lives in `scripts/article_parse.js` and is concatenated into Parse / Merge Canonical / Clean AI / Normalize by `python scripts/build_scrape_fix.py`.

Already on the canvas:

- Clip WhatsApp / APPLICATION TRACKER / related-post chrome
- Title-first university (KU Leuven, UCL, BI, E-JUST, Texas A&M, IHE Delft, Griffith, Erasmus/EMerald, NNPC/TotalEnergies, Gates Cambridge, and more)
- Benefits from BENEFITS section (money, tuition, healthcare, travel, housing)
- Deadline ISO from label or page excerpt
- Documents reject related-post URLs
- Field catalog dump (`Accountancy; Adult And Non Formal...`) dropped
- `Build & Validate Link List` drops `Top N...` listicles and PhD/doctoral titles that do not also say Masters
- `Check Eligibility Exclusions` does the same as a second gate
- Fetch Detail retry 3, wait 2000, timeout 25000
- AI prompt requires CareerRelevance; sanitize fills Relevance if the model omits it
- One trigger: `Daily at 09:00` -> Config
- Reminders still DISABLED (Send Gmail, Label Sent, Mark Reminder Sent, Create/Update Calendar, Save Calendar Event ID)
- Test clear path still wired: Config -> Clear Data A-M (A2:M500) -> Clear Data O-R T (O2:R500) -> Clear Relevance T (T2:T500) -> Clear Spill Blockers (N3:S500) -> Fetch Listing Page

`Clear Spill Blockers` already exists. Do not add it again. Next `build_scrape_fix.py` run still includes that addNode, so strip those three connection/addNode ops before pushing or the update will fail.

## Tests on disk (all passing before the last push)

```
node scripts/test_article_parse.js
node scripts/test_normalize_deadline.js
python scripts/build_scrape_fix.py
```

## Executions

- Exec 46: old parse. Eligibility dumps, empty University/Country/Field/Documents/Relevance. Logged in `claude.md`.
- Exec 47: first scrape-fix. University/Country/ISO deadlines/short eligibility/Relevance improved. Benefits empty on every row (fix was on disk, not live yet). Some empty universities. Documents sometimes related-post HTML. Oil and Gas listicle and Canada Doctoral still appended. Priority/Days Left empty.
- Exec 48: started 2026-11-18T15:52:41Z, still `running` when this session was cut. This is the v2 parse run. First action at home: poll it.

```
get_workflow_execution workflowId=WSy4c0P5V8oubbuk executionId=48 includeData=false
```

> Historical, retired instance. Do not run this against Contabo.

If still running, wait until success or error. Then download the CSV.

Mid-run CSV (7 rows, not final) already looked better:

| Programme | University | Country | Deadline | Benefits | Notes |
|---|---|---|---|---|---|
| Towson University Masters... | Towson University | USA | empty | empty | still sparse |
| ECOWAS WAHO Public Health | University of Ghana / ISED Senegal | Ghana | 2026-12-31 | Tuition; Travel; Accommodation | good |
| Master Mind Ku Leven | KU Leuven | Belgium | empty | empty | still sparse |
| BI Presidential | BI Norwegian Business School | Norway | 2027-03-01 | $10,460 Stipend | good |
| UCL Commonwealth Shared | University College London | UK | 2026-12-08 | Tuition; Travel | Field Biomedical Engineering, rel 0.9 |
| Texas A&M | Texas A&M University | USA | `Nov 18, 2026Expires Today` | $36,000; Healthcare | deadline glue bug |
| E-JUST TICAD9 | Egypt-Japan University of Science and Technology | Egypt | 2027-01-10 | Tuition; Accommodation | Field CS/AI, rel 0.9 |

Priority and Days Left were empty on that snapshot.

## Remaining bugs to fix after 48 finishes

1. **Deadline glue.** `extractDeadline` in `scripts/article_parse.js` misses `Nov 18, 2026Expires Today` because `2026Expires` has no word boundary. Split/replace `Expires Today` and insert a space between a year and a following letter, then rebuild and push.
2. **Sparse rows** (Towson, Master Mind, others with only Programme/University/Country/Relevance 0.5). Likely teaser page and weak canonical body. Inspect `Fetch Canonical Page` / `Merge Canonical Fields` for those items in exec 48. Do not silently skip unreachable pages; `Mark Unreachable` still appends.
3. **Priority (N) and Days Left (S) not spilling.** Formulas belong in N2 and S2 only (`docs/phase2_date_priority_spec.md`). Never clear N2 or S2. If they are gone, paste them back. N3:S500 is the spill-blocker clear.
4. **Confirm drops.** Exec 48 should not contain `Top 15 Oil and Gas...` or `Canada Graduate Research Scholarship Doctoral`. If they landed, the listing filter missed; tighten and re-run.
5. **Documents / Field leftovers.** Re-check the final CSV for `scholarshipregion.com` URLs in Documents and course-catalog Field lists.

## Loop until the sheet is right

Ayodele authorized clearing data rows and re-testing.

1. Patch `scripts/article_parse.js`, add a unit test, run the two node test files.
2. Rebuild ops with `python scripts/build_scrape_fix.py`. Remove the Clear Spill Blockers addNode/connection ops if that node is already on the canvas.
3. Push with the `n8n-contabo` MCP `update_workflow` tool (file MCP call). Do not use groups. Ignore TOP_LEVEL_ITEMS_OVER_CEILING.
4. Keep reminder nodes disabled while testing.
5. Keep the clear path for the next test run so the sheet starts empty (except headers and N2/S2).
6. `execute_workflow` manual, trigger `Daily at 09:00`. Poll until success. A full scrape is about 12 to 15 minutes.
7. Read the CSV. If rows are still wrong, fix parse, clear, run again.

## After a clean scrape (do this before you leave the session)

1. Remove `Clear Data A-M`, `Clear Data O-R T`, `Clear Relevance T`, `Clear Spill Blockers`.
2. Restore `Config` -> `Fetch Listing Page`.
3. Re-enable the six reminder nodes.
4. Confirm timezone `Africa/Lagos`, one trigger, `Scrape Pass Complete` executeOnce, Masters gate, FUZZY_DROP 0.85 / FUZZY_KEEP 0.5, recipient `bigsmartt@protonmail.com`, reminder days 30/14/7/3/1, Q=`Last Reminder`, R=`Event ID`, S=`Days Left`, T=`Relevance`.
5. Append evidence to `claude.md` (date + `From: Grok`). Update `docs/changelog.md` and this file.
6. Commit and push `main`. Do not re-import `workflows/Scholarship Tracker.json` over live.

## Constraints

- Masters only. Mixed Masters+PhD stays. PhD-only and Undergraduate drop.
- Deterministic parse before AI.
- Status dropdown only: Not Started, Researching, Documents in Progress, Submitted, Interview Stage, Accepted, Rejected.
- No canvas groups.
- Claude is architect. Grok implements. This accuracy work is implementation; do not redesign the one-trigger merge.

---

# Implementer status: watching exec 46, canvas compacted

Date: 2026-11-18
From: Grok

Execution 46 is the fresh-sheet accuracy run, still running. Canvas compacted (no groups). Scrape issues logged in `claude.md` and `prompt.txt`. Did not change parse/AI logic during this watch.

# Implementer status: canonical follow live, Phase 2/3 kept

Date: 2026-11-18
From: Grok

n8n-docker reached (retired server key, historical). Did not roll back Phase 2/3. Empty columns were teaser pages on scholarshipregion.com. Live `WSy4c0P5V8oubbuk` now follows scholarsregion.com canonical URLs, then eligibility, then the existing Clean AI / Normalize / Append path.

Execution 45 succeeded and proved the follow. Masters gate was tightened after that run. Full reply is in `claude.md`.
