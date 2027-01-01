# Fix Spec: Progress bar and resume for the other long commands (`resume-skill-runs-phase2`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2027-01-01 | `"1"`, to *"Type 1 if you want to approve the updated phase 2 spec"*. Reopened after `review-and-report-progress-bar`: `"1"`, to *"Type 1 if you want to add these three changes to the phase 2 spec"*. Needs approval again. Earlier: `"1"`, to *"Type 1 if you want to approve the phase 2 spec"*. Drafted on `"1"`, to *"Type 1 if you want to write the phase 2 spec"* |
| 2a — Build & Polish | Ready for review | 2027-01-01 | Steps 1–3 committed in agents worktree (`188832e`, `f22bd49`, `2f75ade`); 638/638 tool tests pass; Trials 1–4 matched. |
| 2b — Checkpoint & Review | PASS | 2027-01-01 | built by Gemini Helium (Medium); Commit `66f17671`, `agents@0c8920d` (steps `188832e`, `f22bd49`, `2f75ade`, fixes `0c8920d`). Adversary Grok (`grok-4.7`) PASS. |
| Archived | Implemented | 2027-01-01 | Archived to `plans/fixes/shipped/resume-skill-runs-phase2/`; `agents` merged to `main` at `0c8920d`. |

- **Track:** `Process / Tooling`
- **Source:** phase 2 of [`resume-skill-runs`](../shipped/resume-skill-runs/DESIGN.md); Vijay, 2027-01-01: *"if that works, also trigger the phase 2 of it for all the commands"*
- **Size:** `L` · one tool, three state scripts, seven skill texts

## Decision Log
- **2027-01-01:** All seven long commands: `build`, `verify-build`, `check-daily`, `bug-run`, `check-features`, `check-feature`, `check-app-health`. The first three keep the priority of 2026-12-31. `bug-run` and `check-features` were not in the outline and are placed by Claude.
- **2027-01-01:** Where a script already keeps the state (`night.mjs`, `bug-run.mjs`), that script prints the block from it. Rejected: a second record in `.reports/progress/`, which could disagree.
- **2027-01-01:** Build only after the bars of phase 1 have been seen in a real `/check-code` run.
- **2027-01-01 (after `review-and-report-progress-bar`):** No result without a closed bar, and commands that run other commands pass the bar up. The script also reports ticks that all landed at once; it blocks nothing (an instruction to tick as you go was not approved for `review-and-report`).
- **2026-12-31 (from phase 1):** No estimate of the time left.

## 1. Problem & Root Cause
`progress-bar-in-chat` shows a bar in the chat for `/check-code` and `/check-ui` only (`tools/progress.mjs`, `SKILLS`). The other long commands show none, and `build`, `verify-build`, `check-features`, `check-feature` and `check-app-health` keep no list of what is done, so a stopped run starts over.

## 2. Proposed Fix & Files Touched
All in `$AGENT_HOME/agents`.

**The same rules as phase 1, for every command below:** the script prints the chat block at the start, at each stage change, at each quarter of the items and at the end; the agent copies it into its reply; a run does not close with an unticked item (`BLOCKED` or `N/A` with the reason); if the script fails, the command goes on.

**Three more rules,** from the runs of 2027-01-01:
1. **No result without a closed bar.** A command that gives a verdict or a report shows the block from `done` above it. Whoever receives the result (a parent, the other agent, `--sign-off`) does not accept it without that block. If the script itself fails, go on and say so.
2. **Nested runs pass the bar up.** `verify-build`, `check-daily`, `check-features` and `bug-run` copy the inner command's block into their own reply. Their fixed endings ("end with this block") say that the bar sits above it.
3. **Ticks all at once are reported.** When every item was ticked within 10 seconds and there are more than three, the block from `done` adds the line `note        all <n> ticks at once`. The run still closes. This covers `check-code` and `check-ui` too.

Built in this order, one commit for each step:

**Step 1: `build` and `verify-build`** (`progress.mjs`, their two `SKILL.md`)

| Command | Items | Stages |
| :--- | :--- | :--- |
| `build` | The files and parts in the spec's §2, its tests, and docs or Trial | `read`, `build`, `verify`, `polish` |
| `verify-build` | Its own steps, named like its clock rows: tests, check-code, check-ui, agreed fixes, record | `tests`, `review`, `fix`, `record` |

