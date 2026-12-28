# Fix Spec: Antigravity's bug runs get their worktree in Claude's folder (`bug-run-worktree-folder`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-27 | Vijay: *"Spec approved"*, to *"Is the bug-run-worktree-folder spec approved?"* |
| 2a — Build & Polish | Complete | 2026-12-28 | Implemented in `agents` commit `b18f3ab` (squashed from WIP `1e4b295`); all 4 §4 trial cases matched |
| 2b — Checkpoint & Review | PASS | 2026-12-28 | Commit (`fix(bug-run-worktree-folder): implemented`): `5bd2972c`, `agents@b18f3ab`; built by Antigravity (Gemini Helium (Medium)); DeepForagers full run 852/852 pass (0 browser tests, tool-only) |
| Archived | Implemented | 2026-12-28 | Claude reviewed `agents@b18f3ab` and `DeepForagers@124cbdd3` independently (ready to go live, no problems found; 135/135 tests passed; both new tests fail on `13bff02`; §4 trial 4/4 matched). Vijay OK'd merging `20261228-bug-run-worktree-folder` into `$AGENT_HOME/agents` `main` (fast-forwarded to `b18f3ab`, no open bug run) and archiving into `20261228`. |

- **Track:** `Process / Tooling`
- **Source:** Vijay, 2026-12-27, about the run `20261227-bugs-2`: *"the worktree for AG is using .claude. I think there is a config error. it should be .gemini in the repo"*
- **Player impact:** not a bug
- **Priority:** small, but first on 2026-12-28, before any other run (Vijay, 2026-12-27: *"we can take care of this small bug before we run anything tomorrow"*)

## 1. Problem & Root Cause
A bug run that Antigravity starts works in `.claude/worktrees/<run>`. Its other builds are in `.gemini/worktrees/`. The run itself works: it saves its path and cleans up the right folder, and git ignores both.

**Cause:** `addWorktree` in `$AGENT_HOME/agents/tools/worktree.mjs` takes Claude's folder if the caller names none. `$AGENT_HOME/agents/tools/bug-run.mjs` names none in two places:
- `startRun`, which knows its agent (`--ready`);
- `specFolder`, which is not told who asks (`do worktree`, for the cards).

## 2. Proposed Fix & Files Touched
- **`startRun`** passes the folder of its agent.
- **`do worktree`** needs `--agent <claude|antigravity>` and passes its folder. Without it: an error that names the option. Every skill text that calls `do worktree` gives it.
- **`addWorktree`** has no default folder any more, so that a new caller cannot make the same mistake.
- A run that is open keeps the path it has saved. Nothing is moved.
- **Files, all in the `agents` repo:** `tools/bug-run.mjs`, `tools/worktree.mjs`, `tools/bug-run.test.mjs`, and the files in `skills/bug-run/references/` that call `do worktree`. Merging there needs a separate OK that names it, **and no bug run may be open**.

## 3. Track Checklists
Tracks A and B: `N/A — tool only`.

### Track C — Process / Tooling
- [x] **Where it lives:** `agents` repo, into its `main`; this card here.
- [x] **Who runs it:** Claude and Antigravity, with `bug-run --prepare`, `--ready` and whatever else calls `do worktree`.
- [x] **What it can change:** only in which of the two ignored folders a new worktree is made.
- [x] **Trial:** §4.
- [x] **Undo:** revert the commit in the `agents` repo.

## 4. Trial
In a throwaway clone, with the script from the build's worktree:

| # | Case | Expected |
| :-- | :--- | :--- |
| 1 | `do start --agent antigravity` with one ready bug | The run's worktree is in `.gemini/worktrees/`. Fails today |
| 2 | The same with `claude` | In `.claude/worktrees/`, as today |
| 3 | `do worktree --agent antigravity`, then without `--agent` | In `.gemini/worktrees/`; then an error that names `--agent` |
| 4 | A run started with the old script, then `do line` and `do resume` with the new one | It goes on in its old folder |

Cases 1 to 3 are tests in `bug-run.test.mjs` too.

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 5. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| Tests of the `agents` repo | 523/523 pass | 2026-12-28 | `node --test .../agents/tools/*.test.mjs` at `1e4b295` (identical tree to squashed `b18f3ab`, 0 failed, 28.2s); reviewer re-ran `bug-run.test.mjs` on archived `b18f3ab`: 112/112 pass |
| Trial (§4) | PASS | 2026-12-28 | Repeated by reviewer in throwaway repos comparing main (`13bff02`) vs `agents@b18f3ab` (archived to temp dir, cleaned up). Case 1: antigravity `do start` → `.gemini/worktrees/20261228-bugs-1` (old → `.claude/worktrees/20261228-bugs-1`). Case 2: claude `do start` → `.claude/worktrees/20261228-bugs-1`. Case 3: `do worktree --agent antigravity` → `.gemini/worktrees/20261228-bug-run-spec`; without `--agent` → exit 1 `bug-run: --agent is needed`. Case 4: old run kept via new `do line` and `do resume` on `.claude/worktrees/20261228-bugs-1` (`.gemini/worktrees` not created). |
| Local checkpoint commit (`fix(bug-run-worktree-folder): implemented`) | PASS | 2026-12-28 | `5bd2972c`, `agents@b18f3ab`; clean trees in both worktrees |
| `/check-code 20261228 plans/fixes/bug-run-worktree-folder` | PASS | 2026-12-28 | Reviewed `5bd2972c`, `agents@b18f3ab`; standards read: 0 of 7, not all 7 (tool-only); Must-Fix: 0; fixed: S1 (`1e4b295` → `b18f3ab` in `DESIGN.md`); listed: none; `bug-run.test.mjs` 112/112 pass |
| `/check-ui` | N/A — nothing shipped changed | 2026-12-28 | Tool-only change; 0 of 72 browser tests needed |
| Independent review (Claude) | PASS | 2026-12-28 | Reviewed `agents@b18f3ab`, `DeepForagers@124cbdd3`: ready to go live, no problems found. `bug-run` and `worktree` tests 135/135 pass; both new tests fail against `13bff02`; §4 trial 4/4 matched. Note (not part of this fix): `skills/check-app-health/SKILL.md:32` names `.claude/worktrees/` for every agent. |
