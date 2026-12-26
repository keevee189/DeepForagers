# Feature Check: `worktree-for-every-command`

- **Reviewer:** Antigravity — fresh session; did not build or fix any part of this tool (builder: Claude, Opus 5.6)
- **Feature:** `plans/fixes/worktree-for-every-command` (`Track: Process / Tooling`)
- **Reviewed:** DeepForagers `86023e7` (branch `20261225-worktree-for-every-command`, base `134c0b0` = `20261225`), `agents@8ccdc0c` (branch `20261225-worktree-for-every-command`, base `a0869ed` = `main`)
- **Date:** 2026-12-25

**Verdict:** BLOCKED

---

## Test & Check Status Summary

| ID | Test / Check | Req | Status | Evidence / Notes |
| :--- | :--- | :--- | :--- | :--- |
| T1 | Trial Case 1 — `/ideate` spec worktree lifecycle on throwaway clone (`add`, commit, merge, `remove`, `.git/info/exclude`, `node_modules` & `.env` symlinks) | R1, R2, R3 | PASS | Ran `worktree.mjs add 20261225-demo-fix-spec --agent antigravity` on throwaway clone in scratch dir: created `.gemini/worktrees/20261225-demo-fix-spec`, symlinked `node_modules` & `.env`, wrote both to `.git/info/exclude`, worktree & main folder clean on `20261225`; after commit + fast-forward + `remove`, worktree folder & branch deleted and spec landed in main folder |
| T2 | Trial Case 2 — `/build`, `/verify-build`, `/ship-build` with moved daily branch + real `npm run typecheck && npm run build` in worktree | R1, R2, R3, R9 | PASS | Created `.claude/worktrees/20261225-demo-fix` & `20261225-demo-build`; edited `README.md`, advanced `20261225`, ran `npm run typecheck && npm run build` inside worktree via symlinked `node_modules` (clean exit 0), merged `20261225` into build branch, fast-forwarded `20261225`, `remove` deleted worktree & branch; main stayed clean on `20261225` and `npm run typecheck` passed after merge |
| T3 | Trial Case 3 — Two concurrent builds (`--agent claude` & `--agent antigravity`), ship first then second | R1, R2, R3, R9 | PASS | Opened `20261225-feat-a` (`.claude/worktrees/`) and `20261225-feat-b` (`.gemini/worktrees/`) concurrently; verified strict file isolation before merge; shipped A (B still did not see A's file until merging `20261225` into B), then shipped B; both files arrived in main folder and `list` showed only clean `20261225` |
| T4 | Trial Case 4 & `Also fixed` S1 — `remove` refusals (unmerged, untracked, tracked modified, unfinished `MERGE_HEAD` on merged branch, unpushed upstream S1, daily branch itself, removing from inside worktree) | R5, R14 | PASS | All refusal cases exited 1 with clear reason + `Nothing was removed` and left worktree & branch intact: unmerged commit, untracked file, tracked modified file, empty `--no-commit` merge (`MERGE_HEAD` with clean status → `it has an unfinished merge`), S1 unpushed commits vs `origin/20261225-s1` (`git would keep the branch`), removing `20261225` itself; removing a merged clean worktree from inside it exited 0 cleanly |
| T5 | Trial Case 5 & `Also fixed` N1/N2/N3 + adversarial `add` (`existing clean/dirty`, `old draft`, leftover folder N2, detached commit N1, deleted folder N3, invalid `--agent`, `../escape`, `feat/slash-test`) | R4, R7, R15, R16, R17 | PASS | Existing worktree returned path + clean/dirty notice without modifying files; old draft branch checked out preserving commits; non-empty leftover folder refused with exit 1 and created no branch (N2); detached commit reported `no branch · clean · has commits that are on no branch` (N1); deleted folder reported `its folder is gone (git worktree prune)` (N3); invalid `--agent` and `../escape` refused cleanly |
| T6 | Trial Case 6 — Live server from worktree showing visible HTML change before merge, stopped at merge while second server keeps running | R8, R9 | PASS | Edited `<title>` in `.gemini/worktrees/20261225-srv-title/index.html`, ran `dist-server/server.js` from worktree on `:48129` (`.env` loaded via symlink) and from main clone on `:48130`: before merge `:48129` served `WORKTREE-LIVE-TITLE` while `:48130` served `Living Ocean Atlas`; stopped `:48129`, merged & `remove`d worktree; `:48129` returned `ECONNREFUSED` while `:48130` stayed up serving merged `WORKTREE-LIVE-TITLE` |
| T7 | Trial Case 7 — Cross-user (`vijay` ↔ `vijay_oci`) `commit` and `remove` in the other user's worktree | R11 | BLOCKED | Current session runs as `uid=1000(vijay)` and cannot execute as `vijay_oci` (nor create a throwaway `vijay_oci`-owned worktree). Verified under `umask 0022` that `worktree.mjs add` produces `2770` dirs / `660` files in scratch and DeepForagers carries `default:group:<shared>:rwx` POSIX ACLs, but actual cross-user `commit` + `remove` in both directions remains unexecuted (see *Blocked Items & Manual Repro*) |
| T8 | Trial Case 8 — `list` output for pre-skills-merge check (unshipped branch without worktree + real DeepForagers repo read-only) | R7, R10 | PASS | On clone, unmerged `20261225-orphan-build` without a worktree appeared as `- no worktree · 20261225-orphan-build · not merged into 20261225`; on real DeepForagers (read-only), `list` surfaced all 6 open worktrees plus loose unmerged `20261213-story-camera` |
| T9 | Trial Case 9 — `bug-run` integration on throwaway clone and `bug-run.test.mjs` | R6 | PASS | `bug-run.mjs do line`, help/status, and `--sweep`/`--prepare` CLI routing ran on clone; `node --test tools/bug-run.test.mjs` from `agents@8ccdc0c` passed 71/71 unchanged |
| C1 | Automated baseline & git revertibility | R13 | PASS | Pre-run baseline on `86023e7` / `agents@8ccdc0c`: DeepForagers `npm run typecheck && npm run build && npm test` 778/778, `agents` `node --test tools/*.test.mjs` 307/307; targeted `worktree.test.mjs` 18/18 & `bug-run.test.mjs` 71/71 verified; changes are cleanly isolated for `git revert` |
| C2 | `tools/worktree.mjs` full code audit (correctness, safety, edge cases, `Also fixed` S1/N1–N3, permissions) | R3, R4, R5, R7, R11, R14, R15, R16, R17 | PASS | Audited all 168 lines of `tools/worktree.mjs` (`agents@8ccdc0c`): no force flags, safe pre-checks in `remove` (`lines 103-124`), `untidy` (`49-57`), `linkShared` (`60-69`), `addWorktree` (`73-83`), `open` (`85-100`), `list` (`127-138`); `Also fixed` S1 (`119-120`), N1 (`133-134`), N2 (`78`), N3 (`50, 93`) verified in `fb9bf80` & `86d9777` (Nice-to-have: N3 `list()` loose-branch filter) |
| C3 | `tools/bug-run.mjs` diff audit (`addWorktree` & `newestDay` reuse) | R6 | PASS | `tools/bug-run.mjs:24, 320, 348, 608` replaces local `addWorktree` and `newestDay` with imports from `./worktree.mjs`; identical behavior and 71/71 tests pass |
| C4 | `tools/worktree.test.mjs` test quality audit | R13, R14, R15, R16, R17 | PASS | Audited all 211 lines (18 real-git tests across 5 suites, no mocks, real assertions covering `add`, `leftovers` S1/N1–N3, `remove`, `list`, CLI) (Should-Fix: S3 missing `.env` symlink & `.git/info/exclude` deduplication test) |
| C5 | Skill contract audit (`ideate`, `build`, `verify-build`, `check-feature`, `ship-build`) | R1, R2, R4, R8, R9, R10, R12 | PASS | Audited full diffs and surrounding sections of all 5 skills in `agents@8ccdc0c` and verified clean merge with `check-features` (`8ccdc0c`) (Should-Fix: S1 `ideate/SKILL.md:28-29, 49` test contradiction on parking, S2 `ship-build/SKILL.md:21-44` missing worktree entry before Mode A steps 1–3; Nice-to-have: N2 omitted `--agent` flag) |
| C6 | Rules & docs sync (`agents/AGENTS.md`, `DeepForagers/AGENTS.md`, `rules/skills/*.md`, `README.md`, `REQUIREMENTS.md`) | R1, R8, R12 | PASS | Verified `agents/AGENTS.md:17, 76-79`, `DeepForagers/AGENTS.md:30`, and all 4 `rules/skills/*.md` files (no contradictions); `README.md` / `REQUIREMENTS.md` do not document internal agent worktree tooling |
| C7 | Audit extra home-repo footprint files (`bug-run-one-check`, `night-feature-check`, `findings.md`) | Drift | PASS | Inspected `21bfc3c` and `bd0896a`: `findings.md` records Trial N4–N6 (`F1`–`F3`); `bug-run-one-check/DESIGN.md:9` & `night-feature-check/DESIGN.md:9` only mark `2a` `In progress` (Nice-to-have: N1 undocumented footprint spillover) |
| C8 | Security & data hygiene (`tools/worktree.mjs`) | Security | PASS | Uses `spawnSync('git', args)` without shell interpolation (`tools/worktree.mjs:20`), validates branch names via `git check-ref-format --branch` (`line 88`), rejects `main`/`master`/`YYYYMMDD` (`line 89`), checks `.gitignore` before creating worktree (`line 75`), never deletes unmerged or dirty state |
| C9 | Drift & later-commit hunt across both repos | Drift | PASS | Checked `agents@8ccdc0c` merge with `main` (`61f2db1`–`a0869ed`, `check-features`) and all 7 later DeepForagers commits on footprint (`d41e30f`–`d487fa3`): zero regressions or lost edits |

---

## Brief, Footprint, Later Commits & Baseline

- **Scope:** Full `DESIGN.md` (`§2.1–§2.6`, `§3 Track C`, `§4 Trial`, `§5 Decision Log`, and all 4 `## Also fixed` rows) across DeepForagers and `$AGENT_HOME/agents`.
- **Known gaps (excluded from findings, recorded in `plans/fixes/findings/20261225-worktree-for-every-command/findings.md`):**
  - `F1` (Trial N4): Raw git error during an active rebase on `add` / `remove`.
  - `F2` (Trial N5): `remove` removes only the branch if the worktree is detached (`git switch --detach`), leaving the folder (which `list` still shows).
  - `F3` (Trial N6): `ENOTDIR` error on `add` when a regular file sits at the target worktree path.
- **Footprint check:**
  - **DeepForagers** (`20261225..86023e7`, 4 non-merge commits): 5 files changed — `AGENTS.md`, `plans/fixes/worktree-for-every-command/DESIGN.md`, `plans/fixes/findings/20261225-worktree-for-every-command/findings.md`, `plans/fixes/bug-run-one-check/DESIGN.md`, `plans/fixes/night-feature-check/DESIGN.md` (2 of 5 named in `§2.6`; 1 is the `§6` findings file; 2 are sibling specs noted in `N1`).
  - **Agents repo** (`main..8ccdc0c`, 3 non-merge commits): 9 files changed — `AGENTS.md`, `skills/build/SKILL.md`, `skills/check-feature/SKILL.md`, `skills/ideate/SKILL.md`, `skills/ship-build/SKILL.md`, `skills/verify-build/SKILL.md`, `tools/bug-run.mjs`, `tools/worktree.mjs`, `tools/worktree.test.mjs` (9 of 9 named in `§2.6`).
- **Later commits touching footprint:**
  - DeepForagers `d41e30f`, `8c177b9` (`spec(bug-run-one-check)`): harmless — spec authoring on sibling plan.
  - DeepForagers `559b2b7`, `34b8b15`, `ef24d55` (`spec(night-feature-check)`): harmless — spec authoring on sibling plan.
  - DeepForagers `2535a6d`, `d487fa3` (`fix(check-features)` in `AGENTS.md`): harmless — merged cleanly in `120a22d`; preserved `AGENTS.md:30` Local Servers line.
  - Agents `61f2db1` (`fix(check-features): implemented`, plus follow-ups through `a0869ed` in `main`): harmless — merged cleanly in `8ccdc0c` (`git show --cc 8ccdc0c` clean); `skills/check-feature/SKILL.md:41` and `AGENTS.md` kept both features' edits intact.
- **Automated baseline (pre-run on reviewed commits + targeted verification):**
  - DeepForagers (`86023e7`): `npm run typecheck && npm run build && npm test` — **778/778 pass** (pre-run by `/check-features`).
  - Agents repo (`8ccdc0c`): `node --test tools/*.test.mjs` — **307/307 pass** (pre-run by `/check-features`); re-verified `tools/worktree.test.mjs` (**18/18 pass**) and `tools/bug-run.test.mjs` (**71/71 pass**) on extracted `agents@8ccdc0c`.

---

## Spec Trace (`R1..R17`)

| R# | Requirement (short) | Status | Evidence | Note |
| :--- | :--- | :--- | :--- | :--- |
| R1 | Main folder stays on daily branch and clean; exceptions remain (merge gate/record, `merge-main`, weekly goals, micro batch) | built | `agents/AGENTS.md:17, 76`, `skills/ideate/SKILL.md:47`, `skills/build/SKILL.md:20`, Trial `T1`–`T3` | See `S2` for fresh-session `ship-build` Mode A steps 1–3 |
| R2 | Every piece of work gets its own worktree & branch from daily branch (`/ideate` `-spec`, `/build`, `/verify-build`, `/check-feature`, `--answer`); approvals/archival/One Ship unchanged | built | `agents/AGENTS.md:78-79`, `skills/ideate/SKILL.md:22, 38, 46-50, 58`, `skills/build/SKILL.md:20, 39, 51`, `skills/verify-build/SKILL.md:11, 54`, `skills/check-feature/SKILL.md:41`, `skills/ship-build/SKILL.md:44, 50, 70`, Trial `T1`–`T3` | |
| R3 | `worktree.mjs add <branch> [--agent claude\|antigravity]` creates worktree in `.claude/worktrees/` or `.gemini/worktrees/` from daily branch, symlinks `node_modules` & `.env`, excludes in `.git/info/exclude`, prints path | built | `tools/worktree.mjs:17, 60-69, 73-83, 85-100, 157-158`, `tools/worktree.test.mjs:36-45`, Trial `T1`–`T2` | See `S3` (missing `.env` test) and Proposed Spec Corrections (`info/exclude` line count) |
| R4 | `add` checks out existing branch without worktree; for existing worktree changes nothing, prints path and clean/dirty status; skills instruct asking on foreign dirty changes | built | `tools/worktree.mjs:90-96, 159-160`, `skills/build/SKILL.md:20`, `skills/ideate/SKILL.md:48`, `tools/worktree.test.mjs:56-70`, Trial `T5` | |
| R5 | `worktree.mjs remove <branch>` requires clean worktree, no unfinished merge, and branch merged into daily branch; uses `git worktree remove` + `git branch -d` (never force); else changes nothing and says why | built | `tools/worktree.mjs:49-57, 103-124`, `tools/worktree.test.mjs:124-177`, Trial `T4` | |
| R6 | `worktree.mjs` extracted from `bug-run`'s `addWorktree` and reused by `tools/bug-run.mjs` without breaking `bug-run` | built | `tools/worktree.mjs:34, 73-83`, `tools/bug-run.mjs:24, 320, 348, 608`, Trial `T9` (`bug-run.test.mjs` 71/71) | |
| R7 | `worktree.mjs list` (read-only, Decision Log §5) lists worktrees, dirty/unfinished state, and unmerged build branches | built | `tools/worktree.mjs:127-138, 151`, `tools/worktree.test.mjs:179-193`, Trial `T5`, `T8` | See `N3` for user-named loose branches |
| R8 | `:8123` stays Vijay's; `/build` handoff names worktree + start command, or agent starts own port from worktree if asked; `DeepForagers/AGENTS.md` updated in one line | built | `skills/build/SKILL.md:74`, `DeepForagers/AGENTS.md:30`, Trial `T6` | |
| R9 | `/ship-build` stops agent's own server from worktree (leaves other ports/user's alone), merges moved daily branch into build branch in worktree (Decision Log §5), fast-forwards daily branch in main folder, runs `worktree.mjs remove` | built | `skills/ship-build/SKILL.md:44, 49-50`, `agents/AGENTS.md:79`, Trial `T2`, `T3`, `T6` | |
| R10 | Before merging shared skills (`ship-build` *Tool Repos*), checks both agent server ports off and `worktree.mjs list` clean/no unshipped build branches (excluding parked), and asks Vijay if either fails | built | `skills/ship-build/SKILL.md:56-62`, Trial `T8` | |
| R11 | Cross-user (`vijay` ↔ `vijay_oci`) `commit` and `remove` in worktree made by the other user (Trial Case 7) | blocked | `tools/worktree.mjs:79`, `tools/bug-list.mjs:451-456`, Trial `T7` (`umask 0022` `2770`/`660` & DeepForagers default POSIX ACLs checked) | Neither `vijay` nor `vijay_oci` direction of `commit` + `remove` has been executed end-to-end; requires `vijay_oci` login (see *Blocked Items*) |
| R12 | All files named in `§2.6` updated consistently across `agents` and DeepForagers | built | `agents/AGENTS.md:17, 76-79`, `skills/{ideate,build,verify-build,check-feature,ship-build}/SKILL.md`, `tools/{worktree.mjs,worktree.test.mjs,bug-run.mjs}`, `DeepForagers/AGENTS.md:30` | See `S1`, `S2`, `N1`, `N2` |
| R13 | Unit tests (`worktree.test.mjs`, `bug-run.test.mjs`, DeepForagers suite) pass and changes are cleanly revertible | built | `tools/worktree.test.mjs:1-211` (18/18), `tools/bug-run.test.mjs` (71/71), pre-run baseline 307/307 & 778/778, `C1` | |
| R14 | `Also fixed` S1: `remove` refuses before removing worktree when upstream tracking branch lacks local commits (`agents@fb9bf80`) | built | `tools/worktree.mjs:119-120`, `tools/worktree.test.mjs:99-113`, Trial `T4` (4e) | |
| R15 | `Also fixed` N1 (in part): `list` names commits on no branch (`agents@fb9bf80`, `agents@86d9777`) | built | `tools/worktree.mjs:133-134`, `tools/worktree.test.mjs:114-121`, Trial `T5` (5e) | Remaining detached-remove case tracked as known gap `F2` |
| R16 | `Also fixed` N2: `add` with non-empty leftover folder refuses before creating a branch (`agents@fb9bf80`) | built | `tools/worktree.mjs:78`, `tools/worktree.test.mjs:87-95`, Trial `T5` (5d) | Regular-file case tracked as known gap `F3` |
| R17 | `Also fixed` N3: missing/deleted worktree folder is not treated as open/clean (`agents@fb9bf80`) | built | `tools/worktree.mjs:50, 93`, `tools/worktree.test.mjs:96-97`, Trial `T5` (5f) | |

