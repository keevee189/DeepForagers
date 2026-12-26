# Fix Spec: `bug-run`: one builder per bug, one check for the batch, at night (`bug-run-one-check`)

> **How to use:** Process/tooling spec. *"Spec approved"* moves `Fix Spec` to `Implementation Ready` and commits `spec(bug-run-one-check): approved`, then stops.

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implemented | 2026-12-25 | *"Spec approved"* (draft: *"yeah we will focus on just 5 per night"*) |
| 2a — Build & Polish | Done | 2026-12-25 | *"i think you can build them all"* |
| 2b — Checkpoint & Review | PASS | 2026-12-25 | *"Verify all three"* · built by Opus 5.6 · Commit (`fix(bug-run-one-check): implemented`): `92689ca`, `agents@20981b8`; after the review `agents@f94deed`; with `/check-features` and `--branch` from `main` taken in: `agents@5e58639`, all tool tests 328/328, home 778/778 |
| Archived | Done | 2026-12-26 | *"can we bring all of your changes in now :)"* · live: `agents@02aba1b` |

- **Track:** `Process / Tooling`
- **Source:** Vijay, 2026-12-25, after the run `20261225-bugs-1`

## 1. Problem & Root Cause
Today each bug goes through separate sub-agents: `build`, `check-code`, `check-ui`, then often `repair` and both checks again. Each one starts from zero.

- **It is slow.** `20261225-bugs-1` needed 82 agent minutes for two cards: reviews 49, repairs 17, builds 13, archive 3.
- **It still misses things.** The water line over the migration card came from the fix itself, was plain to see in a picture, and passed both review rounds.
- **A builder may hand over a bug that it caused and saw** (the coral badge). The reviews then find it again.
- **Nobody checks the fixes together** before they reach the daily branch.

## 2. Proposed Fix & Files Touched

### 2.1 The evening: `bug-run --ready`
Vijay starts it at about 8 pm. **Five bugs at most,** as today. For each bug there is **one step, `fix`, by one new sub-agent** that builds, tests, looks and repairs. The separate reviews and the `repair` step go away.

The builder's rules:
1. **What your fix breaks, you repair,** before you hand over. `done` is refused while the card has an open `Found` line that says *caused by the fix*.
2. **Two repairs at most.** If it still does not work, the fix is not merged: the bug is `stuck`, with what was tried and seen. The run goes on without it.
3. **Look at the result before `done`:** pictures on a phone, a sideways phone and a desktop, at the moments the fix touches and at the end of the scene. The report names each picture and says what it shows. If nothing visible changed, it says so.

**The model** is the stronger of the two that the run uses today (Claude: Opus; Antigravity: `Gemini Neon (Medium)`), because the builder now also judges its own work. In today's run the smaller one built both fixes, and both needed a repair.

After `done`, the parent merges the fix into the run branch and runs typecheck, build and unit tests, as today. **The card stays where it is, and open:** it is archived only once the check has passed (§2.2).

**If the run finishes early,** the time until 2:00 is Vijay's. The report is there, with the pictures and the stuck bugs. `bug-run --ready <n>` in the building agent takes one of the run's bugs up again, with his words: a stuck one, or a fix he doesn't like. The check still starts at 2:00. If a bug is still being worked on then, the run is not finished, and the night leaves it alone (§2.4).

### 2.2 The check: `bug-run --merge`, by the other agent
1. **Who:** not the agent that built the run; the script knows it and refuses. Only on Vijay's word may a new session of the same agent do it, and the report then says so.
2. **Is the run finished, and the daily branch idle?** If not, nothing happens, and it says why.
3. **Bring in the daily branch,** if it has moved. A conflict counts as *wrong*.
4. **All tests:** typecheck, build, unit tests, and the whole browser suite. A browser test that fails is run alone three times. If it passes all three, it is noted as *unreliable* on the findings list and does not count as wrong.
5. **One check of the whole batch,** by the rules of `/check-feature`, in one session, without questions:
   - Each card is a requirement: is the bug gone, on every screen its must-run tests name?
   - Then the fixes together: the screens they touch, from start to end, on a phone, a sideways phone and a desktop.
   - Then the code of the whole branch.
   - The report is `plans/code_reviews/<run>_bug_check/report.md`. The reviewer repairs nothing.
6. **The result:**

| What it finds | Result |
| :--- | :--- |
| A bug is not really fixed; a fix broke something players can see or use; a test fails; something that had to be checked could not be | **Wrong: nothing is merged** |
| A small flaw, a missing test, a bug that was there before | A row on the findings list; the batch goes in |

7. **All good:** archive the cards with their review row, write the findings rows, run the unit tests once more, and move the daily branch forward to exactly that commit. Then the worktree and the branch are removed. Never `main`, never a push.

