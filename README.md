# Scholarship Tracker Automation

An n8n workflow that collects Masters-level scholarship opportunities from Scholarship Region and appends structured records to a Google Sheet. Undergraduate programmes are excluded.

## What it does

1. A manual trigger starts a run.
2. The `Config` code node emits the Masters category URL.
3. The listing scraper reads each post title and its actual link.
4. `Build & Validate Link List` accepts likely funding opportunities, rejects undergraduate titles, obvious success stories, student profiles, and unrelated freebies, and deduplicates canonical URLs.
5. The workflow fetches each remaining detail page and extracts the article's `SUMMARY` section, relevant scholarship fields, and a short documents excerpt.
6. A Masters-level gate drops non-Masters records before the AI node and spreadsheet append. The eligibility check also filters a small set of country restrictions. AI fills missing fields from compact article excerpts only.
7. The Google Sheets node appends the record. Status and Priority are constrained to the sheet's dropdown options, and the Link cell is written as a compact `Apply` hyperlink.

## Requirements

- An n8n instance with the Code, HTTP Request, HTML, Anthropic, and Google Sheets nodes.
- An Anthropic credential for `Message a model`.
- A Google Sheets OAuth credential for `Append to Tracker`.
- Access to the target spreadsheet configured in the workflow export.

The workflow JSON does not include credentials. Attach your own credentials after import. The target sheet should have headings matching the mapped fields: `Programme`, `University`, `Country`, `Field`, `Funding Type`, `Benefits`, `Degree Level`, `Eligibility Notes`, `Documents Required`, `Deadline`, `Status`, `Date Applied`, `Referees Contacted`, `Priority`, and `Link`.

## Import and configure

1. In n8n, import `Scholarship Tracker.json` from **Workflows > Import from File**.
2. Open `Message a model` and select your Anthropic credential.
3. Open `Append to Tracker` and select your Google Sheets credential. Confirm the spreadsheet and sheet tab are correct.
4. Review the Masters source URL in `Config` if the site changes its category path.
5. Run the workflow manually and review the resulting rows before activating any scheduled trigger.

## Filtering and AI input

The title filter requires a scholarship or similar funding term (scholarship, fellowship, bursary, studentship, grant, financial aid, tuition waiver/discount, or assistantship). It drops titles that indicate Undergraduate, Bachelor's, BSc, BA, or LLB study, plus recognizable profiles and success stories, CGPA/GPA articles, and unrelated Google/Gemini freebies before detail pages are fetched. After the article Summary is parsed, a second Masters-level gate skips Undergraduate, Bachelor's, and doctoral/PhD programmes by returning them to the loop without calling AI or appending them to the sheet.

The detail parser starts at the article's `SUMMARY` marker when present, caps the working window at 5,000 characters, and sends no more than 1,800 characters of Summary text plus a separate documents excerpt of up to 600 characters to AI. Extracted fields such as category, deadline, funding type, and degree-level guess are sent separately. This keeps repeated navigation text out of the model input while retaining the article context needed to fill missing fields.

The title rules are intentionally conservative. A new post format or an opportunity that omits the usual funding terms may be filtered out; review the candidate filter if the source site changes its wording.

## Project files

- `Scholarship Tracker.json` - importable n8n workflow export.
- `Scholarship Deadline Reminder.json` - separate daily email and calendar reminder workflow export.
- `codeCorrection.js` - synchronized copy of the workflow's `Clean AI Output & Merge` code for review/reference.
- `docs/changelog.md` - dated record of workflow and documentation changes.
- `docs/improvements.md` - completed improvements and follow-up ideas that need additional credentials or live sheet access.

## Troubleshooting

- **Listing fetch fails:** Check that the n8n host can reach Scholarship Region and that the category paths remain live.
- **No rows appear:** Check the `Listing Fetch Failed?`, `Detail Fetch Failed?`, and `Still Eligible?` branches in the execution view.

## Deadline reminders

Import `Scholarship Deadline Reminder.json` as a separate workflow. Before activating it, confirm the tracker has `Last Reminder Sent` and `Calendar Event ID` columns, select Gmail and Google Calendar credentials, and configure `SCHOLARSHIP_REMINDER_EMAIL` as the recipient address in the n8n environment. The workflow runs daily at 09:00 in the `Africa/Lagos` timezone. It sends email at 30, 14, 7, 3, and 1 days before deadlines and stores the sent date. Calendar events are maintained for every active row with a valid deadline; the saved event ID makes later runs update the existing event.
- **AI fields are missing:** Confirm the Anthropic credential and inspect the extracted `pageExcerpt` and `DocumentsSnippet` on `Parse Summary Fields (Regex)`.
- **Google Sheets rejects a row:** Check the spreadsheet headings and the Status/Priority validation lists against the configured mappings.
- **A real scholarship is filtered out:** Inspect its title and adjust `OPPORTUNITY_TITLE` or `STORY_OR_NOISE` in `Build & Validate Link List`.
