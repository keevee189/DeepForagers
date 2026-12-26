# Fix Spec: Begin and end the day with one command each (`wrap-and-prepare-daily`)

> **How to use:** Process/tooling spec. *"Spec approved"* moves `Fix Spec` to `Implementation Ready` and commits `spec(wrap-and-prepare-daily): approved`, then stops.

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implemented | 2026-12-26 | *"spec approved now"* |
| 2a — Build & Polish | Done | 2026-12-26 | *"Start implementation"*, then *"Run verify-build"*. Built by Claude (Opus 5.6) |
| 2b — Checkpoint & Review | 2b PASS | 2026-12-26 | Built by Claude (Opus 5.6). Checkpoints `14803a9`, `agents@479e1fb`; review fixes `agents@f9ee92b`, `agents@d2c1ed1` |
| Archived | Done | 2026-12-26 | *"Verified, archive it"*, and for the agents repo *"Yes, merge agents"*: its `main` is at `d2c1ed1` |

- **Track:** `Process / Tooling`
- **Source:** Vijay, 2026-12-26: *"we have a process for merging daily to main that is complicated. I want to merge those two into one command"*

## 1. Problem & Root Cause
Bringing a day into `main` takes two commands, `/ship-build merge-gate` and `/ship-build merge-main`. The second one is cheap. The first one uses most of its quota on things that were done before:

| Done in the gate | Done before by |
| :--- | :--- |
| Claude walks every merged feature: each chapter on desktop, the first on a phone, sound, smoothness | the feature's own `/check-ui`, often `/check-feature` too |
| Claude checks that the Atlas, other episodes and Back work | mostly `npm run test:ui`, minutes earlier |
| up to four builds, and a second full `npm test` after listing findings | the gate itself |

Starting a day has no command at all: `worktree.mjs collect` makes the collecting branch, but the day branch is made by hand.

**What `20261225` shows:** 77 app files changed, among them 26 of the 35 episode drawing files. "Check only what was touched" would have been nearly the whole app. So the check gets a fixed number of small tests instead.

## 2. Proposed Fix & Files Touched

### 2.1 The rhythm
`/prepare-daily` → build, `/ship-build` → `/check-night` → `/wrap-daily` → next morning's `/prepare-daily`

- **`/ship-build` archives and merges finished work, and no further.** While the collecting branch is on, a feature or episode goes into `<YYYYMMDD>-feature`; everything else goes into the day branch, as today. (`one-branch-by-day`, the next spec, then sends the fixes that can wait into the collecting branch too.) The gate and the merge into `main` leave this skill.
- **An urgent fix goes straight into the day branch,** with its own reviews, and from there into the collecting branch, so that the features build on it. A bug that is only in one of today's features is fixed on the collecting branch.
- **`/check-night`** brings the features into the day branch, as today. New: it first checks that the result fits into `main` (below), and its report names the commit on which all tests passed.
- **The day must always fit into `main`.** This is checked when the collecting branch goes into the day branch, in `/prepare-daily`, and in the first second of `/wrap-daily`:
    - `main` has not changed: go on.
    - `main` has changed, no conflict: it is brought into the day branch, and all tests run on the result.
    - **Conflict: HIGH PRIORITY.** Everything else stops, and Vijay and Claude (or Antigravity) resolve it at once, together, then all tests run. At night nobody resolves it: the collecting branch does not go in, and the conflict is the first line of the morning's report.
- **`/wrap-daily`** can run in the evening or the next morning, and more than once: it always looks at what the day branch has and `main` does not. If the night brings something in after an evening's wrap, a second run tests only that.
- **What is not finished moves on to the next day.** It never holds up the rest.

### 2.2 `/wrap-daily`: test the day, bring it into `main`
Typing it is Vijay's yes for the merge into `main`, if everything passes. If there are bugs, it asks him first (§2.4). Nothing is ever pushed without a separate yes.

