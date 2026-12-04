# docs/node_groups.md

## Canvas groups for Scholarship Tracker

Updated 2026-12-04, after the overdue-deletion feature plus the calendar-error-guard fix took the workflow from 50 to 54 nodes (workflow id changes per instance as always, currently `fj0guMs9LEX3ES51` on Contabo).

Node groups do not survive a workflow re-import. Confirmed three times now. Re-apply the nine groups below after every reimport, using the n8n MCP `update_workflow` tool with a single `setNodeGroups` operation, all nine together in one call (it replaces the whole group set, not additive).

Each group is a strict single-entry, single-exit chain. Do not try to make fewer, larger groups without checking the actual connections first.

```json
[
  {"name": "Email Reminder", "nodeNames": ["Email Reminder Due?", "Send Gmail Reminder", "Label Sent Reminder", "Mark Reminder Sent"]},
  {"name": "Overdue Cleanup", "nodeNames": ["Identify Overdue Rows", "Delete Overdue Row"]},
  {"name": "Calendar Event Save", "nodeNames": ["Calendar Event Saved?", "Save Calendar Event ID"]},
  {"name": "Parse Listing", "nodeNames": ["Extract Titles & Links", "Build & Validate Link List"]},
  {"name": "Compare Existing", "nodeNames": ["Read Existing Rows", "Detect Duplicates"]},
  {"name": "AI Dupe Verdict", "nodeNames": ["AI Dupe Check", "Parse Dupe Verdict"]},
  {"name": "Canonical Page Merge", "nodeNames": ["Fetch Canonical Page", "Extract Canonical Content", "Merge Canonical Fields"]},
  {"name": "AI Extraction", "nodeNames": ["Message a model", "Clean AI Output & Merge"]},
  {"name": "Fetch Next Page", "nodeNames": ["Fetch Listing Page N", "Wait Between Pages"]}
]
```

New since the 50-node build: `Overdue Cleanup` (`Identify Overdue Rows` -> `Delete Overdue Row`, single entry from the reminder branch, single exit), and `Calendar Event Save` (`Calendar Event Saved?` -> `Save Calendar Event ID`). The old 10-node `Reminders` group had to be split: `Calendar Event Saved?` adds a second exit inside it, so it failed the single-exit rule. It is now `Email Reminder` (4 nodes) plus `Calendar Event Save` (2 nodes).

Still correctly ungrouped (30 nodes), genuine branch or merge points, do not try to group them without re-checking connections: `Daily at 09:07`, `Read Tracker Rows`, `Prepare Reminders`, `Config`, `Listing Fetch Failed?`, `Log Listing Error (stop here)`, `Fetch Listing Page 1`, `Read Total Pages`, `Loop Over Listing Pages`, `Any Survivors?`, `Loop Over Items1`, `Needs AI Dupe Check?`, `AI Says Dupe?`, `Fetch Detail Page`, `Detail Fetch Failed?`, `Mark Unreachable`, `Extract Detail Content`, `Parse Summary Fields (Regex)`, `Canonical Page?`, `Check Eligibility Exclusions`, `Masters Programme?`, `Still Eligible?`, `Mark Not Eligible`, `Normalize Deadline`, `Deadline Changed?`, `Update Tracker Deadline`, `Append to Tracker`, `Wait1`, `Scrape Pass Complete`, `Calendar Event Missing?`, `Create Calendar Event`, `Update Calendar Event` (last three are branch entry, fan-in and fan-out of `Calendar Event Saved?`).

Result: 54 total nodes collapse to 42 top-level boxes. Still over the "aim for 7" ceiling, same reason as before, this graph has real branches and loop-backs that resist broad grouping. Not worth restructuring the graph itself just to hit a cosmetic number.

If a future phase adds or renames nodes, update this file in the same change.