- A restarted `build` goes on at the first unticked item. Uncommitted files of that run are shown, not thrown away.
- When `verify-build` hands over to the other agent, it shows its bar with the review steps open, and the run stays open until they come back.
- The runs of `check-code` and `check-ui` stay their own, as now.

**Step 2: the commands of the day**

| Command | The bar counts | Printed by |
| :--- | :--- | :--- |
| `check-daily` | Waiting fixes, then finished features | `night.mjs` (`fixes-next`, `next`, `report`), from its own state |
| `bug-run --fix` | Bugs of the run | `bug-run.mjs` (`do next`, `do result`, `do stop`), from its run state |
| `bug-run --prepare` | Chosen bugs | `progress.mjs` |
| `check-features` | One item for each feature | `progress.mjs`, ticked when its report counts |

`chatBlock` in `progress.mjs` is shared, so all bars look the same. `--sweep` and `--qualify` are conversations and get no bar.

**Step 3: `check-feature` and `check-app-health`** (`progress.mjs`, their two `SKILL.md`)
- `check-feature`: the `R#` and `T#` of its two lists; stages are its phases. `--sign-off` counts the rows of the answer table.
- `check-app-health`: the picked scenes, then each finding to fix; stages are its phases.

**Tests:** in `progress.test.mjs`, `night.test.mjs` and `bug-run.test.mjs`, for each new command and each moment a block is printed.

**Not covered:** `ship-build`, `wrap-daily`, `prepare-daily`, `ideate` and the micro-batch commands (short, mostly conversation, or with a status command of their own). While a sub-agent runs, its bar is seen only when it reports.

## 3. Track Checklist (Process / Tooling)
- [x] **Where it lives:** spec in `DeepForagers`, into `20270101`. Code in `$AGENT_HOME/agents` (`tools/progress.mjs`, `tools/night.mjs`, `tools/bug-run.mjs`, their tests, seven `SKILL.md` and their references where the step is written there), into its `main` on a separate OK.
- [x] **Who runs it:** all four agents, inside these commands.
- [x] **What it can change:** its own run files in `.reports/progress/`. What `night.mjs` and `bug-run.mjs` record or merge stays as it is; they only print more.
- [x] **Trial** (throwaway clone of DeepForagers with the built tools):
  1. `progress.mjs start build --for trial --agent claude --items <8 items>`, tick five, stop; `start` again as `antigravity` → it names the run, shows `5/8` and changes nothing.
  2. The same `start`, quarter ticks and refused `done` for `verify-build`, `check-features`, `check-feature`, `check-app-health` and `bug-run --prepare`.
  3. `night.mjs` and `bug-run.mjs` on the test fixtures with two items → a block with `0/2`, `1/2`, `2/2`; their state files are the same as without the block.
  4. A run whose items are all ticked at once → the block from `done` has the `note` line; ticks spread over more than 10 seconds → no line.
  5. One real agent run for each build step shows bars in its replies: step 1 `/build` and `/verify-build`, step 2 one of the daily commands or `bug-run` (when the user next runs one), step 3 `check-feature`. Done only when the user has seen them.
- [x] **Undo:** `git -C $AGENT_HOME/agents revert <the three commits>`.

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `node --test tools/*.test.mjs` | 639/639 pass | 2027-01-01 | In agents worktree at `0c8920d` (by Grok round 2; earlier 638/638 at `2f75ade`) |
| Trial (replaces the browser check and `/check-ui`) | PASS (Trials 1–4); Trial 5 pending | 2027-01-01 | Builder matched & Grok repeated Trials 1, 2, 4 at `0c8920d`; Trial 3 covered by `night.test.mjs` & `bug-run.test.mjs` CLI tests (state keys unchanged). Trial 5 waits for real agent runs for each step. |
| Local checkpoint commit | `66f17671`, `agents@0c8920d` | 2027-01-01 | Step commits `188832e`, `f22bd49`, `2f75ade`; round 1 fix commit `0c8920d` |
| `/check-code 20270101 plans/fixes/resume-skill-runs-phase2` | PASS | 2027-01-01 | By Grok (review-only). Reviewed 66f17671, agents@2f75ade, fixes verified at 66f17671, agents@0c8920d; Must-Fix: 0; open: none; listed: N1 |
| `/check-ui` | `N/A — nothing shipped changed` | | Tool only |
