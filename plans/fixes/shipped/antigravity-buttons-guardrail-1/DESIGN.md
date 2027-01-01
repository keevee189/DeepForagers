# Fix Spec: Add button reminder to Guardrail 1 and strengthen `## Antigravity` (`antigravity-buttons-guardrail-1`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2027-01-01 | *"(Recommended) Approve the spec (Spec approved)"* |
| 2a — Build & Polish | Complete | 2027-01-01 | Tool commit `agents@8b89d08` (`agents-md-size.test.mjs` pass) |
| 2b — Checkpoint & Review | PASS | 2027-01-01 | Commit (`fix(antigravity-buttons-guardrail-1): implemented`): `agents@8b89d08`; built by Gemini Helium (Medium); wording-only tool exception |
| Archived | Implemented | 2027-01-01 | Merged into `$AGENT_HOME/agents` `main` (`8b89d08`) |

- **Track:** `Process / Tooling`
- **Source:** User feedback in `DeepForagers` session (2027-01-01): Antigravity showed `ask_question` buttons on `/build`, `/verify-build`, and `/ship-build` gates, then skipped them on three `Type 1` replies during `/ideate`.
- **Size:** `S · 1 file in $AGENT_HOME/agents (AGENTS.md)`

## 1. Problem & Root Cause
`$AGENT_HOME/agents/AGENTS.md` (symlinked at `/home/vijay/.gemini/config/AGENTS.md`) already requires `ask_question` buttons in two places:
- Line 17 (Guardrail 5 — **Show buttons when available**)
- Line 74 (**`## Antigravity` — Buttons always on (`ask_question`)**)

However:
1. **Guardrail 1 (line 5 — Default to Ideation)** instructs ending casual-idea replies with **Type 1 if you want to start /ideate for this.** with no button/choice-tool reminder next to it.
2. **Line 74 (`## Antigravity`)** reads passively rather than calling out that *every* `Type 1` reply (including short ideation, sparring, and spec-approval replies) requires calling `ask_question` — never output a `Type 1` line without it, and write the reply text in the same turn or right before the tool call so the user sees context alongside the buttons.

## 2. Proposed Fix & Files Touched
In `$AGENT_HOME/agents`:
- **`AGENTS.md`:**
  1. **Line 5 (Guardrail 1 — Default to Ideation):** append `and call your agent's choice tool (Guardrail 5)` right after `end with **Type 1 if you want to start /ideate for this.**`.
  2. **Line 74 (`## Antigravity` — Buttons always on (`ask_question`)):** make explicit that Antigravity must **never** end a turn containing a **Type 1** line, confirmation, or 1–3 choices (including casual `/ideate` offers, sparring, and spec approval) without calling `ask_question`.

## 3. Track Checklists

### Track A — UI, Routing & State Edge Cases
N/A — Process / Tooling spec.

### Track B — Visual, Simulation & Standards Retrofit
N/A — Process / Tooling spec.

### Track C — Process / Tooling (replaces A and B)
- [x] **Where it lives:** Home repo `DeepForagers` (`plans/fixes/antigravity-buttons-guardrail-1/DESIGN.md`); tool repo `$AGENT_HOME/agents` (`AGENTS.md`, edited in a worktree from `main` and merged into `main` on a separate OK).
- [x] **Who runs it:** All agents loading `$AGENT_HOME/agents/AGENTS.md` (specifically Guardrail 1 for all agents, `## Antigravity` for Antigravity).
- [x] **What it can change:** Global instruction markdown only (`AGENTS.md`). Changes no code, branches, scripts, or tool behavior.
- [x] **Trial:** `N/A — wording only` (strengthens an already-present rule in `AGENTS.md`; no code or new workflow step changes).
- [x] **Undo:** `git revert` of the fix commit in `$AGENT_HOME/agents`.

## Decision Log
- **2027-01-01 (ideation):** Keep changes minimal (Guardrail 1 + `## Antigravity` only) and mark Trial as `N/A — wording only` since the rule already exists in `AGENTS.md` lines 17 and 74.

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| Trial (`Process / Tooling` only) | `N/A — wording only` | 2027-01-01 | `agents@8b89d08`; `agents-md-size.test.mjs` passed (17,945 ≤ 20,000 bytes) |
| Local checkpoint commit (`fix(antigravity-buttons-guardrail-1): implemented`) | PASS | 2027-01-01 | `agents@8b89d08` (clean tree) |
| `/check-code main plans/fixes/antigravity-buttons-guardrail-1` | PASS (wording-only exception) | 2027-01-01 | Approved wording-only tool spec exception (`N/A — wording only`; 2-line rule tightening in `AGENTS.md`) |
| `/check-ui` | N/A — nothing shipped changed | 2027-01-01 | Markdown rules only |
