# Fix Spec: Weekly Whole-App Check (`global-ui-audit-and-guards`)

> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` with `Status: Exploring`. Do not modify production code until signed off (*"Fix spec approved"*). Keep in `plans/fixes/<id>/` after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixed/<id>/`).
>
> The folder id is kept from Antigravity's first draft (b41a24b) so existing links still work. The scope covers the global `check-weekly` skill, `plans/weekly_checks/` config/ledger, and a small `check-ui` identity tightening. The automated mechanical UI smoke suite lives in [`ui-smoke-guard`](../ui-smoke-guard/DESIGN.md); in-repo text/cache guards moved elsewhere (see §2.4).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Exploring | 2026-12-06 | First draft by Antigravity from [claude_review.md](../../code_reviews/20261206/claude_review.md); reworked by Claude after ideation with Vijay |
| Revisit | Updated | 2026-12-07 | Reworked with Vijay: moved to `plans/weekly_checks/`, 45-min ceiling, Phase 0 `npm run test:ui` triage + weighted circuit breaker, generic `S + T + C` scoring, dropped duplicate "new this week" walks |
| Implemented | Pending | | Commit (`fix(global-ui-audit-and-guards): implemented`): |
| Archived | Pending | | |

- **Track:** `Track A — UI / Routing / State` (process and skill only; no shipped code changes)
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

## 1. Problem & Root Cause
The Dec 5–6 adversarial review ([claude_review.md](../../code_reviews/20261206/claude_review.md)) exposed regressions that slipped past per-feature `/check-code` and `/check-ui`: shared-code leaks into older experiences, visual physics mistakes (hovering dolphin, over-deep water), oversized X-Ray organs, label overlaps in busy chapters/mobile, frame-rate drops, and stale service-worker caches.

In-repo guards (`runtime-text-guard`, `known-text-leaks`, `Record<RareEpisodeId, ...>`, and [`ui-smoke-guard`](../ui-smoke-guard/DESIGN.md)) close the deterministic text and mechanical UI gaps on every build/merge. What remains is **perceptual and visual/audio rot** across older experiences and shared hubs — things only an eye-and-ear walk catches — plus an economical weekly funnel that checks mechanical health locally first before spending 45 minutes of agent budget.

## 2. Proposed Fix & Files Touched

### 2.1 New global skill `check-weekly`
Lives only in the shared skills folder (`~/.claude/skills/check-weekly/SKILL.md`, the `keevee189/agents` repo — never copied into this repo). It stays project-agnostic: every project-specific path, weight, and surface tag lives in the repo's config file (§2.2).

**Invocation:** `/check-weekly <live-url>`. Run manually once a week on the day branch, after merges.

**Budget:** **≤ 45 minutes** ceiling of active running (typically ~25–35 min when `test:ui` is clean; ~2–3 min if short-circuited). If a walk approaches 45 minutes, cut in this order: the rotating slot's mobile pass, then the 2nd deep story's mobile pass, then defer remaining picks to next week and record that in the ledger.

```mermaid
flowchart LR
  P0["Phase 0 · Smoke, Triage & Pick<br/>~3 min · local test:ui + scores"] --> CB{"Circuit breaker<br/>score >= 5?"}
  CB -- "Yes (Tripped)" --> SC["Short-circuit Phase 1<br/>Write triage report + ledger<br/>(unless user overrides)"]
  CB -- "No (Open)" --> C{"Vijay confirms<br/>or swaps picks"}
  C --> P1["Phase 1 · Visual Walk<br/>up to ~35 min · code-blind"]
  P1 --> P2["Phase 2 · Trace & Feed-Back<br/>~5 min · reads code"]
  P2 --> P3["Phase 3 · Record<br/>~2 min · report + ledger"]
```

**Phase 0 — Local Smoke, Triage & Pick (part of the skill, every run)**
1. Read `CONFIG.md` (§2.2) and `LEDGER.md` (§2.3). Record `HEAD` and the last run's commit from the ledger.
2. **Run local automated UI guard:** execute `CONFIG.md`'s `smoke_command` (`npm run test:ui`) on local CPU against a fresh build. Parse its failure tags and `UI_SMOKE_SUMMARY` JSON.
3. **Weighted Circuit Breaker & Triage:** sum failing checks using `CONFIG.md`'s category weights (`systemic: 5`, `crash: 2`, `interaction: 2`, `layout: 1`).
   - Show a compact **Triage Table** (category, failing test, symptom, weight, total score vs. threshold `5`).
   - **If `score ≥ threshold` (`CIRCUIT_BREAKER: TRIPPED`):** recommend stopping before Phase 1. Unless Vijay explicitly overrides to continue anyway, skip Phases 1–2, write the triage report to `plans/weekly_checks/<YYYYMMDD>/report.md`, append a `Short-circuited` row to `LEDGER.md`, and stop.
   - **If `score < threshold` (0–4):** surface any isolated failures in the triage table, then compute the walk picks.
