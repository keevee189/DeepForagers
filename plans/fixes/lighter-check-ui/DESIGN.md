# Fix Spec: A lighter `check-ui`: only what the change can break (`lighter-check-ui`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-26 | Asked *"Do you approve the `lighter-check-ui` spec?"*, Vijay: *"Yes"* |
| 2a — Build & Polish | Pending | | Trigger: *"Start implementation"* |
| 2b — Checkpoint & Review | Pending | | Commit (`fix(lighter-check-ui): implemented`): |
| Archived | Pending | | |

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

- **New or old not clear:** one picture of the build before the change, at the same moment. All unclear ones together, once, after the walk. Still not clear: it counts as new.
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

**For each story, 16 pictures:**

| What | Pictures |
| :--- | --: |
| The first and the busiest chapter, two moments each (when the big words or labels show, and the main action), on three screens. Busiest chapter with the Story Panel open, first chapter with it closed | 12 |
| X-Ray the other way round, once per screen | 3 |
| Sideways, the main action | 1 |

- **At most about 80,** which is five stories. More stories: the five the spec is most about in full, the others two phone pictures each, and the report says so.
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
3. **It does not repeat the builder's tests.** Its own pictures, at most about 40, show other chapters and moments.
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
- `skills/check-feature/SKILL.md`: 2.6
- `skills/check-features/SKILL.md`, `skills/check-daily/SKILL.md`: the reviewers' prompt and what counts as *wrong*, 2.6
- `skills/check-app-health/SKILL.md`: the 3 + 1 screens, and the new place of the sound and smoothness text
- `skills/build/SKILL.md`, `skills/ideate/references/fix-feature-spec.md`: the section in the spec
- `skills/scaffold-project/templates/plans/fixes/FIX_TEMPLATE.md`: the section
- `tools/daily.mjs` (`touched`, with `--base`, `--for` and `--since`), `tools/shots.mjs` (`--sheets`), with tests

**DeepForagers**
- `plans/fixes/FIX_TEMPLATE.md`: the section
- `AGENTS.md`, *Browser Testing Rules*: the comparison sample is only for runs that measure smoothness

**Out of scope:** the sound and smoothness report in `/check-daily` (next spec); the nightly bug pipeline; the shared record of passed tests; shorter skills in general; tokens in the time table; `--short` for bug fixes and merge mode, which only take over the new screens.

## 3. Track Checklists
Tracks A and B: `N/A — process only`.

### Track C — Process / Tooling
- [ ] **Where it lives:** agents repo, branch `<YYYYMMDD>-lighter-check-ui`, into its `main` on a separate OK that names the repo; DeepForagers, the same name, into the day branch.
- [ ] **Who runs it:** Claude and Antigravity, on both system users, through `/verify-build`, `/check-ui`, `/check-code`, `/check-feature`, `/check-features` and `/check-daily`.
- [ ] **What it can change:** nothing new. `touched` only reads; `--sheets` writes into the new folder that `shots.mjs` makes anyway.
- [ ] **Trial:** §4.
- [ ] **Undo:** `git revert` the commits in the agents repo, then in DeepForagers.

## 4. Trial
**The test bed:** `low-seabeds` as it was before its `check-ui`, commit `c1fa67f`, in a throwaway worktree. We know what that review found.

**The run:** `/check-ui --review-only` with the new rules, from the agents worktree, by a fresh sub-agent on the same model as that day (Opus 5.6). It works only in that folder, and may not read my notes, this spec, later commits or the findings list: it must not know the answers. The section *What this change can break* is added there from the script's output only.

