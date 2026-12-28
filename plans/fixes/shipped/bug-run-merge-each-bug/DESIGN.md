# Fix Spec: A bug run merges each fixed bug at once (`bug-run-merge-each-bug`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-27 | Vijay: *"Spec approved"*, to *"Is the bug-run-merge-each-bug spec approved?"* |
| 2a — Build & Polish | Complete | 2026-12-28 | Built in worktrees on `20261228-bug-run-merge-each-bug` (DeepForagers & `agents`) |
| 2b — Checkpoint & Review | Complete (PASS) | 2026-12-28 | Commit (`fix(bug-run-merge-each-bug): implemented`): `4f5ecd49`, `agents@a29d357`; final reviewed `c07a636a`, `agents@a2b290d` (Claude re-check 2 `PASS`, S10 listed) |
| Archived | Implemented | 2026-12-28 | `agents` `main` fast-forwarded to `a2b290d` (287/287 live tests pass); moved to `plans/fixes/shipped/bug-run-merge-each-bug/` and merged into `20261228` |

- **Track:** `Process / Tooling`
- **Source:** Vijay, 2026-12-27: *"we will for each bug, create a branch, fix the bug, verify the bug, and just directly merge it back to the daily-feature branch. Only difference is that this process is automatic and does not wait for any user input"*
- **Takes in:** `taken-out-card-loses-notes` (2.8)
- **Order:** after `bug-run-worktree-folder` and `small-process-fixes`. Not at the same time as `model-roles` or `faster-check-daily`, which change the same files

`--fix` is today's `--ready` (`small-process-fixes`). `<day>-feature` is the collecting branch, which Vijay calls `daily_feature`.

## 1. Problem & Root Cause
A bug run collects its fixes on a branch of its own, and `--merge` moves them on as a second command. That made sense while `--merge` reviewed the run. Since 2026-12-27 the review is in `/check-daily`, and what is left is bookkeeping:
- **A finished run waits for a person.** At night nobody types `--merge`.
- **A run that is cut off holds back its finished fixes.**
- **The merge itself can fail:** the first real one stopped on an old test, with five good fixes behind it.
- **`/check-daily` takes a wrong fix out by itself.** That fails as soon as a later commit touches the same files, and on 2026-12-27 it took out a fix mainly for a problem that players cannot see.

**Two weak spots in how a bug is proven:**
- The card describes its test only in words. The builder writes the test and the fix, so nobody else has seen the test fail.
- An outdated card shows up only at night. `brine-pool-small-screen-labels` got stuck on 2026-12-27 because the app no longer matched its card.

## 2. Proposed Fix & Files Touched

### 2.1 The flow
| Step | Who | What |
| :--- | :--- | :--- |
| `--qualify`, `--prepare` | Vijay and an agent | The fix is agreed, and the proof of the bug is written (2.2) |
| `--fix` | an agent, alone | For each bug: branch, prove, fix, test, merge into `<day>-feature`. Or mark it as stuck, and go on |
| `/check-daily` | an agent, alone | Checks everything on `<day>-feature` together, and brings it into the day branch (2.7) |
| the next day | Vijay and an agent | Look at the stuck bugs and what was left over |

`--merge` goes away.

### 2.2 The proof is written while preparing (Vijay's idea)
**No bug becomes Ready without a proof** that was seen to fail on today's app:

| Kind | When | What is stored |
| :--- | :--- | :--- |
| **Unit test** | whenever the bug can be shown that way | The test's code |
| **Browser test** | only if a unit test cannot show it | The test's code |
| **Picture** | only how it looks, and no test can tell | A "before" picture with its steps, screen size and moment |

**The test question.** Every bug gets it once, in `--qualify` or in `--prepare`, before it can become Ready, so that neither Vijay nor the agent forgets the test: *"Which test shows that this is broken?"* The agent always brings a suggestion in plain words, such as *"a new unit test: the label stays inside the screen at 390×844"*. If it suggests only a picture, it says why no test can tell. Vijay says OK or names something else. It is one line per bug in the list or summary that he approves anyway, never a message of its own.

**Who makes the proof:**

| | When the question comes | Who makes the proof, and when |
| :--- | :--- | :--- |
| **`--qualify`, a simple fix** (hide, move, shrink, his own words) | In the agreed list | `--qualify`, right after his OK to that list. Vijay does not have to wait for it. Then the card is Ready |
| **`--qualify`, *fix properly*** | Not yet. The card only notes the kind that is probably needed | `--prepare` |
| **`--prepare`** | In the summary, with the proof already made | `--prepare`, before it asks. If Vijay wants another test, it makes that one before the bug is Ready |

