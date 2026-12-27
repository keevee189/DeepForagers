# Fix Spec: Sizes S, M, L, XL for bugs, with real fix times (`bug-sizes`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-27 | Vijay: *"Spec approved"* |
| 2a — Build & Polish | Done | 2026-12-27 | Trigger: *"Start implementation"*. Built in Antigravity (Gemini Helium) |
| 2b — Checkpoint & Review | PASS | 2026-12-27 | Commit (`fix(bug-sizes): implemented`): `95fa2ee`, `agents@a4e4b3b`; review fixes `agents@434c2d0`, `agents@62a938d`, `agents@a8f4038`. Adversarial re-check PASS (Claude Opus 5.6) |
| Archived | Archived | 2026-12-27 | Vijay: *"Verified, archive it"* (and *"yes please"* for `agents` `main`); moved to `plans/fixes/shipped/bug-sizes/`; `agents` merged at `a8f4038` |

- **Track:** `Process / Tooling`
- **Source:** Vijay, 2026-12-27: *"will you also be able to estimate the complexity of a bug (more like TTL for a fix)"*, *"i am fine with t-shirt size : S, M, L, XL"*, *"we will also get some numbers on median numbers for TTL for each t-shirt size"*

## 1. Problem & Root Cause
The sweep says how much a bug matters (High, Medium, Low), but not how much work it is. Vijay cannot pick the quick ones, or plan an evening. There is also no short overview by numbers.

## 2. Proposed Fix & Files Touched

### 2.1 The four sizes
| Size | Meaning | The script's first guess, from the card |
| :-- | :--- | :--- |
| **S** · easy | One clear change in one place | At most 2 code files **and** at most 3 must-run tests |
| **M** · medium | A few places, or something about timing or state | Everything between S and L |
| **L** · hard | Shared code that many stories or screens use | 6 or more code files |
| **XL** · complex | Too big or too open for a bug run: needs its own spec, or has to be split | Never guessed: only an agent or Vijay says XL |

- **Code files** are the different files in `ts/`, `styles/` and `server/` that the card names above its checklists. Tests do not count.
- **The agent that reads the card corrects the guess,** with a reason of a few words: up for timing or state, for something every story shows, or for a cause that is not certain; down if a file is only mentioned. In doubt, the higher one.
- **Vijay has the last word:** *"that's L"* in a sweep.

### 2.2 Tried on finished fixes
All 14 app fixes whose working time could be read: six from the bug runs' state files, eight from Claude's session logs. The time is from the start of the build to the archive commit, without waiting for Vijay.

| Size | Fixes | Median | From - to |
| :-- | --: | --: | :--- |
| **S** | 3 | **12 min** | 11 - 16 |
| **M** | 9 | **25 min** | 13 - 84 |
| **L** | 2 | about 49 min | 46 - 51 |

S: `update-recovery-any-startup-error` 11, `parental-gate-popover-overlap` 12, `atlas-marker-badge-overlap` 16. M: `manta-lens-mobile-telemetry-overlap` 13, `gannet-landscape-telemetry-overlap` 18, `barreleye-lens-compact` 20, `manta-telemetry-covers-head-phone` 20, `barreleye-dome-label-clearance` 25, `manta-spotlight-badge-covers-cards` 25, `back-nav-stale-dom-cache` 27, `coral-reef-low-on-phones` 31, `map-card-button-cut-off-phone` 84. L: `quick-fixes-20261224` 46, `phone-fixes` 51.

On all 55 finished app fixes, the changed lines grow with the size as well: median 15 (S, 21 fixes), 103 (M, 25), 170 (L, 9).

**What these numbers cannot do:**
- **They are few, and the limits (2, 3, 6) were chosen with these same fixes in view.** The limit of 3 tests moves only one of the 14, from S to M. The next ten bugs are the real test.
- **They come from the old way,** where every bug had its own two checks. Now a run has one check for all its bugs, so new times should be shorter.
- **One fix can be far off:** `map-card-button-cut-off-phone` was M and took 84 minutes, because five more rounds of wishes and repairs came in.
- Twelve were built by Claude and two by Antigravity (31 and 51 minutes): too few to compare the two.

