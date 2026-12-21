# Fix Spec: Batch skills — build, run and check without arguments (`batch-skills`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-21 | Vijay: "Spec approved". Live progress lines and the running table added after approval (decisions 11 and 12), Vijay: "Add to spec" (each), "Yes, one table", "Yes, plain text", "lets also print this in the session". Changes from the first batch (decisions 9, 13 to 15), Vijay: "Add all five". Batch measurements (decision 16), Vijay: "Add to spec". Git trust setup (decision 17), Vijay: "Yes, one-time setup". Swapped first-batch roles and runner/reviewer tracking (decisions 18 and 19), Vijay, 2026-12-21 |
| 2a — Build & Polish | Complete (ready for /verify-build) | 2026-12-21 | Trigger: *"Start implementation"*. Batch `20261221-micro-night-1` has finished and is merged (`ec87a0c`), so nothing blocks this (§6) |
| 2b — Checkpoint & Review | PASS | 2026-12-21 | `DeepForagers@9143dce`, `agents@3f39210` (fixes verified at `agents@2d581d4`); `/check-code` PASS; `/check-ui` N/A |
| Archived | Implemented | 2026-12-21 | Vijay: "/ship-build" |

- **Track:** Process / Tooling (Track A: N/A, no app UI; Track B: N/A, no visuals)
- **Code lives in:** the agents repo (`$AGENT_HOME/agents`), plus two docs in this repo

## 1. Problem & Root Cause
Running a batch of micro cards needs knowledge that is not written down, and input the user has to remember.

1. **Qualifying a batch is not codified.** The card rules are in `plans/fixes/micro/README.md`, but the steps are not. For `20261221-micro-night-1`, all six original candidates failed `micro-size`, and one describes a bug that, from reading the code, cannot happen as written.
2. **Card Status cannot be trusted alone.** Several Dec 14 cards already have a `fix(<id>)` commit but still say `Approved`.
3. **Dispatch needs a long input.** `/dispatch-fixes` takes a base branch and card ids, and `/check-fixes` takes a batch record, although both are always the same for the current batch.
4. **Nothing reports the state of a batch.** While `20261221-micro-night-1` was running (2026-12-21 10:21), its file said "Approved, not started" on both the daily and the batch branch. A skill that trusted the label would have started it twice.
5. **Progress is not in the batch file.** An agent cannot safely write it mid-run: the runner resets the tree after a failed card, and a stray commit makes a card look built.
6. **A run is silent in the session that started it.** The runner prints each card and step, but on `20261221-micro-night-1` none of it reached Vijay in the session, for a run that was announced as up to 2.5 hours.

## 2. Proposed Fix & Files Touched

### 2.1 The cycle
`/build-batch` → **gate 1:** *"Spec approved"* → **gate 2:** *"Run the batch"* (or `/run-batch`) → `/check-fixes` → merge (Vijay). `/check-batch` works at any point. None of them needs an argument.

**The two gates are separate, and each needs its own explicit message from Vijay.** Approving a batch never starts it. After gate 1 the agent stops and says the batch is ready. Both can happen in the same session. A message that seems to cover both gates still only crosses gate 1; the agent then asks for gate 2.

**One active batch at a time.** A new batch can only be built when the last one is final.

### 2.2 Batch file and states
One file per batch, `plans/fixes/micro/batches/<YYYYMMDD>-<slug>.md`, in the layout of [`20261221-micro-night-1.md`](../../micro/batches/20261221-micro-night-1.md), with machine-read lines near the top:
- `- **State:** <state>`: where the batch is in the cycle.
- `- **Result:** <Passed | Failed> — <n> of <N> passed, <n> failed, <n> not run`: how the local run went. Empty until the run ends.
- `- **Ran by:** <agent> (<user>)`: who ran the batch, set by `/run-batch`.
- `- **Reviewed by:** <agent> (<user>)`: who reviewed the batch, set by `/check-fixes`.

