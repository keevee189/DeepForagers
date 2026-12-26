# Fix Spec: Several feature checks with one command (`check-features`)

> **How to use:** Process/tooling spec. *"Spec approved"* moves `Fix Spec` to `Implementation Ready` and commits `spec(check-features): approved`, then stops.

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implemented | 2026-12-25 | *"Spec approved"* (draft: *"sure. we have to be careful in making sure the reviewer is pretty capable and the features are small"*) |
| 2a — Build & Polish | Done | 2026-12-25 | *"Start implementation"*; after the trial: *"you can go ahead and finish the implementation too. you have my Ok"* (also covers 2b) |
| 2b — Checkpoint & Review | PASS | 2026-12-25 | built by Opus 5.6. Commit (`fix(check-features): implemented`): `2535a6d`, `agents@61f2db1`; last commit `agents@212b614`; second review signed off by Antigravity |
| Archived | Done | 2026-12-25 | *"Merge and archive"*, asked for the agents repo and the archive together: live at `agents@212b614` |

- **Track:** `Process / Tooling`
- **Source:** Vijay, 2026-12-25: *"sometimes i want to give a few features and get all reviewed at the same time if the features are small, thus reducing the compute time and model token consumed"*

## 1. Problem & Root Cause
`/check-feature` takes one feature. For several, the user starts several sessions, watches them, and collects the results. Each run also does the same full test run again.

The first version of this spec let up to three small features share one reviewer. The trial (§4) showed that it saved 22% of the cost and made the reviewer less careful, so that was dropped on 2026-12-25.

## 2. Proposed Fix & Files Touched

### 2.1 The command
`/check-features <feature> <feature> … [--parallel] [--interactive=false]`

Each `<feature>` is a folder or its name. All the rules of a review stay in `/check-feature`. This skill starts the reviewers and collects the results.

1. **Look:** a script finds each feature's spec, branch and builder, and prints the list in the right order.
2. **One stop:** the user sees the list, the reviewer's model and the longest time, and can leave features out. After that there are no questions. `--interactive=false` leaves the stop out.
3. **Test once:** the build and all tests, also the browser tests, run once for each commit, before its first reviewer starts. The reviewers get the result and do not repeat it.
4. **Review:** a new sub-agent for each feature.
5. **Collect:** all verdicts, the Must-Fixes in one line each, and an `--answer` command for each report that needs one.

### 2.2 One after another, or two at a time
- **One after another** is the default, and always so at night.
- **`--parallel`: two at a time.** When one is done, the next one starts. An agent that cannot do this says so and goes one after another.

### 2.3 Who may review
- **The agent's strongest model at high effort, named in the call:** Opus in Claude, Gemini Neon (High) in Antigravity. Never a smaller one, also not to save tokens. If the model cannot be chosen, stop.
- **Never the agent that built the feature.** The builder is read from the spec's `2b` row, else from the attribution lines of the commits. Such a feature is not checked; the list gives the command for the other agent. If nothing names the builder, or both agents built it, the user is asked at the one stop; without a stop, it is not checked.
- **Always a new sub-agent** that has seen nothing of the build. It starts no sub-agents of its own, and is not told about the other features.

### 2.4 Each reviewer has a place of its own
- **A worktree:** that of the feature's own branch, for a tool also the one in the tool repo. For a feature in the daily branch a new one, removed afterwards. Never a switch in the main folder.
- **A temporary port,** which the computer gives out and which is free again when the server stops. Never `8123`. The fixed ports stay for building.
- **A scratch folder,** so that two reviewers cannot overwrite each other's files.
- **The graphics chip** for its test browser, where the computer has one. Without one, as today. The project's own `npm run test:ui` stays as it is.

**A browser test that fails is repeated alone** before it counts. Passes it then, it is noted as unreliable, and is not a finding against the feature.

**The parent looks at each report** with a script before it accepts it: every requirement has its own row with evidence, the verdict fits the rows, the report is committed. If not, or if the reviewer crashed, that feature is checked once more by a new reviewer. If that fails too, it counts as not checked. The parent also stops a server that a reviewer left running.

**Time:** at most 45 minutes for each feature.

### 2.5 Order and reports
- **Builds on top of each other:** the lower one goes first, and each is compared with the one right below it instead of the daily branch.
- **A feature that is not ready** (its `2b` row is not `PASS`, or its worktree has uncommitted changes) is left out and named.
- **Reports** go where `/check-feature` puts them: on the feature's branch, or on `<YYYYMMDD>-<slug>-fixes` for an archived one. One report for each feature, so answering and signing off stay as they are.

