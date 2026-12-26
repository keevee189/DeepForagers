# Fix Spec: Features by day, their check at night (`night-feature-check`)

> **How to use:** Process/tooling spec. *"Spec approved"* moves `Fix Spec` to `Implementation Ready` and commits `spec(night-feature-check): approved`, then stops.

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implemented | 2026-12-25 | *"Spec approved"* (draft: *"yes. agreed."*) |
| 2a — Build & Polish | Done | 2026-12-25 | *"i think you can build them all"* |
| 2b — Checkpoint & Review | PASS | 2026-12-25 | *"Verify all three"* · built by Opus 5.6 · Commit (`fix(night-feature-check): implemented`): `10c2d7c`, `agents@ec8dbc4`; after the review `agents@74cf847`, then `agents@d0a153c` with the last repairs of `bug-run-one-check`; then the reviews as in `/check-features`: `agents@997395c` (last Decision Log line) |
| Archived | Done | 2026-12-26 | *"can we bring all of your changes in now :)"* · live: `agents@02aba1b` |

- **Track:** `Process / Tooling`
- **Source:** Vijay, 2026-12-25: the day and night model, *"we can move the check-feature to night"*

## 1. Problem & Root Cause
`/check-feature` is the independent look at a feature. It takes up to 45 minutes, needs nobody, and still happens by day, between a build and its merge. The next feature often builds on this one, so it waits too. Skipping the check is no answer: on 2026-12-25 it found 4 Must-Fixes in `mobile-panels` after the builder's own checks had found none.

## 2. Proposed Fix & Files Touched

### 2.1 The day: features collect on their own branch
- **`<YYYYMMDD>-feature`** is the collecting branch. The first `/build` of a feature or episode that day makes it from the daily branch, with its own worktree, which stays until the branch is merged.
- **Every feature and episode** is built on `<YYYYMMDD>-<slug>`, cut from the collecting branch, so it has everything finished before it. Before cutting, `/build` brings the daily branch into the collecting branch (new specs, urgent fixes) and runs the tests. On a conflict it stops.
- **`/verify-build`, Vijay's try-out and *"archive it"* stay as they are.** `/ship-build` then merges into the collecting branch instead of the daily branch.
- **`:8123`, started by Vijay from the collecting branch's worktree,** shows every feature finished that day.
- **Specs, tools and bug runs** still go into the daily branch. So does a single fix, except as in §2.4.

A bug that somebody finds by day in one of these features is not in the daily branch, so the evening's bug run cannot take it. The session that built the feature repairs it, or it goes on the findings list for a later run.

### 2.2 The night: one timer, bugs first
The timer of `bug-run-one-check` (2:00, in Claude, §2.4 there) starts **`/check-night`** instead of only the bug run's check:
1. **The bug batch:** `bug-run --merge --night`, as specified there.
2. **The features:**
   1. Bring the daily branch, now with the night's fixes, into the collecting branch. Then all tests: typecheck, build, unit tests, the whole browser suite, with the same rule for unreliable tests.
   2. **`/check-feature` for each feature that has none yet,** in the order they were merged, each by a new sub-agent, without questions. The reports are committed on the collecting branch.
   3. **All good:** the daily branch moves forward to exactly that commit. The collecting branch and its worktree are removed.
   4. **Anything wrong:** no feature is merged, and it waits for the morning. The fixes of step 1 stay in.
3. **One report,** `.reports/night/<YYYYMMDD>.md`, with one line on top for the bugs and one for the features. The good-morning greeting shows both.

**What counts as wrong** is the table of the bug run: something in the spec is missing or does not work, something players can see or use is broken, a test fails, or something that had to be checked could not be. Small flaws go on the findings list and stop nothing.

**The limits** are those of the bug run: never a question, never `main`, never a push, no start after 7:00. **The night ends at 8:00:** the last feature check begins by 7:15; what is left waits, and the report names it. A feature that Claude built is not checked by Claude: the report gives the command for Antigravity, and the features wait. Vijay can also type `/check-night` himself, at any time.

**The approval** is the same standing OK, given by switching on the timer, now also for the collecting branch.

