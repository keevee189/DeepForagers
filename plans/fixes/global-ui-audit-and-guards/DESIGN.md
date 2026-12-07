# Fix Spec: Global Grey-Box UI Audit & Cross-Species Runtime Guards (`global-ui-audit-and-guards`)

> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` with `Status: Exploring`. Do not modify production code until signed off (*"Fix spec approved"*). Keep in `plans/fixes/<id>/` after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixed/<id>/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Exploring | 2026-12-06 | Drafted from post-weekend review analysis ([claude_review.md](../../code_reviews/20261206/claude_review.md)) |
| Implemented | Pending | | Commit (`fix(global-ui-audit-and-guards): implemented`): |
| Archived | Pending | | |

- **Track:** `Both` (`Track A — UI / Routing / State` + `Track B — Visual / Simulation / Retrofit`)
- **Governing standards (if Track B):** [`episode-platform-and-ux-spec.md`](../../../rules/standards/episode-platform-and-ux-spec.md), [`canvas-callouts-spec.md`](../../../rules/standards/canvas-callouts-spec.md)

## 1. Problem & Root Cause
The Dec 5–6 adversarial review ([claude_review.md](../../code_reviews/20261206/claude_review.md)) uncovered a class of bugs that passed both `/check-code` (diff-scoped) and `/check-ui` (feature/merge-diff-scoped and strictly diff-blind):

1. **Shared-plumbing species & habitat leaks:**
   - Episodes with `recommendedDiver: 'whale'` (`ts/episodes.ts`) inherit `Polar Surface` (`ts/ui/controllers.ts:711-712` whenever depth `< 5 m`) and `Bull Sperm Whale` in the Gemini intro/prompt (`ts/chatContext.ts:175`).
   - Divers without dedicated branches fall into sperm-whale `else` fallbacks (`ts/simEngine.ts:4292`) or mammal `0% Lungs` Gemini formatting (`ts/chatContext.ts:280`).
   - `callout-and-species-guards` only checked static bluefin text tables, missing runtime HUD and Gemini prompt text.
2. **Silent fallback ternary chains:**
   - `RareEpisodeId` ternary chains in `ts/app.ts`, `ts/ui/controllers.ts`, and `ts/chatContext.ts` silently fall back to `brinicle` (Black Smokers) when a new episode omits a branch, instead of failing TypeScript compilation.
3. **Unbumped `SHELL_CACHE`:**
   - `SHELL_CACHE` in `ts/pwa.ts:7` remained `deepforagers-shell-v100` across multiple shipped features, risking stale cached chunks for returning PWA users.
4. **Review-gate blind spot:**
   - `/check-ui` is diff-blind and scoped to the current feature/merge diff, so it neither audits unaffected shipped experiences nor traces a rendered symptom back to shared code (`pwa.ts`, `simEngine.ts`, `chatContext.ts`) or internal `DESIGN.md` contradictions (e.g., §10 narration keeping wording that §4 marked `Cut`/`Hedge`).

*(Note: The shipped species/visual Must-Fix bugs in Episode 24, Diver C, and Diver D documented in `claude_review.md` should be fixed in their own remediation fix spec(s) before branch merges; this spec targets the **audit skill + automated runtime/compile-time guards**.)*

## 2. Proposed Fix & Files Touched

### Part A — Audit Skills (Global Shared Skills, Never Copied Into Repo)
1. **New global skill `check-global-ui`:**
   - **Role:** Periodic, read-only **grey-box whole-app audit** run at release/weekend checkpoints or after changes to shared plumbing (`simEngine.ts`, `controllers.ts`, `chatContext.ts`, `renderer.ts`, `pwa.ts`), **not** at every feature gate.
   - **Browser sweep (`1280×800` & `390×844`):** Walks all active `DiverSpecies` and recent/high-risk `RareEpisodeId` experiences, checking HUD zone pill, brand/header line, Gemini intro/prompt context, overlays (`Esc`/Tab/focus), console/network errors, and first-principles scale/physics sanity.
   - **Grey-box verification:** Unlike `check-ui`, when an anomaly appears (or during cross-cutting checks), inspects shared runtime plumbing (`ts/ui/controllers.ts`, `ts/chatContext.ts`, `ts/simEngine.ts`, `ts/pwa.ts`) and cross-checks rendered copy against each `DESIGN.md` §4 Science Claims Table.
   - **Output:** Prioritized `Must-Fix / Should-Fix / Pre-existing` report with reproducible steps and exact `file:line` root causes.
2. **Tighten existing `check-ui`:**
   - Add an explicit check in the feature walk to inspect the **HUD zone pill, brand/header line, and Gemini drawer intro/header** for species/habitat consistency (takes ~10 s per walk and catches Ep 24 / Ep 23 / Ep 10-style leaks immediately).

### Part B — Automated Runtime & Compile-Time Guards (In-Repo)
1. **Exhaustive `Record<RareEpisodeId, ...>` maps (`ts/app.ts`, `ts/ui/controllers.ts`, `ts/chatContext.ts`):**
   - Replace `RareEpisodeId` fallback ternary chains with typed `Record<RareEpisodeId, ...>` lookups so any future episode missing an entry fails `npm run typecheck`.
2. **Widened cross-species & episode runtime guard (`tests/simulation.test.ts` or dedicated `tests/species-guards.test.ts`):**
   - Iterate over every `DiverSpecies` and every `RareEpisodeId`, verifying:
     - `buildSystemInstruction()` does not emit mammal/whale-only claims (`0% Lungs`, `No Bends`, `Bull Sperm Whale`) for fish or refuted-claim divers;
     - Shallow/non-polar episodes do not receive `Polar Surface` or mismatched diver labels once decoupled/configured;
     - Diver reposition/sonar labels do not fall through to sperm-whale defaults.
3. **`SHELL_CACHE` freshness / precache parity test (`tests/` + `ts/pwa.ts`):**
   - Add a test or build-script check verifying `SHELL_CACHE` version and `SHELL_PRECACHE_URLS` stay aligned with shipped `ts/` modules (or auto-bump/warn cleanly when `dist/` entries change).
4. **Update `AGENTS.md` / `README.md` (if needed):**
   - Document when to run `/check-global-ui` (periodic/shared-plumbing audit) vs. `/check-code` and `/check-ui` (every feature/merge gate).

## 3. Track Checklists
Complete the active track(s) before coding; mark an unused track `N/A — <reason>`.

### Track A — UI, Routing & State Edge Cases
- [ ] **Omitted vs. Explicit Inputs (Tri-State):** Replacing ternary chains in `ts/app.ts`, `ts/ui/controllers.ts`, and `ts/chatContext.ts` preserves all existing feature IDs, chapter states, and `localStorage` flags identically.
- [ ] **Idempotency & Re-Entry:** `Record<RareEpisodeId, ...>` lookups are pure and preserve in-flight episode/diver state on re-entry or `popstate`.
- [ ] **History & Focus Hygiene:** `N/A — no overlay, modal, or history-push behavior is modified by the skill/guard changes` *(re-verify if any UI controller behavior changes during implementation)*.

### Track B — Visual, Simulation & Standards Retrofit
- [ ] **Applicable `rules/standards/*.md` invariants:** No canvas rendering, $C^0$ story clocks, or narration WAVs are altered; all existing `tests/standards-sync.test.ts` and `tests/narration.test.ts` invariants remain green. (Note: global skills live only in the shared skills directory, never copied into the repo, per `AGENTS.md`.)
- [ ] **Factual claims & telemetry:** Runtime guard assertions match each `DESIGN.md` §4 Science Claims Table (`Refuted → Hedge` items such as Diver C C8 `No Bends` and Diver D ram-ventilation / surface-only cavitation).

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | |
| Live browser check (`1280×800` & `390×844`; routing/`Esc`/Back if Track A) | | | Also dry-run `/check-global-ui` against the live app |
| Local checkpoint commit (`fix(global-ui-audit-and-guards): implemented`) | | | Clean git tree before review |
| `/check-code <base-branch> plans/fixes/global-ui-audit-and-guards` | | | Reviewed sha; Must-Fix resolved and re-checked to `PASS`; deferred items |
| `/check-ui plans/fixes/global-ui-audit-and-guards <base-branch> <url>` (whenever shipped files changed; else `N/A — nothing shipped changed`) | | | Fresh build; Must-Fix resolved and re-checked to `PASS` |
