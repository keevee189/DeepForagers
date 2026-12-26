# Feature Check: `night-feature-check`

- **Reviewer:** Antigravity (model/effort not exposed in runtime prompt; different agent from builder) — fresh session; did not build or fix any part of this tool (builder: Claude, Opus 5.6)
- **Feature:** `plans/fixes/night-feature-check` (`Track: Process / Tooling`)
- **Reviewed:** DeepForagers `8936a67` (branch `20261225-night-feature-check`, compare with `20261225-bug-run-one-check`), `agents@997395c` (branch `20261225-night-feature-check`, compare with `20261225-bug-run-one-check` = `5e58639`)
- **Date:** 2026-12-26

**Verdict:** PASS AFTER FIXES

---

## Test & Check Status Summary

| ID | Test / Check | Req | Status | Evidence / Notes |
| :--- | :--- | :--- | :--- | :--- |
| T1 | Collecting branch creation, stacked feature builds & daily sync (Trial cases 1 & 2) | R1, R2, R3, R15 | PASS | Throwaway clone `t1`: `worktree.mjs collect` created `20261225-feature`; `feat-beta` built `--from 20261225-feature` saw `src/alpha.js`; daily branch had neither; daily urgent fix + spec arrived via `collect`; conflicting `src/index.js` aborted cleanly with exit 1 |
| T2 | Clean night merge, episode `2b` row (`Trial M1`), & unified report (Trial case 3) | R5, R6, R7, R8, R9, R15 | PASS | Throwaway clone `t2`: `night.mjs status` listed `feat-one` and episode `ep-narwhal` (using real `Stage 2b — Checkpoint & Review Gate` row); `clear` refused before checks and succeeded after both reports (`Night: all good`); `worktree remove` cleaned up; `night report` + `night line` wrote and read `.reports/night/20261225.md` with both top lines |
| T3 | Wrong feature isolation & sequential continuation (Trial cases 4 & 5) | R5, R7, R8, R9, R15 | PASS | Throwaway clone `t3`: after `f-second` got `Night: wrong`, `night next --agent claude` still offered `f-third`; `night clear` refused (`f-second (something is wrong). No feature is merged`) |
| T4 | Morning sign-off & next-day carryover (Trial cases 6 & 8) | R10, R15 | PASS | Clone `t3`: appending `Signed off: ...` to `f-second`'s report moved `status` to checked and `clear` to allowed. Clone `t4-carryover`: switching daily branch to `20261226` and running `worktree collect` created `20261226-feature` carrying `src/carry.js` + `src/newday.js` while `20261226` had no `src/carry.js` *(duplicate `status` listing before `remove` traced in C5 → S1)* |
| T5 | Urgent fix on collecting branch, `project-summary` visibility, & opt-in gate (Trial case 7) | R1, R11, R12, R15 | PASS | Clone `extra-b`: urgent fix `plans/fixes/shipped/urgent-f1` merged on `20261225-feature` and removed `--into 20261225-feature` without blocking `night clear`. Clone `t5`: `project-summary.mjs` emitted `- [night] 20261225-feature: 1 finished feature...`. Clone `t5-no-opt`: `night status` returned `No finished features wait.` |
| T6 | Self-built skip, `--night` clock, `--skip`, and `Also fixed` edge cases (Trial case 9) | R4, R7, R8, R15 | PASS | Clones `t6` & `extra-a`: Claude-built `feat-claude` skipped with `/check-features feat-claude --branch 20261225-feature`; `feat-body` ignored body `"built by Claude"` (`check-code S1`) and unrelated `feat-body-extra` report (`N1`); bold `**Night: all good**` (`N4`) accepted; `--skip feat-body` passed over it (`S1`); true Pending spec-only commit passed (`S5`); unarchived code commit refused (`S2`, `N7` first half). *(Observed `feat-dual` routed to Antigravity; reproduced self-review bug in C3 → M1)* |
| T7 | Live overnight timer run with a real feature (Trial case 10; `non-core: requires live 2:00–8:00 overnight run; marked Open in DESIGN.md §4`) | R16 | N/A | Non-core per Phase 0 plan (`DESIGN.md §4` Trial record explicitly marks case 10 Open) |
| C1 | Automated baseline & footprint accounting | R14, R15 | PASS | Provided baseline on `8936a67` / `agents@997395c`: DeepForagers `npm run typecheck && npm run build && npm test` 778/778 pass; `agents` `node --test tools/*.test.mjs` 348/348 pass. Footprint audited across both repos (3 home files, 13 tool repo files) |
| C2 | `tools/night.mjs` full code audit | R4, R5, R6, R7, R8, R9, R15 | FAIL | **M3:** `night.mjs:44,51,59` enforces only `> 7:15` on `next` (after `open.length` check) and has no `--night` start-after-7:00 guard on `status`/`clear`. Also **N1** (`night.mjs:54` lists `--skip`ped features under *"None that you may check"*) and **N2** (`night.mjs:87` `.match(TOP).slice(0,2)` throws if file lacks matches) |
| C3 | `tools/project-summary.mjs`, `tools/worktree.mjs`, `tools/check-features.mjs` audit | R2, R8, R10, R12, R15 | FAIL | **M1:** `tools/project-summary.mjs:310` ternary classifies dual-agent `"Claude ... and Antigravity ..."` as `'claude'`, letting `night next --agent antigravity` self-review (`repro_p2.mjs`). **M2:** `tools/project-summary.mjs:309-310` never falls back to commit `Co-Authored-By:` trailers (unlike `check-features.mjs:47-53`), blocking valid features that omit `"built by"` in the `2b` row (`repro_p2.mjs`). `worktree.mjs` and `check-features.mjs` export are clean |
| C4 | `skills/check-night/SKILL.md` full contract audit | R4, R5, R6, R7, R8, R9, R10, R15 | FAIL | **M3:** `skills/check-night/SKILL.md:14,18,23-26,37` omits the top-of-skill *"no start after 7:00"* limit from `DESIGN.md §2.2`; step 1 says *"Whatever comes out, go on with 2"*, allowing a missed timer firing at 07:05–07:59 to run `worktree collect`, full tests, a feature check (until 07:15), or `night clear` merge |
| C5 | Day-workflow skills audit (`build`, `verify-build`, `ship-build`, `check-feature`, `ideate/references/fix-feature-spec.md`) | R1, R2, R3, R10, R11, R13 | PASS | Opt-in gate (`rules/skills/check-night.md`), collecting branch routing, Mode A target, Mode B step 0 merge-gate question, `--answer`/`--sign-off` on `-fixes` from collecting branch, urgent fix sync, and card-split rule all match spec *(Should-Fix: S1 `skills/build/SKILL.md:20` omits removing an absorbed older collecting branch)* |
| C6 | Global & project rules sync (`agents/AGENTS.md`, `DeepForagers/AGENTS.md`, `rules/skills/*.md`) | R1, R4, R9, R14 | PASS | Verified `agents/AGENTS.md:13,17,26,35,44`, `DeepForagers/AGENTS.md:34,38`, and all 4 `rules/skills/*.md` (`build.md`, `ideate.md`, `ship-build.md`, `verify-build.md`); `rules/skills/check-night.md` intentionally absent until switched on; no silent overrides |
| C7 | `## Also fixed` table & `findings.md` cross-check | R7, R8, R15 | FAIL | 9 of 10 `## Also fixed` rows hold (`check-code S1`, `Trial M1, S1-S3, S5, N1, N4, N6, N7-half, N8`); `Trial N2` (`agents@433aaf5`) fixed `built by X, reviewed by Y` but left dual-agent `built by X and Y` broken (**M1**); `Trial N5` (`worktree.mjs:143` partial-merge conflict note) has no unit test (**N3**). `findings.md` (`F1`–`F5`) verified as known gaps |
| C8 | Test suite quality audit (`tools/night.test.mjs`, `tools/worktree.test.mjs`) | R15 | FAIL | Assertions are real and substantive (348/348 pass), but missing regression tests for **M1** (dual-agent `built by`), **M2** (commit `Co-Authored-By:` fallback), **M3** (`--night` start after 7:00), and **N3** (`worktree collect` conflict after first merge) |
| C9 | Drift & shared-code side-effect hunt | R1, R14, R15 | PASS | Full diffs audited across both repos: `tools/check-features.mjs:102` is a 1-line `export` of `changesOn`; `worktree.mjs`, `project-summary.mjs`, and lifecycle skills preserve default day-branch behavior when `rules/skills/check-night.md` is absent; no later non-feature commits touched footprint |

