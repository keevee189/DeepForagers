# Fix Spec: Keep `<YYYYMMDD>-feature` synced with `<YYYYMMDD>` (`sync-day-to-feature`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-29 | *"spec approved"* |
| 2a — Build & Polish | Complete (scope updated) | 2026-12-29 | Added explicit `<YYYYMMDD>-feature` sync confirmation to `build/SKILL.md` per Vijay |
| 2b — Checkpoint & Review | PASS | 2026-12-29 | Commit: `e50ac46d`, `agents@0641b12`; built by Gemini Helium (Medium) |
| Archived | Implemented | 2026-12-29 | Merged `agents` `main` to `0641b12` (OK from Vijay: *"Yes"*); archived to `plans/fixes/shipped/sync-day-to-feature/` |

**Decision Log:**
- `2026-12-29` — Added `skills/build/SKILL.md` (Step 0.5) to scope: confirm `<YYYYMMDD>-feature` is fully synced with `<YYYYMMDD>` via `git merge-base --is-ancestor` before cutting a build branch from `<YYYYMMDD>-feature`, and explicitly state it in chat after success (citing both SHAs). Why: user requested explicit pre-build sync confirmation. User's words: *"Can you add an explicit line in the build command that confirms that daily -feature branch is fully synched with the daily branch. It should be one of the first steps before the branch for the feature or fix is created from the daily-feature branch and that should also be explicitly stated after such an operation succeeds"*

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
4. **`$AGENT_HOME/agents/skills/build/SKILL.md` (Step 0.5, line 22):**
   - Before cutting a build branch from `<YYYYMMDD>-feature`, confirm `<YYYYMMDD>` is an ancestor of `<YYYYMMDD>-feature` (`git merge-base --is-ancestor <YYYYMMDD> <YYYYMMDD>-feature`) after running `worktree.mjs collect`, and **explicitly state in chat** that `<YYYYMMDD>-feature` is fully synced with `<YYYYMMDD>` (citing both commit SHAs). Stop and report immediately on conflict.

**Docs-only vs. tool code:** No change to `worktree.mjs` itself is required — `worktree.mjs collect` already exists, is idempotent, and exits non-zero cleanly on conflict without mutating branches.

## 3. Track Checklists

### Track C — Process / Tooling
- [x] **Where it lives:**
  - Tool repo `$AGENT_HOME/agents` (worktree from `main`, merged only on a separate OK naming the repo):
    - `skills/ship-build/SKILL.md`
    - `skills/check-micro-fixes/SKILL.md`
    - `skills/build/SKILL.md`
    - `AGENTS.md`
  - Home repo `DeepForagers` (`20261229-sync-day-to-feature-spec` → `20261229`):
    - `plans/fixes/sync-day-to-feature/DESIGN.md`
- [x] **Who runs it:** Claude and Antigravity, whenever a change merges into `<YYYYMMDD>` (via `/ship-build` or `/check-micro-fixes`), and before cutting a `<YYYYMMDD>-feature` build branch (via `/build`).
- [x] **What it can change:** Updates skill/rule markdown instructions only. At runtime, the rule invokes existing `worktree.mjs collect`, which merges `<YYYYMMDD>` into `<YYYYMMDD>-feature` (and stops without modifying branches on conflict), runs `typecheck`/`build`/`npm test`, and updates `live.mjs up`. Never touches `main` and never pushes.
- [x] **Trial:** `N/A — wording only` (verified `worktree.mjs collect` already handles no-op, clean merge, and conflict safely during the 2026-12-29 `/check-daily` run).
- [x] **Undo:** Revert the single commit in `$AGENT_HOME/agents` (`git revert <sha>`) to restore the previous urgent-fix-only wording.

## Also fixed
*(Leave empty. The reviews add what they fixed beyond this spec, and the next reviewer checks every row.)*
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |
| N1: Track C "Who runs it" missing `/build` | New | (this commit) | Updated line in `DESIGN.md` to include `/build` |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | N/A — markdown-only | 2026-12-29 | No code changed in `DeepForagers` or `agents` (`worktree.mjs` unchanged); local tests run on `plans/` change |
| Trial (`Process / Tooling` only; replaces the browser check and `/check-ui`) | N/A — wording only | 2026-12-29 | Spec-approved `N/A — wording only` (`tools/worktree.mjs` unchanged) |
| Local checkpoint commit (`fix(sync-day-to-feature): implemented`) | PASS | 2026-12-29 | `e50ac46d`, `agents@0641b12` |
| `/check-code 20261230` | PASS | 2026-12-29 | By Antigravity (Gemini Neon (Medium)), adversary. Reviewed `e50ac46d`, `agents@0641b12`; Must-Fix: 0; open: none (Nice-to-have N1 fixed in `DESIGN.md`) |
| `/check-ui` | N/A — nothing shipped changed | 2026-12-29 | Process / Tooling wording only |
