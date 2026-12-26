# Second Review: `bug-run-one-check` (`plans/fixes/bug-run-one-check`)

- **Reviewer:** Antigravity (independent second reviewer, new session; builder was Claude Opus 5.6 per `DESIGN.md` `2b` row)
- **Date:** 2026-12-25
- **Spec:** `plans/fixes/bug-run-one-check/DESIGN.md` (`Track: Process / Tooling`)
- **Reviewed commits:** Home repo `a121479` on `20261225-bug-run-one-check` (base `20261225-worktree-for-every-command` at `86023e7`); tool repo `agents@5e58639` on `20261225-bug-run-one-check` (base `20261225-worktree-for-every-command` at `8ccdc0c`)
- **Mode:** `--interactive=false` (tool review: Phase 1 code-blind CLI trial on throwaway repos in `$AGENT_HOME/scratch/antigravity/20261225-check-features/bug-run-one-check-2`, followed by Phase 2 code/skill trace and Phase 3 drift hunt)

**Verdict:** PASS AFTER FIXES

---

## Test & Check Status Summary

| ID | Test / Check | Req | Status | Evidence / Notes |
| :--- | :--- | :--- | :--- | :--- |
| T1 | Throwaway clone setup + `bug-run` help/status CLI surface (code-blind) | [R1, R16, R18] | PASS | `agents@5e58639` cloned to scratch; `--help` prints updated `--ready [1,4,7]`, `--ready 3`, `--merge [--without 3]`, rejects unknown options cleanly |
| T2 | Trial Cases 1 & 2: 2-bug run, open *caused by the fix* `Found` refusal, `done` merge keeping card open, builder pictures preserved | [R1, R2, R4, R6] | PASS | `trial-1`: `do result done` refused open `caused by the fix` line and `<3` pictures; accepted after `→ fixed` + 3 pictures; copied pictures to `.reports/bug-run/20261225-bugs-1/after/`; card stayed open at `plans/fixes/bug-alpha/DESIGN.md` after merge |
| T3 | Trial Cases 3 & 3b: `stuck` after 2 repairs (not merged, run finishes), `--ready 2` (`do again`) on stuck bug and `--ready 1` on finished bug | [R3, R7] | PASS | `trial-1`: bug 2 marked `stuck` with 2 repairs and not merged; `do again 2` & `do again 1` worked only on named bug, incremented log to `-2.md`, passed `Again, because:` + `Reports so far:`, and returned run to `finished` |
| T4 | Trial Case 4: `--merge` refusals for unfinished run, same agent, and busy daily branch | [R8, R9] | PASS | `trial-1`: `--merge` refused unfinished run (`not finished`) and busy daily branch (untracked & modified files: `20261225 is busy`); `do check --agent antigravity` refused building agent without `--note` (note `S3` in code review) |
| T5 | Trial Case 5: clean batch check, archive, `do clear`, fast-forward daily branch, `do close merged`, cleanup, `main` untouched | [R14, R17] | PASS | `trial-1`: `do clear` printed exact SHA `5260805...`; ff-only updated `20261225` while `main` stayed at `051f48a`; `do close merged` closed run, worktree & branch removed, `do line` cleared |
| T6 | Trial Cases 6 & 7: *wrong* verdict blocks merge; repair, `--without` (M1, M5, S4, M3, N1), `do accept`, `--discard` | [R13, R15] | PASS | `trial-1`, `trial-2`, `trial-3`, `trial-4`: *wrong* blocked `do clear` and `--night`; M1 (un-undone), M5 (duplicate undo), S4 (smuggled file in undo), M3 (extra code commit after check) all refused; `do accept batch` & `--discard` worked; Trial N1 dropped F1 with path-prefixed source + `caused by this change` (`S1` found on `clearMerge` revert order) |
| T7 | Trial edge cases: stale report (`/check-code` M1), already-archived recovery (`/check-code` M2), unfixed bug in `--bug` (Trial M2), batch-wide *wrong* vs repair (Trial S1), daily branch touching fix file after repair (Trial M4), `do mark` isolation (Trial S2) | [R10, R13, R14, R18] | PASS | `trial-1`, `trial-2`, `trial-3`: stale report refused (`was not written in this check`), `--bug 99` refused, batch-wide *wrong* + repair checked whole batch, daily branch edit to `ts/beta.ts` triggered whole-batch check, `do mark --repo` left main checkout clean (`git status` empty); M2 archive-undo verified in `bug-run.test.mjs:1030-1043` |
| T8 | Trial Case 8: `--night` with no run, unfinished run, same agent (`claude`), wrong batch, after 7:00, `--trial`, `do nothing` + clearing stale line | [R16, R17] | FAIL | `trial-1`, `trial-2`, `trial-4`: pre-check refusals, `--trial` override, and clearing stale `Nothing done` after `do checked` passed; **FAIL (`M1`)**: `do check` followed by `do nothing` (per `finish.md:61-62`) left `run.check` open (`Being checked`), locking out morning `do check`, `do again`, `do clear`, and `do stop` for 3 hours |
| T9 | Old-format 6-step run refusal | [R18] | PASS | `tools/bug-run.mjs:417` refuses `card.stage` outside `['fix', 'merge']` on `do next` (naming `--discard`), verified by `tools/bug-run.test.mjs:485-491` |
| T10 | DeepForagers `standards-sync.test.ts` & `review-rows.test.ts` compatibility with archived review rows | [R14] | PASS | `tests/standards-sync.test.ts:90, 250-264` matches `/check-code` `PASS` row format prescribed in `finish.md:31`; `tests/review-rows.test.ts:27` allows it (no `:8123`) |
| C1 | Code correctness & edge cases in `tools/bug-run.mjs` against R1–R18 and all 13 `Also fixed` rows | [R1–R18] | FAIL | Verified all 13 `Also fixed` commits (`4eb237a`, `3687c17`, `f94deed`) and core state machine; found **M1** (`noteNothing:855-863` does not close open `run.check`), plus **S1** (`clearMerge:813`), **S2** (`planNight:850` / `openLine:1062`), **S3** (`idleOrThrow:800`), **S4** (`renderReport:631`), **N2** (`planNight:841`) |
| C2 | Test coverage & assertion quality in `tools/bug-run.test.mjs` | [Tests, R1–R18] | FAIL | 92 `bug-run` tests (328/328 total tool tests) are strong and non-tautological, but missing test for `beginCheck` → `noteNothing` recovery (**M1**) and `bug-run.test.mjs:919` asserts oldest-first revert order (**S1**) |
| C3 | Skill & agent prompt review (`SKILL.md`, `ready.md`, `finish.md`, `check.md`, `bug-builder.md`) | [R1, R4, R5, R11, R12, R15, R16] | FAIL | Prompts and runbooks align closely with spec (including 3-retry browser flake rule `finish.md:20-21`, `check.md:23`), except `finish.md:12-16` has no row for `Being checked` (**M1**) and `finish.md:35` misattributes which step prints the archive commit (**N1**) |
| C4 | Cross-skill & guardrail review (`AGENTS.md`, `check-feature/SKILL.md`, `ship-build/SKILL.md`, `bug-checker.md`) | [R12, R18] | PASS | `AGENTS.md` Guardrails 2 & 3 accurately scope standing night-timer OK; `check-feature/SKILL.md:15` adds one pointer line to `references/check.md`; `ship-build/SKILL.md:45` updates `*The step merge*`; `skills/bug-run/agents/bug-checker.md` is untouched |
| C5 | Spec fidelity, `DESIGN.md` Decision Log, `Also fixed` commits, and `findings.md` consistency | [Spec fidelity, R17] | PASS | All 13 `Also fixed` rows exist in `4eb237a`, `3687c17`, `f94deed` and match claims; known findings F1–F3 accurately logged in `plans/fixes/findings/20261225-bug-run-one-check/findings.md` (minor: `DESIGN.md` §2.6 omits `skills/ship-build/SKILL.md`, **N3**) |
| C6 | Footprint, shared-file side effects, and later-commit drift hunt | [Drift] | PASS | Only 1 later non-feature commit touched footprint (`61f2db1` `check-features` on `AGENTS.md` & `check-feature/SKILL.md`), cleanly merged at `5e58639`; no regressions to `check-weekly` or `ship-build` |
| C7 | Security & data handling (CLI args, stdin, shell/git invocation, path handling) | [Security] | PASS | All git calls use `spawnSync` argv arrays (no shell injection); sub-agent/user notes read via `--note -` stdin (`parseDo:1126-1131`) to prevent shell backtick expansion; `endCheck:716-717` rejects non-`plans/` edits during check; `parseNumbers` validates strict integer/range bounds |
| C8 | Project standards & `rules/skills/*.md` compliance | [Standards] | PASS | Checked `rules/skills/{build,ideate,ship-build,verify-build}.md` and DeepForagers `AGENTS.md`; `finish.md:20` honors `verify-build.md:7` whole-suite rule; no `:8123` violations; no shared-skill duplication in repo |

