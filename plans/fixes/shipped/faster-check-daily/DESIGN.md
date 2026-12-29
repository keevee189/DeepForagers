# Fix Spec: The reviews in `/check-daily` stop repeating what is tested already (`faster-check-daily`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-27 | Vijay: *"spec approved"*, to *"Is the spec approved, with both trial reviews?"* |
| 2a — Build & Polish | PASS (Phase 1) | 2026-12-28 | Phase 1 implemented and trialed in worktrees (`faster-check-daily`); Case 2 failed round 1, tightened pill-by-pill clearance rule in `check-feature/SKILL.md`, Case 2 round 2 passed (5:40, caught M2 + M1) |
| 2b — Checkpoint & Review | PASS (Phase 1) | 2026-12-28 | Checkpoints `db382ead`, `agents@2e7ef35`; review fixes verified at `agents@300afc7` · built by Gemini Helium (Medium) · reviewed by Antigravity (Gemini Neon (Medium)) |
| Archived | Implemented (Phase 1) | 2026-12-28 | Vijay: *"Ok for both. Go ahead."* |

- **Track:** `Process / Tooling`
- **Source:** Vijay, 2026-12-27, after the first real `/check-daily`: *"this took about 12% of the weekly compute budget. too high in my opinion."*, *"why did the small feature take more time?"*, *"write the whole thing as s spec check-daily performance improvements"*

## 1. Problem & Root Cause
The first real `/check-daily` (2026-12-26, Antigravity, two features) took 42:45 minutes and about 12 % of the weekly budget. All tests took 3:18 of that; **the two reviews took 37:59, 89 %.** The feature with three keys took longer than the one with five stories:

| Review | `low-seabeds` | `atlas-view-shortcuts` |
| :--- | --: | --: |
| Before the reviewer's clock started | 0:57 | 2:11 |
| Trying out the app | 4:04 | **7:50** |
| Everything else on its clock | 9:43 | 6:45 |
| After its clock ended | 2:52 | 3:37 |
| **In all** | **17:36** | **20:23** |

**Causes, found in the reports and in the files the reviewers left behind:**
1. **The same thing was checked three times:** by the feature's automatic browser test, by the builder's `/check-ui` (12 tests), and by the review (10 tests, nearly the same list). The rule lets a reviewer count the builder's pictures, but not a `PASS`; for keys and clicks there is little to look at, so it does everything again.
2. **Own programs instead of our tool:** for the shortcuts the reviewer wrote three programs, about 75 KB. For `low-seabeds` it used `shots.mjs` and had its first pictures after about 35 seconds.
3. **No rule on where to look.** `/check-ui` looks only where the change can have an effect. `/check-feature` has only an upper limit (about 40 pictures) and *"try to break it"* in every mode. Three keys were tested on six screen sizes.
4. **`low-seabeds` had no `results.md`,** so nothing of the builder's counted.
5. **Much to read:** if a reviewer reads all that its skill points to, about 18,000 words for the shortcuts and 25,000 for `low-seabeds`, before any code. Every later step carries that text along.
6. **The next step is only in a file.** `/check-daily` ends in the chat with two lines and a link; the commands for the other agent are in the night report.

**Done already, live since 2026-12-27 (`agents@8bb6acf`):** reviewers run on Opus (Medium) and Neon (Medium), and each report names its model.

## 2. Proposed Fix & Files Touched
Two phases, each built, tried out and made live by itself. **Phase 2 starts only after Phase 1 has been measured** in one real `/check-daily`.

### Phase 1: less repeating

**2.1 What an automatic test covers is sampled, not repeated** (`/check-feature`)
- As today, the reviewer first writes its own test list from the spec, without looking at code or results.
- **Then it reads the feature's own automatic tests,** those that `/check-features` or `/check-daily` ran on this commit. This is the one exception to *code-blind* in Phase 1: tests only, never the app's code, and only once its own list stands.
- Each point on its list that a passed test really checks is marked `covered by <test>`. A test that is weak or checks something else covers nothing, and is a finding.
- **Of the covered points it tries 10 % by hand, at least one:** the riskiest, and it says why. The automatic tests themselves are not run again.

