# phase4_source_migration_spec.md

## Scholarship Tracker: source migration, pagination, update-on-change, go-live

Status: specced 2026-11-20, ready to build. This is the largest phase since the Phase 1 merge, expect it to take real iteration, same as the parser accuracy work did.

## Why, with receipts

Pulled both sites directly before writing this, not from memory.

Old source, `www.scholarshipregion.com`: single unpaginated listing, no page count exposed, individual posts at `/<slug>/`.

New source, `scholarsregion.com/masters-scholarships`: same publisher (identical social handles, identical "Scholarship Region" author tag, identical brand), redesigned platform.
- Fetch 1: "Showing 1 - 12 from 155, of 13"
- Fetch 2 (minutes later, `?page=2`): "Showing 1 - 12 from 170, of 15", different items than page 1 confirmed
- Listing item format: `[External|New|Popular <Title> Scholarship Region <Country> <Category CSV> Deadline: <DD/MM/YYYY|Not Specified>](https://scholarsregion.com/scholarship/<slug>-<6char>)`
- Detail page "Scholarship summary" block (same labeling style the current `Parse Summary Fields (Regex)` already targets): `Host Country`, `Category`, `Eligible Countries`, `Language Proficiency`, `Award Type`, `Award Amount`, `Deadline` (format `"Jan 15th, 2027"`, ordinal suffix), `Essay Required`
- New section not on the old site: `## Eligible Courses`, an explicit list of majors (e.g. "Computer Science", "Computer Science And Mathematics"), truncated in the HTML with "+N" and a "View All" link
- Clear section boundaries before the junk starts: `## How to Apply` is the last useful section, `## Questions people are asking` and `## Explore More` follow it with unrelated teaser content, same "related post bleeds into excerpt" risk the old site had, different exact markers

Decided: full migration, retire the old domain as a scrape target. Same publisher, running both wastes AI calls re-scraping the same underlying scholarships twice under different URLs, with no real coverage gain.

## Build, in order

### 1. Pagination loop (new)

Insert a loop before the existing `Extract Titles & Links`, structurally mirroring `Loop Over Items1`'s existing pattern so the implementer isn't inventing a new idiom:

- `Config`: `listingBaseUrl` becomes `https://scholarsregion.com/masters-scholarships`
- New node `Fetch Listing Page 1`: GET `{{ $json.listingBaseUrl }}`
- New Code node `Read Total Pages`: regex `/of\s+(\d+)/` against the page text, output `{ totalPages: N, pages: [1..N] }`
- New `Loop Over Listing Pages` (splitInBatches, batch size 1, same shape as `Loop Over Items1`)
- New `Fetch Listing Page N`: GET `{{ listingBaseUrl }}?page={{ $json.page }}`
- New `Wait Between Pages` (1 to 2 seconds, same spirit as the existing `Wait1`), a courteous delay, not a requirement the site enforced, but don't hammer a live site 13+ times in a few seconds
- Loop's done output unions all fetched pages' candidates into one list, feeding the existing `Extract Titles & Links` (adjust its selector for the new link/title/country/category/deadline shape above)

### 2. Early Masters pre-gate (new, cost optimization only)

At the listing stage, the `Category` CSV is already visible (`"Postgraduate, Masters"`, `"PhD, Masters, Postgraduate"`, etc). Add a cheap filter right after `Extract Titles & Links`: drop any candidate whose Category CSV contains PhD or Undergraduate tokens but no Masters token, before it ever reaches `Fetch Detail Page`. This is a pre-filter, not a replacement: the existing detail-page `Masters Programme?` gate stays exactly as the authoritative final check, since the listing Category can be incomplete or wrong in ways the detail page corrects. Nothing changes in `Check Eligibility Exclusions` or `Masters Programme?` itself.

### 3. Parse Summary Fields (Regex), label updates