### 2.3 Where the size is kept
- **On the card:** `- **Size:** M · timing of the voice`, below `Player impact:`. Written by `/ideate` (bugs only), `bug-run --prepare` and `bug-run --qualify`, whenever they write or complete a card. No existing card is changed for this: that would undo its approval.
- **A card without the line:** the sweep takes the script's guess, corrected by the agent (`"size"` and `"sizeWhy"` in `judged.json`), and marks it `M?` until it is on a card or Vijay has said it.
- **Vijay's own size** is saved like his own rating, in a new column of `plans/fixes/SWEEP.md`, and wins over the card. A `SWEEP.md` without that column can still be read.
- **Order of trust:** Vijay's word, the card, the agent, the guess.

### 2.4 The commands
| Command | What it shows |
| :--- | :--- |
| `bug-run --sweep` | As today, most urgent first, with the size: `1. 🟢 Ready · **High** · S · Hammerhead …` |
| `bug-run --sweep ready` | Only bugs that are Ready |
| `bug-run --sweep easy` | S to XL. Within one size, most urgent first |
| `bug-run --sweep hard` | XL to S |
| `bug-run --sweep ready easy` | Both together, in any order of the words. Also with `high`, `all` or a number |
| `bug-run --sweep summary` | Only numbers (2.5). No walk, no pictures, nothing saved, and the last list stays as it is |

- **Plain words, not `--ready` and `--easy_to_hard=true`:** `--ready` alone starts fixing. If somebody types them anyway, the help names the right command, and nothing starts.
- **`small` keeps its meaning:** the cards for the local model. The sizes are only called S, M, L and XL.
- **Numbers:** with `ready`, `easy` or `hard`, the printed list is numbered 1, 2, 3 …, and `--prepare`, `--ready` and `--abandon` use the numbers of that list, as always the last one printed.
- **A number with several cards** has the size of its biggest card.

**XL in `--ready`:** skipped, with the reason *"XL: needs its own spec, or has to be split"*. If Vijay names it by number, the same. `--prepare` takes it, and suggests how to split it.

### 2.5 The summary
Made by the script alone, so it takes seconds. With today's bugs and the script's guesses:

| | High | Medium | Low | All |
| :-- | --: | --: | --: | --: |
| **S** | 1 | 3 | | 4 |
| **M** | 1 | 1 | 1 | 3 |
| **L** | | 2 | | 2 |
| **All** | 2 | 6 | 1 | **9** |

- Above it, the states (*🟢 Ready 8 · ⚪ New 1*). Below it, how many sizes are only guessed, and the bugs with no rating yet, in a column of their own.
- Then the times: `S: 12 min (3 fixes, 11 to 16) · M: 25 min (9, 13 to 84) · L: too few`.

### 2.6 Real times
- **A run notes the size** of each of its bugs when it starts, next to the state.
- **The time of a bug** is its own minutes (fix, repairs, merge) plus an equal share of the run's checks. It counts when the run is merged. Waiting for Vijay does not count.
- **Stuck bugs** are not in the median, but are named: *"1 more got stuck"*. Otherwise a size would look easier than it is.
- **A median is shown from three fixes on,** always with their number and the range. Never as a promise for one bug.
- **The 14 old times** go into `plans/fixes/SIZES.md`, marked `old way`. They are shown, with these words, for a size that has fewer than three new ones, and never mixed with new ones.
- **After ten new fixes** the summary says once per call: *"10 fixes with a size: time to look at the limits again"*, until the date of that look is in `SIZES.md`.
- **Not counted:** single fixes outside a bug run. Their times are kept elsewhere, and can be added later.

