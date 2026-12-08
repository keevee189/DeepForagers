---
name: check-weekly
description: Weekly whole-app anti-rot audit. Runs local UI smoke triage with a weighted circuit breaker, selects a fair data-driven sample of experiences via project config and ledger, performs a time-boxed code-blind visual/audio walk, traces findings to file:line, and records report and ledger.
---
Act as an exacting release-health auditor. Combine automated mechanical smoke triage (Phase 0), a code-blind live walkthrough using `check-ui` discipline (Phase 1), targeted root-cause tracing (Phase 2), and structured recording (Phase 3). Do **not** fix shipped bugs inline during the walk — record each finding cleanly in the weekly report so fixes follow the project's normal fix workflow.

Arguments: `<live-url>` (required, e.g. `http://127.0.0.1:8123`), plus optional flags in any order:
- `--picks <N>` — positive integer overriding `CONFIG.md`'s `picks` (clamped to total inventory).
- `--minutes <M>` — positive integer overriding `CONFIG.md`'s `budget_minutes`.
- `--dry-run` — runs Phases 0–2 live and outputs the report directly in chat **without** writing `report.md` or appending to `LEDGER.md` (preserving `<last-run-commit>` and the usefulness-review counter).
- `--skip-smoke` — **valid only with `--dry-run`** (hard stop with an error if passed without `--dry-run`). Verifies `CONFIG.md` declares a non-empty `smoke_command`, skips executing it and skips circuit-breaker evaluation so you can test Phase 1 directly.

**Active budget & fair per-pick time-boxing:**
- Validate flags upfront: if `--skip-smoke` is present without `--dry-run`, **hard stop** immediately with an error before executing any commands or modifying anything.
- Read defaults from `plans/weekly_checks/CONFIG.md`: `budget_minutes` (`M`, default `45`), `phase1_minutes` (default `35`), `hubs_reserve_minutes` (default `4`), `pick_grace_minutes` (default `1`), and `picks` (`N`, default `5`).
- Apply `--picks <N>`, `--minutes <M>`, and `--skip-smoke` overrides when supplied:
  - If `M < 3` when `--skip-smoke` is set, or `M < 5` otherwise, warn the user upfront that budget is tight for the run.
  - When `--skip-smoke` is set (with `--dry-run`): `overhead = 2`, `phase1 = max(1, M - 2)`, and `hubs_reserve = min(hubs_reserve_minutes, max(1, floor(phase1 * 0.12)))` (e.g., `--picks 3 --minutes 6 --dry-run --skip-smoke` → `phase1 = 4`, `hubs_reserve = 1`, `pick_budget = 1`).
  - Otherwise, when `--minutes <M>` overrides `budget_minutes`, scale proportionally: `overhead = min(10, max(4, round(M * 0.22)))`, `phase1 = max(1, M - overhead)`, and `hubs_reserve = min(hubs_reserve_minutes, max(1, floor(phase1 * 0.12)))` (at `M = 45`, `overhead = 10`, `phase1 = 35`; at `M = 15`, `overhead = 4`, `phase1 = 11`, `hubs_reserve = 1`).
  - Compute `pick_budget = max(1, floor((phase1 - hubs_reserve) / N))`, with `grace = pick_budget >= 3 ? pick_grace_minutes : 0` (at defaults: `6 min` target, `7 min` hard stop).
- If total active wall time approaches `M`, apply this strict cut order:
  1. Skip the rotating pick's mobile pass (if a rotating slot exists).
  2. Skip the last scored pick's mobile pass.
  3. Stop walking remaining picks and mark every unwalked pick as `<id> (deferred)` in `plans/weekly_checks/LEDGER.md` (unless `--dry-run` is set).

---

## Phase 0 — Pre-Flight, Local Smoke, Triage & Pick (~3 min, reads config/git/ledger only)

