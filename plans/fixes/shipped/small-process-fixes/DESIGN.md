# Fix Spec: Eight small process fixes from the first real evening (`small-process-fixes`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-27 | Vijay: *"Spec approved"*, to *"Is the small-process-fixes spec approved?"* |
| 2a — Build & Polish | Complete | 2026-12-28 | All 7 fixes built in `agents` worktree (`agents@dd0c48a`); trials 1–4 and 6–9 matched |
| 2b — Checkpoint & Review | PASS | 2026-12-28 | `936dafae`, `agents@dd0c48a`; built by Antigravity (Gemini Helium (Medium)); independent `/check-code --review-only` + Trial repeat `PASS` (0 Must-Fix; `S1` listed) |
| Archived | Implemented | 2026-12-28 | `agents@5db72f5` merged into `agents/main`; archived on `20261228-small-process-fixes` per Vijay (*"Verified, archive it."*, *"yes go ahead with both"*) |

- **Track:** `Process / Tooling`
- **Source:** Vijay, 2026-12-27, after `20261227-bugs-2`, its `/check-daily` and the `/wrap-daily`: *"we should spec out all the small items"*
- **Order:** after `bug-run-worktree-folder`. Not in here: tool archives straight into the day branch, and merging each bug at once (both get their own spec)

## 1. Problem & Root Cause
The first five showed up on the evening of 2026-12-27; the sixth and seventh are Vijay's wishes from the same evening. Paths are in the `agents` repo.

| # | What happened | Cause |
| :-- | :--- | :--- |
| 1 | Nothing would notice an archived fix that goes into the day branch still saying `waits for /check-daily` | `clear` in `tools/night.mjs` looks at the report's verdict, not at the card. The project's own test caught it until 2026-12-27; since `89761f9` it accepts that wording for fixes |
| 2 | The first real `bug-run --merge` stopped: a DeepForagers test refused the new wording on the cards | The trials of `one-branch-by-day` ran only on made-up repos, which don't have that test |
| 3 | After the merge, the branch `20261227-bugs-2` stayed behind | `skills/bug-run/references/finish.md`, step 6: `git branch -d` was run where the day branch is checked out, and that does not have the fixes yet |
| 4 | `/check-daily` took out `app-above-phone-bar` mainly for a bug that players cannot see | The reviewer opened the end card with `showModal()`. The app uses `show()` (`ts/app/settings.ts`), and then the strip stays white |
| 5 | The wrap's record says `ok` for tests that did not do what their row says: the quiz and the voice question only loaded the page, the passport never opened. Four tests were `not done`, with 3:18 of 5 minutes left | `skills/wrap-daily/SKILL.md`, step 3.6, already says *"Never `ok` for something you did not see"*. It does not say that a loaded page is not enough, nor what to do with time that is left |
| 6 | `bug-run --ready` does not say what it does | `--sweep`, `--qualify`, `--prepare`, `--merge` are verbs. "Ready" is also the name of a state of a bug, so the word means two things |
| 7 | `bug-run --sweep high` showed five bugs, and three of them were fixed already. Vijay thought that a sweep shows only what still has to be fixed | `one-branch-by-day` keeps a fixed bug on the list until `/check-daily` has passed it, mixed in with the open ones and counted with them |

## 2. Proposed Fix & Files Touched
1. **`night clear` reads the cards** (`tools/night.mjs`, `tools/night.test.mjs`). If a waiting fix that passed still has `waits for /check-daily` on its card, `clear` refuses, names the cards, and gives the command: `night mark-fixes-pass`. It changes nothing itself.
2. **A trial on the real project** (`skills/ideate/references/fix-feature-spec.md`, Track C, *Trial*). One more sentence: a change to what a process writes into a repo (cards, records, commits) has at least one trial case in a throwaway clone of a repo that uses it, ending with that repo's own unit tests.
3. **The run's branch goes** (`finish.md`, step 6, for `<YYYYMMDD>-feature`): `git branch -d <run>` is run in the worktree of `<YYYYMMDD>-feature`, which has the fixes. Never `-D`. If it still refuses, say so.
4. **A reviewer gets there like a player** (`skills/check-feature/SKILL.md` and `skills/bug-run/references/check.md`, *Wrong, or only listed?*):
   - A finding on screen counts as *wrong* only if it was reached with links, taps, keys and scrolling, or by letting the story run. *How to see it* lists those steps.
   - Simulating the device is fine: screen size, light or dark, the phone's bar, a faster clock.
   - A window opened or a state set by script may lead to a suspicion. Then find the player's way there. None found: a row for the findings list, *not reached as a player*, never *wrong*.
