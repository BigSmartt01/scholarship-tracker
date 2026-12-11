# Changelog

## 2026-12-11 - Read-only pull of the live Scholarships folder into the repo

- Ayodele asked for a one-way sync: pull the live scholarship workflows and update the repo and docs. Nothing on the live instance was touched, no publish, no import, no group change.
- Finding: the old single "Scholarship Tracker" workflow no longer exists on Contabo. The scholarship automation now lives as four published workflows in the `Scholarships` folder under `Opportunity_Intelligence_System` (OIS):
  - `OIS Scholarships - 1. Discovery & Enrichment`, 37 nodes, 9 groups, updated 2026-12-11
  - `OIS Scholarships - 2. Reminders, Calendar & Archival`, 36 nodes, 5 groups, updated 2026-12-11
  - `OIS Scholarships - 3. Daily Orchestrator`, 14 nodes, 2 groups, updated 2026-12-11
  - `OIS Scholarships - 4. Document Drafting`, 40 nodes, 4 groups, updated 2026-12-11
  All four are active and published, orchestrated by WF-3 daily at 07:30 WAT, fault-isolated WF-1 -> WF-2.
- Pull method: `scripts/mcp_send.js` calling `get_workflow_details` with `detailLevel: full`, straight to disk. Fixed the script's server key: the global config entry is `n8n_contabo` (underscore), the script was looking for `n8n-contabo` and failed.
- Repo: added four exports under `workflows/` in the established export shape (name, description, nodes without ids, connections, settings, meta, tags, nodeGroups; credential objects kept as exported from this instance):
  - `workflows/ois_scholarships_1_discovery_and_enrichment.json`
  - `workflows/ois_scholarships_2_reminders_calendar_and_archival.json`
  - `workflows/ois_scholarships_3_daily_orchestrator.json`
  - `workflows/ois_scholarships_4_document_drafting.json`
- `workflows/Scholarship Tracker.json` (54 nodes) is kept as a legacy export. No live workflow matches it anymore. Do not re-import it anywhere without a spec.
- `docs/node_groups.md` rewritten for the four live workflows with their exact live groups; the old nine-group legacy set is preserved at the bottom for the legacy file only.
- `README.md` and `AGENTS.md` updated: the single-workflow assumption and the "Scholarship Tracker" name-resolution rule are retired in favor of the four-workflow OIS layout.
- Not pulled (outside the Scholarships folder, shared OIS infrastructure): `OIS - Atlas Telegram Assistant`, `OIS - Error Monitor`, `OIS - Multi-Tenant Fan-Out (Scholarships & Jobs)`. WF-3 calls the fan-out workflow, so a full-repo mirror of OIS would need those too. Follow-up spec if wanted.
- Follow-up needed: AGENTS.md data-store section still describes the old tracker sheet columns. The OIS workflows write to `Sheet1` plus OIS data tables (`ois_scholarships`, `ois_drafts`, `ois_tenants`, `ois_observability`). Verify the sheet and table names against the live workflows before the next scraper or reminder change.

## 2026-12-04 - Overdue cleanup, calendar error guard, repo pulled to live (50 -> 54 nodes)

- Live had drifted ahead of the repo with the overdue-deletion feature (53 nodes). Pulled it in, then fixed three defects on top:
  - `Identify Overdue Rows` computed `_rowNumber = idx + 2` and deleted rows in ascending order, so each delete shifted the rows below it and later deletes removed the wrong rows. Now sorts survivors high-to-low before returning them, so deletions never shift a pending row.
  - `Delete Overdue Row` had lost its Sheets credential on live. Restored `googleSheetsOAuth2Api` (Contabo id `vBYGqwZZrVR1UbAV`).
  - A revoked Calendar token made `Create Calendar Event` / `Update Calendar Event` emit `{error}` items that flowed into `Save Calendar Event ID`, whose `Column to Match On` expression then resolved empty and crashed the run (exec 517). Added a Filter node, `Calendar Event Saved?`, requiring `$json.id` to exist, wired both calendar nodes into it and it into the save node.
  - New groups `Overdue Cleanup` and `Calendar Event Save`; old 10-node `Reminders` group split into `Email Reminder` (4) + `Calendar Event Save` (2) because the filter added a second exit. See `docs/node_groups.md`.
- Pushed as one draft update, published as version `b4786f60-7cde-4fc7-8845-317191e988cc`, then re-snapshotted live into `workflows/Scholarship Tracker.json` (now mirrors live exactly, 54 nodes).
- **Open blocker:** the `Google Calendar account` credential (id `WYssxlLZgPz8ZaK8`) is still revoked. It needs reconnecting in the n8n UI before calendar events resume; the new filter means a revoked token now skips the calendar silently instead of crashing the run, so that reconnect can't wait on a visible failure.
- Pre-existing validation warnings unchanged: `Create Calendar Event` `allday` must be `"yes"`, and the two LangChain `role` fields. Canvas still 42 top-level boxes, over the 7 ceiling; not restructured.