---

## Brief, Footprint & Baseline

- **Acceptance scope:** Process/tooling spec (`Track: Process / Tooling`); no shipped app UI. Verified via code-blind CLI trials on throwaway git repos (`T1`–`T10`) and full diff/code/skill audit (`C1`–`C8`).
- **Post-spec decisions (`DESIGN.md` §5 Decision Log):**
  - Night cutoff raised from `6:00` to `7:00` (*"2am - 8am is six hours"*).
  - Built by Claude Opus 5.6 (*"i think you can build them all"*).
  - Script subcommands added: `do again`, `do check`, `do checked`, `do accept`, `do clear`, `do nothing`, and `--trial` for daytime trial of `--merge --night`.
  - One batch check recorded as `/check-code` and `/check-ui` rows on archived cards to satisfy DeepForagers tests.
  - Builder model passed in every sub-agent call so `agents/bug-builder.md` stays model-agnostic.
  - New check required when daily branch edits fix files after check, or when any code after the checked commit is neither a clean git merge of the daily branch nor a plain undo of a left-out fix naming its merge.
  - Checked later spec `plans/fixes/night-feature-check/DESIGN.md` (in progress): builds on `bug-run-one-check` without changing any of its requirements.
- **Known gaps & previously listed findings (not re-reported as new findings):**
  - **Trial Case 9** (`DESIGN.md` §4): live Claude app scheduled task firing by day with Vijay in `vijay_oci` is explicitly open pending Vijay and the timer (the `--trial` CLI flag itself was verified in `T8`).
  - **Pre-existing listed findings** (`plans/fixes/findings/20261225-bug-run-one-check/findings.md`): `F1` (check scope after manual-conflict undo + another repair), `F2` (advice for manual undo missing merge name), `F3` (report title on line 1, outcome line on line 3).
  - **Sub-agent live execution:** No sub-agents were spawned by this reviewer (per `/check-features` constraints); builder/checker steps in Phase 1 were driven directly against `tools/bug-run.mjs`, while prompt/runbook rules were audited in `C3`.