**Result rules:** the counts are exact and are never rounded up into a verdict. `Passed` only if every card passed; anything else is `Failed`, whether a card failed or the runner died halfway. Example: `Failed — 3 of 5 passed, 2 failed, 0 not run`. "Passed" here means the local build passed; `/check-fixes` still gives the real verdict, in its own column. A card that never started, or was cut off when the runner died, is "not run" and uses no attempt.

| State | Set by | Meaning |
| :--- | :--- | :--- |
| `Draft` | `build-batch` | Waiting for Vijay's approval |
| `Ready` | `build-batch`, on approval | The one runnable batch |
| `Running` | `run-batch` | Runner started |
| `Needs review` | runner (or `build-batch` after a crash) | Run over, `Result` filled in |
| `Reviewed` | `check-fixes` | Verdicts in. Final once merged into the daily branch |
| `Archived` | `build-batch`, only on Vijay's word | **Final.** A failed batch closed without going through the full review (§2.5 step 2) |
| `Cancelled` | `build-batch`, only on Vijay's word | **Final.** A `Draft` or `Ready` batch that was replaced |

**Which copy counts:** if the review branch (§2.8) exists and is not merged, the copy on it. Else, if the batch branch exists and is not merged, the copy on the batch branch. Otherwise the copy on the daily branch. So `run-batch` never commits to the daily branch, and a fast-forward merge stays possible if nothing else lands there. While a batch runs, the daily copy still says `Ready`; `/check-batch` shows the real state and the path of the live file.

Older batch files without a `State` line are history and count as final.

### 2.3 Shared script: `tools/check-batch.mjs` (read-only)
The only place that decides the state. All the skills call it; none works the state out itself. It never writes, commits or stops anything. `--json` for the skills, plain text for people.

It compares the batch file, the batch and review branches, the worktree, and the runner's `run.json` (§2.4):

| Finding | Verdict | Next step |
| :--- | :--- | :--- |
| No active batch | `none` | `/build-batch` |
| `Draft` | `draft` | Approve it |
| `Ready`, no batch branch | `ready` | `/run-batch` |
| Batch branch exists, no `run.json` | `starting` (under 15 min) or `start-failed` | Wait, or `/build-batch` to clean up |
| Runner alive, heartbeat fresh, step within its limit | `running` | Wait. Shows card n of N, minutes in, results so far |
| Runner alive, heartbeat over 2 min old or step over its limit + 2 min | `stuck?` | Vijay decides; the reason and the stop command are shown |
| Runner gone, no end recorded | `died`, with the counts so far | `/build-batch`, which records the result and offers the two ways to close it |
| `Needs review`, `Result: Passed` | `needs-review` | `/check-fixes` |
| `Needs review`, `Result: Failed` | `failed`, with the counts and each failed card's reason | `/check-fixes`, or archive it through `/build-batch` |
| `Reviewed`, not merged | `needs-merge` | The merge command from the batch file |
| More than one active batch, or file and evidence disagree | `conflict` | Shows both sides and stops |

**Is the runner alive?** Agents run as different system users (`vijay`, `vijay_oci`), so a "permission denied" answer when probing the process means **alive**. The process start time must also match `run.json`, so a reused process id is not mistaken for the runner.

**The table.** For a batch that is running or has run, the plain-text output starts with one aligned table of **every** card, drawn from `run.json`, then the last few `events.log` lines, the verdict and the next step:
```
micro-night-1   10:46   4 of 5 built, 0 failed, 1 running

#  Card                               Status      Start   Build   Check   Total  Notes
3  quick-tour-q-over-passport         built       10:34   3m14s   1m16s   4m49s  1 flag, review row not committed
4  quick-tour-stage-keyboard          built       10:38   3m00s   1m15s   4m35s  review row not committed
5  voice-mock-budget-unit-test-2      building    10:43
```
Status is one of: waiting, building, precheck, built, failed (reason in Notes), not run. The headline says `stuck?` or `died` when that is the verdict.

