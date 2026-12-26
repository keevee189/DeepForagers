# Feature Check: `check-features`

- **Reviewer:** Antigravity, Gemini Neon (High) — fresh session; did not build or fix any part of this feature (builder: Claude, Opus 5.6 (high))
- **Feature:** `plans/fixes/check-features` (`Track: Process / Tooling`)
- **Reviewed:** DeepForagers `0c27f5b` (branch `20261225-check-features`, base `f0f6a87`), `agents@14973e9` (branch `20261225-check-features`, base `d3e3839` = `main`)
- **Date:** 2026-12-25

**Verdict:** PASS AFTER FIXES

---

## Test & Check Status Summary

| ID | Test / Check | Req | Status | Evidence / Notes |
| :--- | :--- | :--- | :--- | :--- |
| T1 | Mixed target discovery (episode, active tool, shipped tool, shipped feature, path inputs) | R1, R2, R15 | PASS | Ran `check-features.mjs list` read-only on real repo (`--agent antigravity` & `claude`): resolved `episode-20-sailfish`, `worktree-for-every-command` (both worktrees & bases), `bug-consultation` (`tool repo: in main: a new worktree`), `mobile-panels`, `creature-coin-icons`, path inputs; `git status` untouched |
| T2 | Stacked branch ordering & base resolution (real repo + clone with report commit M1 & doc commit S9) | R11 | PASS | Real repo `night-feature-check worktree-for-every-command bug-run-one-check` ordered `worktree → bug-run-one-check → night` in both repos; clone `t2-repo` kept `low → high` (`compare with 20261225-low`) after report commit (`M1`) and doc commit mentioning `high` (`S9`). *(Tool-only stacking defect found in Phase 2 `C4` → M3)* |
| T3 | Builder filtering, readiness & existing-report gating (`S5`, `S7`, `S8`, `check-code M1/S1`) | R2, R3, R7, R12 | PASS | Real repo `--agent claude --asked episode-20-sailfish` refused (`exit 1`, `S5`); clone `t3-repo`/`t3c-repo` gated `feat-paf` (`PASS AFTER FIXES`), `feat-dirty`, `tool-dirty` (dirty tool repo), surfaced `feat-waiting` (`on 20261225-feat-waiting-fixes`), detected `feat-attr-ag` & `feat-both2` (`Claude and Antigravity`). *(Tool-repo attribution & `2b` Notes-cell defects found in Phase 2 `C3`/`C5` → M1, M2)* |
| T4 | Report validator stress-test (`M2`, `S1`, `S3/S4`, `S10`, `S11`) | R10 | PASS | Clone `t4-repo` verified: valid report OK; rejected missing `R2`, empty evidence, duplicate `R1`, `FAIL` with `PASS`, missing `shots/missing.png`, detached commit (`its commit is on no branch`), stale commit before `--after`, unmentioned core `BLOCKED`, uncommitted edit; accepted `PASS` with `rig-throttled rAF` (`M2`) and `real phone` (`S10`) named in review row |
| T5 | Port allocation (`desk`), scratch isolation & server lifecycle | R9, R10, R15 | PASS | 20 `desk` runs hit 0 forbidden ports (`8123`/`8124`/`8125`/`8129`) and detected Vulkan iGPU options; bound Node HTTP server on returned port `41115`, verified listening via `ss`, killed PID, verified port freed; `git worktree remove` removed temporary worktree cleanly after removing `node_modules` symlink (even with gitignored `dist/`) |
| T6 | Full live `--parallel` dual-reviewer run + mid-run abort (`non-core: exceeds 45 min budget; mechanics verified in T5 & contract traced in C2`) | R5, R8, R9, R10 | N/A | Non-core per approved Phase 0 plan (builder trial recorded 28 + 32 min live run in `DESIGN.md §4`) |
| C1 | Baseline tests & branch hygiene | R14 | PASS | DeepForagers `npm run typecheck && npm run build && npm test`: 778/778 pass (including `standards-sync.test.js` & `review-rows.test.js` 19/19); `agents` `node --test tools/*.test.mjs`: 283/283 pass; `agents` branch cut cleanly from `main` (`d3e3839`, 3 commits, none of the 3 waiting builds) |
| C2 | Skill contract audit (`skills/check-features/SKILL.md`, `skills/check-feature/SKILL.md`) | R1, R3, R4, R5, R6, R8, R9, R10, R13, R14, R15 | PASS | Traced all 84 lines of `check-features/SKILL.md` & 4 edits in `check-feature/SKILL.md` (Should-Fix: S3 `git switch --detach` at `SKILL.md:51`; Nice-to-have: N1 Antigravity `schedule` timer at `SKILL.md:59`) |
| C3 | CLI discovery, builder attribution & shipped-tool resolution (`tools/check-features.mjs`) | R2, R7, R15 | FAIL | **M1:** `inspect()` (`tools/check-features.mjs:90-97`) never reads `Co-Authored-By` from `$AGENT_HOME/agents` commits; 18 of 24 real shipped tools in DeepForagers (e.g. `bug-run`, `bug-sweep`) return `nobody noted who`. **S1:** `tools/check-features.mjs:108` requires exact same date prefix in `agents` repo |
| C4 | Stacked-branch ordering & diff-base logic (`tools/check-features.mjs`) | R11 | FAIL | **M3:** `inOrder()` (`tools/check-features.mjs:121-132`) only checks home-repo `f.under`, ignoring `agents` stacking; reproduced `tool-b` listed before `tool-a` while printing `tool repo: ... compare with 20261225-tool-a` |
| C5 | Readiness & existing-report checks (`tools/check-features.mjs`) | R12 | FAIL | **M2:** `verified` regex (`tools/check-features.mjs:114`) matches `\|\s*\W*PASS\b(?! AFTER)` in *any* column instead of Status cell `splitRow(l)[1]`; reproduced `Pending` and `PASS AFTER FIXES` rows with `PASS ...` in Notes passing as ready |
| C6 | Report validator & port/helper logic (`tools/check-features.mjs`) | R9, R10, R13 | PASS | Audited `checkReport` (`lines 194-251`) and `freePort`/`browserOptions` (`lines 172-189`); all `M2`/`S1`/`S3-S4`/`S10`/`S11`/`N6-N7` rules verified (Should-Fix: S4 `N/A` status rejected; Nice-to-have: N2 fixed ports in `freePort`, N3 `partial` with zero findings) |
| C7 | Test suite quality (`tools/check-features.test.mjs`) | R14 | FAIL | 10 tests with real assertions (283 total in `agents` repo), no repo tests requiring skill files; **missing regression tests** for M1 (tool builder attribution from `agents` commits), M2 (`2b` Notes column starting with `PASS`), M3 (stacked tool branches in `agents`), and S1 (mismatched date prefix) |
| C8 | Rules & docs sync (`agents/AGENTS.md`, `DeepForagers/AGENTS.md`, `rules/skills/*.md`) | R14, R15 | PASS | Checked `agents/AGENTS.md:10,38`, `DeepForagers/AGENTS.md:34`, and all 4 `rules/skills/*.md`; `README.md`/`REQUIREMENTS.md` do not cover skills (Should-Fix: S2 missing `/check-features` browser exception in `DeepForagers/AGENTS.md:36-39`) |
| C9 | Drift & side-effect hunt | R15 | PASS | Full `git diff` audited in both repos; no unrequested behavior; standalone `/check-feature` remains intact and cleanly revertible |