- **Footprint check:**
  - **Home repo** (`86023e7...a121479`, 2 files changed; `DESIGN.md` §2.6 named 1 — `findings.md` was added during trial): `plans/fixes/bug-run-one-check/DESIGN.md`, `plans/fixes/findings/20261225-bug-run-one-check/findings.md`.
  - **Tool repo `agents`** (`8ccdc0c...5e58639`, 10 files changed; `DESIGN.md` §2.6 named 9 of 10 — `skills/ship-build/SKILL.md` was omitted from §2.6): `AGENTS.md`, `skills/bug-run/SKILL.md`, `skills/bug-run/agents/bug-builder.md`, `skills/bug-run/references/check.md`, `skills/bug-run/references/finish.md`, `skills/bug-run/references/ready.md`, `skills/check-feature/SKILL.md`, `skills/ship-build/SKILL.md`, `tools/bug-run.mjs`, `tools/bug-run.test.mjs`.
- **Later commits touching footprint:**
  - `agents@61f2db1` (`fix(check-features): implemented`) touched `AGENTS.md` and `skills/check-feature/SKILL.md`: **harmless** — merged cleanly at `5e58639`; both skills' additions remain intact.
- **Automated baseline (provided by `/check-features` on `a121479` / `agents@5e58639`):**
  - Home repo: `npm run typecheck && npm run build && npm test` — PASS (778/778).
  - Tool repo: `node --test tools/*.test.mjs` — PASS (328/328).