---

## Brief, Footprint & Baseline

- **Scope:** `plans/fixes/night-feature-check/DESIGN.md` (`§2.1–§2.5`, `§3`, `§4`, `§5 Decision Log` including the `check-features` §2.7 alignment, and all 10 `## Also fixed` rows) across DeepForagers and `$AGENT_HOME/agents`.
- **Known gaps (excluded from findings):**
  - Trial case 10 (`DESIGN.md §4`): one real overnight run with a real feature — explicitly marked **Open** (`R16`, non-core).
  - `plans/fixes/findings/20261225-night-feature-check/findings.md` (`F1`–`F5`): `F1` (`Trial N3`: later code after `all good`), `F2` (`Trial N7` second half: extending an already-shipped feature), `F3` (`Trial N9`: morning repair after red test), `F4` (`Trial N10`: old report clearing reopened feature), `F5` (`Trial N11`: backticked `Night: all good`).
- **Footprint check:**
  - DeepForagers (`20261225-bug-run-one-check..8936a67`, 10 commits incl. merges): 3 files changed — `AGENTS.md` (Decision Log), `plans/fixes/night-feature-check/DESIGN.md` (§2.5), `plans/fixes/findings/20261225-night-feature-check/findings.md` (§6). (2 of 3 named in §2.5/Decision Log; 3rd is the §6 trial findings list.)
  - Agents repo (`20261225-bug-run-one-check..997395c`, 10 commits incl. merges): 13 files changed — `AGENTS.md`, `skills/build/SKILL.md`, `skills/check-feature/SKILL.md`, `skills/check-night/SKILL.md`, `skills/ideate/references/fix-feature-spec.md`, `skills/ship-build/SKILL.md`, `skills/verify-build/SKILL.md`, `tools/project-summary.mjs`, `tools/worktree.mjs` (all 9 in §2.5); `tools/night.mjs` (Decision Log); `tools/night.test.mjs`, `tools/worktree.test.mjs` (tests); `tools/check-features.mjs` (1-line `export` of `changesOn`).