---

## Brief, Footprint & Baseline

- **Scope:** Step 1 (`§2.1–§2.6`, `§3`, `§4`, `§5 Decision Log`, and all 15 `## Also fixed` rows) across DeepForagers and `$AGENT_HOME/agents`.
- **Known gaps (excluded from findings):**
  - `F1` (`plans/fixes/findings/20261225-check-features/findings.md`): stacked-branch comparison can invert if a lower *code* commit names both features and that lower branch moved on since.
  - `§2.7` Step 2 (`/check-night` integration on `20261225-night-feature-check`): explicitly sequenced after Step 1 ships (`§2.8`).
- **Footprint check:**
  - DeepForagers (`f0f6a87..0c27f5b`, 5 commits): 3 files changed — `AGENTS.md`, `plans/fixes/check-features/DESIGN.md`, `plans/fixes/findings/20261225-check-features/findings.md` (2 of 3 named in `§2.6`; 3rd is the `§6` findings file).
  - Agents repo (`d3e3839..14973e9`, 3 commits): 5 files changed — `AGENTS.md`, `skills/check-feature/SKILL.md`, `skills/check-features/SKILL.md`, `tools/check-features.mjs`, `tools/check-features.test.mjs` (5 of 5 named in `§2.6`).
- **Later commits touching footprint:** None in DeepForagers (`f0f6a87..20261225` touched only `complete-modal-landscape-fit` spec) and none in `agents` (`main` is `d3e3839`).
- **Automated baseline:**
  - DeepForagers `npm run typecheck && npm run build && npm test`: **778 pass, 0 fail**.
  - Agents repo `node --test tools/*.test.mjs`: **283 pass, 0 fail**.

