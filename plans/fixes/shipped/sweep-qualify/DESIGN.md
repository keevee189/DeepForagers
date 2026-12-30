# Fix Spec: See the bugs without a card, and qualify only the ones you pick (`sweep-qualify`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implemented | 2026-12-30 | Vijay: *"Spec approved"*, three times the same day: the first version (`399aa5aa`); with `new,ready` and `qualify` with `new` or `ready` (2.1b, 2.1c, `d6ccea9e`); with what counts as built (2.5) · committed `spec(sweep-qualify): approved` |
| 2a — Build & Polish | Complete (all 9 rows rewritten: 6 on day branch, 3 on `20261230-feature` at `c8351978`) | 2026-12-30 | Built on `20261230-sweep-qualify` (`DeepForagers` + `agents`) and `20261230-sweep-qualify-rows` → `20261230-feature` |
| 2b — Checkpoint & Review | PASS | 2026-12-30 | Checkpoint: `7d2b08fb`, `agents@5b69288`; fixes verified at `6b545a17`, `agents@25ad2c4`; remaining 3 rows merged into `20261230-feature` (`c8351978`) and verified by test-merge + Trial Case 2 · built by Gemini Helium (Medium) |
| Archived | Done | 2026-12-30 | Vijay: *"Yes — archive sweep-qualify into 20261230 (DeepForagers)"*; *"Yes — merge 20261230-sweep-qualify (25ad2c4) into main of $AGENT_HOME/agents"* (`agents/main` fast-forwarded to `25ad2c4`) |

- **Track:** `Process / Tooling`
- **Size:** `M` · one script and its runbook, one new unit test, nine rows to rewrite, one line for what counts as built
- **Source:** Vijay, 2026-12-30: *"i just want to see the list, not start the qualification process"*, *"a very light weight process to see the list and i may decide that bug 1,9,12 are of higher priority so lets fix those first"*
- **Order:** no longer waits for `/check-daily` (changed 2026-12-30 per Vijay). The 3 rows on `20261230-feature` were rewritten on `20261230-sweep-qualify-rows` (`c8351978`) and fast-forwarded into `20261230-feature`.

## 1. Problem & Root Cause
A review leaves what it could not fix as a row in `plans/fixes/findings/<run>/findings.md`. Such a bug has no card until Vijay has decided about it in `bug-run --qualify`.

- **No way to only look.** `--sweep` shows bugs with a card and gives only the number of the others. `--qualify` prints the list, but goes straight on: it reads the code to size every finding, takes pictures and starts the talk (`references/qualify.md`, step 1). On 2026-12-30 that is 20 findings for `--qualify tools`, also if only one of them matters.
- **No way to pick.** `--qualify` takes `tools` and sizes, no IDs (`parseUser` in `tools/bug-run.mjs`).
- **Rows disappear without a word.** `findingRows` in `tools/project-summary.mjs` reads only a table that begins with `#` and has a `Bug` column, and only rows with a permanent ID (or an old `F1`). Seven files from the reviews of 2026-12-28 to 2026-12-30 have other columns (`ID`, `File / Area`, `Tier`, `Status`, `Description`). Their nine rows are in no list. Nothing checks the format, although `check-code/references/fix-and-list.md` describes it.
- **`new` and `ready` don't go together.** `--sweep new,ready` is refused (`parseArgs` and `listOf` in `tools/bug-list.mjs`). Plain `--sweep` is no replacement: it also shows bugs that are prepared, waiting, in progress, stuck, parked or fixed, and those that need a decision.
- **Wrong group.** `isToolFinding` looks for `tools/`, `skills/` or `tests/` at the start. `agents/tools/…` counts as the app. That is true for five of the nine rows.
- **A new bug is shown as in progress.** `builtIds` in `tools/project-summary.mjs` takes every commit `fix(<id>): …` as a finished build. On 2026-12-29 `/check-daily` saved the new card of bug 1440 (`test-mode-clock-missing-labels`) as `fix(test-mode-clock-missing-labels): file leftover card from /check-daily` (`0ece95f1`). Since then the bug is *in review*, although nobody has started it: `--sweep new` leaves it out.