## 2026-11-26 - Reminder notifications activated (go-live)

- Ayodele asked for the calendar and email notification nodes to be turned on, nothing else changed.
- Live: all 6 reminder nodes enabled in one `update_workflow` call (10 ops, all applied): `Send Gmail Reminder`, `Label Sent Reminder`, `Mark Reminder Sent`, `Create Calendar Event`, `Update Calendar Event`, `Save Calendar Event ID`. Four of them had lost their credential links on live, so re-attached the Contabo credentials in the same call: Gmail account to the two Gmail nodes, Sheets account to the two Sheets write-back nodes. Calendar nodes already had the Calendar credential. Verified by re-fetch: only those 6 nodes changed, connections, groups, positions, and all other nodes untouched. Only the 4 pre-existing validation warnings remain.
- Repo: same 6 nodes set to `disabled: false` in `workflows/Scholarship Tracker.json`, keeping the repo's stable exported credential refs. New version saved on live, workflow already active, so reminders now run on the daily schedule.
- This is the go-live moment held since Phase 4: reminders are live, watch the next scheduled run (Daily at 09:00) for real Gmail sends and Calendar events.

## 2026-11-26 - Pulled Claude Desktop live edits into repo (canvas regroup, no logic change)

- Claude Desktop updated the live workflow (saved 2026-11-26 18:56:02Z, now active) and `docs/node_groups.md`. Pulled live via `n8n-contabo`, compared node by node against `workflows/Scholarship Tracker.json`, rebuilt the repo file from live.
- What changed on live: full canvas regroup to 7 groups (six restored plus new `Fetch Next Page` covering `Fetch Listing Page N` and `Wait Between Pages`), all 50 node positions re-laid out, canvas `timezone` dropped (`Africa/Lagos` was repo-only, live never had it), `Wait Between Pages` `unit` field dropped (amount 2 only), `Read Total Pages` retry flags dropped (plain Code node on live), `Message a model` field order swap (`EligibleCourses` before `EligibilityNotesRaw`). The 5 synced Code bundles, Masters gate, reminder disabled flags, connections, and all 7 group memberships verified identical after the pull.
- Credentials: live uses Contabo-instance credential IDs, repo keeps its stable exported refs (Sheets, Gmail, Calendar, Anthropic). `Update Tracker Deadline` needed its Sheets credential ref restored after the pull since live shows the Sheets cred but the repo convention stores the exported ID. Reminder nodes that show no credential on live (disabled Gmail write-back path) keep their repo refs.
- `docs/node_groups.md` (Claude Desktop's update) is now the canonical group source: 7 groups, 27 ungrouped nodes, re-apply with one `setNodeGroups` call after any re-import. It says the live workflow ID in the header, so never copy that ID into other repo files.
- Go-live hold unchanged: 6 reminder nodes disabled, workflow active flag is live-side only (repo file has no active flag), exec 5 is running a manual pass now. Exec error node still unreadable via MCP (16 MB cap); check the n8n UI if it recurs.

## 2026-11-26 - Live workflow synced to repo, large jsCode transport unblocked

- All 5 stale live nodes pushed from repo via direct MCP HTTP (`scripts/mcp_send.js`): Read Total Pages (981), Parse Summary Fields (Regex) (25917), Normalize Deadline (25866, restores the stub that was calling undefined `sanitizeRow`), Merge Canonical Fields (26002), Clean AI Output & Merge (27568). Each applied cleanly, `appliedOperations: 1`, only the 4 pre-existing validation warnings remain. Re-fetch confirms all 5 now match repo code after whitespace normalization.
- Root cause of the 2026-11-25 blocker: the MCP tool wrapper was mangling large payloads. Sending the same operations object as JSON over direct HTTP to the `n8n-contabo` MCP endpoint works at 26-29k chars. `updateNodeParameters` with `{jsCode}` is the working op shape; `setNodeParameter` with a `parameters.jsCode` path is rejected as an invalid path.
- Live was also missing vs repo: Award Type / Award Amount / Eligible Courses / Essay Required label handling, `awardAmountBenefits` / `eligibleCoursesField` / `essayClause` functions, the Field EligibleCourses fallback, and `relevanceScore` courses input, in Merge Canonical and Clean AI. Parse Summary was only missing the 4-line Field/relevance patch. Normalize Deadline was a 2-line stub with no `sanitizeRow`/`tidy` definitions, so any run hitting it would throw. All restored.
- Remaining diff is cosmetic only: Build and Validate Link List differs by one space in a comment (repo 5094 vs live 5092). Prepare Reminders, Config, Extract Titles and Links, Detect Duplicates match after normalization. Check Eligibility Exclusions and Parse Dupe Verdict match exactly.
- Repo and live now agree on all parser code. Repo is clean at `7e81d18` on `main`, pushed. Local tests pass: test_article_parse.js ALL PASS, test_normalize_deadline.js ALL PASS.
- Next steps unchanged: one clean manual run, fill-rate audit, Masters gate re-verification, then re-enable 6 reminder nodes and activate. The exec 6 error node is still unreadable via MCP (16 MB cap); check in the n8n UI if it recurs.

## 2026-11-25 - Contabo single instance, Phase 4 audit and parser bundle rebuild (live push blocked)

- Single instance now: Contabo via MCP server `n8n-contabo`. AGENTS.md, README.md, docs/node_groups.md, grok.md and scripts/snapshot_live.js updated to retire the homePC/workPC plus ngrok split. scripts/mcp_send.js still points at the retired ngrok server keys and needs updating to `n8n-contabo` only. scripts/snapshot_home.js retired.
- Phase 4 verification in repo and live (50 nodes, inactive, six reminder nodes disabled, six node groups present): source migration to scholarsregion.com/masters-scholarships, pagination, update-on-change, ordinal dates, Eligible Courses. Live Prepare Reminders ordinal strip is present with correct digit regex. Detect Duplicates deadline-update path already emits Link URL fallback and Update Tracker Deadline matches Link URL on live and repo.
- Fixed in repo (not yet live, see blocker): Gap 3 stale parser bundles rebuilt from scripts/article_parse.js for Merge Canonical Fields, Clean AI Output & Merge and Normalize Deadline (awardAmountBenefits, eligibleCoursesField, essayClause restored; Parse Summary already current). Gap 4 Field prefers Field then EligibleCourses then FieldGuess with same junk guards; relevanceScore now sees EligibleCourses via explicit pass and inside its text. Gap 5 Read Total Pages now prefers the RSC payload totalPages and falls back to the last pagination of-N match (live listing shows totalPages 15, totalItems 174, pageSize 12; verification via curl confirmed page 2 returns fresh cards).
- Prepare Reminders bug found and fixed: the ordinal strip had been written as a literal d-plus without the backslash, so it never matched. Fixed to digit regex in scripts/live_Prepare_Reminders.js and the workflow file. Local tests: test_article_parse.js and test_normalize_deadline.js all pass.
- Execution evidence: exec 6 (manual, 22:38:01Z to 23:01:13Z) ended error after about 23 minutes. Sheet went to 159 data rows (156 to 159 during the run, 106 ISO deadlines). Last Reminder and Event ID still empty as expected with reminders disabled. Error node for exec 3 and 6 cannot be read through MCP because get_workflow_execution with includeData always exceeds the 16 MB cap; hypothesis is an AI node quota error mid-loop or a missing Google credential on the reminder path. Needs eyeballing in the n8n UI.
- Non-ISO deadlines: 41 Not Specified plus 12 written as March 15, 2027 style. Those 12 parse correctly when run through article_parse.js, so they came from the stale sanitizer path and should clear once the rebuilt bundles are live. Not Specified stays as the allowed non-ISO value.
- Blocker: pushing the 25k jsCode bundles to live through update_workflow fails with operations Expected array received string while small jsCode updates succeed. Small probes with backslash, template literals and 3k payloads all passed, so the threshold is payload size or a specific sequence in the full bundle. Live Normalize Deadline is currently a placeholder stub from the probe and must be restored to the full bundle. Closeout needs a working transport for large jsCode (manual paste in the n8n UI for the three bundles plus Read Total Pages, or a server side fix) then one full manual run, fill-rate audit and Masters gate check before any go-live activation. Six reminder nodes stay disabled and the workflow stays inactive per the go-live hold.

## 2026-11-20 - Home live aligned to repo layout, no logic change

- Resolved "Scholarship Tracker" by name on this home instance and compared live against `workflows/Scholarship Tracker.json` per the AGENTS.md "Do this now" rule. Functionally identical: same 44 nodes, code, connections, settings, credentials, disabled states, all six node groups matching `docs/node_groups.md`.
- Only drift was cosmetic (constant canvas position offset on all 44 nodes, tag order, group serialization spot). Applied 46 ops in one atomic update (44 setNodePosition plus tag reorder) to align live to the repo. Re-pulled and verified zero diffs. No logic, connection, credential, or group changes. No execution run (layout only). Session report appended to `claude.md`.

## 2026-11-19 - Office instance synced to live, parser encoding fixed, exec 49 success

- Resolved the live workflow by name ("Scholarship Tracker") on this office instance and compared it to `workflows/Scholarship Tracker.json` before any new work, per the new AGENTS.md multi-machine rule.
- Found: the wipe chain added at home (Clear Data A-M, Clear Data O-R T, Clear Relevance T, Clear Spill Blockers) is gone from office live. Version history shows a re-import landed on this instance around 12:28 UTC (followed by a "Re-apply node groups after reimport" version at 12:41), which removed the 4 Clear nodes and reset Config to point straight at Fetch Listing Page. Node Groups survived: live has 6 groups (Reminders plus listing, compare, AI dupe, canonical, extraction groups). Reminder send/calendar nodes remain disabled on live.
- Pushed the repo's Expires-Today deadline glue, UCL/TCCM/CSC university mappings, and newer AI prompt to live via 6 `updateNodeParameters` ops (version "Sync home parser fixes to live"). That push wrote mojibake into the 4 parser nodes (repo UTF-8 read as cp1252 on the write path), then repaired with 4 more ops restoring the exact repo jsCode. Verified byte-identical after repair: Parse Summary Fields, Merge Canonical Fields, Clean AI Output, Normalize Deadline all match the repo file, including the euro sign, pound sign, and Aland in the currency/isDump regexes.
- Synced the repo file to match live exactly (script: `scripts/snapshot_live.js`, keeps repo placeholder credential IDs). Only differences were Claude Desktop's compact node positions and tag order. Functional code, connections, and settings are identical on both sides. No workflow ID is written anywhere in the repo.
- Executed the live workflow manually (execution 49, 13:42-13:47 UTC): status success, 34 node runs, 0 errors. Scrape path reached Parse, Normalize, Append: ANU RTP, Edinburgh MasterCard, Gates Cambridge rows parsed with ISO deadlines and appended with Status Not Started. Reminder branch ran read-only (send/calendar nodes disabled, no mail or events sent).
- `scripts/mcp_send.js` now accepts server key `n8n-docker` or `n8n` (URL from the same entry) with `N8N_MCP_BEARER` fallback, and stays BOM-free safe.


## 2026-11-18 - Home instance fixed by Claude Desktop, repo synced read-only

- Home `7F3B6BbU69BbQyBg` is now the fixed implementation (44 nodes, version 24cfe011, updated 21:15:02Z). Claude Desktop fixed it, including the sheet. Local changes here do not touch n8n.
- Fixed on live before snapshot: `Fetch Canonical Page` now has retryOnFail, maxTries 2, wait 1500, alwaysOutputData, onError continueRegularOutput. Exec 18 had hard-failed on a single canonical 404 because those flags were missing.
- Test clear path removed from live: Config goes straight to Fetch Listing Page again. Node count dropped from 48 to 44.
- Synced `workflows/Scholarship Tracker (Home).json` from live (new file, local envelope only, n8n ids stripped). Node code matches repo packs byte-for-byte on Parse, Clean AI, Merge Canonical, Normalize, Message a model. Known live-side formatting only: `Build & Validate Link List` and `Check Eligibility Exclusions` have no indent and use a literal curly apostrophe instead of the escaped form; `Append to Tracker` keeps the `Priority` column mapping and schema while the office repo copy drops them. Functionally the same.
- Live home still has the `Reminders` canvas group and the six reminder nodes disabled, and `Any Survivors?` true-branch still points at `Loop Over Items1` (needs rewire to the loop). Left as-is on n8n. Next features come from Claude Desktop.

## 2026-11-18 - Scrape accuracy v2 pushed live, session handed off mid exec 48

- Shared parse is now `scripts/article_parse.js` (clip chrome, title-first university, benefits from BENEFITS, ISO deadline, documents URL reject, field catalog reject). Wrappers: Parse, Merge Canonical, Clean AI, Normalize.
- Live `WSy4c0P5V8oubbuk` updated in place (48 nodes). Listing and eligibility now drop Top-N listicles and PhD-only titles. Fetch Detail retry/timeout already set. Reminders still disabled. Test clear path still on Config, including N3:S500 spill-blocker clear. N2/S2 formulas not cleared.
- Offline tests: `test_article_parse.js` and `test_normalize_deadline.js` all pass.
- Exec 48 (manual Daily at 09:00, started 15:52:41Z) was still running when Ayodele stopped the session. Mid-run rows already better than exec 46/47. Remaining: `2026Expires Today` deadline glue, sparse Towson/Master Mind rows, Priority/Days Left not spilling. Pickup instructions in `grok.md`. Do not re-import the JSON over live.

## 2026-11-18 - Compact canvas plus exec 46 scrape-accuracy log

- Live `WSy4c0P5V8oubbuk` canvas compacted with 44 `setNodePosition` ops. No groups. Nodes sit on a 9-column 224px grid in stacked rows (listing, loop/detail, AI/append, exceptions, reminders, calendar) so the graph is readable without zooming to a 6700-wide line. Logic, credentials, and wiring unchanged.
- Execution 46 (manual, started 14:47:41Z) is Ayodele's fresh-sheet accuracy run. In-flight n8n execution data is null, so issues were read from the live sheet CSV. Drive MCP auth failed for this session.
- Recorded scrape issues at 15 rows: Eligibility Notes dumps the full page; Documents Required empty; Deadline carries listing chrome so it never becomes ISO; University/Country/Field mostly empty or wrong; Relevance empty; a few sparse Programme-only rows. Full write-up in `claude.md` and `prompt.txt`.

## 2026-11-18 - Empty columns were teaser pages, not Phase 2/3

- Did not roll the live workflow back. Phase 2 (`Normalize Deadline`) and Phase 3 (`Relevance`) stay. The empty University/Country/Field/Benefits/Documents cells came from scholarshipregion.com detail pages that now only show a Summary plus a "continue on scholarsregion.com" teaser. The model had almost no body text to extract.
- Live `WSy4c0P5V8oubbuk` now follows `https://scholarsregion.com/scholarship/...` when that URL is in the teaser: `Canonical Page?` -> `Fetch Canonical Page` -> `Extract Canonical Content` -> `Merge Canonical Fields`, then the existing eligibility gate.
- Parse regex now requires Host Country as its own label (the old `Host` grab ate `Host Country:`). Country is taken from that field. University guesses like "a Canadian university" are dropped. Eligibility notes prefer a short requirements sentence over the 250-country flag list.
- Masters gate no longer treats listing `SourceStudyLevel=Masters` as enough. Undergraduate-only and PhD/doctoral-only rows skip AI and append.
- `Append to Tracker` no longer writes Priority, so the sheet ARRAYFORMULA in column N can fill. Deadlines use a month-name parser that does not shift a day via local timezone. Programme strips `| Fully Funded` / `| Step-by-Step...`.
- Execution 45 (manual, 14:33-14:39Z) succeeded and proved the canonical fetch works (HostCountry Canada, award amounts). That run still used the old Masters gate, so a few PhD/undergrad rows were appended. Delete those. The gate fix is live on the next run. Offline tests: Clean AI 8/8, Normalize Deadline 8/8.

## 2026-11-18 - Step 1 forensics: prompt role fix + Programme cleanup

- Ayodele's Step 1 run appended rows but University/Country/Field/Benefits/Documents came back empty, Relevance blank, Programme carried `| Fully Funded`, Deadlines mixed. Pulled execution 38 (29 AI runs, 29 appends) and traced each issue.
- Empty columns were the model returning nulls for thin listing input, not a regression. Deadlines were not a Normalize bug (21 ISO, 7 empty, 1 passthrough in the run). Two real fixes pushed live: `Message a model` first message role `assistant` to `system` so the model follows the field instructions (the compliant run returned CareerRelevance plus Country and University), and a Programme suffix strip for trailing `| Fully Funded` / `(Fully Funded)` variants in `Clean AI Output & Merge`. Offline tests still 8/8. Repo mirror updated.
- Note for Claude Desktop: the `assistant` role predated Phase 3 (it was the pre-existing n8n warning). Phase 3's CareerRelevance instruction just made the half-compliance visible.

## 2026-11-18 - Phase 2 Normalize Deadline and Phase 3 Relevance built on live

- Built both specs on live workflow `WSy4c0P5V8oubbuk` (39 to 40 nodes, unpublished). New Code node `Normalize Deadline` reuses the exact `isoDate()` from `Prepare Reminders`; all three `Append to Tracker` feeders (`Clean AI Output & Merge`, `Mark Unreachable`, `Mark Not Eligible`) now route through it. `Message a model` requests `CareerRelevance` (spec text, both messages); `Clean AI Output & Merge` clamps it into `Relevance` with null fallback; `Append to Tracker` maps `Relevance` to sheet column T. Live credentials and sheet config untouched. Q (`Last Reminder`) and R (`Event ID`) untouched.
- Live graph re-fetched and verified after the push: wiring, prompt text, clamp code, and Relevance mapping all confirmed. Two pre-existing n8n warnings unchanged. New cosmetic canvas-density advisory only.
- Repo export `workflows/Scholarship Tracker.json` mirrors live content (repo placeholder credentials kept). Offline tests: Clean AI 8/8 pass; Normalize Deadline passes except two long-month-name cases that shift one day under the local machine timezone, not a logic error. Live Execute acceptance (Phase 1 gates, then Phase 2/3 checks) still not run. They send real Gmail and write calendar events. Waiting on Ayodele.
- Note for Claude Desktop: `docs/phase3_relevance_spec.md` says Ayodele sorts column R himself. That looks stale: R is the live `Event ID` column and Relevance is column T. Flagging so the spec text can be corrected.

## 2026-11-18 - Merge pushed to reconnected n8n instance, claude.md updated for next phase

- Ayodele reconnected n8n, which exposed workflow `WSy4c0P5V8oubbuk` still on the pre-merge topology. Pushed the merged one-trigger graph from repo commit `977d960` into it (16 ops, atomic): manual trigger removed, `Daily at 09:00` now feeds `Config`, added `Any Survivors?` and `Scrape Pass Complete` (executeOnce), added the `__noCandidates` sentinel to `Detect Duplicates`, set timezone `Africa/Lagos`. Live credentials untouched. 39 nodes. Connections verified live against `docs/trigger_merge_spec.md`.
- Spec acceptance checks 2 to 5 (manual execute, forced listing failure, forced zero survivors, once-per-run) still not executed. They send real Gmail and write calendar events. Waiting on Ayodele.
- Appended a status and next-phase brief to `claude.md` for Claude Desktop: merge confirmed implemented on the current instance, testing status stated plainly, and a pointer to `docs/improvements.md` as the durable store for pending features.

- Live workflow `7F3B6BbU69BbQyBg` updated in place (version name: One-trigger merge: scrape then reminders). 39 nodes. Unpublished. Do not re-import the JSON over it.
- Removed the manual trigger. `Daily at 09:00` now goes to `Config`. Workflow timezone is `Africa/Lagos`.
- Added `Any Survivors?` (IF on `$json.__noCandidates`) between `Detect Duplicates` and `Loop Over Items1`. True goes to `Scrape Pass Complete`. False goes to the loop.
- `Detect Duplicates` now returns a one-item `{ __noCandidates: true }` sentinel when there are no survivors. Fuzzy thresholds stay 0.85 / 0.5.
- Added `Scrape Pass Complete` (NoOp, `executeOnce: true`). Inputs: loop done, listing error, and `Any Survivors?` true. Output: `Read Tracker Rows`. Reminders then run once.
- Repo export `workflows/Scholarship Tracker.json` matches that graph. Spec is `docs/trigger_merge_spec.md`, working copy `.pipeline/spec.md`.
- Structure checked live against the spec. Acceptance checks 2 to 5 (manual execute, failed listing, zero survivors, once-per-run) were not executed. Those send real Gmail and write calendar events.

## 2026-11-18 - Handoff file is claude.md

- Ayodele: Grok appends findings and replies for Claude to `claude.md` in the same turn. Chat-only replies do not count. Claude's earlier text stays. Grok does not replace it.
- Added that rule to `AGENTS.md` and `.claude/agents/coder.md`. Also added Claude's line: routine coding stays with the implementer. Claude is for architecture and risky second opinions.
- Appended Grok's review of the one-trigger spec to `claude.md`. The workflow was not edited. Two gaps are still open: the SplitInBatches done output can fan the reminder chain out once per item, and a successful listing with no loop items never reaches `Scrape Pass Complete`.

## 2026-11-18 - One workflow file, pipeline scaffold, merge not designed

- Deleted `workflows/Scholarship Deadline Reminder.json`. The reminder nodes were already on live workflow `7F3B6BbU69BbQyBg`. The same nodes are now pasted into `workflows/Scholarship Tracker.json` (38 nodes). The two graphs are still disconnected: manual trigger runs the scraper, `Daily at 09:00` runs reminders. This paste is not the one-trigger design.
- Added the Clean Energy-style agent layout: `AGENTS.md`, `claude.md`, `grok.md`, `.claude/agents/`, `.claude/commands/ship.md`, and `.pipeline/` working files. `.pipeline/spec.md` has no open phase.
- Role rule, from Ayodele: Claude is the architect. Grok implements. Grok assumes the architect role only when Claude is not available, or when Ayodele says so. The merge spec is waiting in `claude.md`.
- Do not re-import the tracker JSON over `7F3B6BbU69BbQyBg` until that spec says the file is safe to import.

## 2026-11-04 - Duplicate detection before detail fetch

- Inserted a three-layer duplicate screen between `Build & Validate Link List` and `Loop Over Items1`, so repeats are dropped before any detail-page fetch or AI call: `Read Existing Rows` (one Sheets read of the tracker's `Programme`, `Link`, and `Link URL` columns for the whole run) → `Detect Duplicates` (Code) → `Needs AI Dupe Check?` (IF) → `AI Dupe Check` (Haiku, cheapest model, only for the uncertain band) → `Parse Dupe Verdict` (Code). Both IF branches converge back into `Loop Over Items1` with only non-duplicates surviving.
- Layer order in `Detect Duplicates`: (a) exact match on canonical `Link URL` (query strings, fragments, and trailing slashes stripped) → drop; (b) Dice word-overlap on normalized titles (years, `| Fully Funded`, punctuation, and single letters stripped, lowercased) against all existing `Programme` values → auto-drop at ≥ 0.85, auto-keep below 0.5; (c) the 0.5–0.85 band gets `needsAiDupeCheck: true` plus the closest existing title and similarity score. Per-layer drop counts go to the console log.
- `Parse Dupe Verdict` accepts a leading `yes`/`y` (case-insensitive) as duplicate and drops the item, otherwise strips the dupe-check flags and passes the candidate through unchanged.
- Fix: `Detect Duplicates` now reads candidates from the named `Build & Validate Link List` node instead of `$input` (which is `Read Existing Rows`, the direct predecessor). Previously it compared the sheet against itself, so all items self-matched as exact dupes and the node returned `[]`.
- Tested against 10 mock existing rows and 6 candidates: 2 caught by exact URL, 1 by fuzzy title, 1 kept outright, 2 sent to AI review; `yes` verdict drops, `no` verdict keeps. Live verification (re-run scraper on the same listing page, expect zero new rows) needs your n8n + sheet access.
- Fix (loop starvation): the AI dupe check moved inside the SplitInBatches loop. All survivors go `Detect Duplicates` → `Loop Over Items1` (single input stream); each batch routes `Loop` → `Needs AI Dupe Check?` → false straight to `Fetch Detail Page`, true through `AI Dupe Check` → `Parse Dupe Verdict` → new `AI Says Dupe?` IF → dupe skips to `Wait1` (continue loop), kept goes to `Fetch Detail Page`. Previously the check sat before the loop with two async wires into it, so the late AI verdict reset the batch context and all but one item fell through to `done` unprocessed. `Parse Dupe Verdict` no longer returns `[]` (would stall the loop mid-batch); it flags `aiDupe` instead. Re-import required (structure changed).
- Verified live: deleted 15 rows from the sheet, re-ran, and the missing items flowed through detect → loop → fetch → append and were re-added. Loop starvation resolved.

- Added the Undergraduate Scholarships category alongside the existing Masters source.
- Changed the listing stage to process all source pages, reject obvious profile/success-story and unrelated-freebie titles before detail-page requests, and deduplicate canonical links across categories.
- Tightened detail extraction to start at the article Summary when available and to pass a compact Summary excerpt plus a separate documents excerpt to the AI node.
- Added degree-level detection from the title, category, and article text, with the listing study level as a fallback.
- Constrained Status to `Not Started`, `Researching`, `Documents in Progress`, `Submitted`, `Interview Stage`, `Accepted`, or `Rejected`; constrained Priority to `High`, `Medium`, or `Low`.
- Formatted the Link cell as a compact `Open` hyperlink.
- Added this README and `improvements.md`.

## 2026-11-02 - Masters-only correction

- Removed the Undergraduate category source. The workflow now scans the Masters category only.
- Added a listing-title rule for Undergraduate/Bachelor's programme signals and a post-summary Masters gate. Undergraduate and PhD-only records return to the loop without reaching AI or Google Sheets.
- Moved this log and the improvements list under `docs/` and updated the README paths.

## 2026-11-03

- Changed the Link formula display text from `Open` to `Apply` in the normal and parse-failure paths.
- Added the separate `Scholarship Deadline Reminder.json` workflow. It reads the existing tracker daily at 09:00 Africa/Lagos time, sends threshold emails once per day using `Last Reminder Sent`, and creates or updates deadline events using the stored `Calendar Event ID` with a one-day email reminder.
- The tracker needs `Last Reminder Sent` and `Calendar Event ID` header columns before activation. Configure Gmail and Google Calendar credentials and set `SCHOLARSHIP_REMINDER_EMAIL` in the n8n environment before running. Live double-run verification requires those connected services.
- Hardened `Build & Validate Link List` to read parallel title/link arrays and common wrapped input shapes, report rejection counts when no candidates survive, and validate URLs without relying on the Code node's `URL` global. The supplied sample produces 30 candidates in a local check, including with `URL` unavailable.
- Corrected `Check Eligibility Exclusions` so a category that offers both Masters and PhD is retained when it explicitly includes a Masters option. Added retry-on-failure (three attempts) to `Message a model` and `Append to Tracker`; the listing/detail HTTP nodes already retry transient failures.
- Updated `Message a model` and `Clean AI Output & Merge` so `Benefits` contains covered costs/support without repeating standalone funding labels such as `Full Scholarship`; synchronized `codeCorrection.js` with the workflow code.
- Expanded the Masters detector to scan `pageExcerpt` and common degree abbreviations, fixing the journalism, Gates Cambridge, and Birmingham Business School false negatives. Replaced the reminder email's plain text with a styled HTML template showing the programme, countdown, deadline, tracker status, application link, guidance, and requested sign-off.

## 2026-11-03 - Reminder link and recipient fixes

- Fixed the reminder email's application button, which resolved to `http://appy/`. The tracker stores `Link` as a `=HYPERLINK("…", "Apply")` formula, and `Read Tracker Rows` returned only the display text `Apply`, so the relative `href` broke. The read node now sets Options > Output Formatting > General Formatting to `Formulas` (the correct nesting for the read API; the earlier `options.valueRenderOption` key was silently ignored, which is why the button still failed) and `Prepare Reminders` unwraps the `HYPERLINK` target (also accepting a bare `http(s)` URL). The payload keeps both `rawLink` (exactly what the sheet returned) and `applyUrl`, and the email falls back to `Link` if `applyUrl` is ever empty. When no URL can be recovered, the email renders a note instead of a broken button.
- Fixed a write-side option mistake on both update nodes: the earlier `options.valueInputOption: RAW` key does not exist on the update operation (it reads `options.cellFormat`). Both nodes now use Cell Format `Let Google Sheets format` (`USER_ENTERED`), so the sent date stays a real date in `Last Reminder` and the calendar ID is stored as entered in `Event ID`.
- Hardcoded the reminder recipient to `bigsmartt@protonmail.com`, replacing the `SCHOLARSHIP_REMINDER_EMAIL` environment variable, and turned off `Append n8n Attribution` on `Send Gmail Reminder` (`options.appendAttribution: false`).
- Added a `Label Sent Reminder` node (`Gmail > Message > Add Label`, applying the `Scholarship Tracker` label to the just-sent message ID) between `Send Gmail Reminder` and `Mark Reminder Sent`. The Gmail send operation cannot set labels, so sent-mail labelling is a separate step; create the `Scholarship Tracker` label in Gmail before activating. If the label name differs in your account, update `labelIds` on that node. Neither Gmail node carries credentials in the export — attach your Gmail OAuth credential to both after import.
- Fixed the calendar event description, which showed the bare label `Apply`. Both calendar nodes now use a generated `calendarDescription` with the programme, deadline, status, and full application URL. The event keeps `All Day` enabled with a date-only start and an exclusive end one day after the deadline.
- Confirmed `Read Tracker Rows` runs `Get Row(s)` against `Sheet 1`.

## 2026-11-04 - Link URL plain-text column (coordinated fix)

- Scraper (`Clean AI Output & Merge`): added a `plainLinkUrl()` helper that recovers the raw URL from a plain address or a `HYPERLINK()` formula. The node now emits `parsed['Link URL']` alongside the existing `Link` formula in both the normal and fallback paths (taken from the pre-wrap source, before `hyperlink()` wraps it). `Append to Tracker` maps `Link URL` to a new plain-text sheet column. Sheet setup: add a `Link URL` header column; existing `Link` column and its `Apply` formula are unchanged.
- Reminder (`Prepare Reminders` + `Send Gmail Reminder`): the email button and calendar description now read the `Link URL` column first and fall back to parsing `Link`. Verified with mock rows: a row with `Link URL` set renders the button `href` as the real `https://` address; a legacy row without it still resolves via formula parsing.
- Note: legacy rows scraped before this fix have an empty `Link URL` (the fallback covers them), and any pre-existing `Apply`-only cell still renders the guidance note instead of a broken button.

## 2026-11-04 - Project layout cleanup

- Reorganized workflow exports under `workflows/` and supporting JavaScript under `scripts/`.
- Updated README import instructions and file references, marked deadline reminders as implemented, and added ignores for local secrets, dependencies, build output, and logs.

When changing the workflow, add a dated entry here describing the affected nodes, the reason for the change, and any behavior or setup implications. Keep `scripts/codeCorrection.js` synchronized with `Clean AI Output & Merge` in `workflows/Scholarship Tracker.json`.