- **If `--qualify` cannot show a simple bug** the way that was agreed, its card stays New (`Exploring`), with what was tried. The report at the end names it, and `--prepare` takes it from there. The other cards are not held up. A dropped bug costs no test, because the proofs come after the OK.
- **Where the code is:** in `plans/fixes/<id>/proof.txt`, with the test file it belongs in named on the first line. Not in `tests/`: a test that fails on purpose would turn the day branch red.
- **It is tried out in a scratch copy** and must fail **because of the bug**, not because of a typo. The card gets a line `- **Proof:** <kind>, fails at <commit>: <what it says>`.
- **If `--prepare` cannot show the bug,** it is not prepared. The usual reasons are that it is gone already or that the card is wrong.
- **In `--prepare`, his line also says what the proof shows:** *"Proof: a new unit test; today the label ends 14 px below the screen."* Approving the bug approves the proof; in `--qualify`, his OK to the list approves the test that is named there. If `proof.txt` changes afterwards, the bug needs approval again, as with the card.
- **The builder uses the proof as it is.** It may add imports. If it thinks the proof is wrong, the bug is stuck: whoever fixes the bug does not change what counts as fixed.
- **Bugs that are Ready already** when this goes live have no proof. `--fix` skips them and names `--prepare`.

### 2.3 One bug in `--fix`
1. **Branch** `<run>-<id>` from the newest `<day>-feature`, so that bug 3 is built on top of 1 and 2.
2. **Prove it:** put the proof in place and see it fail. If it passes, the bug is stuck: *"no longer there"*.
3. **Fix it, with two tries at most.** The first try is the fix. If it does not hold, the same builder gets one more, because it knows what it just tried. A typo or a red test while still working is not a try; a try ends when the builder thinks that it is done and checks it. (Today: one fix and two repairs.)
4. **A try holds if** the proof passes and is in the exhaustive group (2.4), typecheck, build and all unit tests are green, and the pictures on a phone, a sideways phone and a desktop show nothing new that is wrong.
5. **Get ready to merge,** still on the bug's branch: bring in `<day>-feature` if it has moved, archive the card (`waits for /check-daily`), then typecheck, build and all unit tests. A conflict or a red test here: stuck.
6. **Merge** with `do merge`: one merge commit per bug. The script refuses if `<day>-feature` has moved since the tests, so nothing untested gets in. Then the bug's branch is deleted with `git branch -d`.
7. **The next bug,** whatever became of this one.

**The run stops only if** no bug could work: `<day>-feature` is broken before the run begins, a tool is gone, or somebody else's unfinished work is in the folder of `<day>-feature` for more than 10 minutes. `--fix` then goes on where it stopped, and first merges a fix that was only waiting for that.

### 2.4 Two groups of tests: essential and exhaustive (Vijay's idea)
One permanent test per fix would soon swamp the suite that runs every day. So there are two groups:

| | Essential | Exhaustive |
| :--- | :--- | :--- |
| **What** | What must never break | Every test we have: the essential ones, and those written for single bugs |
| **Where** | `tests/`, as today | The additional ones in `tests/exhaustive/`, browser tests in `tests/exhaustive/ui/` |
| **When** | Every build, bug run and `/check-daily`, as today | Once a week, in `/check-app-health` |
| **Red** | Stops the merge, as today | Stops nothing, and is settled in the weekly check |

**The way of a bug's test:**
1. `--qualify` or `--prepare` writes it as `proof.txt`, and the bug run proves the fix with it.
2. In the fix's own commit it moves into `tests/exhaustive/`, and `proof.txt` goes away. A picture stays with the card.
3. `/check-daily` runs the new exhaustive tests of the day once more, on all fixes together. A red one there is a finding like any other (2.7).
4. **The first time it catches a real bug again, it moves into the essential group,** together with the fix of that bug. Its card says so.

**The weekly check settles each red exhaustive test:**
- **The app is wrong:** a bug, with this test as its proof.
- **We changed the app on purpose:** the test is corrected, or deleted if it no longer has a point.
- **Not clear:** a row on the findings list, for Vijay.

Without this rule, tests for things we moved on purpose would stay red until nobody looks any more.

