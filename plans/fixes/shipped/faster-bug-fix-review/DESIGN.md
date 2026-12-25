# Fix Spec: Faster code review for bug fixes (`faster-bug-fix-review`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implemented | 2026-12-24 | Vijay: *"Spec approved"* |
| 2a — Build & Polish | Done | 2026-12-24 | Vijay: *"Start implementation"* |
| 2b — Checkpoint & Review | PASS | 2026-12-24 | Commit (`fix(faster-bug-fix-review): implemented`): `0d369c1`, `agents@1330a80`; built by Opus 5.6 |
| Archived | Implemented | 2026-12-24 | Vijay: *"Yes, make it live"*, to the merge into `agents` `main` and the archive |

- **Track:** `Process / Tooling`
- **Source:** Vijay, 2026-12-24: *"check-code has been abysmally slow this iteration. we need to do a retrospective on why so"* and *"we definitely need to fix this fast, if not every feature fix would take us hours and wasted compute time"*
- **Goes live after:** the session on `20261224-phone-view` has finished. Vijay: *"let us finish the other session for now ... i do not want to disturb it. the next fix should have your fast rules"*

## 1. Problem & Root Cause
The code review of one small fix (`map-card-button-cut-off-phone`, about 140 changed lines) took 73 minutes on 2026-12-24: 32 for the review, 18 and 23 for two re-checks. Measured from the reviewers' logs, the model itself needed about 4, 2 and 2 of those minutes. The rest was waiting for commands.

| Cause | Where it comes from |
| :--- | :--- |
| Full suites run again after every test the reviewer adds | `bug-checker.md`: write the missing test, see it fail, see it pass, *"run the full suite"*. It goes against global Guardrail 9 (*"Do not re-run passing checks on unchanged code"*) |
| The browser suite runs one test after another | `smoke.ui.ts`; 178 to 226 s per run |
| Reviewers write their own browser scripts, which hang in 30 s timeouts | No limit in the rules |
| A re-check spent 55 runs on a failing test the change does not touch | No rule for unrelated problems |
| A new reviewer reads everything again after each small repair | `verify-build` step 2: *"new sub-agents re-check"* |

**What must not get lost:** of seven recent reviews of small fixes, three found something that had to be fixed. In this one it was a real bug: one tap on a map pin started the story. It came to light because the reviewer wrote a test with real taps. The builder's test had filled the cards directly.

**A second problem, found while writing this spec:** the builder ran the browser suite by hand in parts, with name patterns, and left out 35 of 62 tests without noticing: the check that opens all 32 experiences, and three more. The reviewers' full runs had covered them, and all 62 passed on the merged code afterwards. Splitting by hand is not safe, so the suite has to do it itself.

## 2. Proposed Fix & Files Touched
For bug fixes (`plans/fixes/`, not tools), in a single build and in `bug-run`. Features, episodes and tools keep their reviews; they only get the faster test command.

| Stage | What runs |
| :--- | :--- |
| Build | Type check, build, the new test, the tests around the change |
| Verify, start | Every test, once |
| Verify, reviews | Code review and short visual review. Neither runs a full suite |
| Verify, repairs | All repairs in one go, then every test once more, then the re-check of the repair |
| Ship | As now: a merge that gives the very commit already tested is not tested again |

### 2.1 `$AGENT_HOME/agents`
1. **`skills/bug-run/agents/bug-checker.md`, stage `check-code`:**
   - It changes nothing. The exception for writing tests goes away. A missing or weak test is a finding, with what the test must do.
   - It runs no full suite. The prompt names the commit and the result of the run at the start.
   - For every automated line under `## Must-run tests` it answers: does the test do what a player does (a real tap, the real screen), or does it reach the result another way? If another way, that is a finding: Must-Fix when the skipped step is part of the bug or of the changed code, else Should-Fix.
   - One browser try for each concrete suspicion, with timeouts of at most 5 s per step. If it does not work the second time, the suspicion goes in the report as not proven.
   - A problem the change does not touch gets one line in the report and no investigation.
   - **Limits:** about 10 minutes for a review, 5 for a re-check, read from the clock (`date`) at the start and before each long command. At the limit it finishes the report. **What was not checked is listed under `## Not checked`,** never left out. An unchecked core item is `BLOCKED`, not `PASS`.