### 2.3 The morning, if something was wrong
It is the first job of the day:
1. The builder answers the reports with `/verify-build --answer`, on a branch from the collecting branch. Vijay decides as today.
2. Claude signs off with `/check-feature --sign-off`, all tests run again, and the collecting branch goes into the daily branch.
3. Then the merge gate, *"merge to main"* and the new daily branch, as today. The merge gate asks first if a collecting branch is still open.

Is there no time for it, the daily branch goes on without the features. The next day's collecting branch then starts with them: it is made from the new daily branch, and the old one is merged into it. Nothing is ever undone automatically.

### 2.4 Something is broken and cannot wait
Vijay starts it at once: a short bug spec, *"Start implementation"*, then build, checks, archive and merge without a stop. **This is how a single fix works today; it keeps its own two reviews.** New are only two rules:
- **The fix goes where the bug is.** Is it in the daily branch: there, and right after that the daily branch is brought into the collecting branch. Is it only in one of today's features: on the collecting branch.
- **An open bug run goes on.** Its check brings in the daily branch anyway.

`main` still needs the merge gate and *"merge to main"*, also when it is urgent.

### 2.5 Files
**Agents repo:**
- `skills/check-night/SKILL.md`: new, §2.2.
- `tools/worktree.mjs`: makes the collecting branch, and brings the daily branch in.
- `skills/build/SKILL.md`, `skills/verify-build/SKILL.md`, `skills/ship-build/SKILL.md` (Mode A target, merge gate question), `skills/check-feature/SKILL.md` (works on the collecting branch).
- `tools/project-summary.mjs`: names the collecting branch and what is on it, so finished features don't look unfinished in the morning.
- `AGENTS.md`: Guardrails 2, 3 and 11, the skill table, and §6.
- `skills/ideate/references/fix-feature-spec.md`: the rule agreed on 2026-12-25 and not added yet: a list with bugs and wishes is sorted first, the split is shown, and features never share a card with fixes.

**DeepForagers:** only this spec.

**Build it last,** after `worktree-for-every-command` and `bug-run-one-check`, and after the timer has worked for a few nights with bugs alone.

**Out of scope:** Antigravity starting by a timer; repairs at night; the deeper night check (undoing each fix to test the tests).

## 3. Track Checklists
Tracks A and B: `N/A — process only`.

### Track C — Process / Tooling
- [x] **Where it lives:** agents repo, branch `<YYYYMMDD>-night-feature-check`, into its `main` on a separate OK that names the repo, between two builds. DeepForagers, same branch name, into the daily branch.
- [x] **Who runs it:** by day the agent that builds; at night the timer, in Claude.
- [x] **What it can change:** the collecting branch and its worktree; at night it may merge clean features into the daily branch without Vijay there.
- [x] **Trial:** §4.
- [x] **Undo:** switch the timer back to the bug run alone; `git revert` the commits in the agents repo. An open collecting branch can be merged by hand as today.

## 4. Trial
On a throwaway clone in `$AGENT_HOME/scratch/<agent>/<YYYYMMDD>-night-feature-check/`, with small made-up features.

| # | Case | Expected |
| :-- | :--- | :--- |
| 1 | Two features in a row, the second one needs the first | Both on the collecting branch; the daily branch has neither |
| 2 | A spec and an urgent fix reach the daily branch in between | The next `/build` has both |
| 3 | `/check-night` with a clean bug batch and two clean features | Everything in the daily branch; collecting branch gone; one report, two top lines |
| 4 | A wrong bug batch, clean features | The features go in, the bugs wait |
| 5 | A clean bug batch; the second feature is wrong | The fixes go in; neither feature does; the report says why |
| 6 | After case 5: answer, sign-off | Both features go in after the tests |
| 7 | An urgent bug that exists only in the first feature | Fixed on the collecting branch, with its two reviews |
| 8 | The next day begins with features still waiting | The new collecting branch has them; the new daily branch does not |
| 9 | A feature built by Claude; 7:15 passes in between | Not checked, named in the report, nothing merged |
| 10 | One real night, with a real feature | The morning report agrees with what is in the daily branch |