- **New commands in DeepForagers:** `npm run test:exhaustive` runs everything, and with a file name just that one test. The additional tests are compiled by a configuration of their own, so that an outdated one cannot break the daily build.
- **No complaint about it later:** a fix whose test is in the exhaustive group is not missing a test. The builder adds no other permanent one. Essential tests that the fix makes wrong are still corrected.
- **Today's tests all stay essential.** Sorting them is a separate talk with Vijay, planned for the week of 2026-12-28.

### 2.5 A stuck bug
- **Kept:** its branch with everything on it, its log and its pictures.
- **On its card:** `- **Stuck:** <date>, <why>: <what was tried, what was seen, the likely cause> (<log>)`. `<why>` is one of `card outdated`, `proof wrong`, `fix did not work`, `broke something else`, `merge`, `no result`. A later `--analysis` could count these.
- **Bugs that depend on it** are skipped, with that reason.
- **The next day:** `--prepare <n>` reads the card and the log, and settles with Vijay what should be different. There is no automatic new try.

### 2.6 How many, and the end of a run
- **`--fix`** takes the five most important ready bugs. **`--fix --up-to 15`**, or up to 15 numbers, is for a critical night. Most important first; a bug that another one needs comes before it. At about 12 minutes per bug, 15 take about three hours: from 22:00 to about 1:00.
- **One hour at most per bug,** no longer two. The longest so far took 15 minutes, and one that hangs should not cost a critical night.
- **At the end,** in one commit into the day branch: the `Stuck` lines, and everything else the builders noticed as rows on the findings list. So `--qualify` and `--prepare` see them right away. If the day branch is busy, the commit stays on its branch, and the report says so.
- **Then** the always-on server is updated once, and the worktree is removed. The report says *"4 fixed, on `<day>-feature`. 1 stuck."* The next step is `/check-daily`.
- **Nothing to throw away:** a run no longer has a branch with fixes. **`--discard [n]`** now only tidies: it lists the kept branches and logs of stuck bugs that were fixed or closed since (or of bug `n`), and prints the command that deletes them. Only Vijay runs it.
- **`--merge`** prints one line: *"No longer needed: each fix is merged at once."*
- **A repo without `rules/skills/check-daily.md`** has no `<day>-feature` and no check afterwards. There `--fix` refuses and says why. Today only DeepForagers uses bug runs.

### 2.7 `/check-daily`: nothing is taken out by itself
The reviewer looks at all fixes together, as today. What it finds becomes one of two things:

| | Meaning | What happens |
| :--- | :--- | :--- |
| **Critical** | A fix made the app worse: players cannot read, reach or use something that worked before (`blocked`, reached by *opening* or by *using a feature*, in `player-impact.md`), or a test is red. Not sure: critical | **`<day>-feature` waits,** features included |
| **Leftover** | Everything else, also *"the bug is only half gone"* | It goes in, and the leftover is a new bug |

- **Each of them gets a card** that `--prepare` can start from: what a player sees with a picture, the steps the way a player does them, which fix caused it and its commit, the likely cause, and what worked before. Status `Exploring`. The cards go straight into the day branch, so that they are on the list.
- **The report ends with one line per fix:** `Night: all good, <id>`, or `Night: holds, <id>, <new card>`. A fix that was not checked holds too, as today.
- **How a hold ends,** Vijay decides:
  - **Repair it:** `--prepare` and `--fix` with the new card. `/check-daily` then checks only the repair; the fixes and features that passed are not reviewed again. All tests run, and everything goes in.
  - **Let it in:** `night accept`, with his words, as for features today.
  - **Take it out:** `night revert-fix`, now only when he says so.

### 2.8 A fix that is taken out keeps its notes
From `taken-out-card-loses-notes`: `night revert-fix` puts back the card's current text and not the one from before the build, sets its rows back to `Pending`, and then adds `Rejected`.

### 2.9 Files
**`agents` repo:**
- `tools/bug-run.mjs`, `tools/night.mjs`, `tools/bug-list.mjs`, `tools/project-summary.mjs`, `tools/daily.mjs`, with their tests. The code for checking, merging and undoing a whole run goes away.
- `skills/bug-run/`: `SKILL.md`, `agents/bug-builder.md`, and in `references/` `fix.md`, `qualify.md`, `prepare.md`, `check.md`; `finish.md` shrinks to `--discard`.
- `skills/check-daily/SKILL.md`, `skills/prepare-daily/SKILL.md`, `skills/ship-build/SKILL.md`, `skills/ideate/references/fix-feature-spec.md`, and for 2.4 `skills/check-code/SKILL.md` and `skills/check-app-health/SKILL.md`.
- **Global `AGENTS.md`, Guardrails 2 and 3:** Vijay's approval of a bug covers its fix, its archiving and its merge into `<day>-feature`, by the agent that built it, without another question. Never into `main`, and never a push. *"Taking any wrong fix out"* goes away there.

