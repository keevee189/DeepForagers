# Fix Spec: See the bugs without a card, and qualify only the ones you pick (`sweep-qualify`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-30 | Vijay: *"Spec approved"* · committed `spec(sweep-qualify): approved` |
| 2a — Build & Polish | Pending | | Trigger: *"Start implementation"* |
| 2b — Checkpoint & Review | Pending | | Commit (`fix(sweep-qualify): implemented`): |
| Archived | Pending | | |

- **Track:** `Process / Tooling`
- **Size:** `M` · one script and its runbook, one new unit test, nine rows to rewrite
- **Source:** Vijay, 2026-12-30: *"i just want to see the list, not start the qualification process"*, *"a very light weight process to see the list and i may decide that bug 1,9,12 are of higher priority so lets fix those first"*
- **Order:** build it after the next `/check-daily` has brought `20261230-feature` into the day branch. Three of the rows to rewrite (§2.4) are only there until then.

## 1. Problem & Root Cause
A review leaves what it could not fix as a row in `plans/fixes/findings/<run>/findings.md`. Such a bug has no card until Vijay has decided about it in `bug-run --qualify`.

- **No way to only look.** `--sweep` shows bugs with a card and gives only the number of the others. `--qualify` prints the list, but goes straight on: it reads the code to size every finding, takes pictures and starts the talk (`references/qualify.md`, step 1). On 2026-12-30 that is 20 findings for `--qualify tools`, also if only one of them matters.
- **No way to pick.** `--qualify` takes `tools` and sizes, no IDs (`parseUser` in `tools/bug-run.mjs`).
- **Rows disappear without a word.** `findingRows` in `tools/project-summary.mjs` reads only a table that begins with `#` and has a `Bug` column, and only rows with a permanent ID (or an old `F1`). Seven files from the reviews of 2026-12-28 to 2026-12-30 have other columns (`ID`, `File / Area`, `Tier`, `Status`, `Description`). Their nine rows are in no list. Nothing checks the format, although `check-code/references/fix-and-list.md` describes it.
- **Wrong group.** `isToolFinding` looks for `tools/`, `skills/` or `tests/` at the start. `agents/tools/…` counts as the app. That is true for five of the nine rows.

## 2. Proposed Fix & Files Touched
### Decision Log
| Date | Decision | Rejected alternatives | Why |
| :--- | :--- | :--- | :--- |
| 2026-12-30 | **`bug-run --sweep qualify`** prints the list and stops | `--qualify` that waits after its list | Looking and deciding are two steps, like `--sweep` and `--fix`. The name is Vijay's |
| 2026-12-30 | **`bug-run --qualify 2144,0325`** qualifies only those | Everything, as today | Vijay: *"very similar to bug-run --fix x,y,z"*. It also saves compute |
| 2026-12-30 | **The last four digits of the bug ID** | 1, 3, 5 | `--fix` and `--prepare` take them already, and they stay the same when the list changes |
| 2026-12-30 | **No sizes in the list** | Size everything first | Sizes need the code to be read for each bug: that is the expensive part |
| 2026-12-30 | **Bugs that are only on the feature branch** get one line with their number | List them too | Answers are saved on the day branch, so they can't be qualified yet |
| 2026-12-30 | **`--sweep ready new` stays refused** | Allow it | Plain `--sweep` shows both |
| 2026-12-30 | **A unit test in DeepForagers checks the format** | Only a warning in the list | It stops the mistake in the build that makes it, not days later |

All of them are part of the proposal that Vijay answered with *"Write the spec"* (2026-12-30).

### 2.1 `bug-run --sweep qualify`
The script `bug-run.mjs` prints it directly, as it does for `--sweep summary`. The agent shows it as it is and stops.