`--markdown` prints the same data as a formatted table for the session, in exactly this layout (Vijay, 2026-12-21: "I really like this output"). Times are always minutes and seconds, never bare seconds:
```
**`20261221-micro-night-1` at 10:46: 4 of 5 built, 0 failed, 1 running**

| # | Card | Status | Started | Build | Precheck | Total |
| :-: | :--- | :--- | :-: | ---: | ---: | ---: |
| 3 | `quick-tour-q-over-passport` | ✅ Built, 1 precheck flag, review row not committed | 10:34 | 3m 14s | 1m 16s | 4m 49s |
| 5 | `voice-mock-budget-unit-test-2` | ⏳ Building | 10:43 | – | – | – |
```
Icons: ✅ built, ⏳ building or in precheck, ❌ failed (with the reason); waiting and not-run cards have none.

**Git trust.** The agents run as separate system users on purpose (Vijay: "a way to manage quotas"), and git refuses to work in a folder another user owns. Trust is a setting of the user **running** git, so the agent that creates a worktree cannot grant it to the others. Vijay sets it up once per user, for the folder that holds the project and its worktrees:
```bash
git config --global --add safe.directory '/data/agent-home/*'
sudo -u vijay_oci -H git config --global --add safe.directory '/data/agent-home/*'
```
The script reads the current user's setting and reports `git trust: ok` or `missing` with the exact command. `/run-batch` and `/check-fixes` check this first, and `/build-batch` before any cleanup; if it is missing they stop and show the command. **No agent ever changes this setting itself**, for its own user or another.

`--candidates` lists every open card with facts only: Status, Suitability, `fix(<id>)` commits in history, number of `Attempt` lines, final `PASS` row, `micro-size` result.

### 2.4 Runner: `tools/oc-card.mjs`
New option `--batch-file <path>`. Without it, behaviour does not change.
- **`run.json`** in the oc-card folder: process id and its start time, user, worktree, batch file, card list, current card, step, step start and limit, results (with start, build and precheck times and notes per card), end time and end reason. Rewritten at every step change, with a heartbeat every 30 s, by writing a temporary file and renaming it. The heartbeat is needed because step logs are only written when a step ends.
- **`events.log`** in the oc-card folder: one short line per event, appended as it happens and also printed. Events: batch started, card started, built or build failed (with the reason), card finished (result and minutes), batch finished (exact counts) or interrupted. Local time first, then card n/N:
  ```
  10:20  1/5 started   expressive-routes-6flag-comments
  10:23  1/5 built     3 min, now running precheck
  10:25  1/5 finished  BUILT, precheck clean (5 min)
  10:25  2/5 started   real-speed-badge-test-scan-helper
  ```
- **Progress in the batch file:** after each card, once the tree is clean and before the next card starts, fill in that card's row and commit `docs(micro): <batch> progress <n>/<N>`. This is the only writer during a run.
- **What it measures, written to the batch file with each card's row:** lines added and removed (`git show --numstat` of the card's commit, without `plans/`), tokens written and writing speed for the build (from `ollama-run-stats`, which works whichever system user ran the batch), next to the build, precheck and total times. A value that cannot be read is written `n/a`, never guessed or left out.
- **What it ran with, written once at the start under "Run":** model, opencode version, agents repo commit (with `+ local changes` if that repo is not clean), and the base commit of the project.
- **At the end** (also after a STOP file, Ctrl-C or SIGTERM): fill in `Result` and "Finished", set `Needs review`, commit. If no card passed or failed, set `Ready` again: no attempt was used.
- **Leftovers after a passing build** are still saved as a patch, but named for what they are: `review row not committed` when only the card's own `DESIGN.md` changed, `LEFTOVER CODE: <files>` for anything else. The card still counts as passed, because its commit passed the tests; `/check-fixes` must look at leftover code first.
- A problem writing progress (`run.json`, `events.log` or the batch file) is logged and never stops the batch.

