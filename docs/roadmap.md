# roadmap.md

## Scholarship Tracker: where this goes after Phase 4

Phase 4 (`docs/phase4_source_migration_spec.md`) is the last phase before the automation actually runs unattended. Everything below assumes that's landed and confirmed. None of this is scoped in build-ready detail yet, on purpose, each one gets its own spec when its turn comes.

## Phase 5: the trust and graduation system

The standing long-term goal, stated early in this project: most actions stay draft-and-approve forever (anything that leaves the system or touches another person), but actions that stay entirely inside the system should be able to earn full autonomy over time instead of needing approval forever.

Design shape already discussed and worth carrying forward: each action type tracks its own trust score independently (a scholarship appearing in the tracker is a different action type than, say, a drafted recommender email in Phase 8, and trust in one says nothing about trust in the other). A run of consecutive approvals with no edits graduates that action type to auto-execute; a single edit or rejection after graduation drops it back to draft-and-approve. A periodic spot-check (roughly 1 in 20 auto-executed actions) still surfaces for review regardless of trust level, so the system never fully stops checking itself. A manual override always exists to force anything back to draft-and-approve or pull the plug.

Where this actually applies first: the update-on-change behavior from Phase 4 is already a decent pilot case, right now a Deadline change auto-updates with no approval step at all, because it's low-stakes and fully reversible. A good first real trust-score candidate once this phase is built.

## Phase 6: the companion dashboard

The original vision: something to view and click, not something complex, automation does the work. A thin page, not a full app, built as a published artifact or a lightweight hosted page reading the same Sheet (or a proper database if the Sheet ever becomes the bottleneck). Shows: the tracker itself with Priority/Relevance sortable, Days Left, a trust-level readout per action type once Phase 5 exists, and a pending-approvals queue once Phase 7/8 exist. Sheets or a better backing store stays the source of truth, this is a view layer, not a second copy of the data.

## Phase 7: draft-and-approve application material

Auto-draft personalized application answers and motivation-letter paragraphs per scholarship, using Ayodele's own profile and past write-ups plus that scholarship's `Eligibility Notes` and `Documents Required` (now much more reliable post-Phase-4's `Eligible Courses` parsing). Queued for approval, never auto-submitted, matches the standing rule that anything leaving the system stays human-gated. This is the "review/fill" half of the original big dream, scoped safely.

## Phase 8: recommender tracking, drafted outreach only

A new sheet tab: recommender name, relationship, last contacted date, status (not asked / asked / confirmed / letter received). Auto-drafted request messages queued for approval before anything sends, reminders when a recommender hasn't replied in N days. No autonomous email or WhatsApp access to actually send on Ayodele's behalf, ever, without his explicit approval per message, that line was drawn early in this project for good reason: a bad automated message to a recommender risks the relationship itself, not just a line item.

## Phase 9: multi-source expansion

Once Phase 4 proves the pattern (listing page with structured fields, pagination, detail-page summary parsing, Masters pre-gate, update-on-change) on a second real site, adding a third or fourth source becomes a template exercise rather than a from-scratch build. Candidate sites to evaluate when this phase's turn comes: whatever Ayodele has seen other scholarship-seekers reference, not yet identified.

## Explicitly not planned

Full autonomous application submission and unsupervised recommender messaging stay out of scope indefinitely, not just deferred. The risk there isn't technical, it's that a bad submission or a bad message to a recommender is largely irreversible and can cost more than the convenience is worth. If this ever needs revisiting, it needs a fresh, explicit decision from Ayodele, not an assumption that more automation is automatically better.