**DeepForagers:** `rules/skills/check-daily.md`, `plans/fixes/FIX_TEMPLATE.md` (the `Proof:` line), `package.json` with the configuration for the exhaustive tests, `rules/skills/verify-build.md` and `README.md` (the two groups), and this spec.

**Not in here:** `--analysis`; several bugs at the same time; faster runs; one command for qualify, prepare and fix; sorting today's tests; single fixes built with `/build`; micro cards.

**Merging** into the `agents` repo's `main` needs a separate OK that names it, and no bug run, `/check-daily` or `/wrap-daily` may be open. So no old run has to be carried over.

## 3. Track Checklists
Tracks A and B: `N/A — tool only`.

### Track C — Process / Tooling
- [x] **Where it lives:** `agents` repo, into its `main`; the DeepForagers files into the day branch.
- [x] **Who runs it:** Claude and Antigravity, by hand: `bug-run` and `/check-daily`. No new timer.
- [x] **What it can change:** new is that `--fix` merges into `<day>-feature` by itself. It deletes only branches that are merged. It writes cards and findings rows into the day branch, as `--prepare` does today. Never `main`, a push, or a forced deletion.
- [x] **Trial:** §4.
- [x] **Undo:** revert the commits in the `agents` repo, while no run is open. Fixes that were merged stay; each has a merge commit of its own.

## 4. Trial
With the scripts and skills from the build's worktree, in a throwaway clone of DeepForagers in `$AGENT_HOME/scratch/`, never the real one. Cases 1 to 3 are one real run with sub-agents. The others use made-up commits, and are tests in `bug-run.test.mjs` and `night.test.mjs` too.

| # | Case | Expected |
| :-- | :--- | :--- |
| 1 | `--prepare` for two real small bugs, and for `brine-pool-small-screen-labels` as its card was on 2026-12-27 | Two proofs that fail because of the bug. The third is not prepared as it stands: the clipped cards on medium phones cannot be shown |
| 1b | `--qualify` with four findings: a simple fix that a unit test can show, a simple fix for a bug that is gone, one *fix properly*, one *drop* | The agreed list has a test suggestion for the two simple ones. After the OK: the first is Ready, with a proof that fails; the second is New, with what was tried; the third is New with only the kind of proof; no card and no test for the fourth. `--fix` offers only the first |
| 2 | `--fix` with three bugs: the two from case 1, and one whose proof can never pass | Two merge commits on `<day>-feature`; the third is stuck after two tries, with branch, log and `Stuck` line. No question in between |
| 3 | After case 2: `npm test` on `<day>-feature` and on the day branch | Green on both |
| 4 | The session ends in the middle of bug 2, and right after its merge | Bug 1 is on `<day>-feature` each time; `--fix` goes on, and merges nothing twice |
| 5 | `<day>-feature` moves while a bug is built: once without a conflict, once with one | Brought in and tested again, then merged; stuck with `merge` |
| 6 | Unfinished work of somebody else in the folder of `<day>-feature` | Waits 10 minutes, then stops; the other work is untouched; the next `--fix` merges the waiting fix first |
| 7 | The proof passes before the fix; a builder changes the proof | Stuck; the script refuses the result |
| 7b | After case 2: `npm test`, then `npm run test:exhaustive` | The new tests are in `tests/exhaustive/` and run only with the second command. No `proof.txt` is left beside a fixed card |
| 7c | An exhaustive test that no longer compiles | `npm run build && npm test` stay green; the weekly run names it |
| 8 | `--fix`, `--fix --up-to 15` with 17 ready bugs, and with 16 numbers | 5; 15; refused |
| 9 | `/check-daily` with one leftover and nothing else | A new card; everything goes into the day branch |
| 10 | `/check-daily` with one critical problem, then its repair | Nothing goes in and nothing is taken out. The card is on the day branch, and `--prepare` takes it. After the repair only the repair is reviewed, and everything goes in |
| 11 | `night revert-fix` for a card with a `Found` line and 70 lines written while archiving | The open card still has all of it. Fails today |
| 12 | Clone of the real `20261228-feature` holding the four old waiting fixes (`dvm-isolume-label-clamped`, `dvm-echo-over-status-card`, `shortcuts-popover-focus-return`, `app-above-phone-bar`) with no `proof.txt`: `night status`, permit refusals, `night start` + `fixes-next`, `Night: holds` on `app-above-phone-bar`, `night clear` refusal, `night accept` + `mark-fixes-pass` + `clear` | All four are checked without `proof.txt`, permit-gated commands refuse without a permit, `holds` blocks `clear`, and `accept` + `mark-fixes-pass` + `clear` brings them in |