### 2.5 `/build-batch`
1. **Look first.** Run `check-batch.mjs` and act on its verdict:
   - `none`: go on. `draft`: resume it.
   - `ready`: stop and say so. Cancel it only if Vijay says to.
   - `starting`, `running`, `stuck?`, `needs-review`, `needs-merge`, `conflict`: stop, change nothing, give the next step.
   - `start-failed` (nothing ran): remove the leftover worktree and try `git branch -d <batch>-batch` (never `-D`). If `-d` refuses and the branch changes only the batch file, rename it to `<batch>-aborted-<HHMM>`. If it changes anything else, stop and ask. Once cleaned up, the batch is `ready` again; stop.
   - `failed`, `died`: **deal with it**, as below.
2. **Deal with a failed batch.**
   - **Record it first.** After a crash, look at what is there before removing anything, save uncommitted work as a patch in the oc-card folder, fill in each card's row and the exact `Result`, and set `Needs review`. A `fix(<id>)` commit without a row counts as passed, with "no precheck" in Notes.
   - **Show the result and offer two ways to close it:**
     1. **Review it (recommended when any card passed):** `/check-fixes`, then merge. That closes the batch and keeps the good work.
     2. **Archive it now:** needs Vijay's explicit word. Set `Archived` with the date, Vijay's words and the `Result`, on the batch branch and on the daily branch. Remove the worktree. Delete the branch only if `git branch -d` allows it (never `-D`); otherwise keep it and write its name in the batch file, so passed work can still be found.
   - **Another user's worktree:** `died` and `start-failed` need work inside the runner's worktree. With git trust set up (§2.3) any agent can do it. If file permissions still block a step, change nothing more, and name the agent that ran the batch, which can run `/build-batch` itself.
   - Archived cards go back in the queue: failed ones with their attempt recorded, passed but unreviewed ones and "not run" ones with no attempt used.
   - Once the batch is final, go on to step 3. No new batch is built before that.
3. **Find candidates** with `--candidates`. Set aside cards that are already built, have a final `PASS`, need a decision or a bigger model, or have two failed attempts. List them with the reason.
4. **Qualify each one:** the problem still exists in today's code, paths and line numbers are current, no other card covers it, `micro-size` passes.
5. **Split, rewrite or drop** the ones that fail. A second attempt whose first one was committed gets the id `<id>-2`.
6. **Prove the risky ones** with a reference fix in a scratch copy: the test fails first, then passes (for test-only cards, the mutation check is caught). Risky means test-only, a second attempt, or split or rewritten in this session. The reference fix is never put in the card.
7. **Pick up to 5 that qualify.** Never pad the batch, and never rush cards to get data; collecting them may take weeks. When enough qualify, prefer a mix of about three small and two mid-size cards (sizes in §2.8), judged by the Budget's Write line. If none qualify, say so and write no file. Order: simplest first, second attempts last, cards that share a file in the order they depend on each other.
8. **Write the batch file** as `Draft` and commit it with the card edits on the daily branch. Show the table and what was left out, then ask for approval.
9. **On approval:** log Vijay's words, set the cards to `Approved` and the batch to `Ready`, commit, and **stop**. Say that the batch is ready and that *"Run the batch"* or `/run-batch` starts it.

