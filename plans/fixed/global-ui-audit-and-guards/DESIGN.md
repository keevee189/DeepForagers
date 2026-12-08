# Fix Spec: Weekly Whole-App Check (`global-ui-audit-and-guards`)

> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` with `Status: Exploring`. Do not modify production code until signed off (*"Fix spec approved"*). Keep in `plans/fixes/<id>/` after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixed/<id>/`).
>
> The folder id is kept from Antigravity's first draft (b41a24b) so existing links still work. The scope covers the global `check-weekly` skill, `plans/weekly_checks/` config/ledger, and a small `check-ui` identity tightening. The automated mechanical UI smoke suite lives in [`ui-smoke-guard`](../../fixed/ui-smoke-guard/DESIGN.md); in-repo text/cache guards moved elsewhere (see §2.4).
>
> **Prerequisite:** [`ui-smoke-guard`](../../fixed/ui-smoke-guard/DESIGN.md) — **implemented & archived** (`2026-12-07`, `358488b` / `93063f4`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Approved | 2026-12-07 | First draft by Antigravity from [claude_review.md](../../code_reviews/20261206/claude_review.md); reworked by Claude after ideation with Vijay; signed off (*"fix spec approved"*) |
| Revisit | Updated | 2026-12-07 | Reworked with Vijay: moved to `plans/weekly_checks/`, 45-min ceiling, Phase 0 `npm run test:ui` triage + weighted circuit breaker, generic `S + T + C` scoring, dropped duplicate "new this week" walks |
| Revisit (2) | Updated | 2026-12-07 | Settled 6 refinements with Vijay: `ui-smoke-guard` prerequisite + required fail-closed `smoke_command` + two-beat Phase 2 smoke-test habit; scoped `T` + Global Churn banner; uncapped `S` + `min 1/group + 2 pooled + 1 rotating` fairness + tie-breakers/ledger rules; concrete `CONFIG.md` schema & spec lookup; clean-tree pre-flight + per-pick time-boxing + busiest-chapter audio/smoothness scoping; canonical `/home/antigravity_users/agents/skills/` path & user-neutral `SKILL.md` |
| Implemented | Complete | 2026-12-07 | Commit (`fix(global-ui-audit-and-guards): implemented`): `b634aae` |
| Archived | Archived | 2026-12-08 | User approved archival ("yes please."); moved to plans/fixed/global-ui-audit-and-guards/ |

- **Track:** `Neither A nor B — process, skill, and config only (no shipped app code changes; both track checklists N/A)`
- **Governing standards:** none changed. The weekly walk *checks* all of `rules/standards/*.md` on screen, through `check-ui`'s checklist.

### Decision Log
| Date | Decision | Rejected alternatives | Why |
| :--- | :--- | :--- | :--- |
| 2026-12-06 | Run the whole-app check **once a week** | Every feature gate; daily | Per-feature gates already run every day; a weekly cadence catches slow cross-cutting rot. |
| 2026-12-06 | Run it **manually** for now; automate only once it has proven useful | Scheduled from day one | Vijay: *"until we reach some kind of understanding of the utility of this task, i want to run in manually"*. |
| 2026-12-06 | Keep a **ledger** of past runs, so each pick weighs time since an experience was last checked, and rarely seen ones come up too | Picking without history | Vijay: *"maintain a record of what episodes were tested in the past … also test the ones that are not so common, purely based on data"*. |
| 2026-12-06 | The candidate-picking step is **part of the skill's definition**, run at the start of every weekly check | Picking by hand each week | Vijay: *"this whole thing should be added to the definition of that skill"*. |
| 2026-12-06 | A **new global skill `check-weekly`**, not a `--sweep` mode on `check-ui` | `check-ui --sweep`; `check-global-ui` | Picking candidates and tracing findings to `file:line` both need to read code, and `check-ui` is strictly code-blind. The walk itself stays code-blind (Phase 1). |
| 2026-12-06 | Wrong-species and wrong-place **text** is caught by a test at every build ([runtime-text-guard](../../fixed/runtime-text-guard/DESIGN.md)), not by the weekly walk | Relying on the weekly walk | A test catches it the day it's introduced. The walk is for what a test can't see. |
| 2026-12-07 | Store config, ledger, and reports under **`plans/weekly_checks/`** | Nesting under `plans/code_reviews/weekly/` | These are live-app anti-rot audits, not ad-hoc code reviews; keeps `plans/code_reviews/` clean for deep dives like Dec 6. |
| 2026-12-07 | Raise active budget ceiling from **30 min to 45 min** | Keeping 30 min | Gives comfortable headroom for busiest-chapter mobile passes and the rotating pick without routine cuts, while `test:ui` keeps actual LLM token spend low. |
| 2026-12-07 | Run local **`npm run test:ui`** + quick triage in **Phase 0**, with a **weighted category circuit breaker** (`systemic: 5`, `crash: 2`, `interaction: 2`, `layout: 1`; trip at `score ≥ 5`) | Running full 45-min agent walk unconditionally | Offloads mechanical UI checks to local CPU (0 LLM tokens); if mechanical rot already trips the threshold, Phase 1 short-circuits immediately so agent quota isn't wasted walking a broken UI. |
| 2026-12-07 | **Drop "new this week"** full walks from `check-weekly` and replace DeepForagers-specific `2·E + S + T` grep counts with generic **`score = S + T + C`** + 1 rotating slot | Duplicating `/check-ui` walks; grepping `ts/simEngine.ts` + maintaining a 32-row habitat table | New features already passed `/check-ui` and `/check-ui --merge`; `runtime-text-guard` already catches text fallbacks. `S + T + C` focuses weekly eyes on older, complex, shared-code-exposed experiences without any species logic in the global skill. |
| 2026-12-07 | Build **`ui-smoke-guard` first** as an explicit prerequisite; require **`smoke_command`** in every repo using `/check-weekly` (pure CLI `UI_SMOKE_SUMMARY={...}`, **fail-closed** hard stop on missing/unparseable summary); adopt a **two-beat Phase 2 smoke-test habit** | Optional `smoke_command: none` fallback; writing all smoke tests only after `/check-ui` | Guarantees real end-to-end verification and ensures every UI project maintains at least a bootstrap smoke guard; contract/bootstrap tests go before the checkpoint commit (for `/check-code`) and newly discovered mechanical bugs/fragile flows are added during/after `/check-ui`. |
| 2026-12-07 | Replace global boolean `T` with **scoped `T`** (`+3` capped at 3 only for experiences matched by group/sub-group/tag rules in `CONFIG.md`) plus a **Global Churn banner** for cross-cutting shell/routing/audio/SW files | Flat `+3` to all candidates when any shared file changes; dropping `T` | A flat `+3` adds a constant to every candidate and cancels out; scoped rules pull the exact affected group or renderer bucket to the top while keeping global shell churn visible in the banner. |
| 2026-12-07 | **Uncap `S`** (`weeks_since_last_checked`; `never = max(12, max(existing S) + 4)`), switch slots from `2+2+1` to **`min 1 per group` + `2 pooled by score` + `1 rotating`**, add deterministic tie-breakers, anchor `<last-run-commit>` to completed walks, and use canonical IDs + `(deferred)` ledger markers | Capping `S` at 4; fixed `2+2+1` group split | Capping `S` at 4 lets `C = 2` experiences jump ahead again after 4 weeks and permanently starves `C = 0` episodes; fixed `2+2` over-samples 8 Heroes 3× vs. 24 Deep Stories. Uncapped `S` + pooled slots guarantee equal opportunity over time and auto-flex on churn. |
| 2026-12-07 | Keep existing `plans/IMPLEMENTED_EPISODES/` folder names and 10 legacy experiences untouched; bridge discovery, routes, and specs via **`CONFIG.md`** (`inventory_command`, `url_template`, `spec_lookup`, `spec_fallback: REQUIREMENTS.md`) | Renaming archived folders or backfilling 10 legacy `DESIGN.md` files | Renaming archived folders breaks `AGENTS.md` exemplar pins and `tests/standards-sync.test.ts` legacy allowlists for zero user gain; `REQUIREMENTS.md` already serves as the shipped baseline for legacy items. |
| 2026-12-07 | Add Phase 0 **clean-tree pre-flight** (`git status --porcelain`) + live-server freshness check; scope per-pick solo smoothness (`~10 s`) + metered audio (`~15–20 s` + pause/exit stop) to the **busiest chapter**; enforce **fair per-pick time-boxing** (`pick_budget = floor((phase1_budget - hubs_reserve) / N)` ± 1 min grace → 6 min target / 7 min hard stop) | Full 4-chapter audio playback on all 5 picks; unbounded per-pick walk | Trial runs showed concurrent smoothness+audio causes false `> 100 ms` stalls and full 4-chapter audio exceeds the 45-min ceiling; per-pick time-boxing ensures Pick #1 never starves Picks #4–#5. |
| 2026-12-07 | Use canonical shared skill path **`/home/antigravity_users/agents/skills/check-weekly/SKILL.md`** and keep the global `SKILL.md` user-neutral (*"the user"*) | `~/.claude/skills/...` path; hardcoding a user's name in the global skill | Matches `AGENTS.md` and `review-skills-rename` (shared by both Claude and Antigravity). |
| 2026-12-07 | Add optional `--picks <N>`, `--minutes <M>`, and `--dry-run` overrides to `/check-weekly` (with small-`N` slot fallback and proportional budget scaling) | Requiring fixed `5` picks / `45` min edits in `CONFIG.md` for spot runs; writing test runs to `LEDGER.md` | Lets the user invoke quick spot-checks or test runs manually while preserving `<last-run-commit>` and the 4-walk usefulness baseline when `--dry-run` is set. |
| 2026-12-07 | Add `--skip-smoke` (`--dry-run` only) to `/check-weekly` | Allowing `--skip-smoke` on recorded weekly runs | Lets the user skip the ~37–60 s `smoke_command` during dry-run Phase 1 testing (`overhead = 2`, `M < 3` tight-budget warning, `phase1 = max(1, M - 2)`), while keeping real `LEDGER.md` runs strictly fail-closed. |

## 1. Problem & Root Cause
The Dec 5–6 adversarial review ([claude_review.md](../../code_reviews/20261206/claude_review.md)) exposed regressions that slipped past per-feature `/check-code` and `/check-ui`: shared-code leaks into older experiences, visual physics mistakes (hovering dolphin, over-deep water), oversized X-Ray organs, label overlaps in busy chapters/mobile, frame-rate drops, and stale service-worker caches.

In-repo guards (`runtime-text-guard`, `known-text-leaks`, `Record<RareEpisodeId, ...>`, and [`ui-smoke-guard`](../../fixed/ui-smoke-guard/DESIGN.md)) close the deterministic text and mechanical UI gaps on every build/merge. What remains is **perceptual and visual/audio rot** across older experiences and shared hubs — things only an eye-and-ear walk catches — plus an economical weekly funnel that checks mechanical health locally first before spending 45 minutes of agent budget.

## 2. Proposed Fix & Files Touched

### 2.1 New global skill `check-weekly`
Lives only in the shared skills folder (`/home/antigravity_users/agents/skills/check-weekly/SKILL.md`, the `keevee189/agents` repo — never copied into this repo). The global `SKILL.md` stays project-agnostic and user-neutral (referring to *"the user"* rather than a specific person): every project-specific path, weight, inventory command, route template, and surface tag lives in the repo's `CONFIG.md` (§2.2).

**Invocation:** `/check-weekly <live-url> [--picks <N>] [--minutes <M>] [--dry-run [--skip-smoke]]`. Run manually once a week on the day branch, after merges (`--picks` and `--minutes` override `CONFIG.md` for quick spot-checks with proportional Phase 1/hubs scaling and small-`N` fallback: `1` = top scored, `2` = `1` per group; `--dry-run` skips writing `report.md` and `LEDGER.md`; `--skip-smoke` is valid only with `--dry-run` and skips executing `smoke_command` + circuit-breaker evaluation using `overhead = 2`).

**Budget:** **≤ 45 minutes** outer ceiling of active running (`~3 min` Phase 0 + `~35 min` Phase 1 + `~5 min` Phase 2 + `~2 min` Phase 3; typically ~25–35 min when `smoke_command` is clean, ~2–3 min if short-circuited).
- **Fair per-pick time-boxing (Phase 1):** `pick_budget = floor((phase1_budget - hubs_reserve) / N)` with `+1 min` grace (`6 min` target, `7 min` hard stop for DeepForagers' `35 min` Phase 1, `4 min` hubs/comparison reserve, `N = 5`). Start a clock at the beginning of each pick; at the hard stop, record any unchecked sub-item and move immediately to the next pick so earlier picks never starve later ones.
- **Outer 45-min cut order:** If total active time approaches 45 minutes despite per-pick caps, cut in this order: the rotating slot's mobile pass, then the last Deep Story's mobile pass, then stop and mark any unwalked picks as `id (deferred)` in `LEDGER.md`.

```mermaid
flowchart LR
  P0["Phase 0 · Clean-tree, Smoke, Triage & Pick<br/>~3 min · local test:ui + scores"] --> CB{"Circuit breaker<br/>score >= 5?"}
  CB -- "Yes (Tripped)" --> SC["Short-circuit Phase 1<br/>Write triage report + ledger<br/>(unless user overrides)"]
  CB -- "No (Open)" --> C{"User confirms<br/>or swaps picks"}
  C --> P1["Phase 1 · Time-boxed Visual Walk<br/>up to ~35 min · code-blind"]
  P1 --> P2["Phase 2 · Trace & Feed-Back<br/>~5 min · reads code"]
  P2 --> P3["Phase 3 · Record<br/>~2 min · report + ledger"]
```

**Phase 0 — Pre-flight, Local Smoke, Triage & Pick (part of the skill, every run)**
1. **Pre-flight & baseline:**
   - Run `git status --porcelain`. If the tree is dirty, warn the user and wait for explicit confirmation before proceeding (if overridden, tag the ledger commit `<short-sha>-dirty`).
   - Read `CONFIG.md` (§2.2) and `LEDGER.md` (§2.3). Record `HEAD` and `<last-run-commit>` from the last **completed walk** (`Open` or `Override` — never a `Short-circuited` row).
   - If `LEDGER.md` has no completed walk yet (Run #1), mark `Baseline run (no prior walk commit)` and skip `git diff`.
2. **Required local smoke command (fail-closed):**
   - Execute `CONFIG.md`'s required `smoke_command` (`npm run test:ui` here; any stack works as long as CLI stdout emits one `UI_SMOKE_SUMMARY={...}` JSON line).
   - If `smoke_command` is missing/unconfigured, fails to execute (build error, missing Playwright/Chromium binary, runtime error), or emits no parseable `UI_SMOKE_SUMMARY`, **hard stop** with a setup/build error — never treat a missing or broken smoke run as `score = 0`.
3. **Weighted Circuit Breaker, Triage & Global Churn Banner:**
   - Sum failing checks using `CONFIG.md`'s category weights (`systemic: 5`, `crash: 2`, `interaction: 2`, `layout: 1`) and show a compact **Triage Table** (category, failing test, symptom, weight, total score vs. threshold `5`).
   - Display a **Global Churn banner** listing any `global_churn_files` touched in `git diff --name-only <last-run-commit>..HEAD` (empty/omitted on Run #1).
   - **If `score ≥ threshold` (`CIRCUIT_BREAKER: TRIPPED`):** recommend stopping before Phase 1. Unless the user explicitly overrides to continue anyway, skip Phases 1–2, write the triage report to `plans/weekly_checks/<YYYYMMDD>/report.md`, append a `Short-circuited` row to `LEDGER.md`, and stop.
4. **Score every experience (`score = S + T + C`):**
   - Discover experience IDs per group via `CONFIG.md`'s `inventory_command` (or static list), without reading source logic:
   - **`S` — Uncapped staleness:** weeks since last completed check in `LEDGER.md` (`days / 7`, rounded to 1 decimal); for never-checked experiences, `S = max(12, max(existing S) + 4)`. (Excludes `(deferred)` entries.)
   - **`T` — Scoped blast radius (`0` or `3`):** `3` if `git diff --name-only <last-run-commit>..HEAD` touched any path matching a scoped rule in `CONFIG.md` whose target includes this experience (`group:<name>`, explicit ID list, or `tag:<name>`), capped at `3`; `0` on Run #1.
   - **`C` — Complexity / surface risk (`0–2`):** read from `CONFIG.md`'s surface tags (`+1` for `replay_or_zoom`; `+1` for `dense_xray_hud`).
5. **Fair pick selection (`5` picks):**
   - Reserve `min_per_group` (`1`) top-scoring experience from each non-empty group (`1 Hero`, `1 Deep Story`).
   - Fill the remaining scored slots (`picks - rotating_slots - sum(min_per_group)` = `2` here) with the highest-scoring remaining experiences across **all groups pooled together** (so pooled slots naturally allocate proportionally to pool sizes over time and flex toward whichever group/bucket had recent churn).
   - Reserve `rotating_slots` (`1`) for the remaining experience **not already picked** with the longest time since last check (`never` first).
   - **Deterministic tie-breaker (all slots):** `score desc` (scored slots only) → uncapped time since last check (`never` first) → fewest total completed checks → alphabetical canonical ID.
6. **Confirm gate:** show the Triage Table + Global Churn banner + Pick Table (`ID`, `Group`, `Slot`, `S`, `T`, `C`, `Score`, `Reason`) and **wait for the user to confirm, swap picks, or fix `test:ui` issues first**.

**Phase 1 — Time-Boxed Visual & Perceptual Walk (code-blind, up to ~35 min, follows `check-ui/SKILL.md` rules)**
Use `check-ui/SKILL.md` by reference (fresh build, hard reload on `<live-url>`, restarting the local server if server code such as `ts/server.ts` changed, 60 Hz smoothness with comparison sample, metered audio, report tiers) without repeating mechanical checks already verified by `npm run test:ui`. Enforce the per-pick time-box (`6 min` target / `7 min` hard stop). Focus agent eyes on what automated tests cannot judge:
- **Each of the 5 picks at `1280×800`:** open via `CONFIG.md`'s `url_template`, resolve its spec via `spec_lookup` (`spec_fallback` when no dedicated `DESIGN.md` exists), and check: chapters 1–4, `X` X-Ray organ/shell fit and proportions, label/callout/badge collisions, high-speed replay beats (`1.0× → Rewind → Slow-Mo` where applicable), one fact card, Gemini scene relevance (`G`), visual physics against its spec/Science Claims Table, and identity check.
- **Scoped smoothness & metered audio (busiest chapter per pick):**
  - `~10 s` **solo** rAF smoothness sample on the pick's `busiest_ch` (no concurrent audio metering or tool actions, plus 1 comparison sample on an unrelated experience).
  - `~15–20 s` metered audio sample on the pick's `busiest_ch` (checking silence gaps, clipping, bed vs. voice, narration start/stop, plus 1 pause/exit audio-stop check) rather than full 4-chapter playback on all 5 picks.
- **Each of the 5 picks at `390×844`:** the **`busiest_ch`** (configured in `CONFIG.md` or `DESIGN.md` — e.g., replay or dense-callout chapter, not always Ch1) for mobile overlaps, legibility, and touch ergonomics.
- **Identity check, on every experience walked:** HUD zone pill, brand/header line, Gemini header/intro, and telemetry labels match **this** animal and **this** place, and no Cut/Refuted claims appear.
- **Shared hubs visual pass (once per run, ~4 min reserve including comparison sample):** Atlas visual cluster clarity, Ocean Reel transition/exit feel, Story Archive legibility, and `SHELL_CACHE` version sanity.

**Phase 2 — Trace & Feed-Back (~5 min, reads code, after the walk only)**
For each Must-Fix and Should-Fix:
1. Find the root cause at `file:line`.
2. Mark whether it **escaped** (`/check-code`, `/check-ui`, or `npm run test:ui`).
3. If mechanical/automatable, specify the exact assertion to add to `tests/ui/smoke.ui.ts` so future occurrences are caught on local CPU.

**Phase 3 — Record (~2 min)**
- Write `plans/weekly_checks/<YYYYMMDD>/report.md`: `test:ui` triage summary + circuit-breaker score, Global Churn banner, picks with scores (using canonical IDs), findings by tier with steps to reproduce and `file:line`, smoothness and audio tables, new `test:ui` guard candidates, and "Listen checks for you".
- Append one row to `plans/weekly_checks/LEDGER.md` (§2.3), marking any skipped pick as `id (deferred)`.
- Findings become fix specs under `plans/fixes/` as usual; the report itself blocks nothing.

### 2.2 Project config (new, in repo): `plans/weekly_checks/CONFIG.md`
A short, human-edited file read by Phase 0 using a project-agnostic Markdown contract. Exact schema and DeepForagers initial values:

```markdown
# Weekly Check Config — DeepForagers

## Smoke & Circuit Breaker
- `smoke_command`: `npm run test:ui`
- `weights`: `systemic=5, crash=2, interaction=2, layout=1`
- `circuit_breaker_threshold`: `5`

## Budget & Slots
- `budget_minutes`: `45`
- `phase1_minutes`: `35`
- `hubs_reserve_minutes`: `4`
- `pick_grace_minutes`: `1`
- `picks`: `5`
- `min_per_group`: `1`
- `rotating_slots`: `1`

## Experience Groups
| Group | URL template | Inventory command |
| :--- | :--- | :--- |
| `Heroes` | `/?diver=<id>` | `node -e "const s=require('fs').readFileSync('ts/types.ts','utf8').match(/export type DiverSpecies =([^;]+)/)[1]; console.log([...s.matchAll(/'([^']+)'/g)].map(m=>m[1]).join('\n'))"` |
| `Deep Stories` | `/?episode=<id>` | `node -e "const s=require('fs').readFileSync('ts/types.ts','utf8').match(/export type RareEpisodeId =([^;]+)/)[1]; console.log([...s.matchAll(/'([^']+)'/g)].map(m=>m[1]).join('\n'))"` |

## Spec Lookup
- `spec_paths`: `plans/IMPLEMENTED_EPISODES/*/DESIGN.md`, `plans/FUTURE_EPISODES/*/DESIGN.md` (match canonical `<id>` or folder slug)
- `spec_fallback`: `REQUIREMENTS.md` (used for the 10 pre-template legacy experiences without a dedicated `DESIGN.md`)

## Scoped T Rules (+3 when touched since last completed run, capped at 3)
| Path pattern | Target |
| :--- | :--- |
| `ts/divers.ts`, `ts/render/divers.ts` | `group:Heroes` |
| `ts/episodes.ts`, `ts/render/episodes.ts`, `ts/render/episodesShared.ts` | `group:Deep Stories` |
| `ts/render/episodes/cetaceanPack.ts` | `bubble_net, orca_wave_wash, blue_whale_gulp, gannet_plunge_dive, dolphin_mud_ring` |
| `ts/render/episodes/deepTinyLife.ts` | `octopus_long_watch, humboldt_squid_double_life, larvacean_mucus_palace, coral_spawning` |
| `ts/render/episodes/pelagicHunters.ts` | `thresher_whip, swordfish_bullet_time, hammerhead_breath_hold, sailfish_invisible_sword` |
| `ts/render/episodes/polarAbyssal.ts` | `brinicle, hydrothermal, whalefall, dvm, brine_pool` |
| `ts/render/episodes/sensoryReef.ts` | `barreleye_thief, iguana_cold_dive, cuttlefish_hypnosis, mantis_shrimp_strike, manta_ricochet, electric_ray_battery` |
| `ts/render/hudLayout.ts` | `tag:dense_xray_hud` |

## Global Churn Files (surfaced in Phase 0 banner; not added to per-pick T)
`ts/app.ts`, `ts/simEngine.ts`, `ts/ui/controllers.ts`, `ts/ui/hudText.ts`, `ts/ui/sceneText.ts`, `ts/chatContext.ts`, `ts/renderer.ts`, `ts/routing.ts`, `ts/sw.ts`, `ts/pwa.ts`, `ts/audio.ts`, `ts/soundscape.ts`, `ts/narrator.ts`, `ts/atlasMap.ts`, `ts/screensaver.ts`, `styles.css`, `index.html`

## Complexity Tags (C, 0–2)
- `replay_or_zoom` (`+1`): `thresher_whip, swordfish_bullet_time, gannet_plunge_dive, cuttlefish_hypnosis, mantis_shrimp_strike, electric_ray_battery, sailfish_invisible_sword, humboldt_squid_double_life, dolphin_mud_ring`
- `dense_xray_hud` (`+1`): `whale, seal, weddell, narwhal, leatherback, beaked_whale, bluefin_tuna, cuttlefish_hypnosis, mantis_shrimp_strike, electric_ray_battery, hammerhead_breath_hold, sailfish_invisible_sword, octopus_long_watch, humboldt_squid_double_life, larvacean_mucus_palace, dolphin_mud_ring`

## Busiest Mobile Chapter Overrides (default: 1)
- `thresher_whip`: `3`
- `swordfish_bullet_time`: `3`
- `gannet_plunge_dive`: `2`
- `cuttlefish_hypnosis`: `3`
- `mantis_shrimp_strike`: `3`
- `electric_ray_battery`: `3`
- `sailfish_invisible_sword`: `3`
- `humboldt_squid_double_life`: `3`
- `dolphin_mud_ring`: `3`
```

*(Verified against `ts/episodes.ts`: replay episodes place `slow_mo` / `Bullet-Time` in Ch 3 except `gannet_plunge_dive` in Ch 2.)*

### 2.3 Ledger (new, in repo): `plans/weekly_checks/LEDGER.md`
One row per run:

`| Date | Commit | Smoke (score / status) | Picks (score) | Must / Should / Pre-existing | Escaped | Minutes |`

- Status values: `Open`, `Short-circuited` (Phase 1 skipped by circuit breaker), or `Override` (circuit breaker tripped but user chose to walk anyway).
- **Formatting & parsing rules:**
  - `Picks (score)` records **canonical IDs only** (e.g., `sailfish_invisible_sword (6)`), never display names, so `S` and check counts parse unambiguously.
  - Time-boxed/skipped picks are recorded as `id (deferred)` and **excluded** from `weeks_since_checked` and total check counts on future runs.
  - If a clean-tree override occurred in Phase 0, record `Commit` as `<short-sha>-dirty`.
  - `<last-run-commit>` for `git diff` anchors to the most recent `Open` or `Override` row (skipping `Short-circuited` rows).
- **Usefulness review:** after 4 full walks, review `Escaped` and `test:ui` catch rates. If `Escaped` stays `0` across 4 full walks, shrink or retire the manual walk; if it keeps catching perceptual/visual regressions, keep it (and optionally schedule Phase 0).

### 2.4 Moved out of this spec
- Automated headless browser mechanical UI guard (`npm run test:ui`) → [`ui-smoke-guard`](../../fixed/ui-smoke-guard/DESIGN.md).
- `Record<RareEpisodeId, …>` maps → Fix 9 on `20261206_claude_review_fixes` ([DESIGN.md](../../code_reviews/20261206/DESIGN.md)).
- `SHELL_CACHE` bump and its test → Fix 6 on the same branch.
- Cross-species and cross-place runtime **text** guard → [runtime-text-guard](../../fixed/runtime-text-guard/DESIGN.md).

### 2.5 Small `check-ui` tightening (global skill)
Add the **identity check** from Phase 1 to `/home/antigravity_users/agents/skills/check-ui/SKILL.md` (check 7, on-screen science). It takes ~10 seconds per walk and catches species/place leaks during per-feature review.

### 2.6 Docs
- `AGENTS.md`:
  - Add a short **"Weekly whole-app check"** section explaining `/check-weekly`, how it pairs with `npm run test:ui`, `/check-code`, and `/check-ui`, and pointing to `plans/weekly_checks/`.
  - Document the **two-beat Phase 2 UI smoke-test habit**:
    1. **Before checkpoint commit:** bootstrap `test:ui` if missing in the repo, and add contract cases for any new UI controls, routes, or overlays (standard episodes covered by the dynamic sweep need no extra case).
    2. **During/after `/check-ui`:** add `test:ui` regression cases alongside fixes for any mechanical Must-Fix bugs found; after `PASS`, briefly prompt the user if any newly observed fragile flow should be added to `test:ui` in a small test-only commit before archival.
- Commit and push both skill edits (`check-weekly` + `check-ui`) in `/home/antigravity_users/agents/skills/` (`keevee189/agents` repo) so work and home machines stay in sync.

## 3. Track Checklists
### Track A — UI, Routing & State Edge Cases
`N/A — process, skill, and config only (no shipped app code changes).`

### Track B — Visual, Simulation & Standards Retrofit
`N/A — process, skill, and config only (no shipped app code changes).`

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| Dry run: Phase 0 fail-closed check (missing/unparseable `UI_SMOKE_SUMMARY`) | PASS | 2026-12-07 | Verified `dry-runs-1-to-3.mjs` throws `HARD STOP` rather than treating missing or invalid JSON as `score = 0` |
| Dry run: Phase 0 short-circuit path (simulated `score ≥ 5`) | PASS | 2026-12-07 | Verified `score = 5` trips circuit breaker (`tripped: true`) and produces `Short-circuited` ledger output |
| Dry run: Phase 0 pick scoring (Run #1 baseline, uncapped `S`, scoped `T`, `min 1/group + 2 pooled + 1 rotating`, tie-breakers, `<last-run-commit>` skipping `Short-circuited` row) | PASS | 2026-12-07 | Run #1 picks verified (`beaked_whale`, `cuttlefish_hypnosis`, `dolphin_mud_ring`, `electric_ray_battery`, `barreleye_thief`); simulated Run #2 verified `Short-circuited` skip, `(deferred)` preservation of `S = 12`, scoped `T = +3` (`polarAbyssal.ts`), Global Churn (`app.ts`), and alphabetical tie-breakers |
| Dry run: full `/check-weekly http://127.0.0.1:8123`, timed | PASS | 2026-12-07 | Completed in `9 min` total (`≤ 45 min` ceiling; max pick `60.4 s` vs `6 min` target / `7 min` hard stop); Phase 0 `npm run test:ui` `41/41` (`score = 0 / Open`), caught 4 real Must-Fix + 1 Should-Fix items, wrote `plans/weekly_checks/20261207/report.md` and `LEDGER.md` Row #1 |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-07 | 375/375 Node tests pass (~9.0 s), including `tests/standards-sync.test.ts`; only `AGENTS.md`, `DESIGN.md`, and `plans/weekly_checks/*` changed in repo |
| Local checkpoint commit (`fix(global-ui-audit-and-guards): implemented`) | Done | 2026-12-07 | `b634aae` on clean git tree (`20261207-global-ui-audit-and-guards-imple`) |
| `/check-code 20261207 plans/fixes/global-ui-audit-and-guards` | PASS | 2026-12-07 | Reviewed `b634aae`, updates verified at `ddea010` (plus `/home/antigravity_users/agents/skills/check-weekly/SKILL.md` `--picks`/`--minutes`/`--dry-run`/`--skip-smoke` & `check-ui/SKILL.md`); Must-Fix: 0; deferred: none |
| `/check-ui …` | N/A | 2026-12-07 | `N/A — nothing shipped changed` |
