# Fix Spec: Rare Ocean Episode Object-Interaction Physics (`episode-interaction-physics`)

> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` with `Status: Exploring`. Do not modify production code until signed off (*"Fix spec approved"*). Keep in `plans/fixes/<id>/` after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixes/shipped/<id>/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Approved | 2026-12-09 | "Fix spec approved. I will wait to visually inspect after you finish Round 1." (check-code/check-ui deferred to end of Round 4) |
| Implemented | Done | 2026-12-10 | Commits `3f357d2` (Waves 1–2), `8964636` (Waves 3–4), `768f592` (review fixes) |
| Archived | Done | 2026-12-10 | "verified , archive the fix" → moved to `plans/fixes/shipped/episode-interaction-physics/` |

- **Track:** `Track B — Visual / Simulation / Retrofit`
- **Governing standards:**
  - [`episode-pacing-and-continuity-spec.md`](../../../../rules/standards/episode-pacing-and-continuity-spec.md)
  - [`high-speed-replay-spec.md`](../../../../rules/standards/high-speed-replay-spec.md)
  - [`dimensional-rendering-spec.md`](../../../../rules/standards/dimensional-rendering-spec.md)
  - [`x-ray-spec.md`](../../../../rules/standards/x-ray-spec.md)
  - [`canvas-callouts-spec.md`](../../../../rules/standards/canvas-callouts-spec.md)

## 1. Problem & Root Cause

### Symptom Observed Live (`http://localhost:8123/`)
Hero Diver expeditions feel physically grounded and reactive: animals sense each other's swept velocity corridors, peel off orthogonally, shed Boyle's-law bubbles and dark-zone bioluminescent wakes, kick up benthic silt on seafloor lunges, and react dynamically to proximity. By contrast, Rare Ocean Episodes—despite several standout bespoke biomechanical sequences (e.g., Orca Kelvin wakes/floe fracture, Mantis Shrimp cavitation flash, Blue Whale parachute drag, Gannet trailing air-cavity cone)—frequently feel "ghostly" around their seams and secondary interactions.

### Codebase Metrics Audit (`ts/simEngine.ts`, `ts/steering.ts`, `ts/episodes.ts`)
| Physics / Interaction Mechanism | Hero Divers (8 species) | Rare Ocean Episodes (24 episodes) |
| :--- | :--- | :--- |
| **Collision Avoidance** (`ts/steering.ts`, 1,310 lines) | Always ON (elliptical envelopes, swept corridor, 5 temperament tiers, pitch tilt) | **3 / 24** touch `s.creatures` (`brinicle`, `dvm`, `bubble_net`); **21 / 24** bypass it completely |
| **Velocity Integration (`vx/vy`)** (`ts/episodes.ts`) | Always ON | **5 / 24** (`bubble_net`, `orca_wave_wash`, `brine_pool`, `blue_whale_gulp`, `iguana_cold_dive`); **19 / 24** have zero `vx/vy` |
| **Spatial Distance Checks (`Math.hypot` / `Math.sqrt`)** | Always ON | **4 / 24** (`bubble_net`, `blue_whale_gulp`, `iguana_cold_dive`, `sailfish_invisible_sword`); **20 / 24** have zero |
| **Boyle's-Law `emitBubbles`** (`ts/simEngine.ts`) | 11 call sites across all phases | **1 / 24** (`bubble_net` only) |
| **Waterline `emitSplash`** (`ts/simEngine.ts`) | 7 call sites | **3 / 24** (`bubble_net`, `orca_wave_wash`, `iguana_cold_dive`) |
| **Seafloor `emitSiltCloud`** (`ts/simEngine.ts`) | 3 call sites (benthic hunt/struggle) | **0 / 24** |
| **Bioluminescent Wake (`>180 m`)** (`ts/simEngine.ts:6547`) | Always ON (`computeBiolumWakeIntensity`) | **0 / 24** (explicitly gated by `state.episode === null`) |
| **Shared `updateEpisode()` Emitters (Ep 12–24)** | N/A | **0 / 13** recent episodes make any shared emitter calls (`emitBubbles`, `emitSplash`, `emitSparkles`, `emitSiltCloud`, `s.creatures`, `sonarWaves`) |
| **Physical Hazard Column (`getEpisodeHazard`)** (`ts/episodes.ts:3113-3163`) | N/A | **4 / 24** (`brinicle`, `hydrothermal`, `whalefall`, `brine_pool`); returns `null` for **20 / 24** |