### 2.3 The morning, if something was wrong
The batch waits as it is. `bug-run --merge`, typed by Vijay, first shows what was wrong, with the picture, and he decides for each bug:

| He says | What happens |
| :--- | :--- |
| Repair it | `bug-run --ready <n>` in the building agent takes just this bug (§2.1), with the report. Then `--merge` in the checking agent: all tests again, and a look at this repair only |
| Leave it out | `--merge --without <n>`, as today: the fix is undone, its card says why, all tests run again, the rest goes in |
| It is fine as it is | His words go into the report, and the batch goes in |
| Throw all away | `--discard`, as today |

### 2.4 The night: a timer
- **A scheduled task in the Claude app, every night at 2:00,** runs `bug-run --merge --night`. So Antigravity builds and Claude checks. Vijay can type `--merge` himself at any other time.
- **`--night` never asks.** Where `--merge` would ask, it stops, changes nothing more, and writes it into the report.
- **It does nothing** if there is no finished run, if Claude built the run, or if it is later than 7:00, because the night ends at 8:00 and the check takes about an hour: a task that was missed starts when the app is next opened, and by then Vijay may be working.
- **What it needs:** the computer awake, the app open, and no permission prompts. The timer is switched on only after a trial by day with Vijay there (§4, case 9).
- **The approval:** switching the timer on is Vijay's standing OK to merge a finished, clean batch into the daily branch. It covers nothing else, and ends when he switches it off. Global `AGENTS.md`, Guardrails 2 and 3, say so.
- **The report,** `.reports/bug-run/<run>.md`, begins with one line: *merged*, *waits for you: bug 3*, or *nothing done, because …*. The good-morning line of `bug-run` shows it too.

### 2.5 Is it better?
The report of each run also counts the minutes for each bug and for the check, and whether the morning needed Vijay. **After five nights** he looks at the numbers and decides what to change: *"can tweak it if it becomes a daily nuissance"*. What to expect: 15 to 20 minutes per bug, about an hour for the check, and a fully clean batch on one night in three, if four of five fixes are good.

### 2.6 Files
**Agents repo:**
- `tools/bug-run.mjs`, `tools/bug-run.test.mjs`: the steps `fix` and merge instead of six; the refusals; the check's result; `--night`; the report. A run that was begun in the old way must be ended before this goes live.
- `skills/bug-run/SKILL.md`, `references/ready.md`, `references/finish.md`, `agents/bug-builder.md`.
- `skills/bug-run/references/check.md`: new, §2.2 step 5. `skills/check-feature/SKILL.md`: one line that points to it.
- `skills/ship-build/SKILL.md`: its `bug-run` line points to *The step `merge`* instead of *The step `archive`*.
- `AGENTS.md`: Guardrails 2 and 3.

`agents/bug-checker.md` stays: a single fix through `/build` and `/verify-build` still uses it.

**DeepForagers:** only this spec.

**Build it after `worktree-for-every-command`:** both change `tools/bug-run.mjs`.

**Out of scope:** the night check of features and their collecting branch (next spec); single fixes outside a run; Antigravity starting by a timer.

## 3. Track Checklists
Tracks A and B: `N/A — process only`.

### Track C — Process / Tooling
- [x] **Where it lives:** agents repo, branch `<YYYYMMDD>-bug-run-one-check`, into its `main` on a separate OK that names the repo, between two runs. DeepForagers, same branch name, into the daily branch. The timer lives in the Claude app of `vijay`.
- [x] **Who runs it:** Vijay, in either agent; at night the timer, in Claude.
- [x] **What it can change:** what `bug-run` changes today. New: at night it may merge a clean batch into the daily branch without Vijay there.
- [x] **Trial:** §4.
- [x] **Undo:** switch the timer off; `git revert` the commits in the agents repo. One night's batch: `git revert` its fixes on the daily branch.

## 4. Trial
Cases 1 to 8 on a throwaway clone in `$AGENT_HOME/scratch/<agent>/<YYYYMMDD>-bug-run-one-check/`, with small made-up bugs where no real one fits.