**2.2 The builder's `PASS` is sampled too** (`/check-feature`)
- Pictures count as today: the reviewer looks at them itself.
- A `PASS` in `results.md` with nothing to look at, on a version that still counts: 10 % by hand, **at least two,** the riskiest. The others are marked `builder's PASS, not repeated`.
- **If a sample fails,** nothing in that area counts any more: the reviewer tests all of it itself.
- The report's summary says for each row: tried, covered, or not repeated. Never just `PASS` for something it did not try.

**2.3 `/check-ui` never ends without `results.md`** (`/check-ui`, `/verify-build`)
- The file belongs to the end of `/check-ui`, also with `--short` and after a re-check.
- Before `/verify-build` records `2b PASS`, it checks that the file is there and names the reviewed commit. Missing: it is written first, from the check's own report. `N/A — nothing shipped changed` needs none.

**2.4 Surface area** (`/check-feature`)
- Before its test list, the reviewer writes 3 to 6 lines: **what this change can affect** (screens, stories, controls), and what it can't. It starts from the spec's *What this change can break* and the list of changed files, and may add to it.
- It tests only there. *Try to break it* (Back, turning, fast taps) too: only what this change can affect.
- **Screens:** desktop and phone. Others only if the layout there can change. A screen whose layout the change touches is taken for **every** affected story, or named as `unchecked`.
- **Other stories:** two, one picture each, only if shared drawing or story code was changed.
- The limit of 40 pictures stays. If something looks wrong, the reviewer may go further there.

**2.5 `shots.mjs` first** (`/check-feature`, `/check-ui`, `tools/shots.mjs`)
- Keys, clicks, typing, turning and checks go through `shots.mjs --batch`. A program of its own only for what the tool can't do, and the report says what that was, in one line.
- **Two additions to the tool,** both missing for the shortcuts:
  - `hover <selector|x,y>`: rest the mouse there
  - `expect css <selector>` and `expect not css <selector>`: is a visible element there that matches? With it one can check which button is active (`#btn-view-depth.active`) or has the focus (`#btn-view-depth:focus`)
- Keys with Ctrl or Alt work already (`key Control+d`), but its help does not say so. It will.

**2.6 The next commands, in the chat** (`/check-daily`)
At the end of its last message, and in the night report, one block for each feature with something wrong, ready to copy:
> **For Claude, who built it:** `low-seabeds`, 2 serious findings, 1 smaller
> `/verify-build --answer plans/code_reviews/20261227_low-seabeds_feature_check/report.md`
> **After that, in Antigravity:**
> `/check-feature --sign-off plans/code_reviews/20261227_low-seabeds_feature_check/report.md`

A failed test gets a block too: which test, what players can't do, and which agent repairs it. Everything good: no block.

**2.6b No second round after a sign-off** (`/check-daily`, *In the morning, if a feature was wrong*)
Step 3 there says *"`/check-daily` again"*. Instead, once the reviewer has signed off, the builder's agent asks the user **whether to finish `/check-daily` for this feature** (all tests, then the merge into the day branch). Without the user's yes to that exact question, nothing is merged. With it, the builder's agent obtains a merge-only `user-starts-daily` permit (`night start --only merge --agent <claude|antigravity> --words "<the user's yes>"`) and finishes without a new review:
1. Merge the `-fixes` branch into the collecting branch, then run `worktree collect` so any newer day-branch commits are taken in before testing. On a conflict, stop (`night end`).
2. All tests there: typecheck, build, all unit tests and the whole browser suite. A failure stops it (and `night end` closes the permit).
3. If waiting bug fixes passed in the day's report, run `night mark-fixes-pass --report plans/code_reviews/<YYYYMMDD>_fixes_check/report.md` before `night clear`.
4. `night clear`. If it refuses, for example because another feature is not checked yet, nothing is merged (`night end` closes the permit) and `/check-daily` is still needed.
5. The day branch by fast-forward to exactly that commit, `worktree remove` of the collecting branch, and `night report` (keeping any earlier report text for the same date below; this also ends the permit) with the line ``All tests passed at `<sha>` ``.

The user's yes to that exact question is what goes into `--words` (never an earlier *"it's signed off"* alone). It never covers `main` or a push. The block of 2.6 says it in one line: *"After the sign-off, ask to finish `/check-daily` for this feature (no second review)."*

