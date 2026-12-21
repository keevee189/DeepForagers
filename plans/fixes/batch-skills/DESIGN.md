# Fix Spec: Batch skills — build, run and status without arguments (`batch-skills`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Exploring | 2026-12-21 | Draft. *"Spec approved"* → `Implementation Ready` + commit `spec(batch-skills): approved` |
| 2a — Build & Polish | Pending | | Trigger: *"Start implementation"*. **Not before batch `20261221-micro-night-1` has finished running** (§6) |
| 2b — Checkpoint & Review | Pending | | Commit (`fix(batch-skills): implemented`): |
| Archived | Pending | | |

- **Track:** Process / Tooling (Track A: N/A, no app UI; Track B: N/A, no visuals)
- **Code lives in:** the agents repo (`$AGENT_HOME/agents`), plus two docs in this repo

## 1. Problem & Root Cause
Running a batch of micro cards needs knowledge that is not written down, and input the user has to remember.

1. **Qualifying a batch is not codified.** The card rules are in `plans/fixes/micro/README.md`, but the steps are not. For `20261221-micro-night-1`, all six original candidates failed `micro-size`, and one describes a bug that, from reading the code, cannot happen as written.
2. **Card Status cannot be trusted alone.** Several Dec 14 cards already have a `fix(<id>)` commit but still say `Approved`.
3. **Dispatch needs a long input.** `/dispatch-fixes` takes a base branch and card ids, and `/check-fixes` takes a batch record, although both are always the same for the current batch.
4. **Nothing reports the state of a batch.** While `20261221-micro-night-1` was running (2026-12-21 10:21), its file said "Approved, not started" on both the daily and the batch branch. A skill that trusted the label would have started it twice.
5. **Progress is not in the batch file.** An agent cannot safely write it mid-run: the runner resets the tree after a failed card, and a stray commit makes a card look built.

## 2. Proposed Fix & Files Touched

### 2.1 The cycle
`/build-batch` → *"Spec approved, run it"* → `/run-batch` → `/check-fixes` → merge (Vijay). `/batch-status` works at any point. None of them needs an argument.

**One active batch at a time.** A new batch can only be built when the last one is final.

### 2.2 Batch file and states
One file per batch, `plans/fixes/micro/batches/<YYYYMMDD>-<slug>.md`, in the layout of [`20261221-micro-night-1.md`](../micro/batches/20261221-micro-night-1.md), with one machine-read line near the top: `- **State:** <state>`.

| State | Set by | Meaning |
| :--- | :--- | :--- |
| `Draft` | `build-batch` | Waiting for Vijay's approval |
| `Ready` | `build-batch`, on approval | The one runnable batch |
| `Running` | `run-batch` | Runner started |
| `Needs review` | runner (or `build-batch` after a crash) | Run over, at least one card built or failed |
| `Reviewed` | `check-fixes` | Verdicts in. Final once merged into the daily branch |
| `Did not complete` | `build-batch` | **Final.** The run died and built nothing |
| `Cancelled` | `build-batch`, only on Vijay's word | **Final.** A `Draft` or `Ready` batch that was replaced |

**Which copy counts:** if the batch branch exists and is not merged, the copy on the batch branch. Otherwise the copy on the daily branch. So `run-batch` never commits to the daily branch, and a fast-forward merge stays possible if nothing else lands there. While a batch runs, the daily copy still says `Ready`; `/batch-status` shows the real state and the path of the live file.

Older batch files without a `State` line are history and count as final.

### 2.3 Shared script: `tools/batch-status.mjs` (read-only)
The only place that decides the state. All the skills call it; none works the state out itself. It never writes, commits or stops anything. `--json` for the skills, plain text for people.

It compares the batch file, the batch branch and worktree, and the runner's `run.json` (§2.4):

| Finding | Verdict | Next step |
| :--- | :--- | :--- |
| No active batch | `none` | `/build-batch` |
| `Draft` | `draft` | Approve it |
| `Ready`, no batch branch | `ready` | `/run-batch` |
| Batch branch exists, no `run.json` | `starting` (under 15 min) or `start-failed` | Wait, or `/build-batch` to clean up |
| Runner alive, heartbeat fresh, step within its limit | `running` | Wait. Shows card n of N, minutes in, results so far |
| Runner alive, heartbeat over 2 min old or step over its limit + 2 min | `stuck?` | Vijay decides; the reason and the stop command are shown |
| Runner gone, no end recorded | `died` | `/build-batch` |
| End recorded, `Needs review` | `needs-review` | `/check-fixes` |
| `Reviewed`, not merged | `needs-merge` | The merge command from the batch file |
| More than one active batch, or file and evidence disagree | `conflict` | Shows both sides and stops |

