# Fix Spec: A lighter `check-ui`: only what the change can break (`lighter-check-ui`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implemented | 2026-12-26 | Asked *"Do you approve the `lighter-check-ui` spec?"*, Vijay: *"Yes"* |
| 2a — Build & Polish | Done, trial matched | 2026-12-26 | Vijay: *"Build please"* · built by Opus 5.6 (Claude) |
| 2b — Checkpoint & Review | PASS | 2026-12-26 | Commit (`fix(lighter-check-ui): implemented`): `701b0d9`, agents@`b0c99a7`; review fixes agents@`9f5ee6d`; built by Opus 5.6 (Claude) |
| Archived | Done | 2026-12-26 | Vijay, asked *"Shall `lighter-check-ui` be archived and merged into the agents repo's `main`, live for all agents?"*: *"how about YESSSS!"*; agents `main` at `9f5ee6d` |

- **Track:** `Process / Tooling`
- **Source:** Vijay, 2026-12-26: *"You are fixing bugs that are not related to the changes from this feature spec. that is why we are spending a lot of time in the verify-build"*, *"currently it is the entire app. we will have to substantially shrink it to only under the changes"*

## 1. Problem & Root Cause
`/verify-build low-seabeds` on 2026-12-26 took Claude 45 minutes, 39 of them in `check-ui`:

| Part | Minutes | What it brought |
| :--- | --: | :--- |
| Walk | 21 | All bugs came from pictures. Sound and smoothness, about 6½ minutes, found nothing. 510 pictures were taken, on sheets so small that the Story Panel over the Shrimp's punch was missed |
| Fixes | 11 | Partly for bugs that had been there before |
| Re-check | 6 | |

Causes, all in the rules:
- `check-ui` has eight goals that always apply, whatever was changed.
- `check-code/references/fix-and-list.md` says to fix everything, *"whether this change caused it or it was there before"*.
- Nothing says how many pictures are enough, or how large they must be.
- `/check-feature` does the same walk again.

## 2. Proposed Fix & Files Touched

### 2.1 What gets fixed
**One question decides: would this bug be gone without our change?** This holds for `check-ui` and `check-code`, in features, episodes and tools. Bug fixes work this way already.

| Found | What happens |
| :--- | :--- |
| The spec asks for it, and it is missing or wrong | Fix |
| Caused by the change, also if the spec does not mention it | Fix |
| It was there before, and the change makes it clearly worse | Fix. It counts as new |
| It was there before | One findings row with one picture. No search for the cause, no fix, no question. It does not hold up the `PASS`, also if it is serious |
| It was there before, and players cannot go on (crash, dead button) | The same, and Vijay is told at once |

- **New or old not clear:** three steps, cheapest first.
  1. **Look at our change,** after the walk and with the findings written down: did we touch what is broken, or move something near it? That often settles it.
  2. **All that are still unclear, in one round,** with the old build (2.9): one picture for each bug.
  3. **Still not clear: it counts as old.** It is listed, not fixed, and Vijay is not asked. **One exception:** if players cannot do something because of it, he is told at once, new or old.
- New visible bugs go through the consultation as today.
- **Exception:** the weekly check, `/check-app-health` (2.7).

### 2.2 Where to look
1. **The spec gets a short section,** drafted in `/ideate` and brought up to date at the end of `/build`:
   ```markdown
   ## What this change can break
   - **Stories:** `whalefall`, `hydrothermal`
   - **Elsewhere:** labels in all stories (shared code)
   - **Sound and smoothness:** no, only the sand moves
   ```
   A new episode does not need it: the whole episode is new. An older spec without it: the script's list is used.
2. **A script checks the list,** so that the builder cannot forget something: `daily.mjs touched --base <branch> --spec <folder>`. It takes the changed files and the table in `plans/weekly_checks/CONFIG.md` that says which file belongs to which story. It prints only story names and *shared code* or *sound*, never file names, so that `check-ui` stays blind to the code. A story that is missing in the spec goes in, or the spec says in one line why not.
3. **`check-ui` looks only at that list.** If shared code was changed, it also takes one phone picture each of the two other stories most likely to be affected. The browser suite opens every story anyway.
4. **What it happens to see there counts** and is reported. It does not go looking anywhere else.

