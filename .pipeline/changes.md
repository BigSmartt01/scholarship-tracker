# Pipeline changes: one-trigger merge

## What changed

Built `docs/trigger_merge_spec.md` on live workflow `7F3B6BbU69BbQyBg` and in `workflows/Scholarship Tracker.json`.

1. Removed `When clicking 'Execute workflow'` and its edge into `Config`.
2. Removed `Daily at 09:00` -> `Read Tracker Rows`. Added `Daily at 09:00` -> `Config`.
3. `Detect Duplicates` returns `[{ json: { __noCandidates: true } }]` when `survivors` is empty, then `return survivors`.
4. New IF `Any Survivors?`: true (`$json.__noCandidates`) -> `Scrape Pass Complete`. False -> `Loop Over Items1`.
5. New NoOp `Scrape Pass Complete` with `executeOnce: true`. Inputs: `Loop Over Items1` output 0, `Log Listing Error (stop here)`, `Any Survivors?` true. Output: `Read Tracker Rows`.
6. Workflow timezone `Africa/Lagos`.

Masters gate, duplicate thresholds 0.5 / 0.85, Link / Link URL, Status values, recipient, reminder days, and Programme write-back were not edited.

## Where it lives

- Live: `7F3B6BbU69BbQyBg`, unpublished, https://lawana-genial-scarlette.ngrok-free.dev/workflow/7F3B6BbU69BbQyBg
- Repo: `workflows/Scholarship Tracker.json` (39 nodes)
- Spec: `docs/trigger_merge_spec.md`, copied to `.pipeline/spec.md`

## Checks

Live graph checked after the MCP update: one trigger, three inputs into `Scrape Pass Complete`, `executeOnce` true, sentinel line present, timezone `Africa/Lagos`. Pre-existing n8n warnings on `Create Calendar Event` (`allday` must be `yes`) and `AI Dupe Check` message role were left as they were.

Acceptance checks 2 to 5 in the spec were not run. They send real email and write calendar events.

## What Ayodele does next

Do not re-import the JSON over the live workflow.

Leave the workflow unpublished until the three live paths are executed from `Daily at 09:00`: a normal scrape, a bad listing URL, and a zero-survivor listing. Confirm `Read Tracker Rows` runs once each time.
