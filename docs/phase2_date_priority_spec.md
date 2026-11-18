# phase2_date_priority_spec.md

## Scholarship Tracker: deadline normalization + sheet-native Days Left / Priority

Status: specced 2026-11-18, ready to build. Depends on the Phase 1 merge being live (it is, on `WSy4c0P5V8oubbuk`), does not depend on Phase 1's acceptance checks being run first, but hold final testing of this phase until they are.

### Why this phase exists

Column N (`Priority`) is already in the sheet and already reserved in `Append to Tracker`'s schema, but the AI prompt forces it to always return null and `Append to Tracker` only accepts `High`/`Medium`/`Low` there, so it has been permanently blank. The right fix, decided in an earlier design pass, is to make Priority a Sheets formula driven off `Deadline`, not an AI-written value, since a formula recalculates every day with zero workflow runs and an AI-written value goes stale the moment a day passes.

That formula needs `Deadline` to actually be a date. Pulling the live sheet showed it currently is not: real values include `"February 28, 2027"` (parseable), `"Not Specified"` and `"Varies by Program"` (not dates, not bugs, the source site genuinely has no fixed deadline for these). So this phase has two parts: normalize what can be normalized, and have the formula treat "no real deadline" as a first-class state rather than an error.

### Part A: `Normalize Deadline` node (the only n8n change)

New Code node, name `Normalize Deadline`. Reuses the exact `isoDate()` function already living inside `Prepare Reminders`, so the parsing behavior for reminders and for the sheet stays identical:

```javascript
function isoDate(value) {
  if (value == null || value === '') return null;
  if (typeof value === 'number' && value > 20000) { const d = new Date(Date.UTC(1899, 11, 30) + value * 86400000); return d.toISOString().slice(0, 10); }
  const s = String(value).trim();
  if (/^\d{5}(\.\d+)?$/.test(s)) { const d = new Date(Date.UTC(1899, 11, 30) + Number(s) * 86400000); return d.toISOString().slice(0, 10); }
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return `${m[1]}-${m[2].padStart(2,'0')}-${m[3].padStart(2,'0')}`;
  m = s.match(/^(\d{1,2})[/. -](\d{1,2})[/. -](\d{4})$/);
  if (m) return `${m[3]}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`;
  const d = new Date(s); return Number.isNaN(d.valueOf()) ? null : d.toISOString().slice(0, 10);
}
const item = $input.first().json;
const iso = isoDate(item.Deadline);
return [{ json: { ...item, Deadline: iso || item.Deadline } }];
```

When a real date is found, `Deadline` becomes `YYYY-MM-DD`. When it isn't (`"Not Specified"`, `"Varies by Program"`, or anything else `isoDate` can't parse), the original text is kept as-is, nothing is blanked or thrown.

**Rewiring:** three existing edges currently target `Append to Tracker` directly: `Clean AI Output & Merge -> Append to Tracker`, `Mark Unreachable -> Append to Tracker`, `Mark Not Eligible -> Append to Tracker`. Redirect all three to `Normalize Deadline` instead, and add one new edge `Normalize Deadline -> Append to Tracker`. `Mark Unreachable` never sets a `Deadline` field at all, that's fine, `isoDate(undefined)` returns `null` and the node leaves it unset exactly as it is today.

No other node changes. `Append to Tracker`'s column mapping for `Deadline` stays `={{ $json.Deadline }}`, unchanged.

### Part B: Days Left and Priority (sheet-only, no n8n, no workflow run needed) — DONE, executed 2026-11-18

Column allocation correction before this was built: the original draft of this spec said Days Left would go in column Q. That was wrong. Pulling `N1:V2` directly showed Q and R are already live columns, `Last Reminder` and `Event ID`, both load-bearing for the reminder system's once-per-day guard. Writing Days Left into Q would have silently corrupted that. Real free space starts at column **S**. Days Left is in **S**, not Q. Column **T** is reserved for Phase 3's `Relevance` and already has its header set, so build that against T.