- **Later commits touching footprint:** None in either repo (only merges from `20261225-bug-run-one-check`).
- **Automated baseline (recorded from provided run on `8936a67` / `agents@997395c`):**
  - DeepForagers `npm run typecheck && npm run build && npm test`: **778/778 pass**.
  - Agents repo `node --test tools/*.test.mjs`: **348/348 pass**.

---

## Spec Trace (`R1..R16`)

| R# | Requirement (short) | Status | Evidence | Note |
| :--- | :--- | :--- | :--- | :--- |
| R1 | Opt-in gate via `rules/skills/check-night.md`; off until added; DeepForagers `AGENTS.md` updated without enabling yet | built | `agents/skills/build/SKILL.md:20`; `agents/skills/verify-build/SKILL.md:15,75`; `agents/skills/ship-build/SKILL.md:45`; `agents/skills/check-night/SKILL.md:21`; `DeepForagers/AGENTS.md:34,38`; `T5` (`t5-no-opt`) | `rules/skills/check-night.md` is absent in worktree as specified |
| R2 | Collecting branch `<YYYYMMDD>-feature` created & synced by `worktree.mjs collect`; feature/episode builds cut from it and stop on conflict | built | `agents/tools/worktree.mjs:129-148,176-180`; `agents/skills/build/SKILL.md:20`; `T1` (`t1` clone: stacked build, daily sync, conflict abort) | |
| R3 | Day shipping: features/episodes archive & merge into `<YYYYMMDD>-feature` with `:8123` try-out command; specs/tools/bug runs/regular fixes go to daily branch | built | `agents/skills/ship-build/SKILL.md:45,61`; `agents/AGENTS.md:44`; `T1`, `T5` | |
| R4 | `/check-night` & `--night` timer limits: never ask/main/push, no start after 7:00, night ends 8:00, last feature check by 7:15, manual run anytime, standing approval in `AGENTS.md` | partial | `agents/skills/check-night/SKILL.md:8-15,26,31`; `agents/tools/night.mjs:21,44,51,59`; `agents/AGENTS.md:13,17`; `T6`, `C2`, `C4` | Missing *"no start after 7:00"* guard for `--night` (**M3**) |
| R5 | Night step 1: bugs first (`bug-run --merge --night`), independent of feature outcome | built | `agents/skills/check-night/SKILL.md:17-18`; `T2`, `T3` | |
| R6 | Night step 2.1: sync daily (and older collecting branch) into collecting branch, run full typecheck/build/unit/browser suite with 3× unreliable-test retry | built | `agents/skills/check-night/SKILL.md:24-25`; `agents/tools/worktree.mjs:135-146`; `T1`, `T2` | |
| R7 | Night step 2.2: `night.mjs` orders unchecked features, prints changed range, identifies builder (features & episodes, `2b` + commit fallback, never self-review), runs sequential `/check-features`-style sub-agent checks with `check-features.mjs report` validation, `Night: wrong` on incomplete report, `--skip` on 2× crash, continues after bad feature | partial | `agents/tools/night.mjs:39-57`; `agents/tools/project-summary.mjs:293-315`; `agents/tools/check-features.mjs:102-108`; `agents/skills/check-night/SKILL.md:26-36`; `T2`, `T3`, `T6`, `C3` | Dual-agent `built by` allows self-review (**M1**); missing commit `Co-Authored-By:` fallback (**M2**); `--skip` listing clarity (**N1**) |
| R8 | Night verdict & merge gate: what counts as wrong matches `bug-run`; `night clear` refuses on unchecked, wrong, unarchived code (not unbuilt spec edits), dirty tree, or moved daily branch; clean ff-merge & cleanup | built | `agents/tools/night.mjs:59-71`; `agents/tools/project-summary.mjs:311-327`; `agents/skills/check-night/SKILL.md:32-37`; `T2`, `T3`, `T6` (`extra-a`) | |
| R9 | Unified night report `.reports/night/<YYYYMMDD>.md` with two top lines (bugs & features) shown by `night line` and Good Morning Guardrail 11 | built | `agents/tools/night.mjs:73-88`; `agents/skills/check-night/SKILL.md:39-48`; `agents/AGENTS.md:26`; `T2` | Malformed-file crash guard noted (**N2**) |
| R10 | Morning resolution (`--answer` on `-fixes` from collecting branch, `--sign-off`, re-test & `/check-night`), Mode B merge-gate prompt, and next-day carryover via `worktree collect` | built | `agents/skills/check-night/SKILL.md:50-57`; `agents/skills/verify-build/SKILL.md:97,106`; `agents/skills/check-feature/SKILL.md:52,127`; `agents/skills/ship-build/SKILL.md:76`; `agents/tools/worktree.mjs:135-147`; `T4` | `skills/build/SKILL.md:20` omits removing absorbed old collecting branch (**S1**) |
| R11 | Urgent single fixes go where the bug is (daily + immediate `worktree collect` sync, or collecting branch if only there); open bug run unaffected | built | `agents/skills/build/SKILL.md:20,73`; `agents/skills/ship-build/SKILL.md:45-46`; `agents/AGENTS.md:44`; `T5` (`extra-b`) | |
| R12 | `tools/project-summary.mjs` names collecting branch and waiting features so finished features do not look unfinished | built | `agents/tools/project-summary.mjs:293-331,386-392,726,750,770-774`; `T5` (`t5` clone) | |
| R13 | Ideation card-split rule in `skills/ideate/references/fix-feature-spec.md` | built | `agents/skills/ideate/references/fix-feature-spec.md:6` | |
| R14 | Global & project rules sync (`agents/AGENTS.md`, `DeepForagers/AGENTS.md`, `rules/skills/*.md`, no silent overrides) | built | `agents/AGENTS.md:13,17,26,35,44`; `DeepForagers/AGENTS.md:34,38`; `C1`, `C6` | |
| R15 | Trial cases 1–9, all 10 `## Also fixed` rows, and automated test coverage (`tools/night.test.mjs`, `tools/worktree.test.mjs`) | partial | `agents/tools/night.test.mjs:1-236`; `agents/tools/worktree.test.mjs:1-251`; `T1`–`T6`, `C7`, `C8` | Missing regression tests for **M1**, **M2**, **M3**, and `Trial N5` (**N3**) |
| R16 | Trial case 10: one real overnight run with a real feature (`non-core: live 2:00–8:00 run; Open in DESIGN.md §4`) | N/A | `plans/fixes/night-feature-check/DESIGN.md:100,113`; `T7` | Non-core per Phase 0 plan |

