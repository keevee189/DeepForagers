# Feature Check: `project-summary-skill`

- **Date:** 2026-12-22
- **Spec:** `plans/fixes/project-summary-skill/DESIGN.md` (`DeepForagers` `20261222@570b5e9`)
- **Code:** `/data/agent-home/agents` (`main@e2eb0d7`; commits `b68a68e`, `1452348`, `84d9bc8`, `54d3072`, `d3f0411`, `e2eb0d7`)
- **Reviewer:** Antigravity (Claude built)
- **Verdict:** **PASS** (0 Must-Fix; 3 Should-Fix; 1 Nice-to-have; 0 Blocked)

## Test & Check Status Summary

| ID | Test / Check | Req | Status | Evidence / Notes |
| :--- | :--- | :--- | :--- | :--- |
| T1 | `node --test tools/project-summary.test.mjs` in `agents` | R13 | PASS | 83/83 passed (9 suites, 0 failed), 10.16 s |
| T2 | Run `/project-summary` once for real per `SKILL.md` | R1, R11, R12 | PASS | `2.64 s` (< 5 s); saved `.reports/project-summary/20261222.md` is 65 lines (≤ 120) with all 3 model parts |
| T3 | Hand-audit Sections 1–10 against live repo | R3–R8, R10, R11 | PASS | All 12 open specs (2 features, 6 fixes, 4 tools), 19 open micros (4/11/2/1/1), 17 Exploring, 25 shipped (4 features, 2 fixes, 1 tool, 18 micros), gate, weekly (15d), branches & worktrees match ground truth 100% |
| T4 | Validate failure patterns & micro assessment | R6, R9 | PASS | 3 patterns citing 5, 3, and 5 exact IDs from `--json` findings (all ≥ 2); micro assessment cites only report counts/ages (18 shipped, 19 open, 11 triage oldest 3d, 4 ready) |
| T5 | `git status --porcelain` unchanged after `--save` | R1, R12 | PASS | Empty `git status --porcelain` before and after; only gitignored `.reports/project-summary/20261222.md` written |
| T6 | `--repo /data/agent-home/DeepForagers/.claude/worktrees/tools-build-track` | R1, R2 | PASS | Worktree on `20261222-tools-build-track`; report read day branch `20261222` with mismatch `Note:`; zero `/tmp` leftovers and empty worktree `git status` |
| C1 | Code trace of `tools/project-summary.mjs` | R1–R11 | PASS | Traced lines 1–755; `(Should-Fix: S1 check-feature in bucketSpec, S2 shipped Suitability+Tooling precedence, S3 stale header comment)` |
| C2 | Test audit of `tools/project-summary.test.mjs` | R13 | PASS | Traced lines 1–460; all §6 cases and traps asserted; `(Nice-to-have: N1 linked-worktree fixture)` |
| C3 | Skill, `AGENTS.md`, `.gitignore`, `FIX_TEMPLATE.md` & `DESIGN.md` trace | R12, Drift | PASS | `SKILL.md`, `AGENTS.md`, `.gitignore`, `FIX_TEMPLATE.md`, `775` perms verified; `(Should-Fix: S3 stale DESIGN.md lines)` |
| C4 | Shared-code side effects & unrequested behavior | Drift | PASS | Reuses `inspectBatch`/`listCandidates` from `check-batch.mjs` cleanly; `FIX_TEMPLATE.md` Track addition harmless; no later commits touched footprint |

## Brief & Pre-flight
- **Scope:** CLI tool + skill (no UI; server, browser, and viewport steps skipped).
- **Pre-flight:** `DeepForagers` (`20261222@570b5e9`) clean. `agents` (`main@e2eb0d7`) had 58 mode-only changes (`100644 => 100755`, 0 content diffs, none on footprint files); user confirmed proceeding.
- **Post-spec decisions (`(chat)` from `DESIGN.md` Decision Log):** `started on <branch>`, episode `1a`/`1b` = Exploring until `1c`, `"Carded from …"` fallback source, "This week" `Already listed under Last day` count, shorter progress sections, unfinished-goals review in `SKILL.md`, fixed-size micros block (§3.9), separate `Tools and process` section via `Track:`, and always reading the day branch via temp copy when on another branch.

## Footprint & Later Commits
- **Named in `DESIGN.md` §2 (5 files):** `agents`: `tools/project-summary.mjs`, `tools/project-summary.test.mjs`, `skills/project-summary/SKILL.md`, `AGENTS.md`; `DeepForagers`: `.gitignore`.
- **Changed by feature commits:**
  - `agents` (`b68a68e`, `1452348`, `84d9bc8`, `54d3072`, `d3f0411`, `e2eb0d7`): 4/4 files named in §2.
  - `DeepForagers` (`d582872`..`5582306`): `.gitignore`, `plans/fixes/project-summary-skill/DESIGN.md`, and `plans/fixes/FIX_TEMPLATE.md` (`cf283e2`, not listed in §2 — recorded in S3).
- **Later commits touching footprint:** None in either repo.