### 2.6 `/run-batch`
0. **Gate 2:** start only on Vijay's explicit *"Run the batch"* or `/run-batch`, given after the batch was approved. No other skill calls this one.
1. Run `check-batch.mjs`. If git trust is missing, stop and show the command (§2.3). Anything but `ready`: stop and give the next step.
2. Take everything from the batch file: base, cards, order, mode. Run the gates and the `micro-size` check that are in `/dispatch-fixes` today. If a card no longer passes, stop and report; the batch stays `Ready`.
3. Check: main folder clean and on the daily branch, laptop on power, Ollama idle.
4. Create the worktree and branch. Names come from the file name, never typed: branch `<batch>-batch`, worktree `../<Project>-local-<batch>`. Creating the branch is also the lock: a second `run-batch` fails here.
5. Build, typecheck and test. If red, remove the new worktree and try `git branch -d <batch>-batch` (never `-D`). If `-d` refuses and the branch changes only the batch file, rename it to `<batch>-aborted-<HHMM>`. If it changes anything else, stop and ask. Report and leave the batch `Ready`.
6. Fill in "Run" and `- **Ran by:** <agent> (<user>)`, set `Running`, commit on the batch branch, launch the runner detached with `--night --batch-file` and `OPENCODE_CONFIG` set explicitly (so it works for every system user).
7. Wait for the first heartbeat, then report the start, how to stop it, and two finish times: **typical** (cards × the median card time of recent runs in `metrics.csv`; left out if there are none) and **latest** (cards × the build and precheck limits).
8. **Relay progress:** follow `events.log` and post each new line in the session as it arrives, unchanged and without comment, until the batch finishes. **After every card**, post the full table from `check-batch.mjs --markdown`, copied as it is (the agent never fills in or corrects a row). After the last card, add the exact counts and the next step (`/check-fixes`).
   - **Live table in a terminal, as well:** at the start, give the ready-to-run `watch -t -n 5 node <agents>/tools/check-batch.mjs` command (real path filled in, run from the project folder), which updates in place in a terminal beside the chat. Where the agent can open a terminal tab for Vijay (the Claude app), open it with that command.
   - Use the agent's own way of watching a file (in Claude Code, `Monitor`). Never keep a turn busy with a sleep loop.
   - If the agent cannot do that, say so once and give the ready-to-run `tail -f <path>/events.log` command instead.
   - Watching is read-only. The runner is detached, so closing the session or losing the watcher never affects the batch; `/check-batch` still works.
9. Leave the worktree alone until the batch is over.

### 2.7 `/check-batch`
Runs the script and explains the result in a few plain lines: the state, the table (`--markdown`), the exact counts, the last few `events.log` lines, and the next step. For a failed batch it shows both ways to close it. Changes nothing. Its description must say "status of the current or last batch, not a code review", so agents do not confuse it with `/check-fixes`.

### 2.8 `/check-fixes`
No argument: takes the batch the script reports as `needs-review` or `failed`. An explicit path still works. Records `- **Reviewed by:** <agent> (<user>)`, sets `Reviewed` at the end and leaves the local `Result` line as it was. It should run in a different session from the one that built or ran the batch, so nobody judges their own work.

**It compares sizes with sizes.** Under Metrics, compare small cards (under 40 lines added) with earlier small cards, and mid-size ones (40 or more; Budget caps new cards at 80) with earlier mid-size ones: pass rate, passes with no fix, and median build time, over all batches so far. Say what changed in "What it ran with" since the last batch. Draw no conclusion about a cause, and give no pass rate as settled, from one or two batches (Vijay, 2026-12-21: "for us to cleanly say something here, we will need a few more runs").

**It works in its own copy**, so it never disturbs the runner's worktree and does not depend on who owns it (`20261221-micro-night-1` was run by Antigravity and reviewed by Claude, and git blocked the worktree). It checks git trust first (§2.3), because the cleanup in step 4 needs it.
1. Clone the main repo to a scratch folder on the batch branch. Build, test, serve and fix there.
2. Commit the fixes and records there, then fetch the result into the main repo as a new local branch, `<batch>-review`. It contains the whole batch branch, so merging it closes both. If it already exists and the new result does not contain it, stop and ask.
3. Trial-merge it with the daily branch in the copy: build, typecheck and tests must pass. Write the exact merge command in the batch file (a normal merge, since the daily branch may have moved).
4. After the merge and archive, remove the worktree and both branches (`git branch -d` only). If file permissions block removing another user's worktree, give Vijay the command instead.