### 2.7 Files
**In `$AGENT_HOME/agents`:**
- `tools/bug-list.mjs`: the guess, the size line, `SWEEP.md`, the order, the filter, the summary.
- `tools/bug-run.mjs`: the help, XL in `--ready`, the size in a run's state file and report table.
- `tools/bug-list.test.mjs`, `tools/bug-run.test.mjs`.
- `skills/bug-run/SKILL.md`, `references/sweep.md`, `prepare.md`, `qualify.md`, `ready.md`, and a new short `references/size.md` with 2.1.
- `skills/ideate/references/fix-feature-spec.md`: the size line for bugs.

**In DeepForagers:** `plans/fixes/FIX_TEMPLATE.md` and `plans/fixes/micro/README.md` (the line), `plans/fixes/SIZES.md` (new).

### 2.8 Tests in the tools repo
- The guess at each limit: 2 and 3 files, 3 and 4 tests, 5 and 6 files; the same file named twice; a test file named.
- The order of trust in 2.3, and a wrong word in the size line: named like a wrong `Player impact:`, and guessed.
- `easy`, `hard`, `ready` and all of them together; the new numbers work in `--prepare`.
- `summary` leaves the last list and every file as they are.
- `--ready` skips an XL and says why.
- Median of an odd and an even number of fixes, fewer than three, stuck bugs, a run without sizes, the share of the check.
- A `SWEEP.md` without the new column is read, and no answer in it is lost.

## 3. Track Checklists

### Track A — N/A, no app code
### Track B — N/A, no app code
### Track C — Process / Tooling
- [x] **Where it lives:** this spec, the template and `SIZES.md` in DeepForagers, into the day branch. The code in `$AGENT_HOME/agents`, on a branch of its own from `main`; merged there only on Vijay's separate OK that names the repo.
- [x] **Who runs it:** Claude and Antigravity, on both system users, through `bug-run`. Nothing new to start.
- [x] **What it can change:** a line on cards that are being written anyway, one column in `SWEEP.md`, one more note in a new run's state file. It deletes nothing. Not to be merged while a bug run is going on.
- [x] **Trial,** from the worktree of the tools repo, with list files in scratch:
  1. `--sweep summary` on DeepForagers. Expected, if no card has changed: the table in 2.5.
  2. The guesses for the 14 fixes of 2.2, from their cards as they were approved: the same sizes and medians.
  3. `--sweep ready easy`: 8 bugs, first the four of size S, High before Medium; the last two are `app-above-phone-bar` and `wave-scene-orcas`.
  4. `git status` clean afterwards, and Claude's and Antigravity's own last lists unchanged.
- [x] **Undo:** `git revert` of the commits in both repos. The size lines on cards do no harm.

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |
| Review 1 `N1`: even-count median rounding | new | `agents@434c2d0` | `bug-list.test.mjs` (`median([10.1, 10.2, 10.3, 10.4]) === 10.3`) |
| Review 1 `N2`: dead `'xl'` in `WORK.prepare` | new | `agents@434c2d0` | `bug-run.test.mjs` (167/167 pass) |
| Adversarial `M1`: persist agent size in `SWEEP.md` with `?` | new | `agents@62a938d` | `bug-list.test.mjs` (170/170 pass); re-check PASS |
| Adversarial `S1`: skip whole stop when any card is XL | new | `agents@62a938d` | `bug-run.test.mjs` (170/170 pass); re-check PASS |
| Adversarial `S2`: explicit `summary` command in `sweep.md` | new | `agents@62a938d` | `sweep.md` |
| Adversarial `N1`–`N2`: `listOf` filtered total; ignore stale non-guessed `savedSize` | new | `agents@62a938d` | `bug-list.test.mjs`, `bug-run.test.mjs` (170/170 pass); re-check PASS |
| Re-check `S3`–`S4`, `N4`: reject malformed `Your size`; keep `size` note on changed card; direct `gather()` drop test | new | `agents@a8f4038` | `bug-list.test.mjs`, `bug-run.test.mjs` (170/170 pass) |

