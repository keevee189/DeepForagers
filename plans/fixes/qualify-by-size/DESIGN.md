# Fix Spec: Findings by size, app bugs first, in `bug-run --qualify` (`qualify-by-size`)

> **How to use:** Process/tooling spec. *"Spec approved"* moves `Fix Spec` to `Implementation Ready` and commits `spec(qualify-by-size): approved`, then stops.

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-27 | Vijay: *"Spec approved"*, to *"Is the qualify-by-size spec approved?"* |
| 2a — Build & Polish | Done | 2026-12-27 | Built in agents worktree (`d2caf7d`), Trials 1–8 matched; ready for `/check-code` |
| 2b — Checkpoint & Review | In progress (builder `/check-code` PASS; awaiting independent Claude `/check-code` & trial repeat) | 2026-12-27 | Commit (`fix(qualify-by-size): implemented`): `agents@d2caf7d`; built by Gemini Helium (Medium). |
| Archived | Pending | | |

- **Track:** `Process / Tooling`
- **Source:** Vijay, 2026-12-27: *"can you also qualify the bugs in the qualify list based on t-shirt size"*, *"so we need a bug-run --qualify small, medium feature"*, *"we should be able to do bug-run --qualify S,L,XL - based on the t-shirt size"*

## 1. Problem & Root Cause
`bug-run --qualify` shows every finding without an answer in one list, worst first. Vijay uses it to pick the bugs for the next run. On 2026-12-27 that was hard, with 29 findings:
- **No sizes.** He can't see which ones are quick. The four sizes exist since `bug-sizes`, but only for bugs that have a card.
- **Most of them can't go into a bug run.** 17 of the 29 were about tools and tests, 12 about the app.
- **Some were gone already.** Two of the 12 no longer showed in fresh pictures.
- **He could not always see the bug himself.** One needs X-Ray on, which nobody had told him, and one he looked at on a server that ran another version.

**A size filter alone would not have helped that day:** all 29 were S or M. So the size comes together with the other three.

## 2. Proposed Fix & Files Touched

### 2.1 The command
| Vijay types | He gets |
| :--- | :--- |
| `bug-run --qualify` | The app bugs, each with its size |
| `bug-run --qualify S` | Only the small ones |
| `bug-run --qualify S,L,XL` | Any mix of the four letters, here all but M |
| `bug-run --qualify tools` | The findings about tools and tests |
| `bug-run --qualify tools S,M` | Both together, in any order of the words |

- Commas or spaces, capital or small letters.
- **`small`, `medium`, `large`** are not taken: the help says *"Use the letters: `bug-run --qualify S,M`"*. `small` already means the cards for the local model in `--sweep`.
- Anything else, numbers too, leads to the help as today, and starts nothing.

### 2.2 App, or tools and tests
The script decides by the *Where* of the row, without backticks. It is about **tools and tests** if it begins with `tools/`, `skills/`, `tests/` or `/check-`. **Everything else is an app bug,** so a row that the rule does not know is shown and not hidden.

The list ends with one line for the other group: *"17 more about tools and tests: `bug-run --qualify tools`"*.

### 2.3 Size, then filter, then pictures
1. **The script lists** the findings of the group, with the text of each, as today.
2. **The agent sizes each one** by `skills/bug-run/references/size.md`: it looks at the code for the likely cause, reading only, a minute or two each. When in doubt, the higher size. For tools and tests, the files of the tool count as code files.
3. **The script filters** and prints the table (2.4), with what it left out.
4. **The agent takes fresh pictures** of the bugs in the table, all in one go, on one server of its own: *still there*, *no longer seen* or *not checked*, with the reason for the last one. The other questions of today's `qualify.md`, step 1, stay.

All findings have to be sized, also for `--qualify S`, because the sizes are not saved. Only the pictures get fewer with a filter.