| # | Case | Expected |
| :-- | :--- | :--- |
| 1 | A run of two bugs, one of them on screen | One sub-agent per bug; both on the run branch; both cards still open; the report has the pictures |
| 2 | The builder ends with `done` and an open *caused by the fix* line | Refused |
| 3 | A fix that fails after two repairs | `stuck`, not merged; the run goes on |
| 3b | After the run: `--ready <n>` for the stuck bug, then for a finished one, with a remark | Only that bug is worked on; the remark is on its card; the run is finished again afterwards |
| 4 | `--merge` in the agent that built it; with an unfinished run; with a busy daily branch | Nothing happens; the reason is shown |
| 5 | A clean batch | Merged; cards archived with their review row; findings listed; all tests pass; worktree and branch gone |
| 6 | The water line of `20261225-bugs-1` (the clone starts before F2 was found) | Found, counted as *wrong*, nothing merged |
| 7 | After case 6: repair; leave out; fine as it is | Each ends as in §2.3 |
| 8 | `--night` with no run, with a wrong batch, and after 7:00 | Never asks, merges nothing, and the report's first line says why |
| 9 | The timer, once by day, with Vijay there and a real finished run in a worktree of `vijay_oci` | Runs to the end without a prompt, or every prompt is noted and settled |

### Trial record (builder, 2026-12-25, `agents@25fcf64`)
In `$AGENT_HOME/scratch/claude/20261225-bug-run-one-check/`: `mk1.sh` and `mk6.sh` make the two clones, `c1.sh` and `c6.sh` play the cases; output in `c1.txt` and `c6.txt`. The reports and pictures are in `kept/`; the clones are removed. The builder of case 1 and the checker of case 6 were real sub-agents. **Played,** so only the script and git steps were tried: the second builds, the check in case 5, and the repair in case 7.

| # | Actual |
| :-- | :--- |
| 1 | Matched for the bug on screen: one sub-agent, 6 minutes, 3 pictures, card open after the merge. The second bug was played, as `stuck` |
| 2, 3, 3b | Matched |
| 4 | Matched for the same agent and the unfinished run. The busy daily branch is `/ship-build`'s rule, not the script's, and was not tried |
| 5 | Matched: archived, merged, 778 tests pass, worktree and branch gone. There were no findings from the check to list |
| 6 | **Matched:** the checker, who knew nothing of the water line, found it in 43 minutes, and a second fault of the same fix (with a bar at the bottom of the phone, the timeline runs through the Story Panel; the one Vijay later saw on the phone, `app-above-phone-bar`). Merge and night both refused |
| 7 | Matched: repair (then only the repair is checked), leave out (765 tests pass, the reason is on the card), fine as it is |
| 8 | Matched |
| 9 | **Open:** needs Vijay and the timer |

The trial showed two flaws, both repaired and tested: the report called a fix *passed* that the check had called wrong, and the night's *Nothing done* line stayed after the user had decided.

## 5. Decision Log
- 2026-12-25 · one session per bug instead of separate build and review sub-agents, then one check of the batch by the other agent · Vijay's idea · against it: the reviews found a real touch failure in `phone-fixes`; such a find now comes later, but still before the daily branch
- 2026-12-25 · anything wrong: nothing is merged, and it waits for the morning · *"if one of them fail. lets wait until morning, where we can interactively resolve it"* · rejected: merging the other four at night
- 2026-12-25 · what counts as wrong (§2.2, step 6) · *"exactly. all goes well we merge"*
- 2026-12-25 · the three builder rules · *"lets start this way and can tweak it if it becomes a daily nuissance"*
- 2026-12-25 · bugs from about 8 pm, checks at 2 or 3 am by a timer · *"the automations kick start at 2, 3am"*, *"a good 4-6 hrs for bugs (8pm - 2am)"* · rejected: a command before bed, because the run may still be going
- 2026-12-25 · the check stays at 2:00 also when the run finishes early · *"gives us time to fix them, if the automation starts at 2am"*
- 2026-12-25 · five bugs a night · *"we will focus on just 5 per night"*
- 2026-12-25 · Claude's choices, confirmed with *"Spec approved"*: the stronger model builds; Antigravity builds and Claude checks; 2:00 and not after 6:00 (changed, next line); cards are archived after the check; a browser test that passes three times alone does not stop the batch
- 2026-12-25 · after the approval: the night ends at 8:00, so the check starts at 7:00 at the latest, not 6:00 · *"2am - 8am is six hours"*

- 2026-12-25 · built by Claude, not Antigravity · *"i think you can build them all"*
- 2026-12-25 · build: small steps of the script that §2 does not name: `do again`, `do check`, `do checked`, `do accept`, `do clear`, `do nothing`
- 2026-12-25 · build: `--trial` lets `--merge --night` run by day, for case 9
- 2026-12-25 · build: the one check is recorded on each card in the rows `/check-code` and `/check-ui`, because the project's tests ask for them
- 2026-12-25 · build: the model is named in every call, so the agent file stays as it is
- 2026-12-25 · build: a new check is needed if the daily branch changed the same files after the check
- 2026-12-25 · review: `do clear` looks at what is really on the run branch. New check: any code after the checked commit that is neither the daily branch as git merges it nor the plain undo of a left-out fix. Each undo names its merge in the commit