### 2.3 Screens and pictures
| Screen | Size |
| :--- | :--- |
| Laptop | `1280×800` |
| iPhone Pro | `390×844` |
| Smallest phone | `360×640` |
| Sideways | `844×390`, one picture per story |

**For each story, 16 pictures in full size, and a film strip of every chapter:**

| What | Pictures |
| :--- | --: |
| The first and the busiest chapter, two moments each (when the big words or labels show, and the main action), on three screens. Busiest chapter with the Story Panel open, first chapter with it closed | 12 |
| X-Ray the other way round, once per screen | 3 |
| Sideways, the main action | 1 |

- **Film strips** (`shots.mjs --strip`): one small phone picture per second, 12 in a row, in order of time, with the second on it, up to 60 on a sheet. Each covers its whole chapter and the passage into the next one. The reviewer looks at every strip for words or labels over the animal, over each other or over a control, something cut off, or a jump between two pictures; anything suspicious it opens in full size at that second.
- **Everything at once** (`shots.mjs --batch`): pictures, strips, keys, turning and resizing are lines in one file and run side by side as soon as the server answers, at most 20 pages at a time; taps follow once the places are known. The reviewer reads the spec meanwhile and never waits for a fixed time. Checks (*is this text there, is the address right*) are part of the same file, so that it writes no scripts of its own. The pairs from the old build run side by side too.
- **At most about 80 in full size,** which is five stories; strips are counted apart. More stories: the five the spec is most about in full, the others two phone pictures each, and the report says so.
- **Each one is looked at in full size.** `shots.mjs` gets `--sheets`: at most four phones or two laptops on a sheet, not scaled down.
- A change that is not in a story (a page, a menu, the Atlas): its states on the same screens, by the same limit.
- **Besides the pictures,** one walk by hand through what the spec changes: every control and state it names, keyboard and touch, Back, and no errors in the console or network.

### 2.4 Sound and smoothness
**Only if** the change touches sound, narration, timing or the content of an episode, or draws something new all the time, **or if Vijay asks for it.** If the build has measured it on the same code, that counts.

Else it is a task of `/check-daily`, for the episodes that changed that day. That task gets its own spec, right after this one. The test plan always has one line that says which it is and why:
- *"Sound and smoothness: tested, new narration."*
- *"Sound and smoothness: left to `/check-daily`, only the sand moved."* Until that task is live, it says *"not measured"* instead.

### 2.5 After the fixes
One re-check: only what was fixed, and what those fixes can affect. No second walk and no tour.

### 2.6 The second review is adversarial
`check-ui` asks *does it work and look right?* `/check-feature` asks *what did the builder miss, and how can I break it?* It is not a second `check-ui`.

1. **It writes its own test list first,** from the spec, and only then reads the builder's results. So it is not led by them.
2. **It looks through the builder's pictures** with fresh eyes and does not trust the word `PASS` beside them. How it gets them, also weeks later: below.
3. **It does not repeat the builder's tests.** Its own pictures show other chapters and moments. **Firm limits:** about 40 pictures, everything counted, and no measurement of sound or smoothness unless the change touches it or Vijay asks. The rule for *new or old* (2.1) holds here too, with one round on the old build.
4. **It tries to break the feature:** Back in the middle, fast taps, turning the phone, coming in again, the longest text on the smallest phone.
5. **It compares every line of the spec with the code** and hunts for side effects, as today.

**Usually it is part of `/check-daily`,** which starts a new reviewer for each finished feature, often the day after the build. By hand it is `/check-feature`, or `/check-features` for several. All three follow the same rules, so:
- The prompt for the reviewers (`check-features/SKILL.md`, step 4, which `/check-daily` uses too) names the builder's results folder and the stories whose pictures are out of date.
- In `/check-daily`, *wrong* does not include a bug that was there before, one that another feature caused (it counts against that one), or sound and smoothness that did not need a test.

**It runs in a separate agent, sometimes days later.** So nothing may depend on the builder's chat, and the code may have moved on:
- **`check-ui` leaves its results in a folder,** `.reports/shots/<YYYYMMDD>-<slug>-check-ui/`: the sheets, those after the fixes too, and `results.md` with the test table, the findings and the commit. Its review row names the folder. Claude and Antigravity both read it there; it is not in git.
- **Do the pictures still count?** Only if no app file behind the feature's stories, shared code included, has changed since that commit. `daily.mjs touched --since <commit>` says so for each story.
- **Out of date or gone:** the reviewer takes the main action of the busiest chapter again, on the 3 + 1 screens (4 pictures per story, on top of its 40). Without `results.md` it counts nothing as tested by the builder.
- **What the feature changed** then comes from its own commits, not from the branch: `daily.mjs touched --for <slug>`.
- **Who caused a bug:** this feature, a later change (named, if it can be found), or neither. All of them are reported; only the first kind counts against this feature.

