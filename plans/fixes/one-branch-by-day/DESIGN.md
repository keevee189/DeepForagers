# Fix Spec: Fixes and features share one branch by day, and the night repairs what is clear (`one-branch-by-day`)

> **How to use:** Process/tooling spec. *"Spec approved"* moves `Fix Spec` to `Implementation Ready` and commits `spec(one-branch-by-day): approved`, then stops.

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Exploring | | *"Spec approved"* → `Implementation Ready` + commit `spec(one-branch-by-day): approved` |
| 2a — Build & Polish | Pending | | Trigger: *"Start implementation"* |
| 2b — Checkpoint & Review | Pending | | Commit (`fix(one-branch-by-day): implemented`): |
| Archived | Pending | | |

- **Track:** `Process / Tooling`
- **Source:** Vijay, 2026-12-26: *"both fixes and features go into the daily_feature branch [...] and the check-dailyly will then run a check-feature on them, fix the issues and if they all were resolved, merge the daily_feature branch back to daily"*

## 1. Problem & Root Cause
Vijay's model of 2026-12-25 sent fixes and features through the night check. The spec approved later that day (`night-feature-check`) sends only features there: a single fix goes straight into the day branch, and a bug run starts from the day branch. It also repairs nothing at night.

What that costs:
- **The evening's bug run cannot take bugs of the same day's features,** because it does not have them.
- **Every clear flaw waits for the morning,** although nobody needs to decide anything about it.
- **Two rules for where work goes,** which are hard to remember.

The collecting branch and the timer are both still off, so nothing that is in use changes.

## 2. Proposed Fix & Files Touched

### 2.1 Where work goes
| Work | Goes into |
| :--- | :--- |
| Feature, episode, a fix that can wait, a bug run | the collecting branch, `<YYYYMMDD>-feature` |
| Urgent fix, the bug is in the day branch | the day branch at once, and from there into the collecting branch |
| Urgent fix, the bug is only in one of today's features | the collecting branch |
| A feature that has to go out today while the collecting branch waits for serious bugs | the day branch (`wrap-and-prepare-daily`, §2.6) |
| Specs, tools, micro batches | the day branch, as today |

**A fix goes where the bug is.** Example: `feature_1` is on the collecting branch, `feature_2` is being built on top of it, and a bug of `feature_1` shows up. The fix gets a branch of its own from the collecting branch and goes back there, not into `feature_2`: if that moved to the next day, the fix would move with it. `feature_2` has the fix when it ships, or earlier if the build needs it.

**All of this only where the collecting branch is on** (`rules/skills/check-daily.md`). Elsewhere everything stays as it is.

### 2.2 Choosing the branch for a fix
- **Vijay names it:** *"build a fix for x in daily"*, or *"in daily_feature"*. `daily` and `daily_feature` always mean today's two branches.
- **He doesn't:** Claude or Antigravity asks once, before the build begins, with two buttons, *daily* and *daily_feature*. The first one is the recommendation, with the reason in one line: where the bug is, and whether it can wait. After that a fix runs without stopping, as today.
- **The branch he named does not have the bug:** say so and ask, instead of building a fix for nothing.
- **A bug run never asks:** it always works on the collecting branch.

The answer is written on the card, `Branch: daily` or `Branch: daily_feature`, so that `/build` and `/ship-build` read the same thing.

### 2.3 The night
`/check-daily`, by the timer or by hand. The bug run comes first, as today.

1. **Collect:** bring the day branch into the collecting branch, then run all tests.
2. **The bug run,** if there is a finished one: its check as today (`bug-run --merge --night`), but it goes into the collecting branch instead of the day branch. If it stays wrong after step 5, it is not brought in, and holds up nothing else.
3. **Single fixes:** one check for all of them together, by one new reviewer, by the rules of the bug run's check. Each fix had its own two reviews by day, so a full `/check-feature` for each would cost far more than it finds.
4. **Features and episodes:** `/check-feature` for each one, by a new reviewer, as today.
5. **Repairs** (§2.4), then all tests again.
6. **Everything resolved?** The collecting branch goes into the day branch. **If not,** nothing goes in, and Vijay decides in `/prepare-daily`: fix it first, file it and go on, or move the branch on to the next day (`wrap-and-prepare-daily`, §2.6).

### 2.4 What the night may repair
**Only a clear flaw:** the report names the cause and the lines, there is one right answer, and nobody has to judge how something looks, reads or behaves. Everything else waits for Vijay, with its picture: layout, wording, a changed spec, a cause that is not known.

- **One try for each flaw.** No second one, no matter how close it was.
- **The repairer is a new sub-agent,** neither the one that found the flaw nor the one that checks the repair.
- **Another new reviewer looks at the repair only,** and at what it could have broken. *Not good* means: the repair is undone, and the flaw waits for the morning.
- **An unclear case is not clear:** it waits.
- **The clock:** no repair begins after 7:00, and the night ends at 8:00.

**Why so strict:** in the reviews of `text-labels` and `chapter-circle`, several new flaws came from the repairs of earlier ones (`M6`, `M7`, `M9`, `S8`; `M6`, `S6`), and the first tries at one label bug missed its cause.

**Small flaws still go on the findings list,** and are not repaired at night. They never stopped a merge.