### 2.9 Worker instructions and card rules (from `20261221-micro-night-1`)
- **`fix-bug.md` rule 8:** fill in the card's typecheck/test Review row **before** `git add`, and include the card's `DESIGN.md` in the `git add`. In 3 of 5 cards the row was written after the commit.
- **`precheck.md` report:** only rows marked FLAG count. With none, the last line is `PRECHECK: CLEAN` and there is no "For fix-bug" list. One card reported "1 FLAGS" for a NOTE.
- **Card rules (micro README), checked by `build-batch` step 4:**
  - A card that makes something focusable names the focus style and lists its stylesheet under Allowed files. The browser's default ring may be invisible.
  - A mutation check must still compile: give a mutation that keeps every name in use, so `npm run test:one` can run it.

### 2.10 Files
| Repo | File | Change |
| :--- | :--- | :--- |
| agents | `tools/check-batch.mjs`, `tools/check-batch.test.mjs` | new |
| agents | `tools/oc-card.mjs`, `tools/oc-card.test.mjs` | `--batch-file`, `run.json`, `events.log`; new test file |
| agents | `skills/build-batch/SKILL.md`, `skills/run-batch/SKILL.md`, `skills/check-batch/SKILL.md` | new |
| agents | `skills/check-fixes/SKILL.md` | no-argument default, `State` and `Result` lines, own copy and review branch |
| agents | `opencode/commands/fix-bug.md`, `opencode/commands/precheck.md` | the two edits in §2.9; run `opencode reload` afterwards |
| agents | `skills/dispatch-fixes/` | removed; its gates move to `run-batch` |
| agents | `skills/ideate/SKILL.md`, `skills/build/SKILL.md`, `AGENTS.md` | point to the new skills; add the two gates and the skills' authorized write steps |
| DeepForagers | `AGENTS.md`, `plans/fixes/micro/README.md` | replace `/dispatch-fixes`; describe the states in one place; the card rules in §2.9 |

**Rule change (agreed by Vijay, 2026-12-21: "no spec branch needed. directly add or update the batch file definition"):** `/build-batch` writes cards and the batch file directly on the daily branch, without a `-spec` branch. The `Draft` state does that job. Tag it in the micro README as an override of the global spec-branch rule.

### 2.11 Out of scope
Cleaning up the built Dec 14 cards, scheduled starts, more than one batch at a time, automatic merging, and any change to `fix-bug` or `precheck` beyond §2.9.

## 3. Track Checklists
Track A and Track B: N/A — process and tooling only.