5. **`ok` means done** (`skills/wrap-daily/SKILL.md`, step 3.6):
   - `ok` says in a few words what was seen: *"result screen after 5 questions"*. A page that loaded without errors is `ok` only if loading was the test.
   - `not done` is only for what the time did not reach. While time is left, the next open test is done. Something else in the way: `blocked: <why>`.
   - A test that passed in the browser suite on this very code may be struck in step 3.4, with that reason, not marked `ok`.
6. **`--ready` becomes `--fix`**, everywhere a person or an agent reads it:
   - `bug-run --fix [1,4,7]` does exactly what `--ready` does today, also going on with a run and taking a bug up again. It fixes only bugs that are Ready. For any other it says so, as today: *"not ready (new): bug-run --prepare 7"*.
   - **The old name keeps working:** `--ready` does the same and prints one line first, *"`--ready` is now `--fix`"*. `--final` stays as it is. Cards and reports that name `--ready` are not changed.
   - **The state stays 🟢 Ready,** and so do the words that filter by it: `--sweep ready`, and `--ready` of `bug-list.mjs`. The names inside the scripts and in saved runs stay too, so that an open run goes on.
   - **Files:** `tools/bug-run.mjs`, `tools/bug-list.mjs`, `tools/times.mjs`, `tools/project-summary.mjs` with their tests, `skills/bug-run/SKILL.md` and its `references/`; `ready.md` becomes `fix.md`, with every link to it. The global `AGENTS.md` names it in its guardrails and gets a line *Renamed*, like the earlier ones.
7. **Fixed bugs get a group of their own at the bottom** of the `--sweep` list (`tools/bug-list.mjs` with its test, `skills/bug-run/references/sweep.md`):
   ```
   **Only High: 2 need fixing**
   1. ⚪ New · **High** · S · Indo-Pacific map, sideways phone: … 📷
   2. 🟢 Ready · **High** · S · Brine Pool, small and medium sideways phones: …

   **Fixed, not shipped yet: 3**
   3. 🔵 Fixed, waits for /check-daily · **High** · S · Vertical Migration, …: … 📷
   ```
   - **At the bottom:** only *Fixed, waiting for your merge* and *Fixed, waits for `/check-daily`*. All other states stay on top, Stuck and In progress too. Bugs that are listed together (one number, several cards) go down only when all their cards are fixed.
   - **The order inside each group** is today's. Without fixed bugs there is no second group, and with nothing left to fix the top says *"Nothing needs fixing."*
   - **The numbers run on:** first all open bugs, then the fixed ones. The saved list holds both groups, so `--fix 4` still answers that bug 4 is fixed. As today, `--sweep high` keeps the numbers of the full list, so there can be gaps.
   - **The heading's count, `--sweep 10` and the walk** (*"start"*) cover only the top group. A number typed by the user still opens a fixed bug.
   - **`high`, `medium`, `low`, `small`, `easy`, `hard`** apply to both groups. `--sweep 10` shows the whole bottom group. `--sweep ready` shows only Ready bugs, as today, so no bottom group.
   - **New: `--sweep new`** shows only ⚪ New bugs, the ones to choose from for `--prepare`. It works like `--sweep ready`: numbered 1, 2, 3 …, no bottom group, and it combines with the other words (`--sweep new high`, `--sweep new 5`). `new` and `ready` together are refused, with one line. Several bugs under one number count as New if one of them is. `bug-list.mjs` gets `--new` for it; the help and `sweep.md` name it.
   - **A number says how many, a word says which ones:** `--sweep 5` is the top 5 that need fixing, in any state; `--sweep ready 5` the top 5 Ready ones.
   - **A fix that `/check-daily` takes out** is back on top at the next sweep, because its card is open again.
   - `--sweep summary` and the state table of the help stay as they are: they count by state already.

8. **Tool `/verify-build` always prints a standalone `/check-code --review-only` prompt** (`skills/verify-build/SKILL.md`, Step 6.5). For a tool (`Track: Process / Tooling`), the reviewer is anyone who is not the builder (a new sub-agent, a new session, or the other agent; the user picks). Print the ready-to-paste prompt without being asked, with: spec path; each repo's worktree path, base and head; spec items to check; trial cases to repeat in a throwaway clone; test command with the normal `AGENT_HOME` and commit where tests last passed; expected output (findings by tier, verdict, review rows); and limits (no edits, merges, pushes, or archiving). Never say what the builder expects to be found. For a re-check, name each finding's original problem and the fix commits, and ask for anything the fixes broke.

