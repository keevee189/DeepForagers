# Fix Spec: Lifelike 2.5D Render Engine v2 — Video-Review Workbench (`hero-25d-v2`)

> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` with `Status: Exploring`. Do not modify production code until signed off (*"Fix spec approved"*). Keep in `plans/fixes/<id>/` after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixes/shipped/<id>/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Approved | 2026-12-13 | *"fix spec approved"* — Scoped to **Wave A (Items 2, 3, 4, 5) + Item 1b (turn banking & spring-damper prey tentacles/ribbons)** on branch `20261213-hero-25d-v2`; full 10–16 node spine skinning deferred to Wave B follow-up. |
| 2a — Build & Polish | Done | 2026-12-13 | Wave A + Item 1b implemented; Vijay inspected live (*"the skin looks gorgeous :)"*, *"ready for review"*). |
| 2b — Checkpoint & Review | Done | 2026-12-14 | Commit (`fix(hero-25d-v2): implemented`): `13bdb28`, fixes at `1304f7c`; `/check-code` & `/check-ui` both `PASS`. |
| Archived | Done | 2026-12-14 | Archived to `plans/fixes/shipped/hero-25d-v2/` and merged into `20261213` (*"Ok. lets do it."*). |

- **Track:** `Track B — Visual / Simulation / Retrofit`
- **Governing standards (if Track B):** [`dimensional-rendering-spec.md`](../../../rules/standards/dimensional-rendering-spec.md), [`x-ray-spec.md`](../../../rules/standards/x-ray-spec.md), [`episode-pacing-and-continuity-spec.md`](../../../rules/standards/episode-pacing-and-continuity-spec.md), [`canvas-callouts-spec.md`](../../../rules/standards/canvas-callouts-spec.md)

---

## 1. Problem & Root Cause

Reviewing actual screen recordings of **Bull Sperm Whale (`whale`)**, **Bull Southern Elephant Seal (`seal`)**, and **Antarctic Orca Wave-Washing (`orca_wave_wash`)** revealed a gap between *having 2.5D primitives in code* and *reading as convincingly volumetric, tactile, and alive on playback*:

1. **Rigid hull + single tail hinge reads as a 2D cutout in motion:** Both `drawSpermWhale` (`ts/render/divers.ts:482–699`) and `drawElephantSeal` (`ts/render/divers.ts:987–1160`) draw their torsos as static bezier paths (`traceMainBody` / `traceBody`) with a single pivot hinge at the rear peduncle/flippers (`-74, 0` / `-54, 1`), rather than articulating along a curved spine or flexing into turns.
2. **Existing 2.5D caustics and bokeh are too faint to register strongly on video:**
   - `drawDorsalCaustics` (`ts/render/depth25d.ts:451–482`) is already called across all 8 divers and Orcas (`ts/renderer.ts:4802`), but renders 9 thin stroked bezier lines (`lineWidth 1.9–2.4 px`, `alpha <= 0.34–0.36`, fading out by `65 m`), which reads politely rather than as a living, shimmering underwater caustic net wrapping around a curved body.
   - `drawDepthSnowPass` (`ts/render/depth25d.ts:378–445`) already implements cached foreground bokeh (`getSoftSpriteAtlas`, zero live blur), yet plane separation between distant ridges/wildlife (`z > 0.4`), hero plane (`z = 0`), and foreground lens bokeh (`z < 0`) is subtle enough that viewers watching video did not register strong multi-plane depth.
3. **Clean vector fills lack tactile skin texture & dynamic lighting:**
   - Hero bodies use clean 4-stop linear gradients (`whale_main_ext_25d`, `seal_body_25d`) with zero procedural hide grain/mottling, so silhouettes still read slightly like textbook vector art.
   - Dorsal rim light (`ts/render/divers.ts:684–699`) is a static stroke along the back regardless of pitch angle, roll, or nearby bioluminescent prey, and benthic dives (`ts/renderer.ts:4393`) cast no soft contact shadow onto the mud ridge beneath the diver.
4. **Elephant Seal visual presence:** Video review specifically noted bumping the **Elephant Seal's scale and overhanging bull proboscis profile** (`ts/render/divers.ts:1017–1030`) alongside the 2.5D pass.

---

## 2. Investigation Workbench — All Recommendations (One-by-One)

This spec intentionally captures **every** recommendation from the video review plus our codebase audit and scientific/Canvas-2D pushback, so we can investigate each item one by one, decide which upgrades earn their complexity, and lock the final implementation scope before coding.

### Item 1 — Procedural Spine Kinematics, Dynamic Banking & Secondary Follow-Through
- **Original recommendation:**
  1. Model swimming creatures (especially Sperm Whale, Elephant Seal, Orcas) with **10–16 connected spine nodes** driven by a traveling sine wave increasing in amplitude toward the tail, skinning the body dynamically around those nodes so the torso bends into turns.
  2. Track simulated `roll` / `yaw` banking during turns, foreshortening body width (`Math.cos(yaw)`), swapping far/near pectoral fins with a subtle flank drop shadow.
  3. Add **spring-damper follow-through** on squid tentacles, octopus arms, and comb jelly ribbons so appendages whip/trail on acceleration.
- **Current state in codebase:**
  - Single-hinge peduncle/flipper rotation (`ts/render/divers.ts:544–545`, `1063–1074`).
  - Longitudinal roll foreshortening (`computeRollForeshortening`, `ts/render/depth25d.ts:86–95`) and darker far flippers/flukes (`ts/render/divers.ts:526–540`, `1047–1081`) **already exist**, but roll only activates during upside-down Colossal Squid capture / Elephant Seal sleep spiral—not during normal diving/repositioning turns, and near flippers cast no self-shadow onto the flank.
- **Science & engineering pushback / caveats:**
  - **Species-accurate swimming modes (do not apply one eel wave to everything):**
    - *Sperm Whale & Orca (oscillatory cetacean):* Anterior 55–60% of the torso/head is relatively rigid; dorsoventral flexion concentrates in the lumbar region, peduncle, and fluke pitch—plus gentle body-arc bend during pitch transitions (`FLUKING`, `REPOSITIONING`, `HUNTING` turns).
    - *Elephant Seal & Weddell Seal (lateral pelvic phocid):* Posterior spine sweeps *horizontally* side-to-side with alternating hind flippers—so side-view motion should convey subtle lateral pelvic torsion/foreshortening rather than exaggerated vertical dolphin waves.
    - *Benthic/pelagic prey & future sinuous divers (sharks, eels, sea otter):* True traveling spine waves shine here.
  - **X-Ray coupling invariant (high-risk edge case):** Any torso spline deformation **must** share a `sampleSpine(s)` transform with X-Ray organs (`drawWhaleOrgans`, myoglobin band), `projectDiverPoint` pill anchors (`ts/render/divers.ts:120`), and `SpotlightAnchor` offsets—otherwise organs and leader dots drift outside the bending skin in X-Ray mode.
- **Investigation questions to settle:**
  - [ ] Should we build a lightweight shared `ts/render/spine25d.ts` helper (cubic/polyline spine + normal offset skinning + `sampleSpine(s)` for X-Ray alignment), or start with a 3–4 control-point turn-bend + articulated lumbar/peduncle chain on Spermy & Elephant Seal?
  - [ ] Which prey appendages (Colossal/Warty Squid tentacles, Deep-Sea Octopus arms, Comb Jelly ribbons) benefit most from a cheap 2nd-order spring lag driven by velocity delta?
  - [x] **Decision:** **Split:** **Turn banking on normal dives + spring-damper prey tentacles/ribbons** (`1b`, zero X-Ray coupling risk) are **In Scope**; **full 10–16 node torso spine skinning + `sampleSpine(s)`** is **Deferred to Wave B** (re-evaluate after reviewing Wave A on video).

---

### Item 2 — Volumetric Lighting, Upgraded Surface Caustics & Contact Shadows
- **Original recommendation:**
  1. **Projected Underwater Caustics (`0–200 m`):** Generate a scrolling, sine-warped caustic light-web on a small offscreen canvas and composite directly onto the creature's back via `ctx.clip()` + `'overlay'`/`'screen'`.
  2. **Pitch-Aware Rim Lighting & Bioluminescent Bounce:** Tie dorsal highlight to pitch angle and depth; at depth (`> 250 m`), react subtly to nearby bioluminescent prey, comb jelly burglar alarms, or black smoker glow.
  3. **Contact & Self-Shadows:** Soft dark occlusion where jaw/flippers/dorsal ridge meet the body, plus a soft projected shadow onto the seafloor when cruising within `10–15 m` of the mud.
- **Current state in codebase:**
  - `drawDorsalCaustics` (`ts/render/depth25d.ts:451–482`) is already clipped onto all 8 Hero Divers (`0–65 m`) and Orcas, using 9 stroked bezier ribbons.
  - Dorsal rim light (`ts/render/divers.ts:684–699`) is a static stroke; no pitch-normal lighting, no bioluminescent bounce light on hero skin, no flipper self-shadow, and no seafloor contact shadow in `_drawSeafloor` (`ts/renderer.ts:4393`).
- **Science & engineering pushback / caveats:**
  - **Physics of caustic depth (`0–65 m` vs `0–200 m`):** Real surface-wave caustic focus networks wash out into diffuse downwelling blue light by `~30–65 m` (even in crystal-clear oligotrophic water, crisp moving webs vanish well above `100 m`). **Keep the physical fade ceiling around `65–85 m`** (not `200 m`), and instead make the `0–65 m` pattern *far richer and more legible* by replacing stroked lines with a **cached seamless Voronoi/interference caustic tile** (`offscreen canvas` + dual-layer counter-scrolling drift inside `ctx.clip()`).
  - **X-Ray compatibility:** Every caustic layer, rim stroke, self-shadow, and bounce glow must fade cleanly with `skinAlpha = Math.max(0.26, 1 - 0.74 * xa)` per `x-ray-spec.md`.
  - **Zero live blur:** Seafloor contact shadows and flipper occlusion shadows must use cached dark radial sprites or soft linear gradients—never `ctx.filter = 'blur(...)'` or heavy `ctx.shadowBlur`.
- **Investigation questions to settle:**
  - [ ] Compare a dual-scrolling cached Voronoi caustic tile vs. current `drawDorsalCaustics` at `10 m`, `35 m`, and `60 m` (both desktop `1280×800` and mobile `390×844`).
  - [ ] Prototype pitch-aware sun rim (`dot(surfaceNormal, sunDir)`) + proximity bioluminescent bounce when hunting glowing squid/jellies below `250 m`.
  - [ ] Add a seafloor contact shadow pass projected onto `computeBathymetryBaseDepthAtX` when diver/prey clearance is `< 15 m`.
  - [x] **Decision:** **In Scope (Wave A)** — dual-scrolling Voronoi caustic tile (`0–65/85 m`), pitch-aware rim + bioluminescent bounce (`> 250 m`), flipper occlusion, and cached radial seafloor contact shadow (`< 15 m` above mud).

---

### Item 3 — Five-Plane Parallax & Stronger Depth-of-Field Separation
- **Original recommendation:**
  - Split the canvas into 5 explicit Z-planes:
    1. `0.15×` — Distant abyssal trench ridges, ice-shelf keels, faint silhouettes of giant kelp/icebergs.
    2. `0.45×` — Mid-background neighbors tinted toward the current depth's water color.
    3. `1.0×` — Hero plane (sharpest contrast, highest saturation).
    4. `1.4×` — Foreground bubbles and fast-drifting marine snow.
    5. `1.8×` — Out-of-focus foreground bokeh particles (pre-rendered soft sprites, zero per-frame blur).
- **Current state in codebase:**
  - `ts/render/depth25d.ts` already implements Z-projected marine snow (`createDepthSnowField`, `drawDepthSnowPass` bg + fg passes), cached soft bokeh sprites (`getSoftSpriteAtlas`), and Z-tiered wildlife (`computeCreatureDepth`, `projectCreatureScreenX`, synced with hit-testing).
  - **What is actually missing or too subtle:**
    - We do **not** have a true `0.15×` deep background scenic silhouette plane (distant layered abyssal trench ridges / far under-ice keels / distant canyon walls) across the mid-water & benthic dive column.
    - Mid-background wildlife (`z > 0.34`) currently uses opacity fade (`depthHazeAlpha`) rather than blending hue/contrast toward the ambient water color, and foreground bokeh sprites (`fgRatio = 0.15`, `alpha 0.28–0.52`) read very subtly on compressed video.
- **Science & engineering pushback / caveats:**
  - **Readability & HUD safety (`dimensional-rendering-spec.md` §4 & §3.5):** Foreground bokeh must stay low-frequency and soft enough never to obscure X-Ray organs, clickable prey, or HUD pills, keep mobile throttling (`W <= 640`), and fade cleanly (`1 - 0.85 * xa`) in X-Ray mode.
  - **Dark-zone truthfulness:** No fake bright distant ridges in the `1,000 m+` pitch-black Midnight Zone—distant silhouettes only make physical sense in sunlit/twilight layers (`0–400 m`) or subtly backlit near hydrothermal/benthic horizons.
- **Investigation questions to settle:**
  - [ ] Add a subtle `0.15×` far-distance scenic silhouette layer (far ice keels in polar `0–180 m`, distant bathymetry ridge parallax layer behind the main seafloor) and tune foreground bokeh scale/contrast so the 5 planes unmistakably read on video.
  - [ ] Test true water-color atmospheric tinting on `z > 0.35` background wildlife (without losing clickability or silhouette clarity).
  - [x] **Decision:** **In Scope (Wave A)** — `0.15×` far terrain/ice silhouettes (`0–400 m` / backlit horizons only, none in pitch-black `1,000 m+` water), water-color atmospheric tinting on `z > 0.35` wildlife, and mobile-safe bokeh contrast tuning.

---

### Item 4 — Tactile Procedural Skin Grain & Surface Micro-Detail
- **Original recommendation:**
  - Generate tiny procedural textures once on an offscreen `<canvas>` and composite onto creature silhouettes to break the "clean vector" look:
    - **Sperm Whale:** Faint pale squid-sucker scars and mottled dark slate grain along head and flanks.
    - **Elephant Seal:** Wet, dappled hide sheen near the surface that darkens as it dives.
    - **Deep-Sea Jellies & Glass Squid:** Translucent inner-glow rims (`radialGradient`) with subtle refracted internal organs.
- **Current state in codebase:**
  - Body fills are clean 4-stop gradients (`whale_main_ext_25d`, `seal_body_25d`); Elephant Seal has 3 stroked neck scars (`ts/render/divers.ts:1146–1156`), and Sperm Whale has simple circular scar strokes, with no organic skin grain or wet-sheen modulation.
- **Canvas 2D engineering pushback (critical!):**
  - **Never use `globalCompositeOperation = 'source-atop'` directly on the main viewport `<canvas>`:** `'source-atop'` masks against *all non-transparent pixels already painted on the main canvas* (water column, light shafts, background wildlife), not just the hero!
  - **Safe 60 fps technique:** Pre-render tiny tileable offscreen grain/mottle `<canvas>` stamps once at startup → create a cached `CanvasPattern` → apply inside `traceBody(); ctx.clip();` with low-alpha `'overlay'` / `'soft-light'` (or `'source-over'`), anchored in local diver space so the skin texture **moves with the animal** (zero swimming-through-wallpaper "shower-door" artifact!), and multiply opacity by `skinAlpha` so it vanishes cleanly in X-Ray mode.
- **Investigation questions to settle:**
  - [ ] Build 2–3 cached procedural tile patterns (`slateMottlePattern` for cetaceans, `dappledHidePattern` for pinnipeds, `scaleShimmerPattern` for fish/tuna) and verify zero "shower-door" swimming artifacts when rotating/scaling.
  - [ ] Audit Glass Squid / Comb Jelly / Crown Jelly translucency rims for internal refraction readability at `1280×800` and `390×844`.
  - [x] **Decision:** **In Scope (Wave A)** — local-space cached `CanvasPattern` skin grain/wet sheen on **Sperm Whale & Elephant Seal** (zero "shower-door" drift, fades with `skinAlpha`), plus Glass Squid / Comb Jelly / Crown Jelly translucency rim audit.

---

### Item 5 — Fluid Micro-Interactions (Fluke Vortices & Rising Bubble Wobble) + Elephant Seal Silhouette Audit
- **Original recommendation:**
  1. **Seafloor Sediment Plumes:** Slow-billowing silt clouds that linger and curl upward when a diver or octopus brushes the mud. *(Partially shipped on benthic lunges—audit linger/curl readability!)*
  2. **Fluke Vortex Trails & Corkscrew Bubbles:** Hard tail kicks shed faint swirling hydrodynamic eddies; rising surface-dive bubbles wobble along tiny sinusoidal/corkscrew paths.
  3. **Elephant Seal Scale & Proboscis Profile:** Bump the Bull Elephant Seal's on-screen scale and refine its overhanging proboscis silhouette (`ts/render/divers.ts:1017–1030`) so it feels genuinely massive (~3–4 tons) and unmistakable on video.
- **Science & engineering pushback / caveats:**
  - **Bubble wobble physics (real & awesome!):** Rising air bubbles larger than `~1–2 mm` genuinely transition from straight rise to **zig-zag / helical (corkscrew) paths** due to wake vortex shedding—a subtle sinusoidal lateral oscillation scaled by bubble radius (`computeBoyleBubbleRadius`) is physically authentic!
  - **Clutter guardrail:** Keep fluke vortex wisps ultra-subtle and suppressed in Glide Mode (`effort === 0`) and X-Ray mode so they complement (never fight) bioluminescent wake sparkles and glide slipstream lines.
- **Investigation questions to settle:**
  - [ ] Audit Elephant Seal `baseScale`, `mobileScale`, and proboscis/neck-shield silhouette against Spermy and Weddell Seal at `1280×800` and `390×844`.
  - [ ] Add subtle vortex-curl wisps on high-effort fluke strokes and radius-scaled corkscrew wobble to rising Boyle bubbles.
  - [ ] Audit existing benthic silt plume lifetime, upward curl, and opacity near seafloor dives.
  - [x] **Decision:** **In Scope (Wave A)** — Elephant Seal scale & overhanging proboscis audit, radius-scaled corkscrew Boyle bubble wobble, subtle fluke vortex wisps (suppressed in Glide & X-Ray), and benthic silt curl audit.

---

### Item 6 — Optional WebGL Post-Processing Shader Layer *(Recommended: Skip / Park)*
- **Original recommendation:** Layer a lightweight WebGL post-processing `<canvas>` over the 2D canvas later for volumetric god-rays or underwater refraction ripples.
- **Pushback:** High architectural cost for marginal gain—introduces WebGL context-loss recovery (`webglcontextlost`), dual-canvas DPR sync, mobile GPU fill-rate overhead, and headless Chromium variance in `/check-ui`. Cached Canvas 2D patterns and offscreen sprites already give 90%+ of the visual payoff at 60 fps with zero extra pipeline.
- **Decision:** `Parked (revisit only if Items 1–5 leave a clear gap Canvas 2D cannot solve)`

---

## 2b. Planned Rollout Strategy & Candidate Files Touched (Once Scoped)

When we return to investigate and pick the winners from Items 1–5, split cleanly into two low-risk waves (piloted on **Spermy + Elephant Seal** first, then shared across the remaining divers and **Orca Wave-Washing**):

- **Wave A (Highest visible payoff, zero X-Ray re-rigging):**
  - Item 2 (Voronoi caustic tile + pitch/biolum-reactive rim + seafloor contact shadow)
  - Item 4 (local-space cached `CanvasPattern` skin grain & wet sheen)
  - Item 3 (far `0.15×` parallax silhouettes + bokeh contrast tuning)
  - Item 5 (Elephant Seal scale/proboscis audit + corkscrew bubble wobble + subtle fluke vortices)
- **Wave B (Deepest motion leap, requires spine-coupled X-Ray):**
  - Item 1 (species-accurate articulated spine kinematics + spine-coupled X-Ray organ/pill projection + spring-damper prey tentacles + turn banking)

**Candidate files:**
- `ts/render/depth25d.ts` — Voronoi caustic tile cache, procedural `CanvasPattern` skin textures, contact-shadow sprite, far-plane parallax helpers, optional spine/spring math.
- `ts/render/divers.ts` — Pilot upgrades on `drawSpermWhale` and `drawElephantSeal` (then extend to remaining 6 divers).
- `ts/renderer.ts` — Seafloor contact shadow pass, `0.15×` distant terrain/ice silhouette layer, corkscrew bubble wobble, benthic silt curl tuning, ambient wildlife water-tint & Orca/prey spring-damper trails.
- `ts/render/episodes.ts` (or cetacean episode pack) — Apply refined dorsal caustics / spine flexion to **Episode 6 (Orca Wave-Washing)** if selected.
- `tests/simulation.test.ts` (or dedicated `tests/depth25d.test.ts`) — Pure math tests for any new spine sampling, pitch-rim lighting, or contact-shadow projections.

---

## 3. Track Checklists

### Track A — UI, Routing & State Edge Cases
- `N/A — Pure visual/rendering & kinematic upgrade (Track B); no URL routes, history entries, localStorage flags, or modal focus flows change.`

### Track B — Visual, Simulation & Standards Retrofit
- [x] **Applicable `rules/standards/*.md` invariants:**
  - `dimensional-rendering-spec.md`: Tier A/B/C parity, consistent single light source per scene, zero live `ctx.filter = 'blur(...)'`, cached sprites/patterns for crowds & textures, mobile throttling (`W <= 640`), synced 2.5D hit-testing (`projectCreatureScreenX`).
  - `x-ray-spec.md`: All new skin grain, caustics, rim highlights, self-shadows, and vortices fade cleanly with `skinAlpha = 1 - 0.74 * xa`; any articulated spine keeps organs and pill anchors strictly inside the radiographic glass shell.
  - `episode-pacing-and-continuity-spec.md`: All caustic scroll, vortex decay, bubble wobble, and ambient motion driven by continuous `state.time` (zero freezes on holds, $C^0$ continuity across phase transitions).
  - `canvas-callouts-spec.md`: No change to HUD/pill exclusion zones; verify X-Ray pills stay clear if Elephant Seal scale increases.
- [x] **Factual claims & telemetry:**
  - Caustic depth fade stays physically grounded (`0–65/85 m`, not `200 m`); spine kinematics match species biomechanics (cetacean lumbar/peduncle heave vs. phocid lateral pelvic oscillation); no unverified telemetry claims introduced.

---

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-14 | 460/460 unit tests (67 suites) passed at `1304f7c` (including `tests/depth25d.test.ts` & `tests/standards-sync.test.ts`) |
| Live browser check (`1280×800` & `390×844`; Spermy, Elephant Seal, Orca; Natural + X-Ray) | PASS | 2026-12-14 | 0 console/page/HTTP errors; Voronoi caustics, local-space skin grain, `0.15×` ice keels, and X-Ray pills verified |
| Local checkpoint commit (`fix(hero-25d-v2): implemented`) | PASS | 2026-12-14 | `13bdb28` (fixes verified at `1304f7c`) |
| `/check-code 20261213` | PASS | 2026-12-14 | Reviewed 13bdb28, fixes verified at 1304f7c; Must-Fix: 0; deferred: Wave B full spine skinning, Item 6 WebGL post-processing |
| `/check-ui plans/fixes/hero-25d-v2 20261213 http://127.0.0.1:8124` | PASS | 2026-12-14 | Reviewed 13bdb28 (built from 13bdb28); Must-Fix: 0; deferred: none (60 Hz smoothness not measurable in headless SwiftShader) |
