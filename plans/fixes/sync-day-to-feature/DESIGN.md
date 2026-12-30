# Fix Spec: Keep `<YYYYMMDD>-feature` synced with `<YYYYMMDD>` (`sync-day-to-feature`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Exploring | 2026-12-29 | Drafted after `tests/ui/smoke.ui.ts` conflict between `essential-tests` (`20261229`) and `modals-block-shortcuts` (`20261229-feature`). *"Spec approved"* → `Implementation Ready` + commit `spec(sync-day-to-feature): approved` |
| 2a — Build & Polish | Pending | | Trigger: *"Start implementation"* |
| 2b — Checkpoint & Review | Pending | | Commit (`fix(sync-day-to-feature): implemented`): |
| Archived | Pending | | |

- **Track:** `Process / Tooling`
- **Source:** Vijay, 2026-12-29, after `/check-daily` hit a merge conflict in `tests/ui/smoke.ui.ts` between `20261229` (`08355eba`, `essential-tests`) and `20261229-feature` (`d8b29053`, `modals-block-shortcuts`): *"Whatever going into day branch needs immediate visibility. This visibility should also apply to follow on feature built in the day-feature branch… Keep day-branch in sync with day branch for al day to day developments. Feature or fixes"*

## 1. Problem & Root Cause

In repos with `rules/skills/check-daily.md`, work splits across two branches:
- **`<YYYYMMDD>` (day branch):** specs, `Process / Tooling` changes, micro-card batches, and urgent fixes (`Branch: daily`).
- **`<YYYYMMDD>-feature` (collecting branch):** features, episodes, bug runs, and waiting fixes (`Branch: daily_feature`).

Currently, `worktree.mjs collect` (which merges `<YYYYMMDD>` into `<YYYYMMDD>-feature`) is **only** triggered at:
1. `build/SKILL.md` line 22 — when *starting* a new build on `<YYYYMMDD>-feature`.
2. `ship-build/SKILL.md` line 57 — after an **urgent fix** merges into `<YYYYMMDD>`.

**The gap:**
- When any **other** change merges directly into `<YYYYMMDD>` (a `Process / Tooling` change such as `essential-tests`, a micro-card batch via `/check-micro-fixes`, or a manual merge), **nothing** runs `worktree.mjs collect` to bring it into `<YYYYMMDD>-feature`.
- As a result, `<YYYYMMDD>` and `<YYYYMMDD>-feature` silently drift apart. Subsequent work cut from `<YYYYMMDD>-feature` misses those day-branch changes, and conflicts surface only hours later during `/check-daily`.

**Concrete example (2026-12-29):**
- `d8b29053` (`modals-block-shortcuts`) merged into `20261229-feature` at `00:00`, editing 71 lines in `tests/ui/smoke.ui.ts`.
- `08355eba` (`essential-tests`, `Process / Tooling`) merged into `20261229` at `19:02`, moving 570 lines out of `tests/ui/smoke.ui.ts` into `tests/exhaustive/ui/exhaustive.ui.ts`.
- Because `ship-build` did not run `worktree.mjs collect` after merging `essential-tests` into `20261229`, the conflict stayed hidden until `/check-daily` ran.

## 2. Proposed Fix & Files Touched

Make syncing `<YYYYMMDD>` → `<YYYYMMDD>-feature` mandatory after **every** code/test/tooling merge into the day branch (not only urgent fixes), while keeping `build`'s pre-start `collect` in place:

1. **`$AGENT_HOME/agents/skills/ship-build/SKILL.md` (Step 4, line 57):**
   - Broaden the rule from *"An urgent fix has just gone into the day branch"* to **any merge into the day branch** (urgent fix, `Process / Tooling`, micro-card batch, or other direct-to-day-branch change) whenever a repo has `rules/skills/check-daily.md` and a collecting branch `<YYYYMMDD>-feature` is open.
   - Right after fast-forwarding `<YYYYMMDD>`, run:
     `node $AGENT_HOME/agents/tools/worktree.mjs collect --agent <claude|antigravity>`
   - If `collect` brought something in: run `npm run typecheck && npm run build && npm test` in the collecting branch worktree, then `live.mjs up --agent <claude|antigravity>`.
   - If `collect` hits a conflict: **stop and report it immediately** (never leave the conflict silently for `/check-daily`).
2. **`$AGENT_HOME/agents/skills/check-micro-fixes/SKILL.md`:**
   - After archiving and merging a micro-card batch into `<YYYYMMDD>`, run the same `worktree.mjs collect` step if `<YYYYMMDD>-feature` is open (typecheck, build, `npm test`, and `live.mjs up` if it brought something in; report immediately on conflict).
3. **`$AGENT_HOME/agents/AGENTS.md` (§6, line 88):**
   - Update `(an urgent fix then goes into <YYYYMMDD>-feature too)` to state that **any change merged into the day branch** (urgent fix, tool, or micro batch) runs `worktree.mjs collect` into an open `<YYYYMMDD>-feature` immediately so follow-on work sees it right away.
4. **Keep `build/SKILL.md` (Step 0.5, line 22) as-is:**
   - It already runs `worktree.mjs collect` before cutting any `<YYYYMMDD>-feature` build branch, acting as the safety net if a manual commit landed on `<YYYYMMDD>` outside `/ship-build`.

**Docs-only vs. tool code:** No change to `worktree.mjs` itself is required — `worktree.mjs collect` already exists, is idempotent, and exits non-zero cleanly on conflict without mutating branches.

## 3. Track Checklists

### Track C — Process / Tooling
- [x] **Where it lives:**
  - Tool repo `$AGENT_HOME/agents` (worktree from `main`, merged only on a separate OK naming the repo):
    - `skills/ship-build/SKILL.md`
    - `skills/check-micro-fixes/SKILL.md`
    - `AGENTS.md`
  - Home repo `DeepForagers` (`20261229-sync-day-to-feature-spec` → `20261229`):
    - `plans/fixes/sync-day-to-feature/DESIGN.md`
- [x] **Who runs it:** Claude and Antigravity, whenever a change merges into `<YYYYMMDD>` (via `/ship-build` or `/check-micro-fixes`).
- [x] **What it can change:** Updates skill/rule markdown instructions only. At runtime, the rule invokes existing `worktree.mjs collect`, which merges `<YYYYMMDD>` into `<YYYYMMDD>-feature` (and stops without modifying branches on conflict), runs `typecheck`/`build`/`npm test`, and updates `live.mjs up`. Never touches `main` and never pushes.
- [x] **Trial:** `N/A — wording only` (verified `worktree.mjs collect` already handles no-op, clean merge, and conflict safely during the 2026-12-29 `/check-daily` run).
- [x] **Undo:** Revert the single commit in `$AGENT_HOME/agents` (`git revert <sha>`) to restore the previous urgent-fix-only wording.

## Also fixed
*(Leave empty. The reviews add what they fixed beyond this spec, and the next reviewer checks every row.)*
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | |
| Trial (`Process / Tooling` only; replaces the browser check and `/check-ui`) | | | `N/A — wording only` |
| Local checkpoint commit (`fix(sync-day-to-feature): implemented`) | | | Clean git tree before review |
| `/check-code <base-branch> plans/fixes/sync-day-to-feature` | | | Reviewed sha; Must-Fix resolved and re-checked to `PASS`; deferred items |
| `/check-ui` | N/A — nothing shipped changed | | Process / Tooling wording only |