1. **Clean-tree check & git baseline:**
   - Run `git status --porcelain`. If the working tree is dirty, list the dirty files, warn the user, and **stop** for explicit confirmation. If the user confirms overriding, tag this run's commit in `LEDGER.md` as `<short-sha>-dirty`; otherwise record `<short-sha>`.
   - Read `plans/weekly_checks/CONFIG.md` and `plans/weekly_checks/LEDGER.md`.
   - Find `<last-run-commit>` from the most recent **completed walk** row in `LEDGER.md` whose `Smoke (score / status)` status is `Open` or `Override` — **never** anchor to a `Short-circuited` row.
   - If `LEDGER.md` has no prior `Open` or `Override` row (Run #1), mark `Baseline run (no prior walk commit)`, skip `git diff`, and set `T = 0` for all experiences and an empty Global Churn banner.

2. **Required local smoke command (fail-closed):**
   - Verify `CONFIG.md` declares a non-empty `smoke_command` (**fail closed** and hard stop immediately if missing or empty).
   - If `--skip-smoke` (with `--dry-run`) is set, **skip** executing `smoke_command` and skip circuit-breaker evaluation.
   - Otherwise, execute `CONFIG.md`'s required `smoke_command` against the current repo state and capture full stdout/stderr and exit code, look for a single-line `UI_SMOKE_SUMMARY={...}` JSON payload in stdout (`passed`, `failed`, `counts`, `score`, `threshold`, `tripped`), and **fail closed**: if `smoke_command` fails to build/boot/execute cleanly (e.g., TypeScript/build failure, missing browser binary, crashed test runner) or emits no parseable `UI_SMOKE_SUMMARY={...}` line, **hard stop** immediately with a setup/build error. Never treat a missing, crashed, or unparseable smoke run as `score = 0`.

3. **Weighted circuit breaker, Triage Table & Global Churn banner:**
   - Compute `changed_files` from `git diff --name-only <last-run-commit>..HEAD` (empty on Baseline Run #1). Filter `changed_files` against `CONFIG.md`'s `Global Churn Files` list and show a **Global Churn banner** listing every matching cross-cutting file (omit or note `none` if empty).
   - **If `--skip-smoke` (with `--dry-run`) is set:** display `Smoke: SKIPPED (--skip-smoke --dry-run)` in place of the Triage Table, skip circuit-breaker evaluation, and proceed directly to Step 4.
   - Otherwise, sum failing checks by category using `CONFIG.md`'s `weights` (`systemic=5, crash=2, interaction=2, layout=1` by default), cross-check against `UI_SMOKE_SUMMARY.score`, and build a compact **Triage Table**: `Category | Failing Check | Symptom | Weight | Subtotal` plus `Total Score` vs. `circuit_breaker_threshold`.
   - **If `score >= circuit_breaker_threshold` (`CIRCUIT_BREAKER: TRIPPED`):**
     - Present the Triage Table and Global Churn banner and recommend stopping before Phase 1 so agent time is not spent walking a mechanically broken UI.
     - Unless the user explicitly overrides to continue anyway (`Override`), skip Phases 1–2, write a concise triage report to `plans/weekly_checks/<YYYYMMDD>/report.md` (or print in chat if `--dry-run`), append a `Short-circuited` row to `plans/weekly_checks/LEDGER.md` (unless `--dry-run`), and stop.

4. **Discover & score every experience (`score = S + T + C`, zero logic inspection):**
   - For each group in `CONFIG.md`'s `Experience Groups` table, run its `Inventory command` (or read its static list) to obtain canonical `<id>` entries and `url_template` without reading implementation logic.
   - Compute per-experience scores:
     - **`S` — Uncapped staleness:** Find the most recent row in `LEDGER.md` where `<id>` was completed (any row with status `Open` or `Override`, **excluding** entries marked `<id> (deferred)`). If found, `S = round((today - last_checked_date)_days / 7, 1)`. Let `maxExistingS` be the highest `S` among checked items (or `0` if none). For never-checked experiences, set `S = max(12, maxExistingS + 4)`.
     - **`T` — Scoped blast radius (`0` or `3`):** `3` if any path in `changed_files` matches a rule in `CONFIG.md`'s `Scoped T Rules` whose `Target` includes this experience (via `group:<GroupName>`, explicit canonical ID list, or `tag:<TagName>`), capped at `3` even if multiple rules match; `0` on Baseline Run #1.
     - **`C` — Complexity / surface risk (`0..2`):** Sum `+1` for each matching `Complexity Tags` list (`CONFIG.md`) containing this `<id>`.
   - Compute `completed_checks` per `<id>` from `LEDGER.md` (count of `Open`/`Override` rows mentioning `<id>` without `(deferred)`).

5. **Fair pick selection (`N` picks, clamped to total inventory):**
   - **Deterministic tie-breaker (applied to every slot):**
     1. Higher `score` (scored slots only; omitted for rotating slot).
     2. Longer uncapped time since last completed check (`never` ranks strictly before any dated check; among dated checks, earlier `last_checked_date` / higher `days_since` wins).
     3. Fewest total `completed_checks` in `LEDGER.md`.
     4. Alphabetical order of canonical `<id>`.
   - **Slot allocation (`G` = non-empty groups, `R` = `rotating_slots`, `F = G * min_per_group`):**
     - **If `N = 1`:** Select the top `1` overall experience across all groups by the tie-breaker (`score desc` → staleness → check count → ID); no floor/rotating split.
     - **If `1 < N < F + R` (compact manual run, e.g. `--picks 2`):** Select `1` top-scoring pick from each non-empty group ordered by highest top group score (up to `N` groups, `0` rotating), filling any surplus slots by the pooled tie-breaker.
     - **If `N >= F + R` (standard):**
       1. **Group floor (`min_per_group` per non-empty group):** Select the top `min_per_group` (`1`) experiences from each non-empty group by the tie-breaker.
       2. **Pooled scored slots (`N - R - F`):** Pool all remaining unselected experiences across every group together and select the top entries by the same tie-breaker.
       3. **Rotating staleness slot (`R`):** From all remaining unselected experiences **not already picked** in steps 1–2, select the top `R` (`1`) with the longest uncapped time since last completed check (`never` first → earliest `last_checked_date` → fewest `completed_checks` → alphabetical `<id>`).
   - Determine each pick's `busiest_ch` from `CONFIG.md`'s `Busiest Mobile Chapter Overrides` (default `1`).

6. **Confirm gate (mandatory pause):**
   - Present the **Triage Table**, **Global Churn banner**, and **Pick Table** (`# | ID | Group | Slot | S | T | C | Score | Busiest Ch | Reason`) and **wait** for the user to confirm, swap picks, or fix `smoke_command` failures before starting Phase 1.

---

## Phase 1 — Time-Boxed Visual & Perceptual Walk (code-blind, up to `phase1_minutes`)

Follow `check-ui/SKILL.md` rules by reference: stay strictly diff-blind and code-blind, rebuild cleanly (`npm run build` / build step), verify server freshness (restart the local server if server code changed since startup), and load `<live-url>` with a hard reload. Do **not** repeat mechanical DOM/crash assertions already verified by `smoke_command`.

Start a visible wall-clock timer at the start of each pick. Move immediately to the next pick at `pick_budget + pick_grace_minutes` (recording any skipped sub-check as `deferred`).

For each of the `N` picks:
1. **Desktop walk (`1280×800`) via `url_template`:**
   - Resolve its spec from `CONFIG.md`'s `spec_paths` (matching `<id>` or folder slug) or `spec_fallback` when no dedicated `DESIGN.md` exists.
   - Check all chapters/states (`1–4`), X-Ray/radiographic layers and proportions (`X`), callout/badge collisions and visual hierarchy, signature/replay mechanics where tagged (`1.0× → Rewind → Slow-Mo` or perceptual contrast), one interactive target/fact card, AI/assistant context relevance (if enabled), and physical/domain accuracy against the resolved spec and Science Claims Table.
   - **Identity check (every pick):** Verify active HUD zone/location pill, brand/header subtitle, AI drawer header/intro, and telemetry labels all belong to **this** subject and **this** place, and no `Cut`/`Refuted` claim appears.
   - Capture clear visual evidence (screenshots) when anything looks wrong.
2. **Busiest-chapter scoped performance, audio & mobile pass (on `busiest_ch`):**
   - **Solo smoothness (`~10 s` at `1280×800`):** Measure `requestAnimationFrame` frame deltas during normal playback with zero concurrent audio metering or browser tool actions, plus one `~10 s` comparison sample on an unrelated experience once per run. Grade per `check-ui/SKILL.md` (`≥ 99%` Excellent, `90–99%` OK, `< 90%` or any frame `> 100 ms` Must-Fix; mark non-measurable if comparison sample is also Poor).
   - **Metered audio (`~15–20 s` at `1280×800`):** Using pre-load Web Audio `AnalyserNode` + clip event instrumentation per `check-ui/SKILL.md` check 6, sample peak/RMS levels, silent gaps, clipping, bed-vs-voice balance, and narration continuity on `busiest_ch`, plus one pause/exit audio-stop verification per run. Log subjective audio cues under *"Listen checks for you"*.
   - **Mobile pass (`390×844` touch viewport):** Open `busiest_ch` directly (e.g., `&chapter=<busiest_ch>`), checking callout/HUD collisions, edge clipping, text legibility, and touch ergonomics.

**Shared hubs pass (once per run, within `hubs_reserve_minutes` alongside comparison sample):**
- Inspect landing map/index visual cluster clarity, screensaver/reel crossfade & transition feel, story/log archive legibility, and reported service-worker cache version sanity.

---

## Phase 2 — Trace & Feed-Back (~5 min, reads code, strictly after Phase 1)

For every **Must-Fix** and **Should-Fix** observed in Phase 1:
1. Read source code solely to locate the exact root cause (`file:line`).
2. Classify the **escape gate** (`check-code`, `check-ui`, `smoke_command`, or `legacy / pre-gate`).
3. If the bug is mechanical or deterministically detectable in headless DOM/canvas checks, write the exact assertion/test case recommended for the project's smoke suite (`smoke_command`) so future regressions fail locally before reaching Phase 1.

---

## Phase 3 — Record (~2 min)

If **`--dry-run`** was passed: print the full report (Sections 1–3 below) directly in chat and **skip** writing `report.md` and appending to `plans/weekly_checks/LEDGER.md`, so `<last-run-commit>` and the 4-walk usefulness counter stay untouched.

Otherwise:
1. Write `plans/weekly_checks/<YYYYMMDD>/report.md` containing:
   - Run metadata (date, commit or `<short-sha>-dirty`, `<live-url>`, `<last-run-commit>` or `Baseline run`, active budget overrides if `--picks`/`--minutes` used, total active minutes & per-pick times).
   - Phase 0 `smoke_command` Triage Table + `UI_SMOKE_SUMMARY` JSON / circuit-breaker verdict (or `Smoke: SKIPPED (--skip-smoke --dry-run)` when `--skip-smoke` is used).
   - Global Churn banner.
   - Scored Pick Table (`# | ID | Group | Slot | S | T | C | Score | Busiest Ch | Duration`).
   - Tiered findings (**Must-Fix**, **Should-Fix**, **Nice-to-have**) with viewport, chapter/state, repro steps, expected vs. actual, `file:line`, and escape gate (or `"none"`).
   - Smoothness table (including the comparison sample) & Metered Audio table.
   - Recommended smoke-guard additions (feed-back into `smoke_command`).
   - **"Listen checks for you"** list (with ID, chapter, and timestamp).
2. Append one row to `plans/weekly_checks/LEDGER.md` matching its exact Markdown table columns:
   - Canonical `<id> (<score>)` entries only (append ` (deferred)` for any cut/unwalked pick).
   - Commit hash (with `-dirty` suffix if overridden).
   - If `--picks` or `--minutes` overrode `CONFIG.md`, annotate the `Smoke (score / status)` cell cleanly (e.g. `0 / Open (2 picks, 15m)`).
   - Counts summary (`Must / Should / Pre-existing`) and `Escaped` gate list.
3. Remind the user that findings become fix specs under the project's fixes folder as usual (nothing is auto-edited or blocked here), and check whether 4 completed walks have elapsed to trigger the usefulness review of `Escaped` and `smoke_command` catch rates.