## 2. Proposed Fix & Files Touched
### Decision Log
| Date | Decision | Rejected alternatives | Why |
| :--- | :--- | :--- | :--- |
| 2026-12-30 | **`bug-run --sweep qualify`** prints the list and stops | `--qualify` that waits after its list | Looking and deciding are two steps, like `--sweep` and `--fix`. The name is Vijay's |
| 2026-12-30 | **`bug-run --qualify 2144,0325`** qualifies only those | Everything, as today | Vijay: *"very similar to bug-run --fix x,y,z"*. It also saves compute |
| 2026-12-30 | **The last four digits of the bug ID** | 1, 3, 5 | `--fix` and `--prepare` take them already, and they stay the same when the list changes |
| 2026-12-30 | **No sizes in the list** | Size everything first | Sizes need the code to be read for each bug: that is the expensive part |
| 2026-12-30 | **Bugs that are only on the feature branch** get one line with their number | List them too | Answers are saved on the day branch, so they can't be qualified yet |
| 2026-12-30 | **`--sweep new,ready` is allowed.** Changes the first version, where it stayed refused | Plain `--sweep` | Plain `--sweep` shows the other states too. Vijay: *"cannot do new,ready in the same command :)"* |
| 2026-12-30 | **`qualify` goes together with `new` and `ready`,** and then the command only prints | Walk through the new and ready bugs after the list | Vijay: *"later i can do bug-run --sweep qualify, new"*. One rule: with `qualify`, it is only a list |
| 2026-12-30 | **No filter for the other states** | `stuck`, `waiting`, … | Not asked for |
| 2026-12-30 | **A unit test in DeepForagers checks the format** | Only a warning in the list | It stops the mistake in the build that makes it, not days later |
| 2026-12-30 | **Build before `/check-daily`, rewriting only the 6 day-branch rows now** | Wait for `/check-daily` first | Vijay: *"Build everything now, and rewrite the six rows that are on the day branch. Leave out the three rows that are only on 20261230-feature... Don't archive or merge yet... After that: merge the day branch into your build branch, rewrite those three rows, run npm test and trial case 2 again, and then ask me about archiving."* |
| 2026-12-30 | **No longer waits for `/check-daily`; rewrite the 3 remaining rows directly on `20261230-feature`** | Wait for `/check-daily` to merge `20261230-feature` | Vijay: *"Change of plan for sweep-qualify: it no longer waits for /check-daily."* Open bug run `20261230-bugs-1` was reported and Vijay approved continuing (*"you can continue. the bug fix should not affect your update to skill definitions"*). |
| 2026-12-30 | **Only a `fix` or `feat` commit with the word `implemented` counts as built** (2.5) | Exactly `fix(<id>): implemented` | `dedupe-render-chrome` has `step 1 implemented`: the exact wording would make a half-built spec look unbuilt |
| 2026-12-30 | **The fix for 1440 goes into this spec** | A card of its own | Same scripts, and `--sweep new,ready` would leave such a bug out. Vijay: *"Yes, add it"* |

The rows about `new` and `ready` come from a side chat with Vijay on 2026-12-30: *"yes, lets also add those. the spec is only about bug-run, so it is the right place to add"*. The last two rows are from the talk about bugs 3156 and 1440, the same day. All others are part of the proposal that he answered with *"Write the spec"* the same day.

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
- **With `new` or `ready`:** see 2.1b. **With any other word** (`--sweep qualify high`, `easy`, a number, `summary`): refused in one line, because these bugs have no rating and no size yet.
- Plain `--sweep` keeps its line with the number, which now names `bug-run --sweep qualify`.

