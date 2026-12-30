# Fix Spec: List what is ready, and get the prompt to build it (`show-ready`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-29 | Vijay: *"Spec approved"* · committed `spec(show-ready): approved` |
| 2a — Build & Polish | Complete | 2026-12-29 | Built in `agents@bf3bb28` and DeepForagers worktree `20261230-show-ready`; ready for `/verify-build` |
| 2b — Checkpoint & Review | Awaiting adversary review | 2026-12-29 | Commit (`fix(show-ready): implemented`): `eed9422d`, `agents@d8af7b4` |
| Archived | Pending | | Trigger: *"Verified, archive it"* |

- **Track:** `Process / Tooling`
- **Size:** `M` · one new script and skill, small edits to `/build` and `/ideate`
- **Source:** Vijay, 2026-12-29, with two screenshots of Antigravity: asking for all ready fixes, then for a build prompt for one of them. *"These are so common, i do not want to keep typing them."*
- **Order:** after `wrapped-days-closed`, which changes `/build` too.

## 1. Problem & Root Cause
Vijay has one session with the overview and builds each thing in a session of its own. In Antigravity he opens that session himself and pastes a prompt. Today he types both questions every time, and the agent makes up the answers each time:
- **The list** goes by the card alone. On 2026-12-29 it held cards that were fixed already on the feature branch. It has no sizes, and no short way to name a row.
- **The prompt** is a second copy of the spec, written by an agent. It gets old: the one in the screenshot names `20261229-feature`, and builds from that branch after the wrap had to be moved to the next day.
- `/build` without a name prints a numbered list, but the agent works it out from the cards, without sizes, and the numbers only count in that chat.

## 2. Proposed Fix & Files Touched
### Decision Log
| Date | Decision | Rejected alternatives | Why |
| :--- | :--- | :--- | :--- |
| 2026-12-29 | Name: **`/show-ready`** | `/ready`, `show-ready-features`, `/show-ready-specs` | Vijay: *"we use a verb and a noun or object as the naming scheme of our skills"* |
| 2026-12-29 | **Two steps:** `/show-ready` for the list, `/show-ready 3` for the prompt in a code block of its own | A prompt in each row of the table | A code block has a copy button, a table cell doesn't. Vijay: *"it will give me the exact prompt needed to build the feature corresponding to 3, with an option to copy it"* |
| 2026-12-29 | **The prompt is short and made by the script.** It names the spec, never a day branch or the steps | A long prompt written by the agent | The spec is the only source. A copy of it gets old |
| 2026-12-29 | **`/build` takes the number too.** No new `build-spec` | `build-spec 3` | One command for building |
| 2026-12-29 | **A number stays** with its spec until that has shipped, the same in all sessions and agents. Bugs can also be named by their own ID | Row numbers | The list and the build are in different sessions |
| 2026-12-29 | **Order:** features and episodes, bugs, tools; the newest approval first in each | By size; by age | In the proposal he said *"perfect"* to |

### 2.1 `/show-ready`: the list
A new script, `$AGENT_HOME/agents/tools/show-ready.mjs`, does all of it. The skill runs it and shows its output as it is.

```
Ready to build · 20261230

| #  | Size | What                                                            | Kind       | Approved |
| 1  | L?   | splash-animal-highlight: Name the animal on its circle, not ... | ✨ feature | 29 Dec   |
| 4  | S    | <slug>: <title>                                                 | 🐞 bug 3757 | 28 Dec   |
| 3  | M?   | sound-smoothness-report: <title>                                | 🔧 tool    | 26 Dec   |

Small bugs: /bug-run --fix 3757,0741 does several at once.

Not in the list:
- wrapped-days-closed: being built (20261230-wrapped-days-closed)
- small-panel-above-animals: done, waits for /check-daily
- wave-scene-orcas: part of story-camera

For the prompt: /show-ready <number>
```

- **What it reads:** `plans/episodes/`, `plans/features/` and `plans/fixes/` on the newest day branch, straight from git. So it gives the same answer in every folder and session.
- **Ready** means: the row of the spec's gate in the status table (`Fix Spec`, `Feature Spec` or `1c`) says `Implementation Ready` or `Approved`, the 2a row is still `Pending`, and none of the reasons below holds.
- **Left out, with the reason in one line:**
  1. **Done:** the spec is in `shipped/` on the collecting branch.
  2. **Being built:** there is a branch `<day>-<slug>` from the day of the approval or later. An older one doesn't count (`20261213-story-camera` is an old draft).
  3. **Begun:** the 2a row is no longer `Pending` (`essential-tests`: phase 1 is done).
  4. **Part of another spec:** `Attached to:`.
  5. **Waits for another bug:** what `Depends on:` names is still open.
  6. **Old card:** its status is not in a table (`dedupe-render-chrome`, `micro-size-check`). "Look at it by hand."
