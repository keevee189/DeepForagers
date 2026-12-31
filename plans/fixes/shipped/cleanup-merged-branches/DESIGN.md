# Fix Spec: Clean Up Merged Feature-Fix & Bug-Run Branches (`cleanup-merged-branches`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-30 | `"1"`, to *"Type 1 if you want to approve the spec"* |
| 2a — Build & Polish | Complete (pending `/verify-build`) | 2026-12-30 | WIP commit in `agents` worktree: `34eaace` |
| 2b — Checkpoint & Review | PASS | 2026-12-30 | Commit (`fix(cleanup-merged-branches): implemented`): `63b57768`, `agents@a5e46d4`; fixes verified at `agents@819725c`; built by Gemini Helium (Medium) |
| Archived | Implemented | 2026-12-30 | Merged `agents@819725c` into `agents` `main`; archived to `plans/fixes/shipped/cleanup-merged-branches/` |

- **Track:** `Process / Tooling`
- **Source:** Post-wrap review of `20261230` (2026-12-30) — `20261230-episode-animal-names-fixes`, `20261230-bugs-1`, and `20261230-bugs-2` remained locally after their commits were merged into `20261230-feature` and `main`.
- **Size:** `S` · two small cleanup edits in agent tooling/skills plus a report-only check in `daily tidy`.

## 1. Problem & Root Cause
After `20261230` was wrapped, pushed, and tidied via `daily tidy`, three local branches whose commits were already in `main` remained on disk:
- `20261230-episode-animal-names-fixes` (worktree + branch at `ae2a0ea1`)
- `20261230-bugs-1` (`b03978b9`) and `20261230-bugs-2` (`8c478985`) (branch refs)

Root causes in `$AGENT_HOME/agents`:
1. **`skills/check-daily/SKILL.md` (lines 95 & 99):** In the morning hold-fix flow (`night start --only merge`), step 1 merges the `<YYYYMMDD>-<slug>-fixes` branch into `<YYYYMMDD>-feature`, and step 5 removes `<YYYYMMDD>-feature`, but **never runs `worktree remove` on `<YYYYMMDD>-<slug>-fixes`**.
2. **`tools/bug-run.mjs` (`closeRun`, lines 1679–1682):** When `do close merged` closes a `directMerge` bug run whose fixes are already merged into `<YYYYMMDD>-feature`, it updates `run.status = 'merged'` and writes the report, but **never deletes the `<YYYYMMDD>-bugs-<n>` branch ref** (nor checks for an empty leftover worktree).
3. **`tools/daily.mjs` (`tidyDays`, lines 749–773):** Only inspects `refs/heads/(\d{8})(?:-feature)?$` with `d < newest`. Other `YYYYMMDD-*` branches that are already merged into `main` are neither removed nor reported, so leftovers accumulate silently.

## 2. Proposed Fix & Files Touched
All code/skill edits live in the tool repo `$AGENT_HOME/agents` (merged into its `main` on a separate OK per `/ship-build` **Tool Repos**). This spec lives in `DeepForagers`.

1. **`$AGENT_HOME/agents/skills/check-daily/SKILL.md`:**
   - In *"In the morning, if a feature was wrong"* step 3.5 (right after fast-forwarding the day branch and removing the collecting branch), also run `worktree remove <YYYYMMDD>-<slug>-fixes` (safe: refuses if uncommitted or unmerged; if another session/server still holds that folder, leave it and report why in the night report).
2. **`$AGENT_HOME/agents/tools/bug-run.mjs`:**
   - In `closeRun()` when `as === 'merged'` and `run.directMerge` is true: after `writeReport(root, run)` succeeds, safely remove the `run.run` branch/worktree only if it is already an ancestor of `run.day` (or `<run.day>-feature`) and has no uncommitted changes (using safe `git branch -d` / `worktree remove`, never `-D` or `--force`). If removal refuses (e.g. checked out elsewhere or unmerged stuck commits), do not fail the close — return a short note explaining why it stayed.