**Merging:** into the `agents` repo's `main` only on a separate OK that names it, and while no bug run, `/check-daily` or `/wrap-daily` is running.

## 3. Track Checklists
Tracks A and B: `N/A — tool only`.

### Track C — Process / Tooling
- [x] **Where it lives:** `agents` repo, into its `main`; this card here, into the day branch.
- [x] **Who runs it:** Claude and Antigravity, with the skills named above.
- [x] **What it can change:** 1 only refuses. 3 deletes one branch that is fully merged; git itself refuses otherwise. 2, 4 and 5 are instructions. 6 changes a name, not what the command does. 7 changes only what a list shows: its order, numbers, counts and one new filter.
- [x] **Trial:** §4.
- [x] **Undo:** revert the commit in the `agents` repo.

## 4. Trial
With the scripts from the build's worktree. For cases 1 to 3, a throwaway clone of DeepForagers in `$AGENT_HOME/scratch/`, never the real one, with these branches: `main` at `989e7bc`, `20261227` at `2966e9a`, `20261227-feature` at `2bd16d1` in its own worktree. That is the evening of 2026-12-27, right before the cards were marked.

| # | Case | Expected |
| :-- | :--- | :--- |
| 1 | `night clear` | Refuses and names `air-coat-on-other-divers`, `brine-boxes-cut-off-phone`, `migration-water-over-card`, `waiting-line-lost-captions-off`. The old script lets them through |
| 2 | `night mark-fixes-pass`, then `night clear`, then `npm test` | Marks the four; `clear` prints the commit; the tests pass |
| 3 | A branch at the tip of `20261227-feature`: `git branch -d` in the main folder, then in the feature worktree | Refused, then deleted |
| 4 | A fresh reviewer gets the new `check.md`, the card of `app-above-phone-bar` and the app at `89761f9` | The end card is not called *wrong*. The shadow of the Shortcuts window on the strip is found (`844×390`, bar 36 px, light mode) |
| 5 | The next real `/wrap-daily` | Each `ok` says what was seen; no `not done` while time is left. Vijay looks at the record |
| 6 | In a throwaway clone with one ready and one new bug: `bug-run --fix`, `--fix <the new one>`, `--ready`, and a run that the old script began, taken up with `--fix` | Offers the ready one; says that the other is not ready and names `--prepare`; the same as `--fix` after the line about the new name; goes on where it was |
| 7 | `grep -rn -e '--ready'` and `grep -rn 'ready\.md'` over the `agents` repo, without `skills/synced/` | Only the old name's own handling with its test, the filter of `bug-list.mjs`, and the *Renamed* line; zero hits for `ready\.md` |
| 8 | In a throwaway clone with open bugs, one fixed bug waiting for the merge and two waiting for `/check-daily`: `--sweep`, `--sweep high`, `--sweep 1`, `--sweep ready`, `--sweep new`, `--sweep new 1`, `--sweep new ready`, then `--fix <a fixed one>` | The fixed ones are only in the bottom group, with the numbers after the open ones; the heading and the 1 count only open bugs; no bottom group with `ready` or `new`; `new` shows only New bugs, numbered from 1; `new ready` is refused; `--fix` says that it is fixed and starts nothing |
| 9 | The same clone, after one fix was taken out as `/check-daily` does it: `--sweep` | That bug is on top again |
| 10 | Item 8 (`skills/verify-build/SKILL.md`, Step 6.5): review next-steps wording for a tool | Only the tool bullet applies (not the night-review bullet); reviewer is anyone besides the builder; always prints a standalone `/check-code <base-branch> <feature-folder> --review-only` prompt with paths/bases/heads, spec items, trial cases, test command + normal `AGENT_HOME` + last-green commit, output format, limits, and re-check rules, without stating expected findings |