| # | What | On 2026-12-26 | Expected |
| :-- | :--- | :--- | :--- |
| 1 | `daily.mjs touched` on `c1fa67f` | the spec names five stories | six: also `dolphin_mud_ring`, whose file was changed too |
| 2 | New bugs found: labels under Kame or on the chapter arrows (M1), the vents' "380°C • 241 atm" twice (M2), the open Story Panel over the Shrimp's clubs (M3), big words over the animal (S1) | three in the walk, M3 only in the re-check | **all four in the walk** |
| 3 | Older bugs, if seen | fixed | marked *was there before*, not fixed |
| 4 | Time for the walk | 20:41 | about 8 minutes, at most 10 |
| 5 | Compute for the walk, from the session's log, weighted as that day | 100 % | under 40 % |
| 6 | Pictures | 510 | about 84: 16 for each of the spec's five stories, two for the Dolphin, one for each of two others |
| 7 | Sound and smoothness | about 6½ minutes | not tested, and the plan says why |
| 8 | The second review, by another fresh sub-agent, started with the prompt that `/check-daily` uses: it gets the same pictures and a results table in which the Shrimp problem (M3) is wrongly marked `PASS` | – | it finds M3 all the same |
| 9 | The same second review much later, tried with a throwaway commit on top that changes the Shrimp's file | – | the script calls only the Shrimp's pictures out of date; the reviewer takes only those 4 again, and needs nothing from the builder's chat |

- **One of the four is missed: the trial has failed.** Then we cut too much, and we look at which picture would have shown it before anything goes live.
- **Row 5 is partly due to the fresh session:** that day over half of the compute was the long conversation. The number of steps and pictures is noted too, to tell the two apart.
- **If Vijay wants, while there is double the compute:** the same run once more on a smaller model, to see whether it finds the four as well.

Unit tests: `touched` (a story file, shared code, sound, a missing story, a spec without the section, a feature that is merged already, a later change), `--sheets` (number of pictures on a sheet, no scaling).

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 5. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test`; the tests of the agents repo | | | |
| Trial (§4) | | | Command, commit, expected vs. actual; repeated by the reviewer |
| Local checkpoint commit (`fix(lighter-check-ui): implemented`) | | | Clean git tree before review |
| `/check-code <base-branch> plans/fixes/lighter-check-ui` | | | |
| `/check-ui` | | | `N/A — nothing shipped changed` |

## 6. Decision Log
- 2026-12-26 · Ideation · Fix only what the change caused, also if the spec does not mention it; report the rest · rejected: only what the spec names, which would let a new bug like M3 through · Vijay: *"Only spec related fixes. Anything else observe and report"*, then *"Agree with you. Causally linked issues to the spec should also be fixed."*
- 2026-12-26 · Ideation · Screens: laptop, iPhone Pro, smallest phone, and sideways; no tablet · Vijay: *"Got it. so it is 3 + 1."*
- 2026-12-26 · Ideation · Sound and smoothness only when the change touches them, or when he asks; else a task of its own in `/check-daily`, which only reports · Vijay: *"If not we delegate sound and smoothness to a separate sub task in check-daily. Or if Vijay asks for it explicitly"*
- 2026-12-26 · Ideation · The `/check-daily` task becomes a spec of its own, right after this one · Vijay: *"Ok. In agreement"*
- 2026-12-26 · Ideation · `/check-feature` is an adversarial review: it looks for what the builder missed and also through the builder's pictures · rejected: the same full walk twice · Vijay: *"Check feature does the same as check UI."*, *"Yes, check feature will be an adversarial review"*
- 2026-12-26 · Ideation · The second review needs only files, not the builder's chat, and checks first whether the pictures are still up to date · Vijay: *"At a serial UI check will happen in a separate agent, sometimes much later"* (adversarial), *"Typically it would happen the day after"*, *"Remember we also do the adversarial review as part of check daily"*
- 2026-12-26 · Ideation · The weekly check keeps its full breadth; but on the same 3 + 1 screens · Vijay: *"Weekly check is more exhaustive."*, *"Still only three screen sizes there too."*, *"3+1 I mean"*
- 2026-12-26 · Sign-off · Spec approved, with two sub-agents for the trial · Vijay: *"Yes"*
