---
name: scholarship-tracker
description: Project conventions and guardrails for the Scholarship Tracker n8n project. Read this before touching any file in this repo.
---

# Scholarship Tracker: Project Guide

## What this project is

An n8n automation that collects Masters-level scholarship opportunities, appends structured rows to a Google Sheet, and reminds Ayodele before each deadline. Undergraduate and PhD-only programmes are excluded.

Since 2026-12 this lives on Contabo as the Opportunity Intelligence System (OIS) Scholarship track: four published workflows in the `Scholarships` folder under `Opportunity_Intelligence_System`, orchestrated daily by `OIS Scholarships - 3. Daily Orchestrator` (fault-isolated WF-1 -> WF-2). Shared OIS infrastructure (`OIS - Atlas Telegram Assistant`, `OIS - Error Monitor`, `OIS - Multi-Tenant Fan-Out`) sits in the parent OIS folder. The old single-workflow "Scholarship Tracker" no longer exists on live; its export stays in the repo as a legacy file.

## Stack

- n8n, reached through the connected n8n MCP server
- Google Sheets as the tracker
- Gmail and Google Calendar for deadline reminders
- Anthropic for the bounded AI steps already in the scraper (field fill and uncertain duplicate checks)

## Single-instance setup (Contabo)

This repo targets one self-hosted n8n instance: Contabo, reached through the MCP server `n8n-contabo`. It is reachable from any PC over HTTPS. There is no homePC/workPC split, no ngrok tunnel, and no per-machine Docker instance. Do not recreate a multi-machine setup, and do not fall back to the old `n8n` or `n8n-docker` server keys.

Never hardcode a live workflow ID anywhere in this repo (docs, specs, claude.md, or AGENTS.md itself). Refer to workflows by name only.

At the start of any session, resolve the current IDs with lookups before doing anything else:
- Use the MCP server `n8n_contabo` only. If it is not found, stop and report the access error; do not try another server.
- Search workflows by name inside the `Scholarships` folder under `Opportunity_Intelligence_System`: `OIS Scholarships - 1. Discovery & Enrichment`, `OIS Scholarships - 2. Reminders, Calendar & Archival`, `OIS Scholarships - 3. Daily Orchestrator`, `OIS Scholarships - 4. Document Drafting`.
- Use whatever IDs come back for the rest of that session only. Do not write them into any file.

Before making any change, pull the live workflow you are about to touch and compare it against its repo export in `workflows/ois_scholarships_*.json`. If they differ, stop and report the drift; the live OIS workflows are built and maintained on the instance, so do not re-import a repo file over them without an explicit spec from Ayodele. docs/node_groups.md is the canonical group source; after any re-import, re-apply the affected workflow's groups with one setNodeGroups call (it replaces the whole group set, not additive). Keep credential names stable and do not rename a credential without a spec.

At the end of a session, if anything was changed on the live canvas rather than through a repo file edit, export the live workflow, overwrite the matching `workflows/ois_scholarships_*.json`, commit, and push, before ending the session. An edit that stays live-only and uncommitted is invisible to the repo.

`workflows/Scholarship Tracker.json` is a legacy export of the retired single-workflow design. There is no live counterpart; never re-import it.

## Data store

Note 2026-12-11: written for the legacy single-workflow design. The OIS Scholarship workflows write to a `Sheet1` tab plus OIS data tables (`ois_scholarships`, `ois_drafts`, `ois_tenants`, `ois_observability`), archive expired rows to an Archived tab, and keep reminder state in `Last Reminder` / `Event ID` columns. Verify sheet and table names against the live workflows before the next change to the scraper or reminder path.

Google Sheet: Ayodele Scholarship Tracker

https://docs.google.com/spreadsheets/d/1kcvjyGnvpDDgvnTSDPb8uyd_cW8vm5J1JH6fyxjiRqA/edit

Tab: `Sheet1` (`gid=0`).

Headings the scraper writes: `Programme`, `University`, `Country`, `Field`, `Funding Type`, `Benefits`, `Degree Level`, `Eligibility Notes`, `Documents Required`, `Deadline`, `Status`, `Date Applied`, `Referees Contacted`, `Priority`, `Link`, `Link URL`.

Reminder columns already used by the live nodes: `Last Reminder`, `Event ID`.

`Link` is a `=HYPERLINK("…", "Apply")` formula. `Link URL` is the same address in plain text. Reminder write-back matches `Programme`, because the `Link` cell never equals its plain URL.

Status dropdown: `Not Started`, `Researching`, `Documents in Progress`, `Submitted`, `Interview Stage`, `Accepted`, `Rejected`.

Priority dropdown: `High`, `Medium`, `Low`.

## Hard constraints