### 2.1b `bug-run --sweep qualify,new`
`qualify` can stand with `new`, with `ready`, or with both, in any order, separated by commas or spaces. **As soon as `qualify` is there, the command only prints:** the agent reads no cards, there is no walk, and nothing is saved.

```
**21 bugs without a card wait for your answer**
(as in 2.1)

**⚪ New · 1**
- **3156** · High · S · Brine Pool: the spotlight label covers the cards on small phones

**🟢 Ready · 1**
- **3757** · High · S · …

To go on:
- without a card: `bug-run --qualify <IDs>`
- new: `bug-run --prepare <IDs>`
- ready: `bug-run --fix <IDs>`
```

- **Which new and ready bugs:** the same as in `--sweep new` and `--sweep ready`.
- **A line** has the short ID, the rating and the size if the card has them, and the title of the card. A missing rating or size is left out, not guessed.
- **Order:** without a card, new, ready. In each group the most serious first.
- **An empty group** says so in one line ("No bug is new."), and its next command is left out.

### 2.1c `bug-run --sweep new,ready`
- Shows the bugs that are New or Ready and no others, then goes through them as `--sweep new` does today. One list, the most urgent first, and each line has its state already.
- In any order, with commas or spaces. It goes together with `high`, `medium`, `low`, `easy`, `hard` and a number, as `new` does today.
- No group of fixed bugs at the bottom, as with `new` or `ready` alone.
- Nothing new and nothing ready: "Nothing to show.", as today.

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

### 2.5 Only a finished build counts as built
- **`builtIds`** counts a `fix(<id>)` or `feat(<id>)` commit only if its message, after the ID, has the word `implemented`. Other commits with the ID (`review`, `address …`, `file leftover card …`) are passed over, and the search goes on to older ones.
- **`revert(<id>)`** works as today: the newest of the two decides.
- **`/check-daily`** saves new cards with `docs(<id>): …`, never `fix(<id>): …`. One sentence in its step about the cards.
- **1440 itself** needs no change: with the new rule it is New. The commit stays in the history.
- Tried on 2026-12-30 on a copy of the tools: 1440 is the only open spec or card whose state changes, and the tests of `project-summary` and `bug-list` pass.
- **The risk:** a finished build whose commit is named differently would look unbuilt. `/verify-build` and `bug-run` prescribe `implemented`, and a filled-in 2a row on the card still counts too.