**After going live:** Vijay is there for the first real run, with two or three bugs and the `/check-daily` after it.

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 5. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| Tests of the `agents` repo; `npm run typecheck && npm run build && npm test` | PASS | 2026-12-28 | `agents`: **287/287** (`bug-run.test.mjs` 48/48, `bug-run-merge-each-bug.test.mjs` 18/18, `night.test.mjs` 46/46, `permit.test.mjs` 5/5, `bug-list.test.mjs` 64/64, `project-summary.test.mjs` 106/106). DeepForagers: `typecheck` + `build` + `npm test` (**852/852**) + `npm run test:exhaustive` green |
| Trial (§4) | Builder: matched (Case 2 commands only; accepted by Vijay) | 2026-12-28 | Automated Cases 4–11 + M6–M12/S5–S9 tests in `tools/bug-run-merge-each-bug.test.mjs` (18/18 pass, `agents@a2b290d`). **Cases 1 & 1b** (`trial-live`, log `trial-live-logs/trials-1-1b.md`): `shortcuts-popover-focus-return` (`d7b4e828`) & `dvm-isolume-label-clamped` (`9dc20509`) Ready with failing `proof.txt`; `brine-pool-small-screen-labels` (`07abf41a`) left `Exploring`; Case 1b `trial-1b-simple` (`0ef07d50`) Ready, `trial-1b-gone` (`4b9171f5`) & `trial-1b-proper` (`b8fadaa8`, `360a393d`) `Exploring`, F4 dropped (`31729a31`). **Cases 2, 3 & 7b rerun** (`trial-live-2`, log `trial-live-logs/trials-2-3-rerun.md`; first run `trials-2-3.md` corrected to `SUPERSEDED — FAIL` because `20261228-feature` was 850/852): **Case 2 tested the commands only** — the two fixes were reused from the first trial (`dvm.ts` and `keyboard.ts` are identical), the stuck bug's two tries ran the same proof twice, and no after-pictures were taken. Vijay accepts Case 2 without sub-agents; the first real `bug-run --fix`, in the daytime with Vijay, covers the sub-agent part. Commands verified: `dvm-isolume-label-clamped` (`548eb1d2`, archive `5610153c`, pre-merge **852/852**, merged `f3e3c1d`, branch deleted); `shortcuts-popover-focus-return` (`468bbcb6`, archive `3b57e257`, pre-merge **852/852**, merged `9b5618a`, branch deleted); `trial-2-impossible` (`stuck` `proof wrong` → `notes` → `do mark` `1b38bbf5` → `do close merged`, empty run branch deleted, stuck branch `20261228-bugs-1-trial-2-impossible` kept). Case 3 passed **852/852** on both `20261228-feature` (`9b5618a1`) and `20261228` (`1b38bbf5`); Case 7b passed (`2/2`, `1/1`, no leftover `proof.txt` or open folder). **Case 7c / M9** & **Case 12** (clone of real `20261228-feature`, 4 waiting fixes without `proof.txt`, all `permit.mjs` guards enforced) passed |
| Local checkpoint commit (`fix(bug-run-merge-each-bug): implemented`) | PASS | 2026-12-28 | DeepForagers `4f5ecd49` (fix `9d5e860b`), `agents` `a29d357` (fix `92caf0b`); clean trees before review and re-check |
| `/check-code 20261228` | PASS | 2026-12-28 | By Antigravity (sub-agent, Gemini Neon (Medium)). Reviewed `4f5ecd49`, `agents@a29d357`, fixes verified at `9d5e860b`, `agents@92caf0b`; fixed: M1, M2, M3, M4, M5, S1, S2, S3, S4, N1; listed: S5 (dead legacy whole-run exports in `tools/bug-run.mjs`) |
| `/check-code --review-only 20261228` | FAIL | 2026-12-28 | By Claude. Reviewed `a25bd64d`, `agents@92caf0b`; Must-Fix: 6 (`M6–M11`); Should-Fix: `S5–S9`; Nice-to-have: `N2–N3`. All addressed in follow-up commits below |
| `/check-code 20261228` (re-check) | PASS | 2026-12-28 | By Antigravity (sub-agent, Gemini Neon (Medium)). Reviewed `a25bd64d`, `agents@92caf0b`, fixes verified at `dfc90335`, `agents@6d0b09e`; fixed: M6, M7, M8, M9, M10, M11, S5, S6, S7, S8, S9, N2, N3; listed: none |
| `/check-code --review-only 20261228` (re-check) | PASS AFTER FIXES | 2026-12-28 | By Claude. Reviewed `395565d3`, `agents@6d0b09e`; fixed: M6, M7, M9, S5–S9, N2, N3; open: M8 (1/2), M10 (1/2), M11 (1/2), M12 (new); rerun Cases 2 & 3 required |
| `/check-code 20261228` (re-check 2) | PASS | 2026-12-28 | By Antigravity (sub-agent, Gemini Neon (Medium)). Re-checked M8, M10, M11, M12 + rerun of Trial Cases 2, 3, 7b; fixes verified at `395565d3`, `agents@a2b290d` (287/287 `agents` tests pass); fixed: M8, M10, M11, M12; listed: none |
| `/check-code --review-only 20261228` (re-check 2) | PASS | 2026-12-28 | By Claude. Reviewed `c07a636a`, `agents@a2b290d`; fixed: M8, M10, M11, M12; no Must-Fix open; Vijay accepts Trial Case 2 without sub-agents (commands only; first real `bug-run --fix` with Vijay covers sub-agents); listed: S10 (`plans/fixes/findings/20261228-bug-run-merge-each-bug/findings.md`) |
| `/check-ui` | N/A — nothing shipped changed | | |