- Masters only. Do not append Undergraduate, Bachelor's, or PhD-only rows. A category that includes Masters alongside PhD stays.
- Run deterministic title, eligibility, and duplicate checks before any AI call. AI fills missing fields from a compact excerpt, and judges only the uncertain duplicate band.
- Dropping an ineligible listing, a duplicate, or a non-Masters row is intentional. Do not copy the clean-energy rule that nothing may be dropped.
- Unreachable detail pages are still appended through `Mark Unreachable`. Do not silently skip them unless a spec says so.
- Status and Priority values must stay inside the sheet dropdowns.
- Reminder email recipient stays `bigsmartt@protonmail.com` unless a spec changes it. Thresholds in the current code are 30, 14, 7, 3, and 1 days. Day math uses `Africa/Lagos`.
- Build only what the current phase spec says. Do not implement ahead.
- The repo exports `workflows/ois_scholarships_*.json` mirror the live Scholarship workflows. On drift, report it in claude.md before changing anything; live is the built system and repo files are the mirror, not a forced overwrite. Re-import does not preserve node groups, re-apply the groups from docs/node_groups.md after any re-import.

- Every agent that changes a workflow, script, or prompt must execute it and wait until that run finishes. A graph-only or JSON-only check is not verification. Use `execute_workflow` in `manual` mode, then `get_workflow_execution` until the status is success or error. Inspect the nodes the change was supposed to reach.
- If a check needs Gmail, Calendar, Sheets, or another app the agent can reach through MCP, the agent checks it. If the agent cannot reach that app, ask Ayodele to confirm receipt, and wait for that answer before calling the work confirmed.
- When a run is confirmed, append the result to `claude.md` so Claude can decide what is next, then commit every change and push `main`. Do not leave a confirmed run uncommitted.

## Roles

- Architect: Claude. Writes the phase spec under `docs/` and the decisions in `claude.md`. Does not implement.
- Implementer: Grok. Builds exactly what `.pipeline/spec.md` scopes after Ayodele accepts it. Does not redesign and does not answer open questions.
- Grok assumes the architect role only when Claude is not available, or when Ayodele says so in the current session. Otherwise Grok does not write the spec, does not choose the merge design, and does not fill OPEN QUESTIONS.
- Claude is the architect and the advisor for architectural calls and risky second opinions. Routine coding decisions (names, n8n expression syntax, a straightforward IF wire) stay with the implementer. Use `get_workflow_sdk_reference` and `get_workflow_best_practices` for those. Do not ask Claude to make them.

Ayodele passes `claude.md` between sessions. Grok writes every finding and reply for Claude in `claude.md` in the same turn, labeled with the date and `From: Grok`. A chat-only reply does not count. Keep Claude's earlier text in the file. Append. Do not replace it. `grok.md` can hold a short implementer status, and it is not a substitute for the reply in `claude.md`. Durable rules belong in this file and in the phase spec, not only in the mailbox.

## Four-agent pipeline (`.claude/`, `.pipeline/`)

- Roles: planner (architect, Claude) then coder (implementer, Grok) then tester then reviewer (read-only gate). Contracts live in `.claude/agents/*.md`. Run one phase with `.claude/commands/ship.md`.
- Handoffs flow through `.pipeline/spec.md`, then `changes.md`, then `test-results.md`, then `review.md`. Confirm each file exists before starting the next stage.
- Tester executes the live workflow through MCP and records the execution id, node path, and Pass/Fail. Tester never patches implementation. Reviewer never edits, ends with `Verdict: SHIP | NEEDS WORK | BLOCK`, and never merges. After a confirmed SHIP, Grok commits and pushes.
- `docs/phase*.md` is the durable spec. `.pipeline/spec.md` is the working copy. On conflict the docs file wins. Clear `.pipeline/` working files between phases.

## Process

1. Architecture and phase specs are written by Claude and dropped into this repo as markdown under `docs/`.
2. Grok implements exactly what the current spec scopes, nothing more, then executes the live workflow and waits for the run to finish.
3. Update `docs/changelog.md` on every meaningful change in the same turn. Do not create a second changelog. Record what changed, where it lives, failures reversed, and assumptions.
4. After the run is confirmed, append the evidence to `claude.md`, a short status to `grok.md`, then commit all changes and push. If Gmail or another app is involved and MCP cannot see it, ask Ayodele to check that app and wait for the answer.
5. Tag every implemented feature or phase in git (for example `phase-4`, `phase-5`, or `feature-<name>`), pointing at the commit that ships it, and push the tag with the commit. A feature without a tag is not finished.

## Tool use rule

If you have access to a tool that can complete a step, use it. Do not tell Ayodele to do it manually when you have the access to do it yourself. Only fall back to asking after a real access or permission error, and say what you attempted and what failed.

## Naming conventions

snake_case for new file names, folder names, and workflow variables. Leave existing workflow JSON names as they are.

## Writing style (changelog entries, commit messages, captions)

No em dashes or long dashes. Avoid stock phrases. Keep it plain, direct, and specific.

## Inbox

`prompt.txt` is the standing inbox. Ayodele pastes n8n node JSON and test notes there. Agents read it rather than asking for a retype.