### Root Cause
As the episode catalog scaled toward deterministic `1–4` chapter jumping (`seekEpisodeToChapter`) and zero-buffer `evaluate<Action>(strikeU)` slow-mo replay (`high-speed-replay-spec.md`), newer episodes moved to open-loop **pure parametric `t`-curves**. That preserved deterministic seeking and replay timing, at the cost of decoupling actors from each other, the water surface, and the seabed.

### Five Systemic Physics Gaps
1. **Splashless Waterlines & Wakeless Swimming:** Animals breach, plunge, leap, and haul out across `depth = 0 m` without deforming the wave line, throwing spray crowns, or shedding fluke/wing/tail wakes or bubbles.
2. **Ghostly Actor Pass-Through:** Baitballs, companion pods, and bystanders pass straight through hero bodies, fins, and each other because `ts/steering.ts` is bypassed.
3. **Timer-Driven vs. Contact-Driven Reactions:** Prey vanish on timers (`harvestedCount`, `eaten`) instead of exact mouth/beak/bill intersection; shockwave scatter is radial/isotropic instead of directional from the weapon arc.
4. **Replay & PiP Asymmetry:** Aftermath debris (mantis shell shards, cuttlefish sand kick, sailfish peeled scales) only renders in Beat 3a real-speed or inside a PiP inset, vanishing in slow-mo replay or the main canvas.
5. **Rigid Environment Props:** Kelp fronds, seagrass blades, coral polyps, algae tufts, lava crabs, and seabed silt remain static while high-energy strikes, jets, and tail beats occur centimeters away.

---

## 2. Proposed Fix & Files Touched

### Architectural Solution: Shared Deterministic Micro-Physics (`ts/episodePhysics.ts`)
Rather than bolting stateful physics arrays onto 24 episodes (which would break `1–4` chapter seeking and zero-buffer slow-mo replay), introduce a single pure, deterministic, zero-DOM, unit-tested module `ts/episodePhysics.ts` providing five reusable primitives:

1. **`computeBodyRepulsionOffset(ptX, ptY, actors, radiusScale)`** — Stateless distance-field displacement so baitballs, schools, plankton, and ink clouds visibly part, pinch, and roll around moving bodies (identical across live playback, `1–4` seek, and slow-mo replay).
2. **`computeWaterlineSplashPacket(x, crossEvents, t)`** — Deterministic damped surface-wave displacement superimposed onto `waterY` + ballistic spray crown droplets + expanding surface rings whenever any actor crosses `depth = 0 m`.
3. **`computeFluidBendImpulse(propX, sources, t)`** — Phase-coupled sway + passing-body/shockwave bend angle for seagrass, kelp, sea fans, algae tufts, siphonophore tentacles, and octopus egg strings.
4. **`computeWakeTrailPoints(poseAtTimeFn, t, count, stepSec)`** — Evaluates an episode's existing pure pose function backward over 6–10 samples to render seek-safe fluke/wing/tail vortex wakes, bubble ribbons, and dark-zone bioluminescent streaks.
5. **`computeTurbulentPlumePuffs(originFn, t, count, spreadRate)`** — Replaces flat translucent circles (`dolphin_mud_ring`, `hydrothermal`, `electric_ray_battery`, `mantis_shrimp_strike`) with organic, swirling, expanding sediment/smoke plumes driven purely by `(t - spawnT)`.

### 24-Episode Audit & Upgrade Matrix

