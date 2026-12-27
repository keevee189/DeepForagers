# Fix Spec: Fixes and features share one branch by day, and one check in the evening (`one-branch-by-day`)

> **How to use:** Process/tooling spec. *"Spec approved"* moves `Fix Spec` to `Implementation Ready` and commits `spec(one-branch-by-day): approved`, then stops.

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-27 | Vijay: *"Spec approved"*, to *"Is the one-branch-by-day spec approved, with my four choices?"* |
| 2a — Build & Polish | Complete (Phase 1) | 2026-12-27 | Trigger: `/build one-branch-by-day` (agents WIP `fe4ad20`) |
| 2b — Checkpoint & Review | PASS (Phase 1) | 2026-12-27 | Commit (`fix(one-branch-by-day): implemented`): `5f26d66`, `agents@bab6f60` (S1 fix `agents@336e1c1`); built by Antigravity (Gemini Helium (Medium)) |
| Archived | Implemented | 2026-12-27 | Archived to `plans/fixes/shipped/one-branch-by-day/`; `agents` merged to `main` at `27cc241` |

- **Track:** `Process / Tooling`
- **Source:** Vijay
  - 2026-12-26: *"both fixes and features go into the daily_feature branch [...] and the check-dailyly will then run a check-feature on them, fix the issues and if they all were resolved, merge the daily_feature branch back to daily"*
  - 2026-12-27, after the merge of `20261227-bugs-1`: *"the bugs should go to daily-feature as per our spec"*, *"the review should be done at the end of the day as part of our check-daily. so the bug-run --merge step does not need another adversarial review and can be done by the same agent that did the fixes"*

**In short:** `daily` is the day branch, `<YYYYMMDD>`. `daily_feature` is the collecting branch, `<YYYYMMDD>-feature`.

## 1. Problem & Root Cause
The collecting branch is in use since 2026-12-26, but only for features and episodes. The live rule (`rules/skills/check-daily.md`, `AGENTS.md` §6) sends bug runs and single fixes straight into `daily`. What that costs:
- **Each bug run needs a review of its own, by the other agent.** For `20261227-bugs-1` that was 9:41 minutes, 2:50 of them for tests that `/check-daily` runs again in the evening. It found nothing wrong.
- **Vijay carries the run from one agent to the other,** in the middle of the day.
- **A bug run can't take bugs of the same day's features,** because it does not have them.
- **The fixes are not on the always-on servers** (`:8124`, `:8129`), which show `daily_feature`.
- **Leftovers:** the checker could not remove the run's folder, because the builder's server ran from it and one folder in it belonged to the builder's user.
- **Two rules for where work goes,** which are hard to remember.

## 2. Proposed Fix & Files Touched
Two phases, each built, tried out and made live by itself.
- **Phase 1:** where work goes, and one check for all of it (§2.1 to §2.6).
- **Phase 2:** the evening repairs clear flaws (§2.7). Only after Phase 1 has been used for a few days, and on Vijay's word.

**All of this only where the collecting branch is on** (`rules/skills/check-daily.md`). In any other repo a bug run is still checked by the other agent and goes into `daily`, as today.

### Phase 1: one branch, one check

### 2.1 Where work goes
| Work | Goes into |
| :--- | :--- |
| Feature, episode, **bug run**, a single fix that can wait | `daily_feature` |
| Urgent fix, the bug is in `daily` | `daily` at once, and from there into `daily_feature` |
| Urgent fix, the bug is only in one of today's features | `daily_feature` |
| A feature that has to go out today while `daily_feature` waits for serious bugs | `daily`, as today (`/prepare-daily`) |
| Specs, tools, micro batches | `daily`, as today |

**A fix goes where the bug is.** Example: `feature_1` is on `daily_feature`, `feature_2` is being built on top of it, and a bug of `feature_1` shows up. The fix gets a branch of its own from `daily_feature` and goes back there, not into `feature_2`: if that moved to the next day, the fix would move with it.

### 2.2 Choosing the branch for a single fix
- **Vijay names it:** *"build a fix for x in daily"*, or *"in daily_feature"*.
- **He doesn't:** the agent asks once, before the build begins, with two buttons, *daily_feature* and *daily*. The first one is the recommendation, with the reason in one line. After that a fix runs without stopping, as today.
- **The branch he named does not have the bug:** say so and ask, instead of building a fix for nothing.
- **A bug run never asks:** it always works on `daily_feature`.

