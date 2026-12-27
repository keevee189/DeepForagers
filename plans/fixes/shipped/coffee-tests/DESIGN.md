# Fix Spec: The whole browser suite runs at coffee time and in the evening, no longer in every feature review (`coffee-tests`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implemented | 2026-12-26 | Vijay: *"Spec approved"* |
| 2a — Build & Polish | Done | 2026-12-26 | Vijay: *"Start implementation"*, to *"Start building coffee-tests once always-on-8124 is live?"* |
| 2b — Checkpoint & Review | PASS | 2026-12-26 | Commits: `bf0f357`, `agents@5770b47`; fixes up to `bba6c37`, `agents@0cf7a89`. Built by Opus 5.6 |
| Archived | Done | 2026-12-26 | Vijay, asked *"Archive coffee-tests and merge it into the agents repo's main, live for all agents?"*: *"Yes, make it live"*; agents `main` at `0cf7a89` |

- **Track:** `Process / Tooling`
- **Source:** Vijay, 2026-12-26: *"lets run the tests that were generated for the feature in development only."*, *"check-daily is the right place for it"*, *"hey i am going to get some coffee, may be run some tests to make sure that the app integrity is in check."*

## 1. Problem & Root Cause
The whole browser suite (64 tests of the real app) takes 2:17 minutes. For a feature that changes shared code it runs at the end of `/verify-build`, and again in `/check-daily` with all finished features together. In the review of `atlas-view-shortcuts` it was the biggest single piece of the 9:02 minutes.

If it only runs in the evening, a broken test shows up late and holds up every feature of the day. So there is a second run in the middle of the day, when Vijay is away from the computer anyway.

## 2. Proposed Fix & Files Touched

### 2.1 When what runs
| When | Unit tests | Browser tests |
| :--- | :--- | :--- |
| `/build`, and after each fix | the ones near the change, as today | as today |
| End of `/verify-build`, **feature or episode** | all | **only those written or changed for it** |
| End of `/verify-build`, **bug fix**, or a tool that changed the app or `tests/ui/` | all | the whole suite, as today: neither goes through `/check-daily` |
| `/check-feature` and `/check-features`, the second review of a feature or episode by hand | all | **only those of the feature**; inside `/check-daily` its results are used, as today |
| `/check-daily --tests`, at coffee time | all | the whole suite |
| `/check-daily`, in the evening | all | the whole suite, always, as today |

- The rule for features holds only in a repo with `rules/skills/check-daily.md`. Without that file nothing would run the suite later, so there it stays at the end of `/verify-build`.
- `/bug-run` and `/wrap-daily` stay as they are. `/wrap-daily` already skips what has passed on the same code.

### 2.2 Which browser tests belong to a feature
`local-tests.mjs` finds them and prints the command. A test belongs to the feature if its own line in `tests/ui/` is new or changed, or if it calls a check from a file in `tests/ui/` that is new or changed.
- **None:** it says so, and that the whole suite follows in `/check-daily`.
- **It cannot tell which tests a change belongs to** (a helper that all of them use): it names the whole suite.
- Leaving something out is always said: *"1 of 64 browser tests; the whole suite runs in /check-daily"*. The review record says the same, never just *passed*.

### 2.3 `/check-daily --tests`: the coffee run
Vijay types it, or says that he is getting coffee and that the tests can run.
1. **On the day's `<YYYYMMDD>-feature`, as it is.** It merges nothing, changes no branch and repairs nothing. No finished feature there: it says so and stops.
2. **Typecheck, build, all unit tests, then the whole browser suite.** About 3 minutes.
3. **The computer must be quiet** for the browser suite. If something else is at work (a build, another test run), it waits up to 5 minutes. Still busy: it reports the unit tests, and *browser suite not run*. Never a guess.
4. **A browser test that fails** runs alone three more times, as in `/check-daily`. All three pass: *unreliable*, named in the report, not a failure.
5. **The report, in the chat, one line if all is good:** *"All good: 836 unit tests, 64 browser tests, 3 minutes."* Else for each failure: what a player can't do, which feature probably caused it, and the fix it proposes. Vijay decides.

No looking around the app, no pictures, no second review: `/check-ui` and the evening do that.

