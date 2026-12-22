# Fix Spec: Two scripts do nothing when run through a link (`tools-symlink-entry`)

> **How to use:** Process/tooling spec. *"Spec approved"* moves `Fix Spec` to `Implementation Ready` and commits `spec(tools-symlink-entry): approved`, then stops. No script or test changes until *"Start implementation"*.

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-22 | Vijay: *"Spec approved"*. Draft asked for with *"Write the card"* |
| 2a — Build & Polish | Done | 2026-12-22 | Vijay: *"Start implementation"*, then *"Ready for review"*. Branch `20261222-tools-symlink-entry` in both repos |
| 2b — Checkpoint & Review | In review | 2026-12-22 | Commit (`fix(tools-symlink-entry): implemented`): `2352bdb`, `agents@909a108` |
| Archived | Pending | | |

- **Track:** `Process / Tooling`
- **Source:** found in the trial of [`micro-skill-rename`](../shipped/micro-skill-rename/DESIGN.md), 2026-12-22 (case 6). Older than that change.

## 1. Problem & Root Cause
`/home/agent-home` is a link to `/data/agent-home`. Run through the link, two scripts in the agents repo print nothing and exit 0:

| Script | Through `/data/agent-home` | Through `/home/agent-home` |
| :--- | :--- | :--- |
| `check-micro-batch.mjs --json` | "No active batch" | nothing, exit 0 |
| `micro-size.mjs` on `voice-off-card-clear-on-cancel`, a card that fails its check | `FAIL`, exit 1 | nothing, exit 0 |

The second is the worse one: exit 0 reads as a pass.

**Cause:** each script checks that it was started directly by comparing the path it was called with against its real path (`check-micro-batch.mjs:766`, `micro-size.mjs:111`). `path.resolve` keeps the link, so the two never match and the main part is skipped.

**Who is affected:** nobody known today. `AGENT_HOME` is `/data/agent-home` for Claude (`vijay`); Antigravity's user (`vijay_oci`) was not checked.

## 2. Proposed Fix & Files Touched
Use `fs.realpathSync(process.argv[1])` in place of `path.resolve(process.argv[1])`, as `bug-sweep.mjs:306` and `project-summary.mjs:750` already do.

| Repo | File | Change |
| :--- | :--- | :--- |
| agents | `tools/check-micro-batch.mjs`, `tools/micro-size.mjs` | The one line in each |
| agents | `tools/check-micro-batch.test.mjs`, `tools/micro-size.test.mjs` | One test each: run the script through a temporary link and expect the same output and exit code as without it. Written first, and seen to fail |

Out of scope: `oc-card.mjs` and the other scripts, which have no such check.

## 3. Track Checklists
Track A: `N/A — no app change`. Track B: `N/A — no app change`.

### Track C — Process / Tooling
- [ ] **Where it lives:** the agents repo (§2), merged into its `main` on a separate OK. DeepForagers holds only this spec.
- [ ] **Who runs it:** Claude and Antigravity, through the micro batch skills. `project-summary.mjs` and `check-micro-batch.mjs` also import these files; an import must still run nothing.
- [ ] **What it can change:** nothing. Both scripts are read-only.
- [ ] **Trial:** run both commands from §1 through each path. Expected: the same output and exit code through both, matching the `/data/agent-home` column. Before the merge, use a link to the worktree copy. Then `project-summary.mjs` prints the same as before.
- [ ] **Undo:** `git revert` of the one commit in agents.

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `node --test tools/*.test.mjs` (agents) | 163/163 pass | 2026-12-22 | `agents@909a108`; the 2 new tests failed before the fix |
| `npm run typecheck && npm run build && npm test` | 640/640 pass | 2026-12-22 | `50bb9d6` (no DeepForagers code changed) |
| Trial (§3; replaces the browser check and `/check-ui`) | Builder: matched | 2026-12-22 | `agents@909a108`, on the real cards. `check-micro-batch.mjs --json` and `--markdown`: "No active batch", exit 0. `micro-size.mjs .` on `voice-off-card-clear-on-cancel`: `FAIL`, exit 1; on `orca-scale-bar-dock`: `PASS`, exit 0. Same output through the worktree copy, a link to it, and the live copy at its real path. `project-summary.mjs` prints the same as before; importing either file prints nothing |
| Local checkpoint commit (`fix(tools-symlink-entry): implemented`) | Done | 2026-12-22 | `2352bdb`, `agents@909a108`; the WIP commits, squashed with the same content |
| `/check-code <base-branch> plans/fixes/tools-symlink-entry` | | | Reviewed sha; Must-Fix resolved and re-checked to `PASS`; deferred items |
| `/check-ui` | N/A — nothing shipped changed | | |
