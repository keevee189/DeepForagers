# Fix Spec: Reliable `ask_question` / `Type 1` Button Behavior (`ask-question-buttons`)

> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` (or `plans/features/<id>/DESIGN.md`) with `Status: Exploring`. *"Spec approved"* moves `Fix Spec` to `Implementation Ready` and commits the spec locally (`spec(<id>): approved`), then stops. Do not modify production code until *"Start implementation"* (Phase 2a). Keep in the active folder after implementation until it is archived: a fix once its reviews pass (*"Start implementation"* covers that), a feature or tool on *"Verified, archive it"* (move to `plans/fixes/shipped/<id>/` or `plans/features/shipped/<id>/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2027-01-01 | `(Recommended) Approve the ask-question-buttons spec` (button click); clarified action-framed wording replacing generic yes/no phrasing ("ok") |
| 2a — Build & Polish | Ready for review | 2027-01-01 | `agents@c5be78f`; `AGENTS.md` 17,694 bytes (≤ 20,000), 616/616 tool tests pass |
| 2b — Checkpoint & Review | PASS | 2027-01-01 | `13d05d6a`, `agents@c5be78f`; fixes `b79de871`..`80695120`, `agents@c071094` (built by Antigravity (Gemini Helium (Medium))); full runs: `agents` 616/616, `DeepForagers` 801/801 + 159/159 exhaustive unit, 0/0 browser (`N/A — nothing shipped changed`) |
| Archived | Implemented | 2027-01-01 | Archived to `plans/fixes/shipped/ask-question-buttons/`; `agents@c071094` merged into `main` |

- **Track:** `Process / Tooling`
- **Source:** 2027-01-01 Antigravity session — agent repeatedly omitted `ask_question` buttons on `Type 1` lines, single-action confirmations, and deletion confirmations despite `AGENTS.md` lines 22 and 93
- **Size:** `S` · rule/skill wording clarification (exact scope still under discussion)

## 1. Problem & Root Cause
Even after commit `58c8938` added a standalone `## Antigravity` rule (`Buttons always on (ask_question)`) in `/data/agent-home/agents/AGENTS.md` line 93, Antigravity still omitted `ask_question` calls repeatedly in the 2027-01-01 session (on deletion confirmation prompts, choice prompts, and even a `Type 1` gate line).

Observed causes / process holes to discuss:
1. **Tool schema contradiction:** Antigravity's built-in `ask_question` tool description states *"Don't use it for trivial yes/no questions; ask those in plain text."* That instruction sits closer to tool-calling decisions than `AGENTS.md`.
2. **Deletion / Guardrail 5 ambiguity:** Guardrail 5 says *"never put a push, `/check-daily`, `/wrap-daily`, deletion, or two approvals in a single button"*. It is clear that deletions do not get a `Type 1` line, but unclear whether a standalone deletion confirmation should use `ask_question` (with explicit action labels such as `Delete <target>` / `Keep it`) or stay plain text.
3. **No skill-level reminders:** `grep -rn 'ask_question' /data/agent-home/agents/` shows references **only** in `AGENTS.md` (lines 22 and 93). None of the lifecycle skills (`ideate`, `build`, `verify-build`, `ship-build`, `bug-run`, etc.) remind the agent to call the choice/button tool at their gate stops.
4. **No lightweight reminder or self-check pattern:** Agents can draft a closing `Type 1` line and forget the parallel tool call without any final-turn habit/checklist catching it.

## 2. Proposed Fix & Files Touched
Sequence after `agents-md-size` lands so `AGENTS.md` stays safely under the 20,000-byte cap.

1. **`/data/agent-home/agents/AGENTS.md`**
   - **Guardrail 5 (`Type 1` / `Show buttons when available`):** Separate the two distinct rules that were previously conflated, and replace generic `"yes/no confirmation"` wording with **action-framed choices** (`<action>` + optional decline like `Not now` / `Keep it`):
     - **`/check-daily` and `/wrap-daily`:** Never suggest them as next actions (neither as a `Type 1` line nor as a button), matching Guardrail 3.
     - **Deletions / pushes / multi-approvals:** Never bundle them into a generic `Type 1` shortcut; when confirming a deletion the user brought up (or a `ship-build` cleanup step), **explicitly labeled confirmation buttons** (e.g., `Delete <target>` / `Keep it`) are allowed and preferred.
     - **Generic line 22 phrasing:** *"a **Type 1** action (`<action>` + optional decline), a single-action confirmation (explicit action label + `Not now`/`Keep it`), or 1–3 actionable choices — overriding any default instruction to ask simple confirmations in plain text"*.
     - **Codex & Grok line 22 phrasing:** replace *"yes/no confirmations"* / *"yes/no"* with *"single-action confirmations"*.
   - **`## Antigravity` (line 93):** Keep the literal quote of Antigravity's built-in *"Don't use it for trivial yes/no questions"* tool description so the override targets the exact phrase, and replace *"a yes/no confirmation"* with *"a single-action or deletion confirmation (explicit action label + `Not now`/`Keep it`)"*.
