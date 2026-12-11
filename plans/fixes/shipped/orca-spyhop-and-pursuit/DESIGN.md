# Fix Spec: Orca Wave-Wash — Side-View Spyhop Camera & Active Post-Wash Pursuit (`orca-spyhop-and-pursuit`)

> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` with `Status: Exploring`. Do not modify production code until signed off (*"Fix spec approved"*). Keep in `plans/fixes/<id>/` after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixes/shipped/<id>/`).

**Status: Implemented** — Verified and archived to `plans/fixes/shipped/orca-spyhop-and-pursuit/` on 2026-12-10.

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Approved | 2026-12-10 | "fix spec approved" |
| Implemented | Done | 2026-12-10 | Commit (`fix(orca-spyhop-and-pursuit): implemented`): `5c25896` (fixes at `4755201`, `60401e5`) |
| Archived | Done | 2026-12-10 | "yes please lets archive it" — moved to `plans/fixes/shipped/orca-spyhop-and-pursuit/` |

- **Track:** `Track B — Visual / Simulation / Retrofit` (`Track A` is `N/A — no routes, URL parameters, localStorage keys, overlays, or history change`).
- **Governing standards:** [`dimensional-rendering-spec.md`](../../../../rules/standards/dimensional-rendering-spec.md) (§3.5 mandatory 2.5D & Tier A/B/C anatomy), [`x-ray-spec.md`](../../../../rules/standards/x-ray-spec.md), [`canvas-callouts-spec.md`](../../../../rules/standards/canvas-callouts-spec.md), [`episode-pacing-and-continuity-spec.md`](../../../../rules/standards/episode-pacing-and-continuity-spec.md), [`episode-platform-and-ux-spec.md`](../../../../rules/standards/episode-platform-and-ux-spec.md). [`high-speed-replay-spec.md`](../../../../rules/standards/high-speed-replay-spec.md) and [`episode-soundscape-spec.md`](../../../../rules/standards/episode-soundscape-spec.md) are N/A (no replay beats or soundscape changes).

---

## 1. Problem & Root Cause

Two visual/behavioral issues were observed in live screen recordings of **Episode 6 — Antarctic Orca Wave-Washing (`orca_wave_wash`)**:

1. **Ch 1 Spy-Hop reads poorly from the `~75°` aerial camera (`ts/render/episodes/cetaceanPack.ts`, `ts/episodes.ts:2842–2875`):**
   - From almost directly above, the lead orca's vertical spy-hop (`z: -2.2 → +2.4 → -1.4 m`) reads as a tiny bobbing vertical stub beside the ice floe.
   - Viewers miss both the iconic Antarctic Type B1 behavior — raising the head and eye above the ice edge to visually identify a Weddell seal before committing energy to wave-washing (Pitman & Durban, 2012, *Marine Mammal Science*) — and the simultaneous **"90% Underwater Ice Apron"** spotlight, which is much clearer when the submerged 90% ice keel is visible in cross-section.
2. **Post-wash "frozen / clueless" orcas moonwalk backwards (`ts/episodes.ts:2732–2754`):**
   - During the final ~8 s of Pass 3 (`u >= 0.58`, right before Ch 4 begins at `storyT = 88 s`), `ep.sealX` advances only `14 px` (`ep.floeX + ep.floeHalfW + 42 + tailP * 14`), leaving the seal practically hovering between the two center orcas' noses.
   - Simultaneously, `orca.x = passExitX - tailP * 75` pulls all 4 orcas **backwards** while `orca.headingRad` stays pointed forward (`sideSign * 0.2`), making the pod look frozen and moonwalking in place instead of actively searching/herding while the seal darts away.

---

## 2. Proposed Fix & Files Touched

### Part 1 — Ch 1 Aerial (`Z`) → Side-View Spy-Hop (`Y`) → Aerial (`Z`) Camera Transition
- **Pure deterministic camera blend `computeOrcaSpyCamMix(storyT)`** (in `ts/episodes.ts`):
  - `0.0 ≤ storyT < 1.8 s`: `0` (standard `~75°` aerial establishing view as the 4-orca pod approaches the floe).
  - `1.8 ≤ storyT < 3.4 s`: `smoothstep01((storyT - 1.8) / 1.6)` — smooth vertical pan + crossfade (`0 → 1`) into eye-level side view.
  - `3.4 ≤ storyT < 11.4 s`: `1` — **full-stage eye-level side view** of the spy-hop and underwater ice keel.
  - `11.4 ≤ storyT < 13.4 s`: `1 - smoothstep01((storyT - 11.4) / 2.0)` — smooth pan + crossfade (`1 → 0`) back to the `~75°` aerial view as the lead orca submerges and the pod forms up abreast for Ch 2 Pass 1.
  - `storyT ≥ 13.4 s` (Ch 2–4): `0` unconditionally (seeking to any chapter is 100% deterministic and never gets stuck in side view).
