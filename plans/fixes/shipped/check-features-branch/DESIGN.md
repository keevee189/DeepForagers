# Fix Spec: `/check-features` on a shared branch (`check-features-branch`)

> **How to use:** Process/tooling spec. *"Spec approved"* moves `Fix Spec` to `Implementation Ready`.

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implemented | 2026-12-25 | Proposed in chat with its four points; *"ok lets implement that then. we got time and i am sure it is a simple change"* |
| 2a — Build & Polish | Done | 2026-12-25 | The same words |
| 2b — Checkpoint & Review | PASS | 2026-12-25 | built by Opus 5.6, reviewed by its builder; no second reviewer · `agents@a0869ed` |
| Archived | Done | 2026-12-25 | *"Merge and archive"* · live: `agents@a0869ed` |

- **Track:** `Process / Tooling`
- **Source:** Vijay, 2026-12-25: `text-labels` and `chapter-circle` are both on `20261225-text-labels`, set up like the night's collecting branch (`<YYYYMMDD>-feature`)

## 1. Problem & Root Cause
`/check-features` knows a feature in the daily branch or on a branch with its own name. `find()` in `tools/check-features.mjs` never looks at another feature's branch, so it says *"chapter-circle is not built yet"*. It knows `<YYYYMMDD>-feature`, but only for archived features, and then it asks for a new worktree and gives nothing to compare with.

## 2. Proposed Fix & Files Touched
`/check-features <feature> <feature> … --branch <branch>`: these features are all on this one branch.

**`tools/check-features.mjs`, `list … --branch <branch>`:**
1. Looks for every spec on that branch only, active or archived. A feature is built if a commit since the daily branch names it and changes code.
2. Order: as they were built. For each: the branch, its worktree, and the range of its own changes, `<commit before its first>..<its last>`.
3. Not ready, as today: 2b has not passed, or the worktree has uncommitted changes.
4. Names features that were built on this branch and not asked for, because they are merged together.
5. Refuses: a branch that does not exist, one that is already in the daily branch, the daily branch itself, and tools (they keep a branch each, in two repos).

**`skills/check-features/SKILL.md`:**
- One package: if one is not ready, none is reviewed yet.
- Tests once, on the branch's last commit. One reviewer after another in the branch's worktree, also with `--parallel`. All reports on that branch.
- A Must-Fix in one holds up all. All reports are answered first, then all signed off, because a later fix cancels a sign-off. Then archive all, one merge.

Without `--branch` nothing changes.

**Out of scope:** the night check (`night-feature-check`) using it; `/ship-build`.

## 3. Track Checklists
### Track C — Process / Tooling
- [x] **Where it lives:** agents repo, branch `20261225-check-features-branch`, into its `main` on a separate OK. DeepForagers, same branch name, into the daily branch: only this spec.
- [x] **Who runs it:** Claude or Antigravity, by `/check-features`.
- [x] **What it can change:** the script only reads. The skill commits reports on the named branch, nothing else.
- [x] **Trial:** `list --agent claude chapter-circle text-labels --branch 20261225-text-labels` on the real repo. Expected: `text-labels` first, its changes end at `9fde57b`; `chapter-circle`, its changes start after `e1f276f`; both built by Antigravity; ready or not ready as their 2b rows say. Nothing in the repo changes.
- [x] **Undo:** `git revert` in the agents repo.

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-25 | 778/778; tool tests 289/289 on `agents@a0869ed`, 3 of them new |
| Trial | PASS | 2026-12-25 | By the builder, twice. On the real branch at `e797c84`: both *not ready*, as their 2b rows say; no branch and no file changed. In a throwaway clone at `agents@a0869ed`, with both rows set to `PASS`: `text-labels` first, `05154d7..9fde57b`, then `chapter-circle`, `e1f276f..1d71e8d`, both built by Antigravity: as expected. Not run: a review by the new skill text; its first real use is these two features |
| Local checkpoint commit | Done | 2026-12-25 | `agents@a0869ed`; here only this spec |
| `/check-code 20261225 plans/fixes/check-features-branch` | PASS | 2026-12-25 | The builder read the whole diff against §2: no findings. The way without `--branch` is unchanged; its 16 older tests pass as they were |
| `/check-ui` | `N/A — nothing shipped changed` | 2026-12-25 | |