---

## Findings

### Must-Fix
none

### Should-Fix
- **S1 — `ideate/SKILL.md` contradicts itself on running tests when parking an exploration**
  - **Where:** `agents/skills/ideate/SKILL.md:28-29, 49`
  - **What is wrong:** Mode 2 (*Store as Exploration*) step 3 explicitly mandates *"Zero tests and zero heavy compliance checks. An exploration is lightweight notes, not a spec."* Step 4 then delegates to *The spec worktree* (`line 49`), which says: *"Merge it, on parking or on the final 'Spec approved': bring the day branch into it if that has moved (stop on a conflict), run the repo's build and tests there (some read `plans/`), then move the day branch forward..."*
  - **Failure scenario:** An agent parking a quick `EXPLORATION.md` via Mode 2 follows line 49, runs a full build and test suite in a brand-new worktree (where `dist/` does not exist yet) despite Mode 2 step 3 forbidding tests on parking.
  - **Suggested fix:** Change `skills/ideate/SKILL.md:49` to qualify the test step: *"run the repo's build and tests there on final 'Spec approved' (some read `plans/`; skip tests when parking an exploration)"*.
  - **Escaped:** `check-code`

- **S2 — `ship-build/SKILL.md` Mode A steps 1–3 never direct a fresh session into the build's worktree**
  - **Where:** `agents/skills/ship-build/SKILL.md:21, 23-44, 47`
  - **What is wrong:** `verify-build/SKILL.md:11` and `check-feature/SKILL.md:41` both explicitly tell an agent starting in the main folder to enter the build's worktree via `worktree.mjs add <branch>`. `ship-build/SKILL.md` only mentions `"In the worktree of <dev-branch>"` starting at Mode A step 4 (`line 44`). Target Inference (`line 21`), Step 1 (*Verify Prerequisites*), Step 2 (*Nothing Left Open* — writes findings), and Step 3 (*Archive on the Dev Branch* — `git mv` and `chore(<slug>): archive`) do not tell the agent to switch into the build's worktree first.
  - **Failure scenario:** In a fresh session (working directory = main folder on `20261225`), Vijay runs `/ship-build archive plans/features/foo`. The agent checks `plans/features/foo/DESIGN.md` in the main folder (either failing Step 1 because `2b PASS` only exists on the unmerged build branch, or, if editing an unbranched state, writing archival commits directly onto `20261225` in the main folder).
  - **Suggested fix:** Add one line to Mode A Target Inference / Step 1: *"Work in the build's worktree (`node $AGENT_HOME/agents/tools/worktree.mjs add <dev-branch> --agent <claude|antigravity>` prints its folder); never run steps 1–3 in the main folder on the day branch."*
  - **Escaped:** `check-code`