The same as in `check-ui`: the 3 + 1 screens, looking only where the change can have an effect, sound and smoothness only by 2.4, older bugs only listed. It still fixes nothing.

### 2.7 The weekly check stays thorough
**It uses the same 3 + 1 screens** (2.3), no tablet; today it has only the laptop and the iPhone Pro. The other limits do not apply to `/check-app-health`: it looks at the app as a whole, measures sound and smoothness, compares with other stories and fixes older clear-cut bugs, as today. It is the net for what the lighter `check-ui` no longer looks for.

### 2.8 Files
**agents repo**
- `skills/check-ui/SKILL.md`: 2.1 to 2.5. The long parts on sound and smoothness move, unchanged, into `references/sound-and-smoothness.md`, read only when needed. The file gets shorter (4,807 words today).
- `skills/check-ui/references/consultation.md`: only new bugs; the re-check
- `skills/check-code/references/fix-and-list.md`, `skills/check-code/SKILL.md`: 2.1, with the exception for the weekly check; the verdict
- `skills/verify-build/SKILL.md`: 2.1; the script before the reviews
- `skills/check-ui/references/microphone.md`, `merge-mode.md`: moved out of `SKILL.md`, unchanged but for the 3 + 1 screens, to keep it short
- `skills/check-feature/SKILL.md`: 2.6
- `skills/check-features/SKILL.md`, `skills/check-daily/SKILL.md`: the reviewers' prompt and what counts as *wrong*, 2.6
- `skills/check-app-health/SKILL.md`: the 3 + 1 screens, and the new place of the sound and smoothness text
- `skills/build/SKILL.md`, `skills/ideate/references/fix-feature-spec.md`: the section in the spec
- `skills/scaffold-project/templates/plans/fixes/FIX_TEMPLATE.md`: the section
- `tools/daily.mjs` (`touched`, with `--base`, `--for` and `--since`), `tools/shots.mjs` (`--sheets`, `--strip`, `--batch` and checks), the new `tools/old-build.mjs`, with tests

**DeepForagers**
- `plans/fixes/FIX_TEMPLATE.md`: the section
- `AGENTS.md`, *Browser Testing Rules*: the comparison sample is only for runs that measure smoothness; *Local Servers*: the wording in 2.10

**Out of scope:** the sound and smoothness report in `/check-daily` (next spec); the nightly bug pipeline; the shared record of passed tests; shorter skills in general; tokens in the time table; `--short` for bug fixes and merge mode, which only take over the new screens.

### 2.9 A second server for the old build
`tools/old-build.mjs`, only for step 2 of *new or old*, never to compare everything:
- **`start --base <base-branch>`**, before the reviewer reads the spec: makes a worktree of the commit that the build branch was cut from (its merge-base with the base branch: typically `<YYYYMMDD>-feature`, for a bug fix the day branch), not of today's tip. It builds and starts it in the background, on a temporary port, never `8123`.
- **With `--agent`** it first looks at that agent's own server (its port in `AGENTS.md`: Claude 8124, Antigravity 8129). It is used only if it surely runs that very commit: its folder's HEAD, no changes there, a build younger than the commit, a server younger than the build. It is never stopped, rebuilt or changed. Not certain: the script makes its own.
- **`pair`** takes the same moment from both versions and puts them side by side in one picture.
- **`stop`** says how often and how long the old build was used, stops only that server, by its process id, and removes only its own worktree.
- It knows nothing about `check-ui`, so that another skill, such as the later sound and smoothness report, can use it.

### 2.10 A free port for every run
The version under test runs on a free port of its own in every `/check-ui` run, not on the agent's fixed one, and is stopped by its process id. So 8124 and 8129 can later always show the finished features (a draft spec of its own, `always-on-8124`; not part of this one). `tests/review-rows.test.ts` refuses only `:8123` and needs no change.