| # | Episode | Grade | What Works Today | What Feels Ghostly / Missing | Concrete Upgrades |
| :- | :--- | :-: | :--- | :--- | :--- |
| 1 | **Antarctic Brinicle** (`brinicle`) | **B-** | Hollow ice chimney; frost web freezes 6 sea stars/urchins; `getEpisodeHazard` steers `s.creatures`. | Sea stars sit frozen-still *before* contact; chimney lacks turbulent dense-brine swirl; fish above leave no wakes. | 1. Slow crawl-away/arm-curl recoil as frost approaches.<br>2. Swirling descending brine-density filaments.<br>3. Subtle Weddell seal fluke bubbles. |
| 2 | **Black Smokers** (`hydrothermal`) | **C+** | 3 chimneys with dark puffs, thermal glow, mineral specks; Yeti crabs forage; `getEpisodeHazard` active. | Octopus/shrimp glide straight through superheated plumes without thermal recoil; smoke rises as discrete circles (no buoyant cap); crabs don't jostle or kick silt. | 1. Thermal-plume repulsion curving shrimp/octopus around hot cores.<br>2. Lateral spreading into a neutrally buoyant plume cap.<br>3. Crab-to-crab jostle + micro-silt puffs. |
| 3 | **Abyssal Whale Fall** (`whalefall`) | **C-** | 5-year succession; scent plume ribbons; Osedax plumes & H₂S glow. | Ch 1 surface pod whales overlap with zero splashes/wakes; Ch 2–4 scavengers hover in mid-water instead of latching/biting carcass, never kick up silt, and ignore each other. | 1. Ch 1 surface wake rings, blow mist & pod spacing.<br>2. Latch hagfish/isopods onto carcass with bite-tug recoil & tissue flecks.<br>3. Benthic silt puffs under sleeper shark tail beats. |
| 4 | **Great Vertical Migration** (`dvm`) | **C** | Isolume-tracked shoals; counter-illumination scaling; sonar echo ripples; dawn predator wake-up. | Jellies, lanternfish, krill & sleeping sperm whales overlap freely; prey don't scatter when dawn predators dive; zero wakes/bubbles. | 1. Soft body-repulsion around waking whales, orca & leopard seal so prey part.<br>2. Separate overlapping sleeping whales.<br>3. Subtle bioluminescent wake specks on Ch 4 predator dives. |
| 5 | **Humpback Bubble-Net** (`bubble_net`) | **B+** | Strongest shared-engine episode: Boyle's-law `emitBubbles`, `applyBubbleNetHerding`, 120 dB trumpet ring, baleen straining jets. | Ch 1 krill/fish overlap lead whale's body; Ch 3 lunge lacks dramatic breach splash & radial bubble deflection; penguins & pod mates overlap without evasion. | 1. Ch 1 bow-repulsion compressing krill ahead of circling whale.<br>2. Ch 3 waterline heave + breach spray crown + bubble deflection.<br>3. Bounding-ellipse spacing for pod mates & penguins. |
| 6 | **Orca Wave-Washing** (`orca_wave_wash`) | **B+** | 4-orca Kelvin bow wakes & fluke rings merging into `2.2 m` crest; floe fracture (`100%→72%→37%`); Ch 4 seal wake & bubble bursts. | Calved ice chunks clip right across wave crest & top orca nose; Weddell seal sits static during Ch 3 fractures; sub-ice orcas don't tilt chunks; splashless haul-out. | 1. Push & tumble calved brash ice with wave-crest velocity.<br>2. Seal brace/scramble animation synced to floe tilt & fracture.<br>3. Fast-ice haul-out splash ring & droplets. |
| 7 | **Abyssal Brine Pool** (`brine_pool`) | **B** | Halocline waves; methane bubble streams; carcass buoyancy bounce; eel shock halo & toxic recoil. | Eels overlap each other & carcass; squat lobster floats on lethal brine wave instead of stepping back on rim; eel plunge has zero halocline ripple. | 1. Local internal-wave ripple packet where eel plunges & recoils.<br>2. Rim-anchor squat lobster so it steps back from lapping waves.<br>3. Eel-to-eel spacing + carcass bounce silt puffs. |
| 8 | **Deep-Sea Barreleye** (`barreleye_thief`) | **C+** | Swaying siphonophore tentacles; copepod snare + alarm ring; `90°→0°` eye gimbal. | Copepod vanishes between Ch 3–4 without visible snatch/tentacle recoil; no tentacle-parting or nematocyst spark deflection off the dome. | 1. Bend siphonophore tentacles outward around the dome's circle.<br>2. Directional nematocyst spark ricochets off upper dome.<br>3. Mouth-proximity copepod snatch + elastic tentacle snap-back. |
| 9 | **Pelagic Thresher Shark** (`thresher_whip`) | **B** | Pectoral brake; whip-crack cavitation bubble burst, shockwave ring, radial baitball scatter, 6 stunned sardines, scales. | Ch 1–2 boxy baitball ignores circling shark; Ch 3 scatter is isotropic (not directional from tail tip); Ch 4 harvest is timer-driven (`harvestedCount`), not mouth contact. | 1. Ch 1–2 shark-body herding indentation on baitball.<br>2. Directional whip-impulse scatter & tumble away from tail-tip arc.<br>3. Mouth-proximity Ch 4 harvest + jaw-snap scale puff. |
| 10 | **Blue Whale Gulp** (`blue_whale_gulp`) | **B+** | Parachute drag; bow-wave krill push; pre-lunge gape flinch; swept-corridor engulfment; baleen jets. | Engulfed krill vanish instantly instead of swirling inside inflating pouch; baleen jets don't push ambient motes/krill; no fluke wake or surface spout ripple. | 1. Advect engulfed krill into pouch-local coordinates against baleen sieve.<br>2. Couple baleen outflow & fluke strokes to nearby motes/krill.<br>3. Waterline wave rings synced to surface breach/spout. |
| 11 | **Marine Iguana** (`iguana_cold_dive`) | **C+** | Terrain-normal stance; surge sway; Newtonian cooling/warming; plunge splash & salt sneeze. | Grazing shrinks algae by static index (`tf.order`) not jaw contact; shore crabs ignore walking iguana; tail-scull & haul-out have no bubbles/exit splash. | 1. Jaw-proximity algae crop + bend recoil + drifting scraps.<br>2. Lava crabs scuttle/crouch as iguana walks past.<br>3. Exact `depth=0` entry/exit splashes + underwater tail-scull bubbles. |
| 12 | **Swordfish Bullet-Time** (`swordfish_bullet_time`) | **B-** | Cold-vs-warm eye frame-rate contrast; `SWISH!` slash burst & radial squid scatter; mouth intercepts squid #0. | Hardcoded stunned squid flip simultaneously instead of staggered blade contact; squid ignore approaching predator before hit; rigid unflexed body; no ink/snow swirl. | 1. Staggered stun & spin as each squid hits swept `billBase→billTip`.<br>2. Pre-strike bow startle + fleeing ink puffs.<br>3. Lateral body-whip recoil + tangential `SF_SNOW` swirl. |
| 13 | **Cape Gannet** (`gannet_plunge_dive`) | **B-** | Boyle's-law trailing air-cavity cone; beak-to-sardine intercept; baitball parting around hero. | Flat splashless waterline on hero & squadron entries; dolphins & squadron divers don't part baitball; Ch 4 sardines overlap wings; no wingtip bubbles or exit splash. | 1. Waterline wave packets + spray crowns on hero, squadron & Ch 4 exit.<br>2. Multi-predator baitball repulsion from dolphins & squadron.<br>3. Wingtip micro-bubbles during Ch 3–4 underwater flight. |
| 14 | **Giant Cuttlefish** (`cuttlefish_hypnosis`) | **C+** | `2.5 Hz` Passing Cloud; crab freeze; tentacle targeting & reel-in with recoil; Beat 3a sand wake. | Ch 4 dolphin lunge doesn't shear/disperse ink decoy; siphon jet doesn't bend kelp or kick sand; crab sand-kick missing from 50× slow-mo; rigid kelp. | 1. Shear/swirl ink decoy lobes around dolphin's nose/fluke wake.<br>2. Drive crab sand-kick from `strikeU` so it replays in 50× slow-mo.<br>3. Bend kelp fronds + emit sand plume on `ep.jetBurst`. |
| 15 | **Peacock Mantis Shrimp** (`mantis_shrimp_strike`) | **B+** | Exact club-to-snail geometry; Hit #1 crack + Hit #2 cavitation collapse & flash; shell splits with shards & micro-bubbles (Beat 3a). | Shell shards & sand puff vanish in 500× slow-mo; shockwaves don't bend sea fans or stir sand; Ch 4 shell drag leaves no sand furrow; triggerfish lacks startle wake. | 1. Drive shards & sand puff from `strikeU` (Hit #1 chip + Hit #2 shatter) for 1×/rewind/500× parity.<br>2. Radial shockwave bend on sea fans & sand motes.<br>3. Ch 4 drag furrow/silt trail + triggerfish tail-flick bubble puff. |
| 16 | **Reef Manta Ray** (`manta_ricochet`) | **C-** | Micro Lens shows gill-lobe bounce & vortices; 7-manta cyclone chain avoids self-collision. | Most decoupled macro scene: main-canvas plankton pass straight through all 7 mantas unchanged; no intake flow or wingtip wakes; Micro Lens uses symmetric `\|sin\|` bounce. | 1. Mouth-funnel intake field (`lobeUnfurl * mouthGape`) + depleted gill wake.<br>2. Advect plankton swirl from barrel-roll & cyclone momentum.<br>3. Asymmetric vortex-lift ricochet + diverging water streamlines in Micro Lens. |
| 17 | **Marbled Electric Ray** (`electric_ray_battery`) | **C** | Bioelectric scope (`1.5→16.3 µV`, `92%→24%`); shock ring flips mullet upside-down. | Mullet overlaps ray's back in Ch 2; Ch 3 sand cloak vanishes with zero silt cloud; Ch 4 stunned mullet sits static across flank (no swallow or re-burying sand dust); rigid seagrass. | 1. Erupting radial silt plume when sand cloak breaks in Ch 3.<br>2. Physical mouth-suction swallow + wing-shimmer sand dusting in Ch 4.<br>3. Bending seagrass + `200 Hz` mullet stun-twitch. |
| 18 | **Scalloped Hammerhead** (`hammerhead_breath_hold`) | **C** | Gill-clamp thermos lock at `90 m`; `800 m` jewel squid halo; synced Top-Down cephalofoil sweep. | Background sharks keep rigid spacing with zero wakes; thermocline dive has no bubbles/slipstream; Ch 3 squid drifts passively (no jet/ink/bite); zero dark-zone biolum wake. | 1. Bioluminescent plankton wake behind tail sweeps at `400–800 m`.<br>2. Jewel squid jet-evasion bursts, ink puff & bite closure in Ch 3.<br>3. Steep-plunge hydrodynamic slipstream lines. |
| 19 | **Sailfish** (`sailfish_invisible_sword`) | **C+** | Zero-flinch Ch 2 bill insertion; darkening; Ch 3 Top-View PiP slash + scales; wounded sardines persist; pack turn-taking. | Main side-view sardines don't part/scatter around bill or bodies; peeled scales only appear in Top-View PiP, not main canvas; zero bill/tail wakes. | 1. Mirror peeled silver scales & micro-recoil onto main-view clipped sardines.<br>2. Local body-repulsion pinching the baitball as each Ch 4 attacker rotates in.<br>3. Bill-tip vortex streaks during `±40°` slash + tail wakes. |
| 20 | **Giant Pacific Octopus** (`octopus_long_watch`) | **D+** | 4-chapter maternal arc (reef → den → brood fade → moonlit release); pulsing siphon indicator. | Ch 1 crab sits static (no parachute pounce/silt); Ch 3 has zero water-jet particles or egg-string sway; egg-thief chase weak/absent; stiff tentacles. | 1. Visible Ch 3 siphon jet streamlines physically swaying/fluttering hanging egg strings.<br>2. Ch 1 crab scuttle + parachute-web engulfment + silt puff.<br>3. Visible intruding crab/fish physically swatted/jetted back in Ch 3. |
| 21 | **Humboldt Squid** (`humboldt_squid_double_life`) | **C-** | Red-white-red flashing; `300 m→20 m` DVM; `Near-Field Water Push` ring. | Zero funnel jet plumes, wakes, or bubbles; Ch 2 lanternfish glide on rigid rails ignoring rising squid; Ch 4 sperm whale ambush & ink cloud barely visible/missing early. | 1. Pulsed funnel jet rings + biolum wake synced to mantle contractions.<br>2. Radial lanternfish evasion scatter in Ch 2–3.<br>3. Visible Ch 4 whale bow-pressure mote push + dark ink puff + jet recoil. |
| 22 | **Giant Larvacean** (`larvacean_mucus_palace`) | **C** | Clear outer/inner mucus house; marine snow clogs left rim (`Flow: slowing...`); collapsed house sinks in Ch 4. | Rigid mucus membrane (no elastic billowing from tail beats); no curved intake streamlines; Ch 4 sinking house lacks visible midwater/seafloor feeders interacting with it. | 1. Elastic membrane billowing coupled to tail-beat phase (damping as clog rises).<br>2. Curved intake streamlines carrying food specks through filter to mouth.<br>3. Midwater nibbler + seafloor sea cucumber extending tentacles onto landed house. |
| 23 | **Mass Coral Spawning** (`coral_spawning`) | **C-** | `475 nm` lunar rays; polyp setting; rising buoyant bundles forming pink surface slick. | Static vector polyps (no contraction/recoil on release); bundles rise in rigid straight vertical lines (no wave-surge sway); no reef fish appear despite narration. | 1. Polyp-mouth contraction pulse on bundle detachment.<br>2. Shallow-water oscillatory wave-surge drift swaying rising bundles.<br>3. 3–4 darting nocturnal reef fish snapping at bundles (with tiny scatter eddies). |
| 24 | **Bottlenose Dolphin** (`dolphin_mud_ring`) | **D+** | 4-step mud-ring concept; ring diameter telemetry; mullet leap into catcher jaw. | Flat overlapping mud circles; rigid seagrass sticks; zero waterline splashes/droplets on leaps/snaps; wakeless dolphins; minimal frantic avoidance by trapped mullet. | 1. Multi-layered turbulent silt puffs spawned directly behind ring-maker's flukes.<br>2. Bending seagrass as ring-maker & silt wave pass.<br>3. Waterline splash crowns + droplets on every mullet leap & jaw snap + frantic mullet schooling inside shrinking ring. |