**How the script learns it:** the agent writes `looked.json` in its scratch folder, and gives it to the script with `--looked <file>`: for each finding `<list> <id>` its `size`, a `why` of a few words, and later `seen` and `how`. Sizes are not written on the findings list: the format of the rows stays as it is, and no review has to give a size.

**A finding without a size** in that file is always shown, with `–`, whatever the filter: it must not get lost. An unknown size, or a finding that is not on the list, is an error that names it.

### 2.4 The table
Vijay sees this first, before any question (sizes and words are an example):

> **9 app bugs wait for your answer** · looked at `990b2c9`
>
> | # | Size | Bug | Now | How to see it |
> | --: | :-- | :--- | :--- | :--- |
> | 1 | S? | Vertical Migration, ch 1–2: Isolume label cut off | still there | 844×390, X-Ray off |
> | 15 | M? | Hammerhead: labels lie on the big splash word | still there | 844×390, X-Ray off |
> | 16 | S? | Brinicle: an animal swims over the small panel | no longer seen | 844×390, X-Ray off |
>
> Left out: 2 M.
> 17 more about tools and tests: `bug-run --qualify tools`
> 5 bugs are ready, so the next run is full.

- **Numbers:** always those of the full list, with or without a filter or `tools`. So there are gaps, and bug 15 stays bug 15 until answers are recorded.
- **Order:** worst first, as today.
- **`?`:** every size here is a guess. The final one goes on the card, in its `Size:` line, as today.
- **XL:** the row says *"needs its own spec"*, and the agent suggests `/ideate` instead of a card for a run. **L** may go into a run, and the row says *"takes long"*.
- **No bug of that size:** *"No app bug is L or XL. There are 6 S and 3 M."*
- **How full the next run is:** the number of ready bugs against the five of a run, *"2 ready, room for 3 more"*. Counted by the script.

### 2.5 Showing a bug so that Vijay can see it
For each bug in the table, and again when it is its turn:
- the address with chapter or steps, the screen size, and **X-Ray on or off**;
- **a server that really has this version.** The agent checks which commit runs there before it names an address, and says so if it can't tell. Vijay's own `:8123` is only named with the branch it has to run from: agents don't test against it.

***No longer seen* is no proof** that a bug is gone. The agent suggests *drop* and says what it tried. Vijay decides.

### 2.6 Files (agents repo)
| File | What |
| :--- | :--- |
| `tools/bug-run.mjs` | `parseUser`: `tools` and the letters after `--qualify`; `--looked`; `renderQualify`: group, filter, table, the lines below it; the help |
| `tools/bug-run.test.mjs` | the cases of §4 that need no agent |
| `skills/bug-run/references/qualify.md` | step 1 becomes 2.3 to 2.5; the parts for each finding stay |
| `skills/bug-run/SKILL.md` | the row of `--qualify` in the table |

**DeepForagers:** only this spec.

**Order:** after `one-branch-by-day` Phase 1 is live, because it changes `bug-run.mjs` too. A bug that waits for `/check-daily` then does not count as ready in 2.4.

**Out of scope:** sizes written by the reviews; a filter by size in `--sweep`, which has `easy` and `hard`; findings for the agent alone, without Vijay.

## 3. Track Checklists
Tracks A and B: `N/A — process only`.

### Track C — Process / Tooling
- [x] **Where it lives:** agents repo, branch `<YYYYMMDD>-qualify-by-size`, into its `main` on a separate OK that names the repo. DeepForagers, same branch name, into the day branch.
- [x] **Who runs it:** Claude and Antigravity, when Vijay types `bug-run --qualify`.
- [x] **What it can change:** the new parts only read, and write `looked.json` and pictures in the agent's scratch folder. What happens with Vijay's answers stays as it is.
- [x] **Trial:** §4.
- [x] **Undo:** `git revert` the commits in the agents repo.