- **S3 — Missing unit test for `.env` symlinking and `.git/info/exclude` deduplication**
  - **Where:** `agents/tools/worktree.test.mjs:31, 36-45` (covering `agents/tools/worktree.mjs:60-69`)
  - **What is wrong:** `DESIGN.md §2.2` requires `add` to symlink both `node_modules` and `.env` if they exist, and `linkShared` appends each symlinked name to `.git/info/exclude`. The test helper `repo()` (`worktree.test.mjs:31`) creates `node_modules` only — `.env` symlinking and `.git/info/exclude` non-duplication across repeated `open()` calls are untested.
  - **Failure scenario:** A regression removing `.env` from `linkShared`'s list or duplicating lines in `.git/info/exclude` on every `add` would pass `worktree.test.mjs` silently.
  - **Suggested fix:** Create `.env` in `repo()` (or in the `add` test) and assert `fs.realpathSync(path.join(a.dir, '.env')) === path.join(r.dir, '.env')`, clean `git status`, and that `.git/info/exclude` contains `node_modules` and `.env` once each after two `open()` calls.
  - **Escaped:** `check-code`

### Nice-to-have
- **N1 — Unrelated sibling specs modified on the home branch without being listed in `DESIGN.md §2.6`**
  - **Where:** `plans/fixes/bug-run-one-check/DESIGN.md:9`, `plans/fixes/night-feature-check/DESIGN.md:9` (commit `21bfc3c`)
  - **What is wrong:** Commit `21bfc3c` updated the `2a — Build & Polish` row of two other specs (`bug-run-one-check` and `night-feature-check`) from `Pending` to `In progress`, though `DESIGN.md §2.6` only lists this spec and `AGENTS.md`. Harmless in practice because the sibling branches already merged `21bfc3c`, but couples unrelated plan edits to this branch.
  - **Suggested fix:** Note in `DESIGN.md` or keep sibling spec gate edits on their own branches in future multi-spec builds.
  - **Escaped:** `check-code`