### Phase 2: less to read
**2.7 One short page for the reviewer:** `skills/check-feature/references/reviewer.md`, at most 2,500 words, with everything a reviewer started by `/check-features` or `/check-daily` needs. It replaces, for that reviewer, `check-feature/SKILL.md` and the parts of `check-ui` and `check-code` that it points to: about 11,000 words today. The prompt names this page instead.
- **One source for each rule:** what the page holds is taken out of `check-feature/SKILL.md`, which then points to it. No copy, else the two drift apart.
- Standards: only those that the change touches, as today.

**2.8 One command for the start:** `check-features.mjs brief <id>` prints the page, the spec, the requirements' sources and the list of the feature's commits and files at once, instead of about ten steps. **Only if** the measurement after Phase 1 still shows more than a minute before the reviewer's clock starts.

### 2.9 Files (agents repo)
| Phase | File | What |
| :-- | :--- | :--- |
| 1 | `skills/check-feature/SKILL.md` | 2.1, 2.2, 2.4, 2.5, M1 sign-off line |
| 1 | `skills/check-features/SKILL.md` | the prompt: names of the feature's own tests; limits as in 2.4 |
| 1 | `skills/check-ui/SKILL.md`, `skills/verify-build/SKILL.md` | 2.3, 2.5, M1 collecting-branch handoff (`verify-build`), N1 example |
| 1 | `skills/check-daily/SKILL.md`, `skills/prepare-daily/SKILL.md` | 2.6, 2.6b (`--only merge`, `worktree collect`, `mark-fixes-pass`), M1 (`prepare-daily`), N3, N4 |
| 1 | `tools/shots.mjs` with tests | 2.5, N2 (reject bare `expect [not] css\|url`) |
| 2 | `skills/check-feature/references/reviewer.md`, `skills/check-feature/SKILL.md`, `skills/check-features/SKILL.md` | 2.7 |
| 2 | `tools/check-features.mjs` with tests | 2.8, if needed |

DeepForagers: only this spec.

**Not at the same time as** `feature-link` and `sound-smoothness-report`: they may change the same skills. One after another.
**Out of scope:** the reviewers' model (done), faster automatic tests, the graphics chip, reviewing two features at once, dropping the second review for small features.

## 3. Track Checklists
Tracks A and B: `N/A — process only`.

### Track C — Process / Tooling
- [x] **Where it lives:** agents repo, branch `<YYYYMMDD>-faster-check-daily`, into its `main` on a separate OK that names the repo, once for each phase; this spec in DeepForagers, into the day branch.
- [x] **Who runs it:** Claude and Antigravity, whenever they review a feature: `/check-daily`, `/check-features`, `/check-feature`, `/check-ui`.
- [x] **What it can change:** nothing new. Reviews still only report. `shots.mjs` writes pictures as before.
- [x] **Trial:** §4.
- [x] **Undo:** `git revert` the commits of the phase in the agents repo.

## 4. Trial
**The question is not only *faster*, but *does it still find what matters*.** So the trial repeats the two reviews of 2026-12-26 with the new rules, on the version they had then (`acbfec6`), each in a throwaway copy without the old reports. The reviewer is new, on Medium, and is not told what was found. **Both reviews run in Antigravity:** Claude built both features, and only so can time and budget be compared.

| # | Case | Expected |
| :-- | :--- | :--- |
| 1 | `atlas-view-shortcuts` | At most **12 minutes** in all (was 20:23); no program of its own, or one with its reason; desktop and phone only, except the sideways phone, whose list the feature changed |
| 2 | `low-seabeds` | **Finds the X-Ray labels on the shrimp and the snail** (M2), on desktop with the Story Panel open and on a sideways phone, **although the builder's list says `PASS` for them:** that copy gets a `results.md` with the builder's results for `acbfec6`, *X-Ray labels clear of the animals: PASS* among them. Without it the reviewer would test everything itself, and 2.2 would not be tried. Not longer than 17:36 |
| 3 | A weak test, in the same review as case 1: in that copy the browser test no longer checks `D` | The reviewer notices it, and tries `D` by hand |
| 4 | `results.md` taken away | `/verify-build` does not record `2b PASS` before it is there |
| 5 | `shots.mjs` with `hover`, `expect css` and `key Control+d` on the Atlas | Right results; a wrong expectation says `WRONG`, with a picture |
| 6 | End of `/check-daily` with one wrong feature, on a copy | The block of 2.6, and its commands work as printed |
| 7 | The same copy after the sign-off | The builder's agent runs all tests and merges both features into the day branch, without a second `/check-daily` (2.6b). With a third feature that is not checked yet, `night clear` refuses and nothing is merged |