A failed card is not a failed batch. Only a dead runner is.

**Is the runner alive?** Agents run as different system users (`vijay`, `vijay_oci`), so a "permission denied" answer when probing the process means **alive**. The process start time must also match `run.json`, so a reused process id is not mistaken for the runner.

`--candidates` lists every open card with facts only: Status, Suitability, `fix(<id>)` commits in history, number of `Attempt` lines, final `PASS` row, `micro-size` result.

### 2.4 Runner: `tools/oc-card.mjs`
New option `--batch-file <path>`. Without it, behaviour does not change.
- **`run.json`** in the oc-card folder: process id and its start time, user, worktree, batch file, card list, current card, step, step start and limit, results, end time and end reason. Rewritten at every step change, with a heartbeat every 30 s, by writing a temporary file and renaming it. The heartbeat is needed because step logs are only written when a step ends.
- **Progress in the batch file:** after each card, once the tree is clean and before the next card starts, fill in that card's row and commit `docs(micro): <batch> progress <n>/<N>`. This is the only writer during a run.
- **At the end** (also after a STOP file, Ctrl-C or SIGTERM): set `Needs review`, fill in "Finished", commit. If no card was built or failed, set `Ready` again: no attempt was used.
- A problem writing progress is logged and never stops the batch.

### 2.5 `/build-batch`
1. **Look first.** Run `batch-status.mjs` and act on its verdict:
   - `none`: go on. `draft`: resume it.
   - `ready`: stop and say so. Cancel it only if Vijay says to.
   - `starting`, `running`, `stuck?`, `needs-review`, `needs-merge`, `conflict`: stop, change nothing, give the next step.
   - `died`, `start-failed`: **close it**, as below.
2. **Close a dead batch.** Look at what is there before removing anything. Save uncommitted work as a patch in the oc-card folder. A `fix(<id>)` commit without a row counts as built, with "no precheck" in Notes. The interrupted card and the cards not started go back in the queue with no attempt used.
   - Something was built or failed: set `Needs review` and stop. `/check-fixes` comes first, so good work is not thrown away.
   - Nothing was: set `Did not complete` with the reason, merge the record into the daily branch, remove the worktree, delete the branch with `git branch -d` (never `-D`), and go on.
3. **Find candidates** with `--candidates`. Set aside cards that are already built, have a final `PASS`, need a decision or a bigger model, or have two failed attempts. List them with the reason.
4. **Qualify each one:** the problem still exists in today's code, paths and line numbers are current, no other card covers it, `micro-size` passes.
5. **Split, rewrite or drop** the ones that fail. A second attempt whose first one was committed gets the id `<id>-2`.
6. **Prove the risky ones** with a reference fix in a scratch copy: the test fails first, then passes (for test-only cards, the mutation check is caught). Risky means test-only, a second attempt, or split or rewritten in this session. The reference fix is never put in the card.
7. **Pick up to 5 that qualify.** Never pad the batch. If none qualify, say so and write no file. Order: simplest first, second attempts last, cards that share a file in the order they depend on each other.
8. **Write the batch file** as `Draft` and commit it with the card edits on the daily branch. Show the table and what was left out, then ask for approval.
9. **On approval:** log Vijay's words, set the cards to `Approved` and the batch to `Ready`, commit. *"Spec approved"* stops here. *"Spec approved, run it"* goes straight to `/run-batch` in the same session.

### 2.6 `/run-batch`
1. Run `batch-status.mjs`. Anything but `ready`: stop and give the next step.
2. Take everything from the batch file: base, cards, order, mode. Run the gates and the `micro-size` check that are in `/dispatch-fixes` today. If a card no longer passes, stop and report; the batch stays `Ready`.
3. Check: main folder clean and on the daily branch, laptop on power, Ollama idle.
4. Create the worktree and branch. Names come from the file name, never typed: branch `<batch>-batch`, worktree `../<Project>-local-<batch>`. Creating the branch is also the lock: a second `run-batch` fails here.
5. Build, typecheck and test. If red, remove the new worktree and branch (`git branch -d`), report, and leave the batch `Ready`.
6. Fill in "Run", set `Running`, commit on the batch branch, launch the runner detached with `--night --batch-file` and `OPENCODE_CONFIG` set explicitly (so it works for every system user).
7. Wait for the first heartbeat, then report the start, the latest finish time and how to stop it. Then leave the worktree alone.

### 2.7 `/batch-status`
Runs the script and explains the result in a few plain lines, ending with one next step. Changes nothing. Not named `check-batch`: the `check-*` skills are all reviews, and it would be easy to confuse with `/check-fixes`.

