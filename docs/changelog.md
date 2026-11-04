# Changelog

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
