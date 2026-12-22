# Fix Spec: Three scripts do nothing when run through a link (`tools-symlink-entry`)

> **How to use:** Process/tooling spec. *"Spec approved"* moves `Fix Spec` to `Implementation Ready` and commits `spec(tools-symlink-entry): approved`, then stops. No script or test changes until *"Start implementation"*.

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implemented | 2026-12-22 | Vijay: *"Spec approved"*. Draft asked for with *"Write the card"* |
| 2a — Build & Polish | Done | 2026-12-22 | Vijay: *"Start implementation"*, then *"Ready for review"*. Branch `20261222-tools-symlink-entry` in both repos |
| 2b — Checkpoint & Review | PASS | 2026-12-22 | Commit (`fix(tools-symlink-entry): implemented`): `2352bdb`, `agents@909a108`; `picks.mjs` added at `agents@9898630` |
| Archived | Done | 2026-12-22 | Vijay: *"Yes, archive and merge"*, in answer to "Archive this fix and merge it into 20261222 and agents main?" agents `main` is at `9898630` |

- **Track:** `Process / Tooling`
- **Source:** found in the trial of [`micro-skill-rename`](../micro-skill-rename/DESIGN.md), 2026-12-22 (case 6). Older than that change.

## 1. Problem & Root Cause
`/home/agent-home` is a link to `/data/agent-home`. Run through the link, three scripts in the agents repo print nothing and exit 0:

| Script | Through `/data/agent-home` | Through `/home/agent-home` |
| :--- | :--- | :--- |
| `check-micro-batch.mjs --json` | "No active batch" | nothing, exit 0 |
| `micro-size.mjs` on `voice-off-card-clear-on-cancel`, a card that fails its check | `FAIL`, exit 1 | nothing, exit 0 |
| `skills/check-weekly/picks.mjs --bogus`, a wrong option | an error, exit 2 | nothing, exit 0 |

`micro-size.mjs` is the worst one: exit 0 reads as a pass.

**Cause:** each script checks that it was started directly by comparing the path it was called with against its real path (`check-micro-batch.mjs:766`, `micro-size.mjs:111`, `picks.mjs:331`). `path.resolve` keeps the link, so the two never match and the main part is skipped.

**Who is affected:** nobody known today. `AGENT_HOME` is `/data/agent-home` for Claude (`vijay`); Antigravity's user (`vijay_oci`) was not checked.

## 2. Proposed Fix & Files Touched
Use `fs.realpathSync(process.argv[1])` in place of `path.resolve(process.argv[1])`, as `bug-sweep.mjs:306` and `project-summary.mjs:750` already do.

| Repo | File | Change |
| :--- | :--- | :--- |
| agents | `tools/check-micro-batch.mjs`, `tools/micro-size.mjs` | The one line in each |
| agents | `skills/check-weekly/picks.mjs`, `skills/check-weekly/picks.test.mjs` | The same line and the same test |
| agents | `tools/check-micro-batch.test.mjs`, `tools/micro-size.test.mjs` | One test each: run the script through a temporary link and expect the same output and exit code as without it. Written first, and seen to fail |

Out of scope: every other script in the agents repo. A search on 2026-12-22 found the faulty form (`path.resolve`) in no other file.

## 3. Track Checklists
Track A: `N/A — no app change`. Track B: `N/A — no app change`.

### Track C — Process / Tooling
- [x] **Where it lives:** the agents repo (§2), merged into its `main` on a separate OK. DeepForagers holds only this spec.
- [x] **Who runs it:** Claude and Antigravity, through the micro batch skills and `/check-weekly`. `project-summary.mjs` and `check-micro-batch.mjs` also import these files; an import must still run nothing.
- [x] **What it can change:** nothing. The two scripts in `tools/` are read-only; what `picks.mjs` does when run is unchanged.
- [x] **Trial:** run the commands from §1 through each path, and `picks.mjs --dry-run`. Expected: the same output and exit code through both, matching the `/data/agent-home` column. Before the merge, use a link to the worktree copy. Then `project-summary.mjs` prints the same as before.
- [x] **Undo:** `git revert` of the two commits in agents.

### Decision Log
| Date | Decision | Why |
| :--- | :--- | :--- |
| 2026-12-22 | `picks.mjs` added after the review | Review finding S1: it has the same fault, which the draft wrongly ruled out. Vijay: *"Add it here"* |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `node --test tools/*.test.mjs skills/check-weekly/picks.test.mjs` (agents) | 178/178 pass | 2026-12-22 | `agents@9898630`; the 3 new tests each failed before the fix |
| `npm run typecheck && npm run build && npm test` | 640/640 pass | 2026-12-22 | `50bb9d6` (no DeepForagers code changed) |
| Trial (§3; replaces the browser check and `/check-ui`) | PASS | 2026-12-22 | By an independent reviewer: first at `2352bdb`, `agents@909a108`; widened to `picks.mjs` and repeated at `9816309`, `agents@9898630`, on the real cards. All three scripts give the same output and exit code through the worktree copy, a link to it, and the live copy (`agents@835a604`) at its real path. The live copy through `/home/agent-home` still prints nothing, exit 0. `project-summary.mjs` prints the same, live against worktree |
| Local checkpoint commit (`fix(tools-symlink-entry): implemented`) | Done | 2026-12-22 | `2352bdb`, `agents@909a108`; the WIP commits, squashed with the same content |
| `/check-code 20261222 plans/fixes/tools-symlink-entry` | PASS | 2026-12-22 | Reviewed `2352bdb`, `agents@909a108`; re-checked at `9816309`, `agents@9898630`; Must-Fix: 0; S1 (`picks.mjs` had the same fault) fixed and verified; N1, N2 (spec wording) fixed; deferred: none |
| `/check-ui` | N/A — nothing shipped changed | | |