- **N2 — `verify-build`, `check-feature`, and `AGENTS.md` omit `--agent <claude|antigravity>` in `worktree.mjs add`**
  - **Where:** `agents/skills/verify-build/SKILL.md:11`, `agents/skills/check-feature/SKILL.md:41`, `agents/AGENTS.md:76`
  - **What is wrong:** `worktree.mjs` defaults `--agent` to `claude`. When an existing worktree is already present `add` ignores `--agent`, but when Antigravity runs `/verify-build` or `/check-feature` on a branch that has no worktree yet, omitting `--agent antigravity` creates it under `.claude/worktrees/` instead of `.gemini/worktrees/`.
  - **Suggested fix:** Add `[--agent <claude|antigravity>]` to the `worktree.mjs add` snippets in those three lines.
  - **Escaped:** `check-code`

- **N3 — `worktree.mjs list` omits unmerged user-named branches that have no worktree**
  - **Where:** `agents/tools/worktree.mjs:135-136`
  - **What is wrong:** `list()` filters loose branches (without a worktree) with `/^\d{8}-/.test(b)`. A user-named build branch (`AGENTS.md §6`, `build/SKILL.md:20`, e.g. `bug-bag`) that has no worktree is omitted from `list()`, so `ship-build` *Tool Repos* would not see it as an unshipped branch. (If it has a worktree, line 134 does show it.)
  - **Suggested fix:** Document the `YYYYMMDD-` convention for loose branches or exclude `main`/`master`/`^\d{8}$` instead if non-dated branches should be surfaced.
  - **Escaped:** `check-code`

