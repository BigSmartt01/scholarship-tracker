# Scholarship Tracker Automation

> Live note (2026-12-11): the description below documents the legacy single-workflow design. The live system is the four OIS Scholarship workflows described under Project files and in `AGENTS.md`.

An n8n workflow that collects Masters-level scholarship opportunities from Scholarship Region, appends structured records to a Google Sheet, and reminds you before each deadline. Undergraduate programmes are excluded. One schedule trigger, `Daily at 09:00` Africa/Lagos, runs the scrape and then the reminders in the same execution.

## What it does

1. `Daily at 09:00` starts a scrape. When the scrape finishes, fails the listing fetch, or finds no new rows after dedup, `Scrape Pass Complete` runs the reminder pass once.
2. The `Config` code node emits the Masters category URL.
3. The listing scraper reads each post title and its actual link.
4. `Build & Validate Link List` accepts likely funding opportunities, rejects undergraduate titles, obvious success stories, student profiles, and unrelated freebies, and deduplicates canonical URLs.
5. The workflow fetches each remaining detail page and extracts the article's `SUMMARY` section, relevant scholarship fields, and a short documents excerpt.
6. A Masters-level gate drops non-Masters records before the AI node and spreadsheet append. The eligibility check also filters a small set of country restrictions. AI fills missing fields from compact article excerpts only.
7. The Google Sheets node appends the record. Status and Priority are constrained to the sheet's dropdown options, and the Link cell is written as a compact `Apply` hyperlink.

## Requirements

- An n8n instance with the Code, HTTP Request, HTML, Anthropic, Google Sheets, Gmail, and Google Calendar nodes.
- An Anthropic credential for `Message a model`.
- A Google Sheets OAuth credential for `Append to Tracker`.
- Access to the target spreadsheet configured in the workflow export.

The workflow exports contain credential references, not credential secrets. Re-select or map the credentials in your n8n instance after import. The target sheet should have headings matching the mapped fields: `Programme`, `University`, `Country`, `Field`, `Funding Type`, `Benefits`, `Degree Level`, `Eligibility Notes`, `Documents Required`, `Deadline`, `Status`, `Date Applied`, `Referees Contacted`, `Priority`, `Link`, and `Link URL` (add the `Link URL` header column if it does not exist yet).

## Import and configure

1. In n8n, import `workflows/Scholarship Tracker.json` from **Workflows > Import from File**.
2. Open `Message a model` and select your Anthropic credential.
3. Open `Append to Tracker` and select your Google Sheets credential. Confirm the spreadsheet and sheet tab are correct.
4. Review the Masters source URL in `Config` if the site changes its category path.
5. Run the workflow manually and review the resulting rows before activating any scheduled trigger.

## Filtering and AI input

The title filter requires a scholarship or similar funding term (scholarship, fellowship, bursary, studentship, grant, financial aid, tuition waiver/discount, or assistantship). It drops titles that indicate Undergraduate, Bachelor's, BSc, BA, or LLB study, plus recognizable profiles and success stories, CGPA/GPA articles, and unrelated Google/Gemini freebies before detail pages are fetched. After the article Summary is parsed, a second Masters-level gate skips Undergraduate, Bachelor's, and doctoral/PhD programmes by returning them to the loop without calling AI or appending them to the sheet.

The detail parser starts at the article's `SUMMARY` marker when present, caps the working window at 5,000 characters, and sends no more than 1,800 characters of Summary text plus a separate documents excerpt of up to 600 characters to AI. Extracted fields such as category, deadline, funding type, and degree-level guess are sent separately. This keeps repeated navigation text out of the model input while retaining the article context needed to fill missing fields.

The title rules are intentionally conservative. A new post format or an opportunity that omits the usual funding terms may be filtered out; review the candidate filter if the source site changes its wording.

## Project files

Live since 2026-12, the scholarship automation runs as four published workflows in the `Scholarships` folder under `Opportunity_Intelligence_System` (OIS) on Contabo, orchestrated daily by WF-3. The repo mirrors them read-only:

- `workflows/ois_scholarships_1_discovery_and_enrichment.json` - export of `OIS Scholarships - 1. Discovery & Enrichment`.
- `workflows/ois_scholarships_2_reminders_calendar_and_archival.json` - export of `OIS Scholarships - 2. Reminders, Calendar & Archival`.
- `workflows/ois_scholarships_3_daily_orchestrator.json` - export of `OIS Scholarships - 3. Daily Orchestrator`.
- `workflows/ois_scholarships_4_document_drafting.json` - export of `OIS Scholarships - 4. Document Drafting`.
- `workflows/Scholarship Tracker.json` - legacy export of the retired single-workflow design. No live counterpart; never re-import it.
- `scripts/snapshot_live.js` - refreshes a repo workflow export from a live JSON dump without touching n8n.
- `scripts/mcp_send.js` - byte-exact MCP sender; pulls live workflows to disk read-only (`get_workflow_details`, `detailLevel: full`).
- `docs/changelog.md` - dated record of workflow and documentation changes.
- `docs/improvements.md` - completed improvements and follow-up ideas that need additional credentials or live sheet access.
- `AGENTS.md` - project conventions, hard constraints, and the Claude / Grok role split.
- `claude.md` - architect mailbox. Claude writes decisions here.
- `grok.md` - implementer mailbox. Grok writes status here.
- `.claude/` - agent contracts and the `/ship` command.
- `.pipeline/` - working handoff for the current phase. Empty until a spec is accepted.

## Troubleshooting

- **Listing fetch fails:** Check that the n8n host can reach Scholarship Region and that the category paths remain live.
- **No rows appear:** Check the `Listing Fetch Failed?`, `Detail Fetch Failed?`, and `Still Eligible?` branches in the execution view.
- **AI fields are missing:** Confirm the Anthropic credential and inspect the extracted `pageExcerpt` and `DocumentsSnippet` on `Parse Summary Fields (Regex)`.
- **Google Sheets rejects a row:** Check the spreadsheet headings and the Status/Priority validation lists against the configured mappings.
- **A real scholarship is filtered out:** Inspect its title and adjust `OPPORTUNITY_TITLE` or `STORY_OR_NOISE` in `Build & Validate Link List`.

## Deadline reminders

Reminders run in the same execution as the scrape, after `Scrape Pass Complete`. Test a run by executing the `Daily at 09:00` node. That still sends real email and writes calendar events. The once-per-day and Event ID guards stay as they are.

Before activating, confirm the tracker has `Last Reminder` and `Event ID` columns, create a `Scholarship Tracker` label in Gmail, then select Gmail, Google Calendar, and Google Sheets credentials. Workflow timezone is `Africa/Lagos`. `Prepare Reminders` treats today as `Africa/Lagos` and sends reminders to `bigsmartt@protonmail.com` at 30, 14, 7, 3, and 1 days before each deadline, recording the send date in `Last Reminder`. After each send, `Label Sent Reminder` applies the `Scholarship Tracker` Gmail label to the sent message. `Send Gmail Reminder` has `Append n8n Attribution` turned off. Calendar events are maintained for every active row with a valid deadline; the saved `Event ID` makes later runs update the existing event instead of duplicating it.

The tracker writes `Link` as a `=HYPERLINK("…", "Apply")` formula for display, and `Link URL` as the same address in plain text. `Read Tracker Rows` sets Options > Output Formatting > General Formatting to `Formulas` (the read API has no direct `valueRenderOption` field; this is the nesting n8n expects). `Prepare Reminders` reads the URL from the `Link URL` column first and falls back to parsing the `Link` formula, accepting a bare `http(s)` address as a last resort. Rows are matched on `Programme` when writing back, because the `Link` cell never equals its plain URL. Write-back uses Cell Format `Let Google Sheets format` (`USER_ENTERED`) so dates stay as dates. If no URL can be recovered, the email shows a note instead of a broken button and the calendar description points back to the tracker.
