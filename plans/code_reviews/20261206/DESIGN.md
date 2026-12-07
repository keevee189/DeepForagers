# Fix Spec: 20261206 Adversarial Review Remediation (`20261206_claude_review_fixes`)

> **How to use:** Tracked alongside [claude_review.md](./claude_review.md) on branch `20261206_claude_review_fixes` (`Status: Exploring`). Do not modify production code until signed off (*"Fix spec approved"*).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Approved | 2026-12-06 | User: *"Lets do batch 1 first and then batch 2. Lets commit all fixes in between"* |
| Implemented | Done | 2026-12-06 | Commit `132ef77` on `20261206_claude_review_fixes` |
| Verified | Done | 2026-12-06 | `/check-code` `PASS` (`132ef77`); `/check-ui` `Conditional Pass` (`http://127.0.0.1:8125`, `132ef77`) |

- **Track:** `Both` (`Track A — UI / Routing / State` + `Track B — Visual / Simulation / Retrofit`)
- **Governing standards (Track B):** [`x-ray-spec.md`](../../../rules/standards/x-ray-spec.md), [`canvas-callouts-spec.md`](../../../rules/standards/canvas-callouts-spec.md), [`episode-pacing-and-continuity-spec.md`](../../../rules/standards/episode-pacing-and-continuity-spec.md), [`episode-platform-and-ux-spec.md`](../../../rules/standards/episode-platform-and-ux-spec.md), [`high-speed-replay-spec.md`](../../../rules/standards/high-speed-replay-spec.md), [`dimensional-rendering-spec.md`](../../../rules/standards/dimensional-rendering-spec.md)

---