**Decisions**
| # | Date | Decision | Rejected | Why |
| :-: | :--- | :--- | :--- | :--- |
| 1 | 2026-12-21 | One active batch; no arguments (Vijay) | Passing ids and branches | The input is always the same |
| 2 | 2026-12-21 | Three skills: build, run, check (Vijay) | One large skill | Each has one job |
| 3 | 2026-12-21 | `run-batch` replaces `dispatch-fixes` (proposed; approved with the spec) | Keeping both | Two ways to start a batch |
| 4 | 2026-12-21 | One read-only script decides the state (proposed; approved with the spec) | Each skill decides | They would come to disagree |
| 5 | 2026-12-21 | The runner writes progress (proposed; approved with the spec) | An agent writes it | §1 item 5 |
| 6 | 2026-12-21 | Approval and run are separate gates, each crossed explicitly (Vijay: "want us to have a gate between those tasks that we consciously cross with explicit communication") | One phrase for both | A launch is always a conscious step |
| 7 | 2026-12-21 | No spec branch for batches (Vijay) | `-spec` branch | Edit the batch file directly |
| 8 | 2026-12-21 | A batch with any card not passed is `Failed`, with exact counts, and gets a path to archive (Vijay: "record that 3 out 5 passed. 2 out of 5 failed. Overall batch status: failure") | `Did not complete`; hiding failures behind "needs review" | The record says what happened |
| 9 | 2026-12-21 | Reference fixes only for risky cards (Vijay: "ok"); kept after `20261221-micro-night-1` (all five cards were proven there, so it does not show whether "risky only" is enough); revisit after the next batch | Every card | Big-model cost |
| 10 | 2026-12-21 | Names follow `<verb>-batch`: `build-batch`, `run-batch`, `check-batch` (Vijay) | `batch-status` | Easy to remember |
| 11 | 2026-12-21 | Live progress lines in the session that runs the batch, one per event (Vijay: "having some output in the session logs here would be nice"; "Add to spec") | Only `/check-batch`; a line every few minutes | A long run should not be silent, and timed updates cost tokens and say little |
| 12 | 2026-12-21 | A running table of all cards, drawn as plain text by `check-batch.mjs` and shown live in a terminal, and also posted in the session, formatted, after every card with the event lines in between (Vijay: "a running table of all the cards and then the log per card"; "it would be nice if there was only one table"; "Yes, plain text"; then, on seeing the formatted one, "In addition to the option of watching this on terminal, lets also print this in the session", "at the end of every card") | Only the terminal table (agreed earlier the same day, then reversed); the agent keeps the table; a markdown `progress.md` | A posted message cannot be updated, a terminal can; markdown is hard to read there; the script also notices a stuck or dead runner |
| 13 | 2026-12-21 | `/check-fixes` works in its own copy and hands over `<batch>-review` (Vijay: "Add all five") | Reviewing in the runner's worktree | Works whichever agent ran the batch, and never disturbs it |
| 14 | 2026-12-21 | Leftover review rows and leftover code are reported differently (Vijay: "Add all five") | One "uncommitted files saved" note | A forgotten file must stand out |
| 15 | 2026-12-21 | Two small edits to the worker instructions, and two card rules (Vijay: "Add all five"). Widens the approved scope | Leaving `fix-bug` and `precheck` untouched | Both problems came up in a real run |
| 16 | 2026-12-21 | Every batch records card size, tokens, speed and the setup it ran with; results are compared by size over several batches (Vijay: "we will need a few more runs, however long that might be"; "Add to spec") | Freezing the setup between runs; one median per batch | Over a month the setup will change, and today's faster median came mostly from smaller cards |
| 17 | 2026-12-21 | Git trust for `/data/agent-home/*`, set once per system user by Vijay; the skills only check it (Vijay: "Yes, one-time setup") | A step in `run-batch` that sets it; one entry per worktree | The setting belongs to the user running git, and a new entry per batch is input to remember. Accepted cost: git no longer checks ownership under that folder, which only `agent_users` can enter |
| 18 | 2026-12-21 | First batch with the new skills swaps roles: Claude runs `/run-batch`, Antigravity runs `/check-fixes` (Vijay) | Same roles as `micro-night-1` | Exercises both agents in the opposite role |
| 19 | 2026-12-21 | Every batch file records who ran the batch and who reviewed it (Vijay) | Informal Roles note only | Clear audit trail of runner and reviewer per batch |
| 20 | 2026-12-21 | `start-failed` and `run-batch` step 5 cleanup: after removing the worktree, if `git branch -d` refuses and the branch changes only the batch file, rename it to `<batch>-aborted-<HHMM>`. If it changes anything else, stop and ask. Never use `-D` (Vijay) | Using `git branch -D`; leaving the branch blocking retry | Preserves safety against deleting real work while unblocking clean retries after batch-file-only start commits |