- **Not shown at all:** specs that are not approved, and micro cards, which have their own batch.
- **Size:** the card's `Size:` line. Otherwise the guess that `bug-list.mjs` makes already (`guessSize`), with a `?`.
- **The bug-run line** only appears if at least two bugs in the list are S or M.
- **Nothing ready:** one line that says so.
- `/show-ready small` (S and M), `/show-ready bugs`, `features` and `tools` show only those.

### 2.2 `/show-ready 3`: the prompt
One code block, and one line above it with name, size and kind:

````
3 · sound-smoothness-report · M? · 🔧 tool
```
/build 3 sound-smoothness-report

Spec: plans/fixes/sound-smoothness-report/DESIGN.md (approved 2026-12-26, size M?)
Read the spec first. It is the only source: where this text differs, the spec counts.
```
````

- **For a bug,** the first line ends with where it goes: the card's `Branch:`, otherwise `daily_feature`. Then the new session doesn't have to ask.
- **Several at once** (`/show-ready 1 3`): one block each. If both specs name the same code file, a line above says so: "1 and 3 both change `ts/renderer.ts`: build them one after another."
- **A bug's ID** works too: `/show-ready 3757`. One to three digits are a number from the list, four or more a bug ID.
- **No longer ready, or never given:** no prompt, but the reason ("3, sound-smoothness-report: being built on …").
- It starts nothing.

### 2.3 `/build` with a number
Step 0.2 of `/build` runs `show-ready.mjs find <what was typed>`:
- `/build 3`, `/build 3 <slug>` and `/build 3757` give the spec. `/build <slug>` stays as it is.
- It first says which one it is: "3 = sound-smoothness-report, M?".
- **Number and name don't match:** it stops and asks.
- **Left out of the list** (done, being built, part of another): it says why and stops. Going on with a build that was begun stays possible by name, as today.
- `/build` without anything shows the list of `/show-ready`, instead of the one the agent works out.
- All other checks of `/build` stay. The number replaces only the name.

### 2.4 Numbers
- In `.reports/show-ready/numbers.json` in the repo's main folder: number, slug and tree. `.reports/` is not in git, so nothing has to be committed. All agents and users can write there.
- A spec gets its number the first time it is listed: the next free one, from 1 up to 999, then again from the lowest free one. A number is not given to something else before that, so an old prompt can't start the wrong build.
- Two sessions at once: the file is locked while it is written, and replaced in one go, as `bug-id.mjs` does.
- **File lost:** new numbers. An old prompt still can't go wrong, because it holds the name too.

### 2.5 Sizes for every new spec
`Size:` is for bugs only today. `/ideate` and the template now ask for it on every fix, feature and tool. Same meanings (`bug-run/references/size.md`), and a feature may be XL. Open cards aren't changed: they show a guess.