4. **Score every experience:** `score = S + T + C` (no source-logic reading — only file names, `LEDGER.md`, `git diff --name-only`, and `CONFIG.md`):
   - **`S` — Staleness (0–4):** weeks since last checked in `LEDGER.md`, capped at 4 (never checked = 4).
   - **`T` — Shared-file blast radius (0 or 3):** `3` if `git diff --name-only <last-run-commit>..HEAD` touched any shared UI/render/engine file listed in `CONFIG.md`.
   - **`C` — Complexity / surface risk (0–2):** read from `CONFIG.md`'s surface tags (`+1` for high-speed replay or zoom/inspect; `+1` for dense X-Ray or multi-panel custom HUD).
5. **Pick 5 older/at-risk experiences:** top **2** from group A (`Heroes`) and top **2** from group B (`Deep Stories`) by score, plus **1 rotating slot**: the experience not checked for the longest time (ties broken by fewest total checks). ("New this week" features already ran `/check-ui` and `/check-ui --merge`, so they are not re-walked separately unless selected by score or rotating slot.)
6. **Confirm gate:** show the Triage Table + Pick Table (experience, `S`, `T`, `C`, score, reason) and **wait for Vijay to confirm, swap picks, or fix `test:ui` issues first**.

**Phase 1 — Visual & Perceptual Walk (code-blind, up to ~35 min, follows `check-ui/SKILL.md` rules)**
Use `check-ui/SKILL.md` by reference (fresh build, hard reload, 60 Hz smoothness with comparison sample, metered audio, report tiers) without repeating mechanical checks already verified by `npm run test:ui`. Focus agent eyes on what automated tests cannot judge:
- **Each of the 5 picks at `1280×800`:** chapters 1–4, `X` X-Ray organ/shell fit and proportions, label/callout/badge collisions, high-speed replay beats (`1.0× → Rewind → Slow-Mo` where applicable), one fact card, Gemini scene relevance (`G`), visual physics against its `DESIGN.md` Science Claims Table, smoothness sample on the busiest chapter, and metered audio.
- **Each of the 5 picks at `390×844`:** the **busiest chapter** (configured or noted in `DESIGN.md` — e.g., replay or dense-callout chapter, not always Ch1) for mobile overlaps, legibility, and touch ergonomics.
- **Identity check, on every experience walked:** HUD zone pill, brand/header line, Gemini header/intro, and telemetry labels match **this** animal and **this** place, and no Cut/Refuted claims appear.
- **Shared hubs visual pass (once per run):** Atlas visual cluster clarity, Ocean Reel transition/exit feel, Story Archive legibility, and `SHELL_CACHE` version sanity.

**Phase 2 — Trace & Feed-Back (~5 min, reads code, after the walk only)**
For each Must-Fix and Should-Fix:
1. Find the root cause at `file:line`.
2. Mark whether it **escaped** (`/check-code`, `/check-ui`, or `npm run test:ui`).
3. If mechanical/automatable, specify the exact assertion to add to `tests/ui/smoke.ui.ts` so future occurrences are caught on local CPU.

**Phase 3 — Record (~2 min)**
- Write `plans/weekly_checks/<YYYYMMDD>/report.md`: `test:ui` triage summary + circuit-breaker score, picks with scores, findings by tier with steps to reproduce and `file:line`, smoothness and audio tables, new `test:ui` guard candidates, and "Listen checks for you".
- Append one row to `plans/weekly_checks/LEDGER.md` (§2.3).
- Findings become fix specs under `plans/fixes/` as usual; the report itself blocks nothing.

### 2.2 Project config (new, in repo): `plans/weekly_checks/CONFIG.md`
A short, human-edited file read by Phase 0:
- **Smoke command & circuit breaker:**
  - `smoke_command`: `npm run test:ui`
  - `weights`: `systemic=5, crash=2, interaction=2, layout=1`
  - `circuit_breaker_threshold`: `5`
