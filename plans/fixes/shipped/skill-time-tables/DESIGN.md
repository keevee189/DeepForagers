# Fix Spec: Where the time goes, a table at the end of the long skills (`skill-time-tables`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implemented | 2026-12-26 | *"Spec approved"* |
| 2a — Build & Polish | Done | 2026-12-26 | *"Start implementation"*; `agents@0e5e1ea` |
| 2b — Checkpoint & Review | PASS | 2026-12-26 | `agents@0e5e1ea`; built and read through by Claude Opus 5.6, no separate review |
| Archived | Yes | 2026-12-26 | Asked to archive the spec and merge into agents `main` and `20261226`: *"Yes, make it live"* |

- **Track:** `Process / Tooling`
- **Source:** Vijay, 2026-12-26: *"one thing i really loved today was that table where you broke the skill time into different task time. Can we make that an on output"*

## 1. Problem & Root Cause
The skills take minutes to hours, and nobody sees which part takes them. Vijay: *"table is data for us to find bottlenecks. once a hotspot is identified, we will chase after it"*. Today such a table is put together by hand from a session's log, and Claude and Antigravity write different logs. An agent cannot feel how long something took, so a script has to keep the clock.

## 2. Proposed Fix & Files Touched

### 2.1 Which skills, and what they show
| Group | Skills | At the end |
| :--- | :--- | :--- |
| **Work on one feature** | `/build`, `/verify-build`, `/check-code`, `/check-ui`, `/check-feature` | the tasks and their time. Nothing else: features differ too much to compare |
| **Big tasks** | `/check-daily`, `/wrap-daily`, `/check-app-health` | the same for this run, and beside it last time, usually and longest |
| **Runs over several bugs** | `/bug-run --ready` and `--merge`, `/run-micro-batch` with its `/check-micro-fixes` | one line for each bug or card with its stages, and beside the average of this run the same of the earlier ones |

```text
/verify-build · coin-stamps · Claude           /wrap-daily · Claude
Task                          Time             Task                   This run  Last time  Usually  Longest
Build and all tests           3:10             Look                       0:30       0:40     0:35     0:50
check-code: read              6:20             Build and unit tests       1:10       1:05     1:10     1:20
check-code: fix               4:30             Browser tests              4:20       2:36     3:10     5:00
check-ui: walk                8:40             Record and merge           0:50       0:45     0:45     1:10
Claude in all                22:40             Claude in all              6:50       5:06     5:40     8:20
Waiting for you               4:00             Waiting for you            1:20       0:40     0:50     4:00
```
(Made-up numbers. In the chat it is a normal table.)

For a run over several bugs, one line each (made-up numbers):

| Bug | Fix | Merge | Repairs | In all |
| :--- | --: | --: | --: | --: |
| `app-above-phone-bar` | 21 min | 3 min | 1 | 24 min |
| `map-card-cut-off` | 14 min | 2 min | 0 | 16 min |
| **Per bug, this run** | 18 min | 3 min | | **20 min** |
| **Per bug, usually** | 25 min | 3 min | | **28 min** |

- **Waiting for the user** is a row of its own, below the sum and not in it, in every table of a skill that asks something. For the big tasks it has the overall numbers too. No `?` above 2 hours here: a night in between is a real wait.
- **A task done twice** (a re-check) is one row with both times added: `check-code: re-check (2×)`.
- **A task that was not reached or not needed** shows `–`. **A forgotten one** cannot be told from it, and its time is then in the row before. So a row of more than 2 hours gets a `?` and does not count in the overall numbers.
- **Usually** is the middle value of the earlier runs of the same skill by the same agent, from three runs on; before that it stays empty. Where bugs, cards or features are compared one by one, three of these are enough. **Longest** and **Last time** are from the same runs.

### 2.2 The rows
| Skill | Rows |
| :--- | :--- |
| `/build` | read the spec and code · write code and tests · run the tests · try it out · your live changes |
| `/verify-build` | build and all tests · the rows of `/check-code` and `/check-ui` · agreed fixes · record |
| `/check-code` | read · try suspicions and report · fix · re-check |
| `/check-ui` | plan · build and load · walk · report · fix · re-check |
| `/check-feature` | plan · build and tests · blind walk · spec trace · drift hunt · report |
| `/check-daily` | bug run · bring the branches together · all tests · review `<feature>`, one row each · merge and report |
| `/wrap-daily` | look · build and unit tests · browser tests · broken things · record and merge · next day |
| `/check-app-health` | quick check and choice of scenes · walk · find the causes · fix · record |
| `/bug-run --ready` | for each bug: fix · merge. In the builder's report, its own table: reproduce · write fix and tests · all tests · look at the result · read the diff · repair |
| `/bug-run --merge` | bring together and all tests · each bug on screen · the fixes together · read the code · merge and report |
| `/run-micro-batch` | prepare and first tests · for each card: build · precheck · then `/check-micro-fixes` in one row |
| `/check-micro-fixes` | each card · the batch together, with check-ui · lessons for the tools · record and merge |