---

## Findings

### Must-Fix

- **M1 — Dual-agent builder in `2b` row is misclassified as `claude`, allowing Antigravity self-review**
  - **Location:** `agents/tools/project-summary.mjs:310` (consumed by `agents/tools/night.mjs:53-54`)
  - **What is wrong:** `const agent = /claude|opus|sonnet|haiku|fable/i.test(by) ? 'claude' : /gemini|neon|helium|antigravity/i.test(by) ? 'antigravity' : '';` checks Claude first in a mutually exclusive ternary. If a feature's `2b` row names both agents (e.g., `built by Claude Opus 5.6 and Antigravity Gemini Neon`), `agent` becomes `'claude'` and Antigravity's involvement is discarded.
  - **Failure scenario:** Reproduced in scratch clone `p2-repro`: `waitingFeatures()` returned `{ id: "feat-dual", by: "Claude Opus 5.6 and Antigravity Gemini Neon", agent: "claude" }`. Running `night next --agent antigravity` returned `Check: feat-dual, built by Claude Opus 5.6 and Antigravity Gemini Neon` — permitting Antigravity to review a feature it helped build (violating `check-features` §2.3 *"Never the agent that built the feature... If nothing names the builder, or both agents built it... without a stop, it is not checked"*, adopted in `DESIGN.md` Decision Log line 127). Running `night next --agent claude` printed `In Antigravity: /check-features feat-dual --branch 20261225-feature` instead of `In the agent that did not build it`.
  - **Fix:** Match all agent patterns (like `agentsIn()` in `tools/check-features.mjs:44`) instead of a short-circuiting ternary: if more than one agent matches, set `agent` to `''` (or store a `builders` array and require `builders.length === 1 && builders[0] !== agent` in `night.mjs:53`).
  - **Escaped:** `/check-code` and `tools/night.test.mjs` (line 71 only tested `built by Gemini ..., reviewed by Claude`, not two builders inside `built by`).

