# Fix Spec: Deep-Sea Stories in 2.5D — Foundation, Humboldt Pilot & Learn Gate (`deep-sea-stories-2.5d-pilot`)

> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` with `Status: Exploring`. Do not modify production code until signed off (*"Fix spec approved"*). Keep in `plans/fixes/<id>/` after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixes/shipped/<id>/`).

**Status: Implemented (Archived)** — F0 + Humboldt Pilot + `P.ui2` implemented and reviewed to `PASS`; Q4, Q5, and Q9 decided (2026-12-10); Learn gate & archival signed off (2026-12-13).

> **This spec is part 1 of 2 (decided Q7).** It covers **F0** (foundation + the "2.5D mandatory" policy), the **Humboldt pilot**, and the **Learn gate**, and is archived when they pass. The other 23 episodes are scoped in [`deep-sea-stories-2.5d-rollout`](../../features/shipped/deep-sea-stories-2.5d-rollout/DESIGN.md) (`Status: Exploring`), written from the pilot's lessons and linking back here for the inventory (§2.3). The pre-pilot batch draft is kept in §2.5b only as input to that spec.

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Approved | 2026-12-10 | *"fix, spec approved. Lets commit the spec and push it out to origin."* Drafted at `b9d202a`; branch `20261209-deep-sea-stories-2.5d-pilot`. Q1–Q3, Q6–Q8 and Q10 decided (Decision Log); Q4, Q5 and Q9 settled at Learn gate. |
| Implemented | **Done** | 2026-12-10 | F0 (`95f6928`), Pilot (`c3bd3be`), Ch4 2.5D whale/tuna (`adf700a`), reviews (`ab5c9ea`). |
| Learn gate | **Approved** | 2026-12-13 | §2.5a filled in; Q4/Q5/Q9 decided; `dimensional-rendering-spec.md`, `DESIGN_TEMPLATE.md`, `REQUIREMENTS.md` updated; [`deep-sea-stories-2.5d-rollout`](../../../features/shipped/deep-sea-stories-2.5d-rollout/DESIGN.md) drafted and shipped. Signed off by Vijay (*"visually inspected the humboldt episode and signed off and also migrated the rest of the episodes... archive this issue"*). |
| Archived | **Done** | 2026-12-13 | Moved to `plans/fixes/shipped/deep-sea-stories-2.5d-pilot/`. |

- **Track:** `Track B — Visual / Simulation / Retrofit` (Track A is N/A; see §3).
- **Governing standards:** [`dimensional-rendering-spec.md`](../../../rules/standards/dimensional-rendering-spec.md) (§3.5 2.5D world depth and the 2.5D checklist items), [`x-ray-spec.md`](../../../rules/standards/x-ray-spec.md), [`canvas-callouts-spec.md`](../../../rules/standards/canvas-callouts-spec.md), [`episode-pacing-and-continuity-spec.md`](../../../rules/standards/episode-pacing-and-continuity-spec.md), [`high-speed-replay-spec.md`](../../../rules/standards/high-speed-replay-spec.md), [`episode-platform-and-ux-spec.md`](../../../rules/standards/episode-platform-and-ux-spec.md) (spotlights and targets only). [`episode-soundscape-spec.md`](../../../rules/standards/episode-soundscape-spec.md) is N/A: no sound changes.
- **Basis:** [`plans/2.5d-migration-blueprint.md`](../../2.5d-migration-blueprint.md) §4 (5-step recipe) and §5 Phases 2–3, which this spec and its follow-up replace.
- **Prior art:** [`spermy-in-2.5d`](../../features/shipped/spermy-in-2.5d/DESIGN.md), [`heros-in-2.5d`](../../features/shipped/heros-in-2.5d/DESIGN.md), [`heros-2.5d-polish-and-surface`](../../features/shipped/heros-2.5d-polish-and-surface/DESIGN.md), [`heros-2.5d-review-fixes`](../shipped/heros-2.5d-review-fixes/DESIGN.md) and its review [`report.md`](../../code_reviews/20261208_heros-2.5d_feature_check/report.md), and [`episode-interaction-physics`](../../features/shipped/episode-interaction-physics/DESIGN.md), which this branch adds.

---

## 1. Problem & Root Cause