### 2.6 Files, step 1: live first
**Agents repo,** cut from today's `main`, without the three builds that wait:
- `skills/check-features/SKILL.md`: new.
- `tools/check-features.mjs` and its test: new. Finds and orders the features, gives out ports, looks at reports; changes nothing.
- `skills/check-feature/SKILL.md`: a test run on the same commit is not repeated; one row for each requirement; the pointer to the new skill.
- `AGENTS.md`: the skill list, and Guardrail 2 (it may write what `/check-feature` may write).

**DeepForagers:** this spec, and in `AGENTS.md` two exceptions: *Local Servers* (temporary ports) and *Browser Testing Rules* (the reviewers' own headless browser).

### 2.7 Step 2: the night
After step 1 is live, on the branch `night-feature-check`, **before** that build gets its second review:
- The three waiting branches take in the agents repo's new `main`.
- `skills/check-night/SKILL.md`, step 2.4: each review runs as in §2.3 and §2.4 here, one after another. What counts as wrong at night, the last line of the report, and the latest start at 7:15 stay.
- Its own tests and trial cases run again, and its `2b` row is renewed. This is logged in that spec.

### 2.8 The order
1. Build and verify step 1.
2. Second review of step 1 by Antigravity, with today's `/check-feature`; answers and sign-off.
3. *"Verified, archive it"* and the separate OK for the agents repo: live.
4. Step 2, on the night branch.
5. `/check-features` in Antigravity for the three waiting builds.
6. **After a week of runs, look at it again** with the user: minutes and cost for each review, false alarms, what the reviews found.

**Out of scope:** signing off several reports with one command; answering reports; repairing the unreliable browser tests; the graphics chip for `npm run test:ui`.

## 3. Track Checklists
Tracks A and B: `N/A — process only`.

### Track C — Process / Tooling
- [x] **Where it lives:** agents repo, branch `<YYYYMMDD>-check-features`, into its `main` on a separate OK that names the repo, between two builds. Step 2 on the existing branch `20261225-night-feature-check`. DeepForagers: this spec, and one paragraph in `AGENTS.md`, into the daily branch.
- [x] **Who runs it:** Claude and Antigravity, by hand; after step 2 also `/check-night`.
- [x] **What it can change:** it commits reports, makes `-fixes` branches for archived features, removes only worktrees it made itself, if they are clean, and stops only its reviewers' servers. It never fixes, merges or pushes.
- [x] **Trial:** §4.
- [x] **Undo:** `git revert` the commits in the agents repo. `/check-feature` works alone as before.

## 4. Trial
On a throwaway clone in `$AGENT_HOME/scratch/<agent>/<YYYYMMDD>-check-features/`.

| # | Case | Expected |
| :-- | :--- | :--- |
| 1 | An episode, a tool, a finished feature and one on its own branch | All listed, with folder and what to compare with |
| 2 | Three branches on top of each other, given in the wrong order | Lowest first, each compared with the one below |
| 3 | A feature built by the agent that runs it; one with no builder noted; one that is not ready | Not checked, with the command for the other agent; asked about at the stop; left out and named |
| 4 | **Real reviews,** `--parallel`: two features side by side (without planted faults, see the Decision Log) | Two complete reports; each with its own port, folder and scratch folder; no full test run repeated; nothing left running |
| 5 | A reviewer is stopped halfway | Its feature is checked again by a new one; the other is not disturbed; its server is stopped |
| 6 | A report with a requirement row missing | Not accepted; that feature is checked again |

**Result (builder, 2026-12-25), agents@61f2db1, Opus 5.6 at high effort.** On a clone of the project at `f0f6a87`, without a remote; the lists also on the project itself, which they only read.

| # | Actual |
| :-- | :--- |
| 1 | Matched. Listed: `episode-20-sailfish` (episode), `worktree-for-every-command` (tool, with its tool repo), `mobile-panels` and `creature-coin-icons` (finished), the three waiting builds (own branches) |
| 2 | Matched. Named night, worktree, one-check; listed worktree, one-check, night, each compared with the one below, in both repos |
| 3 | Matched. For Claude, `episode-20-sailfish` and the three tools are not checked, with the command for Antigravity; `text-labels` is not ready. No builder noted: unit test only |
| 4 | Matched. `creature-coin-icons`: 19 requirements, 2 Must-Fix, 28 min, cost 1.50 million. `audio-off-icon-permanent`: 26 requirements, 3 Must-Fix, 32 min, 1.43 million. Own ports 39663 and 36345, both free afterwards; no full test run repeated; main folder untouched; both reports complete |
| 5 | Matched. The first `audio-off-icon-permanent` reviewer was stopped halfway: no report, folder clean, the other one not disturbed, a new reviewer finished it. The stop had also ended its server, so the step for a leftover server was tried with one started by hand |
| 6 | Matched. A copy of a complete report without its `R2` row: *"no row for R2"*, not accepted |

The baseline ran once: 778 of 778, browser 60 of 62. Repeated alone, *Quick Tour onboarding* passes (unreliable) and *Story Panel switch* fails (red).

### Why features do not share a reviewer (trial of the first version, 2026-12-25)
In `$AGENT_HOME/scratch/claude/20261225-check-features/`. **Real reviews** of `creature-coin-icons`, `atlas-focus-highlight` and `gemini-expand-shortcut`, in this order, Opus 5.6 at high effort. One planted fault in each; the 778 unit tests and 62 browser tests pass with the faults in.

| | Group (1 reviewer) | Alone (3 reviewers) |
| :--- | :--- | :--- |
| Planted faults found | 3 of 3 | 3 of 3 |
| Requirements listed | 18 + 22 + 16 = 56 | 23 + 25 + 24 = 72 |
| Findings (Must-Fix) | 4 + 6 + 3 = 13 (4) | 5 + 7 + 10 = 22 (6) |
| Cost, in units of one input token | 2.21 million | 2.83 million |
| Minutes | 24 | 13 + 13 + 19 = 46; side by side 19 |

- **The group saves 22%,** less than the quarter asked for. (New input 1, written to the cache 1.25, read from it 0.1, output 5.) Every step reads the whole conversation again, and one long conversation is read more often than three short ones.
- **The group was less careful.** It missed that a focused marker looks like every other match during a search, and called the commit that causes it harmless. The rules are the same in the real app. It rated the `Tab` that leaves the chat lower. On the other hand it found one Must-Fix that the single reviewer missed: five stories whose main subject has a dead button instead of a coin.
- **It did not keep to the order:** all three reports were committed in the same second, at the end. A crash would have lost all three.
- The three single reviewers ran side by side with the group, and reviewers overwrote each other's temporary files.

**The graphics chip** (Radeon 890M), on the 62 browser tests: one run 130 s with it and 190 s without; two at once 162 s and 209 s. Failures: with it 1, 0, 0; without it 2, 2, 2. *Quick Tour onboarding* and *Story Panel switch* also fail on a quiet machine.

## 5. Decision Log
- 2026-12-25 · a skill of its own, and `/check-night` calls it · *"can you build check-features and make check-nightly call it"* · rejected: `/check-feature` with several folders
- 2026-12-25 · small features share a reviewer · *"if the features are small, thus reducing the compute time and model token consumed"* · rejected: a new reviewer for every feature, which saves nothing
- 2026-12-25 · strong reviewer, small features · *"we have to be careful in making sure the reviewer is pretty capable and the features are small"*
- 2026-12-25 · live before the three waiting builds, then used to review them · *"lets do a full review of that first and bring it into mainline and then do a review of these three"* · replaces: a fourth branch on top of them
- 2026-12-25 · ~~Claude's proposals, confirmed with *"Spec approved"*: 350 lines and 8 files; at most 3 in a group, on the same commit; 10 + 25 minutes; episodes and tools always alone; the two limits of case 6~~ (dropped with the groups)
- 2026-12-25 · build: who built a feature is read from the `2b` row **and, if that names nobody, from the attribution lines of its commits.** Older specs rarely name the builder, so the user would have been asked about most of them. If the lines name both agents, the user is asked
- 2026-12-25 · build: a feature on its own branch is left out while its `2b` row is not `PASS` or its worktree has uncommitted changes. Without this, the script offered `text-labels` while it was still being built
- 2026-12-25 · build: the parent's look at a report is a script (`report <file> --requirements <n>`), not reading: cheaper, and it cannot overlook a missing row
- 2026-12-25 · **after the trial: a new reviewer for every feature, no groups, no rule for small ones** · *"Yeah. should be fine. lets start with it and circle back after a weeks worth of runs"* · replaces: small features share a reviewer, because it saved 22% and was less careful
- 2026-12-25 · one after another by default and at night, `--parallel` for two at a time by hand · *"when i run it manually, i can run it with --parallel option, right?"*
- 2026-12-25 · a temporary port for each reviewer · *"i mean a random port that is assigned just for their duration and goes away"*
- 2026-12-25 · the graphics chip of this computer for the reviewers' browser · *"being able to use the iGPU here might also help us substantially"*
- 2026-12-25 · trial case 4 without planted faults · the permission check stopped the command that prepared the copy with the faults (it held a forced branch deletion and a confirmation the user had not given). Finding planted faults was shown in the first trial by single reviewers with the same rules (3 of 3)
- 2026-12-25 · build: a replacement reviewer gets a new port and an empty scratch folder, so that it does not find the notes of the first
- 2026-12-25 · review: a feature that has a report already is checked again only if the user says so at the stop, and never without a stop. Reviews would otherwise replace a report that waits for answers
- 2026-12-25 · review: a reviewer gets 45 minutes and is stopped after 60; the parent then goes on as after a crash

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |
| /check-code M1: uncommitted changes in a tool's own repo were not noticed, so a half-finished tool counted as ready | new | in agents@61f2db1 | new test, failed before |
| /check-code S1: a report that waits on a `-fixes` branch was not shown, and its branch name would have stopped the next reviewer | new | in agents@61f2db1 | new test, failed before |
| Trial M1: once a lower build held its report, the one above was compared with the wrong branch and listed first | new | agents@fb3307b | new test; repeated on a clone of the real project |
| Trial M2: a valid `PASS` with smoothness blocked by the machine was refused | new | agents@fb3307b | new test; an older real report with a non-core blocked test |
| Trial S1: reports with empty evidence, a failed test, a missing picture or a double row were accepted | new | agents@fb3307b | new tests; all 6 trial reports still pass |
| Trial S2: a slip in the form cost a whole new review | new | agents@fb3307b | the reviewer runs the check itself, the parent lets it correct once |
| Trial S3, S4: no steps for a replacement on a build's own branch, for a hanging reviewer, or for one that crashed after its commit | new | agents@fb3307b | read through; a commit on no branch is refused (test) |
| Trial S5: `--asked` let an agent check its own build | new | agents@fb3307b | new test |
| Trial S6: a finished tool was listed without its code in the agents repo | new | agents@fb3307b | new test; `bug-consultation` on the real project |
| Trial S7: a second review on the same day would overwrite the first report | new | agents@fb3307b | only on the user's word at the stop; never without a stop |
| Trial S8: `PASS AFTER FIXES` in the `2b` row counted as ready | new | agents@fb3307b | new test |
| Trial S9: a build could be compared with the branch above it, if a lower commit names the upper feature (caused by the fix for M1) | new | agents@14973e9 | new test |
| Trial S10: a `PASS` was refused when only a check on a real phone was left | new | agents@14973e9 | new test: allowed if the review row names it |
| Trial S11: after a crash, an older report could count as the new one | new | agents@14973e9 | new test; `--after <reviewed commit>` |
| Trial N5, N6, N7: a timer for the 60 minutes; the line about missing fixes names the right branch; three small misreadings | new | agents@14973e9 | tests for N6 and N7 |
| /check-feature M1: the builder of a tool was not read from its commits in the agents repo | new | agents@212b614 | new test; all 25 finished tools of the project |
| /check-feature M2: a `2b` row counted as ready if its notes began with `PASS` | new | agents@212b614 | new test |
| /check-feature M3: tools that stand on each other only in the agents repo were listed in the wrong order | new | agents@212b614 | new test |
| /check-feature S1: a branch with another date in the agents repo was not found | new | agents@212b614 | new test |
| /check-feature S2: the project's browser rule contradicted the reviewers' own browser | new | d487fa3 | read through |
| /check-feature S3: the reviewer switched back, and the parent switched forward again | new | agents@212b614 | read through |
| /check-feature S4: `N/A` for a requirement was refused, and a picture named in plain text had to exist | new | agents@212b614 | new tests; the second review's own report |
| /check-feature N1, N2, N3: Antigravity's timer; the fixed ports; `partial` without a finding | new | agents@212b614 | new tests for N2 and N3 |

## 6. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | 778 of 778 | 2026-12-25 | tool tests 283 of 283 on agents@14973e9 |
| Trial (replaces the browser check and `/check-ui`) | PASS | 2026-12-25 | By an independent reviewer (Opus 5.6, high) on agents@61f2db1, again on agents@fb3307b and agents@14973e9. Cases 1, 2, 3, 6 repeated; case 4 not repeated: its two reports checked against the code, 4 of 5 Must-Fixes confirmed; case 5: only the step for a leftover server. Must-Fix: 0 open; fixed: M1, M2, S1 to S11, N1 to N7; listed: F1 (`plans/fixes/findings/20261225-check-features`) |
| Local checkpoint commit | `2535a6d`, `agents@61f2db1` | 2026-12-25 | |
| `/check-code 20261225 plans/fixes/check-features` | PASS | 2026-12-25 | Reviewed `64c5974`, agents@61f2db1, fixes verified at agents@14973e9; Must-Fix: 0 open; fixed: M1, S1; listed: none |
| `/check-ui` | `N/A — nothing shipped changed` | | |
| `/check-feature plans/fixes/check-features` | PASS | 2026-12-25 | second review by Antigravity (Gemini Neon, High): Reviewed 0c27f5b, agents@14973e9, signed off at e6574ea, agents@212b614; Must-Fix: 3, all 10 findings fixed; report: plans/code_reviews/20261225_check-features_feature_check/report.md; listed: none |