- **M2 — `waitingFeatures()` omits commit `Co-Authored-By:` fallback for builder identification**
  - **Location:** `agents/tools/project-summary.mjs:309-310` (consumed by `agents/tools/night.mjs:53-54`)
  - **What is wrong:** `DESIGN.md` Decision Log (line 127) aligns `/check-night` with `/check-features` (`check-features/DESIGN.md §2.3`: *"The builder is read from the spec's `2b` row, else from the attribution lines of the commits."*). However, `waitingFeatures()` only extracts `/built by .../` from the `2b` row and never falls back to commit `Co-Authored-By:` trailers (nor recognizes `opencode`), even though `tools/check-features.mjs:47-53` already exports `buildersOf()`.
  - **Failure scenario:** Reproduced in scratch clone `p2-repro`: `feat-trailer` had `| 2b — Checkpoint & Review | PASS | 2026-12-25 | Commit abc1234 |` and commit trailer `Co-Authored-By: Antigravity (Gemini Neon (Medium)) <noreply@google.com>`. `check-features.mjs list --agent claude feat-trailer --branch 20261225-feature` correctly identified `built by Antigravity`, whereas `waitingFeatures()` returned `by: "", agent: ""`, causing `night next --agent claude` to skip it (`built by nobody noted who`) and block the entire night's merge.
  - **Fix:** Reuse `buildersOf()` (or share a single builder-resolution helper between `check-features.mjs` and `project-summary.mjs`/`night.mjs`) so `waitingFeatures()` falls back to commit `Co-Authored-By:` trailers on `${day}..${branch}` when the `2b` row does not name a builder, and recognizes `opencode` builds as reviewable by Claude or Antigravity.
  - **Escaped:** `/check-code` and `tools/night.test.mjs`.