1. **Look.** Busy worktree or unfinished merge on the day branch or `main`: stop and name it (*One Ship at a Time*). Does the day fit into `main` (§2.1)? Then one line on what would go in, for example *"3 features and 2 bug fixes; c and d move on"*, and go on without waiting. Finished work that is not in the day branch moves on to the next day.
2. **Test everything by machine, unless that is done already.** If all tests, the browser suite included, passed on a commit since which only `plans/` has changed, this step is skipped. The night's report names such a commit, or the review record of a build that ran everything. If no commit is named, or an urgent fix, a bug run or a micro batch went in later: build once, typecheck, `npm test` and the whole browser suite.
    - It builds in a temporary folder of its own, which is removed at the end. That is a clean build, and an app that runs from the main folder is not disturbed.
    - **Red (§2.4): stop here,** before the short list, whose tests would have to be done again after the fix.
    - No app file changed since `main`: no browser tests, and step 3 is skipped.
3. **The short list.** A script makes it (§2.3), Claude prints it and goes on without waiting. Claude does these tests on the running app, on its own port, and nothing else.
4. **What it finds is filed, not fixed.** If there are bugs, it asks whether to go to `main` (§2.4).
5. **Record and merge.** One line in `plans/merge_gates.md`, the day's list with its results in `plans/daily_wraps/<YYYYMMDD>.md` (a second run that day: `-2`), and the findings rows, all in one commit: `chore(wrap-daily): <day>`. Only `npm test` runs again, because many of its tests read `plans/`; not the browser suite. If nothing but `plans/` has changed since the tested commit, `main` moves forward to it, fast-forward only, and the result is confirmed with `git merge-base --is-ancestor`. If something else went into the day branch meanwhile, it stops and tests that first.
6. **Report:** what is in `main`, what moves on, what was found, and the number of tests and minutes. Then the question whether to push.

**After a *no* or a red test it does not start over.** The next run repeats what failed, and tests the fix and what is new since. Results of changes that no later change has touched still count; `plans/daily_wraps/` has them.

### 2.3 The short list
**A change is one finished piece of work:** a bug fix, a feature or an episode that was archived since `main`. A tool that changes no app file gets no test.

| Change | At most |
| :--- | :--- |
| Bug fix | 3 tests |
| Feature or episode | 5 tests |
| Global feature (touches 6 or more scenes) | 6 scenes, one screen size each |
| From the bag, once per wrap | 5 tests |
| **The whole wrap** | **30 tests** |

These numbers stand in one place, `rules/skills/wrap-daily.md`. They are upper limits: a change of one line of text may need one test. If the day has more than 30, every change gets at least one, and the riskiest get the rest. What was left out is in the report, and `/check-weekly` starts with it.

**One test is one screen or one short flow, at one size, once.** Whatever must hold in all scenes is a script's job, not Claude's.

- **Bug fix:** 1. the bug is gone in the combined app; 2. the place where it meets another change, else the same at another size; 3. sound, smoothness or the whole story, if the fix can affect it. The short check of a bug fix leaves exactly these to this step.
- **Feature:** main use on desktop; main use on a phone; the place where it meets another change; its riskiest screen; sound or smoothness, if it can affect them. If the feature changes a card or a panel, one of the five is on a sideways phone.
- **Global feature:** 2 dives and 4 stories, each story from another group. First the scenes that another change touched that day, then those not checked for longest. Desktop, upright phone and sideways phone are spread over the six. If one shows a shared bug, it is filed once; nobody widens to all 32.
- **The bag** holds only what the browser suite does not do: play a story to its end card, measure its sound, measure smoothness, a dive with a new breath, a voice question with `?test=true&mockVoice=1`, a quiz from start to end, a finished story's stamp in the passport. The script draws five, each with a scene, those not checked for longest first.

**The script decides which changes, kinds, scenes and bag tests; Claude writes the steps** from each spec. So every agent gets the same list for the same commit. It knows which files belong to which scene from the table that `/check-weekly` already uses (`plans/weekly_checks/CONFIG.md`). An app change that belongs to no archived spec is named and gets the 3 tests of a bug fix.

**For `20261225`** that makes at most 30 small tests instead of a walk through each feature.

### 2.4 What it finds
Vijay, 2026-12-26: *"we do not want to engage in big bug fixes as part of this routine. If we find it, we will file it and it will get taken care of soon after, as early as in the next daily"*.

