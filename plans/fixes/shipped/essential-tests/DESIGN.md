# Fix Spec: Essential tests are named in the spec, and today's tests are sorted (`essential-tests`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-27 | Vijay: *"Spec approved"*, to *"Is the essential-tests spec approved?"* |
| 2a — Build & Polish | Complete (Phase 3) | 2026-12-30 | Phase 1 (§2.4–§2.6) built 2026-12-29; Phase 2 (§2.2) built 2026-12-30 (`0617ec25`, `agents@9923e4b`); Phase 3 (§2.3) moved 18 exhaustive-only unit test files (95 tests) to `tests/exhaustive/` in worktree `20261230-essential-tests` |
| 2b — Checkpoint & Review | PASS (Phase 1, 2 & 3) | 2026-12-30 | Phase 1 (`08355eba`, `agents@88c432a`; fixes `59e21729`, `agents@ef4135b`; built by Antigravity (Gemini Helium (Medium))). Phase 2 (`0617ec25`, `5423fed0`, `agents@9923e4b`; built by Antigravity (Gemini Neon (Medium))). Phase 3 (`3ff40b0c`; built by Antigravity (Gemini Neon (Medium))). |
| Archived | Implemented | 2026-12-30 | All 3 phases (§2.2–§2.6) complete, reviewed (`PASS`), and archived to `plans/fixes/shipped/essential-tests/` |

- **Track:** `Process / Tooling`
- **Source:** Vijay, 2026-12-27: *"the essential tests are typically defined during the feature development stage. with the spec, we say how the feature works and what are the tests that guarantee that the feature works as expected"*, and 2026-12-26: *"next week lets classify all the tests as vital and good to have and then start imposing the red test failure"*
- **Order:** after `bug-run-merge-each-bug`, which makes the exhaustive group (`tests/exhaustive/`, `npm run test:exhaustive`, the weekly rule for red ones). Not at the same time as `faster-check-daily`

## 1. Problem & Root Cause
- **Feature specs don't say which tests matter.** `Must-run tests` is for bugs only, and features delete it. The builder decides during `/build`, and Vijay never sees the list.
- **All tests count the same.** A red test about one label weighs as much as one about a story that doesn't start. So a red test does not stop `/wrap-daily` at the moment (Vijay, 2026-12-26).
- **The browser suite is slow where it mixes both.** Measured on 2026-12-27: 2:55 minutes in all, up to three tests at once. Six tests make up most of it:

| Browser test | Seconds |
| :--- | --: |
| One story from start to end, at double speed | 90 |
| Quick Tour | 63 |
| Depth view | 59 |
| Story Panel switch | 35 |
| Live captions | 28 |
| Atlas groups and the card | 26 |

**What is not the problem:** the unit tests. All of them take about 9 seconds.

**Today's 785 named tests** ([`tests.md`](tests.md)): 259 essential, 168 written for one repaired bug, 315 details of a feature, 43 rules for the project.

## 2. Proposed Fix & Files Touched

### 2.1 What essential means
**If this test is red, something is broken that players need, or would not notice:** a story or dive doesn't run, science is wrong, something saved is lost, a narration line is missing, the microphone stays on, the app doesn't start after an update.

Everything else is exhaustive. **Project rules** (file sizes, review rows) stay in the daily run, because the process relies on them.

### 2.2 A spec names its essential tests
- **Features and episodes get a section `## Essential tests`:** one line for each promise of the feature, in plain words, usually three to seven. For example: *"The setting is still there after a reload."* Each line says *unit* or *browser*.
- **"Spec approved" covers it.** Another essential test later on is a change of the plan: into the spec first, with Vijay's OK.
- **An episode** names only what is special about it. That it loads, runs through its chapters without jumps, has time for its narration and keeps its labels on screen is checked for all stories already.
- **The builder writes exactly these as essential.** All other tests go into the exhaustive group.
- **`/verify-build` checks** that each line has a test, and that it passes. A line without one stops the build from being finished.
- **Bugs keep** their proof as in `bug-run-merge-each-bug`: exhaustive, until it catches a real bug again.