### Files Touched
- **`$AGENT_HOME/agents`** (from and into its `main`, on Vijay's separate OK):
  - `tools/bug-run.mjs` and `tools/bug-run.test.mjs`: 2.1, 2.1b, 2.2, 2.3, the help text
  - `tools/project-summary.mjs` and its test: rows that can't be read (`findingRows` itself keeps its result), and `builtIds` (2.5) with three cases: a card filed with `fix(<id>): file …` is not built, `step 1 implemented` is, and a review commit after `implemented` changes nothing
  - `tools/bug-list.mjs` and its test: `--new` and `--ready` together (`parseArgs`, `listOf`; the tests that expect the refusal change), the line below `--sweep`
  - `skills/bug-run/SKILL.md` (table of commands), `references/sweep.md` (`qualify`, alone or with `new` and `ready`: run, show, stop; `new,ready`; commas), `references/qualify.md` (IDs, in step 1)
  - `skills/check-code/references/fix-and-list.md`: one sentence
  - `skills/check-daily/SKILL.md`: one sentence (2.5)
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
| 5 | `--qualify 2144 tools`, `--qualify 2144 S`, `--sweep qualify high`, `--sweep qualify new easy` | Refused in one line each |
| 6 | In a throwaway clone of DeepForagers: qualify one bug by its ID as *later*, through to the merge into the clone's day branch | Only that row has an answer. `npm test` passes there |
| 7 | In that clone: a findings file with the wrong columns, one with a row without a source line | `npm test` fails and names the file and the row |
| 8 | Plain `--qualify`, `--qualify tools`, `--qualify S`, `--sweep` | As before, but for the new line and the right group |
| 9 | How long `--sweep qualify` and `--sweep qualify,new,ready` take | Under 3 seconds each |
| 10 | In a throwaway clone with at least one new, one ready and one stuck bug (on 2026-12-30 the real repo has no new and no ready one): `--sweep new,ready`, `--sweep ready new`, `--sweep new,ready high`, `--sweep new,ready 1` | Only new and ready bugs, never the stuck one. The first two are the same. The others show only High, and only the first one |
| 11 | In that clone: `--sweep qualify,new`, `--sweep "qualify, new"`, `--sweep ready qualify`, `--sweep new ready qualify` | The right groups in the order of 2.1b, with the right next commands. No walk, nothing saved, `git status` clean |
| 12 | In the real repo, or a clone without new and ready bugs: `--sweep new,ready` and `--sweep qualify,new` | "Nothing to show."; the list of 2.1 and "No bug is new.", without the `--prepare` line |
| 13 | `--sweep new` and `project-summary` in the real repo, with the old and the new script | 1440 is New (unless it was prepared or fixed in the meantime). `dedupe-render-chrome` and `essential-tests` keep their state, if they are still open. No other line changes |

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |
| `/check-code` M1 (§2.5 `builtIds` + `check-daily` card commit rule + 3 unit tests + Trial Case 13) | new | `agents@25ad2c4` | `node --test tools/project-summary.test.mjs tools/bug-run.test.mjs tools/bug-list.test.mjs` (`233/233` pass); Trial Case 13 shows only `test-mode-clock-missing-labels` (1440) changed `in review` → `exploring` and appears under `⚪ New · 1` in `--sweep qualify,new` |
| `/check-code` S1 (ambiguous-ID unit test for `resolveQualifyIds`) | new | `agents@25ad2c4` | `node --test tools/bug-run.test.mjs` (`233/233` combined pass) |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `node --test tools/*.test.mjs` (`agents`) | PASS | 2026-12-30 | 556/556 pass on `agents@25ad2c4` |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-30 | `npm test`: 780/780 pass; `npm run test:exhaustive -- --unit-only`: 133/133 pass at `DeepForagers@6b545a17`. On `20261230-feature` (`c8351978`): `npm run build && npm test` 795/795 pass. Trial-merge of `20261230-feature` into `20261230-sweep-qualify` passed `tests/findings-format.test.ts` (3/3) |
| Trial | PASS | 2026-12-30 | Builder + reviewer (Antigravity, Gemini Neon (Medium)) verified Cases 1–12 at `8357ee80` / `agents@5b69288` and Case 13 at `agents@25ad2c4` (1440: `in review` → `exploring`, listed under `⚪ New · 1`; `dedupe-render-chrome` unchanged; no other item changed). Case 2 repeated by builder on merged clone (`20261230-sweep-qualify` + `20261230-feature@c8351978`): **29 bugs without a card** (**App · 4**: `4630`, `1945`, `2144`, `1946`; **Tools and tests · 25**: includes `4631`–`4635`), `1947` linked to `brine-pool-small-screen-labels` (`G.261227203156`), **0 unreadable warnings** |
| Local checkpoint commit (`fix(sweep-qualify): implemented`) | Done | 2026-12-30 | `DeepForagers@7d2b08fb`, `agents@5b69288` (clean git trees) |
| `/check-code 20261230` | PASS | 2026-12-30 | By Antigravity (Gemini Neon (Medium)). Reviewed `8357ee80`, `agents@5b69288`; fixes verified at `6b545a17`, `agents@25ad2c4`; standards read: 0 of 7, not `canvas-callouts-spec.md`, `dimensional-rendering-spec.md`, `episode-pacing-and-continuity-spec.md`, `episode-platform-and-ux-spec.md`, `episode-soundscape-spec.md`, `high-speed-replay-spec.md`, `x-ray-spec.md`; Must-Fix: 0; fixed: M1, S1; listed: none |
| `/check-ui` | N/A | | Nothing shipped changes |
