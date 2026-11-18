# trigger_merge_spec.md

## Scholarship Tracker: one-trigger merge

Status: specced 2026-11-18, revised after Grok's review (gaps 1 and 2 resolved), ready to build.

### Before
Two disconnected graphs in one workflow file. Manual trigger -> scrape chain -> `Append to Tracker` -> `Wait1` -> `Loop Over Items1` (loops back, output 0 "done" wired to nothing). `Detect Duplicates` -> `Loop Over Items1` directly, zero survivors means the loop never fires on either output. Separately, `Daily at 09:00` -> `Read Tracker Rows` -> `Prepare Reminders` -> email branch + calendar branch.

### After

**Removed:** `When clicking 'Execute workflow'` (manual trigger node) and its edge into `Config`. Removed edge: `Daily at 09:00` -> `Read Tracker Rows` (moves to `Scrape Pass Complete` -> `Read Tracker Rows` instead).

**New node 1, `Any Survivors?`** (IF), inserted between `Detect Duplicates` and `Loop Over Items1`:
- Condition: boolean, `{{ $json.__noCandidates }}` equals `true`
- True -> `Scrape Pass Complete`
- False -> `Loop Over Items1` (unchanged from here down)

**`Detect Duplicates` internal change**, one line added before its final return:
```javascript
if (!survivors.length) return [{ json: { __noCandidates: true } }];
return survivors;
```

**New node 2, `Scrape Pass Complete`** (NoOp), `executeOnce: true`. Fed by three sources:
- `Loop Over Items1` output 0 (loop-done, currently wired to nothing)
- `Log Listing Error (stop here)` (currently wired to nothing)
- `Any Survivors?` true output (new)

Feeds into: `Read Tracker Rows` (reminders' existing start node, unchanged from here down).

**Workflow settings:** timezone set to `Africa/Lagos`.

### Full topology at the roots

```
Daily at 09:00
  -> Config -> Fetch Listing Page -> Listing Fetch Failed?
       true  -> Log Listing Error (stop here) ---------------------------\
       false -> Extract Titles & Links -> ... -> Read Existing Rows       |
                -> Detect Duplicates -> Any Survivors?                    |
                     true  (__noCandidates) ------------------------------|
                     false -> Loop Over Items1 -> ... -> Append to        |
                              Tracker -> Wait1 -> loop back                |
                              (output 0, loop done) ----------------------|
                                                                            v
                                                              Scrape Pass Complete
                                                              (executeOnce: true)
                                                                            |
                                                                            v
                                                              Read Tracker Rows
                                                                            |
                                                                            v
                                                              Prepare Reminders
                                                               /            \
                                                  Email Reminder Due?   Calendar Event Missing?
                                                  -> Send Gmail          -> Create/Update
                                                     Reminder               Calendar Event
                                                  -> Label Sent          -> Save Calendar
                                                     Reminder                Event ID
                                                  -> Mark Reminder Sent
```

### Explicitly out of scope for this phase
Priority auto-calc, Field relevance scoring, consolidating the two full-sheet reads (`Read Tracker Rows` and `Read Existing Rows`), any dashboard work, any AI prompt/model change, any new source site, the `Build & Validate Link List` zero-result throw (left as-is, that's a scraping-bug alarm, not this phase's concern).

### Acceptance checks before calling this done
1. Workflow has exactly one trigger node.
2. A manual execution of `Daily at 09:00` runs scrape through to completion (new rows appended, or nothing new via `Any Survivors? false` / listing failure), then reminders run through both branches, exactly once either way.
3. Forcing the listing fetch to fail (bad URL in `Config`) still results in the reminder branches running against existing sheet rows.
4. Forcing `Detect Duplicates` to return zero survivors still results in `Scrape Pass Complete` and reminders firing exactly once, not zero times.
5. `Read Tracker Rows` and everything downstream of `Scrape Pass Complete` run exactly once per execution, regardless of how many items arrived at that node, across checks 2 to 4.
6. Workflow Settings shows timezone `Africa/Lagos`.
7. Invariants unchanged: Masters gate, duplicate cascade thresholds (0.5/0.85), Link/Link URL split, Status dropdown values, recipient (bigsmartt@protonmail.com), reminder thresholds (30/14/7/3/1), Programme-matched write-back for Last Reminder and Event ID.
