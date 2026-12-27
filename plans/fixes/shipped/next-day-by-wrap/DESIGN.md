# Fix Spec: After a good wrap, the next day is ready (`next-day-by-wrap`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implemented | 2026-12-26 | *"Spec approved"* |
| 2a — Build & Polish | Done | 2026-12-26 | *"Start implementation"*; `agents@ca06d8a` |
| 2b — Checkpoint & Review | PASS | 2026-12-26 | `agents@ca06d8a`; built and read through by Claude Opus 5.6, no separate review: Vijay was told so before he answered |
| Archived | Yes | 2026-12-26 | Asked to archive the spec and merge it into agents `main` and `20261225`: *"Yes, make it live"* |

- **Track:** `Process / Tooling`
- **Source:** Vijay, 2026-12-26: *"If our merge-daily is successful (day merged to main), we should automatically setup the daily and daily_feature branch for tomorrow (essentially no need to run prepare-daily again)"*

## 1. Problem & Root Cause
On a good day `/prepare-daily` has nothing to decide, and is still one more command. Vijay's evening: *"i am done at 4pm. so i can just run check-daily and it is done at 8pm. I run wrap-daily , set up things for tomorrow and go to sleep at 10pm"*.

Four things are in the way today:
1. `daily new` refuses a day branch that is newer than today.
2. **The feature branch is switched off in DeepForagers:** `rules/skills/check-daily.md` does not exist, so features go straight into the day branch, and `/check-daily` has no features to check.
3. **The report of `/check-daily` has the date of the evening.** The next morning *good morning* looks for that morning's date and shows nothing.
4. `/wrap-daily` does not say when finished features still wait for `/check-daily`.

## 2. Proposed Fix & Files Touched

### 2.1 The order of a day
Build → `/check-daily` (good features go into the day branch) → `/wrap-daily` (the day goes into `main`, the next day is made), the same evening or the next morning.

### 2.2 `/wrap-daily`, at the beginning
Finished features that wait on the feature branch: one line that names them, and one question, *"Run `/check-daily` first, or go on without them?"* None waits: no question.

### 2.3 `/wrap-daily`, at the end
**Only when `main` has the whole day** (`git merge-base --is-ancestor`), and before the question about the push:
1. **Something is left to decide?** Then make no branch, name it in one line each, and point to `/prepare-daily`:
   - a finished feature that is not in the day branch, whatever its check said, or one that was merged but not archived
   - a bug run that is still open
   Builds and specs that are still going, and accepted bugs, do not count: they are only listed.
2. **Nothing left:** `daily new --next` makes the day branch, `worktree collect` the feature branch, if that is switched on.
3. **Say it in one line:** *"`20261227` and `20261227-feature` are ready."*

A *no*, a failure or a conflict: no new branches. The branches stay local, as today.

### 2.4 Which date
| When the wrap ends | The new day is |
| :--- | :--- |
| Today has a day branch already | tomorrow |
| Today has none, before 18:00 | today (a wrap in the morning, or of a day that was left over) |
| Today has none, from 18:00 on | tomorrow |

**A day off:** if the newest day branch is older than today and has nothing that `main` does not have, `daily new` renames it, and its feature branch, to today's date, instead of making another one and leaving an empty day behind. It never renames a branch that has a commit of its own, was pushed, or on which a build was begun: then it makes a new day as today.

### 2.5 The report of the evening
`night line` shows the newest report of the last 18 hours, not only the one with today's date.

### 2.6 `/prepare-daily` stays
For days on which something is left to decide, or if no wrap was run. If the next day is there already, it says so and does only what is missing, as today.

### 2.7 Files
- **agents:** `tools/daily.mjs` (`new --next`, renaming, a line on waiting features in `look`), `tools/night.mjs` (`line`), their tests; `skills/wrap-daily/SKILL.md`, `skills/prepare-daily/SKILL.md`; `AGENTS.md` (Guardrail 2: `wrap-daily` may make the two branches; the router; §6)
- **DeepForagers:** this spec; `rules/skills/check-daily.md`, which switches the feature branch on, and its line in `AGENTS.md`

