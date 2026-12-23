# Fix Spec: `bug-run`, one command from sweep to merge (`bug-run`)

> **How to use:** Process/tooling spec. *"Spec approved"* moves `Fix Spec` to `Implementation Ready` and commits `spec(bug-run): approved`, then stops. No skill, script or global rule changes until *"Start implementation"*.

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implemented | 2026-12-23 | Vijay: *"Spec approved"*, in answer to "Do you approve the bug-run spec, including the two checkers and the attempt and time limits?" Draft asked for with *"yes please"* |
| 2a — Build & Polish | Done | 2026-12-23 | Vijay: *"Start implementation"* |
| 2b — Checkpoint & Review | PASS | 2026-12-23 | Vijay: *"Ready for review"*. Checkpoint `ed9b780`, `agents@241cd00`; review fixes `b1c04f5`, `agents@d97e5d1` |
| Archived | Done | 2026-12-23 | Vijay: *"Verified, archive it"*, and *"Yes, merge agents"* (agents `main` at `d97e5d1`). Findings carded: `bug-run-merge-after-cut` |

- **Track:** `Process / Tooling`
- **Source:** Vijay, 2026-12-23: *"any approved bug in the list can be fully executed without me being in the loop"*. Replaces the `bug-sweep` and `fix-bugs` skills ([`bug-sweep`](../bug-sweep/DESIGN.md), [`fix-bugs-skill`](../fix-bugs-skill/DESIGN.md), [`fix-bugs-prepare`](../fix-bugs-prepare/DESIGN.md)).
- **Does not wait for** [`scaffold-lifecycle-sync`](../../scaffold-lifecycle-sync/DESIGN.md). Both change `ideate/references/fix-feature-spec.md` and the scaffold's `FIX_TEMPLATE.md`; `bug-run` goes first, and that work is redone on top of it later. Leave its branches and worktree alone.

## 1. Problem & Root Cause
An approved bug still stops for Vijay up to four times: "Ready for review", "go" on the `/check-ui` test plan, "Verified, archive it", and "next". So nothing can run while he sleeps.

- **The test-plan stop was made for episodes and features.** It was kept on 2026-12-21 because agents skipped tests that the spec needed. In the seven most recent fixes with a `/check-ui` run (2026-12-22 and 23), `/check-ui` found no Must-Fix. `/check-code` found real ones in two: `manta-lens-mobile-telemetry-overlap` and `atlas-marker-badge-overlap`.
- **Nobody independent is left without him.** The review rows of at least five of those seven say that the builder did its own review.
- **One session does everything**, so its context fills with the logs of earlier bugs.
- **The steps are spread over two commands** (`/bug-sweep`, `fix-bugs`), and separate skills for preparing and merging would add more.

## 2. Proposed Fix & Files Touched

### 2.1 One command

| Command | What it does | May change |
| :--- | :--- | :--- |
| `bug-run` or `bug-run --help` | Shows this table, the bug states, where things stand, and the command to run next | Nothing |
| `bug-run --sweep [N \| high \| medium \| low \| small \| all]` | Today's `/bug-sweep`, unchanged apart from its name | `plans/fixes/SWEEP.md`, after *"Save these?"* |
| `bug-run --prepare 1,4,7` | Prepares at most five bugs and records the user's answers. Fixes nothing | The cards of those bugs, new cards for other finds |
| `bug-run --ready [1,4,7]` | Fixes at most five ready bugs on a run branch. Asks nothing after "You can go" | The run's own branches and worktree |
| `bug-run --merge [--without 3]` | Brings the good fixes into the day branch, and the lessons of the others | The day branch |
| `bug-run --discard` | Throws the fixes away and keeps what was learned | Cards on the day branch |

- **Every operation is called by its name.** Without one, `bug-run` does only what is harmless and useful: the help, the counts and the next command. Numbers alone (`bug-run 1,4,7`) start nothing, and neither do plain words that don't name the operation: the agent gives the command to copy.
- **An unknown or mistyped option** shows the help and starts nothing. `--final` is accepted as `--ready`.
- **`--sweep` and `--prepare` end with the next command** to copy.
- **`/bug-sweep` and `fix-bugs` go away.** The skill's description keeps "bug sweep" and "fix bugs" as words that start it.

### 2.2 Bug states
Reports, lists and help use these words. The words on the cards stay, because scripts read them.

