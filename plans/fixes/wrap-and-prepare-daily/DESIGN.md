# Fix Spec: Begin and end the day with one command each (`wrap-and-prepare-daily`)

> **How to use:** Process/tooling spec. *"Spec approved"* moves `Fix Spec` to `Implementation Ready` and commits `spec(wrap-and-prepare-daily): approved`, then stops.

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Exploring | | *"Spec approved"* → `Implementation Ready` + commit `spec(wrap-and-prepare-daily): approved` |
| 2a — Build & Polish | Pending | | Trigger: *"Start implementation"* |
| 2b — Checkpoint & Review | Pending | | Commit (`fix(wrap-and-prepare-daily): implemented`): |
| Archived | Pending | | |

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
- **`/check-night`** brings the features into the day branch, as today.
- **`/wrap-daily`** can run in the evening or the next morning, and more than once: it always looks at what the day branch has and `main` does not. If the night brings something in after an evening's wrap, a second run tests only that.
- **What is not finished moves on to the next day.** It never holds up the rest.

### 2.2 `/wrap-daily`: test the day, bring it into `main`
Typing it is Vijay's yes for the merge into `main`, if everything passes. Nothing is ever pushed without a separate yes.

1. **Look.** Busy worktree or unfinished merge on the day branch or `main`: stop and name it (*One Ship at a Time*). Finished work that is not in the day branch: name it in one line, *"moves on to the next day"*, and go on.
2. **Test everything by machine.** Wipe the build output, build once, then typecheck, `npm test` and the whole browser suite on that build. A browser test that fails is run alone three times: if all three pass, it is a findings row, *unreliable*. No app file changed since `main`: no browser tests, and step 3 is skipped.
3. **The short list.** A script makes it (§2.3), Claude prints it and goes on without waiting. Claude does these tests on the running app, on its own port, and nothing else.
4. **What it finds is filed, not fixed** (§2.4).
5. **Record and merge.** One line in `plans/merge_gates.md`, the day's list with its results in `plans/daily_wraps/<YYYYMMDD>.md` (a second run that day: `-2`), and the findings rows, all in one commit: `chore(wrap-daily): <day>`. Only the tests that read `plans/` run again. If nothing but `plans/` has changed since the tested commit, `main` moves forward to it, fast-forward only, and the result is confirmed with `git merge-base --is-ancestor`.
6. **Report:** what is in `main`, what moves on, what was found, and the number of tests and minutes. Then the question whether to push.

### 2.3 The short list
**A change is one finished piece of work:** a bug fix, a feature or an episode that was archived since `main`. A tool that changes no app file gets no test.

| Change | At most |
| :--- | :--- |
| Bug fix | 3 tests |
| Feature or episode | 5 tests |
| Global feature (touches 6 or more scenes) | 6 scenes, one screen size each |
| From the bag, once per wrap | 5 tests |

These numbers stand in one place, `rules/skills/wrap-daily.md`. They are upper limits: a change of one line of text may need one test.

**One test is one screen or one short flow, at one size, once.** Whatever must hold in all scenes is a script's job, not Claude's.

- **Bug fix:** 1. the bug is gone in the combined app; 2. the place where it meets another change, else the same at another size; 3. sound, smoothness or the whole story, if the fix can affect it. The short check of a bug fix leaves exactly these to this step.
- **Feature:** main use on desktop; main use on a phone; the place where it meets another change; its riskiest screen; sound or smoothness, if it can affect them.
- **Global feature:** 2 dives and 4 stories, each story from another group. First the scenes that another change touched that day, then those not checked for longest. Desktop, upright phone and sideways phone are spread over the six. If one shows a shared bug, it is filed once; nobody widens to all 32.
- **The bag** holds only what the browser suite does not do: play a story to its end card, measure its sound, measure smoothness, a dive with a new breath, a voice question with `?test=true&mockVoice=1`, a quiz from start to end, a finished story's stamp in the passport. The script draws five, each with a scene, those not checked for longest first.

**The script decides which changes, kinds, scenes and bag tests; Claude writes the steps** from each spec. So every agent gets the same list for the same commit. It knows which files belong to which scene from the table that `/check-weekly` already uses (`plans/weekly_checks/CONFIG.md`). An app change that belongs to no archived spec is named and gets the 3 tests of a bug fix.

**For `20261225`** that makes about 25 to 30 small tests instead of a walk through each feature.

### 2.4 What it finds
Vijay, 2026-12-26: *"we do not want to engage in big bug fixes as part of this routine. If we find it, we will file it and it will get taken care of soon after, as early as in the next daily"*.

- **Every bug becomes a findings row** with its picture, and the merge goes on. `/wrap-daily` never changes app code.
- **Only two things stop the merge:** an automatic test that stays red, or a bug from this day that keeps players from opening or using the app, a dive or a story. The record then says `FAIL`, `main` stays where it is, and the bug is the first one for the next day. An old bug never stops it, because `main` has it already.

### 2.5 `/prepare-daily`: set up the day
Normally after the night check.