The answer is written on the card, `Branch: daily` or `Branch: daily_feature`, so that `/build`, `/verify-build` and `/ship-build` read the same thing.

### 2.3 `bug-run --ready` and `--merge`
**`--ready`:** first `worktree collect`, which makes `daily_feature` or brings `daily` into it, with the newest cards. The run branch is cut from there. The rest is as today: each fix has its own tests, and its builder runs the card's must-run tests on screen.

**`--merge`** is typed by Vijay as today, now in **the agent that built the run**, also in the same session. It does not review anything:
1. Has `daily_feature` moved? Merge it into the run branch. A conflict: stop and report.
2. `--without <n>`, if he wants to leave a fix out, as today.
3. The cards: `Implemented`, into `shipped/`. Their review rows say `waits for /check-daily`, never `PASS`.
4. Typecheck, build and all unit tests. No browser suite. A failure stops the merge.
5. Fast-forward `daily_feature` to exactly that commit, then `live.mjs up`, so that the fixes can be tried out on the agent's always-on server.
6. **Clean up, always:** stop the run's own server by its process id, remove the worktree, and `git branch -d` the run branch. If something can't go, the last message says what and why. Whatever a run writes gets `chmod -R g+rwX` when it is written, so that the other system user can always go on.

`--merge --night` goes away: a run that is finished but not merged is named in the report of `/check-daily`, and stays where it is.

### 2.4 The one check, in `/check-daily`
By hand or by the timer, in this order:
1. **`collect`, and all tests,** the whole browser suite included, as today. Once for everything.
2. **All bug fixes together:** one new reviewer for the bug runs and single fixes of the day, by the rules of today's run check (`bug-run/references/check.md`): each bug on screen without reading code, then the fixes together, then the code. One report, `plans/code_reviews/<YYYYMMDD>_fixes_check/report.md`, with one line for each fix: `Night: all good, <id>` or `Night: wrong, <id>, <finding>`.
3. **Features and episodes:** `/check-feature` for each one, as today.
4. **Everything good:** the review rows on the cards of the fixes become `PASS`, with the report, and `daily_feature` goes into `daily`.

**Fixes come first,** because a fix that is taken out changes what the features are checked on.

**Who checks:** never the agent that built it, as for features today. If both agents built fixes that day, each checks the other's, and `/check-daily` prints the command for the part that it may not check. A fix without a check holds up the merge, like a feature without one.

**A single fix that goes into `daily_feature`** no longer gets its two reviewers in `/verify-build`, and only its own browser tests: this check replaces them. **An urgent fix into `daily` keeps both reviewers and the whole browser suite,** because nobody looks at it afterwards.

### 2.5 A fix that is wrong is taken out
**One bad fix must not hold up the day.** When the reviewer calls a fix wrong, `/check-daily` takes it out of `daily_feature` without asking:
1. `git revert -m 1` of that fix's merge, with the message `revert(<id>): …` that the scripts know already. The fix stays in the history: nothing is lost. For this every fix needs a merge commit of its own: in a bug run it has one, and a single fix gets one (`git merge --no-ff` into `daily_feature`, instead of a fast-forward).
2. Its card goes back from `shipped/` to the open ones, state ⚪ New, with what the check saw and its picture. Findings that only this fix caused go with it.
3. All tests again, once, after the last one was taken out. The other fixes are not checked again.

**It is not taken out, and everything waits for Vijay,** if the revert has a conflict, if another fix or feature was built on it, if the tests fail afterwards, or if the reviewer can't tell which fix is to blame. The report says which case it is.

**Trying again later:** git takes a merged branch as merged, also after its revert. So the next attempt begins with a revert of the revert on its new branch, and repairs from there. The card names that commit.

A **feature** that is wrong holds up everything, as today: later work is built on it.

### 2.6 A fix that waits is not open any more
The bug list reads `daily`, and there the card still says *Ready* until the evening. Without a change the next `--ready` would build it twice. So `bug-list.mjs`, `bug-run.mjs` and `project-summary.mjs` also read `daily_feature`:
- **State:** 🔵 **Fixed, waits for `/check-daily`**. `--ready`, `--prepare` and `--abandon` refuse such a bug and say why.
- **`/project-summary`, `/wrap-daily` and `/prepare-daily`** name waiting fixes beside waiting features. If `daily_feature` moves on to the next day, the fixes on it move too, and they say so.
- **🚢 Shipped** still means: in `daily`.

### Phase 2: the evening repairs what is clear