### 2.3 Today's unit tests: sorted without a big move
Of 72 files with unit tests, 45 mix both groups. Splitting all of them would touch nearly every test file, get in the way of open builds, and save about 5 seconds a day. So:
- **Now:** the 18 files that hold only exhaustive tests move to `tests/exhaustive/` as they are (90 tests).
- **Later, one by one:** whoever changes a test in a mixed file, or finds it red, looks it up in `tests.md`. If it is listed as exhaustive, it moves then.
- **Before a test moves, its code is read:** the list was made from titles. In doubt it stays essential, and the list is corrected.
- **New unit tests** go into the right group from the start.

### 2.4 The browser suite is split
| Test today | Stays essential | Goes to exhaustive |
| :--- | :--- | :--- |
| A story to its end | From the start of chapter 4 to the end card | The whole story |
| Quick Tour | Opens on the first visit, can be paged through and closed, does not come back | Everything else |
| Depth view | Opens, has all 32 expeditions, a card opens by mouse and by touch, the dive starts | Keyboard, groups, highlights, window sizes |
| Story Panel | On and off, remembered after a reload, holding Kame works | Titles, sideways phones |
| Live captions | On and off, remembered after a reload, the text moves on | Two lines at every width |
| Atlas groups | On a phone, a dive can be started by touch | The card's position |
| Ocean Reel | Starts and ends | The change of clips |
| Quiz | The right answer counts as right | – |

- **Whole tests that move:** top bar, A/D/I keys, arrow keys on the Atlas, Tab order, links with display options, the pill that flies to the Story Archive, the hint at Kame.
- **Whole tests that stay:** app start, all 32 stories and dives load, Atlas click, overlays and `Esc`, fact card, links and Back, nothing wider than the screen, passport, chat history, offline, all update tests except the one for very old versions.
- **Nothing is lost:** each check of today is in one of the two groups afterwards. The builder lists them before and after.
- **Goal:** the essential browser suite takes at most 75 seconds on a quiet computer, compared with the whole suite measured right before.

### 2.5 When what runs
| | Essential and project rules | Exhaustive unit tests | Exhaustive browser tests |
| :--- | :--- | :--- | :--- |
| `/build` | Those around the change, as today | Those around the change | Those written for it |
| `/verify-build`, the full run at the end | All unit tests | **All of them** (about 2 seconds) | – |
| `/check-daily`, coffee run, `/wrap-daily` | All, browser too | Those of the day | Those of the day |
| Weekly `/check-app-health` | All | All | All |

**Why the exhaustive unit tests run at the end of a build too** (an addition to `bug-run-merge-each-bug`): the builder still knows whether something was moved on purpose, and corrects or deletes the test at once. A week later somebody would have to find that out. They stop nothing: what cannot be settled goes on the findings list.

### 2.6 A red essential test stops again
Once Phase 1 is live, a red essential test stops `/check-daily` and `/wrap-daily`. As today, a browser test that fails is first run alone three times; if it passes each time, it is *unreliable* and only gets a row. This ends Vijay's exception of 2026-12-26.

### 2.7 Phases and files
Each phase is built, tried and made live by itself.

| Phase | What | DeepForagers | `agents` repo |
| :-- | :--- | :--- | :--- |
| 1 | 2.4, 2.5, 2.6 | `tests/ui/`, `tests/exhaustive/ui/`, `package.json`, `rules/skills/` (`verify-build`, `check-daily`, `wrap-daily`, `build`), `plans/weekly_checks/CONFIG.md`, `README.md` | `tools/local-tests.mjs` with its test; `skills/`: `check-daily`, `wrap-daily`, `verify-build`, `check-app-health` |
| 2 | 2.2 | `plans/fixes/FIX_TEMPLATE.md`, `plans/episodes/DESIGN_TEMPLATE.md`, `tests/standards-sync.test.ts` | `skills/ideate/references/` (features and episodes), `skills/build`, `skills/verify-build`, the templates of `scaffold-project` |
| 3 | 2.3 | the 18 files, `tests.md` | – |