- **Every bug becomes a findings row** with its picture. `/wrap-daily` never changes app code.
- **Are there bugs? Then it asks once,** after the last test: *"Go to `main` with these?"* It lists the bugs it found and the accepted ones that `main` does not have yet (§2.6), worst first, in three groups:

    | Group | Meaning | Recommendation |
    | :--- | :--- | :--- |
    | **Broken** | Something players normally do does not work | Not to `main` |
    | **Serious, but rare** | It breaks, but only on a path few players take. The line names the path | His call: how much does he need today's work in `main`? |
    | **Small** | It looks or reads wrong, and everything works | Go |

    Each line says what a player sees, how they get there, and whether it is new or old. If it is not clear how rare a path is, the line says so, and the bug counts as *broken*. Above the list stands one sentence with the recommendation, and what `main` would get today. An old bug that `main` has already is no reason to hold back the day, and the line says so. Vijay says yes or no.
    - **Yes:** the merge goes on. The record keeps his words and the list. A *broken* or *serious, but rare* bug is then fixed as soon as possible: it is first in the next `/prepare-daily`, as an urgent fix (§2.1).
    - **No:** the record says `NO`, `main` stays where it is, and these bugs come first the next day.
- **No bugs:** no question, straight to `main`.
- **A red automatic test is not a question.** The record says `FAIL`, `main` stays where it is, and the test is fixed first, at once (below). Otherwise it stays red the next day and hides what that day breaks.

**Red means that one of these fails on the exact commit that would go into `main`:**

| Check | Red when |
| :--- | :--- |
| Build and typecheck | the app does not compile |
| `npm test` | any test fails |
| `npm run test:ui` | a test fails, is run alone three more times, and fails at least once |

- **An unreliable browser test is not red:** it passed all three times alone. It becomes a findings row.
- **What Claude or Antigravity finds by looking at the app is not red.** Those are the ranked bugs above.
- **The test is wrong, not the app** (a label was changed on purpose, and the test expects the old text): still red, and the report says that it is the test.
- **The tests could not run** (the browser did not start): neither red nor a pass. It says so and tries once more. Nothing goes into `main` untested.
- **The report on a red test** names the test, what it means for players, and whether the app or the test is wrong. Claude or Antigravity shows the cause and the fix, and Vijay says OK. It is an urgent fix (§2.1) in a worktree of its own; then the tests run again and the wrap goes on. It should be rare, because the tests have passed on the day branch before.

**Later: essential and nice to have.** Vijay and Claude sort the tests into these two groups, in a talk of its own (§2.7, *Follow-up*). From then on only a red *essential* test stops the merge. A red *nice to have* test is listed with the bugs, and Vijay is asked. Build and typecheck are always essential. Until the tests are sorted, all of them count as essential.

### 2.5 `/prepare-daily`: set up the day
Normally after the night check.

1. **Look,** with one short list: what the night did, what is not in yesterday's day branch, and whether yesterday is in `main`.
2. **Something is left over?** Talk it through with Vijay, one line for each piece with the reason. Features whose check found bugs: §2.6. Anything else: **merge it now** (he starts the command that does it, `/check-night` or `/ship-build`), or **move it on**.
3. **Yesterday is not in `main`?** A friendly nudge to run `/wrap-daily` first. If he would rather move on, the new day branch starts from yesterday's instead of `main`, so nothing is lost, and the next wrap takes both days.
4. **Does yesterday fit into `main`** (§2.1)? A conflict is resolved now, before anything new begins.
5. **Make the day branch** `<YYYYMMDD>` in the main folder. It is there already: say so, change nothing.
6. **Make the collecting branch** `<YYYYMMDD>-feature` with `worktree.mjs collect`, which also takes along the features that moved on. Only if the repo has `rules/skills/check-night.md`; without a night check, features would pile up on a branch that nobody looks at.
7. **Bugs he has accepted** (§2.4, §2.6): worst first, each one on one line with its age, every morning until it is fixed or dropped.
8. **Weekly check older than 7 days?** One line as a reminder. The daily tests are samples, so `/check-weekly` is their safety net, and its ledger has one run so far (2026-12-07).
9. **Say** what is ready, and what the day starts with.

Builds that are still going stay on their own branches, and ship into the new day. An open bug run is named; its check brings it into the new day branch.

### 2.6 The night found bugs in a feature
Example: features a, b, c and d are on `<yesterday>-feature`. The night finds bugs in c and d, so none of the four went into `<yesterday>`. Today brings e and f. `/prepare-daily` shows each bug with its picture, its group (§2.4) and a recommendation, and Vijay chooses:

| He says | What happens |
| :--- | :--- |
| **Serious, fix it first** | c and d are repaired on `<yesterday>-feature` and checked again. That goes into `<yesterday>`, then `/wrap-daily`, then the new day |
| **Silly, file it** | Each bug gets a card. `<yesterday>-feature` goes into `<yesterday>` at once, then `/wrap-daily`, then the new day with e and f. The bugs are fixed when there is time |
| **Serious, but no time now** (*"boss wants e"*) | `/wrap-daily` takes `<yesterday>` without the four. `<yesterday>-feature` moves on into `<today>-feature`, where the bugs wait, and `main` stays clean |

- **He can choose for each bug:** fix c, file d. One "no time now" moves the whole branch on, because its features are built on each other.
- **No time now, and e has to go out today:** e must not be built on top of c and d, or it would wait for them. It is built from the day branch and ships into it, with its own `/check-feature` by day. `/prepare-daily` asks this once: *"Does something have to go out today?"* Everything else is built on `<today>-feature` as always, and a and b wait there too.
- **In a hurry:** he can skip the wrap in the first two rows. The new day then starts from `<yesterday>`, and the evening's wrap takes both days (§2.5, step 3).
- **A red automatic test cannot be filed.** It would stay red for e and f too, and hide what they break. It is fixed first, or the branch moves on.
- **An accepted bug reaches `main`.** If it keeps people from using the app, a dive or a story, Claude or Antigravity says so before it is filed. `/wrap-daily` lists it once more and asks (§2.4).

**How it is recorded:** `night.mjs accept <feature> --cards <ids> --words "<his words>"` adds a line to the feature's check report: `Accepted: <date>, "<his words>", open: <cards>`. It refuses if there are no words, if a finding that the night calls wrong has no card, or if the feature was never checked. As today, the last such line of the report counts, so `clear` lets the branch go in, and a later check can still say *wrong*. The card gets the line `Accepted: <date>`, from which `/prepare-daily` makes its list.

### 2.7 Files
**Agents repo:**
- `skills/wrap-daily/SKILL.md`, `skills/prepare-daily/SKILL.md`: new.
- `tools/daily.mjs` with `tools/daily.test.mjs`: new. `look` (what is left over, for both skills), `fits` (does the day go into `main` without a conflict; changes nothing), `list` (the short list), `new` (makes the day branch). Reuses `worktree.mjs`, `night.mjs` and `check-features.mjs`.
- `tools/night.mjs` with its tests: new `accept` (§2.6); `status` and `clear` know the accepted state.
- `skills/check-night/SKILL.md`: a feature with bugs is answered in `/prepare-daily`; `daily.mjs fits` before the merge; the tested commit in the report.
- `skills/ship-build/SKILL.md`: Modes B and C go; *One Ship at a Time*, archiving and Tool Repos stay.
- `skills/check-ui/SKILL.md` and its `references/consultation.md`: merge mode is no longer for a day branch, only for a branch with several micro cards, for which `/verify-build` uses it; the short check's table points to `/wrap-daily`.
- `skills/check-weekly/SKILL.md`: its pick also reads `plans/daily_wraps/`, so it starts with what the days left out. Nothing else changes there.
- `tools/project-summary.mjs` with its tests: reads the new record line, names the new command, and `waitingFeatures` reads the line `Accepted:`.
- `skills/bug-run/references/finish.md`: the next step is `/wrap-daily`.
- `AGENTS.md`: Guardrail 2 (what the two commands may write), Guardrail 3 (typing `/wrap-daily` is the yes for `main` if there are no bugs, else his answer to its question; a feature with accepted bugs goes into the day branch on his words), the skill table, §6. The scaffold template names the new commands.

**DeepForagers:**
- `rules/skills/wrap-daily.md`: new, with the limits, the bag and the browser suite. `rules/skills/ship-build.md` goes, because it holds only the old gate.
- `package.json`: the browser suite can run on a finished build.
- `tests/ui/smoke.ui.ts`: one new test plays one story to its end card. The suite opens every story today, but plays none through.
- `AGENTS.md`: the links to both, and the list of what runs `/check-ui`.

**Follow-up, an assignment for Vijay and Claude:** sort `npm test` and `npm run test:ui` into *essential* and *nice to have* (§2.4), and decide where the group of each test is written down, so that `/wrap-daily` can read it.