---

## Spec Trace (`R1..R16`)

| R# | Requirement (short) | Status | Evidence | Note |
| :--- | :--- | :--- | :--- | :--- |
| R1 | `/check-features` invocation, folder/name inputs, 5-step flow, single-feature rules stay in `/check-feature` | built | `agents/skills/check-features/SKILL.md:8-11,15-84`; `T1c` path & name inputs | |
| R2 | CLI `list` finds spec, branch, tool repo (incl. shipped tools S6), builder; read-only | partial | `agents/tools/check-features.mjs:70-117`; `T1a-T1c`, `C3` | Builder fallback ignores `agents` repo commits (**M1**); exact date match in `agents` (**S1**) |
| R3 | One-stop confirmation (list, model, max time, exclusions, prompts); `--interactive=false` skips stop | built | `agents/skills/check-features/SKILL.md:18-27`; `agents/tools/check-features.mjs:153-168`; `T3b` | |
| R4 | Build & tests run once per commit; reviewers do not repeat; failing browser test retried alone | built | `agents/skills/check-features/SKILL.md:35,48,50`; `agents/skills/check-feature/SKILL.md:64` | |
| R5 | Sequential default & at night; `--parallel` runs 2 at a time; fallback if agent cannot | built | `agents/skills/check-features/SKILL.md:8-9,38` | |
| R6 | Strongest model at high effort named explicitly (`opus`/`high`, `Gemini Neon (High)`); stop if unavailable | built | `agents/skills/check-features/SKILL.md:40` | Verified `self` + `Gemini Neon (High)` exist in Antigravity `invoke_subagent` |
| R7 | Never self-review (`--asked` guard S5); builder from `2b` row then commit attribution; unknown/dual prompts at stop | partial | `agents/tools/check-features.mjs:43-50,97,142-147`; `T3a`, `T3c`, `C3` | Fails for tools whose code commits live only in `$AGENT_HOME/agents` (**M1**) |
| R8 | Fresh sub-agent per feature, no sub-agents of its own, no cross-feature leaks | built | `agents/skills/check-features/SKILL.md:13,40,54,57` | |
| R9 | Own worktree (incl. tool repo), OS temporary port (never `8123`), own scratch folder, hardware GPU for browser | built | `agents/skills/check-features/SKILL.md:30-33,40,46-50,70`; `agents/tools/check-features.mjs:172-189`; `T5`, `C8` | Missing browser-rule exception in `DeepForagers/AGENTS.md` (**S2**); `freePort` excludes only `8123` (**N2**) |
| R10 | Script report check (`M2`, `S1`, `S3/S4`, `S10`, `S11`), form-slip retry (`S2`), crash/hang replacement (new port & empty scratch), 45/60 min limit (`N5`), leftover server cleanup | built | `agents/tools/check-features.mjs:194-251`; `agents/skills/check-features/SKILL.md:51-68`; `T4`, `T5` | `git switch --detach` wording (**S3**); Antigravity `schedule` timer (**N1**); `partial` with 0 findings (**N3**) |
| R11 | Stacked branches ordered lowest first, each diffed against branch below (`M1`, `S9`) | partial | `agents/tools/check-features.mjs:55-66,104-108,121-132`; `T2a`, `T2b`, `C4` | Fails when tools are stacked only in `$AGENT_HOME/agents` (**M3**) |
| R12 | Readiness (`2b` = `PASS`, not `PASS AFTER FIXES`, clean main & tool worktrees) and existing/waiting report gating (`S1`, `S7`, `S8`, `check-code M1`) | partial | `agents/tools/check-features.mjs:94-97,113-115`; `agents/skills/check-features/SKILL.md:21,25`; `T3b`, `C5` | `2b` regex matches `\| PASS` in Notes column (**M2**) |
| R13 | Reports committed where `/check-feature` puts them; Collect table, one-line Must-Fixes, `--answer` with branch (`N6`) | built | `agents/skills/check-features/SKILL.md:51,57,72-84`; `agents/tools/check-features.mjs:109-112,159` | |
| R14 | Step 1 files & rules wired in `agents` (cut from `main` without 3 waiting builds) and DeepForagers | built | `agents/AGENTS.md:10,38`; `agents/skills/check-feature/SKILL.md:15,64,79,100`; `DeepForagers/AGENTS.md:34`; `C1`, `C8` | Missing tests for M1–M3/S1 (`C7`) |
| R15 | Safety & undo: never fixes/merges/pushes, removes only clean created worktrees, stops only own servers, clean `git revert` | built | `agents/skills/check-features/SKILL.md:11,54,62,70`; `agents/tools/check-features.mjs:1-3`; `T1`, `T5`, `C9` | |
| R16 | Step 2 `/check-night` integration `(non-core: deferred until after Step 1 ships per §2.7–§2.8)` | N/A — not touched | `plans/fixes/check-features/DESIGN.md:69-80`; `git diff main...HEAD` in `agents` confirms `skills/check-night/` untouched | Explicitly out of Step 1 scope |