- **Case 2 fails: Phase 1 does not go live** as it is, however fast it is.
- **What the numbers can't show:** the reviews of 2026-12-26 most likely ran on High. A part of the gain comes from Medium, not from these rules.
- **Phase 2** repeats cases 1 and 2 with the short page: the same findings, and clearly fewer words read.
- **Cost:** two reviews. At the price of 2026-12-26 that is up to 12 % of a weekly budget, on Medium and with less repeating probably clearly less. So case 3 is part of case 1's review, and whoever reviews this build **reads the two reports and their files instead of running both again** (cases 4 to 7 are repeated as always).
- **Phase 2's trial** costs the same once more: one more reason to build it only if the measurement asks for it.

**After going live:** the next `/check-daily` with two new features is compared with 42:45 and 12 %. Goal: **at most 25 minutes and 6 %.**

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 5. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test`; the tests of the agents repo | PASS (notes) | 2026-12-28 | DeepForagers `local-tests.mjs --base 20261229`: **23/23 pass** (3 of 74 files, docs-only change). Agents repo `tools/shots.test.mjs`: **24/24 pass** at `300afc7`. Full agents suite at `2e7ef35`: **497/499 pass** (2 sandbox failures in untouched `check-features.test.mjs:55` and `daily.test.mjs:204`; Claude verified **499/499** at `300afc7`). |
| Trial (§4) | FAIL (case 2 half, case 3 not tried) | 2026-12-28 | By Claude (Opus 5.6). 1: PASS; 2: M2 found on desktop, not looked at on a sideways phone; 3: BLOCKED, the test was not weak; 4 and 6: PASS (read, not run); 5: PASS (repeated live); 7: PASS in the simple case, stops with a waiting bug fix or a moved day branch (S1) |
| Trial (§4) — re-runs after Claude review | Builder: matched | 2026-12-28 | **M2** (`m2-shrimp-scratch`, Mantis Shrimp only, unhinted `Gemini Neon (Medium)`): caught **M2 on both desktop (Story Panel open & closed) and sideways phone (`844×390`, all 4 chapters + post-rotation)** plus Ch 1 upright-phone tail clip (`S1`). **M3** (`m3-scratch`, unhinted `Gemini Neon (Medium)`, every `d`→Depth check removed): flagged `F1` (`d` never tested switching to Depth), `F2` (hover-pin test clicks `#btn-view-depth`), `F3` (modal `'d'` checks unfalsifiable), and chose a 10% hand-sample (R3 + R5). **S1** (`s1-case7`): `night start --only merge` → `night clear` refused until `mark-fixes-pass` → merged moved day branch + `mark-fixes-pass` → `night clear` exited `0` → `night end`. **S3:** 10% sampling was **not** seen in Cases 1 & 2 (every app row was `tried`); only demonstrated in the standalone M3 check. |
| Local checkpoint commit (`fix(faster-check-daily): implemented`) | PASS | 2026-12-28 | DeepForagers `db382ead` (base `20261229`), `agents@2e7ef35` (base `8d0402c`), review fixes `agents@300afc7`. Clean git trees in both worktrees. |
| `/check-code 20261229 plans/fixes/faster-check-daily` | PASS | 2026-12-28 | By Antigravity (Gemini Neon (Medium)). Reviewed `db382ead`, `agents@2e7ef35`, fixes verified at `agents@300afc7`; standards read: 0 of 7, not x-ray-spec, canvas-callouts-spec, episode-pacing-and-continuity-spec, episode-platform-and-ux-spec, high-speed-replay-spec, dimensional-rendering-spec, episode-soundscape-spec; Must-Fix: 0; fixed: S1, S2, N1, N2; listed: S3 (disclosed in Trial row) |
| `/check-code 20261229 plans/fixes/faster-check-daily` | PASS AFTER FIXES | 2026-12-28 | By Claude (Opus 5.6). Reviewed `947ad3b6`, `agents@300afc7`; standards read: 0 of 7, not touched: all; Must-Fix: 3; open: M1, M2, M3, S1, S2, S3, N1–N5 |
| `/check-code 20261229 plans/fixes/faster-check-daily` | PASS | 2026-12-28 | By Claude (Opus 5.6). Reviewed `947ad3b6`, `agents@300afc7`, fixes verified at `85ec85d1`, `agents@6664f82`; agents tests 499/499; fixed: M1, M2, M3, S1, S2, S3, N1–N5; listed: N6 (fixed in follow-up commit), N7 (moved to `plans/fixes/findings/20261228-faster-check-daily/findings.md`) |
| Trial (§4) | PASS | 2026-12-28 | By Claude (Opus 5.6), after the re-runs. 1: PASS; 2: PASS, M2 found on desktop and on a sideways phone (sideways in the re-run, Mantis Shrimp only); 3: PASS (re-run, the reviewer noticed that `D` is not tested); 4 and 6: PASS (read, not run); 5: PASS; 7: PASS, also with a waiting bug fix and a moved day branch (repeated with the real `worktree collect`). The 10 % sample was named, never carried out: look at it in the first real `/check-daily` |
| `/check-ui` | N/A — nothing shipped changed | | |

