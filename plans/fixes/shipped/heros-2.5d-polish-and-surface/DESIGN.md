# Fix Spec: Hero Divers 2.5D Polish, Anatomical Accuracy & Surface/Atmosphere Upgrade (`heros-2.5d-polish-and-surface`)

> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` with `Status: Exploring`. Do not modify production code until signed off (*"Fix spec approved"*). Keep in `plans/fixes/<id>/` after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixes/shipped/<id>/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Approved | 2026-12-08 | "Fix spec approved" — 2-phase execution: Pass A (accuracy/parity/bugfixes) → user playtest → Pass B (3/4 horizontal cetacean flukes, Bluefin Tier C background schoolmates, B1 surface/atmosphere, B2 #1 & #4) → user playtest → checkpoint commit + /check-code & /check-ui. |
| Implemented | Done | 2026-12-08 | Checkpoint commit `df7bfc8` (`fix(heros-2.5d-polish-and-surface): implemented`), post-review fixes at `3010b6b`. |
| Archived | Done | 2026-12-08 | "weverified, archive the fix" |

- **Track:** `Track B — Visual / Simulation / Retrofit` *(plus minor copy/HUD bugfixes noted below)*
- **Governing standards:** [`dimensional-rendering-spec.md`](../../../../rules/standards/dimensional-rendering-spec.md), [`x-ray-spec.md`](../../../../rules/standards/x-ray-spec.md), [`canvas-callouts-spec.md`](../../../../rules/standards/canvas-callouts-spec.md), [`plans/2.5d-migration-blueprint.md`](../../../2.5d-migration-blueprint.md)

---

## 1. Problem & Root Cause

Live visual inspection of all **8 Hero Divers** (`http://localhost:8123/` at `1280×800`, 0 console errors) plus a code-level audit of `ts/renderer.ts`, `ts/render/divers.ts`, `ts/render/creatures.ts`, and `ts/simEngine.ts` surfaced three categories of remaining work after the initial 2.5D rollout (`plans/product-features/shipped/spermy-in-2.5d/` and `plans/product-features/shipped/heros-in-2.5d/`):

### 1A. Missed 2D → 2.5D Migrations
1. **Waterline (`_drawSurfaceWaves`, `ts/renderer.ts:2780-2800`):** Still a single flat `4 px` sine-wave stroke (`rgba(210, 248, 255, 0.85)`). Missing multiplane swells, perspective underside surface band, foam crests, and specular glitter.
2. **Sky, Clouds, Mountains & Icebergs (`_drawSkyAndSurface`, `ts/renderer.ts:2494-2777`):**
   - `cameraX` is not passed to `_drawSkyAndSurface`, so distant peaks, far icebergs, floating icebergs, and temperate clouds are locked to screen space with zero horizontal parallax when the diver swims.
   - Temperate Pacific/Atlantic clouds are flat stacked white ovals; polar auroras are flat `30 px` stroke ribbons; seabirds are flat `2 px` `"M"` strokes; floating icebergs have only 2 flat facets with no waterline collar or crystalline rim bevels.
3. **God-Rays (`_drawGodRays`, `ts/renderer.ts:2895-2928`):** All 7 sunbeams sit on one screen-locked depth plane (`width * (0.08 + i * 0.145)`) with hard linear edges and zero `cameraX` parallax.
4. **Particles & Bubbles (`_drawParticles`, `ts/renderer.ts:3560-3601`):** Non-Boyle bubbles, blowhole spouts, splashes, ink, and silt are flat solid `ctx.arc` circles with no spherical highlight, rim, or depth-plane variation.
5. **Standard Sonar Rings (`_drawSonarWaves`, `ts/renderer.ts:3502-3555`):** Sperm Whale codas/buzzes and standard echolocation arcs are still flat 2D circular strokes (`ctx.arc`), unlike Narwhal's foreshortened 2.5D rings (`computeSonarRingRadii`).
6. **2.5D Creature Spotlight Projection Bug (`_resolveSpotlightScreenPos`, `ts/renderer.ts:3626-3641`):** Creature-anchored Phenomenon Spotlights still compute `sx = creature.x - state.cameraX` instead of `projectCreatureScreenX(...)`, causing spotlight halos to drift off-target from 2.5D parallaxed wildlife.
7. **Roll Foreshortening Missing on 6 of 8 Divers (`ts/render/divers.ts`):** `computeRollForeshortening` is only wired into `drawSpermWhale` and `drawElephantSeal`—missing on Weddell Seal, Narwhal, Emperor Penguin, Leatherback Turtle, Cuvier's Beaked Whale, and Pacific Bluefin Tuna.
8. **Flat Secondary Fins, Cones & Small Ambient Wildlife:**
   - Bluefin Tuna 1st/2nd dorsal & anal fins (`#1e3a5f` / `#2c5282`) and Leatherback flippers use flat solid fills.
   - Emperor Penguin underwater vision cone (`ts/render/divers.ts:2456-2469`) is a flat 2D triangle.
   - Small ambient wildlife/prey (krill swarms, surface baitfish ovals, ambient orca silhouettes, small deep glowing squids, dumbo octopuses) still read flat compared to the 2.5D heroes.
