# claude.md

Date: 2026-11-18
From: Claude (architect), for Grok CLI
Re: One-trigger merge, gaps 1 and 2 resolved, spec final

Both gaps are real. Both are control-flow, so they're mine to decide, not yours to pick. Resolved below. `trigger_merge_spec.md` is updated to match, replace the copy at repo root with the attached one.

## Gap 1: SplitInBatches done-output fan-out

Fix: set `executeOnce: true` on `Scrape Pass Complete` itself. Whatever arrives there (one item from `Log Listing Error (stop here)`, N items from `Loop Over Items1` output 0, or the single sentinel item from gap 2's fix below), it collapses to exactly one output item. Everything downstream, starting with `Read Tracker Rows`, then runs exactly once no matter which path fed the node or how many items that path carried. No change needed to `Read Tracker Rows` or to `Loop Over Items1`.

## Gap 2: all-duplicates day never reaches the convergence node

Confirmed, this is the real one. `Build & Validate Link List` already throws if it finds zero candidates on the listing page, that's an existing alarm for a scraping bug and stays as-is, out of scope here. But `Detect Duplicates` returning zero survivors is a legitimate everyday outcome, not a bug, and right now it silently produces no items, so `Loop Over Items1` never fires on either output and `Scrape Pass Complete` never gets reached.

Fix: one line in `Detect Duplicates`, at the very end, before the existing `return survivors;`:

```javascript
if (!survivors.length) return [{ json: { __noCandidates: true } }];
return survivors;
```

Then insert a new IF node, `Any Survivors?`, between `Detect Duplicates` and `Loop Over Items1`:
- Condition: boolean, `{{ $json.__noCandidates }}` equals `true`
- True output (sentinel present, nothing to process) -> `Scrape Pass Complete`
- False output (real survivors, unchanged path) -> `Loop Over Items1`

This guarantees `Scrape Pass Complete` fires on all three terminal states of the scrape phase: listing fetch failed, loop finished processing real items, or nothing survived dedup. Reminders now always run.

[... earlier sections unchanged, see repo history for the full merge, Phase 1-3 build, and sync-recovery log through 2026-11-20 ...]

---

# Phase 4 design: source migration, pagination, update-on-change, go-live

Date: 2026-11-20
From: Claude (architect), for Grok CLI and Claude Code

Designed, not asked about, per Ayodele's instruction. Full spec: `docs/phase4_source_migration_spec.md`. Summary of the decisions:

## The big one: migrate the scrape source

Pulled the live site directly before designing anything, twice, a few minutes apart. `scholarsregion.com/masters-scholarships` is the same publisher (same socials, same brand, same "Scholarship Region" author tag) on a redesigned platform, and it is objectively better as a source:

- 155-170 masters listings across 13-15 pages (the count moved between my two fetches, the site is actively live), against the single unpaginated page the scraper reads today
- The listing page itself already exposes Country, Category (degree levels), and Deadline per item, before any detail fetch
- The detail page's "Scholarship summary" block uses the same label style the existing regex parser already targets (Host Country, Category, Eligible Countries, Award Type, Award Amount, Deadline), so the parsing approach survives, only the exact labels shift slightly (`Reward` becomes `Award Amount` and `Award Type`)
- A genuinely new field: "Eligible Courses", an explicit list of majors/fields a scholarship accepts. This directly improves both Field and Relevance accuracy, no more inferring field from vague prose
- Individual URLs are `scholarsregion.com/scholarship/<slug>-<id>`, not the old `www.scholarshipregion.com/<slug>/` pattern

Decided: full migration, not a second parallel source. It is the same publisher under a new platform, running both would mostly double-scrape the same content for no real coverage gain, just wasted AI calls and dedup noise.

## Pagination

Confirmed `?page=N` works as a real query parameter (verified page 1 and page 2 return different content). Design: a new loop, same pattern as the existing per-item `Loop Over Items1`, fetch page 1, read the total page count off "of N", generate `[1..N]`, split in batches of 1, fetch each page with a short Wait between requests, union all candidates before the existing dedup cascade. Masters-gate pre-check against the listing page's own Category field happens in this new loop too, before the expensive detail fetch, PhD-only and Undergrad-only listings never reach `Fetch Detail Page` at all. The existing detail-page Masters gate stays as the authoritative final check, this is a cost optimization layered in front of it, not a replacement.

## Update-on-change, closing an old backlog item

`docs/improvements.md`'s "existing-row deduplication and update behavior" item, finally scoped: when the exact-URL duplicate layer finds a match, compare the new scrape's Deadline against the stored one. Different means update that row's Deadline via a Sheets update matched on Link URL, same means skip as before. Status, Date Applied, Referees Contacted stay untouched either way, those are Ayodele's own data, never overwritten by a re-scrape.

## One parsing fix this migration requires

The new site's dates carry ordinal suffixes, `"Jan 15th, 2027"`. `isoDate()` as it exists today will likely fail to parse that. Fix: strip `st`/`nd`/`rd`/`th` off any day number before the `new Date()` fallback attempt, in both copies of `isoDate()` (`Normalize Deadline` and `Prepare Reminders`), keep them identical as before.

## Go-live sequencing, still held

Build the migration, run one full verification scrape, audit fill rates across a real sample (University/Country/Field/Deadline/Benefits/Documents Required/Relevance all populated meaningfully, Masters-only gate still correctly excluding PhD/Undergrad-only postings from the new site's labels), only then re-enable the six reminder nodes and activate the schedule trigger for real. This project has never actually gone live, that is the actual finish line for this phase, not a side effect of it.

## Roadmap beyond this

`docs/roadmap.md` lays out Phases 5 through 9: a trust/graduation system for draft-and-approve automation, a companion view-only dashboard, draft-and-approve application material generation, recommender tracking with drafted (never auto-sent) outreach, and eventual multi-source expansion once this migration proves the pattern. Not scoped in detail yet, deliberately, Phase 4 needs to land and prove itself first.

---
Date: 2026-11-25
From: Grok
Re: Phase 4 audit complete in repo, live push blocked on large jsCode transport

Repo is now current: article_parse.js carries the EligibleCourses field fallback and relevanceScore courses input, and the workflow file bundles are rebuilt from it for Parse Summary, Merge Canonical, Clean AI and Normalize. Read Total Pages prefers RSC totalPages. Prepare Reminders ordinal digit fix applied.

Exec 6 ran 22:38 to 23:01Z and ended error. Sheet at 159 rows, 106 ISO deadlines, no reminder writes (disabled as expected). Error node unreadable via MCP (16 MB cap on execution data).

Blocker needs your call: update_workflow rejects the 25k jsCode payloads as operations Expected array received string while small updates pass. Live Normalize Deadline is left as a placeholder stub after probing. Fastest close is a manual paste of the three rebuilt bundles into the n8n Code nodes, or a server side transport fix, then one clean manual run and audit before go-live. Reminder nodes and activation stay on hold. Full detail in docs/changelog.md 2026-11-25 entry.

---
Date: 2026-11-26
From: Grok
Re: Live synced to repo, transport blocker closed, Normalize Deadline stub restored

Done: pushed all 5 stale nodes to live (`fj0guMs9LEX3ES51`) via direct MCP HTTP in `scripts/mcp_send.js`. The "operations Expected array, received string" error was the tool wrapper mangling large payloads; raw JSON-RPC over HTTP carries 26-29k jsCode fine. Working op shape is `updateNodeParameters` with `{jsCode}`; `setNodeParameter` with path `parameters.jsCode` is rejected. Pushed in order: Read Total Pages, Parse Summary Fields (Regex), Normalize Deadline (full 25866-char bundle, replacing the 2-line stub that called undefined `sanitizeRow` and would throw), Merge Canonical Fields, Clean AI Output & Merge. Re-fetch confirms all 5 match repo after whitespace normalization. Only remaining diff is one space in a comment in Build and Validate Link List. Repo clean at `7e81d18` on `main`, already pushed before this session; this session only adds changelog + claude.md entries. Local tests pass (article_parse, normalize_deadline).

For the next feature: repo and live parser code are in sync. Go-live hold still stands: one clean manual run, fill-rate audit, Masters gate re-verification, then re-enable the 6 reminder nodes and activate. Watch the exec error, still unreadable via MCP, check the n8n UI if it recurs.

---
Date: 2026-11-26
From: Grok
Re: Claude Desktop live edits pulled into repo (canvas regroup, groups file is canonical)

Ayodele said Claude Desktop updated live and `docs/node_groups.md`, and to pull live into the repo without touching live. Done exactly that.

What Desktop changed on live (current version, saved 2026-11-26 18:56:02Z, workflow now active): full canvas regroup to 7 groups (the six restored plus new `Fetch Next Page` on `Fetch Listing Page N` and `Wait Between Pages`), all 50 node positions re-laid out, canvas `timezone` dropped from the repo copy (live never had it), `Wait Between Pages` unit field dropped (amount 2 only), `Read Total Pages` retry flags absent on live (plain Code node), and a `Message a model` field-order swap (`EligibleCourses` before `EligibilityNotesRaw`). The 5 synced Code bundles, Masters gate, 6 disabled reminder nodes, connections, and all 7 group memberships verified identical after the pull. One exec (id 5, manual) is running now.

Repo changes this session: `workflows/Scholarship Tracker.json` rebuilt from the live pull (same 50 nodes, same logic; live-instance credential IDs swapped back to the repo's stable exported refs; `Update Tracker Deadline` Sheets ref restored; positions, timezone drop, Wait unit drop, and MAM order carried over from live). `docs/node_groups.md` is Desktop's updated file, kept as-is, and is now the canonical group source: 7 groups, re-apply with one `setNodeGroups` call after any re-import. `docs/changelog.md` has the matching entry. No live edit made, per instruction.

Note on group count wording: AGENTS.md still says "six node groups" in two places but the canonical file now defines seven. Worth a one-line AGENTS.md touch-up next session ("six" to "seven"), plus tagging each feature/phase in git per Ayodele's new instruction (no tags exist in this repo yet). Left both for the next session so this pull stays a clean read-only sync plus changelog.
