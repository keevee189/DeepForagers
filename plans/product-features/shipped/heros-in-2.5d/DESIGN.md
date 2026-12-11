# Fix Spec: All 8 Hero Divers 2.5D Depth, Optics & Ecosystem Parity (`heros-in-2.5d`)

> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` with `Status: Exploring`. Do not modify production code until signed off (*"Fix spec approved"*). Keep in `plans/fixes/<id>/` after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixes/shipped/<id>/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Approved | 2026-12-08 | User approved `implementation_plan.md` (*"go all the way with your spec phases as well as start the implementation... checkpoint it and commit it to github and push to origin. Please do not run check-code or check-ui..."*). |
| Implemented | Done | 2026-12-08 | Implemented v1 (`63cc83a`) + 2.5D multiplane seafloor & benthic garden (`223ec3a`) + Bluefin Tuna peduncle finlet alignment (`daa18ae`) on `20261208-heros-in-2.5D`. |
| Archived | Archived | 2026-12-08 | *"verified, archive the fixes"* → moved to `plans/fixes/shipped/heros-in-2.5d/` (now `plans/product-features/shipped/heros-in-2.5d/`). |

- **Track:** `Track B — Visual / Simulation / Retrofit`
- **Governing standards:** [`dimensional-rendering-spec.md`](../../../../rules/standards/dimensional-rendering-spec.md) · [`x-ray-spec.md`](../../../../rules/standards/x-ray-spec.md) · [`canvas-callouts-spec.md`](../../../../rules/standards/canvas-callouts-spec.md) · [`episode-pacing-and-continuity-spec.md`](../../../../rules/standards/episode-pacing-and-continuity-spec.md)
- **Basis Blueprint:** [`plans/2.5d-migration-blueprint.md`](../../../2.5d-migration-blueprint.md)
- **Pilot Reference:** [`plans/fixes/spermy-in-2.5d/DESIGN.md`](../spermy-in-2.5d/DESIGN.md)

---

## 1. Problem & Root Cause

Following the successful Bull Sperm Whale ("Spermy") 2.5D pilot (`plans/fixes/spermy-in-2.5d/`), the other **7 Hero Divers** and several shared species/props still render partly or wholly in flat 2D:

1. **2.5D water column locked to Spermy (`ts/renderer.ts`):** `isSpermy25d = !state.episode && state.diver === 'whale'` restricts 3D perspective marine snow, cached foreground lens-DOF bokeh, Z-sorted wildlife planes with depth haze, and synced `projectCreatureScreenX` hit-testing exclusively to Sperm Whale. All other 7 divers remain on the legacy 2D snow and flat wildlife plane.
2. **4 legacy Hero Divers in flat 2D (`ts/render/divers.ts`):**
   - `drawElephantSeal` (`seal`): lacks cylindrical 4-stop shading, far/near flipper separation, sunlit dorsal caustics, smooth `1 - 0.74 * xa` X-Ray cross-fade, and 3D longitudinal roll foreshortening during upside-down REM corkscrew drift sleep.
   - `drawWeddellSeal` (`weddell`): lacks cylindrical shading, far/near flipper separation, sunlit under-ice dorsal caustics, dorsal rim light, body-wrapping spot highlights, and smooth `1 - 0.74 * xa` X-Ray fade.
   - `drawNarwhal` (`narwhal`): lacks cylindrical shading on torso & 3-meter spiral ivory tusk, far/near flipper separation, sunlit ice-lead dorsal caustics, smooth `1 - 0.74 * xa` fade, and uses a flat 2D wedge for its 5° laser cone (`_drawNarwhalLaserCone`).
   - `drawEmperorPenguin` (`penguin`): both `stand` and `swim`/`slide` poses use flat black/white fills with no cylindrical shading, no sunlit caustics, no smooth `1 - 0.74 * xa` fade, and its special encounter actors (`_drawPenguinLeopardSeal` & `_drawPenguinMicroBubbleRibbons`) are flat 2D ellipses/circles.
3. **3 newer Tier A Hero Divers missing 2.5D water optics (`ts/render/divers.ts` & `ts/renderer.ts`):**
   - `drawLeatherbackTurtle` (`leatherback`), `drawBeakedWhale` (`beaked_whale`), and `drawBluefinTuna` (`bluefin_tuna`) already meet Tier A form + `1 - 0.74 * xa` fade, but lack sunlit dorsal caustics (`0–65 m`), `beaked_whale` lacks a 3D volumetric sonar cone when `sonarActive` (`≥ 475 m`), and deep/bioluminescent prey (`hatteras_squid`, `pyrosome`, `warty_squid`, `glass_squid`, `japanese_flying_squid`, `antarctic_lanternfish`) lack `drawBioBloomLayer` wrap.
4. **Wildlife & prey parity gaps (`ts/render/creatures.ts` & `ts/render/depth25d.ts`):**
   - 5 active non-episode wildlife kinds (`icefish`, `sea_spider`, `beluga`, `greenland_shark`, `ringed_seal`) remain flat 2D; `ringed_seal` (`size: 32`) and `penguin` (`size: 28`) are absent from `LARGE_WILDLIFE_KINDS`, risking foreground camera overlap.
   - 17 of 21 prey species in `drawPrey` remain flat 2D (5 non-colossal squids skip back/front tentacle separation and cylindrical mantle shading; `starry_skate`, `deep_octopus`, `halibut`, `toothfish` fallback lack 3D form; 9 schooling prey render on one flat plane instead of back/front Tier B layers).
5. **Fast-ice & narrow-beam sonar optics (`ts/render/depth25d.ts` & `ts/renderer.ts`):**
   - `_drawFastIceCeiling` (Weddell, Narwhal, Penguin) lacks refracted under-ice caustic shafts, distant under-ice keel depth haze, and cached platelet ice crystals (`drawIceCeilingCaustics`).
   - `drawVolumetricSonarCone` clamps `ry >= 8 px`, overflowing Narwhal's narrow 5° laser beam (`halfSpread = 0.085–0.105 rad`).

---

## 2. Visual Inventory & Tier Map (Data-Driven Full Audit)

### Tier A — Hero Divers (All 8 Divers & All Modes)
| Diver (`id`) | Region & Surface | Modes Covered | Tier A 2.5D Treatment |
| :--- | :--- | :--- | :--- |
| `whale` (Bull Sperm Whale) | Antarctic · Icebergs | Normal, Deep, Logging Pod Sleep, X-Ray | Pilot done; maintains parity with upgraded Antarctic wildlife (`icefish`, `sea_spider`) and prey. |
| `seal` (Southern Elephant Seal) | Antarctic · Icebergs | Normal, Deep, REM Drift Sleep, X-Ray | Cylindrical 4-stop warm-umber shading, far/near flippers, bull scars, `0–65 m` dorsal caustics, `computeRollForeshortening` during corkscrew sleep, `1 - 0.74 * xa` glass X-Ray. |
| `weddell` (Weddell Seal) | Antarctic · Fast-Ice Ceiling | Normal, Deep, Under-Ice Rest, X-Ray | Cylindrical slate-silver shading, curved mottle highlights, far/near flippers, `0–65 m` under-ice caustics, `1 - 0.74 * xa` glass X-Ray. |
| `narwhal` (Arctic Narwhal) | High Arctic · Fast-Ice + Aurora | Normal, Deep, Ice-Lead Rest, X-Ray | Cylindrical 3D-shaded spiral tusk + torso, body-wrapping mottles, far/near flippers, `0–65 m` caustics, 5° volumetric laser sonar cone, `1 - 0.74 * xa` glass X-Ray. |
| `penguin` (Emperor Penguin) | Antarctic · Fast-Ice / Shelf | Stand (micro-naps), Swim, Plunge, Slide, X-Ray | Cylindrical obsidian/snow shading in both `stand` and `swim`/`slide`, far/near hydrofoil wings, `0–65 m` caustics, `1 - 0.74 * xa` glass X-Ray + 2.5D Leopard Seal & bubble ribbons. |
| `leatherback` (Leatherback Sea Turtle) | NW Atlantic · Temperate Sky | Normal, Deep, Calm Drift Sleep, X-Ray | Existing Tier A form + `0–65 m` carapace caustics, ridge shadow depth, near-flipper rim highlight. |
| `beaked_whale` (Cuvier's Beaked Whale) | NW Atlantic · Temperate Sky | Normal, Deep (`≥ 475 m` sonar / `< 475 m` silent), Suction, Sleep, X-Ray | Existing Tier A form + `0–65 m` dorsal caustics, melon specular, 3D volumetric sonar cone strictly when `sonarActive` (`≥ 475 m`). |
| `bluefin_tuna` (Pacific Bluefin Tuna) | NW Pacific · Temperate Sky | Normal, Deep, Ram-Cruise Sleep, X-Ray | Existing Tier A form + `0–65 m` metallic navy dorsal caustics, gill operculum & finlet sheen. |

### Tier B — Supporting Wildlife, Prey & Encounter Actors
- **All 20 Non-Episode Diver Wildlife Kinds:** 15 already upgraded in Spermy pilot (`penguin`, `krill`, `seal`, `crabeater_seal`, `leopard_seal`, `orca`, `comb_jelly`, `lanternfish`, `shark`, `bottlenose_whale`, `dragonfish`, `dumbo`, `jellyfish`, `elephant_seal`, `sperm_whale`) + **5 upgraded here**: `icefish`, `sea_spider`, `beluga`, `greenland_shark`, `ringed_seal`. (`ringed_seal` & `penguin` added to `LARGE_WILDLIFE_KINDS` so `foreground === false`.)
- **All 21 `PREY_CATALOG` Species:** 4 already upgraded (`colossal_squid`, `lions_mane_jelly`, `moon_jelly`, `pyrosome`) + **17 upgraded here**: 5 squids (`warty_squid`, `glass_squid`, `armhook_squid`, `hatteras_squid`, `japanese_flying_squid`), 4 solitary/benthic (`starry_skate`, `deep_octopus`, `halibut`, `toothfish`), 8 schooling (`arctic_cod`, `silverfish`, `abyssal_grenadier`, `japanese_anchovy`, `japanese_sardine`, `chub_mackerel`, `antarctic_krill`, `antarctic_lanternfish`, plus `grenadier`) with dimmer back layer + countershaded front layer + eye specular.
- **Special Encounter Props:** `_drawPenguinLeopardSeal` (Tier B cylindrical shading, far/near flippers, spots, fangs, eye specular) and `_drawPenguinMicroBubbleRibbons` (back/front layers with specular glints).

### Tier C — Background & Environmental Depth
- Multiplane distant icebergs (polar), distant hazy under-ice keel + `drawIceCeilingCaustics` refracted shafts & platelet crystals (fast-ice ceiling), distant hazy horizon cloud bank (`isTemperatePacific`), 3D perspective snow & cached foreground bokeh (`drawDepthSnowPass`), and Z-sorted depth-hazed wildlife.

---

## 3. Proposed Fix & Files Touched

1. `plans/fixes/heros-in-2.5d/DESIGN.md` *(new)* — Track B Fix Spec & full data-driven inventory.
2. `ts/render/depth25d.ts` — Add `'ringed_seal'` & `'penguin'` to `LARGE_WILDLIFE_KINDS`; add `computeSonarRingRadii` (fixing narrow-beam clamping); add `computeUnderIceCrystalDepth` & `drawIceCeilingCaustics`.
3. `ts/renderer.ts` — Generalize `isHero25d = !state.episode` in `hitTestScene` and `render`; upgrade `_drawNarwhalLaserCone` and add `_drawBeakedSonarCone` via `drawVolumetricSonarCone`; expand `drawBioBloomLayer` to deep/bioluminescent prey; upgrade `_drawFastIceCeiling` (`drawIceCeilingCaustics` + far keel), temperate horizon clouds, `_drawPenguinLeopardSeal`, and `_drawPenguinMicroBubbleRibbons`.
4. `ts/render/divers.ts` — Full Tier A 2.5D + `drawDorsalCaustics` + smooth `1 - 0.74 * xa` X-Ray fade on `drawElephantSeal` (with `computeRollForeshortening`), `drawWeddellSeal`, `drawNarwhal` (with 3D spiral ivory tusk), and `drawEmperorPenguin` (stand + swim/slide); add `drawDorsalCaustics` & specular polish to `drawLeatherbackTurtle`, `drawBeakedWhale`, and `drawBluefinTuna`.
5. `ts/render/creatures.ts` — Upgrade remaining 5 non-episode wildlife (`icefish`, `sea_spider`, `beluga`, `greenland_shark`, `ringed_seal`) and all 17 remaining `drawPrey` branches to Tier B 2.5D form & back/front layering.
6. `ts/pwa.ts` — Bump `SHELL_CACHE` to `'deepforagers-shell-v104'`.
7. `tests/depth25d.test.ts` — Add unit tests for `ringed_seal`/`penguin` foreground exclusion, `computeSonarRingRadii` narrow vs. wide cones, and `computeUnderIceCrystalDepth` (9 tests at `daa18ae`, 12 now).
8. `ts/renderer.ts`, `ts/render/depth25d.ts` — Chat-approved 2.5D multiplane seafloor & benthic garden (`223ec3a`, Vijay *"Please do so."*).

---

## 4. Track Checklists

### Track A — UI, Routing & State Edge Cases
`N/A — pure Track B visual/rendering retrofit; no routing, URL parameters, localStorage keys, or overlay/history transitions are modified.`

### Track B — Visual, Simulation & Standards Retrofit
- [x] **Applicable `rules/standards/*.md` invariants:**
  - `dimensional-rendering-spec.md`: All 8 Hero Divers meet Tier A (cylindrical form shading, dorsal rim light, body-wrapping markings, near/far appendages, eye specular, `0–65 m` dorsal caustics); all 20 active diver wildlife & all 21 prey meet Tier B (shading + back/front layers); Tier C distant props/snow use depth haze; dark zones have zero fake sun; cached sprites used for all bokeh/bloom/crystals (zero `ctx.filter`); hit-testing & renderer share `computeCreatureDepth` + `projectCreatureScreenX`.
  - `x-ray-spec.md`: All natural-view shading, caustics, and foreground lens-DOF fade cleanly with `1 - 0.74 * xa` / `1 - 0.85 * xa`; all Radiographic Glass Shells, organs, skeletons, and `2×` inspect zoom remain intact.
  - `canvas-callouts-spec.md`: Upright museum pills and `bluefinEngineCardRect` / `drawLeatherbackHudCallouts` clearances remain unchanged and readable.
  - `episode-pacing-and-continuity-spec.md`: All new caustics, sonar rings, crystals, and roll motion are `state.time`-driven with $C^0$ continuity.
- [x] **Factual claims & telemetry:** No scientific numbers, narration lines, or telemetry metrics altered; Beaked Whale radio silence above `475 m`, Narwhal 5° beam angle, and all diver physiological telemetry stay exact.

---

## 5. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS (392/392) | 2026-12-08 | 0 TS errors; 392/392 tests across 58 suites (including 9 tests in `tests/depth25d.test.ts` and `SHELL_CACHE = deepforagers-shell-v104`). |
| Live browser check (1280×800 & 390×844) | PASS | 2026-12-08 | Walked 5 of 8 divers at `daa18ae` (whale, bluefin, Weddell, narwhal, penguin; not elephant seal, leatherback, beaked whale); full 8-diver coverage completed in the combined `/check-feature` walk below. |
| Local checkpoint commit (`fix(heros-in-2.5d): implemented`) + push | PASS | 2026-12-08 | Clean git tree at `daa18ae` on `20261208-heros-in-2.5D`. |
| `/check-code da25f64 plans/fixes/heros-2.5d-review-fixes` (combined re-run covering spermy-in-2.5d, heros-in-2.5d, polish, and review-fixes) | PASS | 2026-12-09 | Reviewed `dcebaff`; Must-Fix: 0; deferred: S4 flukes, S5 proboscis, N1–N4, plus minor Should-Fix (ghost timer cancel, `SHELL_CACHE` v106, lanternfish/krill loop gradient hoist, `storyGhostPath` transform-origin rect). Replaces the 2026-12-08 row below, which did not run as recorded. |
| Original check-code record (2026-12-08, `daa18ae`) | NOT RUN AS RECORDED | 2026-12-08 | No separate inside review of `daa18ae` ran (announced 46 s after start without reading the `223ec3a`/`daa18ae` diffs); its 2 deferred items came from Vijay's informal review of `63cc83a`. |
| `/check-ui plans/fixes/heros-in-2.5d 20261208 http://localhost:8129/` | PASS AFTER FIXES (as returned) | 2026-12-08 | Subagent walk of whale, bluefin, Weddell, narwhal, penguin only, at `daa18ae` (not elephant seal, leatherback, beaked whale); 3 Should-Fix (pill vs story-card on penguin/whale, bluefin X-Ray pill, phone badge/FAB overlaps) — new, not pre-existing. Superseded by the combined `/check-feature` walk of all 8 divers (below). |
| `/check-feature plans/fixes/shipped/{spermy-in-2.5d,heros-in-2.5d,heros-2.5d-polish-and-surface} http://localhost:8129` | PASS | 2026-12-09 | Reviewed `d137584` (`PASS AFTER FIXES`, Must-Fix: 2), fixes verified at `dcebaff` via `plans/fixes/heros-2.5d-review-fixes` (M1 ghost arc + M2 honest review rows + combined `/check-code` & `/check-ui` PASS); report: `plans/code_reviews/20261208_heros-2.5d_feature_check/report.md`; deferred: S4, S5, N1–N4. |

---

## Decision Log
- **2026-12-08 (Implementation):** Added 2.5D multiplane seafloor & benthic garden (`223ec3a`, approved in chat).
- **2026-12-08 (Review Gate):** Our choice to wait until all 8 Hero Divers were finished before running `check-*` (covering both `spermy-in-2.5d` and `heros-in-2.5d` together).