## 1. Problem & Root Cause
[claude_review.md](./claude_review.md) audited `20261206` / `episode-bottle-nose-dolphin` (`bf8723b`) across 12 browser walks (`1280×800` & `390×844`) and cross-checked runtime output against each `DESIGN.md` Science Claims Table, uncovering:
- **Episode 24 (Bottlenose Dolphin):** `recommendedDiver: 'whale'` leaking `Polar Surface` + `Bull Sperm Whale` into HUD and Gemini; `342 px` water column vs. `< 1 m` hook; `catcherSurge = 0.65` hovering above water at `u = 1`; C4/C5 wording drift (`"refuse to swim"`, `"intercept them in mid-air"`) in code, WAV, and `DESIGN.md` §2/§10; unsourced `< 0.4 s` number; plus Ch 3 badge/mobile overlaps, oversized X-Ray hearts, slow silt settling, Ramos et al. 2022 attribution, and missing Gemini guide notes.
- **Hero Diver C (Cuvier's Beaked Whale):** Refuted C8 `"No Bends"` shipping in HUD/spotlight/Gemini; sperm-whale `else` branch sonar/spermaceti cooling (`ts/simEngine.ts:4292`); unsourced `-50% O₂`; mixed range/median glide text; unsourced squid ink line; Typical dive clock check.
- **Hero Diver D (Pacific Bluefin Tuna):** Polar thermocline label (`ts/renderer.ts:3224`) in Kuroshio scene; cavitation limit applied at `300–550 m` (`ts/divers.ts:2205`); O₂ draining toward `20%` (`ts/simEngine.ts:4511`); conflicting heart states; `SHARP VISION` showing `24/7 Ram Flow`; mammal `0% Lungs` in Gemini (`ts/chatContext.ts:280`); depth/pressure gauge scaling.
- **Cross-cutting & Older Episodes:** `SHELL_CACHE` still `v100` (`ts/pwa.ts:7`); Ep 23 & Ep 10 inheriting `Bull Sperm Whale` intro (plus Ep 23 `8 m` vs `7 m`, Ep 10 scale/Story Dock overlap); Gemini drawer `Tab` hijack & overlay stacking; fact popup focus/`aria-labelledby`; `RareEpisodeId` fallback ternary chains.

---

## 2. Proposed Fix Plan (One Issue / Group per Commit)

### Batch 1 — Must-Fix Items + `SHELL_CACHE` (Required Before Merge)
1. **Fix 1 — Episode Diver/Habitat Decoupling (Dolphin #1, Ep 23, Ep 10):**
   - Decouple standalone episode HUD zone/region & Gemini identity (`ts/episodes.ts`, `ts/ui/controllers.ts`, `ts/chatContext.ts`, `ts/app.ts`, `tests/simulation.test.ts`) so shallow/non-whale episodes (`dolphin_mud_ring`, `coral_spawning`, `larvacean_mucus_palace`) never show `Polar Surface` or `Bull Sperm Whale` / sperm-whale O₂ stores.
2. **Fix 2 — Dolphin Visual Scale & Catcher Hover (Dolphin #2 & #3):**
   - Adjust `computeDolphinMudRingActorScreenCoords` (`ts/episodes.ts`) & `drawDolphinMudRingEpisode` (`ts/render/episodes/cetaceanPack.ts`) so the water depth visually reads knee-deep (`< 1 m`) relative to the `~2.5 m` dolphins and unify HUD/card/label depth text.
   - Fix `evaluateDolphinSnap(u)` (`ts/episodes.ts`) so `catcherSurge` returns smoothly to `0` (waterline/subsurface) after the snap instead of hovering at `0.65` during the aftermath hold and rewind.
3. **Fix 3 — Dolphin C4/C5 Wording, `< 0.4 s` Claim & Ch 3 WAV (Dolphin #4 & #5):**
   - Remove `"refuse to swim/cross"` and `"intercept them in mid-air"` from `ts/app.ts`, `ts/episodes.ts`, `ts/content.ts`, and `plans/IMPLEMENTED_EPISODES/episode-24-bottlenose-dolphin/DESIGN.md` (§2 & §10), and either source or remove `< 0.4 s` in `ts/episodes.ts` & `DESIGN.md`.
   - Regenerate `audio/narration/dolphin_mud_ring_ch2.wav` (0-indexed Ch 3) and verify `tests/narration.test.ts` headroom *(deferred: custom voice `voice_n2e77lfd8ruo` is scoped to the original `GEMINI_API_KEY` project — `404` on current key)*.
4. **Fix 4 — Beaked Whale Must-Fix (Diver C #1, #2, #3):**
   - Replace `"No Bends"` with hedged nitrogen-uptake wording in `ts/ui/controllers.ts:771`, `ts/simEngine.ts:3590`, and `ts/chatContext.ts:294`.
   - Add a dedicated `beaked_whale` sonar/reposition branch in `ts/simEngine.ts` (~`42 kHz` sweeps, ~`0.38 s` cadence, no spermaceti cooling).
   - Source or remove/hedge `-50% O₂` (`ts/simEngine.ts:3562`) for `beaked_whale` to match `DESIGN.md`.
5. **Fix 5 — Pacific Bluefin Must-Fix (Diver D #1, #2, #3):**
   - Gate Polar Thermocline label (`ts/renderer.ts:3224`) strictly to polar waters.
   - Restrict `~36–54 km/h` cavitation limit copy (`ts/divers.ts:2205` + bio card) to near-surface bursts (`C6`), not `300–550 m` depth.
   - Keep `bluefin_tuna` O₂ steady during obligate 24/7 ram ventilation (`ts/simEngine.ts:4511`).
6. **Fix 6 — PWA `SHELL_CACHE` Bump (`ts/pwa.ts` + test):**
   - Bump `SHELL_CACHE` from `v100` (`ts/pwa.ts:7`) and add/update a guard test so shipped changes don't leave returning users on stale episode chunks.

### Batch 2 — High-Value Should-Fix & Guardrails (Optional / Confirm Scope)
7. **Fix 7 — Dolphin Polish & Attribution (Dolphin #6–#11):**
   - Fix Ch 3 replay header badge overlap (`1280×800`), Ch 1/Ch 2 mobile overlaps & card truncation (`390×844`), Ch 4 silt ring settling, X-Ray heart sizing, Ramos et al. 2022 vs. Florida Bay source check in `DESIGN.md`, and add Gemini guide notes for `dolphin_mud_ring` (`ts/chatContext.ts`).
8. **Fix 8 — Diver C & Diver D Should-Fix (copy/HUD/Gemini):**
   - Reconcile Bluefin heart labels (`Heart (chilled)` / `Heart (ambient)`), fix `SHARP VISION` tile value, remove `0% Lungs` from Bluefin Gemini prompt (`ts/chatContext.ts:280`), calibrate Bluefin depth gauge (`0–800 m`), and fix Beaked Whale glide range/median wording (`ts/divers.ts:1917`). *(Deferred: Bluefin `17.4 atm` seawater-density rounding, Beaked Whale squid-ink claim & Typical dive duration audit.)*
9. **Fix 9 — Accessibility & UI (`Tab`, `Esc`, Dialog, `Record`):**
   - Fix Gemini drawer `Tab` trap & `?`/`G`/`Esc` overlay stacking, fact popup focus + `aria-labelledby`, and convert `RareEpisodeId` ternary chains to `Record<RareEpisodeId, ...>`. *(Deferred: Ep 23 `8 m` vs `7 m` mismatch if any remains, Ep 10 house/filter scale & Story Dock clearance.)*

---

## 3. Track Checklists
Complete active tracks before coding.

### Track A — UI, Routing & State Edge Cases
- [ ] **Omitted vs. Explicit Inputs (Tri-State):** Episode habitat/diver decoupling and `Record<RareEpisodeId, ...>` refactors preserve all existing `localStorage` and URL state behavior.
- [ ] **Idempotency & Re-Entry:** Deep links (`?episode=...`, `?diver=...`) and `popstate` preserve in-flight state cleanly.
- [ ] **History & Focus Hygiene:** Gemini drawer `Tab` handling and `?`/Field Guide/`G`/`Esc` overlay order do not trap keyboard focus or break `Esc` hierarchy; fact popup moves focus into `role=dialog` with `aria-labelledby`.

### Track B — Visual, Simulation & Standards Retrofit
- [ ] **Applicable `rules/standards/*.md` invariants:** All touched visuals preserve $C^0$ chapter continuity, `≥ 3.0 s` narration headroom after regenerating `dolphin_mud_ring_ch3.wav`, `state.time` ambient motion, HUD/pill clearance at `1280×800` & `390×844`, and `1 - 0.74 * xa` X-Ray fade.
- [ ] **Factual claims & telemetry:** Every modified claim/number (`No Bends`, cavitation depth, `-50% O₂`, `< 0.4 s`, Ramos et al. 2022, C4/C5) matches its `DESIGN.md` §4 Science Claims Table.

---

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS (`360/360`) | 2026-12-06 | 54 suites green at `132ef77` |
| Live browser check (`1280×800` & `390×844`) | PASS | 2026-12-06 | Fresh server at `http://127.0.0.1:8125` (`50/50` reqs OK, `0` console errors) |
| `/check-code 20261206 plans/code_reviews/20261206` | PASS | 2026-12-06 | Reviewed `1d4d1f2`, fixes verified at `132ef77`; deferred: `dolphin_mud_ring_ch2.wav` (`voice_n2e77lfd8ruo` 404 on current key), Bluefin `17.4 atm` rounding, Beaked Whale squid-ink & dive-duration audit, Ep 23 8m/7m & Ep 10 scale/Story Dock clearance |
| `/check-ui plans/code_reviews/20261206 20261206 http://127.0.0.1:8125` | Conditional Pass | 2026-12-06 | Verified `dolphin_mud_ring`, `beaked_whale`, `bluefin_tuna`, `coral_spawning`, and overlays (`1280×800` & `390×844`); minor notes: dolphin Zone pill `0 m` range, mobile `beaked_whale` Replay occlusion, `Polar Field Guide` aria-label, synthetic `?` key in Playwright |
| Follow-up UI verification (`1280×800` & `390×844`) | PASS | 2026-12-06 | Closed the 3 `/check-ui` minor notes on `http://127.0.0.1:8126`: Dolphin Zone pill shows `0.7 m`, mobile `beaked_whale` `#btn-live-replay` has `+2.42 px` clearance (`248.38 <= 250.8`), and `#btn-guide` / modal use `Open Field Guide (0 discovered)` / `Field Guide`; `0` console/network errors |