---

## Blocked Items & Manual Repro (`R11` / `T7`)

- **Blocked:** `R11` / `T7` — `DESIGN.md §4` Trial Case 7: *"In a worktree made by the other system user: commit, then `remove` — Works for `vijay` and for `vijay_oci` (Vijay runs the second one)."*
- **Why blocked:** This review runs as `uid=1000(vijay)` and cannot switch to `vijay_oci` (nor create a throwaway worktree owned by `vijay_oci`). Neither direction of `commit` + `remove` has been executed end-to-end yet (the builder's trial record also marked Case 7 Open).
- **What was tried:** Verified under `umask 0022` that `worktree.mjs add` creates `2770` directories / `660` files (`T7`), verified `sharedDir()` sets `g+rwx` on the worktree parent (`tools/worktree.mjs:79`, `tools/bug-list.mjs:451-456`), and verified `getfacl` on `/home/agent-home/DeepForagers` and `.git` shows inherited `default:group:<shared>:rwx` POSIX ACLs.
- **How Vijay can verify manually (or accept):**
  1. As `vijay`, on a throwaway clone in `/data/agent-home/scratch/...` (with shared group ACLs matching DeepForagers):
     `node $AGENT_HOME/agents/tools/worktree.mjs add 20261225-xuser-a --agent claude`
  2. As `vijay_oci`, in that worktree: create a file, `git add`, `git commit`, fast-forward `20261225`, then run `node $AGENT_HOME/agents/tools/worktree.mjs remove 20261225-xuser-a`.
  3. Repeat in reverse (`vijay_oci` runs `add 20261225-xuser-b --agent antigravity`; `vijay` commits, fast-forwards, and runs `remove 20261225-xuser-b`).
  4. Alternatively, explicitly accept `R11` / `T7` for sign-off.

---

## Test Candidates

- **`tools/worktree.test.mjs` (`describe('add')`):** Create `.env` alongside `node_modules` in `repo()`, call `open()` twice for two branches, and assert `fs.realpathSync(path.join(a.dir, '.env')) === path.join(r.dir, '.env')`, `git status --porcelain === ''`, and `exclude.split('\n').filter((l) => l === 'node_modules' || l === '.env').length === 2` (catches `S3`).

## Proposed Spec Corrections

- **`plans/fixes/worktree-for-every-command/DESIGN.md` §3 Track C (*What it can change*):** Change `"one line in .git/info/exclude"` to `"up to two lines in .git/info/exclude (node_modules and .env)"` to match `tools/worktree.mjs:63-67`.

---

## Ready-to-Paste Review Row (`DESIGN.md`)

`| \`/check-feature plans/fixes/worktree-for-every-command N/A\` | BLOCKED | 2026-12-25 | Reviewed 86023e7, agents@8ccdc0c on 20261225-worktree-for-every-command; Must-Fix: 0; report: plans/code_reviews/20261225_worktree-for-every-command_feature_check/report.md; deferred: none; blocked: R11, T7 (needs vijay_oci cross-user commit + remove) |`

---

## Answers

| Finding | Builder: answer | Builder: commit or reason | Vijay | Reviewer: sign-off |
| :--- | :--- | :--- | :--- | :--- |
| S1 | fixed | `agents@9e22d11`: `ideate`: the tests before the merge are left out when parking |  | ok (`skills/ideate/SKILL.md:49`) |
| S2 | fixed | `agents@9e22d11`: `ship-build` Mode A: work in the build's worktree from step 1 on, with the command |  | ok (`skills/ship-build/SKILL.md:22`) |
| S3 | fixed | `agents@9e22d11`: new test: `.env` is linked, and each link is ignored once. It fails without the code |  | ok (`tools/worktree.test.mjs:47-56`; 308/308 pass) |
| N1 | fixed | Noted in `DESIGN.md` §2.6, in the commit with these answers. The two edits stay: they are only the `2a` rows, and the branches above have them already |  | ok (`DESIGN.md` §2.6 noted) |
| N2 | fixed | `agents@9e22d11`: `--agent` added in `verify-build`, `check-feature` and `AGENTS.md` |  | ok (`AGENTS.md:76`, `check-feature:41`, `verify-build:11`) |
| N3 | fixed | `agents@9e22d11`: `list` shows every branch that is not merged, except `main`, `master` and day branches; tested |  | ok (`tools/worktree.mjs:136`, test:198-206) |
| R11, T7 (blocked) | done | Run on 2026-12-26 with `agents@9e22d11`, in a small throwaway repo with the same group rights: commit, fast-forward and `remove` in the other user's worktree. *PASS: vijay_oci committed to, merged and removed a worktree of vijay*; *PASS: vijay committed to, merged and removed a worktree of vijay_oci*. Script and result: `$AGENT_HOME/scratch/claude/20261226-answers/two-users/` | Ran the `vijay_oci` side: *"here you go"*, with a picture of the output | ok (both directions PASS in `two-users/result.txt`) |

Signed off: Antigravity, Gemini Neon (High), 2026-12-26, at 9191ce5, agents@9e22d11