- **`/bug-run --ready` and `/run-micro-batch` have the times of their stages already** (`.reports/bug-run/<run>.json`, `run.json` of the batch). The table reads them there: no second clock, and nobody can forget a step. The three bug runs of 2026-12-23 and 2026-12-25 had other stages, two reviews for each bug; `from` can show them, but they are not mixed into *usually*. The micro batches so far kept only the time of each card (`metrics.csv`), which counts. `/bug-run` keeps whole minutes only, so its table shows no seconds. `/bug-run --merge` and `/check-micro-fixes` use the clock.
- **The other parts of `/bug-run`** (`--sweep`, `--qualify`, `--prepare`) are talks with the user: no table.
- **`/check-daily`:** how long it takes depends on how many features wait. So its reviews are compared per feature, and its sum is not compared at all.
- **Its table also goes into the saved night report,** because the user may be away.

### 2.3 One table for each command
- **`/verify-build` runs `/check-code` and `/check-ui`:** their rows go into its table, and they print none.
- **A bug fix that goes straight through** from `/build` to the merge: one table at the end, with `/ship-build` as one row, *archive and merge*. Else `/ship-build` has none.
- **A sub-agent that does one of these jobs** (`/check-code` and `/check-ui` of a single bug fix; the builder of a bug run; `/check-feature` under `/check-daily` and `/check-features`) keeps a table of its own and puts it at the end of its report. In the table of the one that started it, it is one row, or one cell in a bug run. So one can see why a `check-ui` or a fix took so long. Two that run at the same time are one row there.
- **Other sub-agents** do not touch the clock, and neither does opencode.

### 2.4 The script: `tools/times.mjs`
| Command | What it does |
| :--- | :--- |
| `start <skill> --agent <agent> --model <model> [--for <slug>]` | begins a run. An older one of this skill in this folder that never ended is closed as *not finished* and counts nowhere |
| `step <skill> <row> [--of <feature>]` | ends the row before and begins this one |
| `wait <skill>` | right before a question to the user. The next `step` ends it |
| `end <skill>` | ends the run, saves it and prints the table. A `step` after that opens it again, and the time between was waiting: such as your changes after a build |
| `from <run>` | the table of a bug run or a micro batch, from the times that these have already |
| `stats` | for the big tasks and the runs over several bugs: the last run of each, then the overall numbers of all runs |
| `save <day>` | for `/wrap-daily`: writes the day's runs into the repo (§2.5) |

- **The names of the rows are in the script.** A wrong one is answered with the right ones.
- **It never holds a skill up:** whatever goes wrong with the clock, it says so in one line and ends without an error. The skill goes on.
- **In the skills it is called together with a command that runs anyway,** so it costs no extra step: `times step wrap-daily build; npm run build …`.
- **A run belongs to its folder,** the worktree, and for the big tasks and `/bug-run --merge`, which change folders, to the project: only one of them runs at a time. So Claude and Antigravity can work at the same time without mixing their times.

### 2.5 Where the times are kept
1. **At once: `.reports/times/` in the main folder,** outside git, one file for each run. Both agents and both system users can write there (checked 2026-12-26), nobody writes into another's file, and the worktrees stay clean, which the checks and merges need.
2. **In the evening: `plans/times/<day>.md`.** `/wrap-daily` writes all finished runs that are not in the repo yet, in the commit that it makes anyway. The wrap itself has not ended by then: it comes into the next file. A second wrap of the same day writes the same file again, with everything in it.

Each run notes the skill, agent, model, what it was for, when it began, and its rows. No words of the user and nothing from the chat.

### 2.6 Files
- **agents:** `tools/times.mjs` and `tools/times.test.mjs` (new); `SKILL.md` of the eight skills with a clock, of `ship-build` and `check-micro-fixes`, a few lines each; `run-micro-batch/SKILL.md` and `bug-run/references/ready.md`, one line for the table; `finish.md` there, the clock; `bug-run/agents/bug-checker.md` and `bug-builder.md` (a table of their own); `AGENTS.md` (`wrap-daily` may write `plans/times/`)
- **DeepForagers:** this spec. `plans/times/` comes with the first wrap.

**Out of scope:** averages for the one-feature skills, though their runs are saved too, in case we want to chase something; how many bugs a check found; the talks (`/ideate`, `/bug-run --sweep`, `--qualify`, `--prepare`) and other skills; making anything faster.

## 3. Track Checklists
Tracks A and B: `N/A — process only`.

