# Fix Spec: Per-Agent Type 1 Button Definitions (`type1-button-per-agent`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-31 | *"ok. may be a good idea to make it also into a quck tool spec. that way, we can exactly update what the definiton is for each of the agents. So write tht spec, make the changes and commit it all."* |
| 2a — Build & Polish | Implemented | 2026-12-31 | Antigravity clause added to `$AGENT_HOME/agents/AGENTS.md` line 22; Codex clause drafted in this spec on 2026-12-31 at the user’s request: *"Read plans/fixes/type1-button-per-agent/DESIGN.md and add the Codex clause."* Claude clause added 2026-12-31 (`agents` `79a0064`); user: *"can you read in type1-button-per-agent spec and do what is needed for the claude agent"*. |
| Direct agents `main` commit | Approved | 2026-12-31 | *"it can go into the main. it is a quick change so we are directly doing it in the agents main branch"* (`cf9b998`). |
| 2b — Checkpoint & Review | Skipped (per Vijay) | 2026-12-31 | Wording-only micro task; user archived directly (`"micro task done. archiving"`). Commits in `agents` `main`: `f80d6e1` (Antigravity), `79a0064` (Claude), `cf9b998` (Codex). |
| Archived | Shipped | 2026-12-31 | *"micro task done. archiving"* — moved to `plans/fixes/shipped/type1-button-per-agent/`. |

- **Track:** `Process / Tooling`
- **Source:** Vijay request (2026-12-31) — make the global **Type 1** button rule explicit per agent so each agent knows how to present option `1` as a tappable button.
- **Size:** `S` · wording-only update to one bullet in `$AGENT_HOME/agents/AGENTS.md`

## 1. Problem & Root Cause
`$AGENT_HOME/agents/AGENTS.md` Guardrail 5 (`Show buttons when available`, line 22) establishes a single global trigger requiring agents to surface a button/multiple-choice control whenever a reply ends with a **Type 1** next step, yes/no confirmation, or 1–3 actionable choices.

However, each agent harness renders choices differently, and the rule did not specify how **Antigravity** (and **Codex** / **opencode**) should map the **Type 1** step onto a button labeled/numbered `1`. Without per-agent wording, agents may emit choices in inconsistent order, manually double-number options, or omit the button.

## 2. Proposed Fix & Files Touched
Keep the trigger global in `$AGENT_HOME/agents/AGENTS.md` Guardrail 5 (`Show buttons when available`) and maintain one short inline clause per agent:

| Agent | Status | Tool / Mechanism | Exact Definition in `AGENTS.md` |
| :--- | :--- | :--- | :--- |
| **Antigravity** | Done (2026-12-31) | `ask_question` | `**Antigravity:** pass the **Type 1** step as the first option in `ask_question` (prefixed with `(Recommended)`, unnumbered so the UI numbers it `1`) with a decline option such as `Not now`, so tapping `1` triggers that exact step.` |
| **Claude** | Done (2026-12-31) | `wrap_up` buttons / `AskUserQuestion` | `**Claude:** in the desktop app, when a reply ends with a **Type 1** line, call `wrap_up` first (also after a short answer), with the question in `ask`, the step as the first button and a decline such as `Not now` as the second. These buttons have no numbers and send their own words back, so label the first with the step (such as `Approve the spec`); a click on it counts like `1`. With lettered choices, the two most likely get the buttons. Use `AskUserQuestion` only when the work can't go on without an answer, and never in a run without the user, such as the nightly check. Without `wrap_up` (such as in the terminal), the **Type 1** line is enough.` |
| **Codex** | Done (2026-12-31) | `functions.request_user_input_async` | `**Codex:** when the chat offers a choice control, use it before the final reply. For a **Type 1** prompt, offer the exact action as the first option (for example, Approve the spec) and Not now as the second. Keep the **Type 1** line in the reply. Selecting the action counts as approval for that step. A preselected option counts only after the user submits it. Use the same control for yes/no confirmations and 1–3 actionable choices. If the control is unavailable, present the choices in plain text.` |
| **opencode** | Optional / N/A | Plain text `1` | *(No button tool; plain text **Type 1** line applies.)* |

**Files touched:**
- `$AGENT_HOME/agents/AGENTS.md` (line 22 — Guardrail 5, `Show buttons when available`)
- `plans/fixes/type1-button-per-agent/DESIGN.md` (this spec, in `DeepForagers`)

## 3. Track Checklists

### Track C — Process / Tooling (replaces A and B)
- [x] **Where it lives:** `$AGENT_HOME/agents/AGENTS.md` (`main` branch, line 22) and `DeepForagers/plans/fixes/type1-button-per-agent/DESIGN.md` (day branch `20261231`).
- [x] **Who runs it:** All agents reading global `$AGENT_HOME/agents/AGENTS.md` (Antigravity, Claude Code, Codex, opencode).
- [x] **What it can change:** Wording-only instruction in `AGENTS.md` (no code, scripts, branches, or deletions).
- [x] **Trial:** N/A — wording only. (Verify visually on next Type 1 prompt in each agent that option `1` maps cleanly to the Type 1 action.)
- [x] **Undo:** `git revert <commit>` in `$AGENT_HOME/agents` (and remove this spec folder if discarded).

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | N/A | 2026-12-31 | Wording-only tooling spec (`AGENTS.md` + `DESIGN.md`) |
| Trial (`Process / Tooling` only) | N/A — wording only | 2026-12-31 | Verified `git diff AGENTS.md` matches the Antigravity row above |
| Local checkpoint commit (`fix(type1-button-per-agent): implemented`) | Done | 2026-12-31 | Committed in `$AGENT_HOME/agents` (`main`) and spec in `DeepForagers` (`20261231-type1-button-per-agent`) |
| Codex clause spec commit | Recorded | 2026-12-31 | `docs(type1-button-per-agent): record Codex clause`. User: *"can you commit and update the design doc"*. |
| `/check-code <base-branch> plans/fixes/type1-button-per-agent` | PASS (Vijay accepted: wording-only) | 2026-12-31 | Skipped per Vijay ("micro task done. archiving"); commits in agents `main`: `f80d6e1` (Antigravity), `79a0064` (Claude), `cf9b998` (Codex) |
| `/check-ui` | N/A — nothing shipped changed | 2026-12-31 | Global `AGENTS.md` wording only |
