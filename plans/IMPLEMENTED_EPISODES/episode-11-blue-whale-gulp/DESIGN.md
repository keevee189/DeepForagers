# Design Document — Episode 11: Blue Whale ("The Biggest Gulp on Earth")

> **Idea ID:** `episode-11-blue-whale-gulp` · **Code ID:** `blue_whale_gulp`
> **Status:** `Implemented` *(Taxonomy: `Exploring` | `Approved` | `Parked` | `Implemented`)*
> **Category:** Rare Ocean Episode (Wave 2 — Global Tropics & Arid-Coast Expansion → California Current)
> **Interactive Visual Storyboard:** [preview.html](./preview.html)
> **Backlog Reference:** [ideas.md — Episode 11](../ideas.md)

---

## 0. Story in One Breath

The largest animal that has ever lived survives on animals the size of a paperclip — and every meal is a gamble. A blue whale dives into a crimson krill swarm, throws its jaw open, and **swallows a body of water as heavy as itself** in a few seconds. The open mouth acts like a parachute and stops the whale almost dead in the water. Then it squeezes the water out through its baleen, keeps the krill, and rises to breathe while its heart — beating as slowly as **2 times a minute** on the dive — races back up at the surface.

---

## 1. Location — Santa Barbara Channel, Channel Islands (California)

| Field | Value |
| :--- | :--- |
| **Pin** | `34.1°N, 119.8°W` — Santa Barbara Channel, north of Santa Cruz Island |
| **Region** | California Current, Eastern Pacific |
| **Season** | Summer–autumn feeding aggregations |
| **Why here** | The Eastern North Pacific population (~1,600–2,000 animals) is the largest remaining blue whale population on Earth. Each summer, wind-driven upwelling along the Channel Islands builds dense swarms of krill (*Thysanoessa spinifera*, *Euphausia pacifica*), making the channel one of the densest blue whale feeding hotspots anywhere. Much of the tag research that measured blue whale lunges was done in the Southern California Bight. |
| **Atlas impact** | Monterey Bay (Barreleye, `36.7°N`) is only ~3° away, so both pins would overlap at world view. Add a new **`california_current`** atlas cluster ("California Current — Monterey Canyon & Channel Islands") that groups the two and spiderfies them on zoom-in, the same way the Antarctic clusters work. |

*Rejected alternatives:* **Sea of Cortez** (mostly a winter/spring calving & nursery area with fewer animals), **Arabian Sea** (small, endangered, little-studied resident population), **Monterey Bay** (scientifically perfect — the 2019 heart-rate study was done there — but already holds the Barreleye pin).

---

## 2. Scientific & First-Principles Audit

- **Scale**: Eastern North Pacific blue whales reach `~22–25 m` and `~70–100 t` (Antarctic giants were larger). On screen the whale fills most of the viewport; a scale bar reads *"25 m ≈ 2 school buses"*.
- **Lunge kinematics (rorqual lunge feeding)**:
  1. Accelerate toward the krill patch to roughly `3–4 m/s`, often rolling onto the side.
  2. Drop the lower jaw to a gape of `~80°`.
  3. **Engulfment (~6 s)**: the elastic **ventral groove blubber** (the pleated throat — ~70–100 grooves) unfolds and balloons, taking in a mass of water and krill **comparable to the whale's own body mass** (tens of tonnes; order of `~80–100 t` for the largest).
  4. **Parachute braking**: the open mouth and inflating pouch create enormous drag; the whale decelerates almost to a stop (`~4 → <1 m/s`). This is why each lunge is energetically expensive.
  5. **Filtration (~1 min)**: the jaw closes, the pouch contracts, and the tongue pushes the water out between **~300 baleen plates per side**; krill stay trapped on the fringed inner edges and are swallowed.
- **Ram, not suction (common misconception)**: rorquals do **not** suck prey in. The whale's forward momentum drives the open mouth over the water and accelerates it forward; the resulting **positive** pressure inside the mouth pushes outward, the tongue inverts into the throat cavity, and the ventral pouch balloons (its muscles resist and control the stretch). A **bow wave** of higher pressure ahead of the mouth can push krill away, which is why the whale must be fast. Suction feeding is real in other whales — e.g. **Cuvier's beaked whale** (piston-tongue suction, Hero Diver C) — a good contrast for a future episode.
  - *On screen*: krill inside the band swept by the open mouth are overtaken and scooped up (the whale coasts ~10 m under parachute drag, `x(t) = ln(1 + k·v0·t)/k`), warm bow-wave arcs push krill ahead, and X-Ray shows ram-pressure arrows pushing the pleats outward with a "No Suction!" pill.