### 2.4 Files
**agents repo**
- `tools/local-tests.mjs` with tests: 2.2, and `local-tests.mjs quiet`, which waits for a quiet computer (2.3, point 3)
- `skills/verify-build/SKILL.md`, step 5: 2.1
- `skills/check-daily/SKILL.md`: the description, and 2.3
- `skills/check-ui/SKILL.md`: one sentence that said that the browser suite opens every story
- `skills/check-feature/SKILL.md`, *Build & automated baseline*, and `skills/check-features/SKILL.md`, *Test once for each commit*: 2.1

**DeepForagers**
- `rules/skills/verify-build.md`: *Which Tests Run When*, and the lines for the script
- `rules/skills/check-daily.md`: the coffee run
- `rules/skills/build.md`: one sentence that said when the whole suite runs

**Build after** `always-on-8124`: both change `skills/check-daily/SKILL.md`.
**Out of scope:** a faster suite (the experiment with the graphics chip), a timer for the coffee run, sorting the tests into vital and good to have.

## 3. Track Checklists
Tracks A and B: `N/A — process only`.

### Track C — Process / Tooling
- [x] **Where it lives:** agents repo, branch `<YYYYMMDD>-coffee-tests`, into its `main` on a separate OK that names the repo; DeepForagers, the same name, into the day branch.
- [x] **Who runs it:** Claude and Antigravity. The coffee run only on Vijay's word, never by itself.
- [x] **What it can change:** the coffee run writes only the build output in the folder of `<YYYYMMDD>-feature`. Never a branch, never app code.
- [x] **Trial:** §4.
- [x] **Undo:** `git revert` the commits in the agents repo and in DeepForagers. `/verify-build` then runs the whole suite again.

## 4. Trial
In a throwaway copy of the repository, except for case 5.

| # | Case | Expected |
| :-- | :--- | :--- |
| 1 | `local-tests.mjs` for `atlas-view-shortcuts` (`e4863bf` against `411ddad`) | names exactly its own browser test, 1 of 64, and the suite in `/check-daily` |
| 2 | The same change without its browser test | *none*, and the suite in `/check-daily` |
| 3 | A change in a helper that every browser test uses | the whole suite |
| 4 | A bug fix, and a repo without `rules/skills/check-daily.md` | the whole suite, as today |
| 5 | `/check-daily --tests` on the real `<YYYYMMDD>-feature` | one line, all good, at most 5 minutes; no branch has moved |
| 6 | A planted fault that only a browser test sees | reported with the feature that caused it |
| 7 | `/check-feature` and `/check-features` for a feature, the test step only | all unit tests and the feature's own browser tests; the report says that the whole suite was not run |
| 8 | Another test run at the same time | it waits, and after 5 minutes says *browser suite not run* |

### 4.1 Results (2026-12-26)
Throwaway copies: `git clone --shared` in Claude's scratch folder, with the new rules files put on the old commits. Case 5 in the folder of the real `20261226-feature`, at `c67a822`.

| # | Builder | What happened |
| :-- | :--- | :--- |
| 1 | matched | *"1 of 64; the whole suite runs in /check-daily"*, with the command for *A, D and I switch the landing view …*. That command ran 1 test, passed |
| 2 | matched | *"none of 63; the whole suite runs in /check-daily"* (without its test the suite has 63) |
| 3 | matched | A constant that all tests share was changed: the whole suite, with the reason. A changed check that three tests call: *3 of 63* |
| 4 | matched | The line *"A bug fix: the whole suite"* is always there. Without `rules/skills/check-daily.md`: word for word what the old script says |
| 5 | matched | All good: 836 unit tests, 64 browser tests, 2:42 minutes. No branch has moved in either repository, the folder is clean |
| 6 | matched | One line taken out of `ts/ui/controllers/expeditionAtlas.ts`: all 836 unit tests pass, 1 of 64 browser tests fails, and again three times alone. *With `D`, the card of Depth's starting animal closes by itself*; caused by `atlas-view-shortcuts`, by the test's own file and the git log |
| 7 | matched | `/check-feature`, from `411ddad`: 836 unit tests, 1 of 64 browser tests, passed. `/check-features` for both features of the day, from `9d7cf43`: the same one, `low-seabeds` has none of its own |
| 8 | matched | A second run began during case 5's browser suite: it waited 139 seconds, until that was over. With a test run that does not end: after 5:01 minutes *NOT QUIET*, with its process and folder |

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |
| M1 (`/check-code`): a feature that changes stories and shared code was not told the browser tests of its stories | New | `agents@0cf7a89` | Test, fails without the fix; the real `low-seabeds` now gets its six stories |
| S1: an import that points to another file, `export … from`, `import()`, and a file that is misread left out a test without saying so | New | `agents@0cf7a89` | Tests, fail without the fix; the reviewer changed each of the 32 real tests once, and each was named |
| S2: a tool that changes the app or `tests/ui/` was told that the suite runs in `/check-daily` | New | `bba6c37`, `agents@0cf7a89` | Read by the reviewer |
| S3: `quiet` took a dev server's helper for a build, and missed `vite build`, `playwright test`, `pnpm` and `yarn` | New | `agents@0cf7a89` | Test, fails without the fix |
| N2, N3: a sentence in `check-ui`; what the script does not see is written in it | New | `agents@0cf7a89` | Read by the reviewer |