- **Side-View Spy-Hop Stage (`drawOrcaSpyhopSideStage` in `ts/render/episodes/cetaceanPack.ts`):**
  - **Waterline & depth column:** Horizontal waterline at `~44%` viewport height; polar golden-hour sky and low Antarctic sun above, sunlit glacial teal-indigo water column + `drawEpisodeWaterColumn25d(..., surfaceY)` below.
  - **Tabular ice floe cross-section (right half):** Bright snow-white top ledge (`~10%` of total thickness above waterline) and faceted turquoise **90% underwater ice apron/keel** extending deep below the waterline — directly matching the Ch 1 *"90% Underwater Ice Apron"* spotlight.
  - **Weddell seal (Tier A/B side profile):** Resting atop the white ice ledge, lifting its head warily as `lead.spyHop` peaks.
  - **Lead Type B1 Orca (Tier A side profile):** Rising vertically (`lead.spyHop`) just left of the ice edge so its rostrum, eye, and white post-ocular eye patch clearly clear the ice ledge to eyeball the seal; circular surface ripples and water sheeting off its head at the waterline.
  - **3 Companion Pod Members (Tier B underwater):** Hovering slowly behind and below the lead orca on deterministic 2.5D depth planes (`computeEpisodeActorDepth`), emitting faint acoustic coordination rings on `[4.2, 9.2, 13.5]`.
  - **5-Layer Radiographic X-Ray (`X`) parity:** Natural exterior dims (`1 - 0.74 * xrayAlpha`); glass shell + cyan rim reveals the lead orca's skull, echolocation melon, articulated spine, and heart, with upright museum pills routed through `layoutXrayOrganPills` (respecting all HUD exclusions).
- **Spotlight & Click-Target Parity (`computeOrcaSpyhopSideLayout`):**
  - Shared pure layout helper returning screen-space anchors for `orca_pod` (lead spy-hop head), `orca_seal` (seal on ice ledge), and `orca_floe` (90% underwater ice keel) whenever `spyCamMix > 0.5`, wired into `resolveEpisodeFeatureWorldPos` and hit-testing so Ch 1 spotlights and click targets never point at stale aerial coordinates.

### Part 2 — Ch 3 Post-Wash Active Search/Herding & Seal Evasion (`ts/episodes.ts:2732–2754`)
- Replace the frozen moonwalk tail during Pass 3 `u >= 0.58` (`tailP = (u - 0.58) / 0.42`):
  - **Weddell Seal:** Immediately kicks into an evasive burst away from the floe with a lively S-curve in `y` and submerging dive (`z ≈ -0.75 m`), `headingRad` aligned to its real velocity tangent, landing with exact $C^0$ continuity on Ch 4's `t = 88 s` starting pose (both `capture` and `escape` branches).
  - **4-Orca Pod:** Zero backwards drift. Both pairs (`i = 0, 1` north and `i = 2, 3` south) peel outward into **active forward-swimming search & herding arcs** around the churning wake (`speedNorm ~0.68–0.78`, `z: -1.5 → -2.4 m`), with `orca.headingRad` strictly tracking the forward velocity tangent `(dx/dt, dy/dt)` (verified by `dot(velocity, heading) > 0`), sweeping back toward the lead to re-acquire and cut off the darting seal before handing off seamlessly into Ch 4.

### Planned `REQUIREMENTS.md` Promotion (Stage 2 Only — Do Not Edit During Exploring)
Update the **Antarctic Orca Wave-Washing (`orca_wave_wash`)** entry in `REQUIREMENTS.md` when this fix ships:
> - Ch 1 opens in the `~75°` aerial view, smoothly transitions into an eye-level side-view spy-hop cutaway exposing the lead Type B1 orca peering over the ice ledge at the Weddell seal alongside the floe's **90% underwater ice apron**, and transitions back to the aerial view as the pod aligns abreast for Pass 1.
> - After the final wash sweeps the seal into the open lead, the seal immediately kicks into an evasive S-turn dive while all four orcas peel into active forward-swimming search/herding arcs (zero backwards drift) seamlessly handing off into Ch 4's capture or escape climax.

