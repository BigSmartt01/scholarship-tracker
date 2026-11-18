# Improvements

## Completed in the current workflow export

- Scan the Masters category only; Undergraduate/Bachelor's and PhD-only programmes are excluded before AI and spreadsheet append.
- Filter obvious personal success stories, profile articles, GPA/CGPA posts, and unrelated freebies before fetching detail pages.
- Deduplicate repeated opportunity URLs within the listing.
- Keep AI context focused on the article Summary and required-documents excerpt.
- Match the Status and Priority dropdowns and display links as compact hyperlinks.

## Follow-up work

### Deadline reminders

Built into the Scholarship Tracker workflow. `Daily at 09:00` runs the scrape, then `Scrape Pass Complete` runs reminders once. Connect the Gmail, Google Calendar, and Google Sheets credentials and confirm the `Last Reminder` and `Event ID` columns before activation.

### Duplicate full-sheet reads

`Read Existing Rows` (scrape duplicate screen) and `Read Tracker Rows` (reminders) both read `Sheet1` in full. Left as two nodes on purpose in the one-trigger merge. A later phase can fold them if the extra read starts to matter.

### Existing-row deduplication

Before appending, read existing rows and compare canonical URLs. If no URL match exists, compare a normalized scholarship title plus university. Skip exact duplicates or update the existing row instead of adding another one. This needs working Google Sheets credentials and confirmation of the preferred update behavior.

### Deadline and sheet usability

- Store deadlines as dates, add a `Days Left` calculation, and highlight deadlines that are approaching or past.
- Freeze the header row, enable filters, wrap long notes, set useful column widths, and apply alternating row colors.

These changes require editing the live spreadsheet. They are documented for the next agent if direct sheet access is unavailable.

### Filtering quality

- Keep a small set of representative listing titles and extracted excerpts as regression examples, especially the false-positive profile/freebie examples in `prompt.txt`.
- If the source introduces ambiguous titles, add a cheap, tightly bounded classifier only for those ambiguous cases; keep deterministic title filters as the first pass.
- Review candidate titles rejected by `STORY_OR_NOISE` periodically so the rules do not hide genuine opportunities.
- Consider pagination and category-page freshness checks if the source stops exposing all current posts on the first category page.