### 2.8 `/check-fixes`
No argument: takes the batch the script reports as `needs-review`. An explicit path still works. Sets `Reviewed` at the end. It should run in a different session from the one that built or ran the batch, so nobody judges their own work.

### 2.9 Files
| Repo | File | Change |
| :--- | :--- | :--- |
| agents | `tools/batch-status.mjs`, `tools/batch-status.test.mjs` | new |
| agents | `tools/oc-card.mjs`, `tools/oc-card.test.mjs` | `--batch-file`, `run.json`; new test file |
| agents | `skills/build-batch/SKILL.md`, `skills/run-batch/SKILL.md`, `skills/batch-status/SKILL.md` | new |
| agents | `skills/check-fixes/SKILL.md` | no-argument default, `State` line |
| agents | `skills/dispatch-fixes/` | removed; its gates move to `run-batch` |
| agents | `skills/ideate/SKILL.md`, `skills/build/SKILL.md`, `AGENTS.md` | point to the new skills; allow *"Spec approved, run it"* for micro batches; add the skills' authorized write steps |
| DeepForagers | `AGENTS.md`, `plans/fixes/micro/README.md` | replace `/dispatch-fixes`; describe the states in one place |

**Rule changes that need Vijay's agreement (part of this approval):**
- *"Spec approved, run it"* covers approval **and** launch, for micro batches only. Everywhere else, approval and building stay two separate steps.
- `/build-batch` writes cards and batch files directly on the daily branch, without a `-spec` branch. The `Draft` state does that job.

### 2.10 Out of scope
Cleaning up the built Dec 14 cards, scheduled starts, more than one batch at a time, automatic merging, and changes to `fix-bug` or `precheck`.

## 3. Track Checklists
Track A and Track B: N/A — process and tooling only.

**Decisions**
| # | Date | Decision | Rejected | Why |
| :-: | :--- | :--- | :--- | :--- |
| 1 | 2026-12-21 | One active batch; no arguments (Vijay) | Passing ids and branches | The input is always the same |
| 2 | 2026-12-21 | Three skills: build, run, status (Vijay) | One large skill | Each has one job |
| 3 | 2026-12-21 | `run-batch` replaces `dispatch-fixes` (proposed) | Keeping both | Two ways to start a batch |
| 4 | 2026-12-21 | One read-only script decides the state (proposed) | Each skill decides | They would come to disagree |
| 5 | 2026-12-21 | The runner writes progress (proposed) | An agent writes it | §1 item 5 |

**Open for Vijay**
1. **A run that died after building some cards:** review those first (as written, recommended), or close it as `Did not complete` and queue all its cards again?
2. **Reference fixes:** only for risky cards (as written, recommended), or for every card? Revisit with the results of `20261221-micro-night-1`.
3. **Name:** `/batch-status` (as written, recommended) or `/check-batch`?

## 4. Acceptance
Script tests use temporary git repos and a fake opencode (`OC_CARD_OPENCODE`), never the real model or this repo.
1. `batch-status` returns the right verdict for every row in §2.3, and leaves the repo and files unchanged.
2. A runner owned by another user reads as alive; a reused process id reads as dead.
3. A run with a pass, a failure and a timeout leaves one correct row and one progress commit per card, and `Needs review` at the end.
4. Progress commits never make a card that made no commit count as built.
5. `kill -9` on the runner mid-card gives `died`. A STOP file and SIGTERM give a recorded end.
6. A second `run-batch` cannot start while one is active.
7. Without `--batch-file`, the runner behaves as before.
8. `grep -rn dispatch-fixes` finds nothing in the agents repo's skills and `AGENTS.md`, or in this repo's `AGENTS.md` and micro README, except dated history.
9. A rehearsal of the full cycle in a scratch clone with the fake opencode, including closing a dead batch.
10. First real batch: `/build-batch` and `/run-batch` with no arguments, and the live file matches `night-summary.md` after each card.

## 5. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| Tool tests (`node --test tools/*.test.mjs` in the agents repo) | | | |
| `npm run typecheck && npm test` (this repo) | | | |
| Rehearsal in a scratch clone (§4.9) | | | |
| Local checkpoint commit (`fix(batch-skills): implemented`) | | | One per repo |
| `/check-code <base-branch> plans/fixes/batch-skills` | | | |
| `/check-ui` | N/A — nothing shipped changed | | |

## 6. Rollout
1. Install nothing while a batch is running: the runner reads its instructions from the live agents folder at each step.
2. `20261221-micro-night-1` finishes the old way. `/check-fixes` adds its `State` line, and it becomes the first closed batch in the new format.
3. Update §2.5 step 6 and open question 2 with that batch's results before building this.
