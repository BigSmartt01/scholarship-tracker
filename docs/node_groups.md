# docs/node_groups.md

## Canvas groups for Scholarship Tracker

Updated 2026-11-21, after the Phase 4 pagination/update-on-change build added 7 new nodes (50 total now, workflow id changes per instance as always, currently `fj0guMs9LEX3ES51` on Contabo).

Node groups do not survive a workflow re-import. Confirmed twice now. Re-apply the seven groups below after every reimport, using the n8n MCP `update_workflow` tool with a single `setNodeGroups` operation, all seven together in one call (it replaces the whole group set, not additive).

Each group is a strict single-entry, single-exit chain. Do not try to make fewer, larger groups without checking the actual connections first.

```json
[
  {"name": "Reminders", "nodeNames": ["Read Tracker Rows", "Prepare Reminders", "Email Reminder Due?", "Send Gmail Reminder", "Label Sent Reminder", "Mark Reminder Sent", "Calendar Event Missing?", "Create Calendar Event", "Update Calendar Event", "Save Calendar Event ID"]},
  {"name": "Parse Listing", "nodeNames": ["Extract Titles & Links", "Build & Validate Link List"]},
  {"name": "Compare Existing", "nodeNames": ["Read Existing Rows", "Detect Duplicates"]},
  {"name": "AI Dupe Verdict", "nodeNames": ["AI Dupe Check", "Parse Dupe Verdict"]},
  {"name": "Canonical Page Merge", "nodeNames": ["Fetch Canonical Page", "Extract Canonical Content", "Merge Canonical Fields"]},
  {"name": "AI Extraction", "nodeNames": ["Message a model", "Clean AI Output & Merge"]},
  {"name": "Fetch Next Page", "nodeNames": ["Fetch Listing Page N", "Wait Between Pages"]}
]
```

New since Phase 4: `Fetch Next Page`, the pagination loop's two linear nodes (single entry from `Loop Over Listing Pages` output 1, single loop-back exit to the same node).

Still correctly ungrouped (27 nodes), genuine branch or merge points, do not try to group them without re-checking connections: `Daily at 09:00`, `Config`, `Listing Fetch Failed?`, `Log Listing Error (stop here)`, `Fetch Listing Page 1`, `Read Total Pages`, `Loop Over Listing Pages`, `Any Survivors?`, `Loop Over Items1`, `Needs AI Dupe Check?`, `AI Says Dupe?`, `Fetch Detail Page`, `Detail Fetch Failed?`, `Mark Unreachable`, `Extract Detail Content`, `Parse Summary Fields (Regex)`, `Canonical Page?`, `Check Eligibility Exclusions`, `Masters Programme?`, `Still Eligible?`, `Mark Not Eligible`, `Normalize Deadline`, `Deadline Changed?`, `Update Tracker Deadline`, `Append to Tracker`, `Wait1`, `Scrape Pass Complete`.

Result: 50 total nodes collapse to 34 top-level boxes. Still over the "aim for 7" ceiling, same reason as before, this graph has real branches and loop-backs that resist broad grouping. Not worth restructuring the graph itself just to hit a cosmetic number.

If a future phase adds or renames nodes, update this file in the same change.
