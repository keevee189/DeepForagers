# Fix Spec: `/check-features` on a shared branch (`check-features-branch`)

> **How to use:** Process/tooling spec. *"Spec approved"* moves `Fix Spec` to `Implementation Ready`.

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-25 | Proposed in chat with its four points; *"ok lets implement that then. we got time and i am sure it is a simple change"* |
| 2a — Build & Polish | In progress | 2026-12-25 | The same words |
| 2b — Checkpoint & Review | Pending | | Commit (`fix(check-features-branch): implemented`): |
| Archived | Pending | | |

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
- [ ] **Where it lives:** agents repo, branch `20261225-check-features-branch`, into its `main` on a separate OK. DeepForagers, same branch name, into the daily branch: only this spec.
- [ ] **Who runs it:** Claude or Antigravity, by `/check-features`.
- [ ] **What it can change:** the script only reads. The skill commits reports on the named branch, nothing else.
- [ ] **Trial:** `list --agent claude chapter-circle text-labels --branch 20261225-text-labels` on the real repo. Expected: `text-labels` first, its changes end at `9fde57b`; `chapter-circle`, its changes start after `e1f276f`; both built by Antigravity; ready or not ready as their 2b rows say. Nothing in the repo changes.
- [ ] **Undo:** `git revert` in the agents repo.

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | |
| Trial | | | |
| Local checkpoint commit | | | |
| `/check-code 20261225 plans/fixes/check-features-branch` | | | |
| `/check-ui` | `N/A — nothing shipped changed` | 2026-12-25 | |