### 2.7 What it may repair
**Only a clear flaw:** the report names the cause and the lines, there is one right answer, and nobody has to judge how something looks, reads or behaves. Everything else is taken out (a fix) or waits for Vijay (a feature).
- **One try for each flaw,** by a new sub-agent, neither the one that found the flaw nor the one that checks the repair.
- **Another new reviewer looks at the repair only,** and at what it could have broken. *Not good* means: the repair is undone.
- **With `--night`:** no repair begins after 7:00, and the night ends at 8:00.

**Why so strict:** in the reviews of `text-labels` and `chapter-circle`, several new flaws came from the repairs of earlier ones, and the first tries at one label bug missed its cause.
**Why later:** the first real `/check-daily` took 12 % of the weekly budget, and each repair costs two more sub-agents. First we see how often a clear flaw waits at all.

### 2.8 Files (agents repo)
| Phase | File | What |
| :-- | :--- | :--- |
| 1 | `tools/bug-run.mjs` with tests | the run starts from `daily_feature` and goes into it; `--merge` without a check there; the refusals of 2.6; no `--night` there |
| 1 | `tools/night.mjs`, `tools/project-summary.mjs`, with tests | waiting fixes: found, checked, cleared; a new command that takes a fix out (2.5) |
| 1 | `tools/bug-list.mjs`, `tools/daily.mjs`, with tests | the state of 2.6 |
| 1 | `skills/bug-run/SKILL.md`, `references/ready.md`, `finish.md`, `check.md` | 2.3, 2.4, 2.6 |
| 1 | `skills/check-daily/SKILL.md` | 2.4, 2.5 |
| 1 | `skills/build/SKILL.md`, `verify-build/SKILL.md`, `ship-build/SKILL.md` | 2.1, 2.2, the reviewers of a single fix |
| 1 | `skills/prepare-daily/SKILL.md`, `wrap-daily/SKILL.md` | waiting fixes |
| 1 | `skills/ideate/references/fix-feature-spec.md`, the `FIX_TEMPLATE.md` of `scaffold-project` | the line `Branch:` |
| 1 | `AGENTS.md` | Guardrails 2 and 3 (`--merge` by the builder, into `daily_feature`; `/check-daily` may take a fix out), §6 |
| 2 | `skills/check-daily/SKILL.md`, `AGENTS.md` | 2.7 |

**DeepForagers, Phase 1:** `rules/skills/check-daily.md` (its sentence about bug runs and single fixes), `plans/fixes/FIX_TEMPLATE.md` with the line `Branch:`, and this spec. This goes live together with the agents repo, never before it, and only while no bug run is open.

**Order:** after `bug-sizes` is live (same scripts). Not at the same time as `faster-check-daily`, which also changes `/check-daily`: whichever is second is built on the first. The idea of two bugs at once comes after this one.

**Out of scope:** two bugs at once; lighter reviews (`faster-check-daily`); micro batches; switching the timer on.

## 3. Track Checklists
Tracks A and B: `N/A — process only`.

### Track C — Process / Tooling
- [x] **Where it lives:** agents repo, branch `<YYYYMMDD>-one-branch-by-day`, into its `main` on a separate OK that names the repo, once for each phase. DeepForagers, same branch name, into `daily`.
- [x] **Who runs it:** by day the agent that builds; in the evening the agent that did not, with `/check-daily`.
- [x] **What it can change:** `daily_feature` and its worktree, now also by taking a fix out with `git revert`; cards; `daily`, only if everything is good. It removes only the run's own worktree and merged branch. Never `main`, never a push, never a force-delete.
- [x] **Trial:** §4.
- [x] **Undo:** `git revert` the commits in both repos. Before that, `/check-daily` brings an open `daily_feature` into `daily`.

## 4. Trial
Cases 1 to 10 on a throwaway clone in `$AGENT_HOME/scratch/<agent>/<YYYYMMDD>-one-branch-by-day/`, with small made-up changes and made-up check reports. They cost no reviews.

