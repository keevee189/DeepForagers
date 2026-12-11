# Fix Spec: Orca Side-View Anatomy, 2.5D Spy-Hop Stage & Aerial Seal Wake (`orca-side-view-25d-and-seal-wake`)

> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` with `Status: Exploring`. Do not modify production code until signed off (*"Fix spec approved"*). Keep in `plans/fixes/<id>/` after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixes/shipped/<id>/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Approved | 2026-12-10 | "fix spec approved" |
| Implemented | Done | 2026-12-10 | Commit (`fix(orca-side-view-25d-and-seal-wake): implemented`): `a33114b` (fixes verified at `62fab15`) |
| Archived | Done | 2026-12-10 | "verified, archive the fix" |

- **Track:** `Track B — Visual / Simulation / Retrofit`
- **Governing standards (if Track B):** [`dimensional-rendering-spec.md`](../../../../rules/standards/dimensional-rendering-spec.md), [`x-ray-spec.md`](../../../../rules/standards/x-ray-spec.md), [`episode-pacing-and-continuity-spec.md`](../../../../rules/standards/episode-pacing-and-continuity-spec.md), [`canvas-callouts-spec.md`](../../../../rules/standards/canvas-callouts-spec.md)

## 1. Problem & Root Cause
Visual inspection of the updated Orca Wave-Wash episode (`ts/render/episodes/cetaceanPack.ts`) revealed three rendering defects:

1. **Side-view orca anatomy & palette mismatch (`drawSideProfileOrca`, `ts/render/episodes/cetaceanPack.ts:1643-1744`):**
   - **Non-orca silhouette (`L1668-1682`):** The snout tapers to a pointed fish-like tip (`moveTo(0.48, 0.02)`) instead of a blunt, rounded melon dome and subtle lower jaw; the dorsal fin is a straight-edged triangle (`lineTo(-0.13, -0.34)`) placed too far back like a shark fin; the tail is a vertical V-shaped fish tail (`-0.56, ±0.11`) instead of horizontal cetacean flukes viewed in ¾-side profile; and the pectoral flippers are plain tilted ovals (`ellipse(0.18, 0.12, 0.095, 0.048)`) rather than broad, swept-back paddle flippers merged into the shoulder.
   - **Wrong coloring & unclipped markings (`L1697-1742`):** Uses a smooth whole-body vertical gradient (`#0f172a` → `#1e293b` → `#f1f5f9` → `#cbd5e1`) instead of the crisp, body-clipped Type B1 Antarctic Orca layers used in `drawAerialOrca` (`L870-L991`). The grey saddle oval is unclipped and pokes outside the back silhouette, the eye is drawn oversized above the eye patch instead of tucked ahead/below it, the submerged half below `surfaceY` lacks the glacial-teal water veil and caustic shimmer, and Tier B companion pod members (`L1698`) render as flat solid `#1e293b` cutouts with zero markings or shading.

2. **Flat 2D spy-hop side stage (`drawOrcaSpyhopSideStage`, `ts/render/episodes/cetaceanPack.ts:1952-2184`):**
   - Missing Tier C background depth planes (no distant atmospheric-hazed Antarctic tabular icebergs/pack-ice on the horizon and no deep-hazed submerged ice keels).
   - Missing sunlit water-column god-ray light shafts and waterline underside reflection band.
   - Tabular ice floe (`L2035-2070`) is a flat rounded rectangle over a 6-vertex polygon with straight wireframe lines, lacking snow-bevel shading and subsurface caustic mottling.
   - Waterline emergence (`L2158-2162`) has only a single thin oval ring with no foaming collar or cascading water droplets, and below-surface 2.5D foreground bokeh is sparse because half the particle field is clipped above `surfaceY`.

3. **Aerial seal wake & dorsal highlight look like sticks (`drawAerialWeddellSeal`, `ts/render/episodes/cetaceanPack.ts:1083-1095, 1175-1182`):**
   - The swimming V-ripple wake (`L1086-1094`) is drawn *before* `ctx.scale(1.74, 1.48)`, starting at `(8, ±5)` inside the seal's scaled torso as two rigid, nearly straight, uniform `2.0px` lines at `0.62` opacity with no fade-out. Combined with the straight pale dorsal highlight (`L1175-1182`), it reads like sticks skewering the seal's body.

## 2. Proposed Fix & Files Touched
- **Files touched:** `ts/render/episodes/cetaceanPack.ts` (no changes to narration, callout copy, telemetry, or hit-test contracts).

1. **Rebuild `drawSideProfileOrca` (Tier A & B) with authentic anatomy and `drawAerialOrca` Type B1 layering:**
   - **Silhouette:** Blunt rounded melon dome + subtle lower jaw; tall, broad-based, gently curved falcate dorsal fin; tapered caudal peduncle; ¾-side horizontal cetacean flukes flexing with `time`; broad swept-back paddle pectorals merged into the shoulder (darker far flipper `#050c16` behind body, near flipper `#08121e` with rim highlight).
   - **Body-clipped Type B1 layers (matching `drawAerialOrca`):** Deep charcoal-ink base (`#08121e` / `#061524`), clipped two-tone charcoal-slate dorsal cape (`rgba(38, 60, 82, 0.48)`), crisp ventral chin-to-flank-lobe cream/white patch (`#f8f4e8` with shadowed lower edge, not a whole-body gradient), elongated slanted warm diatom-gold eye patch (`#f5e4b2`) with small dark eye + specular dot tucked ahead/below it, swept-back chevron saddle patch (`rgba(238, 228, 200, 0.50)`) behind the dorsal fin, and sunlit top-left rim highlight.
   - **Waterline split & Tier B companions:** Apply a glacial-teal underwater veil and dappled caustic shimmer to the submerged lower portion below `surfaceY`; render Tier B companion pod orcas with shaded/hazed Type B1 markings and depth attenuation instead of flat `#1e293b` cutouts.
   - **X-Ray compatibility:** Preserve `1 - 0.74 * xrayAlpha` (Tier A) and `1 - 0.65 * xrayAlpha` (Tier B) skin fade and all existing organ anchor coordinates (`melon`, `skull`, `heart`, `spine`).

