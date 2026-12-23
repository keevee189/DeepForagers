# Fix Spec: `bug-run --merge` can say "no fixes" and still bring one in (`bug-run-merge-after-cut`)

> **How to use:** Process/tooling spec. *"Spec approved"* moves `Fix Spec` to `Implementation Ready` and commits `spec(bug-run-merge-after-cut): approved`, then stops.

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Exploring | | *"Spec approved"* → `Implementation Ready` + commit `spec(bug-run-merge-after-cut): approved` |
| 2a — Build & Polish | Pending | | Trigger: *"Start implementation"* |
| 2b — Checkpoint & Review | Pending | | Commit (`fix(bug-run-merge-after-cut): implemented`): |
| Archived | Pending | | |

- **Track:** `Process / Tooling`
- **Source:** `bug-run` /check-code 2026-12-23 (Should-Fix S9; Nice-to-have N4 and N5)

## 1. Problem & Root Cause
All in `$AGENT_HOME/agents/tools/bug-run.mjs`, line numbers at `d97e5d1`.

**S9.** `planMerge` (493-503) goes by the results in the run's state file, not by what is on the run branch. Reproduced by the reviewer:
1. The session dies after the parent merged bug 1 into the run branch, but before `do result`.
2. The run is resumed, and then stopped, as `ready.md` says to do when its checks fail.
3. `--merge` prints "Merging …: no fixes", and `do close merged` accepts it.
4. Bug 1's fix is on the day branch, while the report says "stopped at archive".

The fix had passed its reviews, and `finish.md` step 5 tests the result before the day branch moves. What is wrong is what the user is told, and `--without` cannot leave that bug out.

**N4.** `do result done` for `archive` (380) does not check that the worktree is clean. A stray file is noticed only by the next `do next`, which then refuses. Reproduced.

**N5.** `--discard` does not check for an untidy worktree, though `--merge` does. Leftovers could end up in the "what was learned" commit. Found by reading.

## 2. Proposed Fix & Files Touched
- **S9:** if a card without a pass is already archived on the run branch, `planMerge` names it and refuses, or `do resume` records its result. To be decided.
- **N4:** check for a clean worktree when the archive result is recorded.
- **N5:** give `planDiscard` the same worktree check as `planMerge`.
- Files: `tools/bug-run.mjs`, `tools/bug-run.test.mjs`, and `skills/bug-run/references/` if a step changes.

## 3. Track Checklists
Tracks A and B: N/A — process only.

### Track C — Process / Tooling
- [ ] **Where it lives:** agents repo, into its `main` on a separate OK that names the repo.
- [ ] **Who runs it:** Vijay, through `/bug-run` in Claude or Antigravity.
- [ ] **What it can change:** nothing new; it only refuses more, or records a result that is already true.
- [ ] **Trial:** the four steps above on a throwaway clone. Expected: `--merge` never says "no fixes" while the run branch holds one.
- [ ] **Undo:** revert the commit in the agents repo.

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `node --test $AGENT_HOME/agents/tools/*.test.mjs` | | | A test for each of S9, N4 and N5 |
| Trial | | | Command, commit, expected vs. actual; repeated by the reviewer |
| Local checkpoint commit (`fix(bug-run-merge-after-cut): implemented`) | | | |
| `/check-code <base-branch> plans/fixes/bug-run-merge-after-cut` | | | Reviewed sha |
| `/check-ui` | N/A — nothing shipped changed | | Process only |