| # | Case | Expected |
| :-- | :--- | :--- |
| 1 | A finished run, then `--merge` by the agent that built it | In `daily_feature`, not in `daily`; no review and no browser suite; worktree and branch gone |
| 2 | The bug list and `--ready` right after that | 🔵 waits for `/check-daily`; `--ready` refuses it |
| 3 | A run with a bug that only today's feature has | The run has the feature, and the fix works |
| 4 | `daily_feature` moved during the run, without and with a conflict | Merged after the tests; with a conflict it stops and changes nothing |
| 5 | *"Build a fix for x"*, no branch named; then *"in daily"*, but only a feature of today has the bug | One question with two choices, the answer on the card; the second time it says so and asks |
| 6 | An urgent fix into `daily` | Both reviewers, and in both branches after shipping |
| 7 | `/check-daily`: three fixes of a run and a single one, one of each called wrong, and a good feature | Those two are out, their cards are open with the reason; the other two and the feature are in `daily` |
| 8 | The wrong fix is one that a feature was built on | Nothing is taken out or merged; the report says why |
| 9 | A fix taken out in case 7 is tried again | Its new branch has the old fix plus the repair, and it goes in |
| 10 | Fixes by both agents; and a repo without `rules/skills/check-daily.md` | Each agent gets only the other's; there a run is checked and merged as today |
| 11 | **Real,** with Vijay there: the first bug run and `/check-daily` after going live | The report agrees with what is in `daily`. `--merge` takes at most 2 minutes (was 9:41) |

**The honest gain:** the look at the fixes, about 6 minutes for three bugs, moves to the evening and does not disappear. What goes is the second run of all tests, the handover to the other agent for each run, and a check per run when there are several.

**What gets worse:** a fix reaches `daily` only in the evening, and only if the features are good too. That is what *urgent* is for.

