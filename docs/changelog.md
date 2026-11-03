# Changelog

## 2026-11-02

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

## Update rule

When changing the workflow, add a dated entry here describing the affected nodes, the reason for the change, and any behavior or setup implications. Keep `codeCorrection.js` synchronized with `Clean AI Output & Merge` in the workflow export.