## 5. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test`; the tests of the agents repo | PASS | 2026-12-26 | Full run: 802 of 802 at `bba6c37`; agents repo 496 of 496 at `agents@0cf7a89`. No browser suite: nothing in the app or `tests/ui/` was changed; it ran in trial case 5 |
| Trial (§4) | PASS, cases 1 to 8 | 2026-12-26 | Repeated by the reviewer in throwaway copies. At `agents@0cf7a89`: cases 1 to 4, the picks of 7, and 8 (gives up with `--wait 1`; the 5 minutes only by the builder). At `agents@5770b47`: case 5 in a copy at `c67a822` (836 unit, 64 browser tests, 2:42), case 6 with another planted fault, the browser test of 7. Builder: matched, table in *4.1* |
| Local checkpoint commit (`fix(coffee-tests): implemented`) | Done | 2026-12-26 | `bf0f357`, `agents@5770b47` |
| `/check-code 20261226 plans/fixes/coffee-tests` | PASS | 2026-12-26 | By a new sub-agent (Opus 5.6). Reviewed bf0f357, agents@5770b47; fixes verified at bba6c37, agents@0cf7a89; standards read: 0 of 7, none touched; Must-Fix: 0 open; fixed: M1, S1, S2, S3, N2, N3; dropped: N1 (two waiting coffee runs would start together, but there is only one); N4 is a step after going live: `worktree.mjs collect`; listed: N5 (F1) |
| `/check-ui` | N/A — nothing shipped changed | 2026-12-26 | |

## 6. Decision Log
- 2026-12-26 · Ideation · A feature's review runs only its own browser tests; the whole suite runs in `/check-daily` · rejected: the suite in both places, over 2 minutes per feature for the same answer · Vijay: *"lets drop it."*, *"check-daily is the right place for it"*
- 2026-12-26 · Ideation · A second run in the middle of the day, when Vijay starts it, so that a broken test shows up before the evening · Vijay: *"It can run twice a day. Once mid way, when i trigger it and once when run check-daily"*
- 2026-12-26 · Ideation · It is a part of `/check-daily`, not a skill of its own, and only runs tests · rejected: using the rest of the ten minutes to look around the app, which costs compute and is done elsewhere · Vijay: *"i like it. check-daily --tests is good."*
- 2026-12-26 · Ideation · The evening always runs the whole suite, also if it has passed at coffee time · rejected: skipping it on the same code, which needs more script for 2 minutes · Vijay: *"at night i do not care. it can run again."*
- 2026-12-26 · Ideation · Bug fixes keep the whole suite (Claude's proposal; Vijay did not object)
- 2026-12-26 · Sign-off · Spec approved · Vijay: *"Spec approved"*
- 2026-12-26 · Change after sign-off · The second review by hand (`/check-feature`, `/check-features`) does not run the whole suite either · Vijay: *"we should take it from check-feature too if we run it there"*
- 2026-12-26 · Start · Vijay: *"Start implementation"*, to *"Start building coffee-tests once always-on-8124 is live?"*; it is live since 23:01
- 2026-12-26 · Build · The wait for a quiet computer is a command, `local-tests.mjs quiet`, not a text in the skill, because an agent would have to guess what a build or a test run looks like (Claude's decision)
- 2026-12-26 · Build · `rules/skills/build.md` is changed too: it said that the whole suite comes at the end of `/verify-build` whenever shared code was changed (Claude's decision)
- 2026-12-26 · Review · A feature that changes stories **and** shared code gets the browser tests of these stories too, at the end of `/build`. Before, the whole suite covered them, so the script did not name them (Claude's decision, from the review: M1)
- 2026-12-26 · Review · A tool that changes the app or `tests/ui/` runs the whole suite, like a bug fix, because it does not go through `/check-daily` either (Claude's decision, from the review: S2)
