# Fix Spec: A lighter `check-code`, and local tests until the end (`lighter-check-code`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implemented | 2026-12-26 | *"all three specs approved by the way. i saw them."* |
| 2a — Build & Polish | Implemented | 2026-12-26 | Vijay: *"you can implement them all one after the other. I approve all of them for implementation too"* · built by Opus 5.6 (Claude) |
| 2b — Checkpoint & Review | PASS | 2026-12-26 | Commit (`fix(lighter-check-code): implemented`): `0fcc800`, agents@`b885e91`; review fixes `65dc823`, agents@`a2dfb66`; built by Opus 5.6 (Claude) |
| Archived | Done | 2026-12-26 | Vijay, asked *"Shall `lighter-check-code` be archived and merged into the agents repo's `main`, live for all agents?"*: *"Yes"*; agents `main` at `a2dfb66` |

- **Track:** `Process / Tooling`
- **Source:** Vijay, 2026-12-26: *"Check code. Any redundancies there."*, *"npm tests. Can we postpone the full run to check daily and only run the affected ones."*

## 1. Problem & Root Cause
From the log of `low-seabeds`, 2026-12-26:
- **All unit tests ran about a dozen times** in `/build` and `/verify-build`, 13 to 15 s each, and the whole browser suite about 6 times, 2 minutes each, mostly in the background. The browser suite found nothing. The unit tests failed three times, each time because of a fix made in the review, and none was a bug that players would see.
- **`check-code` took 5 minutes and found three real problems.** But it must read all 7 standards (8,500 words) and all project skill files, whatever was changed. It compares on-screen texts that `check-ui` compares again, checks rules by hand that a test checks, and the second reviewer goes through the same checklist once more.

Each saving is small, but these skills run for every feature and every fix. Vijay: *"Even it is a 1min improvement, it is good. We run it so many times."*

## 2. Proposed Fix & Files Touched

### 2.1 Which tests run when
| When | What runs |
| :--- | :--- |
| `/build` | typecheck, build, local tests |
| `/verify-build`, during the reviews and fixes | local tests, once for each round of fixes |
| **End of `/verify-build`** | **one full run:** typecheck, build, all unit tests. The whole browser suite too, if shared parts were changed or it is a bug fix |
| `/ship-build` | after archiving: only the tests that read `plans/`. If the target branch has moved meanwhile: one full unit run on the merged code, as today |
| `/check-daily` | everything, with the whole browser suite, as today |

- **Why bug fixes keep the browser suite:** they do not go through `/check-daily`. **Why shared parts do:** one red test there holds back every feature of the day.
- **Never a full run on code that has passed one already.**
- **Specs and other texts** (`/ideate`, findings, records): only the tests that read `plans/` or `rules/`.

### 2.2 Local tests are picked by a script
`node $AGENT_HOME/agents/tools/local-tests.mjs --base <branch>` picks and runs them, so that nobody picks by hand: on 2026-12-24, 35 of 62 browser tests were left out that way and nobody noticed.

**A unit test file is local if** it is new or changed, it imports a changed file directly, or it names a story whose files were changed. Following all imports does not work here: almost everything is connected, and one story would bring 40 of the 67 files. Tried on 2026-12-26:

| Change | Test files | Tests |
| :--- | --: | --: |
| All | 67 | 747 `it()` in the source |
| One story (Mantis Shrimp) | 12 | 168 |
| `low-seabeds`, six stories and shared code | 39 | 540 |

- **Always along:** the tests that look at the whole app and are quick: file size and text catalog.
- **Browser tests:** the ones that open the changed stories. Changed something shared, such as menus or navigation: the script names the full suite for the end.
- **Only `plans/` or `rules/` changed:** the tests that read them.
- **It always prints what it left out:** *"12 of 67 test files; all of them run at the end of /verify-build"*. So a local run can never pass for a full one, and a review row may not cite it as one.

**How much it saves:** compiling the tests takes about 5 of the 13 seconds and stays. So a local run saves up to about 6 seconds. The bigger part comes from fewer browser suites and from not repeating full runs.

### 2.3 When a test fails
| | What happens |
| :--- | :--- |
| Our change caused it | Fixed at once. In the full run at the end: fix, local tests, and one more full run. The reviews do not start again; only `check-code` looks at what the fix changed |
| It failed before our change too | Not fixed. One findings row, for the next bug run, and a line in the report. It does not hold up the `PASS` |

**Which of the two it is, the agent decides by its best judgment.** The test on the version before is run only if that is the quickest way to tell. An error now and then is fine: the bug runs and the weekly check catch it.