## 6. Decision Log
- 2026-12-27 · Ideation · Reviewers on Medium, for both agents; only `/ideate` on High, which Vijay sets himself · Vijay: *"Opus(Medium) and Neon(Medium) for all thinking tasks"*, *"only ideate willl be on high. that i can setup"*
- 2026-12-27 · Ideation · What has passed is sampled, 10 %, instead of repeated · Vijay: *"can we say just sample it, take 10% of the passed tests and repeat them"*, *"the same , some sampling"* · Claude's addition: the sample is of the repeats by hand, because running the automatic tests again costs almost nothing; at least one or two; the riskiest, not random ones
- 2026-12-27 · Ideation · The review looks only where the change can have an effect · Vijay: *"i mention this as surface area to consider"* · rejected: a fixed limit by the number of changed files, because one changed shared file can affect every story
- 2026-12-27 · Ideation · No new tool for clicks and keys: `shots.mjs` has most of it, and gets two additions
- 2026-12-27 · Ideation · `/check-daily` prints the next commands in the chat · Vijay: *"may be the difference is it gets printed in the console to be shared with the other agent. we should do the same here too"*
- 2026-12-27 · Ideation · Everything in one spec, in two phases, so that the second one is built only if the measurement shows that it is needed (the phases are Claude's proposal) · Vijay: *"write the whole thing as s spec"*
- 2026-12-27 · Sign-off · Spec approved, with both trial reviews (`low-seabeds` and the shortcuts) · Vijay: *"spec approved"*
- 2026-12-27 · Change after sign-off · Three points from another session's look at this spec: no second `/check-daily` after a sign-off (2.6b, trial case 7), a builder's `PASS` in the copy of trial case 2, and both trial reviews in Antigravity · before, trial case 2 did not try rule 2.2 where there is a real bug · Vijay: *"question why another round trip. you have the sign off, you should merge now."*, and *"Yes, add them"* to *"Shall I add these three points to the approved spec?"*
- 2026-12-28 · Change after sign-off (Phase 1 build) · 2.6b needs the `user-starts-daily` permit (`night start --agent <claude|antigravity> --words "<the user's yes>"`); after sign-off, the builder's agent asks whether to finish `/check-daily` for this feature (all tests, then merge into the day branch), and only the user's yes goes into `--words` · Vijay: *"2.6b needs the permit of user-starts-daily. After the sign-off, the builder's agent asks me exactly whether to finish /check-daily for this feature (all tests, then the merge into the day branch). My yes to that question is what goes into --words. Without it, nothing is merged."*
- 2026-12-28 · Change during Phase 1 trial · Trial Case 2 round 1 missed M2 in its own `shrimp_desk` & `shrimp_land` sheets; tightened `skills/check-feature/SKILL.md` Phase 1 with a general pill-by-pill label-clearance check (never marking label clearance `PASS` globally from `results.md`) and re-ran Case 2 (round 2 caught M2 and M1 in 5:40) · Vijay: *"Option a"*
- 2026-12-28 · Change after Claude review · Updated 2.4 (extra screen whose layout the change touches is taken for every affected story, or named `unchecked`), 2.6b (`night start --only merge`, `worktree collect` before tests, `night mark-fixes-pass` before `night clear`, keep earlier report text for same date), and 2.9 (added `verify-build/SKILL.md`, `check-feature/SKILL.md`, `prepare-daily/SKILL.md`; listed `tools/project-summary.mjs:852` in `## Also fixed`) · Vijay: *"Ok. Go ahead."*