- **M3 — `--night` does not enforce the `DESIGN.md §2.2` "no start after 7:00" limit**
  - **Location:** `agents/skills/check-night/SKILL.md:14,18,23-26,37` and `agents/tools/night.mjs:44,51,59`
  - **What is wrong:** `DESIGN.md §2.2` (line 42) requires: *"The limits are those of the bug run: never a question, never `main`, never a push, **no start after 7:00**. The night ends at 8:00: the last feature check begins by 7:15"* (protecting against a missed 2:00 timer firing when the app opens during work hours, per `bug-run-one-check §2.4`). Neither `skills/check-night/SKILL.md` nor `tools/night.mjs` enforces a `>= 7:00` start cutoff for `/check-night --night`:
    1. When a missed timer fires at 07:05, step 1 (`bug-run --merge --night`) stops because it is `>= 7:00`, and `SKILL.md:18` instructs *"Whatever comes out, go on with 2."* Step 2.2 runs `worktree collect` (merging daily into collecting), step 2.3 runs the full unit + browser suite, and at 07:05–07:15 `night next --night` (`tools/night.mjs:51`) sees `<= 7:15` and launches a 45-minute feature check (reproduced at `07:05` in `repro_p2.mjs`).
    2. When a missed timer fires at 07:30 with already-checked features waiting, `night next --night` returns `None: every finished feature has its check.` at line 44 (before the `7:15` check at line 51), and `night clear` (`tools/night.mjs:59`) has no `--night` clock check — letting step 2.5 fast-forward the daily branch after 7:00 (reproduced at `07:30` in `repro_p2.mjs`).
  - **Failure scenario:** The laptop sleeps overnight, wakes at 07:05 or 07:30 when Vijay opens Claude, and the missed 2:00 `/check-night --night` task starts running `worktree collect`, heavy browser tests, a 45-minute reviewer, or a daily-branch merge while Vijay is about to work.
  - **Fix:** Add an explicit `--night` start-window check (`at.getHours() >= 7` → nothing done, matching `bug-run.mjs:841`) at the very start of `/check-night --night` (enforced by `night.mjs`, e.g. `night status --night` or a `night start --night` check before step 1, and documented in `SKILL.md`), writing the report's "nothing done, after 7:00" lines and stopping without touching any worktree. Keep `night next --night`'s `7:15` cutoff for starting additional feature checks within a run that began before 7:00.
  - **Escaped:** `/check-code` and `tools/night.test.mjs` (which only tested `7:15` vs `7:16` on `next`).

### Should-Fix

- **S1 — `skills/build/SKILL.md:20` omits removing an absorbed older collecting branch after `worktree collect`**
  - **Location:** `agents/skills/build/SKILL.md:20` and `agents/tools/project-summary.mjs:297`
  - **What is wrong:** On a new day with waiting features on `<old>-feature`, `worktree.mjs collect` merges `<old>-feature` into `<new>-feature` and prints `Take it away: remove <old>-feature --into <new>-feature`. While `skills/check-night/SKILL.md:24` instructs the agent to run that `remove`, `skills/build/SKILL.md:20` does not mention it. Until `<old>-feature` is removed, `waitingFeatures()` (`tools/project-summary.mjs:297`) emits both branches, duplicating feature rows in `night status` and `[night]` lines in `/project-summary` (observed in `T4`).
  - **Failure scenario:** First `/build` of the next day runs `worktree collect`, skips `remove`, and leaves a stale `<old>-feature` worktree/branch causing duplicate status lines until `/check-night` cleans it up (or permanently orphaned after `<new>-feature` merges into the daily branch).
  - **Fix:** Add *"If it took in an older collecting branch, `remove` that one as it says."* to `skills/build/SKILL.md:20`, and/or exclude collecting branches already contained in a newer collecting branch in `waitingFeatures()`.
  - **Escaped:** `/check-code`.

### Nice-to-have

- **N1 — `night next --skip` lists skipped features under `"None that you may check:"`**
  - **Location:** `agents/tools/night.mjs:54`
  - **What is wrong:** When `rest` has only self-built features while another eligible feature was passed in `--skip` (after 2 crashes), `night.mjs:54` maps over `open` (including the skipped feature) under `"None that you may check:"`, printing `In Claude: /check-features <skipped-id>` for the running agent itself (observed in `T6`).
  - **Fix:** Label skipped features separately (e.g. `(skipped after failed checks)`) or distinguish `rest` from `skipped` in line 54.
  - **Escaped:** `/check-code`.

- **N2 — `night line` throws on a malformed report file and `night report` accepts punctuation-only lines**
  - **Location:** `agents/tools/night.mjs:75,79,87`
  - **What is wrong:** `report()` validates `!bugs || !features` before `one()` strips whitespace and `**`, so `--bugs "** **"` writes an empty `**Bugs:** ` line; `line()` then calls `.match(TOP).slice(0, 2)` without a `?? []` guard, throwing a `TypeError` on any file lacking two matching `TOP` lines.
  - **Fix:** Validate `!one(bugs) || !one(features)` in `report()` and guard `(text.match(TOP) ?? []).slice(0, 2)` in `line()`.
  - **Escaped:** `/check-code`.