### Phased 4-Wave Rollout Plan
- **Wave 1 — Core Engine + Highest Visual ROI (4 episodes):** Build `ts/episodePhysics.ts` + `tests/episode-physics.test.ts` and retrofit `dolphin_mud_ring`, `octopus_long_watch`, `manta_ricochet`, and `electric_ray_battery`.
- **Wave 2 — Waterline, Splash & Surface Coupling (6 episodes):** Retrofit `gannet_plunge_dive`, `orca_wave_wash`, `bubble_net`, `blue_whale_gulp`, `iguana_cold_dive`, and `whalefall`.
- **Wave 3 — High-Speed Strikes, Replay Parity & Predator-Prey Coupling (7 episodes):** Retrofit `mantis_shrimp_strike`, `cuttlefish_hypnosis`, `thresher_whip`, `swordfish_bullet_time`, `sailfish_invisible_sword`, `humboldt_squid_double_life`, and `hammerhead_breath_hold`.
- **Wave 4 — Deep-Sea, Reef & Environmental Polish (7 episodes):** Retrofit `brine_pool`, `barreleye_thief`, `brinicle`, `hydrothermal`, `dvm`, `larvacean_mucus_palace`, and `coral_spawning`.

### Planned Files Touched (Upon Sign-Off)
- **[NEW]** `ts/episodePhysics.ts` — Shared deterministic micro-physics primitives
- **[NEW]** `tests/episode-physics.test.ts` — Unit tests for deterministic seeking, $C^0$ continuity, bounds, and zero NaN invariants
- **[MODIFY]** `ts/pwa.ts`, `tsconfig.test.json`, `ts/episodes.ts`, and `ts/render/episodes/{cetaceanPack,deepTinyLife,pelagicHunters,polarAbyssal,sensoryReef}.ts` — Wave-by-wave wiring, PWA cache bump, and HUD exclusion parity (`ts/simEngine.ts` needed no changes)