**Out of scope:** `one-branch-by-day` (fixes on the feature branch, repairs at night), which is still a draft and comes later; the night timer.

## 3. Settled questions
1. **Settled: the feature branch is switched on, together with this** (Vijay, 2026-12-26: *"Yes, switch it on"*). From then on a finished feature reaches the day branch only through `/check-daily`. The timer stays off: Vijay starts the check himself.
2. **18:00** is the hour from which a wrap makes tomorrow's branch, if today has none (2026-12-26, with the approval).

## 4. Track Checklists
Tracks A and B: `N/A — process only`.

### Track C — Process / Tooling
- [x] **Where it lives:** agents repo, branch `<YYYYMMDD>-next-day-by-wrap`, into its `main` on a separate OK that names the repo; DeepForagers, the same name, into the day branch.
- [x] **Who runs it:** Claude and Antigravity, by `/wrap-daily`.
- [x] **What it can change:** makes two local branches, switches the main folder to the new day (same commit, so no file changes), renames an empty day. It deletes nothing and pushes nothing.
- [x] **Trial:** §5.
- [x] **Undo:** `git revert` the commits in both repos. A day that was made too early is empty.

## 5. Trial
Cases 1 to 8 in a throwaway clone, with a clock that is given to the script.

| # | Case | Expected |
| :-- | :--- | :--- |
| 1 | Good evening, 21:45, today has its day branch | Tomorrow's day and feature branch, both at `main`; the main folder is on the new day |
| 2 | Good morning, 08:00, yesterday's day | Today's branches |
| 3 | Afternoon, 14:00, yesterday's day, today has none | Today's branches (the real case of 2026-12-26) |
| 4 | A feature with bugs waits | The day goes into `main`, no new branches, the feature is named, `/prepare-daily` |
| 5 | A *no*, and a failed unit test | No new branches |
| 6 | Saturday evening, then Monday morning | Sunday's empty branches are renamed to Monday |
| 7 | The same, but Sunday's branch has a commit | Nothing is renamed; Monday starts as today |
| 8 | `/check-daily` at 20:00, *good morning* at 08:00 | The two lines of the evening's report |
| 9 | `/check-daily --night` after an evening's wrap | Nothing to do; tomorrow's branches are unchanged |
| 10 | **Real:** Vijay's next evening | Both branches are ready, without `/prepare-daily` |

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 6. Decision Log
| Date | Decision | Not chosen, and why |
| :--- | :--- | :--- |
| 2026-12-26 | A good wrap makes the next day's branches (Vijay, *Source*) | `/prepare-daily` every day |
| 2026-12-26 | `/check-daily` comes before `/wrap-daily` (*"wrap-daily , that is why i said needs to come after check-daily"*) | After it: features would reach `main` a day late |
| 2026-12-26 | The feature branch is switched on with this build (*"Yes, switch it on"*) | Leave it off: `/check-daily` would only have bug runs to check |
| 2026-12-26 | Build: git keeps, in its settings of the branch, the commit at which a day was made. Only so can an empty day be told from a wrapped one, which has nothing that `main` lacks either | Compare with `main` only: it would rename wrapped days |
| 2026-12-26 | Build: one part of §2.2 was there already, `daily look` names finished features that wait | |

**Claude's choices, listed for Vijay before the approval (2026-12-26, *"Spec approved"*):** no branches while something is left to decide (§2.3); the dates (§2.4); renaming an empty day after a day off; the question in §2.2.

## 7. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| Tests | PASS | 2026-12-26 | Home 802/802; tools 406/406 at `agents@ca06d8a` |
| Trial | PASS, cases 1 to 9 (builder's own trial, no repeat by a reviewer) | 2026-12-26 | `agents@ca06d8a`, `trial.mjs` in `$AGENT_HOME/scratch/claude/20261226-next-day-by-wrap/trial/`, on copies of this repo with a given clock. Case 5: only the part where the day is not in `main`; the skill stops earlier after a failure. Case 10 is open: Vijay's next evening |
| `/check-code` | PASS (builder's own read-through of the diff) | 2026-12-26 | `agents@ca06d8a`; no findings |
| `/check-ui` | N/A — nothing shipped changed | | |