## Also fixed

| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |
| `/check-code` M1: a verdict was accepted on the report of an earlier check | New | `agents@4eb237a` | Test; reviewer's steps again |
| `/check-code` M2: no way on once the cards were archived | New | `agents@4eb237a` | Test; reviewer's steps again |
| Trial M1: a left-out fix that was not undone went into the daily branch | New | `agents@3687c17` | Test; reviewer's steps again |
| Trial M2: *wrong* with the number of an unfixed bug counted as good | New | `agents@3687c17` | Test; reviewer's steps again |
| Trial M3: code added after the check went unnoticed | New | `agents@3687c17` | Test; reviewer's steps again |
| Trial M4: after a repair, the check missed the daily branch's change to another fix | New | `agents@3687c17` | Test; reviewer's steps again |
| Trial S1: any repair settled a batch that was wrong as a whole | New | `agents@3687c17` | Test; reviewer's steps again |
| Trial S2: `do mark` wrote into the main folder | New | `agents@3687c17` | Test; reviewer's steps again |
| Trial S3: the builder's pictures went away with its worktree | New | `agents@3687c17` | Test; reviewer |
| Trial N1: findings of a left-out fix stayed when the source line had a path | New | `agents@3687c17` | Reviewer |
| Trial N3: the script did not see a busy daily branch | New | `agents@3687c17` | Test; reviewer |
| Trial M5: the undo of one merge counted as proof for another | New | `agents@f94deed` | Test; reviewer's steps again |
| Trial S4: extra code inside an undo commit went unnoticed | New | `agents@f94deed` | Test; reviewer's steps again |
| `/check-feature` M1: a check that was cut short locked the run for three hours | New | `agents@b9e3e9c` | Test; fails without the fix |
| `/check-feature` S1: undo commands in the wrong order | New | `agents@b9e3e9c` | Test; fails without the fix |
| `/check-feature` S2: *merged at night* although the user had merged it | New | `agents@b9e3e9c` | Test; fails without the fix |
| `/check-feature` S3: a day branch folder that cannot be read counted as free | New | `agents@b9e3e9c` | Test; fails without the fix |
| `/check-feature` S4: *The user was needed: no* after a night that had stopped | New | `agents@b9e3e9c` | Test; fails without the fix |
| `/check-feature` N1: `do clear` did not name the archive commit to undo | New | `agents@b9e3e9c` | Test; fails without the fix |
| `/check-feature` N2: the night refused to begin at 7:00 sharp | New | `agents@b9e3e9c` | Test; fails without the fix |

## 6. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-25 | 778/778; tools on `agents@f94deed`: `bug-run` 92/92, `worktree` 18/18 |
| Trial (replaces the browser check and `/check-ui`) | PASS | 2026-12-25 | Repeated by an independent reviewer (Claude Opus 5.6) in three rounds on throwaway clones: `agents@4eb237a` FAIL (M1–M4, S1–S3, N1–N3), `agents@bd826fe` FAIL (M5, S4), `agents@f94deed` PASS. Cases 1 to 8 matched; the busy daily branch of case 4 was only a written rule in round 1, since round 2 the script refuses it. Builds, repairs and checks were played, except the real builder of case 1 and the real check of case 6 by earlier sub-agents, which the reviewer read but did not repeat. **Open:** case 9 (needs Vijay and the timer). fixed: M1–M5, S1–S4, N1, N3; listed: S5, N2, N4 (`plans/fixes/findings/20261225-bug-run-one-check/`). Drivers and output: `$AGENT_HOME/scratch/claude/20261225-review-bug-run/` |
| Local checkpoint commit | Done | 2026-12-25 | `92689ca`, `agents@20981b8` |
| `/check-code 20261225 plans/fixes/bug-run-one-check` | PASS | 2026-12-25 | Both repos, by the builder. fixed: M1, M2 |
| `/check-ui` | `N/A — nothing shipped changed` | 2026-12-25 | |
| `/check-feature plans/fixes/bug-run-one-check` | PASS AFTER FIXES | 2026-12-25 | By Antigravity: reviewed `a121479`, `agents@5e58639`; Must-Fix: 1 (M1); fixed: M1, S1–S4, N1–N3 (`agents@b9e3e9c`); report: `plans/code_reviews/20261225_bug-run-one-check_feature_check/report.md`; deferred: F1–F3 (on the findings list already); signed off in the next row |
| `/check-feature plans/fixes/bug-run-one-check N/A` | PASS | 2026-12-26 | Reviewed a121479, agents@5e58639, signed off at 92d7c7f, agents@b9e3e9c; report: plans/code_reviews/20261225_bug-run-one-check_feature_check/report.md; listed: none |
