# Fix Spec: An icon next to every bug that `bug-run` lists (`bug-state-icons`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implemented | 2026-12-27 | Vijay: *"Spec approved"* |
| 2a — Build & Polish | Done | 2026-12-27 | Vijay: *"/build for bug-state-icons"*, then *"Run verify-build"* |
| 2b — Checkpoint & Review | PASS | 2026-12-27 | `e6c313b`, `agents@1d08b08`; review fix `agents@ff2d7ba`. Built and reviewed by Claude Opus 5.6 |
| Archived | Done | 2026-12-27 | Vijay: *"Run ship-build"*; for the agents repo: *"Merge into agents"*. Live there since `agents@ff2d7ba` |

- **Track:** `Process / Tooling`
- **Source:** Vijay, 2026-12-27, during `bug-run --sweep`: *"should we tag the ready bugs in green"*, *"that way we will always have an icon next to a bug when it is listed :). love it. can we pls spec it"*

## 1. Problem & Root Cause
In the sweep list, the state of a bug is a plain word at the end of a long line (`· ready`), and hard to spot. **New** and **Needs decision** show nothing at all: `stateNote` in `tools/bug-list.mjs` leaves them out on purpose. So the bugs that need Vijay are recognized only by what is missing. The other lists of `bug-run` have no mark either.

## 2. Proposed Fix & Files Touched

### 2.1 The icons
| Icon | State |
| :-- | :--- |
| ⚪ | New |
| 🟡 | Prepared |
| 🟡 | Needs decision |
| 🟢 | Ready |
| 🟠 | Waiting |
| 🔵 | In progress |
| 🔵 | Fixed, waiting for your merge |
| 🔴 | Stuck |
| ⏸️ | Parked |
| 🚢 | Shipped |
| 🗑️ | Dropped |

- **The word always stays next to the icon,** or in the heading or column of the same list. Two pairs share a color, and red, green and orange look alike to some people.
- **One table in the code:** `STATE_ICONS` in `tools/bug-list.mjs`, next to `stateWord`. No other script has an icon list of its own. A state that is not in it gets its word without an icon, and no error.

### 2.2 Where they appear
| Place | Today | New |
| :--- | :--- | :--- |
| `--sweep`, the list | `1. **High** · Hammerhead …: … 📷 · ready` | `1. 🟢 Ready · **High** · Hammerhead …: … 📷` |
| `--sweep`, one bug | `**Status:** Ready · 2 days old` | `**Status:** 🟢 Ready · 2 days old` |
| `bug-run`, table of states | `Ready` | `🟢 Ready` |
| `--prepare`, `--ready`: the table and the skipped bugs | `ready`, `prepared on …` | the bug's icon, then the same words |
| The run's report, and the lists of `--merge` and `--discard` | `**4 · Manta …**` | `🔵 **4 · Manta …**`, and 🚢 once the run is merged |
| `--abandon`, what it found | `` `<id>`, Ready `` | `` `<id>`, 🟢 Ready `` |
| Claude's or Antigravity's last message | no rule | 🚢 after `--merge`, 🗑️ after `--abandon`, 🔴 for a stuck bug, 🟢 after `--ready` for one that still waits its turn |

- **The state moves to the front of the line** in the sweep list, so that the icons stand below each other. At the end of a long line they would jump about. New and Needs decision are shown too.
- **Several cards under one number,** in different states: `🟢 Ready (2 of 3), ⚪ New (1 of 3)`.
- **A bug that is closed since the list was made:** 🚢 if its card is in `shipped/`, 🗑️ if it is in `abandoned/`, with the word. Today it says only *closed since the list*.
- **In a run's report:** passed 🔵 (🚢 once merged), stuck 🔴. A rejected bug goes back to New: ⚪. Not done, or skipped: the icon of its state when the run began, which the run then has to note. An old run without that note shows no icon.

### 2.3 What stays as it is
- The words on the cards, `SWEEP.md`, the saved list and the run's state files, except the one new note. Scripts read them.
- Commit messages, and a bug named in the middle of a sentence.
- The first bold line of a run's report, because `/check-daily` copies it.
- Findings without a card (`--qualify`): they have no state yet.
- `/project-summary`, `/prepare-daily`, `/check-daily` and `/check-micro-batch`. `/project-summary` is to be rebuilt anyway and can then take the icons from the same table.

### 2.4 Files, all in `$AGENT_HOME/agents`
- `tools/bug-list.mjs`: the table, the list, one bug.
- `tools/bug-run.mjs`: help, `renderPick`, `skippedLines`, `planAbandon`, `renderReport`, `beginCheck`, `planDiscard`.
- `tools/bug-list.test.mjs`, `tools/bug-run.test.mjs`.
- `skills/bug-run/SKILL.md`: an icon column in *States*, and the rule under *Always*: *In a list, the icon of its state stands before each bug*.
- `skills/bug-run/references/finish.md`, `abandon.md`, `ready.md`: the last message.