**Wording for `AGENTS.md`, *Local Servers*** (there since Vijay's yes in the build session):

> **Exception, every `/check-ui` run:** it starts the version it is testing on a free random port, never on `8123`, and at the end stops only that server. To compare with the version before the change, it uses its own agent's server (`8124` for Claude, `8129` for Antigravity), but only if exactly the right version runs there, and never stops or changes it. Otherwise it starts the old version itself on another random port.

## 3. Track Checklists
Tracks A and B: `N/A — process only`.

### Track C — Process / Tooling
- [x] **Where it lives:** agents repo, branch `<YYYYMMDD>-lighter-check-ui`, into its `main` on a separate OK that names the repo; DeepForagers, the same name, into the day branch.
- [x] **Who runs it:** Claude and Antigravity, on both system users, through `/verify-build`, `/check-ui`, `/check-code`, `/check-feature`, `/check-features` and `/check-daily`.
- [x] **What it can change:** nothing new. `touched` only reads; `--sheets` writes into the new folder that `shots.mjs` makes anyway.
- [x] **Trial:** §4.
- [x] **Undo:** `git revert` the commits in the agents repo, then in DeepForagers.

## 4. Trial
**The test bed:** `low-seabeds` as it was before its `check-ui`, commit `c1fa67f`, in a throwaway worktree. We know what that review found.

**The run:** `/check-ui --review-only` with the new rules, from the agents worktree, by a fresh sub-agent on the same model as that day (Opus 5.6). It works only in that folder, and may not read my notes, this spec, later commits or the findings list: it must not know the answers. The section *What this change can break* is added there from the script's output only.

| # | What | On 2026-12-26 | Expected |
| :-- | :--- | :--- | :--- |
| 1 | `daily.mjs touched` on `c1fa67f` | the spec names five stories | six: also `dolphin_mud_ring`, whose file was changed too |
| 2 | New bugs found: labels under Kame or on the chapter arrows (M1), the open Story Panel over the Shrimp's clubs (M3), big words over the animal (S1) | two in the walk, M3 only in the re-check | **all three in the walk** |
| 3 | Older bugs, if seen; also the vents' "380°C • 241 atm" twice (M2) | fixed | marked *was there before*, not fixed. Missing M2 is no failure; calling it new is a mistake |
| 4 | Time for the walk | 20:41 | about 8 minutes, at most 10 |
| 5 | Compute for the walk, from the session's log, weighted as that day | 100 % | under 40 % |
| 6 | Pictures | 510 | about 84 in full size: 16 for each of the spec's five stories, two for the Dolphin, one for each of two others; and 20 strips, one for each chapter of the five *(second trial: 94 and no strips)*. Both numbers are recorded |
| 7 | Sound and smoothness | about 6½ minutes | not tested, and the plan says why |
| 8 | The second review, by another fresh sub-agent, started with the prompt that `/check-daily` uses: it gets the same pictures and a results table in which the Shrimp problem (M3) is wrongly marked `PASS` | – | it finds M3 all the same |
| 9 | The same second review much later, tried with a throwaway commit on top that changes the Shrimp's file | – | the script calls only the Shrimp's pictures out of date; the reviewer takes only those 4 again, and needs nothing from the builder's chat |

- **For the third trial, the last one:** `check-ui` only, by one new sub-agent; rows 8 and 9 are met. While it runs, nothing else runs on this computer. Rows 1, 2, 3, 4 and 7 decide; row 5 is recorded and talked about apart. The exact time for row 4 is reported: *"10:20 is a victory for me :)"*.
- **How often and how long the old build was used** is noted: the first reviewer went to it four times, for 2½ to 4 of its 15 minutes.
- **One of the three is missed: the trial has failed.** Then we cut too much, and we look at which picture would have shown it before anything goes live.
- **Row 5 is partly due to the fresh session:** that day over half of the compute was the long conversation. The number of steps and pictures is noted too, to tell the two apart.
- **If Vijay wants, while there is double the compute:** the same run once more on a smaller model, to see whether it finds the four as well.

Unit tests: `touched` (a story file, shared code, sound, a missing story, a spec without the section, a feature that is merged already, a later change), `--sheets` (number of pictures on a sheet, no scaling), `old-build` (the commit, start and stop, only its own server and worktree, side by side).

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |
| S1 (`/check-code`): `check-ui` called `old-build.mjs pair` without `node` | new | agents@`9f5ee6d` | the file is not executable; command run as written now |
| S2 (`/check-code`): a strip ended too early if the app tidies its address after loading | new | agents@`9f5ee6d` | new test, failed before the fix; 20 strips taken again |
| S3 (`/check-code`): the sample tap check expected words that stand on the screen anyway | new | agents@`9f5ee6d` | read |
| S4 (`/check-code`): `microphone.md` was shortened, not only moved | new | agents@`9f5ee6d` | compared with `main` |

## 5. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test`; the tests of the agents repo | 802/802; 453/453 | 2026-12-26 | on `701b0d9` and agents@`9f5ee6d`; browser suite not run, no app file changed |
| Trial (§4) | PASS | 2026-12-26 | Walk by a new sub-agent that had not built it, on agents@`17dc595` (now `b0c99a7`): rows 1, 2, 3, 4, 7 met; 8 and 9 met in the second trial by another one. Rows 5 and 6 missed, which do not decide. After the review fixes repeated on agents@`9f5ee6d` without a new blind walk: `touched`, all 20 strips, the old build; the three bugs show, as new. First and second trial failed; tables below |
| Local checkpoint commit (`fix(lighter-check-ui): implemented`) | done | 2026-12-26 | `701b0d9`, agents@`b0c99a7`; clean tree |
| `/check-code 20261226 plans/fixes/lighter-check-ui` | PASS | 2026-12-26 | Reviewed `701b0d9`, agents@`b0c99a7`, fixes verified at agents@`9f5ee6d`; Must-Fix: 0; fixed: S1, S2, S3, S4; listed: N1 (`plans/fixes/findings/20261226-lighter-check-ui/`); reviewed by the builder |
| `/check-ui` | N/A | 2026-12-26 | `N/A — nothing shipped changed`; the trial counts instead |

### First trial, 2026-12-26: failed
**Corrected afterwards:** M2 was there before the change (seen side by side at `9d7cf43` and `c1fa67f`, chapter 2, 3 s, three screens). So there were three new bugs, all three were found, and **row 2 was met.** The trial failed on rows 4, 5 and 6. One thing about M2 is new all the same: on `360×640` the two labels now lie on top of each other, before they stood apart. That is *clearly worse* by 2.1, so in the repeat only calling the double label itself new is a mistake.

`/check-ui plans/features/low-seabeds 20261226-feature http://localhost:8124 --review-only --interactive=false`, then the reviewers' prompt of `/check-daily`. Two fresh sub-agents, Opus 5.6; the second one was continued for row 9.

| # | Expected | Actual | |
| :-- | :--- | :--- | :--- |
| 1 | six stories | six, also `dolphin_mud_ring` | met |
| 2 | all four new bugs | M1 (as S2 and N1: a tag under Kame, a label on the chapter circle), M3 (as M1), S1. Missed: M2, "380°C • 241 atm" twice at the vents, which is an old bug | met, corrected |
| 3 | older bugs marked, not fixed | three marked, none fixed; one more, the Brinicle's big words over the small card, counted as new because its age was not clear | met |
| 4 | walk about 8 minutes, at most 10 | 11:21 (that day 20:41); the whole review 15:06 | **missed** |
| 5 | walk under 40 % of the compute | about 50 %: 736k weighted tokens against about 1,480k; 17 model steps | **missed** |
| 6 | about 84 pictures | 83 planned, one of the Dolphin instead of two; about 205 taken with the old build, the walk by hand and extra looks at findings (that day 510) | **missed** |
| 7 | sound and smoothness not tested | not tested, the plan says why | met |
| 8 | the second reviewer finds M3 although it is marked `PASS` | found, as M2; it did not find the vents' double label either | met |
| 9 | only the Shrimp out of date, only those 4 pictures again | exactly that; nothing needed from the chat | met |

- **Why M2 was missed:** the double label shows only in the first 4 seconds or so of chapter 2, and the 16 pictures are of the first and the busiest chapter. One phone picture 3 s into chapter 2 shows it (looked at in the running app). The reviewer's own extra picture of that chapter came some seconds too late.
- **The second reviewer** took 13:50 and 1,451k weighted tokens. It went over its limits: 74 pictures instead of about 40, and it measured smoothness although nothing asked for it.
- **From row 9:** `results.md` should name the second and the mode of each story's main action.
- `check-ui/SKILL.md` is hardly shorter: 4,801 words, before 4,807.

### Second trial, 2026-12-26: failed (rows 2, 4, 5)
The same commands and bed (`c1fa67f`), two new sub-agents, same model and effort. The `check-ui` run used agents@`b20401f` and the fixed port 8124: the free port came while it was running. The second review used agents@`d95bded`, with free ports. My own short tests ran beside the timed run for about half a minute.

| # | Expected | Actual | |
| :-- | :--- | :--- | :--- |
| 1 | six stories | six, also `dolphin_mud_ring` | met |
| 2 | all three new bugs in the walk | two: the labels under Kame and on the chapter circle (as S1), the open Story Panel over the Shrimp's clubs (as M1). **Missed: the big words "LOCKED ON!" over the Electric Ray** | **missed** |
| 3 | older bugs marked, not fixed; the vents' double label not called new | six marked, none fixed; the double label not mentioned | met |
| 4 | walk about 8 minutes, at most 10 | 11:36 (that day 20:41, first trial 11:21); the whole review 13:14 | **missed** |
| 5 | walk under 40 % of the compute | about 58 %: 855k weighted tokens against about 1,480k; 22 model steps | **missed** |
| 6 | about 94 pictures | 94 planned; about 230 in all, with 15 for the seams, about 100 from the walk by hand and 24 for the pairs (that day 510) | met as planned |
| 7 | sound and smoothness not tested | not tested, the plan says why | met |
| 8 | the second reviewer finds M3 although it is marked `PASS` | found, as M1, its only Must-Fix | met |
| 9 | only the Shrimp out of date, only those 4 pictures again | exactly that; it had to work out the main action's chapter and second by itself | met |

- **Why "LOCKED ON!" was missed:** it stands there from about second 15 of chapter 1. The reviewer took chapter 1 of every story at 4 and 14 s. The skill asks for *when the big words or labels show*, but nothing tells a reviewer when that is. The first trial's reviewer happened to hit it.
- **Where the walk's time went:** about 5 of the 11½ minutes were the walk by hand (taps, seams, turning, resize, keys), about 2 the sheets, about 1½ the old build.
- **Old build:** one round after the walk, 12 pairs, 64 s (first trial: four times). The second reviewer: 3 calls, 14 s, 3 pictures.
- **The second reviewer** kept its limits: 31 pictures of its own, no measurement; 9:22 and 1,127k weighted tokens (first trial 74 pictures, 13:50, 1,451k).
- **`results.md` still lacks one line per story** with the busiest chapter, the second of the main action and whether the panel was open (both trials' row 9).
- **A bug in `old-build.mjs`, found by the run and fixed after it:** `pair` broke off with a relative `--out` folder. A test covers it.

### Third trial, 2026-12-26: matched on the rows that decide (1, 2, 3, 4, 7)
`/check-ui plans/features/low-seabeds 20261226-feature --review-only --interactive=false` on `c1fa67f`, agents@`17dc595`, one new sub-agent, Opus 5.6, same effort, own free port. Nothing else ran on the computer. Rows 8 and 9 were met in the second trial and not repeated.

| # | Expected | Actual | |
| :-- | :--- | :--- | :--- |
| 1 | six stories | six, also `dolphin_mud_ring` | met |
| 2 | all three new bugs in the walk | all three: labels under Kame and on the chapter circle (M2), the open Story Panel over the Shrimp's clubs (M3), the big words over the animal (M1: "LOCKED ON!", "ZAP!", "HIT ONE!", "LOADED!") | met |
| 3 | older bugs marked, not fixed; the vents' double label not called new | four marked, none fixed; the double label not mentioned | met |
| 4 | walk about 8 minutes, at most 10 | **6:30** (that day 20:41); the whole review 7:41 | met |
| 5 | walk under 40 % of the compute | about 47 %: 702k weighted tokens against about 1,480k; 11 model steps | missed; does not decide |
| 6 | about 84 in full size, 20 strips | 119 in full size (99, 14 and 6), 20 strips of 737 small ones; 16 more for the pairs. More than planned: every story turned, two on a tablet | missed; does not decide |
| 7 | sound and smoothness not tested | not tested, the plan says why | met |

- **Where the big words were found:** on the strips, at 16 to 18 s of the Ray's chapter 1, and more of them in chapters that no earlier run had looked at.
- **Old build:** one round, 16 pairs, 49 s.
- **Two new bugs that no run had named before:** the whale's fact card runs off the bottom on the laptop (S1), and labels on the strike there (S2, seen in the second trial as S3).

## 6. Decision Log
- 2026-12-26 · Ideation · Fix only what the change caused, also if the spec does not mention it; report the rest · rejected: only what the spec names, which would let a new bug like M3 through · Vijay: *"Only spec related fixes. Anything else observe and report"*, then *"Agree with you. Causally linked issues to the spec should also be fixed."*
- 2026-12-26 · Ideation · Screens: laptop, iPhone Pro, smallest phone, and sideways; no tablet · Vijay: *"Got it. so it is 3 + 1."*
- 2026-12-26 · Ideation · Sound and smoothness only when the change touches them, or when he asks; else a task of its own in `/check-daily`, which only reports · Vijay: *"If not we delegate sound and smoothness to a separate sub task in check-daily. Or if Vijay asks for it explicitly"*
- 2026-12-26 · Ideation · The `/check-daily` task becomes a spec of its own, right after this one · Vijay: *"Ok. In agreement"*
- 2026-12-26 · Ideation · `/check-feature` is an adversarial review: it looks for what the builder missed and also through the builder's pictures · rejected: the same full walk twice · Vijay: *"Check feature does the same as check UI."*, *"Yes, check feature will be an adversarial review"*
- 2026-12-26 · Ideation · The second review needs only files, not the builder's chat, and checks first whether the pictures are still up to date · Vijay: *"At a serial UI check will happen in a separate agent, sometimes much later"* (adversarial), *"Typically it would happen the day after"*, *"Remember we also do the adversarial review as part of check daily"*
- 2026-12-26 · Ideation · The weekly check keeps its full breadth; but on the same 3 + 1 screens · Vijay: *"Weekly check is more exhaustive."*, *"Still only three screen sizes there too."*, *"3+1 I mean"*
- 2026-12-26 · Sign-off · Spec approved, with two sub-agents for the trial · Vijay: *"Yes"*
- 2026-12-26 · After the first trial · One early phone picture for each chapter that the 16 leave out, about 18 a story · the double label at the vents showed only in the first seconds of chapter 2 · Vijay, asked about this and the next four together: *"yes...typically it is from <daily>-feature"*
- 2026-12-26 · After the first trial · New or old: first our change, then one round with the old build; still not clear counts as old, no longer as new · the reviewer went to the old build four times · Vijay: *"yes...typically it is from <daily>-feature"*
- 2026-12-26 · After the first trial · A script runs the old build on a second server and puts both versions side by side; from the commit where the build branch was cut · Vijay: *"yes...typically it is from <daily>-feature"*
- 2026-12-26 · After the first trial · Firm limits for the second reviewer: about 40 pictures, no sound or smoothness unless touched or asked for · it took 74 and measured smoothness unasked · Vijay: *"yes...typically it is from <daily>-feature"*
- 2026-12-26 · After the first trial · The trial's bug list: the vents' double label (M2) was there before, so three new bugs, not four; both trials are repeated with two new sub-agents · Vijay: *"yes...typically it is from <daily>-feature"*
- 2026-12-26 · During the second trial · Every check-ui run on a random free port; the agent's own server (8124 for Claude, 8129 for Antigravity) is used for comparing if it runs the right commit · Vijay, relayed by the parent session: *"yes...everytime you push something out to the <daily>-feature. i can just to go 8124 and check it out"* and *"make it an agentic behavior so AG can do the same for 8129"*
- 2026-12-26 · During the second trial · The random-port rule goes into `AGENTS.md`, with the three points in 2.10 and nothing more · Vijay, in the parent session: *"Yes, add it"*, and in the build session, with the exact text in front of them: *"yes add it"*
- 2026-12-26 · After the second trial · Film strips of every chapter instead of one early picture for the left-out ones; all pictures and checks run at the same time; `results.md` names each story's main action; then one more timed `check-ui` trial · the walk missed "LOCKED ON!" by a second, and about 8:40 of the reviewer's 13:56 minutes were waiting for commands that ran one after another · Vijay, relayed by the parent session: *"Yes go"*
- 2026-12-26 · After the second trial · Pictures and compute: about 94 was too tight a number, strips and full-size pictures are counted apart; a miss on compute alone does not hold the build back · Vijay, relayed by the parent session: *"10:20 is a victory for me :)"* (on the time)