9. **Minor Double-Multiply on Dorsal Caustics during X-Ray Fade (`ts/render/divers.ts`):** Several divers set `ctx.globalAlpha *= skinAlpha` and also multiply `causticAlpha` by `skinAlpha` (`drawElephantSeal`, `drawBeakedWhale:3395`, `drawBluefinTuna:3941`, `drawLeatherbackTurtle:2947`, `drawEmperorPenguin:2518`), creating a slight `skinAlpha²` fade curve during X-Ray transitions.

### 1B. Visual & Anatomical Inaccuracies in Current 2.5D Objects
1. **Leatherback Turtle — Far Front Flipper Reads as a Shark Dorsal Fin (`ts/render/divers.ts:2909-2919`):**
   - `quadraticCurveTo(10 + flapX * 0.6, -44 - flapY * 0.85, -18 + flapX, -58 - flapY)` keeps the far flipper tip permanently pointing straight upward (`y = -30` to `-86`) above the carapace instead of sweeping behind the torso in perspective with the figure-8 wing stroke.
   - Hind flippers (`ts/render/divers.ts:2921-2931`) read as tiny stiff horizontal tabs.
2. **Emperor Penguin — Far Hydrofoil Wing Reads as a Dorsal Fin (`ts/render/divers.ts:2481-2488`):**
   - `lineTo(-10, -34 + flap * (sliding ? 4 : 12))` holds the far wing permanently pointing up (`y = -22` to `-46`) above the back with flat `#080e1c` fill and no shoulder separation.
3. **Bull Southern Elephant Seal — Missing Bull Proboscis & Fish-Tail Hind Flippers (`ts/render/divers.ts:976-1038`):**
   - Snout (`(78, -14)` to `(78, -2)`) is a small rounded bump (reads female/juvenile) rather than an adult bull's unmistakable overhanging inflatable proboscis.
   - Hind flippers (`ts/render/divers.ts:1020-1038`) form a symmetrical V-shaped fish/cetacean tail fork rather than twin overlapping, scalloped pinniped hind flippers.
4. **Weddell Seal — Fish-Tail Hind Flippers & Stray Cyan Tail Ring (`ts/render/divers.ts:1367+`):**
   - Hind flippers also read as a tiny flat forked fish tail instead of splayed seal hind flippers; a flat cyan ring at the tail base reads as a floating geometry/UI artifact.
5. **Cuvier's Beaked Whale — Unclipped Pale Head Ellipse, Tiny Fluke & Sleep-Mode Contradiction (`ts/render/divers.ts:3384-3391`):**
   - Pale scarred head ellipse (`ellipse(86, -5, 25, 10)`) is not clipped to `traceBody()`, allowing it to bleed outside the snout/jawline when the mouth opens.
   - Tail fluke is disproportionately small/thin with a harsh peduncle seam.
   - In surface Sleep mode (`1 m`), the whale floats half above the flat waterline with a bright white streak and a `"Flippers tucked!"` badge even while its pectoral flipper is visibly extended downward.
6. **Sperm Whale & Arctic Narwhal — Harsh Peduncle Seam & Narwhal Artifacts:**
   - Both show a sharp color/geometry step where the tail peduncle meets the torso (reads pasted on).
   - Narwhal shows a bright cyan peduncle dot and emitted duplicate `"5° Laser Sonar"` floating tags simultaneously.
7. **Pacific Bluefin Tuna — Flat Gill Operculum & Sleep/Ram-Cruise Fin Crease (`ts/render/divers.ts:3813+`):**
   - Gill operculum is a single curved stroke line without recessed 3D depth.
   - In Sleep/Ram-Cruise (`20 m`), the pectoral fin drops downward with a sharp crease while 2nd dorsal/anal fins read as flat rounded stubs.