Old labels to new labels, same regex capture approach:
- `Host` stays `Host Country`, no change needed
- `Reward` becomes two separate captures: `Award Type` (maps to the sheet's `Funding Type` column, e.g. "Fully Funded" -> "Full Scholarship") and `Award Amount` (maps to `Benefits`, combined with whatever the `## Benefits` section below the summary block adds)
- `Category` stays `Category`
- `Eligible Countries` stays `Eligible Countries`
- New capture: `Essay Required` (yes/no), append to `Eligibility Notes` as a short clause, don't give it its own column, no sheet schema change needed for this one

### 4. Eligible Courses, new signal into Field and Relevance

Parse the `## Eligible Courses` list (the visible items before "+N, View All") into a joined string. Feed this into `Field` directly (replacing the current prose-inference approach when this section exists; if it's absent on a given listing, Field falls back to the AI-inferred value exactly as before). Also pass this list explicitly to `Message a model`'s prompt alongside the existing excerpt, instructing the model to weight `CareerRelevance` primarily off this list when present, since it's ground truth rather than inference.

### 5. Ordinal-date fix in isoDate()

Both copies (`Normalize Deadline` and `Prepare Reminders`) need the same one-line addition, right before the final `new Date(s)` fallback attempt:

```javascript
s = s.replace(/(\d+)(st|nd|rd|th)\b/i, '$1');
```

Keep both copies byte-identical after this change, same discipline as before.

### 6. Trim boundary update

Wherever detail-page content gets trimmed before AI extraction (the ~6000 char window logic), cut at the first occurrence of `## Questions people are asking` or `## Explore More`, whichever appears first, same purpose as the old site's `"SUMMARY"`-anchored trim, new markers for the new HTML.

### 7. Update-on-change (closes the `docs/improvements.md` backlog item)

In the exact-URL duplicate layer (layer 1 of the existing 3-layer cascade in `Detect Duplicates`): on a match, instead of dropping silently, compare the new scrape's `Deadline` against the stored row's `Deadline`. If different, emit an update instruction instead of a drop; a new small branch after `Detect Duplicates` routes these to a Sheets `update` operation (operation `update`, matching column `Link URL`, writing only `Deadline`) rather than through `Append to Tracker`. If identical, drop as today, no change to that path. `Status`, `Date Applied`, `Referees Contacted`, `Priority` (formula-owned anyway), and `Relevance` are never touched by this update, only `Deadline` can change on a re-scrape.

## Go-live, the actual point of this phase

1. Build everything above on a feature pass, do not touch the reminder nodes or the active/inactive toggle yet.
2. Run one full manual execution end to end. Confirm it paginates past page 1 (check the execution log for more than one `Fetch Listing Page N` call).
3. Audit a real sample, at least 15-20 freshly appended rows, for fill rate: University, Country, Field, Deadline (ISO), Benefits, Documents Required, Relevance all populated meaningfully, not blank, not teaser-page garbage.
4. Confirm the Masters-only gate still excludes PhD-only and Undergrad-only postings under the new site's Category labels specifically, this is a new label vocabulary, re-verify it against real examples, don't assume the old gate's logic generalizes untested.
5. Confirm `Priority` and `Days Left` still compute correctly against the new ISO deadlines (they should, nothing about the sheet formulas changes, but confirm against real data anyway).
6. Only after 2 through 5 pass: re-enable the six reminder nodes (`Send Gmail Reminder`, `Label Sent Reminder`, `Mark Reminder Sent`, `Create Calendar Event`, `Update Calendar Event`, `Save Calendar Event ID`), activate the workflow so `Daily at 09:00` actually fires on its own.
7. Log the go-live moment explicitly in `claude.md` and `docs/changelog.md`, this is the first time the automation has run unattended, it's worth a clear marker in the record.

## What this phase does not authorize

No dashboard, no trust/learning system, no application drafting, no recommender tracking. Those are `docs/roadmap.md` phases 5 and later, not this one.