## Quoted Patterns & Micro Assessment (from T2 / T4 run)
**Micro assessment:**
> - Assessment: Moving well (18 shipped in the last day), with 19 open mostly queued in triage (11, oldest 3d) and 4 ready to batch via /build-batch.

**Failure patterns (all 13 cited IDs verified verbatim in `--json` findings list of 85 items):**
> - HUD, popover, and telemetry overlays keep colliding on phone and landscape viewports — gannet-landscape-telemetry-overlap, manta-lens-mobile-telemetry-overlap, depth-preview-card-coverage, parental-gate-popover-overlap, atlas-marker-badge-overlap · found by check-ui, check-feature → add landscape/mobile HUD collision checks to smoke UI tests and resolve the open overlap cards.
> - Voice mode start, cancel, and exit leave stale HUD elements or out-of-sync story text — chapter-toast-instant-hide-on-voice, voice-off-card-clear-on-cancel, live-captions-voice-exit-sync · found by check-feature, check-code → centralize voice-lifecycle UI cleanup/sync and batch the ready cards.
> - Edge-case and state-path tests are missing or vacuous, letting regressions slip past review — voice-mock-budget-unit-test, live-captions-edge-unit-tests, deep-sea-stories-2.5d-rollout:S3, kame-experience:S6, atlas-arrow-navigation:S3 · found by check-feature, check-code, micro run → require a failing-first assertion check before approving test cards and specs.

## Requirement Trace (`R1–R13`)

| R# | Requirement (short) | Status | Evidence | Note |
| :--- | :--- | :--- | :--- | :--- |
| R1 | CLI flags, `--save` gitignore guard, 14-file prune, `chmod ug+rwx`, read-only | built | `tools/project-summary.mjs:713-755`, T2, T5, `ls -la` (`775`) | Atomic write via `.tmp<pid>` + rename |
| R2 | Always read day branch (temp copy when on other branch, cleaned up) | built | `tools/project-summary.mjs:538-563,695-697`, T6 | Linked worktree tested live; zero `/tmp` leaks |
| R3 | Sources & `check-batch.mjs` reuse (`inspectBatch`, `listCandidates`) | built | `tools/project-summary.mjs:13,249,571`, `check-batch.mjs:208-229` | `inspectBatch` reads daily/batch refs directly via `git show` |
| R4 | Spec/review/verdict/age/tool/`started on` parsing & traps | built | `tools/project-summary.mjs:97-166,232-260`, T3 | `google-sign-in` age 1d (2026-12-21 sign-off row) confirmed accurate |
| R5 | Open-spec 12-row bucketing (§3.3) | built | `tools/project-summary.mjs:172-195`, T1, T3 | S1: ignores `/check-feature` row in `bucketSpec` |
| R6 | Micro 9-row bucketing & fixed-size §3.9 block | built | `tools/project-summary.mjs:198-213,633-651`, T3, T4 | 4+11+2+1+1 = 19 exact |
| R7 | Batch, merge gate & weekly check (§3.5) | built | `tools/project-summary.mjs:292-326,601-618`, T1, T3 | Gate uses `rev-list --full-history <sha>..<day> -- . :(exclude)plans/merge_gates.md` |
| R8 | Progress sections (§3.6): Last day / This week, Fixes/Tools/Micros | built | `tools/project-summary.mjs:329-356,580-596,654-662`, T3 | S2: `Suitability:` checked before `isTooling` on archived specs |
| R9 | Failure findings (§3.7): 14d sources, dedup, model patterns | built | `tools/project-summary.mjs:379-534`, T1, T4 | All 13 pattern IDs verified in `--json` output |
| R10 | Weekly goals (§3.8) + unfinished-goals conversation | built | `tools/project-summary.mjs:358-375`, `skills/project-summary/SKILL.md:34-48` | `No goals set` verified live |
| R11 | Report layout, §1 order & 120-line budget trimming | built | `tools/project-summary.mjs:603-711`, T1, T2 | `budget = 120 - 10 + 3 = 113` pre-replacement; live report 65 lines |
| R12 | `SKILL.md`, `AGENTS.md`, DeepForagers `.gitignore` | built | `skills/project-summary/SKILL.md:1-48`, `AGENTS.md:34`, `.gitignore:18` | S3: stale wording in `DESIGN.md` and `project-summary.mjs:5` |
| R13 | Fixture tests covering §6 & `< 5 s` runtime | built | `tools/project-summary.test.mjs:1-460`, T1 (83/83), T2 (2.64 s) | N1: add linked-worktree fixture |

## Findings

### Must-Fix
none

### Should-Fix
- **S1 — `bucketSpec` ignores `/check-feature` review rows.**
  - *Where:* `/data/agent-home/agents/tools/project-summary.mjs:173-178` (vs `:134`).
  - *What is wrong:* `parseDoc` parses `/check-feature` rows into `doc.reviews`, but `bucketSpec` checks only `latest(doc.reviews, /^check-(code|fixes)$/)` for the code-review slot.
  - *Failure scenario:* `plans/fixes/project-summary-skill/DESIGN.md` replaces `/check-code` with `/check-feature`. After this review row is added (`PASS`, or if it were `FAIL`/`PASS AFTER FIXES`), `bucketSpec` will keep reporting `project-summary-skill — in review` instead of `[archive]` (or `needs fixes`).
  - *Fix:* Let `code` fall back to `latest(doc.reviews, /^check-feature$/)` when `/check-code` and `/check-fixes` have no verdict, and include `check-feature` in `bad`.
  - *Escaped:* `tools/project-summary.test.mjs` (no test for a spec reviewed via `/check-feature`).