Both formulas below are live on `1kcvjyGnvpDDgvnTSDPb8uyd_cW8vm5J1JH6fyxjiRqA`, `Sheet1`, as of this update, pasted directly via the Sheets connector, not by Ayodele. Column `J` is `Deadline` (confirmed from the live header row).

**Priority, in N2** (column N already existed, had to be cleared first since `ARRAYFORMULA` can't spill into cells holding an explicit empty string, `N2:N` was cleared before pasting):
```
=ARRAYFORMULA(IF(J2:J="",,
  IFERROR(
    IF(ISNUMBER(DATEVALUE(J2:J)),
      IF(DATEVALUE(J2:J)<TODAY(),"⚠️ Overdue",
      IF(DATEVALUE(J2:J)-TODAY()<=3,"🔴 Critical",
      IF(DATEVALUE(J2:J)-TODAY()<=7,"🟠 Urgent",
      IF(DATEVALUE(J2:J)-TODAY()<=14,"🟡 Soon",
      IF(DATEVALUE(J2:J)-TODAY()<=30,"🟢 Upcoming","⚪ Later"))))),
      "❔ No Deadline"),
    "❔ No Deadline")))
```

Tiers deliberately match the reminder system's own thresholds (3/7/14/30), so Priority and the email/calendar reminders tell the same story.

**Days Left, header `Days Left` in S1, formula in S2:**
```
=ARRAYFORMULA(IF(J2:J="",,IFERROR(IF(ISNUMBER(DATEVALUE(J2:J)),DATEVALUE(J2:J)-TODAY(),"No fixed deadline"),"No fixed deadline")))
```

**Verified against live data**, real rows, no synthetic test data: `"February 28, 2027"` -> Priority `"⚪ Later"`, Days Left `102`. `"Not Specified"` -> Priority `"❔ No Deadline"`, Days Left `"No fixed deadline"`. `"November 5, 2026"` -> Priority `"⚠️ Overdue"`, Days Left `-13` (that scholarship's deadline has in fact already passed while Status is still "Not Started", pre-existing reality, not a bug introduced here). `"Varies by Program"` handled the same as `"Not Specified"`. No `#REF!` or `#VALUE!` anywhere in the column.

Both formulas live-recalculate on open, every day, and automatically extend over rows `Append to Tracker` adds later since the range reference (`J2:J`) is open-ended, confirmed by the fact they already cover pre-existing rows without any row-count adjustment.

### Explicitly out of scope for this phase

The `Read Existing Rows` / `Read Tracker Rows` duplicate-read question from `docs/improvements.md` is now closed, not deferred: they read the sheet at two genuinely different points in the same execution by design (before vs after the scrape appends anything), merging them would reintroduce the exact staleness bug the Phase 1 merge was built to fix. Remove it from the improvements backlog rather than carrying it forward.

Field/career relevance scoring is Phase 3, a separate spec, not bundled here.

### Acceptance checks

Checks 4 to 7 are already done and verified (see Part B above). Only 1 to 3 remain, they depend on `Normalize Deadline` existing, which the CLI still has to build.

1. A row with a real date in `Deadline` (e.g. `"March 1, 2027"`) comes out of `Normalize Deadline` as `2027-03-01`.
2. A row with `"Not Specified"` or `"Varies by Program"` in `Deadline` passes through `Normalize Deadline` unchanged, no error, no blank.
3. `Mark Unreachable` and `Mark Not Eligible` rows still reach `Append to Tracker` successfully with whatever `Deadline` they had (possibly none).
4. ~~After the sheet formulas are pasted: a normalized row shows the correct Priority tier and a numeric Days Left.~~ Done.
5. ~~A row whose `Deadline` is non-date text shows `"❔ No Deadline"` in Priority and `"No fixed deadline"` in Days Left, not `#VALUE!` or `#REF!`.~~ Done.
6. ~~Column N shows no `#REF!` array-spill error after the N2:N clear-then-paste step.~~ Done.
7. ~~Existing rows already in the sheet before this phase also populate correctly once the formulas are pasted.~~ Done.