2. **`skills/verify-build/SKILL.md`:**
   - Step 1: for a bug fix, also the repo's browser suite if shipped files changed. The builder checks that the number of tests run is the whole suite.
   - Re-check with `check-ui` only if the repair changed what can be seen.
   - Step 2: the prompt gets a line `Tests: <commands, counts, commit>`. The builder writes the missing tests: each is seen to fail without the fix. All repairs in one go, then every test once more.
   - The **same** reviewer re-checks the repair, if the agent can go on with it; else a new one gets the earlier report. A repair that changes only tests is re-checked too.
3. **`skills/build/SKILL.md`, step 3 (Verify locally):** for a bug fix, the tests around the change only. The full run belongs to `/verify-build`.
4. **`skills/bug-run/agents/bug-builder.md`:** stage `build` keeps its one full run, because `bug-run` has no separate start of verify. Stage `repair` also writes the tests that the reports ask for.
   `skills/bug-run/references/ready.md`: in the preflight the reviewer no longer commits a dummy test file, because it writes no tests.
5. **`skills/check-code/SKILL.md`, area 5 (Tests):** the question "does the test do what a player does?", for every review.

### 2.2 DeepForagers
1. **`tests/ui/smoke.ui.ts`, `package.json`:** `npm run test:ui` runs three tests at once, and the update test beside them. Nothing is chosen by name, so nothing can be left out. Tried on 2026-12-24 on build output: 62 tests in 107 s.
2. **`tests/ui/depthColumnContract.ts`:** two checks read a position or an outline after a fixed 250 ms, while an animation is still running. Under load that failed twice (once at 99 % of the animation). They wait for the animation to end instead.
3. **`rules/skills/build.md`, `rules/skills/verify-build.md`, `README.md`:** say when the browser suite runs for a bug fix (at the start of verify and after the repairs), and that it is never split by hand.

### 2.3 Not in this spec
- Lighter reviews for features and episodes. Decide after the first three bug fixes.
- The visual review. It took 17 and 12 minutes and is mostly not repeated work.
- The top bar test that failed 2 of 21 runs. Cause unknown; if it fails in the trial, it is looked at on its own.

## 3. Track Checklists
### Track C — Process / Tooling
- [x] **Where it lives:** the files in 2.1 in `$AGENT_HOME/agents`, into its `main`, on a separate OK; the files in 2.2 in DeepForagers, into the day branch. `agents` goes first.
- [x] **Who runs it:** Claude and Antigravity, on both system users, through `/verify-build` and `bug-run`. No new command.
- [x] **What it can change:** skill texts, test code and one npm script. No app code. The reviewer gets fewer rights than today: it no longer commits.
- [x] **When it goes live:** not while a build, a review, a micro batch or a `bug-run` is open. First the session on `20261224-phone-view` finishes.
- [x] **Trial:**
  1. *The review:* the new `bug-checker` text reviews the phone card fix as it was before its review, `9ac2103`, in a throwaway worktree, without the old reports. **Expected:** a report in about 10 minutes (at most 15), no commit, no full suite, and the tap problem found: either the bug itself, or the finding that the card test does not tap.
  2. *The tests:* `npm run test:ui` three times in a row. **Expected:** 62 of 62 each time, each under 2 minutes 15 seconds.
  If the review misses the tap problem in both forms, the new rules are not good enough and do not go live.
- [x] **Undo:** `git revert` of the named commits in both repos. The two halves work without each other.