**Out of scope:** sorting the tests (*Follow-up*); lighter `check-code`, `check-ui` and `check-feature` (their own talk, with what these wraps teach us); a more thorough `/check-weekly`; the graphics chip for the browser suite; switching on the night timer; deleting old day branches.

## 3. Track Checklists
Tracks A and B: `N/A — process only`.

### Track C — Process / Tooling
- [x] **Where it lives:** agents repo, branch `20261226-wrap-and-prepare-daily`, into its `main` on a separate OK that names the repo. DeepForagers, same branch name, into the day branch.
- [x] **Who runs it:** Claude or Antigravity, each on its own port, only when Vijay types the command. Never a timer.
- [x] **What it can change:** `/wrap-daily`: records and findings on the day branch, and `main` by fast-forward. `/prepare-daily`: makes the day branch and the collecting branch, switches the main folder to the new day, and on Vijay's word writes cards and the line `Accepted:` and brings the collecting branch into yesterday's day branch. On his OK, `/wrap-daily` also starts the urgent fix of a red test, and both bring `main` into the day branch or resolve a conflict with him. Neither pushes, deletes a branch other than its own temporary one, or changes app code in any other way.
- [x] **Trial:** §4.
- [x] **Undo:** `git revert` the commits in both repos; the old gate is back with them. A merge into `main` that was not pushed can be taken back by hand.

## 4. Trial
Cases 1 to 17 on a throwaway clone in `$AGENT_HOME/scratch/<agent>/20261226-wrap-and-prepare-daily/`.

| # | Case | Expected |
| :-- | :--- | :--- |
| 1 | `daily.mjs list` on `20261225`, twice | The same list both times. Bug fixes: `phone-fixes`, `coral-reef-low-on-phones`. Features: `mobile-panels`, `text-labels`, `chapter-circle`, all three global: they touch 6, 23 and 6 scenes. 29 tests. No tests for the tools |
| 2 | A clean day | No question about `main`. One commit with the record, `main` at the day's tip, a question about the push |
| 3 | One bug of each group; Vijay says yes, then in a second copy no | Filed with their pictures, one question, *broken* first, recommendation *not to `main`*. Yes: merged, with his words in the record. No: `NO` recorded, `main` unchanged |
| 4 | A red code test; a browser test that fails once and then passes three times; a browser that does not start | Red: no question, `FAIL` recorded, the report says whether the app or the test is wrong. Unreliable: a findings row, merged. No browser: tried once more, then nothing merged, and not called red |
| 5 | A second wrap after the night brought in a feature | Tests for that feature and the bag only |
| 6 | Only `plans/` changed since `main` | No browser tests, merged |
| 7 | `/prepare-daily` with everything in `main` | New day branch from `main`; a second call changes nothing |
| 8 | `/prepare-daily` with yesterday not in `main`, *move it on* | The nudge comes first; the new day branch contains yesterday's |
| 9 | With and without `rules/skills/check-night.md`, one feature waiting | With: the collecting branch has the feature. Without: only the day branch |
| 10 | Bugs in c and d, both *silly* | Two cards, `Accepted:` in both reports, all four features in yesterday's day branch. Next morning's list names both bugs; once one is fixed, only the other |
| 11 | c *serious, fix it first*, d *silly* | Nothing goes in until c is repaired and checked again; then all four |
| 12 | Both *serious, no time now*, and e has to go out today | a to d on `<today>-feature`, not in `main`. e ships into the day branch, and the wrap brings e alone into `main` |
| 13 | `accept` without words, with a Must-Fix that has no card, for an unchecked feature; then an accepted feature with a red test | Refused three times; the red test still stops the merge |
| 14 | `main` has a commit of its own: without a conflict, then with one; the second also at night | Brought in and tested; stopped in the first second with the files named; at night nothing goes in and it is the first line of the report |
| 15 | All tests passed on the tip; then only `plans/` changed; then an urgent fix went in; then no commit is named | Skipped twice, run twice |
| 16 | *No*, one fix, `/wrap-daily` again | Only the fix, what is new, and no change twice |
| 16b | (Added in the review) After a *no*, nobody fixed the bug | Its test is repeated, and nothing else |
| 17 | A day with 10 bug fixes and 4 features | 30 tests, at least one for each change; what was left out is listed |
| 18 | **Real:** `/wrap-daily` on `20261225`, then `/prepare-daily` | `20261225` in `main`, nothing pushed, the new day branch ready. The build of this spec ends with all tests, the browser suite included, on the commit that goes into the day branch, so step 2 is skipped if nothing else goes in after it. (Before it, `6b0e4b8` had 62 of 62 in the browser, and no app file has changed since.) Written down beside what `plans/merge_gates.md` and the reports say of earlier gates: minutes, number of tests, findings, how often Vijay was needed |

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |
| `/check-code` M1: after a *no*, a bug that nobody fixed was not tested again, and the next wrap went to `main` without a question | new | `agents@f9ee92b` | `daily.test.mjs`, seen to fail first; trial 16b |
| `/check-code` M2: the second wrap of a day (`-2`) counted as older than the first | new | `agents@d2c1ed1` | the same test |
| `/check-code` S1: `accept` asked for cards of Must-Fixes only, and took the card of a feature with a similar name | new | `agents@f9ee92b` | `night.test.mjs`, seen to fail first |
| `/check-code` S2: *"bring `main` in"* although `main` had the whole day already | new | `agents@f9ee92b` | `daily.test.mjs`, seen to fail first |
| `/check-code` S3: `look` did not say which accepted bugs `main` has already, so every wrap would ask again | new | `agents@f9ee92b` | `daily.test.mjs`, seen to fail first |
| `/check-code` S4: nothing said which tests read `plans/` | new | `agents@f9ee92b` | read through: now all of `npm test`, 8 seconds |