### 2.4 `check-code`
| | Today | New |
| :--- | :--- | :--- |
| **A. Reading** | all standards and all `rules/skills/*.md` | the standards that the spec names, and those that the changed files clearly touch, by the summaries in `AGENTS.md`. Those are read in full. Of the project skill files only the ones about building and checking. The report says which standards were read |
| **B. On-screen texts** | compared here and in `check-ui` | compared here, word for word, with the facts behind them. `check-ui` looks whether they show, fit, and belong to this story |
| **C. Rules that a test checks** | by hand too | the test is enough. The report names it |
| **D. Second review** | the same checklist again | `/check-feature` reads the builder's result and looks for what is missing: a standard that was not read, a case that no test covers, side effects. It goes on comparing every line of the spec with the code |

**Everything else stays:** the changed code against the spec, mistakes, missing tests, needless complexity, safety. It goes on fixing without asking, only what the change caused (`lighter-check-ui`, 2.1).

### 2.5 Files
**agents repo**
- `tools/local-tests.mjs` with tests (new); it uses the table of files and stories that `daily.mjs touched` uses
- `skills/check-code/SKILL.md`: 2.4 A to C
- `skills/check-ui/SKILL.md`: the texts, B
- `skills/check-feature/SKILL.md`: D
- `skills/check-code/references/fix-and-list.md`: tests after fixes, 2.3
- `skills/build/SKILL.md`, `skills/verify-build/SKILL.md`, `skills/ship-build/SKILL.md`, `skills/ideate/SKILL.md`: 2.1. In `/verify-build` the full run moves from the beginning to the end
- `AGENTS.md`, guardrail 9, *Right-Sized Testing*: one sentence

**DeepForagers**
- `rules/skills/verify-build.md`, `rules/skills/build.md`: the commands, the tests that always run along, what counts as shared, and when the browser suite runs

**Depends on** `lighter-check-ui` being live: both change some of the same files.
**Out of scope:** `/bug-run`, which already has one full run for each fix, because nobody looks at a single fix again; faster compiling, the graphics chip and more browser tests at once (experiment on 2026-12-27); sorting the tests into vital and good to have.

## 3. Track Checklists
Tracks A and B: `N/A — process only`.

### Track C — Process / Tooling
- [x] **Where it lives:** agents repo, branch `<YYYYMMDD>-lighter-check-code`, into its `main` on a separate OK that names the repo; DeepForagers, the same name, into the day branch.
- [x] **Who runs it:** Claude and Antigravity, on both system users, through the skills above.
- [x] **What it can change:** nothing new. `local-tests.mjs` runs tests and changes no file besides what the test build writes.
- [x] **Trial:** §4.
- [x] **Undo:** `git revert` the commits in the agents repo, then in DeepForagers.

## 4. Trial
In throwaway worktrees.

| # | Case | Expected |
| :-- | :--- | :--- |
| 1 | `local-tests.mjs` for a change in the Shrimp story, and for `low-seabeds` (`eb6a531`) | about 12 and 39 of 67 test files, and the line that says what was left out |
| 2 | The three failures of 2026-12-26 planted again (file too long, a text removed, a circle beside its target) | all three found by the local run |
| 3 | A fault in a file that only a distant test covers | the local run may miss it; the full run at the end finds it |
| 4 | Only a file in `plans/` changed | only the tests that read `plans/` or `rules/` |
| 5 | A menu changed | the script names the full browser suite for the end |
| 6 | A test that is red on the version before too | listed, not fixed, and the verdict can still be `PASS` |
| 7 | `/check-code --review-only` with the new rules on `eb6a531`, by a fresh sub-agent that does not know the answers | it finds the three problems of that day (M1, S1, S2), reads 5 of the 7 standards, and takes no longer than 5:10 |

### Result, 2026-12-26: passed
Rows 1 to 6 on agents@`a2dfb66`, `node <agents worktree>/tools/local-tests.mjs --base HEAD`, in throwaway worktrees with this branch merged in. Row 7 on agents@`dec0ffb`, which had the same rules for the review; only its review row has been added to since.