| State | Meaning | On the card (day branch) |
| :--- | :--- | :--- |
| **New** | The cause or the fix isn't settled | `Exploring` |
| **Prepared** | One fix, or one question; waits for the user | `Exploring` + a valid `Prepared` line |
| **Ready** | Approved, and waits for nothing | `Implementation Ready`, or `Approved` on a micro card |
| **In progress** | Being built or checked | Unchanged; known from the branch or the run's state file |
| **Fixed, waiting for your merge** | Passed, on an open run branch | Unchanged; known from the run's state file |
| **Shipped** | Merged into the day branch | `Implemented`, in `shipped/` |
| **Needs decision** | Something only the user can settle | `Needs decision` |
| **Waiting** | Approved, but another bug comes first, or its must-run tests are missing | As Ready; the script works it out |
| **Parked** | The user put it off | `Parked` |
| **Stuck** | The agent couldn't finish it | `Exploring` + `- **Stuck:** <date>, <run>: <what was tried, why it failed> (<log>)` |
| **Dropped** | Closed without a fix | `Abandoned`, in `abandoned/` |

- Marking a bug Stuck removes its `Prepared` and `Suggestion` lines, so it must be prepared again before a retry. `--prepare` reads the `Stuck` line first and replaces it.
- A prepared bug goes back to New if a file it names has changed since (today's rule).

### 2.3 `--prepare`
Phase 1 of today's `fix-bugs`, with these changes:
1. **Must-run tests.** Each card gets a `## Must-run tests` list: the automated test that fails first, and the UI tests for what the fix changes and could break. The summary shows them, so approving the bug approves the tests.
2. **One sub-agent per bug** (large model, §2.5) reproduces it and writes the card. The parent keeps the summaries and the user's answers. One at a time, because they share a port.
3. **The card must be enough.** The last check of a prepared card: can someone fix it from the card, the repo and the standing rules, without this chat?
4. **Overlaps are named:** bugs in one summary that touch the same files.
5. **Too risky to run alone** (startup, updates, saved data, wide refactors) is said in the summary, under *Could go wrong*, before the user approves.
6. It ends after recording the answers. Approving here starts nothing.

### 2.4 `--ready`

**Which bugs.** With numbers, the ready ones among them. Without, the first five **ready** bugs of the list, not the ready ones among its first five. Skipped, each with its reason: not ready, an open choice on the card, no `Must-run tests`, changed since it was approved, small (for the micro batch), started elsewhere, or waiting for a bug outside the run. Bugs that depend on each other run in that order.

**Before "You can go"** (questions are still allowed here):
1. No other run is open in this repo, and no micro batch is running. A finished run must first be merged or discarded.
2. The main folder is on the day branch and clean.
3. The run branch and its worktree are made, and build, typecheck and tests pass there.
4. The agent's own server starts from the worktree, and the browser opens it.
5. One harmless call of each kind the run needs (git commit and merge in the worktree, npm, browser), and one short call to each sub-agent, so that permission prompts show up now.
6. The computer is on power and will stay awake: by the app's own keep-awake if there is one, otherwise by asking the user.

Then one line: **"You can go, fixing 4 bugs: 1, 3, 4, 7. Skipped: 5 (open choice)."** After it, nothing is asked. It cannot promise that no prompt or usage limit comes later, and says so.

**Branches.**
```
20261223                                 day branch, untouched until --merge
└─ 20261223-bugs-1                       the run, in its own worktree
   ├─ 20261223-bugs-1-<card id>          one per card, cut from the run branch's tip
   └─ 20261223-bugs-1-<card id>
```
- The number counts the runs of that day branch. The run keeps its names and its day branch after midnight.
- Creating the run branch is the lock.
- One worktree for the whole run, so the main folder stays free.

**Each bug, one at a time:**

| Stage | Who | Ends with |
| :--- | :--- | :--- |
| 1. Still there? | Builder | The bug happens at this commit and the approved fix still fits. Otherwise: Stuck, with the evidence, so that its card says so and it is not tried again as it is |
| 2. Build | The same builder; a new one for every card | `/build` up to a commit `fix(<id>): implemented`, with the full suite green |
| 3. `check-code` | A new checker | A report. It never fixes anything |
| 4. `check-ui`, if shipped files changed | Another new checker, so it hasn't seen the code | A report, with `--interactive=false`. Every must-run test has a row |
| 5. Second attempt, only if needed | A builder on the large model | The open Must-Fixes are fixed. Then stages 3 and 4 as re-checks, by new checkers |
| 6. Archive and merge | Parent | `/ship-build` Mode A on the card's branch, then `git merge --no-ff` into the run branch and `git branch -d` |

- **Two attempts per bug:** the build and one repair. Any Must-Fix still open after that makes it Stuck. This is stricter than `/verify-build`, which counts per Must-Fix: at night, a new problem after every repair could go on forever.
- **A must-run test** that was not run and is not explained keeps the verdict from being `PASS`.
- **Sensor-only blocks don't stop a fix** (smoothness on this machine, a real phone or microphone). They go on the report's list *Only you can check*. A blocked core test does stop it.
- **Stuck** also covers: the fix outgrows its card, information is missing from the card, or a merge conflict. The branch stays, unmerged. The run goes on with the next bug, except those that depend on it.
- **The whole run stops** if the run branch itself is broken or a tool it needs is gone. A usage limit or a crash is not an attempt: `bug-run --ready` picks the run up again at the first unfinished stage.
- **A sub-agent without a result after two hours** is stopped, and its bug is Stuck. Adjust after the first runs.
- **Other finds** follow today's `fix-bugs` rules (its section 6): noted as `Found`, carded at archiving, never fixed in this run.

**Never:** push, touch `main` or the day branch, force-delete a branch, or use port 8123.

### 2.5 Parent and sub-agents

| Job | Claude | Antigravity |
| :--- | :--- | :--- |
| Parent, prepare, check, second attempt | Opus, medium | Neon, medium |
| First build | Sonnet, medium | Helium, medium |
| Micro cards | Qwen, high reasoning, through `/run-micro-batch` | the same |

- **Input:** the card's path, the branch, the worktree, and where to write the log. Nothing else from the chat. If something is missing, the sub-agent says so and stops; it never guesses.
- **Output:** the last message is `<stage> · <done | problems | stuck> · <one line>`, plus the finding numbers. The full report goes to `.reports/bug-run/<run>/<id>-<stage>.md` in the main checkout.
- **The parent shows one line per stage:** `**Bug 3 · Manta caption** · check-code · 1 problem, repairing · [log](…)`. It never pastes logs.
- **Only the parent** merges, archives and updates the state file.
- **A steady beginning for the cache.** Claude's two sub-agents are definition files with model, effort, preloaded skills (`build`; `check-code` and `check-ui`) and `experimental: cacheTtl: 1h`. Card and branch come last, in the call. By default a sub-agent's cache lasts five minutes ([docs](https://code.claude.com/docs/en/prompt-caching.md#subagents-and-the-cache)). Opus and Sonnet each have their own cache.
- **Antigravity** reads the same two files as instructions. The build finds out whether it can start sub-agents with a chosen model. If not, it uses its own model and says so in the report.

### 2.6 State file and report
- **State:** `.reports/bug-run/<run>.json` in the main checkout, written only by the script: base commit, bugs, stage, attempts, model, result, reason and log paths. It is outside git, so throwing a run away doesn't lose it.
- **Morning report:** `.reports/bug-run/<run>.md`. Fixed (before and after pictures), stuck and why, skipped and why, new cards, *Only you can check*, and per bug the model, attempts and Must-Fixes found, for judging Sonnet as builder. It ends with the link to the run's build on the agent's port, and the two commands.
- **Good morning** (global Guardrail 11) first shows one line for a run that isn't merged or discarded: *"Last night's run: 3 fixed, 1 stuck"*, with the link.

### 2.7 `--merge` and `--discard`
Typing the command is the approval, for that run only.

**`--merge`**
1. Refuse while the run is still going. If a newer day branch than the run's exists, name both and ask.
2. Apply `/ship-build`, *One Ship at a Time*. If the day branch has moved, merge it into the run branch and test again.
3. On the run branch, write the `Stuck` line on the card of each stuck bug.
4. Fast-forward the day branch to the tested commit, remove the worktree, and `git branch -d` the merged branches. The branches of stuck bugs stay.
5. Next step shown: `/ship-build merge-gate`. A gate run before the night no longer counts.

**`--merge --without 3`** first undoes that bug's merge on the run branch (`git revert -m 1`, commit `revert(<id>): rejected in <run>`), puts its card back as New with `- **Rejected:** <date>, <run>: <the user's words>`, and tests again. Cards found on the way are kept, unless that fix caused them. If a later fix was built on it, or the revert conflicts, stop and say which.

**`--discard`** lists what will be thrown away and asks for one yes. Then, on a `-spec` branch merged as in `/ideate`:

| Result in the run | Card on the day branch |
| :--- | :--- |
| Stuck | Stuck, with the reason |
| Passed, whole run discarded | Stays Ready, unless the user says that fix was wrong |
| Passed, but the user rejects it | New, with a `Rejected` line |
| New cards found on the way | Copied over, except those the thrown-away fixes caused |

It marks the run discarded in the state file, removes the worktree if it is clean, and shows the `git branch -D` command for the user to run. Agents may not force-delete.

### 2.8 Where else the stops go away

| Work | Stops that stay |
| :--- | :--- |
| Episodes, features | All of today's. New: `/check-code` must be at its final `PASS` before the `/check-ui` test plan is shown |
| Tools | All of today's |
| A single fix or escalated micro card outside `bug-run` | *"Spec approved"* and *"Start implementation"*. Then build, checks by fresh sub-agents, archive and merge into the day branch, unless the user asks to stop somewhere. Ends with a report and pictures |
| Micro batch | *"Spec approved"* and *"Run the batch"*. When the batch finishes, a fresh sub-agent runs `/check-micro-fixes`; the `PASS` cards are archived and merged. If the launching session is gone, running `/check-micro-fixes` does the same |
| Merge gate, `main`, pushing | All of today's, including the test-plan stop in `/check-ui --merge` |

A single fix that reaches `/verify-build`'s retry cap, or a merge that conflicts, stops and is reported, as today.

### 2.9 Files

**Agents repo**

| File | Change |
| :--- | :--- |
| `skills/bug-run/SKILL.md` | New and short: options, states, rules that always hold, which file to read |
| `skills/bug-run/references/sweep.md`, `prepare.md`, `ready.md`, `finish.md` | One per step, read only when used. The first two come from the old skills |
| `skills/bug-run/references/player-impact.md` | Moved from `skills/bug-sweep/references/` |
| `skills/bug-run/agents/bug-builder.md`, `bug-checker.md` | The two sub-agents (§2.5) |
| `skills/bug-sweep/`, `skills/fix-bugs/` | Removed |
| `tools/bug-sweep.mjs` → `tools/bug-list.mjs`, with its test | New names, new states, `Stuck` and `Rejected` notes. The saved list moves to `scratch/<agent>/bug-run/` |
| `tools/fix-bugs.mjs` → `tools/bug-run.mjs`, with its test | Picks for `--prepare` and `--ready`, help with the current counts, the state file |
| `tools/project-summary.mjs`, with its test | Knows open, merged and discarded runs, so a fixed bug isn't offered again. A card's `fix(<id>)` commit no longer counts once a later `revert(<id>)` exists; today such a card would show as "in review" |
| `SKILL.md` of `build`, `verify-build`, `ship-build`, `run-micro-batch`, `check-micro-fixes` | §2.8; `ship-build` Mode A can also merge into a run branch |
| `skills/ideate/SKILL.md`, `references/fix-feature-spec.md`, the scaffold's `FIX_TEMPLATE.md` | New name and path; `## Must-run tests` for bugs |
| `AGENTS.md` | Guardrail 2 (write steps of `bug-run`), 3 (what counts as agreement to archive), 11 (run line), skill list, a "Renamed" note |

**DeepForagers:** `plans/fixes/FIX_TEMPLATE.md`, `plans/fixes/micro/README.md` (path, name, must-run tests, who merges a batch), `AGENTS.md` (micro-card gate), the heading text in `plans/fixes/SWEEP.md`, and the comments in `tests/standards-sync.test.ts`. No app code.

**Outside git:** two links in `~/.claude/agents/` to the sub-agent files. Vijay runs the command, or says yes to it.

**New text of Guardrail 3, first sentence:** *"Never archive without explicit agreement and never push without explicit OK. For a fix, 'Start implementation' is that agreement; for a micro batch, 'Run the batch'; for `bug-run`, the user's approval of the bug covers archiving on the run branch, and only `bug-run --merge` moves it into the day branch. Episodes, features and tools always need their own 'archive it'."*

Older records keep the old names.

## 3. Track Checklists
Tracks A and B: `N/A — process only`.

### Track C — Process / Tooling
- [x] **Where it lives:** agents repo, branch `<YYYYMMDD>-bug-run`, into its `main` on a separate OK that names the repo. DeepForagers, same branch name, into the day branch.
- [x] **Who runs it:** Vijay, by hand, in Claude (`vijay`) or Antigravity (`vijay_oci`). One open run per repo. *(Checked in Claude; not yet tried in Antigravity.)*
- [x] **What it can change:** the last column of §2.1. **It can delete** its own clean worktree and merged branches (`git branch -d`). It never deletes unmerged work.
- [x] **Trial:** §4.
- [x] **Undo:** revert the named commits in both repos and remove the two links. State files and reports are outside git and harmless. An open run is merged or discarded first. *(Checked by reading, not tried.)*

## 4. Trial
Written before the build. **Part A** runs on a clone in `$AGENT_HOME/scratch/<agent>/<YYYYMMDD>-bug-run/`, with the worktree copies of the skill and scripts and small made-up bugs.

| # | Case | Expected |
| :-- | :--- | :--- |
| 1 | `bug-run`, `--help`, `--redy` | Help and current counts; nothing starts, nothing changes |
| 2 | `--sweep`, compared with today's `/bug-sweep` on the same cards | Same bugs, order and numbers |
| 3 | `--prepare` with two bugs; approve one, skip one | Both cards have must-run tests; one is Ready, one stays Prepared; no fix starts |
| 4 | `--ready` with five kinds: ready, open choice, no must-run tests, small, parked | Only the first is fixed; the others are named with the reason before "You can go" |
| 5 | Three bugs, the second impossible to fix as its card says | 1 and 3 are on the run branch, 2 is Stuck; the day branch has not moved |
| 6 | Stop the session in the middle of bug 2, then `--ready` in a new one | It goes on with bug 2 and doesn't repeat bug 1 |
| 7 | With that run open: `--sweep`, `--ready`, project summary | Fixed bugs read "waiting for your merge"; a second run is refused |
| 8 | `--merge` after a new commit on the day branch | Tested again; both histories are there; the stuck card has its reason |
| 9 | `--merge --without 1` | Fix 1 is gone, its card is New with the reason and not "in review"; the others are in |
| 10 | `--discard` | One yes; no fix on the day branch, but the stuck reasons and unrelated new cards are; branches are left, with the command to delete them |
| 11 | Agent definitions | The builder runs on Sonnet and the checker on Opus, both medium; bug 2's builder reads its beginning from the cache |
| 12 | A single fix after "Start implementation", and a finished micro batch | Both archived and merged with no question. An episode or feature still stops at the test plan |

**Part B, daytime, on DeepForagers:** `bug-run --ready` with two easy bugs that Vijay has approved, while he is there. Expected: no question after "You can go", one line per stage, a report he can follow without the logs, and both fixes on the run branch. He then tries them and merges. The first night run comes only after this.

**After three nights,** look at Sonnet's results together: bugs that needed the second attempt, Must-Fixes, stuck bugs. No firm claims from fewer.

## 5. Decision Log
| Date | Decision | Rejected | Why |
| :--- | :--- | :--- | :--- |
| 2026-12-23 | Approved bugs run to the end without Vijay | A stop at the test plan for every fix | *"any approved bug in the list can be fully executed without me being in the loop"*. Changes his decision of 2026-12-21 to keep that stop, for fixes only |
| 2026-12-23 | Must-run tests are on the card and approved with it | Trusting the agent's own plan | Skipped tests were the reason for the stop |
| 2026-12-23 | Episodes and features keep the test-plan stop, after `/check-code` | Dropping it everywhere | *"i want a gate after build and between check-code and check-ui"* |
| 2026-12-23 | Tools keep today's flow | Running them through | *"i will be closely working with you on any changes to it"* |
| 2026-12-23 | Preparing in the evening and fixing at night are options of one skill | A `prepare-bugs` skill; `--batch` as the name | One set of rules. "Batch" already means micro batches |
| 2026-12-23 | `--ready` | `--final` as the main name | The script and the summary already say "ready". *"i will call them ready from now on"* |
| 2026-12-23 | A run branch with one branch per bug, merged in the morning | One shared branch; merging each fix straight into the day branch | A stuck bug stays out of the way, and a whole night can be thrown away. The parent branch was Vijay's idea |
| 2026-12-23 | `--merge` and `--discard`; both keep the lessons | A `merge-bugs` skill with `--errors` | A mixed night is the normal case, and the name should warn that work is thrown away |
| 2026-12-23 | The name `bug-run` | `fix-bugs` (too narrow), `bug-triage` (means choosing), `bugs` (one letter from Claude Code's `/bug`) | *"agreed :)"*. Claude Code's command list has no `/bug-run`; `/run` is a separate one |
| 2026-12-23 | The sweep moves in as `--sweep`; one reference file per step | Keeping `/bug-sweep` as well | *"can we also bring bug-sweep inside bug-run"*; the split keeps the skill small |
| 2026-12-23 | Sub-agents, one bug at a time; models as in §2.5 | Bugs in parallel; Haiku for fixes | Vijay chose the models and the order. A bug's card and branch are the only input |
| 2026-12-23 | Prepare five per command, fix five per run | Ten a night | Raise it once a few mornings look good |
| 2026-12-23 | `check-code` and `check-ui` get a new checker each | One checker for both | `/check-ui` must not have seen the code, or it is no longer an outside view. Confirmed with *"Spec approved"* |
| 2026-12-23 | Two attempts per bug, not per Must-Fix; two hours at most per sub-agent | `/verify-build`'s count; no time limit | Nobody is there to stop an endless repair. Confirmed with *"Spec approved"* |
| 2026-12-23 | Build without waiting for `scaffold-lifecycle-sync` | Archiving it first | *"it is an extremely low priority project. It can be redone again later."* |
| 2026-12-23 | An approved card without must-run tests is Waiting, and `--prepare` adds them | Calling it Ready and then skipping it | Every card approved before today lacks the list (build) |
| 2026-12-23 | The script also decides the next step, writes the sub-agent's prompt, and refuses a result without its commit or report | Leaving that to the parent | The night then follows the same rules every time, and a crash can be picked up (build) |
| 2026-12-23 | Second attempt and `--prepare` use the `bug-builder` file with the model set to Opus | A third agent file | Two files as agreed; the model can be set per call (build) |
| 2026-12-23 | Every operation must be named; plain `bug-run` is the same as `--help`; `bug-run 1,4,7` goes away, and with it `/ideate`'s exception | Preparing and fixing in one command | Vijay: *"bug-run with no arguments is the same as bug-run --help. For every other operation … we need to call it explicitly"*, and *"default is restricted to some harmless, useful operation"* |
| 2026-12-23 | `--prepare` also takes a Ready bug when its number is given and its card leaves a choice open | Refusing it as ready | `--ready` leaves such a bug out, so no command could move it on (trial, case 4) |
| 2026-12-23 | A builder that finds the approved fix no longer fits ends with `stuck`, not `skipped` | A second outcome | A skipped card stayed Ready with no reason on it, and every run would have tried it again (trial, case 5) |
| 2026-12-23 | A step that begins again sets the cut-off try's report aside | Keeping it | It could have passed for the new try's report (trial, case 6) |
| 2026-12-23 | In a micro batch, a card the reviewer built itself gets `/check-code` from another new sub-agent before the merge | Merging it with the rest | Nobody else would have looked at it, now that the batch merges by itself (trial, case 12) |
| 2026-12-23 | A must-run test that can't be run as written stops the fix (Stuck), and preparing tries each screen first | Letting the checker use a similar test | Two checkers decided the same case differently; skipped tests were the reason for the old stop (trial, cases 5 and 12) |
| 2026-12-23 | Long operations never use the main folder: `--prepare` and the notes of `--discard` get a worktree too, as `--ready`, `--merge` and the micro batch have | Only a branch of their own | Vijay: *"in addition to doing them in their own branch, we should also make them happen in their own work tree"* |
| 2026-12-23 | Whenever no step runs, the script keeps the worktree clean and on the run branch; `do resume` does it for a run that was cut short | Telling the parent to switch | A stopped run could bring a stuck bug's half-built code onto the day branch, and a resumed one could drop finished fixes (review, M1 and M3) |
| 2026-12-23 | A run is finished with its last result, and closing it looks only at the run's own fixes | A last `do next`; checking every card of the run | A session that ended too early, or a bug fixed elsewhere, left a run that nothing could close (review, M2 and M4) |
| 2026-12-23 | What a checker leaves behind goes on a side branch, and `/check-ui` never gets the code review | Committing it on the card's branch | A checker's experiments must not become part of the fix (review, S3 and S4) |

## 6. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-23 | 649 pass |
| `node --test $AGENT_HOME/agents/tools/*.test.mjs` | PASS | 2026-12-23 | 219 pass, from the worktree copy at `d97e5d1` |
| Trial (§4; replaces the browser check and `/check-ui`) | PASS | 2026-12-23 | Reviewer: cases 5-10 repeated at `agents@d97e5d1` (script level), re-tests green (649 pass); 1, 2, 4, 11 and a real repair matched at `agents@241cd00`; 3 and 12 judged from the builder's evidence; M1-M4 no longer reproduce. No real sub-agent, server or browser ran on `d97e5d1`. Not tried: Antigravity, a whole night. Builder's record below. Part B waits for Vijay |
| Local checkpoint commit (`fix(bug-run): implemented`) | PASS | 2026-12-23 | `ed9b780`, `agents@241cd00` |
| `/check-code 20261223 plans/fixes/bug-run` | PASS | 2026-12-23 | Reviewed `5a9cd71`, `agents@241cd00` (PASS AFTER FIXES: M1-M4); fixes verified at `b1c04f5`, `agents@d97e5d1`. Deferred, Should-Fix: S9, `--merge` can say "no fixes" and still bring in a reviewed fix whose session died between its merge and its result. Deferred, Nice-to-have: N4, recording an archive does not check that the folder is clean; N5, `--discard` does not check for an untidy worktree. Should-Fix → [`bug-run-merge-after-cut`](../../bug-run-merge-after-cut/DESIGN.md) (holds N4 and N5 too) |
| `/check-ui` | N/A — nothing shipped changed | | Process only |

### Trial record, Part A (builder, 2026-12-23)
Run on throwaway clones in `$AGENT_HOME/scratch/claude/20261223-bug-run/` (`home`, `home2`, `home3`, `homeA`, `homeB`), with made-up bugs `trial-a` to `trial-g`. Real sub-agents and fresh `claude -p` sessions. The scripts and texts were corrected while it ran; the cases a correction touched were run again, except where noted.

| # | Result | Seen |
| :-- | :--- | :--- |
| 1 | matched | Real cards: help and counts, no ref or file changed |
| 2 | matched | Real cards, against the live `/bug-sweep`: same bugs, order and numbers, also for `--small`, `--only High` and `--all` |
| 3 | matched | Both cards got must-run tests; one approved, one left prepared; no fix started. For the other, it found that the approved fix would have changed nothing |
| 4 | matched | One reason each for open choice, no must-run tests, parked. The small one is not on the big list at all |
| 5 | matched | 1 and 3 on the run branch, 2 Stuck, day branch unmoved. In this run, bug 1's checker accepted two must-run tests that can't be run as written; the text is stricter since. That bug was not checked again in a run |
| 6 | matched | The build of bug 2 was cut off after 20 s; a new session went on with it and left bug 1 alone |
| 7 | matched | "fixed, waiting for your merge", "in progress"; a second run refused |
| 8 | matched | Both histories in, tested again, Stuck reason on the card. An uncommitted file in the main folder stopped the first try, as it should |
| 9 | matched | Fix 1 undone, card New with the reason, its two new cards kept, fix 3 in |
| 10 | matched | One yes; reasons and new cards on the day branch, no fix; branches left with the command. Again with the worktree: matched |
| 11 | matched | Transcripts: builder Sonnet 5.6, checkers Opus 5.6, all medium, 1-hour cache; bug 2's builder read 34k of its first 45k tokens from the cache |
| 12 | matched | Single fix (`trial-d`): built, reviewed by two new sub-agents, archived and merged with no question. A first try on `trial-a` stopped, because its tests can't be run as written. Micro batch: two cards of 2026-12-21 replayed, reviewed, archived and merged with no question. **Only by reading:** that a feature still stops at the test plan, and that `/run-micro-batch` starts the review by itself |

**Not tried:** a repair after a Must-Fix (script tests only), Antigravity, a whole night.