### Trial record (builder, 2026-12-25, `agents@9346829`)
`bash trial.sh <agents folder> a` and `… b`, side by side, in `$AGENT_HOME/scratch/claude/20261225-night-feature-check/`; output in `out-a.txt` and `out-b.txt`. The scripts and git steps are the real ones. **The feature checks are played:** only the last line of their reports is written, no sub-agent looked at anything.

| # | Actual |
| :-- | :--- |
| 1, 2 | Matched |
| 3 | Matched; 778 home tests pass on the commit that went into the daily branch |
| 4, 5, 6 | Matched |
| 7 | The branches matched. The two reviews of a single fix are as before, and were not run |
| 8 | Matched |
| 9 | Matched, tried after 7:15 in the afternoon; the minutes 7:15 and 7:16 are in the tests |
| 10 | **Open:** needs a real night |

## 5. Decision Log
- 2026-12-25 · build by day, check at night · *"we can move the check-feature to night"*
- 2026-12-25 · one collecting branch, for features only; the bug run's own branch does that for bugs · *"yes. agreed."* · rejected: straight into the daily branch, because one bad feature would hold up everything · its price: the evening's bug run cannot take bugs of today's features
- 2026-12-25 · a failure waits for the morning, nothing is undone automatically · Vijay's rule for the whole night
- 2026-12-25 · urgent bugs at once, with their own reviews · *"build -> verify-build -> ship & archive will happen right then and there"*
- 2026-12-25 · Claude's choices, confirmed with *"Spec approved"*: one timer for both, bugs first; if one feature is wrong, none is merged; the new `/check-night` command; built last, after a few nights with bugs alone
- 2026-12-25 · after the approval: the night ends at 8:00, not 6:00; room for about six feature checks after the bugs · *"2am - 8am is six hours"*

- 2026-12-25 · built now instead of after a few nights with bugs alone · *"i think you can build them all"*
- 2026-12-25 · build: **it is off until the repo has `rules/skills/check-night.md`.** Without that file `/build` and `/ship-build` do as before, so the skills can go live before the timer has worked for a few nights, and other projects are not touched. Switching on means adding the file on Vijay's word, **and in the same commit the line in DeepForagers' `AGENTS.md` that names it** (`tests/standards-sync.test.ts` asks for it, or the first night fails on a red test)
- 2026-12-25 · build: a small script more than in §2.5, `tools/night.mjs`: it picks the next feature to check, knows who built it, refuses the merge while one feature is unchecked or wrong, and writes the report
- 2026-12-25 · build: the timer types `/check-night --night`; only then does the clock count. By hand it works at any time
- 2026-12-25 · **the reviews run as in `/check-features`** (its spec, §2.7), on the collecting branch as with its `--branch` · Vijay: *"do you want to start that"*, after the plan for it in chat · a new reviewer for each feature with its own port and headless browser, on the strongest model, 60-minute timer, and the script looks at each report before it counts. `night next` also prints what the feature changed. An incomplete report gets a `Night: wrong` line, or an *all good* in it would let the feature through. A feature that this agent built: the command is now `/check-features <id> --branch <collecting branch>`. **Stays:** what counts as wrong, the last line of the report, 7:15 and 8:00; one bad feature does not stop the checks of the others. DeepForagers' `AGENTS.md`: the two exceptions for reviewers' ports and browsers name `/check-night` too

## Also fixed

| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |
| `/check-code` S1: the builder was read from any "built by" in the spec | New | `agents@111c919` | Test; its first version caused trial M1 |
| Trial M1: an episode's `2b` row was not found, so no episode could be checked | New | `agents@433aaf5` | Test; reviewer, with the real episode template |
| Trial S1: a check that died twice was offered again for ever (`--skip`) | New | `agents@433aaf5` | Test; reviewer's steps again |
| Trial S2: a feature merged without archiving went in unchecked | New | `agents@433aaf5` | Test; reviewer's steps again |
| Trial S3: the sub-agent was not told to start the app | New | `agents@433aaf5` | Read by the reviewer |
| Trial N1, N2, N4, N5: report of a similar name, two agents in one row, bold last line, conflict after one merge | New | `agents@433aaf5` | Test; reviewer's steps again |
| Trial N6: what to do in the morning after a red test or conflict | New | `agents@433aaf5` | Read by the reviewer |
| Trial S5: an edit to the spec of an unbuilt feature blocked every night (came in with S2) | New | `agents@74cf847` | Test; reviewer's steps again |
| Trial N7, first half: a build merged without archiving, spec untouched | New | `agents@74cf847` | Test; reviewer's steps again |
| Trial N8: which folder the server starts from | New | `agents@74cf847` | Read by the reviewer |
| `/check-feature` M1: a feature built by both agents could be checked by one of them | New | `agents@02aba1b` | Test; fails without the fix |
| `/check-feature` M2: the builder was not read from the commits | New | `agents@02aba1b` | Test; fails without the fix |
| `/check-feature` M3: a timer that was missed began after 7:00 | New | `agents@02aba1b` | Test; fails without the fix |
| `/check-feature` S1: an older collecting branch stayed after `/build`, and was named twice | New | `agents@02aba1b` | Test; fails without the fix. The line in `build`: read again |
| `/check-feature` N1: skipped features among those for the other agent | New | `agents@02aba1b` | Test; fails without the fix |
| `/check-feature` N2: an empty line in the report, and a malformed report | New | `agents@02aba1b` | Test; fails without the fix |
| `/check-feature` N3: no test for a conflict after one merge | New | `agents@02aba1b` | New test |
| `/check-feature` Found on the way: `night clear` took a folder that cannot be read for a clean one, as in `bug-run-one-check` S3 | New | `agents@02aba1b` | Test |

## 6. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-25 | 778/778; all tool tests on `agents@997395c` 348/348. The builder's trial again, on `agents@171e725` (only a test changed since): cases 1 to 9 as before, with the new command in case 9 |
| Trial (replaces the browser check and `/check-ui`) | PASS | 2026-12-25 | Repeated by an independent reviewer in throwaway clones, three rounds. Round 1, `agents@3f1f2a5`: cases 1 to 9 matched, FAIL on M1 (no episode could be checked). Round 2, `agents@1037191`: the repairs hold, cases 1 to 9 matched again; new: S5. Round 3, `agents@74cf847`: S5, N8 and half of N7 hold, cases not repeated. Played: the feature checks, the bug run and its check. Not run: the two reviews in case 7, the browser suite, a server. **Open:** case 10, a real night. fixed: M1, S1–S3, S5, N1, N2, N4–N6, N8; written down: S4 (Decision Log); listed: N3, N7 (half), N9, N10, N11 (`plans/fixes/findings/20261225-night-feature-check/`) |
| Local checkpoint commit | Done | 2026-12-25 | `10c2d7c`, `agents@ec8dbc4` |
| `/check-code 20261225 plans/fixes/night-feature-check` | PASS | 2026-12-25 | Both repos, by the builder. fixed: S1. The change to `/check-features`, `agents@89c941d..997395c`: read by the builder, no findings. **No real reviewer has been started by the new text yet** |
| `/check-ui` | `N/A — nothing shipped changed` | 2026-12-25 | |
| `/check-feature plans/fixes/night-feature-check` | PASS AFTER FIXES | 2026-12-26 | By Antigravity: reviewed `8936a67`, `agents@997395c`; Must-Fix: 3 (M1–M3); fixed: M1–M3, S1, N1–N3 (`agents@02aba1b`); report: `plans/code_reviews/20261226_night-feature-check_feature_check/report.md`; deferred: none; trial cases 1 to 9 played again on it by the builder, as before (`$AGENT_HOME/scratch/claude/20261226-answers/`); signed off in the next row |
| `/check-feature plans/fixes/night-feature-check N/A` | PASS | 2026-12-26 | Reviewed 8936a67, agents@997395c, signed off at e0e6b37, agents@02aba1b; report: plans/code_reviews/20261226_night-feature-check_feature_check/report.md; listed: none |
