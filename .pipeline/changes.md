# Pipeline changes: Phase 2 Normalize Deadline + Phase 3 Relevance

## Post-build fixes (found in Step 1 testing, execution 38)

Ayodele reported empty University/Country/Field/Benefits/Documents columns, mixed Deadline formats, blank Relevance, and `| Fully Funded` in Programme. Execution forensics (29 AI runs, 29 appends):

1. Empty columns were the AI returning nulls for thin listing input, not a pipeline regression. The old filled columns came from the earlier batch of listings.
2. Deadlines were NOT a Normalize bug: Normalize emitted ISO for 21 of 29, 7 empty, 1 passthrough (`Varies by Institution`). No action taken; mixed formats in the sheet predate or bypass verification still open.
3. Blank Relevance was real and mine. `Message a model` sent the system prompt with `role: "assistant"` (the pre-existing n8n warning). The model half-followed instructions: 28 of 29 answers returned no CareerRelevance, thin fields. Fixed: first message role is now `system` (same pattern as the Clean Energy workflow). The one compliant run (run13) returned `CareerRelevance: 0.5` plus Country and University, proving the role was the blocker. `AI Dupe Check` keeps its pre-existing role warning, separate node, untouched.
4. `| Fully Funded` / `(Fully Funded)` suffixes come from the AI echoing listing titles verbatim; old `tidy()` never stripped them. Fixed: `Clean AI Output & Merge` now strips a trailing `| Fully Funded`, `| Full Scholarship`, `(Fully Funded)`, or `(Full Scholarship)` from Programme. Offline tests still 8/8.

## Empty-sheet stall fix (found during Step 1 testing)

Ayodele cleared the sheet for a fresh start. The execute then stopped successfully at `Read Existing Rows` with no output: a Sheets read with zero rows emits zero items, so `Detect Duplicates` (downstream Code node) never ran and the scrape chain ended silently. Fix: `alwaysOutputData: true` on `Read Existing Rows`, so it emits one empty item and `Detect Duplicates` compares candidates against zero existing rows (all survive as new). Applied live and mirrored to the repo file. After this, delete any leftover `[empty]` row if one appears in the sheet.

## What changed (live workflow `WSy4c0P5V8oubbuk`, 39 -> 40 nodes)

Phase 2 Part A, per `docs/phase2_date_priority_spec.md`:
1. New Code node `Normalize Deadline` (n8n-nodes-base.code v2, [5296, 560]) with the exact `isoDate()` parser from `Prepare Reminders`.
2. Removed edges `Clean AI Output & Merge` -> `Append to Tracker`, `Mark Unreachable` -> `Append to Tracker`, `Mark Not Eligible` -> `Append to Tracker`.
3. Added edges from those three feeders into `Normalize Deadline`, plus `Normalize Deadline` -> `Append to Tracker`. `Append to Tracker` -> `Wait1` untouched. `Append to Tracker` Deadline mapping unchanged (`={{ $json.Deadline }}`).

Phase 3, per `docs/phase3_relevance_spec.md`:
4. `Message a model`: system prompt gains the CareerRelevance instruction (spec text, appended after the JSON-only sentence). User message field list gains `CareerRelevance`. modelId `claude-haiku-4.5` and live Anthropic credential untouched.
5. `Clean AI Output & Merge`: `fallback()` gains `Relevance: null,`; after the Priority clamp gains the two-line `relevanceNum`/`parsed.Relevance` clamp (spec text). One cosmetic note: the live push decodes ` ` to the literal char in `tidy()`; the regex is identical, zero behavior change.
6. `Append to Tracker`: column value and schema gain `Relevance` (`={{ $json.Relevance }}`, string, not a match column). Sheet config (documentId, gid=0, options) and live Sheets credential untouched. Columns Q (`Last Reminder`) and R (`Event ID`) untouched.

Masters gate, duplicate thresholds, Link / Link URL, Status values, recipient, reminder days untouched. Pushed as four sequential atomic batches (wiring, Clean AI code, prompt, Append mapping); each intermediate state was a functional graph.

## Where it lives

- Live: `WSy4c0P5V8oubbuk`, unpublished, 40 nodes, timezone `Africa/Lagos`.
- Repo: `workflows/Scholarship Tracker.json` (40 nodes) mirrors live content; repo placeholder credentials kept (`ayosmart Sheet`, `BrewKeg - Claude`). Do not re-import the JSON over the live workflow.
- Specs: `docs/phase2_date_priority_spec.md`, `docs/phase3_relevance_spec.md`.

## Checks

Live graph re-fetched after the final push and verified: all three feeders route through `Normalize Deadline` into `Append to Tracker`; `Append` carries the Relevance mapping and schema entry; `Message a model` carries the CareerRelevance instruction in both messages; `Clean AI` carries the clamp and the null fallback. Two pre-existing n8n warnings unchanged (`Create Calendar Event` allday, `AI Dupe Check` role). New canvas-density advisory appeared (40 ungrouped boxes); cosmetic only, no grouping changed.

Phase 2 acceptance checks 1-3 and Phase 3 checks 1-4 need live Execute runs and are held per the specs until Phase 1 acceptance checks are confirmed. Those runs send real Gmail and write calendar events.

## What Ayodele does next

Run the Phase 1 acceptance executes from `Daily at 09:00` (normal scrape, bad listing URL, zero-survivor listing). Then run the Phase 2/3 acceptance scrapes: confirm new rows land with ISO deadlines and blank-when-unparseable Relevance, and that nothing is dropped on relevance.