### Exact Files to Modify (Stage 2)
- `ts/episodes.ts` — `computeOrcaSpyCamMix`, `computeOrcaSpyhopSideLayout`, Ch 3 `u >= 0.58` active search/evasion trajectory + Ch 4 `t = 88 s` $C^0$ seam sync, and `resolveEpisodeFeatureWorldPos` side-view anchor mapping.
- `ts/render/episodes/cetaceanPack.ts` — `drawOrcaSpyhopSideStage` (natural + 5-layer X-Ray + waterline-clipped 2.5D water column) and aerial ↔ side-view pan/crossfade in `drawOrcaWaveWashEpisode`.
- `ts/renderer.ts` — hit-test target parity for `orca_wave_wash` when `spyCamMix > 0.5`.
- `ts/pwa.ts` — bump `SHELL_CACHE`.
- `tests/simulation.test.ts` — unit tests for: (1) `dot(velocity, heading) > 0` for all 4 orcas across Pass 3 `u >= 0.58`, (2) $C^0$ position continuity across `t = 88 s` (capture & escape), and (3) `computeOrcaSpyCamMix` determinism across chapter seeks.
- `REQUIREMENTS.md` — promote the final shipped behavior above.

---

## 3. Track Checklists

### Track A — UI, Routing & State Edge Cases
`N/A — no routes, URL parameters, localStorage keys, overlays, or history change.`

### Track B — Visual, Simulation & Standards Retrofit
- [x] **`dimensional-rendering-spec.md`:** Tier A/B/C shading on side-view lead orca, seal, 3 companion orcas, and 90% faceted underwater ice keel; zero `ctx.filter`; `surfaceY`-clipped 2.5D water column below waterline; synced hit-testing in side view.
- [x] **`x-ray-spec.md`:** `1 - 0.74 * xa` exterior fade in side view, translucent cyan glass shell + skull/melon/spine/heart, upright museum pills.
- [x] **`canvas-callouts-spec.md`:** side-view pills and spotlights clear live HUD insets and exclusions via `layoutXrayOrganPills`; zero overlap on `1280×800` and `390×844`.
- [x] **`episode-pacing-and-continuity-spec.md`:** `state.time`-driven ripples/ambient motion; $C^0$ continuity across Ch 1 camera transitions and Ch 3 → Ch 4 (`t = 88 s`) seam; narration timing untouched.
- [x] **`episode-platform-and-ux-spec.md`:** all 12 spotlights and clickable targets remain reachable and aligned in both aerial and side-view cameras.
- [x] **Factual claims & telemetry:** zero new unverified copy; spy-hop prey-identification & post-wash herding behavior grounded in Pitman & Durban (2012), *Marine Mammal Science* ("Cooperative hunting behavior, prey selectivity and prey handling by pack ice killer whales (*Orcinus orca*), type B, in Antarctic Peninsula waters").

---

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS (417/417 tests, 59 suites) | 2026-12-10 | All typechecks, builds, and unit tests pass |
| Live browser check (`1280×800` & `390×844`, Ch 1 spy-hop side-view + X-Ray, Ch 3→4 post-wash) | PASS | 2026-12-10 | 0 console/page errors; pill clearance & side-view hit-testing verified on both viewports |
| Local checkpoint commit (`fix(orca-spyhop-and-pursuit): implemented`) | `5c25896` | 2026-12-10 | Clean git tree on `20261210-orca-spyhop-and-pursuit` |
| `/check-code 20261210-deep-sea-stories-2.5d-rollout-review plans/fixes/orca-spyhop-and-pursuit` | PASS | 2026-12-10 | Reviewed `5c25896`, fixes verified at `4755201`; deferred: none |
| `/check-ui plans/fixes/orca-spyhop-and-pursuit 20261210-deep-sea-stories-2.5d-rollout-review http://localhost:8126/` | PASS | 2026-12-10 | Reviewed `5c25896`, fixes verified at `60401e5` (`v116` build, `1280×800` & `390×844`, 0 console/HTTP errors); deferred: none |
