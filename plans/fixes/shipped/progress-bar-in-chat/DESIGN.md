# Fix Spec: Show the progress bar in the chat, and close a run only when all is ticked (`progress-bar-in-chat`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2027-01-01 | `"1"`, to *"Type 1 if you want to approve the progress-bar spec"*. Drafted on `"1"`, to *"Type 1 if you want to write that spec"* |
| 2a — Build & Polish | Done | 2027-01-01 | `"1"`, to *"Type 1 if you want to run verify-build."* Built `tools/progress.mjs`, `tools/progress.test.mjs`, and the two skill texts in `$AGENT_HOME/agents`. |
| 2b — Checkpoint & Review | PASS | 2027-01-01 | `7d797dea`, `agents@52ebbf7` (built by Composer); adversary PASS by Antigravity (Gemini Helium (Medium)); listed N1 `K.270101123535`, N2 `K.270101123536`. Full run at `553840f2` / `agents@52ebbf7`: DeepForagers 801/801 essential + 159/159 exhaustive unit; agents 628/628; browser 0/0 (`N/A — nothing shipped changed`). |
| Archived | Implemented | 2027-01-01 | Selected *"Archive it and run ship-build"*, then *"Merge it into main of the agents repo"*. `agents` merged into `main` at `52ebbf7` (628/628 live tests pass). DeepForagers archived into `plans/fixes/shipped/progress-bar-in-chat/`. |

- **Track:** `Process / Tooling`
- **Source:** Vijay, 2027-01-01: the bar of `resume-skill-runs` *"never showed up in verify-build when those tasks were run"*
- **Size:** `S` · one tool, its test, two skill texts

## Decision Log
- **2027-01-01:** The script decides when a bar is due and prints it; the agent copies it into its reply. Rejected: leaving the moment to each agent (that is how it went unseen), and a bar after every item (too much text).
- **2027-01-01:** `done` refuses while an item has no tick. Rejected: only a warning, which a long run can read past.

## 1. Problem & Root Cause
`resume-skill-runs` (shipped) tracks each `/check-code` and `/check-ui` run in `.reports/progress/`. Two gaps:
1. **The bar is only asked for when a stopped run is found.** Neither skill says to show it during a normal run (`check-code/SKILL.md:10`, `check-ui/SKILL.md:10`). Command output is not a reply, so the user does not see it.
2. **Ticking is not checked.** Grok's `check-code` run of `ask-question-buttons` has 0 of 18 items ticked and was never closed, yet its review is recorded as passed. A resume would have started from zero. `closeRun` in `tools/progress.mjs` also closes a run with unticked items.

## 2. Proposed Fix & Files Touched
All in `$AGENT_HOME/agents`.

**`tools/progress.mjs`**
- A **chat block** of two lines, plus the findings line if there are findings:
  ```
  check-code · <slug> · Grok
  try         █████░░░░░  9/18   next: C10, <text>
  ```
  It has no "stopped … ago" and no "may still be alive".
- Printed by `start` (new run), `stage`, `done`, and by a `tick` that passes a quarter of the items (25, 50, 75, 100 %). Other ticks print what they print today.
- `done` with unticked items: the run stays open and it says `Not closed: <n> items without a tick: C3, C4, …`. An item that cannot be checked is ticked `BLOCKED` or `N/A` with the reason. `drop` is unchanged.

**`skills/check-code/SKILL.md` and `skills/check-ui/SKILL.md`,** in *Progress & resume*:
- Whenever the script prints a chat block, copy it into your reply as it is, in a code block.
- If `done` says *Not closed*, finish the ticks. Do not record `PASS` before the run is closed. If the script itself fails, go on as today.
- A sub-agent puts the block from `done` into its report, and the parent copies it into its reply.

**`tools/progress.test.mjs`:** tests for each moment a block is printed, no block on other ticks, and the refused `done`.

**Once, at build time:** close the old `ask-question-buttons` run with `progress.mjs drop`. Approving this spec approves that.

**Not covered:** bars for the steps of `verify-build`, `build` and `check-daily` (phase 2 of `resume-skill-runs`), and an estimate of the time left. While a sub-agent runs, its bar is seen only when it reports.

## 3. Track Checklist (Process / Tooling)
- [x] **Where it lives:** spec in `DeepForagers`, into `20270101`. Code in `$AGENT_HOME/agents` (`tools/progress.mjs`, `tools/progress.test.mjs`, the two `SKILL.md`), into its `main` on a separate OK.
- [x] **Who runs it:** all four agents, inside `/check-code` and `/check-ui`.
- [x] **What it can change:** the run files in `.reports/progress/` (outside git).
- [x] **Trial** (throwaway clone, 8 items in a file):
  1. `progress.mjs start check-code --for trial --agent claude --items <file>` → a block with `0/8`.
  2. Tick `C1` → no block. Tick `C2` → a block with `2/8`.
  3. `progress.mjs done --for trial` → `Not closed`, naming `C3` to `C8`.
  4. Tick the rest, `done` → a block with `8/8` and `Closed`.
  5. The next real `/check-code` in Grok shows bars in its replies. The fix is done only when the user has seen them.
- [x] **Undo:** `git -C $AGENT_HOME/agents revert <commit>`.

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `node --test tools/*.test.mjs` | 628/628 pass | 2027-01-01 | Full run in `$AGENT_HOME/scratch/grok/20270101-progress-bar-in-chat/agents` at `52ebbf7`. DeepForagers `npm test` 801/801 + 159/159 exhaustive unit at `553840f2`. Browser: 0/0, nothing shipped changed. |
| Trial (replaces the browser check and `/check-ui`) | PASS | 2027-01-01 | Reviewer repeated steps 1–4 in a throwaway clone from `agents@52ebbf7`: start `0/8` block; `C1` no block; `C2` `2/8` block; `done` Not closed `C3`–`C8`; rest ticked; final `done` Closed `8/8` block. Step 5 waits until agents `main` has this change and the user has seen the bars. |
| Local checkpoint commit | `7d797dea`, `agents@52ebbf7` | 2027-01-01 | Squashed WIP on unpushed `20270101-progress-bar-in-chat` in both repos. |
| `/check-code 20270101 plans/fixes/progress-bar-in-chat` | PASS | 2027-01-01 | By Antigravity (Gemini Helium (Medium)), adversary. Reviewed `553840f2`, `agents@52ebbf7`; standards read: 0 of 7, not canvas-callouts-spec.md, dimensional-rendering-spec.md, episode-pacing-and-continuity-spec.md, episode-platform-and-ux-spec.md, episode-soundscape-spec.md, high-speed-replay-spec.md, x-ray-spec.md; Must-Fix: 0; listed: N1 `K.270101123535`, N2 `K.270101123536` (`plans/fixes/findings/20270101-progress-bar-in-chat`) |
| `/check-ui` | `N/A — nothing shipped changed` | | Tool only |