## 4. Acceptance
Script tests use temporary git repos and a fake opencode (`OC_CARD_OPENCODE`), never the real model or this repo.
1. `check-batch.mjs` returns the right verdict for every row in §2.3, and leaves the repo and files unchanged.
2. A runner owned by another user reads as alive; a reused process id reads as dead.
3. A run with a pass, a failure and a timeout leaves one correct row and one progress commit per card, `Needs review` at the end, and `Result: Failed — 1 of 3 passed, 2 failed, 0 not run`.
4. Progress commits never make a card that made no commit count as built.
5. `kill -9` on the runner mid-card gives `died` with the right counts, and `build-batch` records them exactly. A STOP file and SIGTERM give a recorded end.
6. A second `run-batch` cannot start while one is active.
7. Without `--batch-file`, the runner behaves as before.
8. `grep -rn dispatch-fixes` finds nothing in the agents repo's skills and `AGENTS.md`, or in this repo's `AGENTS.md` and micro README, except dated history.
9. A rehearsal of the full cycle in a scratch clone with the fake opencode, including recording a failed batch and closing it both ways, and checking that *"Spec approved"* alone launches nothing.
10. First real batch: `/build-batch` and `/run-batch` with no arguments, and the live file matches `night-summary.md` after each card.
11. For the run in item 3, `events.log` has the right lines in the right order, including the failure and the timeout, and each line appears when the event happens, not at the end.
12. In the first real batch, the lines show up in the session while it runs, or the agent gives the `tail -f` command, and the formatted table is posted after every card, and the `watch` command shows the table updating in place. Check this once in Claude Code and once in Antigravity.
13. For the run in item 3, the table lists all three cards from the start, changes at every step, keeps its columns aligned with long card names, and ends with the same results as `night-summary.md`. `--markdown` gives the same rows in the §2.3 layout, with times in minutes and seconds.
14. A fake build that leaves only the card's `DESIGN.md` changed gives `review row not committed`; one that also leaves a code file gives `LEFTOVER CODE` with its name. Both count as passed.
15. With a `<batch>-review` branch that is not merged, `check-batch.mjs` reads the batch file from it and returns `needs-merge`; once merged, `none`.
16. First real batch: no card has a review row left uncommitted, and no precheck counts a NOTE as a flag.
17. For the run in item 3, the batch file has lines added, tokens and speed for the card that passed, `n/a` where the fake opencode gives no stats, and the full "What it ran with" block.
18. With a test git config, the script reports git trust `missing` with the right command, and `ok` for the folder entry, an exact entry for the worktree, or `*`. It never writes a config file.
19. Before the first real batch: from each user, `git status` and a trial removal work on a throwaway worktree created by the other user. If file permissions block the removal, record it and keep the "give Vijay the command" path.

## 5. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| Tool tests (`node --test tools/*.test.mjs` in the agents repo) | PASS | 2026-12-21 | 22 pass, 0 fail (`check-batch.test.mjs`, `micro-size.test.mjs`, `oc-card.test.mjs`) |
| `npm run typecheck && npm test` (this repo) | PASS | 2026-12-21 | typecheck clean; 583 pass, 0 fail |
| Rehearsal in a scratch clone (§4.9) | PASS | 2026-12-21 | `draft -> ready (no launch) -> failed -> review branch (needs-merge) -> merged (none) -> archived (none)` |
| Local checkpoint commit (`fix(batch-skills): implemented`) | PASS | 2026-12-21 | `DeepForagers@9143dce`; `agents@3f39210`, `agents@2d581d4` (unpushed) |
| `/check-code 20261221 plans/fixes/batch-skills` | PASS | 2026-12-21 | Reviewed `9143dce`, `agents@3f39210`; fixes verified at `agents@2d581d4`; deferred: none |
| Post-review re-check (Claude) | PASS | 2026-12-21 | Four must-fix and three should-fix items from the review of `agents@2d581d4`, verified at `agents@96fbfed` and `DeepForagers@1d26090`; `..` to `...` fixed afterwards |
| `/check-ui` | N/A — nothing shipped changed | | |

## 6. Rollout
1. Install nothing while a batch is running: the runner reads its instructions from the live agents folder at each step.
2. `20261221-micro-night-1` finishes the old way. `/check-fixes` adds its `State` and `Result` lines, and it becomes the first closed batch in the new format.
3. Done 2026-12-21: the results of that batch are in decisions 9 and 13 to 15.
4. At build time, fill in size, tokens and speed for the 2026-12-19 and 2026-12-21 cards from their saved `-stats.txt` files and commits, so the comparison starts with those cards.
5. Done 2026-12-21: Vijay ran the two git trust commands in §2.3 for both users.
6. First batch with the new skills swaps roles: **Claude runs `/run-batch`, Antigravity runs `/check-fixes`**.