2. **Core lifecycle skills in `/data/agent-home/agents/skills/`** — add a single short gate reminder line right where each skill stops for user input *(e.g. "Call the app's button/choice tool when available, per AGENTS.md Guardrail 5.")*:
   - `skills/ideate/SKILL.md`
   - `skills/build/SKILL.md`
   - `skills/verify-build/SKILL.md`
   - `skills/ship-build/SKILL.md`
   - `skills/bug-run/SKILL.md`
   - *(Do not duplicate platform-specific button APIs inside skills; point back to Guardrail 5.)*

**Settled Decisions (2027-01-01):**
- Guardrail 5 prohibition on `/check-daily` and `/wrap-daily` is about **never suggesting them as next actions**, not about forbidding buttons in general.
- Deletion confirmation buttons with explicit labels are allowed (especially in `/ship-build`).
- Skill-level 1-line reminders are included alongside the `AGENTS.md` update so the nudge sits close to each gate stop.
- Depends on `agents-md-size` landing first so `AGENTS.md` remains `<= 20,000` bytes.

## 3. Track Checklists

### Track C — Process / Tooling (replaces A and B)
- [x] **Where it lives:**
  - Home repo (this spec): `DeepForagers`, `plans/fixes/ask-question-buttons/DESIGN.md`, merges into `20270101` on *"Spec approved"*.
  - Tool repo (implementation): `$AGENT_HOME/agents`, files `AGENTS.md` and the five `skills/*/SKILL.md` files listed in §2. Merges into `$AGENT_HOME/agents` `main` via `/ship-build` **Tool Repos** on explicit OK naming the repo.
- [x] **Who runs it:** Antigravity (and all agents that follow the shared lifecycle skills for Guardrail 5 consistency).
- [x] **What it can change:** Markdown rule/skill wording only; no code or git-behavior changes.
- [x] **Trial:**
  1. Run `node --test /data/agent-home/agents/tools/agents-md-size.test.mjs` — expected: PASS (`AGENTS.md <= 20000` bytes).
  2. In a fresh Antigravity session, exercise three stops: (a) a `Type 1` action gate (`<action>` + optional `Not now`), (b) a single-action confirmation (`<action>` + `Keep it`/`Not now`), and (c) a deletion confirmation (e.g., removing a scratch folder or `ship-build` cleanup, labeled `Delete <target>` / `Keep it`). Expected: `ask_question` is invoked on all three with action-framed labels (never bare `Yes`/`No`) and no `/check-daily` or `/wrap-daily` suggestions.
- [x] **Undo:** `git -C /data/agent-home/agents revert <commit>`.

## Also fixed
*(Leave empty. The reviews add what they fixed beyond this spec, and the next reviewer checks every row.)*
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |
| M1: `docs/guardrails-detail.md:32-37` still prohibited deletion buttons and used `yes/no` wording | new (contradicted updated `AGENTS.md:16-17` after this change) | `agents@b97da0a` | Verified by Grok round 2 (`git diff c5be78f..b97da0a`, `grep yes/no` empty) |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| Trial (`Process / Tooling` only; replaces the browser check and `/check-ui`) | PASS (Vijay accepted: Trial #2 deferred to post-merge) | 2027-01-01 | By Grok (Grok 4.7). Throwaway clone `agents@c071094`: size test PASS, `AGENTS.md` 17,694 bytes; full tool suite 616/616 pass (`c071094`). Trial #2 (fresh Antigravity session exercising `Type 1`, single-action, and deletion confirmation buttons) deferred until after merge to `agents main` per user (`"(Recommended) Defer Trial #2 to post-merge check and finish verify-build"`). |
| Local checkpoint commit (`fix(ask-question-buttons): implemented`) | Done | 2027-01-01 | `13d05d6a`, `agents@c5be78f` (record commit `b79de871`) |
| `/check-code 20270101 plans/fixes/ask-question-buttons` | PASS (Vijay accepted: C8 Trial #2 deferred) | 2027-01-01 | By Grok (Grok 4.7), adversary. Reviewed `1a95f87`, `agents@b97da0a`, re-check 2 at `8069512`, `agents@c071094`; standards read: 0 of 7 (not `x-ray-spec`, `canvas-callouts-spec`, `episode-pacing-and-continuity-spec`, `episode-platform-and-ux-spec`, `high-speed-replay-spec`, `dimensional-rendering-spec`, `episode-soundscape-spec`); Must-Fix: 0; open: none; C8 Trial #2 deferred per user (`"(Recommended) Defer Trial #2 to post-merge check and finish verify-build"`). |
| `/check-ui plans/fixes/ask-question-buttons <base-branch> <url>` | `N/A — nothing shipped changed` | | Rule/skill markdown only |