**Phase 2** gets its own trial cases when it is wanted: one clear flaw is repaired, one layout flaw is not, one repair that breaks something is undone.

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 5. Decision Log
| Date | Decision | Not chosen, and why |
| :--- | :--- | :--- |
| 2026-12-26 | Fixes that can wait and features share `daily_feature` (Vijay, *Source*). **Replaces** two decisions of 2026-12-25 in `night-feature-check`: features only, and the bug run beside it | Two branches: the evening's bug run would not have the day's features |
| 2026-12-26 | Clear flaws are repaired in the evening, one try, checked by somebody else (*"fix the issues"*; the limits are Claude's, *"agreed"*) | Unlimited repairs: they caused new flaws |
| 2026-12-26 | Urgent fixes at once: *"urgent bug fixes go directly to daily"*; on `daily_feature` *"if that was where it was found"* | Through the evening's check |
| 2026-12-26 | Vijay names the branch, or chooses between two: *"if we omit the branch, you can message daily or daily_feature and i can choose one"* | The agent decides alone |
| 2026-12-26 | A spec of its own (*"agreed"*) | In `wrap-and-prepare-daily`, which stays small |
| 2026-12-27 | One review, in `/check-daily`; `bug-run --merge` reviews nothing and is done by the agent that built the run (Vijay, *Source*). **Replaces** *the check by the other agent at `--merge`* in `bug-run-one-check` §2.2, where the collecting branch is on | A review for each run: it repeats the evening's tests and needs a handover |
| 2026-12-27 | `--merge` cleans up after itself, from *"Looks like the bug branch was not deleted"* | |
| 2026-12-27 | Third repair attempt allowed for M3 and M6 after Claude's re-check 2 (`FAIL` at `d9b89b1`, `agents@13a9cfa`) — Vijay: *"Allow it"* | Stop after 2 attempts without user approval |
| 2026-12-27 | Repair S9 before merge after Claude's re-check 3 (`PASS` at `8652dad`, `agents@6307a47`); N4 deferred to findings list when archiving — Vijay: *"Fix S9 first"* | Merge with S9 open |

**Claude's choices, confirmed by Vijay with the approval on 2026-12-27:**
1. A wrong fix is taken out without asking, and the rest goes in (§2.5). Otherwise one bad fix would hold up a day's features.
2. Single fixes follow the same rule as bug runs: no reviewers of their own, unless they are urgent (§2.4).
3. Repairs in the evening come later, as Phase 2 (§2.7).
4. Micro batches go into `daily` as today: they have a final check of their own.

## 6. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test`; the tests of the agents repo | PASS | 2026-12-27 | DeepForagers `844/844` unit tests (`0` failed, commit `5f26d66`; no browser tests, nothing shipped changed). Agents repo: `bug-list`, `bug-run` & `night` `195/195` pass; `night.test.mjs` re-run after S1 fix (`agents@336e1c1`): `25/25` pass. Baseline note: `tools/daily.test.mjs:204` (`timed`) failed in sandbox before edits |
| Trial (`Process / Tooling` only; replaces the browser check and `/check-ui`) | PASS | 2026-12-27 | Repeated at `agents@336e1c1`: `AGENT_HOME=/data/agent-home node $AGENT_HOME/scratch/antigravity/20261227-one-branch-by-day/trial.mjs` → `ALL TRIAL CASES PASSED` (Cases 1, 2, 3, 4, 7, 8, 9, 10a, 10b). Cases 5–6 are skill/conversation behavior; Case 11 is real first run with Vijay |
| Local checkpoint commit (`fix(one-branch-by-day): implemented`) | PASS | 2026-12-27 | `5f26d66`, `agents@bab6f60` (S1 fix `agents@336e1c1`) |
| `/check-code 20261227 plans/fixes/one-branch-by-day` | PASS | 2026-12-27 | Reviewed `5f26d66`, `agents@bab6f60`; S1 fixed at `agents@336e1c1`; standards read: 0 of 7 (process/tooling only); Must-Fix: 0; fixed: S1 (word-boundary match in `findFixMerge`); listed: none |
| `/check-ui` | N/A — nothing shipped changed | 2026-12-27 | Process / tooling spec only |
| `/check-code 20261227` (second review, Claude Opus 5.6) | FAIL | 2026-12-27 | Reviewed `bebbfb6`, `agents@336e1c1`; standards read: 0 of 7 (process/tooling only); Must-Fix: 6; open: M1–M6, S1–S6, N1–N3; trial repeated: passes, but did not cover M1–M4 |
| Fixes for Claude review (`M1–M6, S1–S6, N1–N3`) | Complete — awaiting re-review | 2026-12-27 | `agents@170f0b6` + DeepForagers `rules/skills/verify-build.md`. `night.test.mjs`: `30/30` pass; `bug-run.test.mjs` collecting branch: `1/1` pass; `trial.mjs`: `ALL TRIAL CASES PASSED` |
| `/check-code 20261227` (second review, round 2, Claude Opus 5.6) | FAIL | 2026-12-27 | Reviewed `0eb150a`, `agents@170f0b6`; standards read: 0 of 7 (process/tooling only); Must-Fix: 3; open: M1 (1/2), M3 (1/2), M6 (1/2), S6, S7, N3, N4; fixed since round 1: M2, M4, M5, S1–S5, N1, N2 |
| Fixes for Claude review round 2 (`M1, M3, M6, S6, S7, N3`) | Complete — awaiting re-check | 2026-12-27 | `agents@13a9cfa`. `night.test.mjs`: `31/31` pass (real M1 episode+day-work, M2 separate-archive conflict, M3 append-after-retry, S7 both-agent tests); `trial.mjs`: `ALL TRIAL CASES PASSED` (Case 4 now tests conflict, Case 9 merges retry) |
| `/check-code 20261227` (second review, re-check 2, Claude Opus 5.6) | FAIL | 2026-12-27 | Reviewed `d9b89b1`, `agents@13a9cfa`; open: M3, M6, M7, S8, S6 (third attempt allowed by Vijay: *"Allow it"*) |
| Fixes for Claude review round 3 (`M3, M6, M7, S8, S6`) | Complete — awaiting re-check | 2026-12-27 | M1 test verified against old `night.mjs`: `336e1c1` FAIL (`episode MUST stay`), `170f0b6` FAIL (`episode MUST stay`), HEAD PASS. `night.test.mjs`: `33/33` pass; `trial.mjs`: `ALL TRIAL CASES PASSED` (real bug run of 3 + single fix + good feature in Case 7; both branch tips checked in Case 4) |
| `/check-code 20261227` (second review, re-check 3, Claude Opus 5.6) | PASS | 2026-12-27 | Reviewed `8652dad`, `agents@6307a47`; Should-Fix: S9 (repair before merge, per Vijay: *"Fix S9 first"*); Nice-to-have: N4 (add to findings list when archiving) |
| Fix for S9 (`night.mjs`, `findFixMerges`) | Complete — awaiting final OK to merge | 2026-12-27 | S9 test verified: `6307a47` FAIL (`Missing expected exception`), HEAD PASS. Agents repo suite: `524/526` pass (2 pre-existing sandbox failures: `check-features.test.mjs:55`, `daily.test.mjs:204`); `trial.mjs`: `ALL TRIAL CASES PASSED` |
| `/check-code 20261227` (second review, re-check 4, Claude Opus 5.6) | PASS | 2026-12-27 | Reviewed `59aa5b7`, `agents@27cc241`; listed: N4 (`20261227-one-branch-by-day`) |