8. **Ambient Deep Cetacean Silhouette (Penguin Deep ~466 m):**
   - An ambient gray whale/dolphin silhouette showed an awkward bulbous head lump and stiff flat fins (inspect `ts/render/creatures.ts` whale/dolphin branch).

### 1C. Bonus Non-2.5D Bugs Caught During the Live Sweep
1. **Wrong Species Name in Deep Story Dock Copy (`ts/simEngine.ts:3468`):**
   - Fallback horizontal-foraging narration reads *"Leveling out near ... m, our sperm whale glides horizontally..."* even when diving as the Leatherback Turtle.
2. **HUD Overlap on Emperor Penguin:**
   - Yellow status pill (`Compressible Air Sacs & Rigid Avian...`) overlapped the bottom story card heading, and the `Icefish` X-Ray label overlapped the penguin body.

---

## 2. Proposed Fix & Sparklier 2.5D Surface/Ocean Ideas

### Suggested Implementation Structure (can be done in 2 clean passes or combined)

#### Pass A — Anatomical Accuracy, Missed 2.5D Parity & Bugfixes (100% Factually Grounded)
- **Fix all 8 anatomical/visual inaccuracies (§1B):**
  - Re-rig **Leatherback** and **Emperor Penguin** far flippers to sweep cleanly in sync with the near-flipper stroke in 3/4 perspective (never pointing up like a dorsal fin); sculpt Leatherback hind paddles and Penguin wing bevels.
  - Sculpt **Bull Elephant Seal** overhanging proboscis and replace both **Elephant Seal** and **Weddell Seal** V-fork tails with twin overlapping, scalloped pinniped hind flippers; remove Weddell stray cyan tail ring.
  - Clip **Cuvier's Beaked Whale** pale head gradient to `traceBody()`, broaden/blend tail fluke, fix surface Sleep submergence + flipper-tuck badge parity.
  - Smooth peduncle-to-torso shading transitions on **Sperm Whale** and **Narwhal**; remove stray Narwhal peduncle dot and deduplicate `"5° Laser Sonar"` tag.
  - Add 3D recessed gill operculum shading and gradient/rim-lit dorsal/anal/pectoral fins to **Bluefin Tuna**.
  - Audit and clean up ambient deep whale/dolphin sprite + flat krill/baitfish/small-squid sprites in `ts/render/creatures.ts`.
- **Wire missed 2.5D parity (§1A):**
  - Fix `_resolveSpotlightScreenPos` (`ts/renderer.ts:3638`) to use `projectCreatureScreenX(...)` in `isHero25d` mode.
  - Wire `computeRollForeshortening` to the remaining 6 divers in `ts/render/divers.ts`.
  - Fix `skinAlpha²` double-multiply on dorsal caustics across divers.
  - Upgrade `_drawSonarWaves` to use foreshortened 2.5D ellipses (matching `computeSonarRingRadii`).
- **Fix bonus bugs (§1C):**
  - Replace hardcoded `"our sperm whale"` at `ts/simEngine.ts:3468` with the active diver's species name/behavior.
  - Fix Emperor Penguin yellow status pill vs. bottom story card clearance.

#### Pass B — Sparklier 2.5D Surface, Sky & Ocean Atmosphere

##### B1. 100% Factually Grounded Upgrades
1. **Snell's Window & Underside Surface Mirror (0–25 m):** Replace the single `4 px` wave line in `_drawSurfaceWaves` with 3 parallax wave planes (far hazy swell, mid translucent crest, near foam/specular ribbon) plus a perspective-foreshortened shimmering silver-cyan underside ceiling (total internal reflection outside the ~97° Snell's cone) with golden-white sun glitter dancing beneath the waves.
2. **True Multiplane Parallax Polar & Pelagic Horizons:** Pass `cameraX` into `_drawSkyAndSurface` and `_drawGodRays` so distant mountain ranges (`0.08×`), far hazy icebergs (`0.18×`), foreground faceted icebergs (`0.32×`, with glowing turquoise submerged keels, wave-cut waterline notches, and brash-ice chunks), volumetric sunlit/under-shaded clouds, and 2-plane god-rays glide with genuine parallax.
3. **Volumetric Polar Aurora Curtains & Wind Spindrift:** Replace flat `30 px` aurora strokes with vertical magnetic-field curtain rays shimmering across 2 depth planes (reflecting real ~100–300 km vertical emission curtains) + subtle wind-blown spindrift off polar wave crests.
4. **3D Fast-Ice Breathing Holes & Brine-Slush Collars:** Add a perspective underside edge, translucent turquoise fracture planes, and floating platelet ice inside the Weddell Seal, Narwhal, and Emperor Penguin fast-ice holes.
5. **Habitat-Accurate Surface Texture:**
   - *Temperate/Pelagic (Bluefin, Leatherback, Beaked Whale):* Subtle drifting kelp/Sargassum patches near `0–8 m` and sunlit surface baitfish glints.
   - *Polar (Sperm Whale, Seals, Narwhal, Penguin):* Floating pancake/brash ice bobbing on the swell.