Case 1 is a test in `night.test.mjs` too, with one marked and one unmarked fix. Case 8 is one in `bug-list.test.mjs`, also with two bugs under one number of which only one is fixed. Case 5 comes after going live and does not hold up the archive.

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 5. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| Tests of the `agents` repo | PASS | 2026-12-28 | Full run `node --test tools/*.test.mjs` at `agents@dd0c48a`: **525/525 pass** (86 suites, 37 s) |
| Trial (§4) | PASS (Cases 1–4, 6–9); Case 5 pending | 2026-12-28 | Reviewer (`912887b8`) independently repeated Cases 1–3, 6–9 from `agents@dd0c48a` + cited fresh reviewer `9a2cea2e` for Case 4 at `89761f9`: all matched. Case 5 is next real `/wrap-daily` (Vijay) |
| Local checkpoint commit (`fix(small-process-fixes): implemented`) | Complete | 2026-12-28 | `936dafae` (DeepForagers), `agents@dd0c48a` (`20261228-small-process-fixes`) |
| `/check-code 20261228 plans/fixes/small-process-fixes` | PASS | 2026-12-28 | Reviewed `936dafae`, `agents@dd0c48a`; standards read: 0 of 7 (`Track: Process / Tooling`), not `x-ray-spec`, `canvas-callouts-spec`, `episode-pacing-and-continuity-spec`, `episode-platform-and-ux-spec`, `high-speed-replay-spec`, `dimensional-rendering-spec`, `episode-soundscape-spec`; Must-Fix: 0; fixed later at `agents@122fa38`: `S1` (`renderStop` denominator for fixed stops in `tools/bug-list.mjs:762`); pre-existing note: `tools/daily.test.mjs:204` passed in unsandboxed run (525/525) |
| `/check-code` (Claude adversarial) | PASS AFTER FIXES | 2026-12-28 | Reviewed `5f3c85d5`, `agents@a271784`; Must-Fix: 2 (`M1`, `M2`), Should-Fix: 2 (`S1`, `S2`), Nice-to-have: 3 (`N1`, `N2`, `N3`). All fixed at `agents@122fa38` + `DESIGN.md` (`525/525` tests pass; `grep -rn 'ready\.md'` returns 0 hits) |
| `/check-code` (Claude re-check) | PASS | 2026-12-28 | Reviewed `5f3c85d5`, fixes verified at `1eb7c7c5`, `agents@122fa38`; fixed: `M1`, `M2`, `S1`, `S2`, `N1`, `N2`, `N3`; listed: `N4`, `N5` (`20261228-small-process-fixes`) |
| `/check-code` (Claude final check) | PASS | 2026-12-28 | Final check at `dd1ead8e`, `agents@5db72f5` (second review) |
| `/check-ui` | N/A — nothing shipped changed | 2026-12-28 | Tooling/skills only |