- **The gamble**: a lunge only pays off in a dense swarm — the energy gained can be **dozens of times** the cost of the lunge. In a sparse patch the whale loses. This is the dramatic hook for Ch 2–3.
- **Daily intake**: Eastern North Pacific blue whales eat roughly **16 tonnes of krill a day** during the feeding season (Savoca et al., 2021).
- **Heart (Goldbogen et al., 2019, Monterey Bay)**: on deep feeding dives the heart slows to as low as **`2 bpm`**, with a brief rise after each lunge; at the surface it races to **`~25–37 bpm`** to reload oxygen. Shown as a giant X-Ray heart with a booming, audible beat.
- **Depth**: daytime krill layers in the channel sit at roughly `100–250 m`; the episode's feeding stage is `~140 m` (`15 atm`, `~9°C`), then ascends to the surface for the spout and heart-rate recovery.

### Numbers to double-check before shipping
| Claim | Value used | Confidence |
| :--- | :--- | :--- |
| Engulfed water vs body mass | "about its own body mass", `~80–100 t` max | Medium — confirm against Goldbogen et al. 2011/2012 |
| Energy return per lunge | "dozens of times the cost" (no exact multiplier) | Deliberately hedged |
| Daily intake | `~16 t/day` (ENP, feeding season) | High — Savoca et al. 2021 |
| Minimum heart rate | `2 bpm` (max `~37 bpm` at surface) | High — Goldbogen et al. 2019 |
| Baleen plate count | `~270–395` per side ("~300") | High |

---

## 3. Visual System & Atmosphere

| Element | Color / Style | Purpose |
| :--- | :--- | :--- |
| **California Current water column** | Teal-green upwelling `#0e4a5c` near the surface → deep blue `#062236` at `140 m`, drifting phytoplankton motes | Cold, productive water (different from the turquoise tropics of the Thresher) |
| **Blue whale** | Mottled blue-grey `#5b7a99` with pale speckles, long slender body, tiny dorsal fin, broad flat U-shaped head, pale ventral pleats | Instantly recognizable; huge on screen (~45–55% of viewport width) |
| **Ventral pleat pouch** | ~22 pleat lines that spread apart and turn pale pink-white `#f1d4d4` as the pouch inflates to ~3–4× | The hero shot: an accordion turning into a balloon |
| **Krill swarm** | 220+ tiny crimson-pink `#fb7185` / `#f43f5e` particles in a flocking cloud with shimmer; individual krill flinch away from the jaw | Dense, living target; dramatic contrast with the whale |
| **Baleen sieve** | Comb of dark plates `#1f2937` with pale fringe; X-Ray shows water arrows (blue) leaving, krill (pink) trapped | Explains filter feeding visually |
| **Heart (X-Ray)** | Crimson heart `#ef4444` the size of a small car with a pulse ring; huge slow beats in Ch 1–3, rapid beats at the surface | Physiology wow moment with sound |
| **Spout** | 9 m column of white mist above the surface in Ch 4 | Satisfying finale |
| **Scale bar & HUD readouts** | Speed gauge (`m/s`), gulp volume (`t of water`), heart (`bpm`) | Numbers kids can watch change |

---

## 4. 4-Chapter Story Arc (`~96 s`, `0–140 m`)

| Chapter | Window | Title | Visual & Behavioral Beats |
| :--- | :--- | :--- | :--- |
| **Ch 1** | `0–22 s` | **A Giant Meets a Swarm** | Camera opens on a dense crimson krill cloud. A gigantic shadow slides in from the left — the camera pulls back to reveal the whole 25 m whale with a scale bar. The whale glides down to `140 m`; its heart slows (X-Ray: `8 → 4 bpm`). |
| **Ch 2** | `22–44 s` | **The Lunge** | The whale powers its flukes, accelerates to `~4 m/s`, rolls onto its side, and drops its jaw to `~80°`. Krill at the edge of the swarm flinch and scatter. Speed gauge climbs. |
| **Ch 3** | `44–70 s` | **The Biggest Gulp on Earth** | **Hero shot.** The open mouth rams forward through the swarm (no suction), overtaking the krill while a bow wave pushes some ahead; the rammed water's pressure balloons the pleated pouch into a giant water-filled bag. Drag arrows grow; the speed gauge falls `4 → <1 m/s` ("parachute brake"). Gulp counter climbs to `~80 t`. The jaw closes, the pouch squeezes, and sheets of water stream out through the baleen while krill stay trapped (X-Ray flow arrows). |
| **Ch 4** | `70–96 s` | **Heartbeat of a Giant** | The whale rises toward the light. X-Ray heart beats once every ~30 s (`2 bpm`) with a deep boom; at the surface the whale blows a 9 m spout and the heart races to `~30 bpm`. Closing card: *"~16 tonnes of krill a day."* |