---

## `## Also fixed` Verification (`DESIGN.md:156-173`)

| Row | Commit | Verified? | Evidence |
| :--- | :--- | :--- | :--- |
| `/check-code M1` (dirty tool repo) | `agents@61f2db1` | Partial | `tools/check-features.mjs:115`, `T3b` (`tool-dirty`) pass; missed if tool branch date prefix differs (**S1**) |
| `/check-code S1` (waiting `-fixes` report) | `agents@61f2db1` | Yes | `tools/check-features.mjs:96-97`, `SKILL.md:57`, `T3b` (`feat-waiting`) |
| `Trial M1` (lower report commit) | `agents@fb3307b` | Yes | `tools/check-features.mjs:57-62`, `T2b.2` |
| `Trial M2` (machine-blocked rAF `PASS`) | `agents@fb3307b` | Yes | `tools/check-features.mjs:230-235`, `T4.9` |
| `Trial S1` (empty evidence/fail/picture/dup) | `agents@fb3307b` | Yes | `tools/check-features.mjs:194,220,223-224,235`, `T4.3-T4.6` |
| `Trial S2` (form slip retry) | `agents@fb3307b` | Yes | `skills/check-features/SKILL.md:53,64` |
| `Trial S3, S4` (own-branch retry, hang, detached commit) | `agents@fb3307b` | Yes | `skills/check-features/SKILL.md:59,63,65-67`, `tools/check-features.mjs:246`, `T4.7b` |
| `Trial S5` (`--asked` self-build guard) | `agents@fb3307b` | Partial | `tools/check-features.mjs:142`, `T3a` pass; bypassed indirectly for tools whose commits live only in `agents` (**M1**) |
| `Trial S6` (shipped tool code in `agents`) | `agents@fb3307b` | Yes | `tools/check-features.mjs:100-102`, `T1a` (`bug-consultation`) |
| `Trial S7` (same-day report confirmation) | `agents@fb3307b` | Yes | `skills/check-features/SKILL.md:21,25` |
| `Trial S8` (`PASS AFTER FIXES` not ready) | `agents@fb3307b` | Partial | `tools/check-features.mjs:114` fails when Notes column begins with `PASS` (**M2**) |
| `Trial S9` (lower doc commit naming upper) | `agents@14973e9` | Yes | `tools/check-features.mjs:61`, `T2b.3` (code-commit remainder logged as known finding `F1`) |
| `Trial S10` (real-phone blocked `PASS`) | `agents@14973e9` | Yes | `tools/check-features.mjs:230-235`, `T4.10` |
| `Trial S11` (stale report `--after`) | `agents@14973e9` | Yes | `tools/check-features.mjs:247-248`, `T4.8` |
| `Trial N5, N6, N7` (timer, missing-fixes branch, misreadings) | `agents@14973e9` | Yes | `skills/check-features/SKILL.md:59`, `tools/check-features.mjs:110-112,159`, `tools/check-features.test.mjs:93-95,226,231,234` (Antigravity timer polish → **N1**) |