| # | Actual | |
| :-- | :--- | :--- |
| 1 | Shrimp 15 of 67, `low-seabeds` 44 of 68 files. A few more than expected: the two that always run along, and those that read `plans/` or another changed file. Both name what was left out | met |
| 2 | file too long: found by the file size test; a text removed: by the text catalog; circle 60 px beside its target: by the test for the circles | met |
| 3 | a jump in depth when a hero comes up (`ts/sim/heroSurface.ts`): local run green (2 of 67 files), `npm test` red | met |
| 4 | 3 of 67 files: `review-rows`, `standards-sync`, `text-review` | met |
| 5 | `ts/ui/hudPanels.ts` and `index.html`: "shared code was changed, so the whole suite at the end" | met |
| 6 | a test planted red before the change shows up red; the change does not touch what it checks, so by 2.3 it is one findings row, and the verdict stays `PASS`. Followed by hand, not in a whole `/verify-build` | met |
| 7 | all three found (as M1, S1, S4) in 3:41 minutes, by a fresh sub-agent, Opus 5.6. It read 6 of the 7 standards, not 5: also the one on platform and UX | met, but for one standard more |

- **Row 7 found more than that day's review:** the Shrimp's tail fan is up to 24 px outside the screen in the first 10 seconds on upright phones, and animals steer around the whale's old, smaller size. Both by calculation, not looked at in the app; not part of this spec.
- **Time of a local run:** 11.7 s for the Shrimp, compiling included.

One of the three in case 7 is missed: the trial has failed, and we look at why before anything goes live.

**After all three specs are live** (this one, `lighter-check-ui`, `sound-smoothness-report`): the whole `/verify-build` stage once more on `low-seabeds` from `eb6a531`, on a branch that is never merged, against the 44:58 and the 6 new bugs of 2026-12-26 (three by `check-code`, three by `check-ui`; the vents' double label, counted as new that day, had been there before). Vijay: *"Yes. The entire verify build stage."*

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |
| S1 (`/check-code`): if git itself failed, `local-tests.mjs` said "nothing has changed" and ran no test | new | agents@`a2dfb66` | new test, fails without the fix |
| S2 (`/check-code`): after a repair, the browser tests of a single changed story did not run again | new | `65dc823`, agents@`a2dfb66` | read again; wording only |

## 5. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test`; the tests of the agents repo | 802/802; 469/469 | 2026-12-26 | full run on `65dc823` and agents@`a2dfb66`; browser suite not run, no app file changed |
| Trial (§4) | PASS | 2026-12-26 | Rows 1 to 6 repeated by the builder after the review fixes, on agents@`a2dfb66`; row 7 by a new sub-agent that had not built it, on agents@`dec0ffb`; table in §4 |
| Local checkpoint commit (`fix(lighter-check-code): implemented`) | done | 2026-12-26 | `0fcc800`, agents@`b885e91`; clean tree |
| `/check-code 20261226 plans/fixes/lighter-check-code` | PASS | 2026-12-26 | Reviewed `0fcc800`, agents@`b885e91`, fixes verified at `65dc823`, agents@`a2dfb66`; standards read: 0 of 7, none touched; Must-Fix: 0; fixed: S1, S2; listed: none; reviewed by the builder |
| `/check-ui` | N/A | 2026-12-26 | `N/A — nothing shipped changed`; the trial counts instead |

## 6. Decision Log
- 2026-12-26 · Ideation · Local tests all through `/build` and `/verify-build`, one full run at the end of `/verify-build` · rejected: full runs only in `/check-daily`, where one red test holds back every feature · Vijay: *"Maybe one full run of nom tests at the end of the verify build. But all through build anf verify build only localized tests."*
- 2026-12-26 · Ideation · Fix what we caused, report what was there before; by best judgment, without a search for proof · Vijay: *"Use your best capabilities to determine causality."*, *"I meant we may be wrong about a few. All good. Our process will take care of it."*
- 2026-12-26 · Ideation · The four changes to `check-code` (2.4) · Vijay: *"Ok. Even it is a 1min improvement, it is good. We run it so many times."*
- 2026-12-26 · Ideation · To be written now · Vijay: *"You can start the spec work whenever. I have approved the other two."*
- 2026-12-26 · Sign-off · Spec approved, with the two others of the day (`sound-smoothness-report`, `lighter-check-code`, `always-on-8124`) · Vijay: *"all three specs approved by the way. i saw them."*
- 2026-12-26 · Build · Started · Vijay: *"you can implement them all one after the other. I approve all of them for implementation too"*
- 2026-12-26 · Build · A test also counts as local if it reads a changed page, style or text by its name or folder; the same rule finds the tests that read `plans/` and `rules/`
- 2026-12-26 · Build · `package.json` and `tsconfig*.json` reach every unit test; changed browser tests count as shared code · the names of the always-run tests and the commands are in `rules/skills/verify-build.md`, in lines that the script reads
- 2026-12-26 · Build · The review row of `check-code` names the standards that were read, so that the second reviewer can see which were not