---

## 3. Track Checklists
Complete the active track(s) before coding; mark an unused track `N/A — <reason>`.

### Track A — UI, Routing & State Edge Cases
`N/A — pure visual/simulation physics retrofit; no routing, modal, or UI state changes.`

### Track B — Visual, Simulation & Standards Retrofit
- [x] **Applicable `rules/standards/*.md` invariants:** Every touched standard's checklist items verified ($C^0$ seam continuity across chapter boundaries, deterministic `1–4` seeking and zero-buffer slow-mo replay parity, `≥ 3.0 s` narration headroom untouched, `state.time` ambient motion during narration holds, live-HUD pill clearance via `exclusions`, Tier A/B/C 3D shading + crowd sprite caching, `1 - 0.74 * xa` X-Ray fade, and 60 FPS capped-particle performance budget).
- [x] **Factual claims & telemetry:** Zero fabricated numbers or unverified biological claims added; all added fluid/behavioral cues remain faithful to each episode's Science Claims Table and copy deck.

---

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-10 | 407/407 tests passing, 0 failures (`768f592`) |
| Live browser check (`1280×800` & `390×844`; routing/`Esc`/Back if Track A) | PASS | 2026-12-10 | Verified across Waves 1–4 sample + Atlas/Narwhal smoke; 0 console/page/network errors |
| Local checkpoint commit (`fix(episode-interaction-physics): implemented`) | PASS | 2026-12-10 | `8964636` + review fixes `768f592` |
| `/check-code 20261209` | PASS | 2026-12-10 | Reviewed 8964636, fixes verified at 768f592; deferred: none |
| `/check-ui plans/fixes/episode-interaction-physics 20261209 http://localhost:8123` | PASS | 2026-12-10 | Reviewed 8964636, fixes verified at 768f592; deferred: none |