**Not in here:** faster single tests, new tests for things nobody tests today, other projects.

**Merging** into the `agents` repo's `main` needs a separate OK that names it, once for each phase, while no bug run, `/check-daily` or `/wrap-daily` is open.

## 3. Track Checklists
Tracks A and B: `N/A — tests and process only`.

### Track C — Process / Tooling
- [x] **Where it lives:** DeepForagers, into the day branch; `agents` repo, into its `main`.
- [x] **Who runs it:** Claude and Antigravity, with the skills named above.
- [x] **What it can change:** where tests are and when they run. No app code.
- [x] **Trial:** §4.
- [x] **Undo:** revert the commits of the phase in both repos.

## 4. Trial
In a throwaway clone of DeepForagers in `$AGENT_HOME/scratch/`, with the scripts from the build's worktree.

| # | Case | Expected |
| :-- | :--- | :--- |
| 1 | All checks of the browser suite, listed before and after the split | Every one is in exactly one group |
| 2 | The whole suite before, the essential suite after, one after the other on a quiet computer, twice each | Essential at most 75 seconds |
| 3 | Break five things on purpose, one at a time: the end card does not open, a dive cannot be started by touch, the Story Panel choice is lost, captions stand still, the app does not start after an update | Each one turns an essential test red |
| 4 | Move a label by 20 px on purpose, then the full run of `/verify-build` | Only exhaustive tests are red; the run names them and does not stop |
| 5 | `/wrap-daily` with a red essential test, and with a red exhaustive one | Stops; goes on |
| 6 | A feature spec with four essential tests, one of them without a test | `/verify-build` names the missing one and does not finish |
| 7 | After Phase 3: number of unit tests, both groups together | The same as before |

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |
| S1: `local-tests.mjs` only checked directly changed exhaustive files | New | `agents@ef4135b` | `node --test tools/local-tests.test.mjs` (32/32 PASS) + Round 2 verified |
| S2: `rules/skills/verify-build.md` example read `47` instead of `56` | New | `59e21729` | Diff inspection + Round 2 verified |
| N1: `agents/skills/wrap-daily/SKILL.md` had leftover `*vital* or *good to have*` | New | `agents@ef4135b` | Diff inspection + Round 2 verified |
| Trial §4 Case 3 #3: essential Story Panel test reloaded in default OFF state, so losing the choice passed | New | (this commit) | Re-tested with `storyPanelChoice = { wide: false, phone: false }`: now turns RED; passes cleanly on unmutated code |
| Phase 3 N1: `ARCHITECTURE.md` listed 13 moved test files under `tests/` | New | (this commit) | Updated paths to `tests/exhaustive/` |