## 4. Trial
Cases 1 to 7 with the script alone, on a throwaway clone of DeepForagers at `990b2c9`, whose day branch is set to that commit. It has 26 findings: 9 about the app (numbers 1, 14, 15, 16, 18, 19, 21, 22, 25) and 17 about tools and tests. The made-up `looked.json` gives 15 and 19 an M, and the other seven an S.

| # | Case | Expected |
| :-- | :--- | :--- |
| 1 | `--qualify` | The 9 app bugs with those numbers, and *17 more about tools and tests* |
| 2 | `--qualify S`, then `s l,XL` | The same 7 bugs both times, *Left out: 2 M* |
| 3 | `--qualify L,XL` | No table; it says that there are 7 S and 2 M |
| 4 | `--qualify tools` | The 17 others, and *9 more about the app: `bug-run --qualify`* |
| 5 | Bug 15 is missing in `looked.json`, then `--qualify S` | 8 bugs, 15 with `–`, *Left out: 1 M* |
| 6 | `--qualify small`, `--qualify 3`, `--qualify S,Q` | The help, each with what is wrong; the first names the letters |
| 7 | The last line of case 1 | 5 ready, the next run is full |
| 8 | An agent follows the new `qualify.md` on the day's real list, up to the table | Every shown bug has a size, a *Now* and how to see it, X-Ray included. Nothing is written in the repo |

## Decision Log
| Date | Decision | Why |
| :--- | :--- | :--- |
| 2026-12-27 | Letters, any mix of them, not `small` and `medium` | `small` has another meaning in `--sweep`; Vijay: *"bug-run --qualify S,L,XL"* |
| 2026-12-27 | App bugs first, tools and tests on their own word | 17 of 29 findings could not go into a bug run |
| 2026-12-27 | The size is judged in `--qualify` and not saved | Rejected: every review writes one. More work in several skills, for a number that is judged again on the card |
| 2026-12-27 | Pictures after the filter | Fewer pictures for a shorter list |

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 5. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| Tests of the agents repo, and `npm run typecheck && npm run build && npm test` | Builder: passed | 2026-12-27 | `node --test tools/bug-run.test.mjs` at `agents@d2caf7d`: 110/110 pass. DeepForagers `local-tests.mjs --base 20261227`: 22/22 pass (3 of 71 files; spec-only diff in DeepForagers) |
| Trial (§4) | Builder: matched | 2026-12-27 | `agents@d2caf7d`. Cases 1–7 on throwaway clone at `990b2c9` (no `20261227-feature`): 26 findings (9 app: 1, 14, 15, 16, 18, 19, 21, 22, 25; 17 tools/tests), 5 ready. Case 1+7 matched; Case 2a/2b matched (7 S, Left out: 2 M); Case 3 matched (no table, `7 S and 2 M`, no redundant `Left out`); Case 4 matched (17 tool/test, 9 more about the app); Case 5 matched (8 rows, #15 with `–`, Left out: 1 M); Case 6 matched (`small` names letters; `3` and `S,Q` rejected to help). Case 8 on real DeepForagers repo (`592097f`, read-only, `looked.json` in scratch): 9 app bugs with S/M, `not checked (no browser pass in build trial)`, how-to-see with X-Ray on/off, 17 more about tools/tests, 5 ready. Reviewer repeats trial before `PASS` |
| Local checkpoint commit (`fix(qualify-by-size): implemented`) | Done | 2026-12-27 | `agents@d2caf7d` (4 files in §2.6 only); DeepForagers spec update on `20261227-qualify-by-size` |
| `/check-code 20261227 plans/fixes/qualify-by-size` | PASS | 2026-12-27 | Reviewed `92d8369`, `agents@d2caf7d`; standards read: 0 of 7 (tool-only, app standards not touched); Must-Fix: 0; fixed: none; listed: none; nice-to-have: N1 (stale `looked.json` check when 0 findings), N2 (assert no `Left out:` on empty Case 3). Awaiting independent Claude `/check-code` + trial repeat |
| `/check-ui` | N/A — nothing shipped changed | | |
