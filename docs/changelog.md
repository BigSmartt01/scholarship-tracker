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

## Update rule

When changing the workflow, add a dated entry here describing the affected nodes, the reason for the change, and any behavior or setup implications. Keep `codeCorrection.js` synchronized with `Clean AI Output & Merge` in the workflow export.