- **N3 — Missing unit test for `Trial N5` partial-merge conflict message in `worktree.mjs`**
  - **Location:** `agents/tools/worktree.test.mjs:62-72` (covering `agents/tools/worktree.mjs:143`)
  - **What is wrong:** `worktree.mjs:143` appends `. But ${took.join(', ')} went in before it: run all tests there` when `day` merges cleanly and an `older` collecting branch then conflicts (`Trial N5`), but `worktree.test.mjs` only tests a conflict on the first merge (`day`).
  - **Fix:** Add a test in `tools/worktree.test.mjs` where `day` merges cleanly and an older collecting branch conflicts, asserting both the error text and clean `git status`.
  - **Escaped:** `/check-code`.

---

## Test Candidates

1. **`tools/night.test.mjs` (M1):** Add a feature with `| 2b — Checkpoint & Review | PASS | 2026-12-25 | built by Claude Opus 5.6 and Antigravity Gemini Neon |` and assert `next(r.dir, { agent: 'antigravity' })` AND `next(r.dir, { agent: 'claude' })` both refuse to check it (`None that you may check:`) and print `In the agent that did not build it:`.
2. **`tools/night.test.mjs` (M2):** Add a feature whose `2b` row has no `built by` text (`| 2b — Checkpoint & Review | PASS | 2026-12-25 | Commit abc1234 |`) with a code commit carrying `Co-Authored-By: Antigravity (Gemini Neon (Medium)) <noreply@google.com>`, and assert `next(r.dir, { agent: 'claude' })` offers it (and `next(r.dir, { agent: 'antigravity' })` skips it).
3. **`tools/night.test.mjs` (M3):** Assert that the `--night` start guard refuses at `07:01` and `07:30` (even when all features are already checked), while allowing a run started before `07:00` to begin a feature check at `07:15` and refuse at `07:16`.
4. **`tools/worktree.test.mjs` (N3):** Assert `collect()` on a new day branch where `day` merges cleanly and an older `<old>-feature` conflicts throws with `went in before it: run all tests there` and leaves the worktree clean.

---

## Proposed Spec Corrections

- None required — `DESIGN.md` (`§2.2` *"no start after 7:00"* and Decision Log `check-features` §2.7 alignment) is already clear and consistent; the three Must-Fix findings are code/skill gaps against the existing spec.

---

## Answers
| Finding | Builder: answer | Builder: commit or reason | Vijay | Reviewer: sign-off |
| :--- | :--- | :--- | :--- | :--- |
| M1 | fixed | `agents@02aba1b`: `night` now finds the builder with the function of `/check-features` (`buildersOf`). Built by both: neither may check it, and the line says that the user decides. Tested |  | ok (`tools/night.mjs:33,73-79`; tested) |
| M2 | fixed | `agents@02aba1b`: the same function falls back to the attribution lines of the commits, and knows `opencode`, which either agent may check. Tested |  | ok (`tools/night.mjs:33`, `check-features.mjs:75`; tested) |
| M3 | fixed | `agents@02aba1b`: new `night start`, step 0 of `/check-night --night`: after 7:00 it writes the report (*nothing done*) and the night ends there, before any worktree is touched. 7:00 sharp still begins, as in the bug run. Tested at 7:00, 7:01, 7:30 and 14:00, with every feature checked already |  | ok (`tools/night.mjs:37-47`, `skills/check-night/SKILL.md:14,18-19`; tested) |
| S1 | fixed | `agents@02aba1b`: both: `/build` removes the older branch, and `waitingFeatures` no longer names one that a newer one contains. Tested |  | ok (`skills/build/SKILL.md:20`, `project-summary.mjs:297-299`; tested) |
| N1 | fixed | `agents@02aba1b`: skipped features are listed apart, as *left out with --skip*. Tested |  | ok (`tools/night.mjs:79`; tested) |
| N2 | fixed | `agents@02aba1b`: `report` refuses a line without words, and `line` shows just the link for a malformed file. Tested |  | ok (`tools/night.mjs:105,120`; tested) |
| N3 | fixed | `agents@02aba1b`: test added: the message, a clean worktree, and the day branch is in |  | ok (`tools/worktree.test.mjs:63-75`; 360/360 pass) |

---

## Ready-to-Paste `DESIGN.md` Review Row

`| \`/check-feature plans/fixes/night-feature-check\` | PASS AFTER FIXES | 2026-12-26 | Reviewed 8936a67, agents@997395c on 20261225-night-feature-check; Must-Fix: 3; report: plans/code_reviews/20261226_night-feature-check_feature_check/report.md; deferred: none |`

Signed off: Antigravity, Gemini Neon (High), 2026-12-26, at e0e6b37, agents@02aba1b