```
**21 bugs without a card wait for your answer**

**App · 1**
- **2144** · Nice-to-have · Test clock touches corner of scene card button on upright phone with Story Panel ON

**Tools and tests · 20**
- **0325** · Should-Fix · Stuck card moved out of plans/fixes/<id>/ before run close wedges the run open
- **4133** · Later code still counts as checked
- …

3 more on `20261230-feature` come with `/check-daily`.

To go on: `bug-run --qualify <IDs>`, for example `bug-run --qualify 2144,0325`
```

- **Which bugs:** the same as in `--qualify` today, app and tools: every row without an answer. The same order too: the most serious first.
- **A line** has the short ID, how serious the review said it is (left out if it didn't say), the title, and 📷 if there is a picture. No file names.
- **The line about the feature branch** counts rows without an answer that are on the newest `<YYYYMMDD>-feature` and not on the day branch. Left out if there are none.
- **Read-only:** no sizes, no pictures, no question, nothing saved, no list file changed.
- **Nothing there:** "No bug without a card waits for your answer.", with the feature branch line and the warning of 2.3 if they apply.
- **With another word** (`--sweep qualify high`): refused in one line, because these bugs have no rating and no size yet.
- Plain `--sweep` keeps its line with the number, which now names `bug-run --sweep qualify`.

### 2.2 `bug-run --qualify 2144,0325`
- **IDs** are the last four digits (more if two bugs share them) or the full ID, separated by commas or spaces. App and tools may be mixed. The same ID twice counts once.
- **Then as today, but only for these bugs:** size, fresh pictures, table, talk, record. The table has only them. The line below it says how many others wait, and names `bug-run --sweep qualify`.
- **If one ID doesn't fit, nothing starts,** and the message names every ID that doesn't fit, each with its reason:

| The ID | The message says |
| :--- | :--- |
| fits nothing | no such bug |
| fits two bugs | both, with their full IDs: give more digits |
| has a card already | the card and its state, and `bug-run --prepare` or `bug-run --fix` |
| is answered already | the answer (`later: …`, `never`, `dropped`) |

- **IDs together with `tools` or sizes:** refused in one line.
- `--looked` works with IDs as with sizes. An entry for a bug that wasn't picked is ignored.
- Plain `--qualify`, `tools` and `S,M,L,XL` stay as they are.

### 2.3 No row disappears
- **A row that can't be read** is any row in a table of a `findings.md` that `findingRows` doesn't return, whatever its first cell looks like (`F1`, `S1`).
- `--sweep qualify` and `--qualify` name them under the list: "⚠️ 2 rows can't be read: `20261229-feature-link` F1, F2. They are in no list until their format is right." The feature branch is checked for them too.
- **`isToolFinding`** also counts everything that starts with `agents/` as a tool.
- **New unit test in DeepForagers, `tests/findings-format.test.ts`.** For every `plans/fixes/findings/*/findings.md`:
  1. Its table has exactly the header of the format: `#`, `Bug`, `Where`, `What's wrong`, `How to see it`, `Likely cause`.
  2. Each row begins with a permanent ID, or with `F` and a number in the lists from before 2026-12-28.
  3. Each row has its source line (`- **<ID>:** …`) below the table.
  - A file without rows and a folder without `findings.md` are fine. The message names the file, the row and what is missing. The test reads no skill file.
  - Tried on 2026-12-30 with a throwaway script: these rules find the wrong files and none of the other 28.
- **`check-code/references/fix-and-list.md`** gets one sentence: other columns are not read, and in DeepForagers `npm test` fails.

### 2.4 The nine rows
The builder rewrites them in the right format, with permanent IDs from `bug-id.mjs new`. The words stay as they are, shortened to the format. The source line names the review and the finding (`N7`, `S1`).

| List | Rows | Is about | Now on |
| :--- | :--- | :--- | :--- |
| `atlas-clear-initial-focus` | S1 | App: the Atlas focus ring touches the border on phones | day branch |
| `20261228-faster-check-daily` | F1 | Tool | day branch |
| `20261228-model-roles` | F1 | Tool | day branch |
| `20261228-tool-review-before-live` | F1 | Tool | day branch |
| `20261229-feature-link` | F1, F2 | Tool | day branch |
| `20261229-splash-one-at-a-time` | F1 | App: old splash after a quick resize | `20261230-feature` |
| `20261230-splash-animal-highlight` | F1, F2 | App: an unused color; *Salt shock!* covers the brine label at `360×640` | `20261230-feature` |

- **Look first whether each one is still true.** If it was fixed in the meantime, the row says so in its source line and ends with `→ dropped: fixed in <commit>`. Name these to Vijay at the end.
- If the new test finds more rows by then, they are rewritten too.

### Files Touched
- **`$AGENT_HOME/agents`** (from and into its `main`, on Vijay's separate OK):
  - `tools/bug-run.mjs` and `tools/bug-run.test.mjs`: 2.1, 2.2, 2.3, the help text
  - `tools/project-summary.mjs` and its test: rows that can't be read. `findingRows` itself keeps its result
  - `tools/bug-list.mjs` and its test: the line below `--sweep`
  - `skills/bug-run/SKILL.md` (table of commands), `references/sweep.md` (`qualify`: run, show, stop), `references/qualify.md` (IDs, in step 1)
  - `skills/check-code/references/fix-and-list.md`: one sentence
- **DeepForagers** (into the day branch): `tests/findings-format.test.ts` (new), the seven `findings.md` files

## 3. Track Checklists
Track A and B: N/A — nothing in the app changes.

### Track C — Process / Tooling
- [x] **Where it lives:** the two repos above. The home repo is DeepForagers.
- [x] **Who runs it:** Vijay, in Claude or Antigravity, by typing the command. The unit test runs with `npm test`. No timer.
- [x] **What it can change:** `--sweep qualify` nothing at all. `--qualify <IDs>` the same as `--qualify` today, for fewer bugs. The build itself rewrites the seven findings files.
- [x] **Trial:** below, before the merge into `main` of `agents`.
- [x] **Undo:** `git revert` of the build's commits in both repos. The rewritten rows can stay: the old script reads them too.

**Trial cases** (the numbers are from 2026-12-30; the builder first writes down what has changed since):

| # | Do | Expected |
| :--- | :--- | :--- |
| 1 | `bug-run --sweep qualify` before the rows are rewritten | 1 app and 20 tool bugs, and a warning that names every row that can't be read. `git status` is clean, and no file in the scratch folder has changed |
| 2 | The same after the rewriting | No warning. The rewritten rows are in the right group, except those that were fixed in the meantime |
| 3 | `bug-run --qualify` with one app and one tool ID, up to the table | Only these two are sized and shown. Then stop, no answers |
| 4 | `--qualify` with an ID that fits nothing, one of a card, one that is answered, and one good one, in one command | Nothing starts, three reasons |
| 5 | `--qualify 2144 tools`, `--qualify 2144 S`, `--sweep qualify high` | Refused in one line each |
| 6 | In a throwaway clone of DeepForagers: qualify one bug by its ID as *later*, through to the merge into the clone's day branch | Only that row has an answer. `npm test` passes there |
| 7 | In that clone: a findings file with the wrong columns, one with a row without a source line | `npm test` fails and names the file and the row |
| 8 | Plain `--qualify`, `--qualify tools`, `--qualify S`, `--sweep` | As before, but for the new line and the right group |
| 9 | How long `--sweep qualify` takes | Under 3 seconds |

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `node --test tools/*.test.mjs` (`agents`) | | | |
| `npm run typecheck && npm run build && npm test` | | | |
| Trial | | | Command, commit, expected vs. actual; repeated by the reviewer |
| Local checkpoint commit (`fix(sweep-qualify): implemented`) | | | Clean git tree before review |
| `/check-code <base-branch> plans/fixes/sweep-qualify` | | | |
| `/check-ui` | N/A | | Nothing shipped changes |
