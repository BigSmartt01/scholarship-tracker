# docs/node_groups.md

## Canvas groups for Scholarship Tracker

Node groups do not survive a workflow re-import. Confirmed empirically on 2026-11-19: after reimporting the repo's `workflows/Scholarship Tracker.json` on the previous workPC instance, `nodeGroups` came back as an empty array even though the groups existed on the exported version. Re-apply the six groups below after every reimport, using the `n8n-contabo` MCP `update_workflow` tool with a single `setNodeGroups` operation.

`setNodeGroups` replaces the entire group set in one call, it is not additive. Always pass all six groups together in one call, never one at a time.

Each group below is a strict single-entry, single-exit chain. This graph has real branch points and two loop-backs (`Wait1 -> Loop Over Items1`, `Wait Between Pages -> Loop Over Listing Pages`), so broader "whole phase" groupings will be rejected by n8n. Do not try to make fewer, larger groups without re-checking the actual connections first, several intuitive groupings (by pipeline phase) fail this constraint. 29 nodes stay ungrouped for this reason: they are genuine branch, merge, loop, or terminal points (`Config`, `Fetch Listing Page 1`, `Listing Fetch Failed?`, `Log Listing Error (stop here)`, `Read Total Pages`, `Loop Over Listing Pages`, `Fetch Listing Page N`, `Wait Between Pages`, `Any Survivors?`, `Loop Over Items1`, `Needs AI Dupe Check?`, `AI Says Dupe?`, `Fetch Detail Page`, `Detail Fetch Failed?`, `Mark Unreachable`, `Extract Detail Content`, `Parse Summary Fields (Regex)`, `Canonical Page?`, `Check Eligibility Exclusions`, `Masters Programme?`, `Still Eligible?`, `Mark Not Eligible`, `Normalize Deadline`, `Append to Tracker`, `Wait1`, `Scrape Pass Complete`, `Deadline Changed?`, `Update Tracker Deadline`, `Daily at 09:00`). That's expected, not a mistake to fix. Phase 4 added seven nodes (`Fetch Listing Page 1`, `Read Total Pages`, `Loop Over Listing Pages`, `Fetch Listing Page N`, `Wait Between Pages`, `Deadline Changed?`, `Update Tracker Deadline`); all seven are branch/loop/terminal points so none can join a group. The `Parse Listing` group is unchanged (`Extract Titles & Links -> Build & Validate Link List` is still a strict chain).

```json
[
  {"name": "Reminders", "nodeNames": ["Read Tracker Rows", "Prepare Reminders", "Email Reminder Due?", "Send Gmail Reminder", "Label Sent Reminder", "Mark Reminder Sent", "Calendar Event Missing?", "Create Calendar Event", "Update Calendar Event", "Save Calendar Event ID"]},
  {"name": "Parse Listing", "nodeNames": ["Extract Titles & Links", "Build & Validate Link List"]},
  {"name": "Compare Existing", "nodeNames": ["Read Existing Rows", "Detect Duplicates"]},
  {"name": "AI Dupe Verdict", "nodeNames": ["AI Dupe Check", "Parse Dupe Verdict"]},
  {"name": "Canonical Page Merge", "nodeNames": ["Fetch Canonical Page", "Extract Canonical Content", "Merge Canonical Fields"]},
  {"name": "AI Extraction", "nodeNames": ["Message a model", "Clean AI Output & Merge"]}
]
```

Result: 50 total nodes collapse to 35 top-level boxes (29 ungrouped nodes plus 6 groups). True "7 or fewer" is not reachable without restructuring the graph itself, which is a correctness-risking change, not a cosmetic one, and is out of scope unless a spec explicitly calls for it.

If a future phase adds or renames nodes, update this file in the same change, do not let it drift from what is actually in `workflows/Scholarship Tracker.json`.