### 2.5 Tests in the tools repo
- Every state that `stateWord` can return has an icon.
- The sweep list: Ready, New, Needs decision, Waiting, and a number with cards in two states.
- Help, prepare, ready, abandon, discard, and the report of an open and of a merged run.
- A bug closed since the list: once shipped, once abandoned.
- A run's state file from before this change can still be read, and gives a report.

## 3. Track Checklists

### Track A — N/A, no app code
### Track B — N/A, no app code
### Track C — Process / Tooling
- [x] **Where it lives:** the spec in DeepForagers (`20261227-bug-state-icons-spec`, into the day branch). The code in `$AGENT_HOME/agents`, on a branch of its own from `main`; merged there only on Vijay's separate OK that names the repo.
- [x] **Who runs it:** Claude and Antigravity, on both system users, through `bug-run`. Nothing new to start. It counts for both as soon as it is in `main` there.
- [x] **What it can change:** only what is printed, and one more note in the state file of a new run. It deletes nothing. Not to be merged while a bug run is going on.
- [x] **Trial,** from the worktree of the tools repo, on DeepForagers, with list files in scratch, so that the real lists keep their numbers:
  1. `node tools/bug-run.mjs --list <scratch>/list.json`: the table of states has an icon in every row.
  2. The sweep of 2026-12-27 again: `node tools/bug-list.mjs --judged <scratch>/judged.json --cards <scratch>/cards.json --list <scratch>/list.json`, with a fresh `cards.json`. Expected, if no card has changed by then: 8 × `🟢 Ready` and 1 × `⚪ New`, at the front of the lines. The order and the numbers are the same as with the script in `main`.
  3. `--prepare 9` and `--abandon 1 --message "trial"` with that list: icons as in 2.2. Both only print; `git status` is clean afterwards.
  4. The report of a finished real run, drawn again into scratch: 🚢 for its fixed bugs.
- [x] **Undo:** `git revert ff2d7ba 1d08b08` in the tools repo (it was a fast-forward, so there is no merge commit). Reports that are already written keep their icons.

## Also fixed
*(Leave empty. The reviews add what they fixed beyond this spec, and the next reviewer checks every row.)*
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |
| S1 (check-code): four behaviours had no test (*Waiting* in `--abandon`, bugs over the limit, several icons before one bug, one reason with different states) | New | `agents@ff2d7ba` | Three tests added. Of eight deliberate mistakes, four went unnoticed before; now all eight are caught |

## Decision Log
| Date | Decision | Why |
| :--- | :--- | :--- |
| 2026-12-27 | A colored dot, not a green word | The chat shows Markdown, which has no text colors |
| 2026-12-27 | Every state gets an icon, not only Ready | 8 of 9 bugs were Ready: green alone would not have shown the one that needs him |
| 2026-12-27 | 🚢 for Shipped, 🗑️ for Dropped | Vijay: *"ship we can have ship icon. dropped, we can have a garbage bin icon :)"* |
| 2026-12-27 | Build: in the report of a run that was thrown away, a fixed bug shows the icon it had when the run began, not 🔵 | The spec did not name this case. Its card goes back to that state, and nothing waits for a merge any more |
| 2026-12-27 | Build: the table *How it went* in a run's report has the icons too, and `--abandon` calls a bug Waiting where it said Ready | Both list bugs, and the same bug must not have two states in two lists |
| 2026-12-27 | Build: a card that is part of a bigger spec has no icon among the skipped bugs | It has none of the eleven states; the line names the spec that decides about it |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| Tests of the tools repo | PASS | 2026-12-27 | 487 of 487 (all 15 files), at `agents@ff2d7ba` |
| Full run, DeepForagers | PASS | 2026-12-27 | Typecheck, build, `npm test`: 838 of 838, at `e6c313b`. Browser tests: none, nothing that players see was changed |
| Live browser check | N/A — no app code | | |
| Trial | PASS | 2026-12-27 | Repeated in the review at `agents@1d08b08` (only a test file changed after it), by the same session that built it: same result, and the whole sweep output differs from `main` only in the states. Real lists, runs and branches unchanged. First done by the builder, from the worktree of the tools repo, with the lists in scratch. **1.** Help: an icon in every row (⚪ New 1, 🟢 Ready 8). **2.** Sweep: expected 8 × `🟢 Ready` and 1 × `⚪ New` at the front, and got that; order, numbers and saved list are the same as with the script in `main`. **3.** `--prepare 9`: `⚪ to prepare`; `--abandon 1 --message trial`: `🟢 Ready`; `git status` clean. **4.** The reports of `20261223-bugs-1`, `20261223-bugs-2` and `20261225-bugs-1`, drawn into scratch: 🚢 for all six fixed cards. |
| Local checkpoint commit (`fix(bug-state-icons): implemented`) | Done | 2026-12-27 | `e6c313b`, `agents@1d08b08`; clean git tree before review |
| `/check-code 20261227` | PASS | 2026-12-27 | Reviewed `e6c313b`, `agents@1d08b08`, fixes verified at `agents@ff2d7ba`; standards read: 0 of 7, no app code; Must-Fix: 0; fixed: S1; listed: none |
| `/check-ui` | N/A — nothing shipped changed | | |