---

## 5. State Flow & Interactivity

```mermaid
stateDiagram-v2
    [*] --> Ch1_GiantMeetsSwarm: 0s (Scale reveal, glide to 140 m)
    Ch1_GiantMeetsSwarm --> Ch2_Lunge: 22s (Accelerate to ~4 m/s, roll, jaw drop)
    Ch2_Lunge --> Ch3_Gulp: 44s (Pouch balloons, parachute brake, filter)
    Ch3_Gulp --> Ch4_Heartbeat: 70s (Ascend, 2 bpm boom, spout, heart races)
    Ch4_Heartbeat --> [*]: 96s (Complete)
```

- **Deterministic**: every visual is a pure function of `elapsed` (like the Thresher's `evaluateThresherStrike`), so pause, speed, and the chapter jumper stay exact. A pure `evaluateBlueWhaleLunge(u)` drives jaw gape, pouch inflation, speed and gulp mass across Ch 2–3.
- **4 Clickable Targets**: `bluewhale_pouch` (Ventral Pleat Pouch), `bluewhale_baleen` (Baleen Sieve), `bluewhale_krill` (Krill Swarm), `bluewhale_heart` (Giant Heart).
- **12 Chapter-Synced Spotlights** (3 per chapter):
  - Ch 1: `bluewhale_scale` (25 m = 2 School Buses), `bluewhale_krill_swarm` (Krill: 2 cm Each), `bluewhale_slow_heart` (Heart Slows on the Dive • Press X)
  - Ch 2: `bluewhale_fluke_power` (Flukes Power to ~4 m/s), `bluewhale_side_roll` (Rolling onto Its Side), `bluewhale_jaw_drop` (Jaw Drops ~80°)
  - Ch 3: `bluewhale_pleats_unfold` (Ram, Not Suction: Pleats Balloon!), `bluewhale_parachute` (Parachute Brake • Press X), `bluewhale_baleen_filter` (Baleen Keeps the Krill • Press X)
  - Ch 4: `bluewhale_two_bpm` (2 Beats a Minute!), `bluewhale_spout` (9 m Spout), `bluewhale_daily_krill` (16 Tonnes of Krill a Day)

---

## 6. Architecture Hook

- `ts/types.ts`: add `'blue_whale_gulp'` to `RareEpisodeId`; `BlueWhaleGulpState`; 4 `bluewhale_*` feature IDs; 12 spotlight keys; 4 narration cue IDs.
- `ts/episodes.ts`: `EPISODE_CATALOG.blue_whale_gulp`, 4 sub-feature facts, pure `computeEngulfedWaterTonnes(pouchInflation, bodyMassT)`, `computeLungeDragDecel(speed, gape)`, parametric `evaluateBlueWhaleLunge(u)`, `createBlueWhaleGulpState` / `stepBlueWhaleGulpEpisode`, spotlight keys + world positions, telemetry.
- `ts/simEngine.ts`: trip setup, step dispatch, sound events (`bluewhale_lunge_whoosh`, `bluewhale_gulp`, `bluewhale_heartbeat`, `bluewhale_spout`), camera follow, 12 spotlight rows.
- `ts/render/episodes.ts`: `drawBlueWhaleGulpEpisode` — California Current water, flocking krill swarm, giant whale with articulated jaw + inflating pleated pouch, baleen sieve, X-Ray heart / drag / flow overlays, surface spout.
- `ts/renderer.ts`: dispatch, hit-testing, portrait thumbnail.
- `ts/atlasMap.ts` + `ts/ui/controllers.ts`: new `california_current` cluster.
- `ts/app.ts`, `ts/ui/controllers.ts`, `ts/chatContext.ts`, `ts/content.ts`, `ts/audio.ts`: story cards, mission HUD, completion summary, Gemini grounding + starter chips, narration cues, synth SFX.
- `index.html`: atlas counts (`Deep-Sea Stories (10)`, `All 15`).
- Narration `.wav` clips can be generated later with `npm run generate:narration -- --skip-existing`; until then the narrator falls back to Web Speech (same as Episodes 6–9).