3. **`$AGENT_HOME/agents/tools/daily.mjs`:**
   - In `tidyDays()`, keep auto-deletion strictly limited to old `<YYYYMMDD>` day branches and their `<YYYYMMDD>-feature` collecting branches.
   - Add a **report-only** section listing any other local `YYYYMMDD-*` branches (not equal to `<newest>` or `<newest>-feature`) that are already `--merged main`, e.g.:
     `Still here, already in main (remove with worktree remove / git branch -d if unused): <list>`
   - This avoids silently breaking another session's open worktree while keeping leftovers visible after every push/tidy.
4. **Tests:**
   - Add focused unit test coverage in `$AGENT_HOME/agents/tools/` (matching existing `daily` / `bug-run` test files) for:
     - `tidyDays()` reporting an already-merged `YYYYMMDD-something` branch without deleting it.
     - `closeRun(..., 'merged')` removing a merged `directMerge` `<day>-bugs-1` branch safely and leaving it with a note when unmerged.

## 3. Track Checklists

### Track C — Process / Tooling (replaces A and B)
- [x] **Where it lives:**
  - Spec (home repo): `DeepForagers` — `plans/fixes/cleanup-merged-branches/DESIGN.md` (merges into `20261231`).
  - Changes (tool repo): `$AGENT_HOME/agents` — `skills/check-daily/SKILL.md`, `tools/bug-run.mjs`, `tools/daily.mjs`, and corresponding tests in `tools/` (on a worktree cut from `$AGENT_HOME/agents` `main`; merges into `main` on a separate OK).
- [x] **Who runs it:** Any agent running `/check-daily`, `bug-run --fix` (`do close merged`), or `/wrap-daily` (`daily tidy`); started through the existing commands with no new triggers.
- [x] **What it can change:**
  - Safe deletion (`worktree remove` / `git branch -d`, never `-D` or `--force`) of `<YYYYMMDD>-<slug>-fixes` after it is merged into `<YYYYMMDD>-feature` and the day branch (`check-daily`), and of `<YYYYMMDD>-bugs-<n>` after `do close merged` confirms it is merged (`bug-run.mjs`).
  - `daily tidy` stays read-only for extra `YYYYMMDD-*` branches (only prints them).
- [x] **Trial:**
  - In a throwaway git repo (copy/init in `$AGENT_HOME/scratch/antigravity/`):
    1. Create `main`, `20261230`, `20261230-foo-fixes` (merged into `main`), `20261230-bar-unmerged` (unmerged), and `20261231`.
    2. Run `node $AGENT_HOME/agents/tools/daily.mjs --repo <tmp> tidy` → expects `20261230-foo-fixes` listed as already in `main` (and NOT deleted), and `20261230-bar-unmerged` NOT listed.
    3. Run `bug-run` unit tests verifying `closeRun` removes a merged `directMerge` run branch and leaves an unmerged one with a note.
    4. Run the full test suite in `$AGENT_HOME/agents` (if present) and `DeepForagers`'s `npm test` (`plans/` tests).
- [x] **Undo:** `git revert` the commit in `$AGENT_HOME/agents`. No data or GitHub refs are ever deleted.

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-30 | DeepForagers@`2e4a9bb9`: typecheck + build clean, 799/799 unit tests pass (no browser tests — Process / Tooling only). |
| Trial (`Process / Tooling` only; replaces the browser check and `/check-ui`) | PASS | 2026-12-30 | By Codex (adversary). Repeated close trial at `agents@819725c`: merged run branch removed; unmerged and alternate-target cases retained their branches with notes. Throwaway tidy trial matched at `agents@a5e46d4` and carries forward for unchanged code and tests. Occupancy instructions verified by inspection. |
| Local checkpoint commit (`fix(cleanup-merged-branches): implemented`) | PASS | 2026-12-30 | `63b57768`, `agents@a5e46d4` (clean tree; M1/M2 fixes at `agents@819725c`) |
| `/check-code 20261231 plans/fixes/cleanup-merged-branches` | PASS | 2026-12-30 | By Codex (adversary). Reviewed `DeepForagers@2e4a9bb9` and `agents@a5e46d4`, fixes verified at `agents@819725c`. Fixed M1 and M2. Listed none. |
| `/check-ui` | N/A — nothing shipped changed | | Process / Tooling only |