---

## Findings

### Must-Fix

- **M1 — Tool builder detection ignores commits in `$AGENT_HOME/agents`**
  - **Where:** `agents/tools/check-features.mjs:45-50, 90-97`
  - **What is wrong:** `inspect()` computes `built = builtBy(root, commitsOf(root, f.id, f.branch))` exclusively in the home repo (`root`), where `NOT_CODE` filters out `plans/` and `*.md`, and passes only `built` to `buildersOf(root, text, built)`. For a tool whose implementation lives in `$AGENT_HOME/agents` and whose `2b` row does not contain `built by …`, `buildersOf()` returns `[]` even when the `agents` commits have explicit `Co-Authored-By` attribution lines.
  - **Failure scenario:** On the real DeepForagers repo, 18 of 24 shipped tools (including `bug-run`, `bug-sweep`, `bug-sweep-ordering`, `fix-bugs-skill`, `batch-skills` — all committed by `Claude Opus 5.6` in `$AGENT_HOME/agents`) return `nobody noted who`. Running `list --agent claude bug-sweep` asks the user instead of excluding Claude's own build; `--asked bug-sweep` then passes the self-build guard (`Also fixed S5`) because `f.builders` is `[]`; and `--interactive=false` in Antigravity skips them instead of reviewing them. Also reproduced on synthetic repo `only-agents-tool`.
  - **Fix:** When `elsewhere` is true and the tool has commits in `tools` (`main` for shipped tools, or the tool's branch for own-branch tools), inspect `builtBy(tools, commitsOf(tools, f.id, toolRef))` and include their `Co-Authored-By` trailers in `buildersOf()` when the `2b` row names no builder.
  - **Escaped:** `check-code`, unit tests (`tools/check-features.test.mjs:151-165` only tested a shipped tool whose `2b` row explicitly wrote `built by Opus 5.6`).

- **M2 — Readiness check (`2b PASS`) matches `| PASS` in any table column instead of only the Status cell**
  - **Where:** `agents/tools/check-features.mjs:114`
  - **What is wrong:** `const verified = text.split('\n').some((l) => /^\|[^|]*\b2b\b/.test(l) && /\|\s*\W*PASS\b(?! AFTER)/.test(l));` searches the entire `2b` table line for any cell starting with `PASS` instead of checking only column 2 (`Status`).
  - **Failure scenario:** Reproduced on throwaway repo `bug-2b`:
    1. `| 2b — Checkpoint & Review | Pending | 2026-12-25 | PASS needed after check-ui |` → treated as ready (`1. pending-pass`) instead of `Not ready`.
    2. `| 2b — Checkpoint & Review | PASS AFTER FIXES | 2026-12-25 | PASS on check-code, FAIL on check-ui |` → bypassed `Not ready`, defeating `Also fixed S8`.
  - **Fix:** Parse the row with the already-imported `splitRow(l)` and check `/\b2b\b/.test(cells[0] ?? '') && /^\W*PASS\b(?! AFTER)/.test(cells[1] ?? '')`.
  - **Escaped:** `check-code`, unit tests (`tools/check-features.test.mjs:124` tested `PASS AFTER FIXES` with empty Notes).

- **M3 — Stacked tool branches in `$AGENT_HOME/agents` are ordered wrong when not also stacked in the home repo**
  - **Where:** `agents/tools/check-features.mjs:104-108, 121-132`
  - **What is wrong:** `inOrder()` (`line 127`) checks only `f.under?.includes(x.branch)` where `f.under` comes strictly from `below(root, f.branch, day)` in the home repo. It ignores stacking in `$AGENT_HOME/agents`, even though `inspect()` already computes `below(tools, ...)` for `out.tool.base`.
  - **Failure scenario:** Reproduced on throwaway repos `bug-stack-tool` + `bug-stack-home`: `20261225-tool-a` and `20261225-tool-b` are each cut from `20261225` in the home repo (each only holds its own `DESIGN.md`), while in `agents`, `20261225-tool-b` is built on `20261225-tool-a`. Running `list --agent antigravity tool-b tool-a` outputs `1. tool-b` (with `tool repo: no worktree yet · compare with 20261225-tool-a`) *before* `2. tool-a` (`compare with main`), violating `DESIGN.md §2.5` (*"Builds on top of each other: the lower one goes first"*).
  - **Fix:** Record `out.tool.under = below(tools, toolBranch, 'main')` and update `inOrder()` to also order `x` before `f` when `x.tool?.branch && f.tool?.under?.includes(x.tool.branch)`.
  - **Escaped:** `check-code`, unit tests (`tools/check-features.test.mjs:131-149` tested only one tool branch).

### Should-Fix

- **S1 — Tool branch lookup in `$AGENT_HOME/agents` requires the exact same date prefix as the home repo**
  - **Where:** `agents/tools/check-features.mjs:108`
  - **What is wrong:** `find()` in the home repo (`line 73`) matches any `^\d{8}-<id>` branch (`b.slice(9) === id`), whereas `inspect()` (`line 108`) checks `sha(tools, f.branch)`, requiring the exact same `YYYYMMDD-` prefix in `$AGENT_HOME/agents`.
  - **Failure scenario:** Reproduced on throwaway repo `diffdate` (home branch `20261224-diffdate`, `agents` branch `20261225-diffdate`): `list` silently drops `tool repo:`, skipping both the dirty-worktree check (`check-code M1`) and passing the tool worktree/diff base to the reviewer.
  - **Fix:** Look up the tool branch via `sha(tools, f.branch) ? f.branch : branchesOf(tools).filter((b) => /^\d{8}-/.test(b) && b.slice(9) === f.id && !contains(tools, 'main', b)).sort().at(-1)` and store `out.tool.branch` for `dirOf`, `below`, and `lacks`.
  - **Escaped:** `check-code`, unit tests.

- **S2 — `DeepForagers/AGENTS.md` *Browser Testing Rules* contradicts `skills/check-features/SKILL.md:50` without an explicit override**
  - **Where:** `DeepForagers/AGENTS.md:36-39`, `agents/skills/check-features/SKILL.md:50`
  - **What is wrong:** `DeepForagers/AGENTS.md` states *"Applies whenever `/check-ui` runs (via ... `/check-feature`, or standalone): Regular browser checks use the built-in browser."* `skills/check-features/SKILL.md:50` instructs reviewers: *"Your browser: Playwright, headless, not the built-in browser, which others may be using."* `DeepForagers/AGENTS.md` added an explicit exception under *Local Servers* (`line 34`) for `/check-features` temporary ports, but omitted the matching exception under *Browser Testing Rules* (Global Guardrail 4: *Explicit Overrides Only*).
  - **Failure scenario:** A sub-agent reviewer following Global Rule 6 reads conflicting rules in `DeepForagers/AGENTS.md` vs its prompt and may fall back to the built-in browser or pause over the contradiction.
  - **Fix:** Add a one-line exception under `DeepForagers/AGENTS.md` *Browser Testing Rules* stating that reviewers started by `/check-features` use headless Playwright (with GPU options from `desk` when available) instead of the built-in browser.
  - **Escaped:** `check-code`.

- **S3 — Reviewer prompt `git switch --detach` back does not return to the reviewed commit and is immediately reversed by the parent**
  - **Where:** `agents/skills/check-features/SKILL.md:51, 63`
  - **What is wrong:** Line 51 tells the reviewer: `on <YYYYMMDD>-<id>-fixes: git switch -c it here at the reviewed commit, commit, then git switch --detach back`. Tested empirically: `git switch --detach` without a ref detaches at `HEAD` (the report commit `C1`), not back at the reviewed commit `C0`. Immediately afterward, line 63 tells the parent: *"For a `-fixes` branch, first switch the reviewer's own folder to it, and leave it there."*
  - **Failure scenario:** Detaching with no argument does not return to `C0`, while detaching literally to `C0` hides the report file from the working tree until the parent switches back to `-fixes` anyway; it is an unnecessary step that can trip up a reviewer or parent.
  - **Fix:** Drop *"then `git switch --detach` back"* from line 51 (stay on `<YYYYMMDD>-<id>-fixes`, since the parent verifies and leaves the folder there until `git worktree remove` deletes the temporary worktree cleanly), or specify `git switch --detach <reviewed commit>` explicitly if detaching is still wanted.
  - **Escaped:** `check-code`, trial review.

- **S4 — `checkReport()` rejects `N/A` in the Spec Trace `Status` column despite `check-feature/SKILL.md:33` defining `N/A — not touched`**
  - **Where:** `agents/tools/check-features.mjs:221`
  - **What is wrong:** `checkReport()` validates Spec Trace statuses against `/^(built|partial|missing|changed|blocked|unchecked)\b/i` only, rejecting `N/A` (e.g. `N/A — not touched`, defined in `check-feature/SKILL.md:33` for genuinely untouched or deferred non-core requirements).
  - **Failure scenario:** Observed directly when dogfooding `check-features.mjs report` on this report: `R16` (Step 2 deferred, status `N/A — not touched`) failed with `no usable status for R16`. (Note: dogfooding also observed `shots/missing.png` in prose triggering `no such picture:` because the picture regex scans all text, not only evidence/markdown links.)
  - **Fix:** Allow `n\/a` in the Spec Trace status regex (`^(built|partial|missing|changed|blocked|unchecked|n\/a)\b/i`) and keep evidence non-empty for `N/A` rows.
  - **Escaped:** `check-code`, unit tests.

### Nice-to-have

- **N1 — 60-minute timer guidance omits Antigravity's native `schedule` tool**
  - **Where:** `agents/skills/check-features/SKILL.md:59`
  - **What is wrong:** Line 59 gives only `(Claude: sleep 3600 in the background)`. Antigravity prohibits shell `sleep` as a timer and provides `schedule` (`DurationSeconds: 3600`, `TimerCondition: "<subagent-id>"`).
  - **Fix:** Mention `(Claude: sleep 3600 in the background; Antigravity: schedule 3600 s with TimerCondition)` so Antigravity uses its native timer instead of falling back to manual clock checks.
  - **Escaped:** `check-code`.

- **N2 — `freePort()` excludes only `8123`, not fixed build ports `8124`, `8125`, `8129`**
  - **Where:** `agents/tools/check-features.mjs:172`
  - **What is wrong:** `freePort(not = [8123])` relies on OS ephemeral port range to avoid agent build ports `8124`, `8125`, `8129`.
  - **Fix:** Default `not = [8123, 8124, 8125, 8129]` to match `DESIGN.md §2.4` (*"The fixed ports stay for building"*) on any host configuration.
  - **Escaped:** `check-code`.

- **N3 — `checkReport()` accepts `partial` requirement rows on a `PASS` with zero findings**
  - **Where:** `agents/tools/check-features.mjs:236`
  - **What is wrong:** Line 236 rejects `PASS` when a requirement is `missing` and there are no findings, but does not check `partial`.
  - **Fix:** Change `/^missing\b/i` to `/^(missing|partial)\b/i` so any partial requirement in a `PASS` report must be explained by at least a Should-Fix / Nice-to-have finding.
  - **Escaped:** `check-code`.

---

## Test Candidates

1. **`tools/check-features.test.mjs` (for M1):** Shipped tool whose `DESIGN.md` `2b` row names no builder and whose DeepForagers commits touch only `plans/`, while `$AGENT_HOME/agents` has a `fix(<id>): implemented` commit with `Co-Authored-By: Claude Opus 5.6` → assert `plan(r.dir, [id], { agent: 'claude' }).mine` contains `id` (and `asked: [id]` throws), while `plan(r.dir, [id], { agent: 'antigravity' }).features` contains `id`.
2. **`tools/check-features.test.mjs` (for M2):** Own-branch spec with `| 2b — Checkpoint & Review | Pending | 2026-12-25 | PASS needed |` and `| 2b — Checkpoint & Review | PASS AFTER FIXES | 2026-12-25 | PASS on check-code |` → assert both land in `plan(...).early` with `/2b/`.
3. **`tools/check-features.test.mjs` (for M3):** Two tools branched from `DAY` in home repo, but `tool-b` branched from `tool-a` in `agents` repo → assert `plan(r.dir, ['tool-b', 'tool-a'], { agent: 'antigravity' }).features.map((f) => f.id)` equals `['tool-a', 'tool-b']`.
4. **`tools/check-features.test.mjs` (for S1):** Tool branch `20260104-script` in home repo and `20260105-script` in `agents` repo → assert `plan(...).features[0].tool.dir` resolves to the `agents` worktree and dirtying it marks `early`.

---

## Proposed Spec Corrections

- **`plans/fixes/check-features/DESIGN.md §2.6` (for S2):** Add *Browser Testing Rules* alongside *Local Servers* in the DeepForagers bullet:
  > **DeepForagers:** this spec, and in `AGENTS.md`, *Local Servers* (temporary-port exception) and *Browser Testing Rules* (headless Playwright with GPU options instead of the built-in browser).

---

## Review Row (for `DESIGN.md`)

`| \`/check-feature plans/fixes/check-features\` | PASS AFTER FIXES | 2026-12-25 | Reviewed 0c27f5b, agents@14973e9 on 20261225-check-features; Must-Fix: 3; report: plans/code_reviews/20261225_check-features_feature_check/report.md; deferred: none |`

---

## Answers

| Finding | Builder: answer | Builder: commit or reason | Vijay | Reviewer: sign-off |
| :--- | :--- | :--- | :--- | :--- |
| M1 | fixed | agents@212b614. The commits in the agents repo count now, for finished and for waiting tools; there a skill's text is code too. Two new tests in one. On the real project 23 of 25 finished tools have a builder; the other two have no commit that names them. One example is not right: `batch-skills` was built by Antigravity (`3f39210`) | not needed: no disagreement | ok (`agents@212b614`; verified real shipped tools, `--asked` guard, & new tests) |
| M2 | fixed | agents@212b614. Only the Status cell is read. Tested with both rows from the report | not needed: no disagreement | ok (`agents@212b614`; verified `splitRow(l)[1]`, `bug-2b` repro, & new tests) |
| M3 | fixed | agents@212b614. The order now also follows the agents repo. New test, as in the report | not needed: no disagreement | ok (`agents@212b614`; verified `tool-a` before `tool-b` & new test) |
| S1 | fixed | agents@212b614. A branch with another date is found if there is none with the same name. New test, also with uncommitted changes | not needed: no disagreement | ok (`agents@212b614`; verified `diffdate` repro & new test) |
| S2 | fixed | d487fa3. Exception in *Browser Testing Rules*, and the spec's section 2.6 as proposed | not needed: no disagreement | ok (`d487fa3`; `AGENTS.md:38`, `DESIGN.md:67`, 778/778 tests pass) |
| S3 | fixed | agents@212b614. The reviewer stays on its `-fixes` branch, and the parent no longer switches | not needed: no disagreement | ok (`agents@212b614`; `SKILL.md:51,53,63` consistent) |
| S4 | fixed | agents@212b614. `N/A` is accepted, with evidence. Also the note in brackets: a picture must exist only where it is proof (evidence, a line of pictures, a picture in the text). This report is now *complete*. New tests | not needed: no disagreement | ok (`agents@212b614`; dogfooded on this report → complete, & new tests) |
| N1 | fixed | agents@212b614. Antigravity's `schedule` is named | not needed: no disagreement | ok (`agents@212b614`; `SKILL.md:59`) |
| N2 | fixed | agents@212b614. All four fixed ports are left out | not needed: no disagreement | ok (`agents@212b614`; `FIXED` + test) |
| N3 | fixed | agents@212b614. `partial` is treated like `missing`. New test | not needed: no disagreement | ok (`agents@212b614`; `check-features.mjs:247` + test) |

Signed off: Antigravity, Gemini Neon (High), 2026-12-25, at e6574ea, agents@212b614
