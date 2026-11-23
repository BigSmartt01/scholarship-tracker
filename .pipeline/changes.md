# Pipeline changes: Phase 4 build (2026-11-22, rebuilt after network cut)

Prior session's working tree was lost (repo was clean at HEAD `6b87444`, 44 nodes; the n8n tunnel was also down, so the previous push state is unverified). Rebuilt all 8 spec items from scratch on this session's baseline.

## What changed in `workflows/Scholarship Tracker.json` (44 -> 50 nodes)

1. Config: `listingUrl` -> `listingBaseUrl` = `https://scholarsregion.com/masters-scholarships`.
2. Pagination loop: `Fetch Listing Page` renamed to `Fetch Listing Page 1` (URL now `{{ $json.listingBaseUrl }}`); new `Read Total Pages` (emits ONE ITEM PER PAGE `{page, totalPages, listingBaseUrl}`, fixing the single-item-with-embedded-array fan-out trap), `Loop Over Listing Pages` (splitInBatches batch 1, done->Extract / loop->Fetch N), `Fetch Listing Page N` (`?page={{ $json.page }}`, same retry policy as Fetch 1), `Wait Between Pages` (2s). `Listing Fetch Failed?` false-branch now goes to Read Total Pages.
3. `Extract Titles & Links` rewritten as Code node: reads page HTML via `$('Fetch Listing Page 1').first()` + `$('Fetch Listing Page N').all()`, parses `<a class="contents" href="/scholarship/...">` cards into `{title, link, country, category, deadlineText, badge, page}`.
4. `Build & Validate Link List` rewritten: scholarsregion.com host check, `/scholarship/<slug>-<6char>` path validation, all title gates kept, plus Masters pre-gate on listing Category CSV (drop PhD/Undergrad tokens without Masters token).
5. Update-on-change: `Detect Duplicates` layer-1 compares new Deadline vs stored Deadline, emits `{__deadlineUpdate: true}` on difference. New `Deadline Changed?` IF routes true -> new Sheets `Update Tracker Deadline` (update op, match Link URL, write Deadline only) -> `Scrape Pass Complete`; false -> `Any Survivors?`.
6. `Parse Summary Fields (Regex)` body replaced with `scripts/article_parse.js` content, n8n driver tail kept. `Message a model` prompt gains EligibleCourses ground-truth weighting line + `EligibleCourses: $json.EligibleCourses` input.
7. `docs/node_groups.md` totals updated (50 nodes, 35 boxes); groups unchanged.

## Verification (local harness, n8n tunnel was down)

- Node simulation in Node vm: Read Total Pages emits 15 items for "of 15" fixture; Extract parses 2 cards incl. badge-less; Build keeps Masters / drops PhD-only with absolute URL; Detect same-deadline -> `__noCandidates` sentinel, changed-deadline -> `__deadlineUpdate` item.
- Live listing fetched 2026-11-22: `of 24` marker, 12/12 cards match selector, `?page=2` returns 12 cards with 1 overlap (pinned item, handled by Build dedupe).
- Invariants: 6 reminder nodes disabled, workflow not active, no `listingUrl`/old-domain refs, `executeOnce` on Scrape Pass Complete, Detect sentinel + Any Survivors? wiring intact.
- Unit tests: `test_article_parse.js` ALL PASS, `test_normalize_deadline.js` ALL PASS (incl. ordinal). `test_clean_ai.js` fails on missing `scripts/new_clean_ai.js` — pre-existing, out of scope.
- Diff hygiene: real content change is ~61 unique lines; remainder is connection-key reorder from JSON reserialization, no semantic effect.

## Fix after execution 26 (extractor `.all()` semantics)

Execution 26 proved the pagination loop fetches all 15 pages, but
`$('Fetch Listing Page N').all()` returns only the fetch node's latest run in
n8n 2.48.4 — the extractor emitted 14 cards instead of ~170. Rewrote the
extractor to parse the loop done-branch `$input` (all 15 HTMLs, in iteration
order, page = index+1); fetch-node reads kept as fallback for manual runs.
Harness-verified, pushed live (`Phase 4 fix: extractor done-branch input`),
re-run as execution 31. `workflows/Scholarship Tracker.json` updated (Extract
node jsCode only); live == repo on content (whitespace/CRLF noise only).

## Hardening + deadline-normalization fixes (executions 31-39)

- Retry hardening (live + repo): `Fetch Listing Page 1` / `Fetch Listing Page N`
  (`maxTries: 3`, 2s wait — a Next.js error page on listing page 3 killed
  execution 34 with no retry); `Read Existing Rows` (`maxTries: 5`, 5s wait —
  Sheets per-minute quota killed runs 33/36/37); `AI Dupe Check`
  (`maxTries: 4`, 3s wait — transient Anthropic 502 killed the tail of run 38).
- Deadline format loop fix: `Detect Duplicates` gained `normDeadline`
  (`DD/MM/YYYY` -> ISO before compare; update items carry the ISO value so the
  Sheets write lands normalized). Run 38's ~40/run phantom updates dropped to
  5 genuine normalizations in run 39. Node-simulation verified.
- Accepting run: execution 39 (`success`, 2026-11-23T12:46Z, ~22min).
  Stage 3 evidence in `.pipeline/test-results.md`; verdict in
  `.pipeline/review.md` (SHIP build, go-live NOT authorized).

## Not done (needs Ayodele's go-ahead)

Go-live: re-enable the six reminder nodes, activate the schedule trigger,
then write the changelog + claude.md go-live marker. Reminder nodes stay
disabled and the workflow stays unpublished until then.