6. **Refractive 3D Bubbles & Volumetric Blowhole Mist Plumes:** Upgrade `_drawParticles` bubbles to translucent spheres with curved specular crescents (and slight oblate-spheroid wobble on larger bubbles > 2 mm), and turn whale blowhole spouts into multi-puff expanding vapor plumes.

##### B2. Awesome ~80% Factually Accurate Storytelling Ideas *(USER SELECTIONS LOCKED FOR PASS B)*
> **Factuality Note:** Each item below is inspired by a real physical or biological phenomenon, but visually heightened beyond what a naked human eye would literally see in the ocean, to make invisible science legible.

1. **[INCLUDED] Visible Acoustic Echo-Return Shimmer on Prey *(~80% factual)*:**
   - *Reality:* Echolocation sound waves and their echoes are invisible.
   - *Storytelling payoff:* Briefly tracing a faint golden/cyan 3D contour highlight on a Colossal Squid or lanternfish school when a Sperm Whale, Narwhal, or Beaked Whale sonar pulse strikes it visually communicates how toothed whales "see" shape and distance in pitch darkness.
2. **[CUT] Extended Cathedral Sunbeams Down to ~180–220 m *(~80% factual)*:**
   - *Reality:* Distinct crepuscular rays diffuse into uniform blue light by ~30–60 m in open ocean (shallower in plankton-rich polar water).
   - *Storytelling payoff:* Multiplane parallaxed light shafts lingering softly down to ~180–220 m before dissolving into twilight amplify vertical scale and plunge drama.
3. **[CUT] Sparkling Bioluminescent Slipstream Wake on Fast Deep Dives *(~80% factual)*:**
   - *Reality:* Shear-triggered dinoflagellate bioluminescence is real (especially 0–200 m and in patchy deep layers), but usually fainter and more sporadic than a continuous glowing trail.
   - *Storytelling payoff:* Subtle depth-tapered bioluminescent sparkles peeling off flipper tips and flukes during fast dives or lunges immediately convey 3D velocity in the Midnight Zone.
   - *Note:* A bioluminescent wake (`emitBiolumWake`, spotlight `biolum_wake`) already ships since 2026-11-26; this item cut only a stronger, slipstream version.
4. **[INCLUDED] Visible Thermocline "Glass Lens" Optical Shimmer *(~80% factual)*:**
   - *Reality:* Thermoclines/haloclines do create real schlieren-like refractive waviness (divers see blurry "heat-haze" ripples), though rarely as a luminous cyan/indigo ribbon.
   - *Storytelling payoff:* Upgrading `_drawThermoclineBand` into a 2.5D undulating refractive shimmer layer makes punching through the `230 m` density boundary feel tangible.