## Decision Log
| Date | Decision | Why |
| :--- | :--- | :--- |
| 2026-12-27 | Sizes S, M, L, XL, not minutes for each bug | Vijay: *"i am fine with t-shirt size"*. The same size took 13 to 84 minutes |
| 2026-12-27 | `easy` and `hard` sort by size alone, not by rating first | Suggested by Claude, Vijay: *"Perfect. love it."* The rating stays on every line; most urgent first stays the default |
| 2026-12-27 | `--sweep ready easy` and `--sweep summary`, not `--ready --easy_to_hard=true` | The same. `--ready` alone starts a run |
| 2026-12-27 | XL is not fixed by a bug run | The same |
| 2026-12-27 | The first guess counts files and tests; the first idea (4 files for L) was changed to 6 | Vijay: *"you might tweak your algo"*. With 4, seven fixes of 18 to 84 minutes would have been L, and L hardly slower than M |
| 2026-12-27 | Agent-judged sizes are also saved in `SWEEP.md` marked with `?` (e.g. `XL?: too open`), and dropped when the card changes | Review `M1`: otherwise the next sweep lost the agent's size (including `XL`) and fell back to the script's guess |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| Tests of the tools repo | PASS | 2026-12-27 | `node --test bug-list.test.mjs bug-run.test.mjs`: 167/167 pass (`agents@434c2d0`); DeepForagers `npm run typecheck && npm run build && npm test`: 838/838 pass |
| Live browser check | N/A — no app code | | |
| Trial | PASS | 2026-12-27 | Reviewer repeat at `agents@a4e4b3b` (scratch `review-trial/`): Trial 1 (`--summary`): 8 open big bugs (Ready 4, New 1, In progress 3 in `20261227-bugs-1`; S: 3, M: 3, L: 2; `SIZES.md` not yet on `20261227`). Trial 2: 14/14 exact matches (`S` 3 med 12 [11–16], `M` 9 med 25 [13–84], `L` 2 med 48.5 [46–51]). Trial 3 (`--ready --sort easy`): 4 ready bugs renumbered 1–4, `S` (High→Med) → `L` ending `app-above-phone-bar`, `wave-scene-orcas`. Trial 4: git clean across all 3 checkouts, Claude & Antigravity saved-list SHA-256 unchanged. |
| Local checkpoint commit (`fix(bug-sizes): implemented`) | Done | 2026-12-27 | `95fa2ee` (DeepForagers), `agents@a4e4b3b` (`$AGENT_HOME/agents`), fixes `agents@434c2d0` |
| `/check-code 20261227 plans/fixes/bug-sizes` | PASS | 2026-12-27 | Reviewed `27378b6`, `agents@a4e4b3b` (reviewer: Gemini Neon (Medium)); fixes verified by unit tests at `agents@434c2d0`; standards read: 0 of 7 (tooling only); Must-Fix: 0; fixed: S1 (old-way stuck mix in `renderSummary`), S2 (agent-judged XL/size carried from `savedList` to `bug-run`), S3 (`renderSummary` `NOT_BUG` check honors card override), S4 (unit tests for `Your size` round-trip, multi-card `stopSize`, 10-fix reminder, renumbered `--prepare`), N1 (even-count median rounding), N2 (dead `'xl'` in `WORK.prepare`); listed: none |
| `/check-code 20261227` (adversarial) | PASS | 2026-12-27 | Reviewed `568d3f1`, `agents@434c2d0`, fixes verified at `b5b00a9`, `agents@62a938d` (Claude Opus 5.6, `--review-only`); fixed: M1, M2, S1, S2, N1, N2, N3; follow-ups S3, S4, N4, N5 fixed at `agents@a8f4038` (170/170 pass) |
| `/check-ui` | N/A — nothing shipped changed | | |
