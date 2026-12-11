# docs/node_groups.md

## Canvas groups for the live Scholarships folder (OIS)

Updated 2026-12-11 from a read-only pull of the four published workflows in the `Scholarships` folder under `Opportunity_Intelligence_System` on Contabo. These groups are exactly what live has at this date; the repo exports in `workflows/ois_scholarships_*.json` carry the same `nodeGroups` payloads.

Resolve workflows by name, never by hardcoded ID. Node groups do not survive a re-import, so after any re-import re-apply the groups of the affected workflow with one `setNodeGroups` operation per workflow (it replaces the whole group set, not additive).

### OIS Scholarships - 1. Discovery & Enrichment (37 nodes, 9 groups)

```json
[{"name":"Tier 0: Config & Listing Discovery","nodeNames":["Init Discovery Config","Load Known Scholarships","Fetch Listing Page 1","Parse Page 1 & Plan Pages"]},{"name":"Tier 2: Crawl4AI Local Fallback","nodeNames":["Fetch via Crawl4AI Local (Tier 2)","Merge Crawl4AI & Official Links"]},{"name":"Tier 3: Gemini Free Enrichment","nodeNames":["Enrich Ambiguous (Tier 3 Gemini Free)","Gemini Flash-Lite (Free Tier)","Scholarship Output Parser","Validate & Merge Tier 3 Output"]},{"name":"Persist Accepted to DB & Sheet","nodeNames":["Prepare Accepted Payload","Upsert Accepted to OIS Table","Upsert Row to Sheet1"]},{"name":"Cache Rejected Silently","nodeNames":["Track Rejected Metric","Cache Rejected in OIS Table"]},{"name":"Run Telemetry","nodeNames":["Summarize Discovery Run","Log Discovery Telemetry"]},{"name":"Paginate Listing Pages 2..N","nodeNames":["Loop Listing Pages","Fetch Listing Page N","Collect Page N Cards","Throttle Page Fetch"]},{"name":"Sync Changed Deadlines","nodeNames":["Update Deadline in OIS Table","Update Deadline in Sheet1"]},{"name":"Tier 1: HTTP & RSC/DOM Parse","nodeNames":["Fetch Detail Page (Tier 1 HTTP)","Parse Detail & Official URL (Tier 1)"]}]
```

### OIS Scholarships - 2. Reminders, Calendar & Archival (36 nodes, 5 groups)

```json
[{"name":"Stage 1: Load & Reconcile State","nodeNames":["Read Active Sheet1 Rows","Read OIS Scholarships Table","Reconcile State & Plan Stages"]},{"name":"Stage 2: Safe Archival (Desc Order)","nodeNames":["Loop Archive Rows","Append Row to Archived Tab","Delete Archived Row from Sheet1","Mark Archived in OIS Table"]},{"name":"Stage 3: Hash-Gated Calendar Sync","nodeNames":["Loop Calendar Ops","Create vs Update Event?","Create Calendar Event","Update Calendar Event","Check Calendar Save Result","Calendar Event Saved?","Save Event ID to Sheet1","Save Calendar Hash to Table"]},{"name":"Stage 4: Dual-Channel Reminders","nodeNames":["Prepare Consolidated Gmail Digest","Send Personal Gmail Reminder","Emit AtlasBot Reminder Cards","Loop Due Reminders","Send AtlasBot Reminder","Stamp Last Reminder in Sheet1","Stamp Reminder Tier in Table"]},{"name":"Stage 5: Telemetry","nodeNames":["Build Sync Summary","Log Sync Telemetry"]}]
```

### OIS Scholarships - 3. Daily Orchestrator (14 nodes, 2 groups)

```json
[{"name":"Fault-Isolated Pipeline Execution","nodeNames":["Init Daily Run","Run WF-1 Discovery","Isolate WF-1 Result","Run WF-2 Sync & Reminders","Capture WF-2 Result"]},{"name":"Observability Rollup, Brief & Fan-Out","nodeNames":["Load OIS Scholarships Snapshot","Compile Rollup & Morning Digest","Log Orchestrator Rollup","Send AtlasBot Morning Digest","Run Multi-Tenant Fan-Out (Scholarships)"]}]
```

### OIS Scholarships - 4. Document Drafting (40 nodes, 4 groups)

```json
[{"name":"Stage 0: Load Tenant, Catalog & Idempotency Gate","nodeNames":["Normalize Draft Request","Load OIS Tenants","Load OIS Scholarships","Load OIS Drafts Ledger","Resolve Context & Idempotency Gate"]},{"name":"Branch A: Approved Doc -> PDF Export","nodeNames":["Export Approved Doc to PDF","Upload PDF to Scholarship Folder","Format PDF Export Confirmation","Mark Draft PDF Exported","Send PDF Ready Card"]},{"name":"Branch B: Academic Rubric + Sonnet Prose + QA","nodeNames":["Read Tenant Qualification Bank","Fetch Official Portal Context ($0)","Build Academic Rubric & Anti-Hallucination Prompt","Draft Academic Prose (Claude Sonnet)","Academic QA & Anti-Hallucination Check ($0)"]},{"name":"Branch C: Drive Folder, Google Doc & Atlas Delivery","nodeNames":["Prepare Doc Write Payload","Write Academic Draft to Google Doc","Build Draft Ledger & Atlas Card","Upsert Draft in ois_drafts","Log Drafting Telemetry","Send Draft Ready Card (AtlasBot)"]}]
```

If a future phase adds, renames, or rewires nodes in any of the four workflows, update the matching block here and the repo export in the same change.

## Legacy: Scholarship Tracker (no live counterpart)

The old single "Scholarship Tracker" workflow is gone from live. Its export stays in the repo as `workflows/Scholarship Tracker.json` and its former nine groups were:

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