---

## Requirement Trace (List 1)

| R# | Requirement (short) | Status | Evidence | Note |
| :--- | :--- | :--- | :--- | :--- |
| R1 | Single `fix` step per bug (≤5 bugs) in `--ready`; old 6-step pipeline removed | built | `tools/bug-run.mjs:30, 358, 417`; `skills/bug-run/references/ready.md:3, 27-58`; `T1`, `T2` | |
| R2 | `done` refused while card has open *caused by the fix* `Found` line | built | `tools/bug-run.mjs:494, 516-517`; `tools/bug-run.test.mjs:451-465`; `T2` | |
| R3 | Two repairs at most; unresolved bug `stuck` (not merged), run continues | built | `tools/bug-run.mjs:33, 518, 546-548`; `skills/bug-run/agents/bug-builder.md:24`; `T3` | |
| R4 | Builder inspects phone, sideways phone, desktop pictures before `done`; pictures survive worktree cleanup | built | `tools/bug-run.mjs:519-522, 534-538`; `skills/bug-run/agents/bug-builder.md:21`; `T2` | |
| R5 | Stronger model builds (Claude: Opus; Antigravity: `Gemini Neon (Medium)`), passed in call; `bug-builder.md` model-agnostic | built | `tools/bug-run.mjs:36, 426, 441`; `skills/bug-run/references/ready.md:31-38`; `tools/bug-run.test.mjs:1158-1182` | |
| R6 | After `done`, parent merges fix into run branch & tests; card stays open until batch check passes | built | `tools/bug-run.mjs:431, 524-529`; `skills/bug-run/references/ready.md:54-57`; `T2` | |
| R7 | `--ready <n>` (`do again`) reworks single `stuck` or finished bug with remark on card; unfinished while active | built | `tools/bug-run.mjs:568-585, 434, 1193-1196`; `skills/bug-run/agents/bug-builder.md:27`; `skills/bug-run/references/ready.md:73-79`; `T3` | |
| R8 | `--merge` refuses building agent unless explicit user word (noted in report) | built | `tools/bug-run.mjs:677, 690, 630`; `skills/bug-run/references/finish.md:8`; `T4` | |
| R9 | `--merge` refuses unfinished run or busy daily branch, doing nothing and explaining why | built | `tools/bug-run.mjs:798-801, 871-873, 895, 902, 812`; `T4` | Should-Fix: `S3` |
| R10 | `--merge` brings in moved daily branch (conflict = *wrong*); re-check if daily branch touched fix files, incl. after repair | built | `tools/bug-run.mjs:682, 685, 748-751, 815, 819-825`; `skills/bug-run/references/finish.md:19, 28`; `T7` | |
| R11 | `--merge` runs typecheck, build, unit tests, full browser suite; failing browser test retried 3× alone → *unreliable* finding if all 3 pass | built | `skills/bug-run/references/finish.md:20-21`; `skills/bug-run/references/check.md:23`; `rules/skills/verify-build.md:5-7` | Agent-driven test step |
| R12 | One whole-batch check (`references/check.md`, linked from `check-feature/SKILL.md`), `/check-feature` rules, no questions, report at `plans/code_reviews/<run>_bug_check/report.md`, repairs nothing | built | `skills/bug-run/references/check.md:1-33`; `skills/check-feature/SKILL.md:15`; `tools/bug-run.mjs:641, 694-700, 716-717` | |
| R13 | Verdict classification: *wrong* blocks merge; small flaws → findings list; *wrong* citing non-fixed bug refused; single repair cannot clear batch-wide *wrong* | built | `tools/bug-run.mjs:646-658, 685, 710-711, 811`; `skills/bug-run/references/check.md:15-23`; `T6`, `T7` | |
| R14 | Clean batch archives cards with `/check-code` & `/check-ui` review rows, writes findings, re-runs unit tests, fast-forwards daily branch, removes worktree & branch, never `main`/push; rejects stale report & handles already-archived cards | built | `tools/bug-run.mjs:559-565, 714-715, 804-828, 1030-1054`; `skills/bug-run/references/finish.md:30-37`; `T5`, `T7`, `T10` | Nice-to-have: `N1` |
| R15 | Morning resolution when *wrong*: repair, leave out (`--without` + clean undo proof + findings cleanup), accept (`do accept`), `--discard` | built | `tools/bug-run.mjs:729-743, 759-796, 813-814, 911-919, 928-1028`; `skills/bug-run/references/finish.md:39-73`; `T6` | Should-Fix: `S1`; known `F1`, `F2` |
| R16 | `--merge --night` never asks, stops cleanly & writes report where `--merge` would ask; refuses no run / same agent / > 7:00; `--trial` flag | partial | `tools/bug-run.mjs:831-863, 1085-1088`; `skills/bug-run/references/finish.md:58-63`; `T8` | **Must-Fix `M1`**; Should-Fix `S2`; Nice-to-have `N2`; Case 9 live timer open |
| R17 | Report `.reports/bug-run/<run>.md` shows outcome status, minutes per bug & check, morning user need; `do line` shows it; stale *nothing done* cleared | partial | `tools/bug-run.mjs:608-636, 660-668, 1057-1067`; `T5`, `T6`, `T8` | Should-Fix `S4`, `S2`; known `F3` |
| R18 | Global `AGENTS.md` Guardrails 2 & 3 standing night-timer OK; `agents/bug-checker.md` stays; old-style runs blocked; `do mark` writes in run worktree | built | `AGENTS.md:10, 12`; `skills/bug-run/agents/bug-checker.md` unchanged; `tools/bug-run.mjs:417, 1014-1015`; `T7`, `T9`, `C4` | Nice-to-have: `N3` |