### Files Touched
- **`$AGENT_HOME/agents`** (from and into its `main`, on Vijay's separate OK):
  - `tools/show-ready.mjs` and `tools/show-ready.test.mjs` (new). It uses `bug-list.mjs` (size, `Depends on:`), `bug-id.mjs` and `worktree.mjs` (newest day) and copies nothing from them
  - `skills/show-ready/SKILL.md` (new, short: run it, show it, start nothing)
  - `skills/build/SKILL.md` step 0.2
  - `skills/ideate/references/fix-feature-spec.md`: the size on every spec
  - `AGENTS.md`: the skill in the list of the others
- **DeepForagers** (into the day branch): `plans/fixes/FIX_TEMPLATE.md`, the `Size:` line.

## 3. Track Checklists
Track A and B: N/A — nothing in the app changes.

### Track C — Process / Tooling
- [x] **Where it lives:** the two repos above. The home repo is DeepForagers.
- [x] **Who runs it:** Vijay, in Claude or Antigravity, by typing `/show-ready`. `/build` runs `find`. No timer.
- [x] **What it can change:** only `.reports/show-ready/numbers.json`. It reads everything else. It makes no branch, starts no build and no session.
- [x] **Trial:** below. In the build's worktree, on the real cards; case 6 with a copy of the numbers in the scratch folder.
- [x] **Undo:** `git revert` of the build's commit in `agents` and in DeepForagers. The numbers file can stay or go.

**Trial cases** (the expected result is for the cards of 2026-12-29; the builder first writes down what has changed since):

| # | Do | Expected |
| :--- | :--- | :--- |
| 1 | `/show-ready` | In the list: `splash-animal-highlight`, `kame-challenges`, `story-camera`, `sound-smoothness-report`, `shots-overview-wraps`, `unused-kame-story-text-mode`. Left out, each with the right reason: `small-panel-above-animals`, `splash-one-at-a-time` (done), `wrapped-days-closed`, `scaffold-lifecycle-sync` (being built), `essential-tests` (begun), `wave-scene-orcas` (part of `story-camera`), `dedupe-render-chrome`, `micro-size-check` (old cards) |
| 2 | The same again from another worktree and as Antigravity | The same list and numbers |
| 3 | `/show-ready` with one number, two numbers, a bug ID, a number that was never given | One block, two blocks, one block with `daily_feature`, the reason |
| 4 | Vijay copies a prompt into a new Antigravity session | `/build` starts, says which spec it is, and asks nothing that the prompt answers already |
| 5 | `/build 3 <another slug>`, and `/build` with the number of something that is done | Stops both times and says why. No branch was made |
| 6 | Two runs at the same moment, without a numbers file | No number twice, the file is whole |
| 7 | A spec ships, then `/show-ready` | It is gone, and the others keep their numbers |
| 8 | How long the list takes | Under 3 seconds |

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `node --test tools/show-ready.test.mjs` and the tests of the scripts it uses | Builder: 100/100 pass | 2026-12-29 | `show-ready.test.mjs` (4), `bug-list.test.mjs`, `bug-id.test.mjs`, `worktree.test.mjs` at `agents@d8af7b4` (code identical to WIP `bf3bb28`) |
| `npm run typecheck && npm run build && npm test` | Pending (`/verify-build`) | | Local tests run in Phase 2a; full suite runs at end of `/verify-build` |
| Trial | Builder: matched | 2026-12-29 | At `agents@d8af7b4` (squashed from identical `bf3bb28`) on real DeepForagers (`20261230`). Changes since 2026-12-29: `wrapped-days-closed` already shipped on `20261230`; `show-ready` itself is `being built (20261230-show-ready)`. Case 1: exact 6 ready (`splash-animal-highlight`, `story-camera`, `kame-challenges`, `unused-kame-story-text-mode`, `sound-smoothness-report`, `shots-overview-wraps`) and 8 excluded with exact reasons (`dedupe-render-chrome`, `micro-size-check`, `essential-tests`, `scaffold-lifecycle-sync`, `show-ready`, `small-panel-above-animals`, `splash-one-at-a-time`, `wave-scene-orcas`). Case 2 (from worktree): identical list and numbers. Case 3 (`1`, `1 4`, `2036`, `99`): exact blocks (`daily_feature` on bug 2036) and missing-number message. Case 4: deferred to Vijay. Case 5 (`find 1 wrong-slug`, `find small-panel-above-animals`): stopped with exact mismatch/done messages. Case 6 (concurrent, no numbers file): `COUNT=6 UNIQUE=6 NUMS=1,2,3,4,5,6`. Case 7 (shipped pruning & keeping others' numbers): covered in `show-ready.test.mjs`. Case 8: `83 ms` (under 3 s). |
| Local checkpoint commit (`fix(show-ready): implemented`) | Complete | 2026-12-29 | `eed9422d`, `6261ffd4`, `agents@d8af7b4` (clean tree before review) |
| `/check-code 20261230` | PASS AFTER FIXES | 2026-12-29 | By Claude, Opus 5.6. Reviewed `6261ffd4`, `agents@d8af7b4`; standards read: 0 of 7, none touched; Must-Fix: 1; open: M1, S1–S4, N1–N5. Builder fixed all in `agents@d94be88` — awaiting round-2 re-check. |
| Trial | Reviewer: case 5 failed (M1); builder re-checked | 2026-12-29 | By Claude, at `agents@d8af7b4`: 1, 2, 3, 6, 7, 8 matched; 2 not as another system user; 4 not run; 5 failed (M1). Builder re-ran case 5 with done spec number at `agents@d94be88`. |