## 5. Decision Log
| Date | Decision | Not chosen, and why |
| :--- | :--- | :--- |
| 2026-12-26 | Names: `/wrap-daily`, `/prepare-daily` (*"we have settled for wrap_daily"*) | `finish` (*"seems brutal"*), `retire`, `land` |
| 2026-12-26 | At most 3 tests for a bug fix, 5 for a feature, 5 from a bag (*"I like your test table above. lets got with it"*) | 10 for a feature: as many as its own review had |
| 2026-12-26 | Global features are sampled (*"we will not test on all episodes. there too, we will sample"*), 6 scenes, mixed on purpose | All 32 scenes; six at random, which would include one certain scene only about once in five times |
| 2026-12-26 | Bugs are filed, not fixed, in a wrap (Vijay, point 3) | Fix, test again, then merge |
| 2026-12-26 | What cannot be merged moves on to the next day (Vijay, point 1) | Stop the wrap while something waits |
| 2026-12-26 | `/prepare-daily` nudges to wrap first, and leaves the choice (Vijay) | Refuse |
| 2026-12-26 | `/ship-build` does nothing beyond archiving and its merge (*"ship-it just merges with daily-feature. no further"*) | Keep the old gate beside the new command |
| 2026-12-26 | `20261225` is the first real run, without the old full gate beside it (*"we can just use the new process for yesterday's daily"*) | Both, to compare: too much quota |
| 2026-12-26 | Where fixes that can wait go, and repairs at night, get a spec of their own, `one-branch-by-day` (*"agreed"*) | In this one, which stays small |
| 2026-12-26 | Urgent fixes go into the day branch at once (*"urgent bug fixes go directly to daily"*), as agreed on 2026-12-25 | Through the night check: too late for something broken |
| 2026-12-26 | Bugs from the night: fix first, or file them and go on (Vijay's flow, *"they are silly and the features e,f are so important"*) | Only repair or move on: silly bugs would hold up good features |
| 2026-12-26 | A third choice, *serious, but no time now* (Claude's; *"love your addition serious, but cannot fix them now. boss wants e"*) | File serious bugs too: they would reach `main` |
| 2026-12-26 | Bugs in a wrap: it asks, he says yes or no (*"we can always ask if we want to go to main in case there are bugs. I can then say yes or no"*) | A fixed rule for which bugs stop the merge |
| 2026-12-26 | The bugs are ranked, and Claude or Antigravity says how bad and how rare each one is (*"You prioritize the bug and say these bugs have broken functionality and that gives me a good reason not to go to main"*). Serious but rare can go to `main` and is fixed *"ASAP"* | A plain list without a recommendation |
| 2026-12-26 | An urgent feature is built from the day branch, apart from the ones with serious bugs (*"yes"*) | On top of them: it would wait for their repairs |
| 2026-12-26 | *Red* is defined (§2.4), and later only essential tests can be red (*"have an assignment for us to break those tests to essential and nice to have. and red tests from then on will only apply to essential tests"*) | Every test stops the merge for good |
| 2026-12-26 | `/wrap-daily` read through line by line with Vijay, all six steps (*"OK to all"*) | |
| 2026-12-26 | The day must always fit into `main`; a conflict is resolved at once by both (*"HIGH PRIORITY task here"*) | Find out at the end, after all tests |
| 2026-12-26 | No second run of tests that passed on the same code at night (Vijay's question: *"would we not have run the browser tests during the nighty run"*) | All tests in every wrap |
| 2026-12-26 | A red test is fixed at once, then the wrap goes on (*"If not, fix and merge"*) | The first bug of the next day |
| 2026-12-26 | A folder of its own for the build; a sideways phone for cards and panels; at most 30 tests in a wrap; no starting over after a *no* (Claude's, *"OK to all"*) | |
| 2026-12-26 | The first real run skips step 2, because the build has just run all tests, and is compared with the old process (*"today i want to see how well the new skill works wrt our old process"*) | |
| 2026-12-26 | Build: `/check-ui --merge` stays for batches of micro cards, because `/verify-build` needs it. Only its use for a day branch goes | Remove it: such batches would have no check of how the cards work together |
| 2026-12-26 | Build: by the rule *6 or more scenes*, `mobile-panels` and `chapter-circle` are global too. Case 1 had only `text-labels`, which was a guess | Another number, only to fit the guess |
| 2026-12-26 | Build: after a *no*, a change that a later fix has touched gets one test, a change that nothing touched gets none | All its tests again, or none although its files changed |
| 2026-12-26 | Build: `night.mjs accept` also takes the group of each card (`gills-tag:small`), so that `/prepare-daily` can list the worst first | |

| 2026-12-26 | Build: the play-through test plays `brinicle`, the shortest story, at double speed, 45 to 55 seconds. It is in `tests/ui/storyEndContract.ts`, because `smoke.ui.ts` is at its length limit | A higher limit |
| 2026-12-26 | Review: after a *no*, every failed test is repeated until it is ok. Otherwise a bug that nobody fixed would reach `main` without a question | Trust that everything named was fixed |
| 2026-12-26 | Review: after the record, all of `npm test` runs, not a list of tests: 14 test files read `plans/` | A list in the rules that gets old |
| 2026-12-26 | Trial cases 10, 11 and 13 count as proven by `tools/night.test.mjs`. Vijay: *"Accept them"* | Play them through with him |

**Still open:** nothing.

## 6. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test && npm run test:ui` | PASS | 2026-12-26 | All tests passed at `14803a9`: `npm test` 802/802 on that commit; typecheck and `npm run test:ui` 63/63 on the same files just before the WIP commits were joined into it (only `plans/` differs) |
| Trial (`Process / Tooling` only; replaces the browser check and `/check-ui`) | PASS (Vijay accepted: cases 10, 11 and 13, on the script tests) | 2026-12-26 | Repeated in the review: `node $AGENT_HOME/scratch/claude/20261226-wrap-and-prepare-daily/trial.mjs`, at `14803a9` and `agents@d2c1ed1`: cases 1–9, 12, 14–17 and the new 16b, 15 of 15 as expected. The script does the git steps; the questions, the ranking and the tests in the browser are text for the agent, seen first in 18. **10, 11 and 13** were not played through, because they need words of approval from Vijay; `tools/night.test.mjs` covers `accept` and `clear` for them. Vijay, 2026-12-26, asked whether the script tests are proof enough for these three: *"Accept them"*. **18** is the real run |
| Local checkpoint commit (`fix(wrap-and-prepare-daily): implemented`) | Done | 2026-12-26 | `14803a9`, `agents@479e1fb` |
| `/check-code 20261225 plans/fixes/wrap-and-prepare-daily` | PASS | 2026-12-26 | Reviewed `14803a9`, `agents@479e1fb`, by the builder; fixes verified at `agents@d2c1ed1` (tools 399/399); fixed: M1, M2, S1, S2, S3, S4; listed: N1 (`plans/fixes/findings/20261226-wrap-and-prepare-daily/`, F1) |
| `/check-ui` | N/A — nothing shipped changed | 2026-12-26 | |