1. **Look,** with one short list: what the night did, what is not in yesterday's day branch, and whether yesterday is in `main`.
2. **Something is left over?** Talk it through with Vijay, one line for each piece with the reason. For each: **merge it now** (he starts the command that does it, `/check-night` or `/ship-build`), or **move it on**.
3. **Yesterday is not in `main`?** A friendly nudge to run `/wrap-daily` first. If he would rather move on, the new day branch starts from yesterday's instead of `main`, so nothing is lost, and the next wrap takes both days.
4. **Make the day branch** `<YYYYMMDD>` in the main folder. It is there already: say so, change nothing.
5. **Make the collecting branch** `<YYYYMMDD>-feature` with `worktree.mjs collect`, which also takes along the features that moved on. Only if the repo has `rules/skills/check-night.md`; without a night check, features would pile up on a branch that nobody looks at.
6. **Weekly check older than 7 days?** One line as a reminder. The daily tests are samples, so `/check-weekly` is their safety net, and its ledger has one run so far (2026-12-07).
7. **Say** what is ready, and what the day starts with.

Builds that are still going stay on their own branches, and ship into the new day. An open bug run is named; its check brings it into the new day branch.

### 2.6 Files
**Agents repo:**
- `skills/wrap-daily/SKILL.md`, `skills/prepare-daily/SKILL.md`: new.
- `tools/daily.mjs` with `tools/daily.test.mjs`: new. `look` (what is left over, for both skills), `list` (the short list), `new` (makes the day branch). Reuses `worktree.mjs`, `night.mjs` and `check-features.mjs`.
- `skills/ship-build/SKILL.md`: Modes B and C go; *One Ship at a Time*, archiving and Tool Repos stay.
- `skills/check-ui/SKILL.md` and its `references/consultation.md`: merge mode goes; the short check's table points to `/wrap-daily`.
- `skills/check-weekly/SKILL.md`: its pick also reads `plans/daily_wraps/`, so it starts with what the days left out. Nothing else changes there.
- `tools/project-summary.mjs` with its tests: reads the new record line, names the new command.
- `skills/bug-run/references/finish.md`: the next step is `/wrap-daily`.
- `AGENTS.md`: Guardrail 2 (what the two commands may write), Guardrail 3 (typing `/wrap-daily` is the yes for `main`), the skill table, §6. The scaffold template names the new commands.

**DeepForagers:**
- `rules/skills/wrap-daily.md`: new, with the limits, the bag and the browser suite. `rules/skills/ship-build.md` goes, because it holds only the old gate.
- `package.json`: the browser suite can run on a finished build.
- `tests/ui/smoke.ui.ts`: one new test plays one story to its end card. The suite opens every story today, but plays none through.
- `AGENTS.md`: the links to both, and the list of what runs `/check-ui`.

**Out of scope:** lighter `check-code`, `check-ui` and `check-feature` (their own talk, with what these wraps teach us); a more thorough `/check-weekly`; the graphics chip for the browser suite; switching on the night timer; deleting old day branches.

## 3. Track Checklists
Tracks A and B: `N/A — process only`.

### Track C — Process / Tooling
- [x] **Where it lives:** agents repo, branch `20261226-wrap-and-prepare-daily`, into its `main` on a separate OK that names the repo. DeepForagers, same branch name, into the day branch.
- [x] **Who runs it:** Claude or Antigravity, each on its own port, only when Vijay types the command. Never a timer.
- [x] **What it can change:** `/wrap-daily`: records and findings on the day branch, and `main` by fast-forward. `/prepare-daily`: makes the day branch and the collecting branch, and switches the main folder to the new day. Neither deletes a branch, pushes, or changes app code. The build output is wiped and made again.
- [x] **Trial:** §4.
- [x] **Undo:** `git revert` the commits in both repos; the old gate is back with them. A merge into `main` that was not pushed can be taken back by hand.

## 4. Trial
Cases 1 to 9 on a throwaway clone in `$AGENT_HOME/scratch/<agent>/20261226-wrap-and-prepare-daily/`.

| # | Case | Expected |
| :-- | :--- | :--- |
| 1 | `daily.mjs list` on `20261225`, twice | The same list both times. Bug fixes: `phone-fixes`, `coral-reef-low-on-phones`. Features: `mobile-panels`, `text-labels`, `chapter-circle`, with `text-labels` as global. No tests for the tools |
| 2 | A clean day | One commit with the record, `main` at the day's tip, a question about the push |
| 3 | A small bug found in the walk | Filed with its picture; the merge goes on |
| 4 | A red automatic test; then a story that does not open because of this day | `FAIL` recorded, `main` unchanged, both times |
| 5 | A second wrap after the night brought in a feature | Tests for that feature and the bag only |
| 6 | Only `plans/` changed since `main` | No browser tests, merged |
| 7 | `/prepare-daily` with everything in `main` | New day branch from `main`; a second call changes nothing |
| 8 | `/prepare-daily` with yesterday not in `main`, *move it on* | The nudge comes first; the new day branch contains yesterday's |
| 9 | With and without `rules/skills/check-night.md`, one feature waiting | With: the collecting branch has the feature. Without: only the day branch |
| 10 | **Real:** `/wrap-daily` on `20261225`, then `/prepare-daily` | `20261225` in `main`, nothing pushed, the new day branch ready. Number of tests, minutes and findings are written down |

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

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

**Still open, for Vijay:**
1. Is it right that the two cases in §2.4 stop the merge?

## 6. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | |
| Trial (`Process / Tooling` only; replaces the browser check and `/check-ui`) | | | Command, commit, expected vs. actual; repeated by the reviewer |
| Local checkpoint commit (`fix(wrap-and-prepare-daily): implemented`) | | | Clean git tree before review |
| `/check-code 20261225 plans/fixes/wrap-and-prepare-daily` | | | |
| `/check-ui` | N/A — nothing shipped changed | | |