2. **Upgrade `drawOrcaSpyhopSideStage` to full 2.5D (`dimensional-rendering-spec.md`):**
   - **Tier Map:**
     - **Tier A (Hero):** Lead spy-hopping Type B1 orca + Weddell seal atop the floe.
     - **Tier B (Supporting):** 3 underwater companion pod orcas + foreground tabular ice floe.
     - **Tier C (Background):** Distant atmospheric-hazed tabular icebergs/pack-ice on the horizon, deep-hazed submerged ice keels, sunlit water-column god-ray shafts, and marine-snow/ice-crystal depth particles.
   - **Scene depth:** Add subtle polar cloud strata and hazed horizon tabular icebergs above `surfaceY`; add angled sunlit god-ray shafts from the low top-left sun (`viewportWidth * 0.18`) and a waterline underside reflection band below `surfaceY`.
   - **Ice floe & emergence physics:** Sculpt the floe freeboard with top-lit snow bevels and shadowed underside lip, and add translucent caustic mottling to the submerged ice apron. Add a foaming waterline collar, expanding ripple rings, and `time`-driven cascading droplets around the emerging head.
   - **2.5D bokeh:** Strengthen below-surface 2.5D foreground depth-plane bokeh using cached offscreen sprites from `ts/render/depth25d.ts` (zero live `ctx.filter` blurs, throttled on mobile `W <= 640`, fading cleanly with `1 - 0.85 * xrayAlpha`).

3. **Replace rigid V-wake lines on both aerial Weddell seal (`drawAerialWeddellSeal`) and Ch 1–2 surging orcas (`drawOrcaWaveWashEpisode`) with vanishing bubble streams:**
   - Replace the V-ripple stroke lines on the swimming seal and the straight `lineTo` Kelvin V-wake lines behind the Ch 1–2 surging orcas with `time`-driven, animated V-arm bubble streams (`d = Math.pow(t, 1.55)`, `alpha = Math.pow(1 - t, 1.5..1.6)`) that are dense close to the animal, diminish in density and opacity with distance, and disappear cleanly at the far end. Keep the central hind-flipper bubble trail and softened dorsal sheen (`0.24` opacity) on the seal.

## 3. Track Checklists

### Track A — UI, Routing & State Edge Cases
N/A — Pure visual/rendering fix in `ts/render/episodes/cetaceanPack.ts`; no routing, URL parameter, `localStorage`, or overlay/focus changes.

### Track B — Visual, Simulation & Standards Retrofit
- [x] **Applicable `rules/standards/*.md` invariants:**
  - [x] **Tier map:** Tier A (lead orca, Weddell seal), Tier B (3 companion pod orcas, tabular ice floe), Tier C (horizon icebergs/pack-ice, deep-hazed underwater ice keels, god-ray shafts, depth particles).
  - [x] **Hero (Tier A):** Form/countershading, top-left highlight + rim light, body-clipped Type B1 markings, near/far pectoral flippers, eye specular dot.
  - [x] **Supporting actors (Tier B):** Shaded/hazed Type B1 companion pod orcas and beveled/caustic-mottled ice floe; individuals remain readable against the water.
  - [x] **Background (Tier C):** Atmospheric/water depth haze applied to horizon icebergs and deep submerged keels.
  - [x] **Scene depth & one light source:** Water depth gradient, angled god-ray shafts from the top-left low sun, and waterline underside reflection band.
  - [x] **Zero live blur filters & `state.time` ambient motion:** All foreground bokeh uses cached offscreen sprites (`ts/render/depth25d.ts`), mobile-throttled (`W <= 640`), and all motion (flukes, ripples, droplets, shafts) is driven by `time`.
  - [x] **X-Ray compatible:** Natural skin/markings fade cleanly (`1 - 0.74 * xrayAlpha` Tier A, `1 - 0.65 * xrayAlpha` Tier B); X-Ray off restores full natural view.
  - [x] **Readability:** Clear silhouettes and HUD-safe framing at `1280×800` and `390×844`.
- [x] **Factual claims & telemetry:** N/A — no narration, callout copy, or telemetry numbers changed.

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS (417/417, 59 suites) | 2026-12-10 | Zero type, build, or test errors |
| Live browser check (`1280×800` & `390×844`; routing/`Esc`/Back if Track A) | PASS | 2026-12-10 | Verified Ch 1 side-view orca + 2.5D stage (natural & X-Ray), Ch 4 aerial swimming seal wake, and `390×844` mobile framing; 0 console errors, 0 failed network requests |
| Local checkpoint commit (`fix(orca-side-view-25d-and-seal-wake): implemented`) | Done | 2026-12-10 | `a33114b` (review fixes at `62fab15`) |
| `/check-code d64d02c plans/fixes/orca-side-view-25d-and-seal-wake` | PASS | 2026-12-10 | Reviewed `a33114b`, fixes verified at `62fab15`, bubble-wake update verified at `79c09b8`; deferred: none |
| `/check-ui plans/fixes/orca-side-view-25d-and-seal-wake 20261210 http://localhost:8123` | PASS | 2026-12-10 | Reviewed `a33114b` (2.5D side-view spy-hop, underwater apron, Ch 4 swimming seal wake, X-Ray, `390×844` mobile, Atlas/Thresher regression all pass with 0 console/network errors; `rAF` quantitative smoothness unmeasured in sandbox); deferred: none |