### 2.5 The report
`.reports/night/<YYYYMMDD>.md`, as today, plus one line for single fixes and one for repairs: what was repaired, what was tried and undone, what waits. It also counts how many nights ended without anything left for Vijay. After five nights he looks at the numbers.

### 2.6 Files
**Agents repo:**
- `skills/check-daily/SKILL.md`: §2.3 and §2.4. Its rule *"never repair a fix or a feature"* goes.
- `tools/night.mjs` with its tests: also lists single fixes, and keeps a feature or fix from going in while a flaw is open.
- `tools/project-summary.mjs` with its tests: `waitingFeatures` also finds archived fixes on the collecting branch, without tools.
- `tools/bug-run.mjs` with its tests, `skills/bug-run/references/ready.md`, `finish.md`: a run starts from the collecting branch and goes into it, where that is on.
- `skills/build/SKILL.md`, `skills/ship-build/SKILL.md`: §2.1 and §2.2.
- `skills/ideate/references/fix-feature-spec.md`: the line `Branch:` on a fix card.
- `AGENTS.md`: Guardrail 2 (`check-daily` may repair), Guardrail 3 (the timer's OK covers the repairs), §6.

**DeepForagers:** `plans/fixes/FIX_TEMPLATE.md` with the line `Branch:`, and this spec. Switching it on, `rules/skills/check-daily.md` and its line in `AGENTS.md`, stays a step of its own, on Vijay's word.

**Build it after `wrap-and-prepare-daily`:** both change `ship-build` and `project-summary.mjs`.

**Out of scope:** lighter `check-*` skills; Antigravity by a timer; micro batches.

## 3. Track Checklists
Tracks A and B: `N/A — process only`.

### Track C — Process / Tooling
- [x] **Where it lives:** agents repo, branch `<YYYYMMDD>-one-branch-by-day`, into its `main` on a separate OK that names the repo. DeepForagers, same branch name, into the day branch.
- [x] **Who runs it:** by day the agent that builds; at night the timer in Claude, or Vijay with `/check-daily`.
- [x] **What it can change:** the collecting branch and its worktree, now also with repairs; the day branch, only if everything is resolved. Never `main`, never a push.
- [x] **Trial:** §4.
- [x] **Undo:** `git revert` the commits in both repos. Before that, bring an open collecting branch into the day branch or move it on.

## 4. Trial
Cases 1 to 9 on a throwaway clone in `$AGENT_HOME/scratch/<agent>/<YYYYMMDD>-one-branch-by-day/`, with small made-up changes.

| # | Case | Expected |
| :-- | :--- | :--- |
| 1 | A feature, then a fix that can wait | Both on the collecting branch, neither on the day branch |
| 2 | *"Build a fix for x"*, no branch named | One question with two choices, then no other stop; the card has the answer |
| 3 | *"… in daily"*, but only a feature of today has the bug | It says so and asks; nothing is built |
| 4 | An urgent fix in the day branch while a feature is being built | In both branches after shipping |
| 5 | A bug of `feature_1` while `feature_2` is being built | Fixed on the collecting branch; `feature_2` has it when it ships |
| 6 | An evening's bug run with a bug of today's feature | The run has the feature, and the fix works |
| 7 | A night with one clear flaw | Repaired, checked by somebody else, all in the day branch |
| 8 | A night with one flaw in the layout, and one repair that breaks something | Neither is in; the second one is undone; nothing goes into the day branch; the report says why |
| 9 | A wrong bug run, clean features | The features go in, the run waits |
| 10 | **Real:** `/check-daily` by day with Vijay there, with the day's two features and two bugs | The report agrees with what is in the day branch |

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 5. Decision Log
| Date | Decision | Not chosen, and why |
| :--- | :--- | :--- |
| 2026-12-26 | Fixes that can wait and features share the collecting branch (Vijay, *Source*). **Replaces** two decisions of 2026-12-25 in `night-feature-check`: features only, and the bug run beside it | Two branches: the evening's bug run would not have the day's features |
| 2026-12-26 | The night repairs clear flaws, one try, checked by somebody else (*"fix the issues"*; the limits are Claude's, *"agreed"*). **Replaces** *"a failure waits for the morning"* for these flaws | No repairs: clear flaws would wait for nothing. Unlimited repairs: they caused new flaws |
| 2026-12-26 | Urgent fixes at once: *"urgent bug fixes go directly to daily"*; on the collecting branch *"if that was where it was found"* | Through the night check |
| 2026-12-26 | Vijay names the branch, or chooses between two: *"if we omit the branch, you can message daily or daily_feature and i can choose one"* | The agent decides alone |
| 2026-12-26 | A spec of its own (*"agreed"*) | In `wrap-and-prepare-daily`, which stays small |

**Claude's choices, for Vijay to confirm:**
1. One check at night for all single fixes together, not a `/check-feature` for each.
2. A bug run that stays wrong does not hold up the features. A feature that stays wrong holds up everything on the branch, because later work is built on it.
3. Micro batches go into the day branch as today: they have a final check of their own.

## 6. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | |
| Trial (`Process / Tooling` only; replaces the browser check and `/check-ui`) | | | Command, commit, expected vs. actual; repeated by the reviewer |
| Local checkpoint commit (`fix(one-branch-by-day): implemented`) | | | Clean git tree before review |
| `/check-code <base-branch> plans/fixes/one-branch-by-day` | | | |
| `/check-ui` | N/A — nothing shipped changed | | |