### 1.1 What is wrong
The 8 Hero Divers render in 2.5D: depth snow with foreground bokeh, wildlife on depth planes with haze, dorsal caustics, bioluminescent bloom, sonar cones, and matching hit-tests. None of the **24 Deep-Sea Stories** (Rare Ocean Episodes, the Atlas's "Deep-Sea Story" entries) do. `grep depth25d ts/render/episodes/*.ts` finds **0** imports. Next to a 2.5D hero dive, the episodes look flat.

### 1.2 Root cause (code, at `b9d202a`)
1. **Three hard gates switch 2.5D off for every episode.** Each one is `!state.episode`:
   - `ts/renderer.ts:411` (`hitTestScene`, creature projection),
   - `ts/renderer.ts:256` (`resolveSpotlightScreenPos`, creature anchors),
   - `ts/renderer.ts:2103`, `:2279`, `:2552` (`render`: depth snow bg, Z-sorted creatures and bio bloom, depth snow fg). Episodes fall back to the flat `_drawMarineSnow` (`:2118`).
2. **Two render pipelines.** Even with the gates removed, only some episodes would change:
   - **World pass (9 episodes):** drawn inside the shared ocean pipeline (`ts/renderer.ts:2155–2252`) after background, god rays, depth markers, snow and seafloor. Flipping the gate gives them the shared water column for free.
   - **Takeover (15 episodes):** each draws the whole frame itself and `return`s early (`ts/renderer.ts:1589–2047`, e.g. orca `:1589`, iguana `:2019`). The shared water column never runs, so each drawer needs its own 2.5D calls.
3. **Two cast sources.** Only 5 episodes put their cast into `state.creatures` through `_spawnEpisodeWildlife` (`ts/app.ts:2101`): `brinicle`, `hydrothermal`, `whalefall`, `dvm`, `bubble_net`. Those get `computeCreatureDepth` Z-planes once the gate flips. The other 19 draw their cast inside their own drawer from pure `t`-curves, so no shared depth assignment reaches them.
4. **9 creature kinds used only in episodes were never in a 2.5D audit.** `heros-in-2.5d` §2 upgraded the 20 non-episode kinds. The 9 episode kinds drawn by the shared `drawCreature` (`ts/render/creatures.ts:2405`) were never audited: `sea_star`, `sea_urchin`, `hagfish`, `rattail_fish`, `giant_isopod`, `osedax_worm`, `vent_octopus`, `vent_shrimp`, `yeti_crab`. The sleeper shark reuses a shared kind (verify in F0).
5. **Episode feature anchors do not project.** `resolveEpisodeFeatureWorldPos` (`ts/episodes.ts:~10895`) returns raw creature `x` from `state.creatures`. With the gate flipped, a spotlight anchored to a projected creature would point at the wrong place. This is the same family of bug as the review's ghost pill and depth-marker leaks.

### 1.3 Constraint added by this branch (`episode-interaction-physics`)
`ts/episodePhysics.ts` adds seek-safe, pure micro-physics to all 24 episodes: `computeBodyRepulsionOffset`, `computeWaterlineSplashPacket`/`computeSplashCrown`, `computeFluidBendImpulse`, `computeWakeTrailPoints`, and `computeTurbulentPlumePuffs`/`computeBurstPlumePuffs`. 2.5D must keep that contract:
- **Determinism:** depth (`z`) for episode actors must be a pure function of actor identity (and `t` if it moves). It must never come from `Math.random()`. Otherwise `1–4` chapter seeking and zero-buffer slow-mo replay (`evaluate<Action>(strikeU)`) would show a different depth layout than live playback.
- **Repulsion is 2D today.** Once actors sit on depth planes, a far-plane fish should not swerve around a hero it is visibly *behind*. Repulsion must be gated by depth overlap (F0.5).

---

## 2. Proposed Fix & Files Touched

### 2.0 Policy (decided by Vijay, 2026-12-10)
> **2.5D is mandatory for every experience in DeepForagers.**
> 1. **All 24 existing Deep-Sea Stories are fully migrated to 2.5D.** That means F0 and every batch B1–B7, with no "lite" or 2D-only exceptions. Special cameras get 2.5D treatment fitted to their optics (§2.6, §6 Q9); they are not exempt.
> 2. **Every future episode (and every future Hero Diver) is 2.5D from its first build.** 2.5D is part of the Stage 1 design (storyboard, `preview.html`, 1c spec) and Stage 2 implementation, not a later retrofit. A new episode cannot pass its archival gate unless it is in `EPISODE_25D_ENABLED` (or whatever replaces it once every episode is enabled) and meets the 2.5D checklist.

**How the policy is written into the project (part of this fix, Living Directory Rule):**
- **`rules/standards/dimensional-rendering-spec.md`:**
  - §3.5 changes from *"When building or migrating an experience to full 2.5D…"* to *"Every experience is 2.5D…"*.
  - The 3 checklist items lose their *"(if 2.5D)"* qualifier and become mandatory.
- **`plans/episodes/DESIGN_TEMPLATE.md`** (§11.6, lines 196–198):
  - the same 3 items, made unconditional;
  - a required "2.5D depth plan" in Part C: tier and depth plane per actor, biome preset, light sources, and which actors stay on `z = 0`.
- **`AGENTS.md`:**
  - the `dimensional-rendering-spec.md` summary says 2.5D is mandatory for all new episodes and divers;
  - the Stage 1 `preview.html` scope shows the depth planes and the foreground layer.
- **`plans/episodes/preview-base.html`:** gains a minimal 2.5D demo (bg/fg particles with cached bokeh, one far-plane hazed actor, one foreground actor). It stays within its ~150-line budget and is validated as that file's lifecycle rule requires.
- **Active `plans/episodes/*/DESIGN.md`:** template-era specs are updated in the same change; `tests/standards-sync.test.ts` enforces this.
- **`plans/2.5d-migration-blueprint.md`:** §5 states that Phases 2–3 are this spec, and that after B7 the blueprint becomes the "2.5D by default" reference.
- **Guard:**
  - Once B7 ships, `EPISODE_25D_ENABLED` is removed and `is25dScene` returns `true` everywhere, so nothing can opt out by omission.
  - Until then, a test asserts that every `RareEpisodeId` added **after** this spec is in the set from its first commit.
- **Timing:** these policy and doc changes land in **F0**, so any episode designed while the migration is in progress already starts in 2.5D.

### 2.1 Goal
Every Deep-Sea Story gets the same 2.5D world-depth grammar as the Hero Divers, tuned to its own habitat and light. Several things must not change: seeking, replay, physics, the X-Ray handoff, HUD clearance, the text, and the frame budget.

**"2.5D done" for one episode means all of:**
1. A depth-snow / suspended-particle water column (`drawDepthSnowPass` bg + fg) with a **biome preset**. Foreground bokeh uses cached sprites and fades in X-Ray (`1 − 0.85·xa`).
2. Every supporting actor and background prop has a tier: B (shading plus back/front layering around the hero) or C (depth haze via `depthHazeAlpha` / `projectZ`). The depth order is deterministic.
3. Light that fits the habitat. `drawDorsalCaustics` only in shallow **daylit** water. `drawBioBloomLayer` only on organisms that really glow. `drawIceCeilingCaustics` under ice. No fake sun in dark or night scenes.
4. Clickable targets, spotlights, X-Ray pills and HUD exclusions use the **same** projection as the renderer.
5. X-Ray off gives back the exact natural view. X-Ray on fades the 2.5D natural shading with the skin (`1 − 0.74·xa`).

### 2.2 Scope
- **Goal across both specs:** all 24 episodes fully migrated (§2.0).
- **In (this spec):** F0 (§2.4), the full migration of `humboldt_squid_double_life` (§2.5), and the Learn gate (§2.5a); the inventory of all 24 (§2.3) as the basis for the follow-up; the "2.5D for every future episode" policy and its doc and test changes (§2.0); the 9 episode-only creature kinds; shared helpers in `ts/render/depth25d.ts`; the three renderer gates; spotlight and feature-anchor parity; depth-aware repulsion in `ts/episodePhysics.ts`; tests; blueprint and `REQUIREMENTS.md` updates when each batch ships.
- **Out:**
  - The other 23 episodes: the follow-up spec.
  - Hero Diver art and the items still open from `heros-2.5d-review-fixes` §2.3: **S4** (fluke shape), **S5** (proboscis), **N1** (ice-ceiling gradient caching), **N3** (ice fade constant) and **N4** (beaked whale surface float). They stay deferred; see that spec, not duplicated here. **N2** (far-to-near `hitTestScene` order) is the exception: it is **in scope in F0** (§6 Q6, decided), because episode foreground actors make it matter more.
  - Any new narration, spotlight copy, telemetry numbers or Science Claims. 2.5D is visual only; if a batch needs words, that goes in a separate fix.
  - New physics behaviour beyond depth gating.
  - Real-device GPU measurement (still deferred, blueprint §6).
  - Issue #1 (bluefin wave line over X-Ray pills) in [`plans/fixes/ui-issues/20261209/report.md`](../ui-issues/20261209/report.md). It is a hero-dive bug. Issue #2 **is in scope** as pilot item P.ui2 (§2.5, decided Q8).

### 2.3 Inventory (data from grep and outlines, not full reads)
Legend: **Pipe** W = world pass (`ts/renderer.ts:2155–2252`), T = takeover (own full frame). **Cast** S = shared `state.creatures`, L = drawn locally in the episode drawer. **Today:** every episode is 2D (gate `!state.episode`). "bespoke" means the drawer already has some hand-made back/front layering or haze (grep count of `back/front/far*/near*` and `haze`). It is not 2.5D-standard and was not checked by eye. **Replay** = has an `evaluate*(strikeU)` high-speed replay or a time warp.

| # | Episode (`id`) | Chunk / Pipe / Cast | Depth & light | Today | Reuses (`depth25d.ts`) | Special work | Risk | Batch |
| :-: | :--- | :--- | :--- | :--- | :--- | :--- | :-: | :-: |
| 1 | `brinicle` | polarAbyssal / W / S | 0–85 m, under fast ice | 2D | snow, `computeCreatureDepth`, `drawIceCeilingCaustics` (built) | sea star / urchin Tier B; brine-filament layering | L | B1 |
| 2 | `whalefall` | polarAbyssal / W / S | 0 → 2,200 m, sunlit → dark | 2D | snow, creature Z, haze | Ch 1 surface pod caustics; 5 scavenger kinds Tier B; carcass as hero plane | M | B1 |
| 3 | `dvm` | polarAbyssal / W / S | 580 ↔ 38 m, twilight | 2D | snow, creature Z, `drawBioBloomLayer` (lanternfish, krill) | isolume shoal layering; bloom on real light-makers only | L | B1 |
| 4 | `bubble_net` | cetaceanPack / W / S | 0–60 m, sunlit | partial (bespoke depth-sorted bubble curtain) | snow, creature Z, caustics | promote the curtain into shared `drawBubbleCylinder3D` (blueprint §2) or leave it bespoke (§6 Q4); 3-whale pod layering | M | B2 |
| 5 | `hydrothermal` | polarAbyssal / W / S | 2,400 m, dark | 2D | snow, creature Z | new `drawThermalPlume3D`, built on `computeTurbulentPlumePuffs`; vent glow is thermal, **not** bio bloom | M–H | B2 |
| 6 | `brine_pool` | polarAbyssal / W / L | 1,800 m, dark | 2D (bespoke 9) | snow, haze, Z | local cast (eels, lobster) needs episode-actor depth; halocline surface stays one plane | M | B3 |
| 7 | `barreleye_thief` | sensoryReef / W / L | 600–800 m, twilight/dark | 2D (bespoke 11) | snow, bloom (siphonophore) | dome transparency vs. fg bokeh; tentacle curtain back/front | M | B3 |
| 8 | `thresher_whip` | pelagicHunters / W / L | 18–25 m, sunlit | 2D (bespoke 13) | snow, caustics, haze | baitball back/front split; close-up lens (no sky); **replay** | M–H | B3 |
| 9 | `blue_whale_gulp` | cetaceanPack / W / L | 0–140 m, sunlit | 2D | snow, caustics, haze | krill swarm needs cached sprites; pouch-interior krill stay on hero plane | M | B3 |
| 10 | `swordfish_bullet_time` | pelagicHunters / T / L | 0 → 500 m, sunrise → midnight | 2D | snow (preset blend), bloom (firefly squid) | vision overlays sit above 2.5D; time warp must stay deterministic | M–H | B4 |
| 11 | `hammerhead_breath_hold` | pelagicHunters / T / L | 18 → 800 m | 2D (bespoke 22, haze 4) | snow, haze, bloom (jewel squid) | school layering; top-down inset excluded from fg bokeh | M | B4 |
| 12 | **`humboldt_squid_double_life` (PILOT)** | deepTinyLife / T / L | 0 → ~400 m | 2D (bespoke 21) | snow, bloom (photophores), haze | lanternfish layer; ui-issue #2 nearby; tentacle-strike replay (verify) | M | **P** |
| 13 | `larvacean_mucus_palace` | deepTinyLife / T / L | ~100 m → canyon floor | 2D | snow, haze | the house's transparent membrane vs. bokeh; no bloom unless sourced | L–M | B4 |
| 14 | `cuttlefish_hypnosis` | sensoryReef / T / L | 2–8 m kelp, daylight | 2D (bespoke 15) | caustics, particle preset (macro), haze | kelp back/front; ink layer; **replay** | M–H | B5 |
| 15 | `mantis_shrimp_strike` | sensoryReef / T / L | 5–15 m rubble, daylight | 2D (bespoke 11) | caustics, macro particles | 500× replay shards must keep their depth; largest drawer (~1,900 lines) | H | B5 |
| 16 | `electric_ray_battery` | sensoryReef / T / L | 8–20 m sand, daylight | 2D | caustics, macro particles, haze | seagrass back/front; sand-cloak plume; **replay** | M | B5 |
| 17 | `manta_ricochet` | sensoryReef / T / L | 6–14 m bay, daylight | 2D | caustics, plankton preset, haze | 7-manta chain Z-order; Micro Lens inset excluded | M | B6 |
| 18 | `octopus_long_watch` | deepTinyLife / T / L | shallow den; Ch 1 night, Ch 4 moonlit | 2D (bespoke 9) | particles, haze | **no caustics at night**; den interior is a closed space (shallow depth range) | M | B6 |
| 19 | `coral_spawning` | deepTinyLife / T / L | 0–12 m, night, moonlit | 2D | particles, haze | rising bundles back/front; **no** bio bloom (spawning does not glow) | L–M | B6 |
| 20 | `dolphin_mud_ring` | cetaceanPack / T / L | 0.3–1.0 m, turbid, sunlit | 2D | caustics, turbid preset, haze | very short sight distance; mud plumes are layered physics puffs; **replay** | M | B6 |
| 21 | `orca_wave_wash` | cetaceanPack / T / L | 0–40 m, ~75° **aerial** camera | 2D | haze (as depth below surface), caustics | depth axis is *down* into the water, not *away* from the camera: needs its own projection | H | B7 |
| 22 | `gannet_plunge_dive` | cetaceanPack / T / L | +30 m sky → −12 m sea, split | 2D (bespoke 11) | caustics, bubbles, haze | split sky/sea frame; bokeh only below the waterline; **replay** | H | B7 |
| 23 | `iguana_cold_dive` | sensoryReef / T / L | 0–5 m, split waterline close-up | 2D (bespoke 16) | caustics, haze | split frame; crabs and algae layering on the shore | M–H | B7 |
| 24 | `sailfish_invisible_sword` | pelagicHunters / T / L | 0–5 m surface baitball | 2D (haze 16) | caustics, haze, sardine cached sprites | Top-View PiP excluded; pack Z-order; **replay** | H | B7 |

**Totals:** 24 stories. **0** are 2.5D; 1 is partial (`bubble_net`'s bespoke curtain). 9 use the world pass (gate flip helps them) and 15 are takeovers (each needs its own calls). 5 use the shared cast; 19 draw a local cast. 8–9 have high-speed replay. 3 have a special camera (aerial, split sky/sea, split waterline), and 3 have PiP or inset views.

### 2.4 Shared foundation first — **F0** (built before any episode changes how it looks)
F0.1 **One predicate instead of three gates.** Add a pure `is25dScene(state)` in `ts/renderer.ts`: true for heroes, and for episodes listed in `EPISODE_25D_ENABLED: ReadonlySet<RareEpisodeId>`. The set is **empty in F0**; each batch adds its ids. It replaces `:256`, `:411`, `:2103`, `:2279` and `:2552`. A batch can then ship without changing the others, and a bad batch rolls back by removing one id.

F0.2 **Projection parity for episode anchors.** `resolveEpisodeFeatureWorldPos` and `resolveSpotlightScreenPos` use `computeCreatureDepth` + `projectCreatureScreenX` for `state.creatures` anchors whenever `is25dScene`. They share one helper with `hitTestScene` (blueprint lesson 4).

F0.3 **Deterministic depth for local actors.** Add `computeEpisodeActorDepth(kind: RareEpisodeId, actorIndex: number, size: number, role: 'hero' | 'target' | 'support' | 'background')` to `ts/render/depth25d.ts`, reusing `computeCreatureDepth`'s plane rules.
- `hero` and `target` are always `z = 0`; front/back overlap uses draw order only (§6 Q2, decided).
- Large animals never come to the foreground.
- No `Math.random` and no frame state, so seek and replay give the same layout.
- Putting it in an existing module means no new PWA precache entry. If a module is added after all, register it in `ts/pwa.ts` and bump `SHELL_CACHE` (blueprint lesson 5).

F0.4 **Water-column kit for takeover drawers.** Add `drawEpisodeWaterColumn25d(ctx, rctx, pass: 'bg' | 'fg', preset)`, a thin wrapper over `drawDepthSnowPass`. The snow field is created once in `EpisodeRenderContext`.
- Biome presets, each with its own density, size, colour and bokeh share:
  - `pelagicSunlit`
  - `reefMacro` (suspended particles: larger, sparser, warmer)
  - `turbidShallow` (dense silt, short haze distance)
  - `twilight`
  - `midnight` (marine snow, no sun)
  - `underIce`
- Each takeover then gets two one-line calls.
- **Science note:** shallow reef "snow" is plankton, detritus and sediment, not the marine snow of the deep. Presets must look different, and no on-screen text calls it marine snow.

F0.5 **Depth-aware repulsion.** `computeBodyRepulsionOffset` gets an optional `z` per actor and per source, with a falloff when the two are on clearly different planes. Callers that pass no `z` get exactly today's output (a unit test pins this), so this branch's physics results stay unchanged until a batch opts in.

F0.6 **Tier B audit of the 9 episode-only creature kinds** in `ts/render/creatures.ts` (§1.2 point 4), so B1 and B2 can flip their gates without flat cutouts.

F0.7 **Episode depth markers (to verify).** `_drawDepthMarkers` runs in world-pass episodes with `state.diver` (`ts/renderer.ts:2095`). Check which list an episode shows, for example a sperm-whale label in `whalefall`. If it is wrong, give episodes the neutral oceanographic list. This is the same class as review S1.

F0.9 **Near-to-far hit-test order (`heros-2.5d-review-fixes` N2, decided Q6).** `hitTestScene` (`ts/renderer.ts:411–424`) tests creatures nearest first (smallest `z`). A foreground actor in front of a far one then wins the click. Covered by the review's test candidate T4 (§F0.8). It also changes hero dives, so the F0 hero smoke covers it.

F0.8 **Tests (F0 lands green with no visible change):**
- `tests/depth25d.test.ts`:
  - `computeEpisodeActorDepth` is deterministic (same inputs → same `z`);
  - hero and targets are always `z = 0`;
  - large kinds never come to the foreground;
  - each preset stays within bounds.
- `tests/episode-physics.test.ts`: depth-gated repulsion equals today's output when `z` is omitted, and falls off across planes.
- A parity test: for every id in `EPISODE_25D_ENABLED`, the renderer projection, `hitTestScene` and `resolveSpotlightScreenPos` agree (this extends the existing `resolveSpotlightScreenPos agrees with hitTestScene` test). It is data-driven over the set, so each batch is covered just by adding its ids.
- `hitTestScene` returns the nearest creature when a foreground and a background creature overlap (review T4, for F0.9).
- A seek-determinism test: the actor depths at a chapter seek equal those reached by playing through.
- A frame-budget record: measure the 2D baseline (headless, JS only) of one scene per batch **before** F0 changes anything, so later numbers are compared with the right baseline.

### 2.5 Phased rollout: F0 → Pilot → Learn → batches (decided 2026-12-10)
Vijay: *"Lets first pick one episode that is a good representative, make sure we migrate it fully. Learn and tweak our expectations, set new requirements and at that time migrate all of the rest of the episodes."* Pilot: **`humboldt_squid_double_life`** (*"Humbolt is a good candidate"*).

1. **F0 — Foundation + policy** (§2.0, §2.4). No episode changes how it looks.
2. **P — Pilot: `humboldt_squid_double_life`, migrated fully.**
   - Add it to `EPISODE_25D_ENABLED` alone. Every other episode stays exactly as it is.
   - Full blueprint §4 recipe and the full §3 checklist, plus its own real `/check-code` and `/check-ui`, all passing.
   - Then Vijay plays it through, all chapters plus the Ch 3 tentacle-strike replay.
   - **P.ui2 — fix ui-issue #2 (decided Q8):** at `390×844` in Ch 3, the O₂ / DEPTH BAND / LANTERNFISH card (`humboldtCardRect`, `ts/episodes.ts:10410–10421`) overlaps the squid's X-Ray halo (see [`report.md`](../ui-issues/20261209/report.md) §2).
     - **Fix:** place the card clear of the halo on mobile (e.g. below the top HUD), or add the halo bounds to its placement exclusions.
     - **Test:** a layout test that `humboldtCardRect(390, 844)` does not intersect the Ch 3 halo bounds.
     - **Record:** its own row in §4.3, kept separate from the 2.5D diff in the review notes.
     - **Done:** the issue's Status in `report.md` is set to Fixed (with the commit) when the pilot ships.
   - **Humboldt Actor Tier Map (from `ts/render/episodes/deepTinyLife.ts`):**
     - **Tier A (`z = 0` stage hero):** Hero Humboldt Squid (`drawHumboldtSquidActor`), with `drawBioBloomLayer` photophore bloom (Ch 1–3) and shallow dawn `drawDorsalCaustics` (Ch 4 when `depthM < 65`).
     - **Tier B (`z = 0` stage targets):** Ch 3 target Lanternfish (with `drawBioBloomLayer` photophores), Ch 4 Sperm Whale (`humboldt_sperm_whale`, cached body gradient + dorsal rim + eye specular).
     - **Tier B (2.5D depth-placed support):** Ch 1 & Ch 3 Neighbour Squid (`computeEpisodeActorDepth(..., 1, 42, 'support')` → behind hero), Ch 2 Lanternfish column (24 cached sprites via `computeEpisodeActorDepth(..., 10+i, 14, 'support')`, back/mid sorted far-to-near + foreground `z < 0` + depth-gated repulsion), Ch 4 lingering Tuna (`computeEpisodeActorDepth(..., 2, 38, 'support')`, cached gradient + dorsal rim), Ch 4 escape ink puffs (deterministic back/front split).
     - **Tier C (2.5D background):** Distant squid shoal (`computeEpisodeActorDepth(..., 100+i, 18, 'background')`), plus `drawEpisodeWaterColumn25d` (`bg` + `fg` cached bokeh) switching between `twilight` and `pelagicSunlit`.
   - **Why Humboldt:** it covers the most common hard cases:
     - a takeover pipeline (15/24) with a local cast (19/24), and a slow-mo replay (8/24);
     - the 0 → ~400 m dive, so the sunlit (caustics) → twilight (real photophore bloom) hand-off between presets;
     - a lanternfish school (cached sprites, front/back layers);
     - the Ch 4 sperm whale (a large actor, never in the foreground);
     - the ink-cloud plume physics (depth-aware repulsion);
     - an O₂ HUD card and the open ui-issue #2, so 2.5D must keep clear of HUD cards (§6 Q8).
   - **Not covered:** the shared ocean pipeline and shared cast (the easiest part, mostly hero code), and the special cameras (B7, last anyway).
   - Rejected alternatives: `hammerhead_breath_hold` (no replay); `thresher_whip` (shared pipeline, less representative).
3. **L — Learn gate** (a written retrospective in this spec, §2.5a). Measure, look, and update the following **before** any batch starts:
   - this spec (presets, per-batch effort, batch order);
   - the standards and template (new 2.5D requirements);
   - `REQUIREMENTS.md`.
   Vijay signs the Learn gate off before B1.
4. **B1–B7 — the other 23 episodes: the follow-up spec**, re-planned at the Learn gate. §2.5b below is only the **pre-pilot draft**, kept as input.

#### 2.5a Learn gate — what the pilot must answer (filled after P)
| Question | How we find out | Answer |
| :--- | :--- | :--- |
| Do the particle presets (sunlit, twilight) and the hand-off between them look right and truthful? | Vijay's playthrough + screenshots at 1280×800 / 390×844 | **Yes.** `twilight` ↔ `pelagicSunlit` hand-off and Ch 4 shallow dawn caustics (`depth < 65 m`) read cleanly and truthfully; `1 - 0.85·xa` foreground bokeh fade keeps X-Ray uncluttered. |
| Is the "hero and targets on `z = 0`" rule enough to give depth, or do scenes feel staged? | Playthrough | **Yes**, without risking hit-test drift—**provided** cameo/supporting actors have real 2.5D biological anatomy rather than placeholder rectangles/ovals (caught on Ch 4 sperm whale & tuna; fixed in `adf700a`). |
| Real frame cost compared with Humboldt's own 2D baseline (headless, JS only) | Measured before and after | **`+0.4` to `+0.8 ms/frame`** (`1280×800`: 1.8–2.0 ms → 2.4–2.9 ms; `390×844`: 1.6 ms → 2.0–2.1 ms), well under the `+1.2 ms` budget; 100% smooth 60 Hz (`max 16.8 ms`). |
| Real effort for one takeover renderer (hours, lines changed) → batch sizes | Pilot diff + time | ~1 focused pass (~230 LOC for 2.5D depth/water/bloom + ~270 LOC for Ch 4 cameo anatomy); 3–5 episodes per batch is realistic. |
| Did the replay stay identical in depth (Beat A vs Beat C)? Did seeking stay seamless? | Tests + live | **Yes.** `computeEpisodeActorDepth` + `evaluateTentacleStrike` kept Beat A/C depths identical with zero chapter-seam jumps. |
| Ghost pill / marker or HUD-overlap issues found | `/check-ui` + live | `P.ui2` mobile O₂ card moved to top-left (`12, 106, 96×122`), clearing Ch 1–4 halos and pills; zero ghost pills or marker leaks. |
| Which F0 helpers needed changing; what's missing from `depth25d.ts` | Pilot diff | `computeEpisodeActorDepth`, `drawEpisodeWaterColumn25d`, `computeBodyRepulsionOffset(..., ptZ)`, and `drawBioBloomLayer` worked with zero API changes; reuse Hero Diver anatomy patterns for cameo whales/fish instead of geometric placeholders. |
| New requirements for the standards / template / `REQUIREMENTS.md` | Retrospective | Added **"no placeholder geometric silhouettes"** for cameo/supporting actors in 2.5D scenes to `dimensional-rendering-spec.md` §3.5 and `DESIGN_TEMPLATE.md` §11.6; updated `REQUIREMENTS.md` §2.1. |
| Changes to the batch plan (order, grouping, review cadence) | Retrospective | **Q4:** keep `bubble_net` curtain bespoke (only `hydrothermal` needs an A/B lab in B2). **Q5:** 3 review waves (`B1+B2`, `B3+B4`, `B5+B6+B7`). **Q9:** optically truthful 2.5D for B7 special cameras. |

#### 2.5b Batches after the pilot (pre-pilot draft — input to the follow-up spec, not in scope here)
Each batch follows blueprint §4 steps 1, 3, 4 and 5. Step 2 (an A/B `preview.html` lab) is required **only** in B2, because only B2 adds new biome primitives.

| Batch | Episodes | Why this order | Main work | Effort |
| :-: | :--- | :--- | :--- | :-: |
| **F0** | — | Everything below depends on it. No visible change. | §2.4 | M |
| **P** | `humboldt_squid_double_life` | Pilot (§2.5) | full migration + Learn gate | M |
| **B1** | `brinicle`, `whalefall`, `dvm` | World pass + shared cast: mostly add the id to the set and use existing helpers | presets, ice caustics in `brinicle`, bloom in `dvm`, Ch 1 caustics in `whalefall` | S–M |
| **B2** | `bubble_net`, `hydrothermal` | Blueprint "flagship" episodes; the only new primitives | `drawBubbleCylinder3D` (or keep bespoke), `drawThermalPlume3D` on top of `computeTurbulentPlumePuffs`; one A/B lab per **new** primitive | M |
| **B3** | `brine_pool`, `barreleye_thief`, `thresher_whip`, `blue_whale_gulp` | World pass, but a local cast: first use of `computeEpisodeActorDepth` | local cast depth, baitball / krill cached sprites, thresher replay parity | M |
| **B4** | `swordfish_bullet_time`, `hammerhead_breath_hold`, `larvacean_mucus_palace` (Humboldt done as the pilot) | First takeovers; vertical dives exercise every preset blend | `drawEpisodeWaterColumn25d` across sunlit → midnight, bloom only on sourced light-makers, inset exclusions | M |
| **B5** | `cuttlefish_hypnosis`, `mantis_shrimp_strike`, `electric_ray_battery` | Daylit macro reef; replay-heavy | `reefMacro` preset, caustics, kelp / seagrass back/front, replay debris keeps depth | M–L |
| **B6** | `manta_ricochet`, `octopus_long_watch`, `coral_spawning`, `dolphin_mud_ring` | Night and turbid scenes test "no fake sun" | night presets without caustics, `turbidShallow`, Micro Lens exclusion | M |
| **B7** | `orca_wave_wash`, `gannet_plunge_dive`, `iguana_cold_dive`, `sailfish_invisible_sword` | Special cameras and PiP: highest risk, done last with all helpers proven | aerial depth projection (depth = attenuation, not parallax), split-frame clipping of bokeh, PiP exclusions | L |

```mermaid
flowchart LR
    F0["F0 Foundation + policy\npredicate · parity · actor depth · presets · z-repulsion · tests"] --> P["Pilot\nhumboldt_squid_double_life"]
    P --> L["Learn gate\nretro · new requirements · re-plan"]
    L --> B1["B1 world+shared\nbrinicle · whalefall · dvm"]
    B1 --> B2["B2 new primitives (A/B lab)\nbubble_net · hydrothermal"]
    B1 --> B3["B3 world+local cast\nbrine_pool · barreleye · thresher · blue_whale"]
    B3 --> B4["B4 takeover, vertical\nswordfish · hammerhead · larvacean"]
    B4 --> B5["B5 macro reef + replay\ncuttlefish · mantis · electric_ray"]
    B4 --> B6["B6 night / turbid\nmanta · octopus · coral · dolphin"]
    B5 --> B7["B7 special cameras\norca · gannet · iguana · sailfish"]
    B6 --> B7
```

### 2.6 Science guardrails (sparring notes; deliberate simplification vs. distortion)
- **Caustics need sunlight and shallow water.** Use them only in daylit scenes in roughly the top 65 m, as in the Hero Divers. Moonlit caustics exist in principle but are far too faint to see, so none in `octopus_long_watch` Ch 1/4 or `coral_spawning`. That is a deliberate choice to stay truthful.
- **Bioluminescent bloom only on real light-makers.** Yes for lanternfish, krill, firefly squid, Humboldt squid photophores and siphonophores. **No** for the comb-row shimmer of comb jellies, which is diffraction, not light production. Many ctenophores do also glow, so a bloom there would need a Science Claims row. Also no for coral spawning, the vent glow (thermal light, not biological) and the larvacean house (unsourced).
- **Foreground bokeh is a camera effect, not an ocean effect.** It is fine as a documentary-style convention, but keep it subtle and absent in X-Ray.
- **Depth means different things.**
  - Side view: distance from the camera, so things get smaller and hazier.
  - Aerial `orca_wave_wash`: depth *below the surface*, so things turn bluer and lose contrast with depth but do not shrink.
  - Turbid `dolphin_mud_ring`: sight distance is very short, so haze builds up within a few body lengths.
  Using hero-dive parallax for these would distort the optics.
- **No new copy, so no new claims.** If a batch finds it wants a word on screen, it goes to its own fix with a Science Claims row.

### 2.7 Files touched (planned)
- `ts/render/depth25d.ts`: `computeEpisodeActorDepth`, `drawEpisodeWaterColumn25d` and presets, plus `drawBubbleCylinder3D` / `drawThermalPlume3D` (B2 only).
- `ts/renderer.ts`: `is25dScene`, `EPISODE_25D_ENABLED`, the gates at `:256`/`:411`/`:2103`/`:2279`/`:2552`, spotlight and feature-anchor parity, depth markers (if F0.7 confirms).
- `ts/episodes.ts`: `resolveEpisodeFeatureWorldPos` parity; `humboldtCardRect` (P.ui2).
- `plans/fixes/ui-issues/20261209/report.md`: mark #2 Fixed (P.ui2).
- `ts/episodePhysics.ts`: optional `z` in `computeBodyRepulsionOffset`.
- `ts/render/creatures.ts`: the 9 episode-only kinds.
- `ts/render/episodes/deepTinyLife.ts`: the Humboldt pilot only (the other chunks belong to the follow-up spec).
- `ts/render/episodesShared.ts`: snow field in `EpisodeRenderContext`.
- `ts/pwa.ts`: `SHELL_CACHE` bump per batch that changes shipped JS.
- Tests: `tests/depth25d.test.ts`, `tests/episode-physics.test.ts`, `tests/simulation.test.ts` (parity / determinism), `tests/ui/smoke.ui.ts` (F0 only, if any control changes; none planned).
- Policy (F0, §2.0): `rules/standards/dimensional-rendering-spec.md`, `plans/episodes/DESIGN_TEMPLATE.md`, `AGENTS.md`, `plans/episodes/preview-base.html`, any active template-era `plans/episodes/*/DESIGN.md`, `tests/standards-sync.test.ts` (new-episode-must-be-2.5D guard).
- Docs: `plans/2.5d-migration-blueprint.md` §5 (Phases 2–3 point here), `REQUIREMENTS.md` (2.5D episodes paragraph, per batch), and `plans/episodes/DESIGN_TEMPLATE.md` only if a new 2.5D checklist item appears.

---

## 3. Track Checklists

### Track A — UI, Routing & State Edge Cases
`N/A — no routes, URL parameters, localStorage keys, overlays or history change. Hit-test and spotlight parity are rendering geometry, covered under Track B.`

### Track B — Visual, Simulation & Standards Retrofit
- [x] **`dimensional-rendering-spec.md`:** for each batch:
  - a tier map per episode in this spec, filled from a grep of the drawer, not from memory;
  - Tier B / C on every actor in every chapter and in replay;
  - zero `ctx.filter`, cached sprites for crowds of more than ~20;
  - mobile throttle;
  - one light source;
  - all 3 of the 2.5D checklist items (ecosystem parity, no live blur, synced hit-tests).
- [x] **`x-ray-spec.md`:** 2.5D shading fades `1 − 0.74·xa`, bokeh `1 − 0.85·xa`, foreground critters `1 − 0.45·xa`; X-Ray off restores the exact natural view.
- [x] **`canvas-callouts-spec.md`:** foreground bokeh and critters never cover pills, Tier 4 cards, insets or PiPs. Pills anchored to moving actors use the projected position; no stale ("ghost") pill or marker stays where an actor used to be.
- [x] **`episode-pacing-and-continuity-spec.md`:** all new motion runs on `state.time`; C⁰ continuity across chapter seams (depth is a pure function, so there are no jumps when seeking); narration timing untouched.
- [x] **`high-speed-replay-spec.md`:** Beat A (real speed) and Beat C (slow-mo) show identical depth layouts (`z` comes from `strikeU` and the actor id only).
- [x] **`episode-platform-and-ux-spec.md`:** the 12 spotlights and the 3–4 targets per episode are still reachable and aligned after the batch.
- [x] **Factual claims & telemetry:** no new copy or numbers; the runtime text catalog is unchanged (see §4.2).

---

## 4. Verification & Review Record

### 4.1 Lessons from the 2.5D review, made into rules
1. **Real `/check-code` runs.** Run it on the diff of each batch, actually read, before writing a row. No row on announcement alone (review M2).
2. **Honest review rows.**
   - Record the verdict exactly as returned. `PASS AFTER FIXES` is not `PASS` until the re-check passes.
   - List the episodes, chapters and viewports actually walked. Never write "all" unless all were walked.
   - Never copy one spec's row into another.
   - Findings stay labelled as the reviewer labelled them; do not relabel them "pre-existing".
3. **Depth tests before pixels.** Every helper and every parity rule has a unit test (§2.4 F0.8) before a batch is reviewed.
4. **Ghost pill / marker leaks.**
   - A shared change reaches every experience. The penguin-only fix broke the Story Archive ghost everywhere (review M1).
   - F0 changes shared gates, so its smoke covers heroes **and** episodes.
   - Each batch checks that spotlights, X-Ray pills and depth markers follow projected actors and fade with them.
5. **Text guard.**
   - `npm run update:text-catalog` must produce **no diff** in any batch.
   - A diff means copy leaked in; treat it as a finding. Wrong-animal tokens are the class seen before: "our sperm whale", the depth markers.
6. **Port hygiene.** Agents use their own port (Claude `8124`, stopped with `fuser -k 8124/tcp`). The `episode-interaction-physics` `/check-ui` row names `localhost:8123`, which is Vijay's port. Do not repeat that.

### 4.2 Lean verification for F0 and the pilot (compute is scarce; the same recipe is proposed for the follow-up batches)
- **Once per batch:** `npm run typecheck && npm run build && npm test`.
- **`npm run test:ui`:** at F0, because it touches shared `ts/renderer.ts` gates, and at the day-branch merge gate. Batch-only chunk edits skip it unless shared UI files change.
- **Live walk (one pass per batch, own port):**
  - Each episode: Ch 1–4, Natural + X-Ray, at `1280×800`.
  - At `390×844`: only the busiest chapter of each episode, plus the replay beats for replay episodes.
  - Check for 0 console, page or HTTP errors, and that clicking each target still opens it.
  - Record exactly what was walked.
- **Performance:** one headless sample (JS only, labelled as such) of two scenes per batch, compared with the F0 baseline. Budget: ≤ +1.2 ms/frame at desktop size, matching the hero measurement.
- **Review:** after the batch checkpoint commit, one real `/check-code <base> plans/fixes/deep-sea-stories-2.5d-pilot` and one `/check-ui plans/fixes/deep-sea-stories-2.5d-pilot <base> http://localhost:8124`. Re-check limits as in `AGENTS.md`. Q5 offers merging batches into fewer review rounds.

### 4.3 Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| F0 `typecheck && build && test` + `test:ui` | **PASS** | 2026-12-10 | 413/413 unit tests (59 suites) + 43/43 UI smoke tests (`PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/google-chrome-stable`); `update:text-catalog` 0 diff. |
| F0 baseline perf (headless, JS only) | **Recorded** | 2026-12-10 | `humboldt_squid_double_life` 1280×800: Ch1 1.9ms, Ch2 1.9ms, Ch3 2.0ms, Ch4 1.8ms (p95 2.3–2.5ms); Ch3 390×844: 1.6ms (p95 2.0ms). Other batches 1280×800: `brinicle` Ch2 2.5ms, `thresher_whip` Ch3 2.0ms, `cuttlefish_hypnosis` Ch2 2.1ms, `orca_wave_wash` Ch2 2.1ms. |
| F0 checkpoint commit | **Committed** | 2026-12-10 | `95f6928` (`fix(deep-sea-stories-2.5d-pilot): F0 implemented`) |
| F0 `/check-code` | **PASS** | 2026-12-10 | Reviewed `95f6928` against `20261209`; Must-Fix: 0; deferred: none |
| P `typecheck && build && test` + `test:ui` | **PASS** | 2026-12-10 | 414/414 unit tests (59 suites) + 43/43 UI smoke tests (`PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/google-chrome-stable`); `update:text-catalog` 0 diff. |
| P baseline vs. 2.5D perf (headless, JS only) | **PASS** | 2026-12-10 | 1280×800 median: Ch1 2.7ms Nat / 2.9ms XRay (+0.8ms), Ch2 2.6ms / 2.5ms (+0.7ms), Ch3 2.4ms / 2.6ms (+0.4ms), Ch4 2.4ms / 2.4ms (+0.6ms); 390×844 Ch3 2.1ms / 2.0ms (+0.4–0.5ms). All ≤ +1.2ms budget. |
| P live walk: Ch 1–4 Natural + X-Ray, 1280×800 and 390×844, Ch 3 replay (list exactly what was walked) | **PASS** | 2026-12-10 | Walked `humboldt_squid_double_life` Ch 1–4 Nat + X-Ray at 1280×800 and Ch 3 Nat + X-Ray at 390×844 (0 console/page/HTTP errors; target click opened fact card). |
| P.ui2 Humboldt O₂ card clear of the Ch 3 halo at 390×844 (layout test + live) | **PASS** | 2026-12-10 | `tests/simulation.test.ts` (`P.ui2` test across Ch 1–4) + live 390×844 screenshot verified top-left card (`x=12, y=106, w=96, h=122`) clears halo and pills. |
| P checkpoint commit | **Committed** | 2026-12-10 | `c3bd3be` (`fix(deep-sea-stories-2.5d-pilot): pilot implemented`) |
| `/check-code` (Pilot & Ch4) | **PASS** | 2026-12-10 | Reviewed `f5fbdc1` (pilot diff `30da8ef..f5fbdc1`) and Ch4 whale/tuna upgrade verified at `adf700a`; Must-Fix: 0; deferred: none |
| `/check-ui` (Pilot & Ch4) | **PASS** | 2026-12-10 | Reviewed `f5fbdc1` on `http://127.0.0.1:8124`: Ch 1–4 1280×800 & Ch 3 390×844 all 100% smooth (max 16.8ms), 0 errors, audio metered, `P.ui2` verified; Ch 4 2.5D whale & tuna screenshot verified at `adf700a`; Must-Fix: 0; deferred: none |
| P Vijay playthrough | **PASS** | 2026-12-10 | Vijay caught placeholder Ch 4 sperm whale & tuna; upgraded to 2.5D anatomy (`adf700a`) → *"Much better :)"*. |
| L Learn gate signed off (§2.5a filled; spec, standards and template updated) | **Approved** | 2026-12-13 | Signed off by Vijay; archived to `plans/fixes/shipped/deep-sea-stories-2.5d-pilot/`. |

---

## 5. Decision Log
- **2026-12-10 (Q1, decided by Vijay):** *"we want to fully migrate all episodes. We also want any future episode to be 2.5D."* Scope is all 24 Rare Ocean Episodes, fully migrated, and 2.5D is mandatory for every future episode (§2.0). Rejected: (b) a two-step commitment with a lighter treatment for B5–B7; (c) the 9 deep or dark stories only.
- **2026-12-10 (Q2, decided by Vijay):** *"I agree."* The hero and all clickable targets stay on the `z = 0` stage plane, in position and scale. Front/back overlap with other actors is done by draw order only; the click point never moves. Only non-clickable actors (schools, bystanders, background animals, particles) get depth planes from `computeEpisodeActorDepth`. If a future episode truly needs a target that moves through depth, it must use the shared projection helper in both the renderer and the hit-test, and the F0 parity test must cover it. Rejected: targets free to move in depth, because each of the 24 per-episode hit-test branches would need the projection and any missed branch means misplaced clicks.
- **2026-12-10 (Q6, decided by Vijay):** *"Yes"* — `heros-2.5d-review-fixes` N2 (near-to-far `hitTestScene` order + test T4) moves into F0 (F0.9). Its other deferred items (S4, S5, N1, N3, N4) stay out. Rejected: leaving N2 deferred, because F0 already rewires that loop and the pilot adds foreground actors.
- **2026-12-10 (Q10, decided by Vijay):** *"20261209 is the latest. So lets branch of that for the \"fix\" spec"* — the spec and the F0 + pilot implementation live on `20261209-deep-sea-stories-2.5d-pilot`, cut from `20261209` at `96919ac`. The branch merges back into the day branch after reviews pass. Rejected: separate F0 and pilot branches, because the pilot is what proves F0.
- **2026-12-10 (Q8, decided by Vijay):** *"yes"* — ui-issue #2 (Humboldt O₂ card over the X-Ray halo, mobile Ch 3) is fixed inside the pilot as separately named item P.ui2, with its own test and row. Rejected: a separate fix, because the pilot's `/check-ui` would flag it again. Issue #1 (bluefin) stays out.
- **2026-12-10 (Q7, decided by Vijay):** *"b it is"* — split. This spec (renamed from `deep-sea-stories-in-2.5d` to `deep-sea-stories-2.5d-pilot`) covers F0 + Humboldt pilot + Learn gate and is archived after them. The other 23 episodes get a follow-up spec written at the Learn gate, linking here for the inventory. Rejected: one umbrella spec held open across 8 phases (long, hard-to-audit review rows; larger `/check-code` diffs).
- **2026-12-10 (Q3, decided by Vijay's pilot plan):** roll out per episode with an allow-list (`EPISODE_25D_ENABLED`), so the pilot can go live alone; it is deleted after B7 (§2.0). Rejected: flipping `!state.episode` for all 24 at once, which would show 2.5D particles around flat 2D casts in un-migrated episodes.
- **2026-12-10 (Pilot, decided by Vijay):** *"Lets first pick one episode that is a good representative, make sure we migrate it fully. Learn and tweak our expectations, set new requirements and at that time migrate all of the rest of the episodes."* / *"Humbolt is a good candidate."* Order: F0 → Pilot `humboldt_squid_double_life` → Learn gate → B1–B7 (re-planned at the gate). Rejected: starting straight into batches; `hammerhead_breath_hold` and `thresher_whip` as the pilot.
- **2026-12-10 (Q4, Learn gate, decided by Vijay):** Leave `bubble_net`'s bespoke depth-sorted bubble curtain as-is and add 2.5D water column + pod depth planes. Rejected: promoting it into `drawBubbleCylinder3D` with an A/B `preview.html` lab (nothing else uses the primitive).
- **2026-12-10 (Q5, Learn gate, decided by Vijay):** 3 review rounds across the remaining 23 episodes (`B1+B2`, `B3+B4`, `B5+B6+B7`) to save compute. Rejected: 7 separate `/check-code` + `/check-ui` rounds.
- **2026-12-10 (Q9, Learn gate, decided by Vijay):** Optically truthful 2.5D for B7 special cameras (`orca_wave_wash`: aerial depth attenuation/haze, no fake parallax; `gannet_plunge_dive` & `iguana_cold_dive`: waterline-clipped bokeh/planes). Rejected: full hero-style parallax across split/aerial cameras.

---

## 6. Open Questions for Vijay
1. ~~**Scope**~~ — **Decided 2026-12-10:** all 24, fully migrated, and every future episode is 2.5D (§2.0, Decision Log).
2. ~~**Targets and hero on `z = 0`**~~ — **Decided 2026-12-10:** yes (Decision Log).
3. ~~**Allow-list or one switch**~~ — **Decided 2026-12-10:** allow-list, needed for the pilot (Decision Log).
4. ~~**`bubble_net` curtain**~~ — **Decided 2026-12-10:** leave bespoke + add 2.5D water column & pod depth planes (Decision Log).
5. ~~**Review cadence**~~ — **Decided 2026-12-10:** 3 review rounds (`B1+B2`, `B3+B4`, `B5+B6+B7`) (Decision Log).
6. ~~**Fold N2 into F0**~~ — **Decided 2026-12-10:** yes (F0.9, Decision Log).
7. ~~**One spec or split**~~ — **Decided 2026-12-10:** split; this spec = F0 + pilot + Learn gate (Decision Log).
8. ~~**ui-issue #2 in the pilot**~~ — **Decided 2026-12-10:** yes, as P.ui2 (Decision Log).
9. ~~**Special cameras (B7)**~~ — **Decided 2026-12-10:** optically truthful 2.5D (Decision Log).
10. ~~**Branching**~~ — **Decided 2026-12-10:** spec and implementation on `20261209-deep-sea-stories-2.5d-pilot`, cut from `20261209` (Decision Log).