### Track C — Process / Tooling
- [x] **Where it lives:** agents repo, branch `<YYYYMMDD>-skill-time-tables`, into its `main` on a separate OK that names the repo; DeepForagers, the same name, into the day branch.
- [x] **Who runs it:** Claude and Antigravity, on both system users, from within the skills. `stats` also by hand.
- [x] **What it can change:** its own files in `.reports/times/`, and `plans/times/<day>.md` in the wrap's folder. It deletes nothing, commits nothing, starts and stops nothing.
- [x] **Trial:** §4.
- [x] **Undo:** `git revert` the commits in the agents repo. The saved times can stay.

## 4. Trial
Cases 1 to 11 in a throwaway copy, with a clock that is given to the script.

| # | Case | Expected |
| :-- | :--- | :--- |
| 1 | `/verify-build` with both checks, a question and a re-check | One table; the rows add up to the sum; waiting is outside it; `(2×)` |
| 2 | `/check-ui` alone | Its own table, without comparison |
| 3 | A fix from `/build` to the merge | One table, `/ship-build` is one row |
| 4 | `/wrap-daily` for the first, second and fourth time | Nothing to compare; last time; all columns |
| 5 | `/check-daily` with two features | Two review rows, *usually* per feature, no comparison of the sum; each reviewer's own table |
| 6 | Claude and Antigravity at the same time, in two folders | Two runs, nothing mixed; *usually* only from the same agent |
| 7 | A row of 3 hours; a run that never ended | `?`, and not in the overall numbers; *not finished* |
| 8 | A wrong name, a folder that cannot be written to | One line, no error, the skill goes on |
| 9 | `save` twice on the same day | One file, every run once |
| 10 | `from` on the three bug runs since 2026-12-23 and on the last real micro batch, read-only | The minutes are the same as in their reports; for the batch, the time of each card |
| 11 | A bug fix whose two reviewers are sub-agents | One row each in the big table, their own tables in their reports |
| 12 | **Real:** Vijay's next `/wrap-daily` and `/check-daily` | A table he can use, from Claude and from Antigravity |

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 5. Decision Log
| Date | Decision | Not chosen, and why |
| :--- | :--- | :--- |
| 2026-12-26 | A table for `/build`, `/verify-build`, `/check-code`, `/check-ui`, `/check-feature`, `/wrap-daily`; `/ship-build` left out if it is quick (Vijay) | `/ship-build` with its own: it is short |
| 2026-12-26 | `/check-daily` too (*"as that will be a big tip sink"*), and `/check-app-health` | |
| 2026-12-26 | `/bug-run` and the micro batches too (*"that should be included too and for micro batch runs too"*), from the times they have already | A second clock beside theirs: two numbers that could differ |
| 2026-12-26 | The last run first, then the overall numbers (*"we are most interested in the last run and then the overall stats"*) | |
| 2026-12-26 | Overall numbers only for the big tasks (*"For the big tasks, we can do the sub tasks as well as the cumulative stats"*) | For all: `/check-code` and `/check-ui` *"will differ by features"* |
| 2026-12-26 | Works in both agents: one script, shared folder, into the repo once a day (his question: *"will we store these all in the repo like we do with code reviews"*) | Each run into the repo at once: stuck on branches, and it would make clean folders unclean |
| 2026-12-26 | Waiting for the user is counted, as a row of its own (*"it would be a great addition to our time data"*) | Inside the other rows: the skill would look slow |
| 2026-12-26 | A stopwatch script | Reading the session logs afterwards: each agent has its own format, and it can change |
| 2026-12-26 | Build: a bug run has only *fix* and *merge* since `bug-run-one-check`, because its builder checks its own work. So the table has these two, and the builder keeps a clock of its own. Told to Vijay | The stages in the approved text (build, check-code, check-ui, repairs, archive): they were from the older runs |

**Claude's choices, listed for Vijay before the approval (2026-12-26, *"Spec approved"*):** the rows (§2.2); `?` above 2 hours; *usually* from three runs on and per agent (§2.1); a reviewer's own table in its report (§2.3); no table for the talks of `/bug-run` (§2.2); the evening's wrap comes into the next day's file (§2.5).

## 6. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| Tests | PASS | 2026-12-26 | Home 802/802; tools 428/428, 18 of them new, at `agents@0e5e1ea` (after them only three sentences in skills changed) |
| Trial | PASS, cases 1 to 11 (builder's own trial, no repeat by a reviewer) | 2026-12-26 | `agents@0e5e1ea`, `trial.sh` in `$AGENT_HOME/scratch/claude/20261226-skill-time-tables/`, on a copy of this repo with a given clock. Case 7 is a unit test (`times.test.mjs`). Case 10 on the real saved runs, read-only. No skill has been run with the clock yet: case 12 is open |
| `/check-code` | PASS (builder's own read-through of the diff) | 2026-12-26 | `agents@0e5e1ea`; three places where two clocks could run at once, fixed |
| `/check-ui` | N/A — nothing shipped changed | | |