- **Experience groups (IDs read from `ts/types.ts`):**
  - Group A (`Heroes`): `DiverSpecies`
  - Group B (`Deep Stories`): `RareEpisodeId`
- **Shared files for `T` (`+3` when touched since last run):** `ts/simEngine.ts`, `ts/ui/controllers.ts`, `ts/chatContext.ts`, `ts/app.ts`, `ts/renderer.ts`, `ts/pwa.ts`, `ts/episodes.ts`, `ts/divers.ts`, `styles.css`, `index.html`.
- **Complexity tags (`C`, `0–2`) & busiest mobile chapter:** short tag lists (`replay_or_zoom`, `dense_xray_hud`, optional `busiest_ch` override when not Ch1) — no manual 32-row habitat table.

### 2.3 Ledger (new, in repo): `plans/weekly_checks/LEDGER.md`
One row per run:

`| Date | Commit | Smoke (score / status) | Picks (score) | Must / Should / Pre-existing | Escaped | Minutes |`

- Status values: `Open`, `Short-circuited` (Phase 1 skipped by circuit breaker), or `Override` (circuit breaker tripped but user chose to walk anyway).
- **Usefulness review:** after 4 full walks, review `Escaped` and `test:ui` catch rates. If `Escaped` stays `0` across 4 full walks, shrink or retire the manual walk; if it keeps catching perceptual/visual regressions, keep it (and optionally schedule Phase 0).

### 2.4 Moved out of this spec
- Automated headless browser mechanical UI guard (`npm run test:ui`) → [`ui-smoke-guard`](../ui-smoke-guard/DESIGN.md).
- `Record<RareEpisodeId, …>` maps → Fix 9 on `20261206_claude_review_fixes` ([DESIGN.md](../../code_reviews/20261206/DESIGN.md)).
- `SHELL_CACHE` bump and its test → Fix 6 on the same branch.
- Cross-species and cross-place runtime **text** guard → [runtime-text-guard](../../fixed/runtime-text-guard/DESIGN.md).

### 2.5 Small `check-ui` tightening (global skill)
Add the **identity check** from Phase 1 to `check-ui`'s feature walk (check 7, on-screen science). It takes ~10 seconds per walk and catches species/place leaks during per-feature review.

### 2.6 Docs
- `AGENTS.md`: add a short "Weekly whole-app check" section explaining `/check-weekly`, how it pairs with `npm run test:ui`, `/check-code`, and `/check-ui`, and pointing to `plans/weekly_checks/`.
- Commit and push both skill edits (`check-weekly` + `check-ui`) in the `keevee189/agents` repo so work and home machines stay in sync.

## 3. Track Checklists
### Track A — UI, Routing & State Edge Cases
- [ ] **Omitted vs. Explicit Inputs (Tri-State):** `N/A — no shipped app code changes`. Mechanical deep-link/`localStorage` checks belong to `npm run test:ui`.
- [ ] **Idempotency & Re-Entry:** `N/A — no shipped app code changes`. Re-entry/Back is guarded by `npm run test:ui`.
- [ ] **History & Focus Hygiene:** `N/A — no shipped app code changes`. `Esc` order, overlay stacking, and Tab hygiene are guarded by `npm run test:ui`.

### Track B — Visual, Simulation & Standards Retrofit
`N/A — no shipped code, narration or rendering changes.`

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| Dry run: Phase 0 short-circuit path (simulated `score ≥ 5`) | | | Confirms `test:ui` JSON parsing, triage table, Phase 1 skip, and `Short-circuited` ledger row in `plans/weekly_checks/LEDGER.md` |
| Dry run: Phase 0 pick scoring (`S + T + C` + rotating slot) | | | Confirms `plans/weekly_checks/CONFIG.md` parsing and pick table output |
| Dry run: full `/check-weekly http://127.0.0.1:8123`, timed | | | Must finish in `≤ 45 min`; `plans/weekly_checks/<YYYYMMDD>/report.md` and `LEDGER.md` row written |
| `npm run typecheck && npm run build && npm test` | | | Only `AGENTS.md` and `plans/weekly_checks/*` change in repo; `tests/standards-sync.test.ts` stays green |
| Local checkpoint commit (`fix(global-ui-audit-and-guards): implemented`) | | | Clean git tree before review |
| `/check-code <base-branch> plans/fixes/global-ui-audit-and-guards` | | | Reviewed sha; Must-Fix resolved and re-checked to `PASS` |
| `/check-ui …` | | | `N/A — nothing shipped changed` |