**After three bug fixes** under the new rules: compare minutes, findings, and what later checks still found with the numbers in section 1. Then decide whether to keep it, and whether features get it too.

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-24 | 699 of 699 |
| `$AGENT_HOME/agents`: `node --test tools/*.test.mjs` | PASS | 2026-12-24 | 261 of 261 |
| Trial (`Process / Tooling` only; replaces the browser check and `/check-ui`) | PASS (Vijay accepted: no repeat by a separate reviewer) | 2026-12-24 | `agents@1330a80`. The review, by fresh sub-agents that were not told it is a trial: phone card (`9ac2103`) 11 min, tap bug found; quick fixes (`46c1fd8`) 6 min, stuck caption found; expected at most 15 min and the tap problem. The first version of the rules missed it (Decision Log). `npm run test:ui` three times: 62 of 62 in 126, 126 and 127 s; expected under 135 s |
| Local checkpoint commit (`fix(faster-bug-fix-review): implemented`) | PASS | 2026-12-24 | `0d369c1`, `agents@1330a80` |
| `/check-code 20261223` | PASS | 2026-12-24 | Read by the builder (Opus 5.6), as the rules allow for a tool: Reviewed `0d369c1`, `agents@1330a80`; Must-Fix: 0; fixed: indentation in one test; listed: none |
| `/check-ui` | N/A — nothing shipped changed | | |

## 5. Decision Log
- 2026-12-24 · Spec · Build, verify-build and ship-build each get one job: build checks lightly, verify-build reviews in detail with rounds of fixes, ship-build runs final tests. Vijay: *"build -> should build and be very lightweight in its checks, verify-build -> detailed check-code and check-ui and multiple rounds of fixes if needed, ship-build -> some final tests for archiving and merging"*
- 2026-12-24 · Spec · The builder writes missing tests, not the reviewer. Rejected: as now, because every added test starts another full run. The price: who missed a test also writes it, so the re-check looks at it. Proposed by Claude; Vijay: *"Write the spec"*
- 2026-12-24 · Spec · The suite runs its tests side by side itself. Rejected: parts by name pattern, because 35 tests were left out that way
- 2026-12-24 · Spec · Live only for the next fix, after the running session. Vijay: *"the next fix should have your fast rules"*
- 2026-12-24 · Spec approved · Told before he approved: in `bug-run`, a missing test now uses the one repair round, so a few more bugs may end up stuck; the merge into `agents` needs its own OK. Vijay: *"Spec approved"*
- 2026-12-24 · 2a · Vijay: *"Start implementation"*
- 2026-12-24 · 2a · Three tests at once instead of four: the card test opens many pages by itself, and with four, one or two tests failed now and then. Two more checks (`depthColumnContract.ts`, `hudPanelsContract.ts`) wait for the end of an animation, or longer, instead of a fixed short time
- 2026-12-24 · 2a · Added on the way: the preflight in `ready.md`, and no second visual check after a repair that cannot be seen
- 2026-12-24 · 2a · **First trial of the review: not good enough.** 4 minutes, no commit, no full suite, two real findings (chips under the fade of a region card can still be clicked; the approved finger scroll was never tested). But it did not find the tap bug. It saw that the 32-card test "fills the card and sets its position itself", rated that only Should-Fix, called the test line `PASS`, and did not ask for real taps on all 32. By the Trial line above, the rules do not go live like this. Report: `$AGENT_HOME/scratch/claude/20261224-faster-bug-fix-review/trial-report.md`
- 2026-12-24 · 2a · **Rules sharpened after the first trial:** a test line that names a set ("all 32 cards") needs the player's real action on every one, else it is a Must-Fix; and after reading, the reviewer uses the change like a player on as many items as fit in about two minutes. Vijay, on going on at once: *"no go ahead. we have time"*
- 2026-12-24 · 2a · **Second trial, two known bugs, so that the rules are not fitted to one:**
  - *Phone card* (`9ac2103`): 11 minutes. Found the tap bug (3 of 3 on this build, 0 of 2 on the base), that the test never taps, and the sperm whale's cut-off button, which only the visual review had found before
  - *`quick-fixes-20261224`* (`46c1fd8`): 6 minutes. Found the stuck caption, the serious bug of the first review there, and a must-run test that passes without its fix. It did not report the two missing tests of the first review (M2, turning the phone; M3, the running app moves the caption along)
  - No commits, no full suites in either. Reports: `report-a.md`, `report-b.md` in `$AGENT_HOME/scratch/claude/20261224-faster-bug-fix-review/`
- 2026-12-24 · 2b · The trial is not repeated by a separate reviewer: both trials were done by fresh sub-agents that did not know it was one. Told before he agreed. Vijay: *"Yes, make it live"*