##### Pass A Playtest Additions Folded into Pass B
- **All Cetacean 3/4 Horizontal Flukes (`ts/render/divers.ts`, `ts/render/creatures.ts`):** Replace symmetric vertical V-fork tails with species-accurate 3/4 horizontal flukes (Narwhal convex "butterfly" fan with central notch, Cuvier's Beaked Whale notchless ziphiid trailing arc, Sperm Whale notched triangular flukes, plus ambient Beluga/Orca/Bottlenose/Sperm Whale).
- **Pacific Bluefin Tuna Background Schoolmates (`ts/renderer.ts`):** Add subtle hazy Tier C distant bluefin silhouettes cruising in loose diagonal formation behind the hero (fading cleanly during X-Ray).

### Planned Files Touched (once approved)
- `ts/renderer.ts` (`_drawSkyAndSurface`, `_drawSurfaceWaves`, `_drawFastIceCeiling`, `_drawGodRays`, `_drawThermoclineBand`, `_drawSonarWaves`, `_drawParticles`, `_resolveSpotlightScreenPos`, call sites)
- `ts/render/divers.ts` (all 8 diver anatomy/fin/roll-foreshortening/caustic fixes)
- `ts/render/creatures.ts` (ambient deep whale/dolphin + small krill/baitfish/squid 2.5D polish)
- `ts/render/depth25d.ts` (any new pure helpers for surface/Snell/bubble/echo rendering, unit-tested)
- `ts/simEngine.ts` (line 3468 Leatherback horizontal foraging Story Dock copy fix; Beaked Whale sleep flipper-tuck state; Narwhal duplicate sonar tag guard)
- `ts/ui/controllers.ts` (`_animateStoryToArchive` ghost pill clearance above `.story-title`)
- `ts/pwa.ts`, `index.html` (`SHELL_CACHE` and `app.js` cache-buster bump)
- `tests/depth25d.test.ts` (unit tests for any new pure helpers + spotlight projection parity)
- `tests/simulation.test.ts` (changed in `3010b6b` — foraging & papillae regression tests)

---

## 3. Track Checklists

### Track A — UI, Routing & State Edge Cases
`N/A — Pure visual/anatomical 2.5D polish, copy fix, and HUD clearance; no URL routing, localStorage tri-state flags, or browser history transitions touched.`

### Track B — Visual, Simulation & Standards Retrofit
- [x] **Applicable `rules/standards/*.md` invariants:** Every touched standard's checklist items verified (Tier A/B/C 3D shading, single top-left light source, `1 - 0.74 * xa` X-Ray fade without `skinAlpha²` double-multiply, zero per-frame `ctx.filter` blur, cached sprites for crowds/particles, `state.time` continuous ambient motion, live-HUD pill clearance via `exclusions`, shared `projectCreatureScreenX` between render, hit-test, and spotlights).
- [x] **Factual claims & telemetry:** All Pass A & B1 upgrades are 100% factually grounded; any selected B2 (~80% factual) storytelling stylizations are explicitly approved by the user and never contradict telemetry numbers or Science Claims.

---

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-08 | 398/398 tests across 58 suites at `3010b6b` (394/394 at `df7bfc8`), 0 typecheck/build errors |
| Live browser check (`1280×800` & `390×844` across all 8 divers: surface, midwater, deep, X-Ray, sleep) | PASS | 2026-12-08 | User playtested Pass A & Pass B + `/check-ui` live sweep (`http://localhost:8123`) with 0 console/page/network errors after cache-bypassed reload |
| Local checkpoint commit (`fix(heros-2.5d-polish-and-surface): implemented`) | PASS | 2026-12-08 | `df7bfc8` (clean git tree before reviews); remediation fixes at `3010b6b` |
| `/check-code 20261208` | PASS | 2026-12-08 | Reviewed `df7bfc8`, fixes verified at `3010b6b`; Must-Fix: 0 (1 resolved); deferred: none |
| `/check-ui plans/fixes/heros-2.5d-polish-and-surface 20261208 http://localhost:8123` | PASS | 2026-12-08 | Reviewed `df7bfc8`, fixes verified at `3010b6b` (fresh build + hard reload; `rAF` smoothness N/A without `page.evaluate`); Must-Fix: 0 (1 resolved); deferred: pre-existing `390×844` mobile header Replay/Pause & FAB/Archive overlaps, Atlas `5`/`12` legend & `Gulf & Florida`/`Leatherback` label collision, and `#settings-popover` translucent backdrop bleed-through |
| `/check-feature plans/fixes/shipped/{spermy-in-2.5d,heros-in-2.5d,heros-2.5d-polish-and-surface} http://localhost:8129` | PASS | 2026-12-09 | Reviewed `d137584` (`PASS AFTER FIXES`, Must-Fix: 2), fixes verified at `dcebaff` via `plans/fixes/heros-2.5d-review-fixes` (M1 ghost arc + M2 honest review rows + combined `/check-code` & `/check-ui` PASS); report: `plans/code_reviews/20261208_heros-2.5d_feature_check/report.md`; deferred: S4, S5, N1–N4. |

---

## Decision Log
- **2026-12-08 (Spec & Playtest):** Split into Pass A (anatomy/surface) → user playtest → Pass B (selected ~80% factual storytelling upgrades + cetacean 3/4 horizontal flukes & Bluefin Tier C background schoolmates).
- **2026-12-08 (Implementation):** Lowered god-ray cutoff from 220 m to 160 m in shared `_drawGodRays` (`ts/renderer.ts:2038–2044`), affecting divers and episodes (`dvmTwilight`) alike (more factual, harmless).