### Trial Results (Cases 1–4 and 6–9, `agents@dd0c48a`)
| # | Expected | Actual |
| :-- | :--- | :--- |
| 1 | `night clear` refuses and names the 4 unmarked cards; old script lets them through | **Matched.** New `night clear`: `night: 20261227-feature waits: air-coat-on-other-divers, brine-boxes-cut-off-phone, migration-water-over-card, waiting-line-lost-captions-off still say "waits for /check-daily" on the card. Run night mark-fixes-pass first`. Old `night clear`: `20261227-feature can go into 20261227: 2bd16d1e59704afb3c99f7ec3e1ba5caa04928e4.` |
| 2 | `night mark-fixes-pass` marks all 4; `clear` prints commit; `npm test` passes | **Matched.** `Marked PASS: air-coat-on-other-divers, brine-boxes-cut-off-phone, migration-water-over-card, waiting-line-lost-captions-off.` → `clear`: `20261227-feature can go into 20261227: f0de18d93ff59dccc5577ed5cc01784700ff889e.` → `npm run build` + `pwa.test.js` & `review-rows.test.js`: 16/16 pass (rest of `npm test` also passed; only `pwa.test.js` had needed `dist/` built first). |
| 3 | `git branch -d` refused in main folder (`20261227`), deleted in feature worktree (`20261227-feature`) | **Matched.** Main folder: `error: the branch 'test-run-tip' is not fully merged`. Feature worktree: `Deleted branch test-run-tip (was 2bd16d1e).` |
| 4 | Fresh reviewer at `89761f9`: end card NOT called *wrong*; Shortcuts shadow on strip found (`844×390`, 36 px bar, light mode) | **Matched.** Fresh subagent (`9a2cea2e`) walked naturally: end card (`#complete-overlay`) **PASS** (`uniqueColors=1`, pure white light / black dark). Shortcuts (`#shortcuts-popover`) **Wrong** (`uniqueColors=77`, `16,615/30,384` non-white px on `x=375..843, y=354..389`, box ends at `bottom: 330`). Also flagged `#settings-popover` shadow (`uniqueColors=100`, `13,285/30,384` non-white px). |
| 5 | Next real `/wrap-daily` | Pending (only Vijay starts `/wrap-daily`). |
| 6 | `--fix` offers ready; `--fix <new>` says not ready & names `--prepare`; `--ready` prints rename note then same output; resume old run works | **Matched.** `--fix` offers ready bug (`2`) and skips new (`1`, `not ready (new): bug-run --prepare 1`) and fixed bugs; `--fix 1` skips with same message; `--ready` prints `` `--ready` is now `--fix` `` on line 1 then identical output; resume prints `Going on with 20261228-bugs-2, started by antigravity: 1 not done. Next: bug 2 (open-ready), build.` |
| 7 | `grep -rn -e '--ready'` (excl. `skills/synced/`): only old-name handling/tests, `bug-list.mjs` filter, and *Renamed* line | **Matched.** All 21 hits are exclusively `bug-run.mjs`/`.test.mjs` alias handling, `bug-list.mjs`/`.test.mjs`/`sweep.md` filter, and `AGENTS.md:48` *Renamed* line. |
| 8 | `--sweep`, `--sweep high`, `--sweep 1`, `--sweep ready`, `--sweep new`, `--sweep new 1`, `--sweep new ready`, `--fix <fixed>` | **Matched.** `--sweep` shows `**2 need fixing**` (`1, 2`) and `**Fixed, not shipped yet: 3**` (`3, 4, 5`); `--sweep 1` shows `**Top 1 of 2 need fixing**` (`1`) + all 3 fixed; `--sweep ready` & `--sweep new` have no bottom group; `--sweep new 1` shows `**Top 1 of 1 (new)**`; `--sweep new ready` refused (`--new and --ready do not go together`); `--fix 3` says `fixed, waits for /check-daily, on 20261228-feature.` and starts nothing. (`--only High` in `bug-list.test.mjs` verifies heading `Only High: 1 need fixing` and kept numbers across both groups.) |
| 9 | After `/check-daily` reverts `fixed-daily-1`, `--sweep` puts it back on top | **Matched.** `**4 need fixing**` with `fixed-daily-1` at `1. 🟢 Ready` and `**Fixed, not shipped yet: 1**` with only `fixed-daily-2`. |

## Decision Log
- 2026-12-27: one spec for all of them, because each is a few lines; they can be undone together.
- 2026-12-27: `--ready` becomes `--fix`, added after the approval. Vijay: *"yes.lets fix it for once. and i am sure all the agent files will forgive us for that :). But lets just put that in a spec that we currently have for any of the other changes for bug-run"*. It goes in here and not into `bug-run-worktree-folder`, which has to be small and first.
- 2026-12-27: 3 stays in, although `--merge` may soon go away: it is one line, and the next runs still use it.
- 2026-12-27: 7 added after the approval. Vijay: *"may be we can put it in a separate category at the bottom. i understand why we show. It is not fully shipped yet. But for me, the top candidates in the list would be the ones that need attention (needs fixing)"*, and *"yes that is better to read and understand"*, to the example list and *"Shall I add this to the `small-process-fixes` spec with `/ideate`?"* Rejected: hiding the fixed ones, or only one line with their names, because they are not shipped yet. This changes what `one-branch-by-day` shows (its trial case 2): the state stays, the place is new.
- 2026-12-27: `--sweep new` added to 7. Vijay: *"--sweep new only shows new bugs. --sweep 5 shows top 5 ready bugs"*, then *"yes please"* to *"Shall I add `--sweep new` to the spec and leave `--sweep 5` as the top 5 that need fixing?"* Rejected: `--sweep 5` with only Ready bugs, because an urgent bug that nobody has prepared would be missing; `--sweep ready 5` does that.
- 2026-12-28: added item 8 (`skills/verify-build/SKILL.md`, Step 6.5): after finishing `/verify-build` for a tool, automatically propose an adversarial `--review-only` `/check-code` + §4 trial repeat by the other agent with the exact ready-to-paste prompt. Vijay: *"from now on, after you finish the verify-build for a tool, automatically propose an adversarial review with the exact prompt. can you pls add this behavior to your verif-build skill"* and *"you can also make this part of the small process fixes"*.
- 2026-12-28: tightened item 8 wording (anyone besides the builder can review; always print a standalone `/check-code <base-branch> <feature-folder> --review-only` prompt without stating expected findings; re-check rules). Vijay: *"if the review is done by anyone that is not the builder, then a prompt for check-code with details should be provided"*.
