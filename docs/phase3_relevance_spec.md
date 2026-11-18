# phase3_relevance_spec.md

## Scholarship Tracker: career relevance scoring

Status: specced 2026-11-18, ready to build. Independent of Phase 2, can be built in parallel, touches different nodes.

### Why not a listing-stage keyword filter

An earlier design pass proposed a cheap title-keyword pre-filter at the listing stage, before the expensive detail fetch, to skip obviously-irrelevant scholarships. Pulling real scraped titles killed that idea: `"ICP Connect Study Scholarships in Belgium"`, `"Birmingham Business School Scholarships"`, `"MasterCard Scholarship at UC Berkeley"`, none mention field or subject at all, yet any of them could be open to engineering or biomedical candidates. A title-only filter would have rejected most relevant postings before they were ever read. There is no cheap, high-recall signal available before the detail page, so this phase does all scoring at the point where real subject/eligibility data exists: the AI extraction step that already runs.

### What changes

**`Message a model` (the Anthropic node), system prompt:** add one instruction after the existing ones: "Also return CareerRelevance: a number from 0 to 1 scoring how relevant this opportunity is to a career in embedded systems, biomedical engineering, energy or power systems, or engineering broadly (including CS, electrical, mechanical). Score 1.0 for a strong direct match, 0.5 for open-to-all-fields or unclear, 0.0 for a field with no plausible connection to any of these. Base it only on what's explicitly in the input, never guess from the university name alone."

**`Message a model`, user message:** add `CareerRelevance` to the list of fields the JSON response must contain, same line where `Programme, University, Country, Field, ...` are already listed.

**`Clean AI Output & Merge` (Code node):** parse and clamp the new field. After the existing `parsed.Priority = ...` line, add:

```javascript
const relevanceNum = Number(parsed.CareerRelevance);
parsed.Relevance = Number.isFinite(relevanceNum) ? Math.max(0, Math.min(1, Math.round(relevanceNum * 100) / 100)) : null;
```

Null on anything unparseable, not a fabricated default. A blank cell in the sheet is honest about "the AI didn't return a usable score here"; a fabricated `0.5` would look like a real judgment and hide a prompt or parsing bug.

In the `fallback()` function (used when the AI response isn't valid JSON at all), add `Relevance: null,` to the returned object, same reasoning.

**`Append to Tracker` (Google Sheets node):** add one more column mapping, `"Relevance": "={{ $json.Relevance }}"`, and add the matching entry to the node's `schema` array (`id: "Relevance", displayName: "Relevance", type: "string"`, same shape as the other optional fields). Sheet column **T**, not R. R is already a live column, `Event ID`, written by the reminder system, do not touch it. T's header is already set to `Relevance` on the live sheet, build against that column directly, no header setup needed.

### What does not change

No dropping, filtering, or gating on relevance anywhere in the pipeline. `Masters Programme?`, `Check Eligibility Exclusions`, `Detect Duplicates`, and every existing threshold stay exactly as they are. Relevance is informational and sortable only, Ayodele sorts column R himself when he wants to see what matters most; the system never decides that for him.

No change to the duplicate-check AI call (`AI Dupe Check`), it's a separate model call with a separate, narrower job and should stay that way.

### Acceptance checks

1. A newly scraped, clearly engineering-adjacent scholarship gets a `Relevance` score noticeably above 0.5.
2. A newly scraped, clearly unrelated scholarship (e.g. pure literature or law, if one ever survives the existing eligibility filters) gets a score noticeably below 0.5, not dropped from the sheet.
3. A row where the AI response fails to parse at all still reaches `Append to Tracker` with `Relevance` blank, not with the row missing or the whole item erroring out.
4. `Relevance` never blocks `Masters Programme?`, `Check Eligibility Exclusions`, or the duplicate cascade, every row that would have been appended before this phase is still appended after it.
5. Column T header reads `Relevance` and does not collide with Phase 2's column S (`Days Left`) or with R (`Event ID`, pre-existing, must stay untouched).