## 5. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test`; both browser groups; the tests of the `agents` repo | PASS (Phase 1, 2 & 3) | 2026-12-30 | Phase 1 (2026-12-29): `typecheck` + `tsconfig.exhaustive.json` PASS; `npm test` 863/863 PASS (8.0 s); `test:exhaustive -- --unit-only` 4/4 PASS; `test:ui:built` 56/56 PASS (31.7 s, target ≤ 75 s); `update-old-worker.ui.ts` 1/1 PASS; `agents/tools/local-tests.test.mjs` 32/32 PASS (at `ef4135b`). Phase 2 (2026-12-30, `0617ec25`, `agents@9923e4b`): DeepForagers `npm run typecheck && npm run build && npm test` 872/872 PASS (8.9 s); `agents` `node --test tools/*.test.mjs skills/check-app-health/picks.test.mjs` 565/565 PASS (with `tools/daily.test.mjs` 47/47 PASS outside sandbox). Phase 3 (2026-12-30, `3ff40b0c`): `typecheck` + `build` + `tsc -p tsconfig.exhaustive.json --noEmit` PASS; `rm -rf dist-test && npm test` 777/777 PASS (8.0 s); `test:exhaustive -- --unit-only` 133/133 PASS (26 files, 0.6 s); 0 browser tests (nothing shipped changed). |
| Trial (§4) | PASS (Phase 1: Cases 1–5; Phase 2: Case 6; Phase 3: Case 7) | 2026-12-30 | Phase 1 (2026-12-29): Cases 1–5 PASS (33 → 56 essential + 15 exhaustive; 32.5 s / 32.0 s ≤ 75 s; all 5 injected breaks turned essential tests red; exhaustive-only break left `npm test` exit 0; `wrap-daily` stops on essential, goes on for exhaustive). Phase 2 (Case 6) repeated by Antigravity (Gemini Neon (Medium)), adversary, at `5423fed0`, `agents@9923e4b` in throwaway clone `reviewer-trial-c6` (4 `## Essential tests` lines: 3 passing in `tests/` + `tests/ui/`, 1 only in `tests/exhaustive/`; `verify-build` Step 1.2 names the missing line and stops; clone tests 22/22 PASS). Phase 3 (Case 7) repeated by Antigravity (Gemini Neon (Medium)), adversary, in throwaway clone: `3e29c86f` 872 + 38 = **910** (146 + 5 = 151 suites) vs `3ff40b0c` 777 + 133 = **910** (126 + 25 = 151 suites; 95 tests moved, 0 lost, 0 duplicated). |
| Local checkpoint commit (`fix(essential-tests): implemented`) | PASS | 2026-12-30 | Phase 1: `08355eba`, `agents@88c432a`; round-1 fixes at `59e21729`, `agents@ef4135b`. Phase 2: `0617ec25`, `agents@9923e4b`. Phase 3: `3ff40b0c` |
| `/check-code 20261229` | PASS | 2026-12-29 | By Antigravity (Gemini Neon (Medium)). Reviewed `08355eba`, `agents@88c432a`, fixes verified at `59e21729`, `agents@ef4135b`; standards read: 0 of 7, not x-ray-spec.md, canvas-callouts-spec.md, episode-pacing-and-continuity-spec.md, episode-platform-and-ux-spec.md, high-speed-replay-spec.md, dimensional-rendering-spec.md, episode-soundscape-spec.md; fixed: S1, S2, N1; listed: N2 |
| `/check-code 20261230` (Phase 2) | PASS | 2026-12-30 | By Antigravity (Gemini Neon (Medium)), adversary. Reviewed `5423fed0`, `agents@9923e4b`; standards read: 0 of 7, not x-ray-spec.md, canvas-callouts-spec.md, episode-pacing-and-continuity-spec.md, episode-platform-and-ux-spec.md, high-speed-replay-spec.md, dimensional-rendering-spec.md, episode-soundscape-spec.md; Must-Fix: 0; fixed: none; listed: N1, N2 |
| `/check-code 20261230` (Phase 3) | PASS | 2026-12-30 | By Antigravity (Gemini Neon (Medium)), adversary. Reviewed `3ff40b0c`; standards read: 0 of 7, not x-ray-spec.md, canvas-callouts-spec.md, episode-pacing-and-continuity-spec.md, episode-platform-and-ux-spec.md, high-speed-replay-spec.md, dimensional-rendering-spec.md, episode-soundscape-spec.md; Must-Fix: 0; fixed: N1 (`ARCHITECTURE.md` paths) |
| `/check-ui` | N/A — nothing shipped changed | | |

## 6. Decision Log
**From Vijay, 2026-12-27:**
- Two groups, essential and exhaustive (`bug-run-merge-each-bug`, 2.4).
- The essential tests belong in the spec of a feature.

**Claude's proposals, confirmed with *"Spec approved"*, 2026-12-27:**
- What counts as essential (2.1), and that project rules stay in the daily run.
- Mixed unit test files are not split in one go (2.3).
- The exhaustive unit tests also run at the end of each build (2.5).
- A red essential test stops the wrap again after Phase 1 (2.6).
- The browser suite first, because only there time is saved.
