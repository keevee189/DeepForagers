# Fix Spec: `/wrap-daily` with five minutes of browser tests (`wrap-five-minutes`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implemented | 2026-12-26 | The five rules were shown in chat; *"yes. but can you break todays time …"* |
| 2a — Build & Polish | Done | 2026-12-26 | Rerun shown to Vijay: *"fantastic. this is good result"* |
| 2b — Checkpoint & Review | PASS | 2026-12-26 | `agents@1dc8b1d`; built and read through by Claude Opus 5.6, no separate review: Vijay was told so before he answered |
| Archived | Yes | 2026-12-26 | Asked to archive the spec and merge it into agents `main` and `20261225`: *"sure."* |

- **Track:** `Process / Tooling`
- **Source:** the first real wrap, 2026-12-26: 29 small tests took 11 minutes, found small glitches only, and did not change the decision

## 1. Problem & Root Cause
`/wrap-daily` looked at how things look, which `/verify-build` and `/check-feature` have checked already. Vijay: *"it is just a time hog"*.

## 2. Proposed Fix & Files Touched
1. **Five minutes for all browser tests, then stop.** The script keeps the time and stops a running command. What was not reached is `not done`.
2. **The automatic browser tests first.**
3. **The agent decides what is important for the rest,** and writes it down before the first test: what today's changes could break, then the main paths. The script only proposes: one test per change and the bag.
4. **Only broken functionality counts,** something a player cannot do. Only then is Vijay asked about `main`.
5. **Glitches are neither looked for nor filed here.** They belong to `/verify-build` and `/check-feature`; for bug fixes to `/check-ui`.

A red browser test is only reported until all tests are sorted into vital and good to have (week of 2026-12-28), unless the app itself is broken. A failed build or unit test still stops the wrap.

- **agents:** `tools/daily.mjs` (`list` shorter, new `clock` and `timed`), its tests, `skills/wrap-daily/SKILL.md`; wording in `AGENTS.md`, `prepare-daily`, `check-ui` and its `consultation.md`
- **DeepForagers:** `rules/skills/wrap-daily.md`, `AGENTS.md`, header of `plans/merge_gates.md`

## 3. Track Checklists
Track A: N/A — tool. Track B: N/A — tool.

### Track C — Process / Tooling (replaces A and B)
- [x] **Where it lives:** both repos, branch `20261226-wrap-five-minutes`; agents into `main`, DeepForagers into the day branch, together: the new script needs the new rules file.
- [x] **Who runs it:** Claude and Antigravity, by `/wrap-daily`.
- [x] **What it can change:** `clock` writes one file in the worktree's git folder; `timed` stops only the process group of the command it started.
- [x] **Trial:** `list` on the day `20261225` as it was before its wrap: 5 changes and 6 main paths instead of 29 tests. `timed` with the real browser suite and a short clock: it is stopped, and no browser, server or test process is left.
- [x] **Undo:** revert the one commit in each repo.

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| Trial | PASS (builder's own trial, no repeat by a reviewer) | 2026-12-26 | `agents@1dc8b1d`. The whole wrap of `20261225` (`bde9534` against `main` at `b1fd979`) in a throwaway copy, without the merge, scripts written fresh: 3:32 in all, browser tests 2:36, suite 63/63, 11 of 11 ok, nothing broken, no question. Before: 21 min. `timed` with the real suite and 25 s: stopped, exit 124, nothing left running, the next command not started |
| `/check-code` | PASS (builder's own read-through of the diff) | 2026-12-26 | `agents@1dc8b1d`; no findings |
| `/check-ui` | N/A — nothing shipped changed | 2026-12-26 | |

## 5. Decision Log
| Date | Decision | Not chosen, and why |
| :--- | :--- | :--- |
| 2026-12-26 | Five minutes, for the browser tests only (*"we give it 5 mins top and it has to stop there"*, *"for the browser tests"*) | A fixed number of tests: it does not say how long it takes |
| 2026-12-26 | Only broken functionality (*"Ignore UI glitches. Only broken functionality"*) | File glitches without a question: looking for them still costs the time |
| 2026-12-26 | Glitches belong to `/verify-build` and `/check-feature` (*"sorry check-feature is what i meant"*); bug fixes to `/check-ui` (*"check-ui is good for bugs"*) | |
| 2026-12-26 | Build: a failed build or unit test still stops (Claude's reading: his words were about browser tests) | Report only: it would stay red for the next day's work |