- **S2 — `shippedItems` checks `Suitability:` before `Track: Tooling`.**
  - *Where:* `/data/agent-home/agents/tools/project-summary.mjs:345-346`.
  - *What is wrong:* Any archived spec containing a `Suitability:` line is classified as `micro` before `groupOf(tree, text)` checks `Track: Tooling`.
  - *Failure scenario:* `plans/fixes/micro-size-check/DESIGN.md` (currently open in Section 6 `Tools and process`, explicitly noting *"not a micro"* on its `Suitability:` line) and `plans/fixes/shipped/lifecycle-polish/DESIGN.md` both have `Suitability:` and `Track: Tooling`. When `micro-size-check` ships to `plans/fixes/shipped/`, Sections 8–9 will count it under `Micros:` instead of `Tools:`.
  - *Fix:* Only classify an archived `DESIGN.md` as `micro` when it has `Suitability:` and is not a non-micro tooling spec (e.g., check `# Micro-Spec:` / `## Budget` or prefer `isTooling(text)` when not titled `# Micro-Spec:`).
  - *Escaped:* `tools/project-summary.test.mjs` (tooling test checks open micro with `Track:`, not archived tooling spec with `Suitability:`).
- **S3 — Stale spec & header comment wording after post-approval revisions.**
  - *Where:* `plans/fixes/project-summary-skill/DESIGN.md:59,64,131`, `DESIGN.md` §2 Files table, and `/data/agent-home/agents/tools/project-summary.mjs:5`.
  - *What is wrong:* `DESIGN.md:131` still says *"because plans are read from the current checkout"* (contradicting §3.1 and Decision Log *"always reads the day branch"*); `DESIGN.md:59,64` and `tools/project-summary.mjs:5` still say *"two parts"* instead of three (micro assessment, failure patterns, suggested focus); §2 Files table omits `plans/fixes/FIX_TEMPLATE.md` (modified in `cf283e2`).
  - *Fix:* Update those lines to match the shipped behavior.
  - *Escaped:* Follow-up `docs(project-summary-skill)` commits (`54d3072`, `d3f0411`, `e2eb0d7`).

### Nice-to-have
- **N1 — Linked-worktree fixture test:** `tools/project-summary.test.mjs:251-268` tests reading the day branch from another branch in the same repo, not from a `git worktree add` linked worktree (which exercises `--git-common-dir` in `copyOfBranch` at `tools/project-summary.mjs:540`). Verified live in T6.

## Test Candidates
1. `tools/project-summary.test.mjs` — `open specs (§3.3)`: spec with `/check-code` pending, `/check-feature` `PASS` (and `FAIL`), and `/check-ui` `N/A` buckets as `you: archive` (and `agents: fix`), asserting S1.
2. `tools/project-summary.test.mjs` — `tools and process (§3.2)`: archived `plans/fixes/shipped/<id>/DESIGN.md` with both `Track: Tooling` and `Suitability: needs bigger model` (non-micro) counts under `Tools`, not `Micros`, asserting S2.
3. `tools/project-summary.test.mjs` — `batch, gate, weekly (§3.5)`: `collect({ repoDir: linkedWorktree })` via `git worktree add` on another branch reads the day branch and leaves zero `/tmp` entries, asserting N1.

## Proposed Spec Corrections (for `plans/fixes/project-summary-skill/DESIGN.md`)
- **§2 Files table:** Add row `| DeepForagers | plans/fixes/FIX_TEMPLATE.md | Add Process / Tooling to the Track line |`.
- **§2 line 59:** Change *"Run, print, add patterns and focus, stop."* → *"Run, print, add micro assessment, failure patterns and focus, stop."*
- **§2 line 64:** Change *"adds its two parts"* → *"adds its three parts"*.
- **§3.5 line 131:** Change *"If the current branch differs, say so in the header, because plans are read from the current checkout."* → *"If the current branch differs, say so in the header and note that plans are read from the day branch."*

## Ready-to-Paste Review Row (`plans/fixes/project-summary-skill/DESIGN.md`)
| `/check-feature plans/fixes/project-summary-skill` | PASS | 2026-12-22 | Reviewed `570b5e9` on `20261222` and `agents@e2eb0d7` on `main`; Must-Fix: 0; report: `plans/code_reviews/20261222_project-summary-skill_feature_check/report.md`; deferred: S1 (`/check-feature` in `bucketSpec`), S2 (shipped `Suitability:` + `Track: Tooling`), S3 (stale wording in `DESIGN.md` & header comment), N1 (linked-worktree test) |