## 6. Decision Log
**Settled with Vijay, 2026-12-27:**
- Each fixed bug is merged into `<day>-feature` at once, with no separate `--merge`. Rejected: a branch per run, because it only made sense with a review in `--merge`.
- A bug that fails is marked, and the run goes on: *"we just mark it and move on. It is the job of the user and agent the next day"*. Rejected: stopping the run after two stuck bugs out of five (Claude's proposal).
- Two tries: *"we can even say it can try twice and then it can give up"*.
- The proof is written while preparing: *"if a new test is needed to verify the bug and if so, write the test as part of the bug card preparation"*.
- Most of these tests are temporary: *"if we were to write tests for every fix, it can quickly explode the number of tests we have"*.
- Two groups: *"essential group is what we do during our normal feature validation process and check-daily loops. exhaustive group is a comprehensive set of all tests we created. If a test from that is repeatedly needed, we will move it to the essential group"*. Red exhaustive tests are settled weekly, and a test moves at its first real catch: *"Yes, put it in"*. Rejected: storing the test's code with the card, because a test that nobody runs goes stale.
- Nothing is taken out automatically. Leftovers become new bugs; a critical one holds `<day>-feature` and leaves a card for `--prepare`.
- Normally 5 bugs, about 15 on a critical night, most important first. Failure logs are kept.

**Claude's proposals, confirmed with *"Spec approved"*, 2026-12-27:**
- Two tries by the same builder, not a new one for the second try.
- For *fix properly*, `--qualify` only names the kind of proof and `--prepare` writes it. (Until 2026-12-28 this was so for every bug.)
- What counts as critical (2.7), and that *not sure* counts as critical.
- One hour per bug instead of two.
- `--discard` only tidies up what stuck bugs left behind.

**Added after the approval, 2026-12-28:**
- `--qualify` makes the proof for simple fixes, after the OK to the agreed list. Before, the spec left a gap: such a bug would have been Ready without a proof, and `--fix` would have skipped it. Vijay: *"yes"*, to *"Shall I add the proof for simple fixes to the `bug-run-merge-each-bug` spec?"*
- The test question, his idea: *"we can setup a question in qualify or prepare for tests. that will be a good reminder for both of us to create test for that failed feature"*. It is in both, as one line per bug in what he approves anyway. Rejected: a separate message for each bug, because that makes a long list tiring.
- **2026-12-28 (build):** Added Trial Case 12 to §4 to verify that tonight's `/check-daily` can still check, hold, and bring in the four old waiting fixes on `20261228-feature` (`dvm-isolume-label-clamped`, `dvm-echo-over-status-card`, `shortcuts-popover-focus-return`, `app-above-phone-bar`) that have no `proof.txt`, while keeping all `permit.mjs` guards intact.