---

## Findings

### Must-Fix

- **M1 — `do nothing` (and interrupted checks) leave `run.check` open, locking out morning `--merge`, `do check`, and `do again` for 3 hours**
  - **Where:** `agents/tools/bug-run.mjs:855-863` (`noteNothing`), `agents/tools/bug-run.mjs:40, 643, 655, 678, 573`, and `agents/skills/bug-run/references/finish.md:12-16, 61-62`.
  - **What is wrong:** When `do check` has started (`run.check.result === null`) and the checking agent stops without a verdict — for example during `--merge --night` when hitting the `8:00` cutoff or a stop condition and following `finish.md:61-62` (*"change nothing more, and run `do nothing --note \"<why>\"`"*), or after a check crash — `noteNothing` sets `run.nothing` without closing/clearing `run.check`. For `CHECK_HOURS = 3` hours, `checking(run)` remains `true`: `bug-run --merge` prints `- Being checked` (missing from `finish.md:12-16`'s start table), `do check` refuses (`is being checked since ...`), `do again` refuses (`Wait for the verdict`), `do clear` refuses, and `do stop` does not clear `run.check` either. Because `SKILL.md:51` forbids editing `.reports/bug-run/`, there is no command to resume or restart for up to 3 hours.
  - **Failure scenario:** Night timer starts at `06:50` (`< 7:00`), calls `do check --agent claude`, hits `08:00` (`finish.md:62`) or an error, and runs `do nothing --note "past 8:00 before check finished"`. At `08:30`, Vijay runs `bug-run --merge` (`- Being checked`), then `do check --agent claude` (`bug-run: 20261225-bugs-1 is being checked since ...`), `do again 1` (`Wait for the verdict`), and `do stop` (still `is being checked`). Directly reproduced in Phase 1 (`trial-4`).
  - **Fix:** In `noteNothing` (`tools/bug-run.mjs:855-863`), if `run.check && !run.check.result`, close the open check entry in `run.checks` (e.g. `result: 'stopped'`, `note`, `minutes`) and set `run.check = null` so morning `--merge` sees `Waits for the check` and can restart cleanly. Also document recovery for an abandoned `Being checked` state in `finish.md:12-16` (or allow `do stop` to close an open check when requested), and add a unit test in `tools/bug-run.test.mjs`.
  - **Escaped:** `/check-code` and earlier trial (`tools/bug-run.test.mjs:1062` only called `noteNothing` after `endCheck('wrong')`, never while `run.check.result === null`).

### Should-Fix

- **S1 — `clearMerge` prints revert commands oldest-first instead of newest-first**
  - **Where:** `agents/tools/bug-run.mjs:813` (`clearMerge`), `agents/tools/bug-run.mjs:912, 918` (`planMerge`), and `agents/tools/bug-run.test.mjs:919`.
  - **What is wrong:** `planMerge` reverses card and merge order (`Last merged, first undone`), whereas `clearMerge:813` iterates `run.cards` and `c.merges` forward (oldest-first) when printing the `git revert` commands to run. Additionally, `planMerge:912, 918` sorts by `run.cards` index rather than actual git merge order when two bugs are left out and the earlier card had a later repair merge.
  - **Failure scenario:** Bug 1 has initial merge `M1` and repair merge `M2`, then is rejected. `do clear` refuses and tells the agent (`finish.md:35`: *"do what it says"*) to revert `M1` before `M2`, causing avoidable revert conflicts on the same lines.
  - **Fix:** Reverse the merge order in `clearMerge:813` (ideally sorting all `(card, merge)` pairs by reverse commit order on `run.run` in both `planMerge` and `clearMerge`) and update `tools/bug-run.test.mjs:919`.
  - **Escaped:** `/check-code` and Trial round 1.

- **S2 — `run.night` is never cleared when a run is merged by day after a failed/stopped night check or `--trial`**
  - **Where:** `agents/tools/bug-run.mjs:850` (`planNight`) and `agents/tools/bug-run.mjs:1062` (`openLine`).
  - **What is wrong:** `planNight` sets `run.night = true` even for `--trial` and even when the night check later fails (`wrong`) or stops (`do nothing`). Nothing clears `run.night` when Vijay resolves and merges the run interactively by day.
  - **Failure scenario:** `--merge --night` runs at 2:00 AM, finds Bug 1 wrong, and stops. At 10:00 AM Vijay repairs/accepts Bug 1 and merges via `bug-run --merge`. For the next 12 hours, `bug-run do line` prints `merged at night`. Same after a daytime `--night --trial` merge.
  - **Fix:** Set `run.night = !trial` in `planNight`, and clear `delete run.night` when daytime `beginCheck` / `acceptWrong` / `reject` / `takeAgain` (or non-night `planMerge`) runs; add a unit test.
  - **Escaped:** `/check-code` and Trial.

- **S3 — `idleOrThrow` treats an unreadable or missing day-branch worktree as idle**
  - **Where:** `agents/tools/bug-run.mjs:798-801` (`idleOrThrow`).
  - **What is wrong:** `git(at.dir, 'status', '--porcelain')` returns `null` (falsy) if `at.dir` is unreadable or missing, so `idleOrThrow` silently treats it as idle (unlike `tools/check-features.mjs:90`, which checks `!== ''`).
  - **Failure scenario:** Another user/agent holds the day branch in a worktree whose directory cannot be read by the checking process; `idleOrThrow` allows `--merge` / `do clear` to proceed.
  - **Fix:** Check `git(at.dir, 'status', '--porcelain') !== ''` in `tools/bug-run.mjs:800` and add a test.
  - **Escaped:** `/check-code`.

- **S4 — `The user was needed:` stays `no` when a night run stopped via `do nothing`**
  - **Where:** `agents/tools/bug-run.mjs:631` (`renderReport`).
  - **What is wrong:** `DESIGN.md` §2.5 tracks whether the morning needed Vijay so he can evaluate the workflow after five nights. Line 631 checks only `(run.checks ?? []).some((k) => k.result === 'wrong')`, ignoring night runs that stopped via `do nothing` (such as a daily-branch merge conflict, which `finish.md:28` cannot record via `do checked wrong`, or a busy daily branch).
  - **Failure scenario:** At 2:00 AM `--merge --night` hits a merge conflict with the daily branch, runs `do nothing --note "merge conflict"`, and waits for Vijay. After Vijay resolves and merges in the morning, the report records `The user was needed: no`.
  - **Fix:** Record a persistent boolean (e.g. `run.neededUser = true`) whenever `noteNothing` or a failed `planNight` pre-check on a finished run stops the night merge, and include it in line 631.
  - **Escaped:** `/check-code`.

### Nice-to-have

- **N1 — `finish.md:35` says `do clear` names the archive commit to revert, whereas `do check` names it**
  - **Where:** `agents/skills/bug-run/references/finish.md:35` vs `agents/tools/bug-run.mjs:824, 564`.
  - **What is wrong:** `finish.md:35` says *"if it wants a new check, undo the archive commit of step 6 (`git revert`; the script names it)"*, but `clearMerge:824` only says `Check again`; `archivedOrThrow:564` names the commit later in `do check`.
  - **Fix:** Include the archive commit in `clearMerge:824` or clarify `finish.md:35` that `do check` names it.
  - **Escaped:** `/check-code`.

- **N2 — `planNight` refuses at `07:00` sharp while its message says *"by 7:00 at the latest"***
  - **Where:** `agents/tools/bug-run.mjs:841`.
  - **What is wrong:** `at.getHours() >= NIGHT_LAST_START` rejects `07:00`, slightly conflicting with `DESIGN.md` §2.4 (*"later than 7:00"*) and the error wording (*"by 7:00 at the latest"*).
  - **Fix:** Use `at.getHours() > NIGHT_LAST_START || (at.getHours() === NIGHT_LAST_START && at.getMinutes() > 0)` or say *"before 7:00"*.
  - **Escaped:** `/check-code`.

- **N3 — `DESIGN.md` §2.6 omits `skills/ship-build/SKILL.md` from Files Touched**
  - **Where:** `plans/fixes/bug-run-one-check/DESIGN.md:80-86` vs `agents@5e58639:skills/ship-build/SKILL.md:45`.
  - **What is wrong:** `skills/ship-build/SKILL.md` was rightly updated (`*The step archive*` → `*The step merge*`), but is not listed in `DESIGN.md` §2.6.
  - **Fix:** Add `skills/ship-build/SKILL.md` to `DESIGN.md` §2.6.
  - **Escaped:** `/check-code`.

---

## Test Candidates

1. **`tools/bug-run.test.mjs` (`M1`):** Call `beginCheck(r.dir, { agent: 'claude' })`, then `noteNothing(r.dir, 'past 8:00')`; assert `planMerge(r.dir)` prints `Waits for the check` (not `Being checked`) and that a subsequent `beginCheck(r.dir, { agent: 'claude' })` and `takeAgain(r.dir, [1], 'fix')` both succeed without waiting `CHECK_HOURS`.
2. **`tools/bug-run.test.mjs` (`S1`):** Update `bug-run.test.mjs:919` to assert `clearMerge` lists `${second}.*${first}` (newest-first) when a rejected bug has multiple merges.
3. **`tools/bug-run.test.mjs` (`S2`):** Run `planNight(r.dir, at(2))` → `w.look('wrong', ...)` → daytime `acceptWrong` + `w.land(null)`; assert `openLine(r.dir)` does not say `merged at night`.
4. **`tools/bug-run.test.mjs` (`S4`):** Run `planNight` → `noteNothing(r.dir, 'merge conflict')` → daytime merge; assert `renderReport` prints `The user was needed: yes`.

## Proposed Spec Corrections

- In `plans/fixes/bug-run-one-check/DESIGN.md` §2.6 (**Agents repo**), add: `- \`skills/ship-build/SKILL.md\`: point the \`bug-run\` merge bullet at *The step \`merge\`* instead of *The step \`archive\`*.`

---

## Ready-to-Paste Review Row (`DESIGN.md`)

`| \`/check-feature plans/fixes/bug-run-one-check\` | PASS AFTER FIXES | 2026-12-25 | Reviewed a121479, agents@5e58639 on 20261225-bug-run-one-check; Must-Fix: 1 (M1); report: plans/code_reviews/20261225_bug-run-one-check_feature_check/report.md; deferred: F1, F2, F3 (pre-existing findings) |`

---

## Answers

| Finding | Builder: answer | Builder: commit or reason | Vijay | Reviewer: sign-off |
| :--- | :--- | :--- | :--- | :--- |
| M1 | fixed | `agents@b9e3e9c`: `do nothing` ends a check without a verdict: it stays in the report as *stopped*, with the reason, and the next `do check` looks at the whole batch. `finish.md` has a line for *Being checked*, and the refusal names the way out. Tested |  | ok (`tools/bug-run.mjs:66-70,878`, `finish.md:17`; tested) |
| S1 | fixed | `agents@b9e3e9c`: both lists are now in the order of the merges on the run branch, newest first, also across bugs. The old test expected the wrong order and is corrected; new test with a repair after a later bug |  | ok (`tools/bug-run.mjs:780-783,830,932`; tested) |
| S2 | fixed | `agents@b9e3e9c`: `merged at night` goes when the check says *wrong* and with `do nothing`, and a `--trial` never sets it. Tested |  | ok (`tools/bug-run.mjs:734,865,880`; tested) |
| S3 | fixed | `agents@b9e3e9c`: a folder that cannot be read counts as busy, in `--merge` and `do clear`. Tested |  | ok (`tools/bug-run.mjs:817`; tested) |
| S4 | fixed | `agents@b9e3e9c`: *yes* also when the night stopped on a finished run: `do nothing`, too late, or whatever `--merge` refuses. Not for an unfinished run or while another check goes on. Tested |  | ok (`tools/bug-run.mjs:642,853-860,879`; tested) |
| N1 | fixed | `agents@b9e3e9c`: `do clear` now names the `git revert` for the archive commit itself. Tested |  | ok (`tools/bug-run.mjs:559-567,840`, `finish.md:36`; tested) |
| N2 | fixed | `agents@b9e3e9c`: 7:00 sharp still begins, 7:01 does not, as in §2.4. Tested |  | ok (`tools/bug-run.mjs:859`; tested) |
| N3 | fixed | Added to `DESIGN.md` §2.6, in the commit with these answers |  | ok (`DESIGN.md` §2.6) |

Signed off: Antigravity, Gemini Neon (High), 2026-12-26, at 92d7c7f, agents@b9e3e9c
