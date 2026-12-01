# Design Document — Episode 12: Galápagos Marine Iguana ("The Sun-Powered Cold-Current Diver")

> **Idea ID:** `episode-12-marine-iguana` · **Code ID:** `iguana_cold_dive`
> **Status:** `Implemented` *(Taxonomy: `Exploring` | `Approved` | `Parked` | `Implemented`)*
> **Category:** Rare Ocean Episode (Wave 2 — Global Tropics & Arid-Coast Expansion → Galápagos)
> **Interactive Visual Storyboard:** [preview.html](./preview.html)
> **Backlog Reference:** [ideas.md — Episode 12](../ideas.md)

---

## 0. Story in One Breath

The only lizard on Earth that feeds in the sea has a problem: it is **cold-blooded, and its food grows in cold water**. Every morning a big male marine iguana charges up like a solar battery on black lava, then dives into a cold current to graze seaweed — while the water steadily drains his body heat. Too cold, and he becomes too slow to swim home against the waves. So lunch is a race against his own thermometer. He makes it back, warms up **about twice as fast as he cooled down**, and finishes with the most memorable move in the ocean: he **sneezes out the extra salt** from his seaweed meal.

**Why it works as a story:** the science supplies the tension. The body-heat thermometer is the episode's ticking clock, visible on screen the whole time, so there is real danger without inventing a predator.

---

## 1. Location — Punta Espinoza, Fernandina Island (Galápagos)

| Field | Value |
| :--- | :--- |
| **Pin** | `0.27°S, 91.44°W` — Punta Espinoza, north-east Fernandina Island |
| **Region** | Galápagos Archipelago, Eastern Tropical Pacific (Ecuador) |
| **Season** | Year-round; cold upwelling is strongest in the cool *garúa* season (`~Jun–Nov`) |
| **Why here** | Fernandina and western Isabela sit in the path of the **Cromwell Current** (Equatorial Undercurrent), which wells up cold, nutrient-rich water against the western islands. That makes it the coldest water in the archipelago, with the richest algae and the largest marine iguanas and colonies. Punta Espinoza is one of the best-known colony sites, with iguanas piled on black lava right at the waterline. |
| **Atlas impact** | **Standalone pin, no new cluster needed.** The nearest existing pin is the Thresher (`9.9°N`), more than 10° away. |

*Rejected alternatives:* **Española** (famous red-and-green "Christmas iguanas", but warmer water with less dramatic cooling), **Santa Cruz / Tortuga Bay** (easy to visit, but small iguanas that mostly feed between the tides rather than diving).

---

## 2. Scientific & First-Principles Audit

- **The only marine lizard**: *Amblyrhynchus cristatus*, found only in the Galápagos, is the only modern lizard that forages in the sea. It eats almost nothing but marine algae, preferring red algae and some green.
- **Who dives**: smaller iguanas and most females graze the intertidal zone at low tide. Only the **largest adults, mostly big males**, swim out and dive below the low-tide line. Our hero is a big Fernandina male (`~1.2–1.3 m` including tail).
- **Depth & duration**: foraging dives are usually shallow (a few metres; we stage at `~4 m`). Dives deeper than `10 m` happen, with reports up to `~20–30 m`. Typical dives last minutes, and longer breath-holds are possible.
- **Thermal problem (the ticking clock)**:
  - Body temperature after basking is `~35–37°C`. Water off western Fernandina can be `~15–20°C` (episode uses `17°C`).
  - The iguana cools while foraging, often losing **close to 10°C** over a long feeding trip. Cold muscles make it slower and weaker against the surge, so it must haul out before it gets too cold.
  - **Heating ≈ 2× faster than cooling** (Bartholomew & Lasiewski, 1965): blood flow to the skin is **cut back in water**, which slows heat loss, and **opened up while basking**, which soaks heat in fast. The heart is slower while cooling than while heating at the same body temperature.
- **Heart slows underwater (bradycardia)**: heart rate drops when the iguana submerges, saving oxygen and keeping heat in. Exact bpm values in the preview are **illustrative**.
- **Black skin = solar panel**: dark skin absorbs sunlight. Iguanas turn broadside to the sun and press their bellies onto warm lava to heat up.
- **Swimming**: limbs held flat against the body and propelled by **side-to-side** undulation of a tall, flattened tail.
  - *On screen (first-principles note)*: the camera looks at the side of the animal, so the tail's sideways sweep is shown as **foreshortening and shading** of the paddle plus alternating wake swirls, **not** an up-and-down wave (that would be a whale's motion).
- **Grip & graze**: long, curved claws hook into rock against wave surge. A short blunt snout and small **three-pointed (tricuspid) teeth** crop algae close to the rock.
- **Salt sneeze**: seaweed is salty. **Nasal salt glands** filter excess salt from the blood and the iguana **sneezes** the concentrated brine out of its nostrils. The spray often dries into a white salt crust on the head ("salt wig").
- **Bonus fact (optional closing card)**: during severe El Niño years, when algae die back, marine iguanas have been measured getting **shorter**, partly by reabsorbing bone, and regrowing when food returns (Wikelski & Thom, 2000).

### Numbers to double-check before shipping
| Claim | Value used | Confidence |
| :--- | :--- | :--- |
| Basking body temperature | `~36–37°C` | High |
| Water temperature (W. Fernandina, cool season) | `17°C` | Medium — varies with season & El Niño |
| Cooling during a feeding trip | `~10°C` (`36.7 → ~26°C` on screen) | Medium |
| Heating vs cooling rate | "about 2× faster" | High — Bartholomew & Lasiewski 1965 |
| Heart rate values | `~53 bpm` warm on land, `~20–25 bpm` diving | **Low — illustrative only**; keep the HUD wording relative ("heart slows") if unconfirmed |
| Foraging depth / record | staged at `~4 m`; deeper dives reported to `~20–30 m` | Medium |
| Share of population that dives | "only the biggest adults" (no %) | Deliberately hedged |

---

## 3. Visual System & Atmosphere

| Element | Color / Style | Purpose |
| :--- | :--- | :--- |
| **Split-level frame** | Fixed camera with the waterline at ~34% of the screen: bright sky, sun and Fernandina's volcano above, emerald cold current below | **The signature shot.** No shipped episode uses an above/below split |
| **Black lava shore** | Jagged basalt `#16181c → #0b0c0e` above water; green-tinted rock `#1c3a36` below; foam where surge hits the shore | Arid volcanic island texture |
| **Cold current** | Emerald `#138a7a → #062e2c` with slow drifting current streaks and green sun shafts | Cold, productive water (different from the Thresher's turquoise and the deep-sea blues) |
| **Marine iguana** | Charcoal `#22262b` with rusty-red and teal mottling, spiny dorsal crest, blunt snout, pale head tubercles, long pale claws; drawn at ~2.5× scale for readability | Prehistoric hero |
| **Red algae garden** | Swaying tufts `#dc2626 / #be123c / #f43f5e` with some green `#22c55e`; tufts shrink as he grazes | Visible "food meter" |
| **Body-heat thermometer** | Always-on HUD tube (`20–38°C`) that shifts from gold to blue, with a "turn back" line at `27°C` | The story's ticking clock |
| **Thermal X-Ray (`X`)** | Body recoloured by temperature (blue `#0ea5e9` → violet → orange → yellow `#fde047`); skin colder than core in water, warmer than core while basking; blood vessels thin in water and wide in sun; blue heat-loss arrows in water, orange sun arrows on land; beating heart; salt gland filling white | Makes invisible heat flow visible |
| **Salt sneeze** | White brine spray arc + mist puff + "ACHOO!" pop; white crust grows on the head | Funny, memorable finale |
| **Sally Lightfoot crabs** | Small red-orange crabs scuttling on the lava | Instant Galápagos sense of place |

---

## 4. 4-Chapter Story Arc (`~96 s`, `0–5 m`, waterline split)

| Chapter | Window | Title | Visual & Behavioral Beats |
| :--- | :--- | :--- | :--- |
| **Ch 1** | `0–24 s` | **Charging Up on Black Lava** | Morning. A cold iguana (`~28°C`) lies flat on black lava, broadside to the sun. The thermometer climbs to `~36.7°C`, with heat shimmer and sun arrows in X-Ray. Red crabs scuttle. He walks to the water's edge and slides in. |
| **Ch 2** | `24–48 s` | **The Plunge** | Splash. Legs fold flat, the paddle tail sculls, and he swims down through the emerald current to a red algae garden at `~4 m`. Heart slows. X-Ray: skin turns blue first, vessels squeeze, heat-loss arrows. He hooks his claws into the rock. |
| **Ch 3** | `48–72 s` | **Lunch Against the Clock** | Surge rocks him back and forth while he crops algae with tricuspid teeth; tufts shrink, stomach fills, salt gland fills (X-Ray). Thermometer falls toward the line, then a callout: *"Brrr — 27°C. Time to go!"* He lets go and turns for shore. |
| **Ch 4** | `72–96 s` | **Warm-Up & Salt Sneeze** | He swims up, hauls out through the surf and flattens on the lava. X-Ray vessels open wide and he warms **~2× faster** than he cooled. Then: head tilts back, **ACHOO!**, a spray of salty brine and a fresh white crust on his head. |

---

## 5. State Flow & Interactivity

```mermaid
stateDiagram-v2
    [*] --> Ch1_ChargeUp: 0s (Bask on lava 28 → 36.7°C)
    Ch1_ChargeUp --> Ch2_Plunge: 24s (Slide in, swim to ~4 m, bradycardia)
    Ch2_Plunge --> Ch3_GrazeAgainstClock: 48s (Grip, graze, cool toward 27°C)
    Ch3_GrazeAgainstClock --> Ch4_WarmUpSneeze: 72s (Haul out, 2× warm-up, salt sneeze)
    Ch4_WarmUpSneeze --> [*]: 96s (Complete)
```

- **Deterministic**: every visual is a pure function of `elapsed` (same pattern as Thresher and Blue Whale), so pause, 2× speed and the chapter jumper stay exact.
- **Thermal model** (`Newton's law of cooling`, piecewise closed form):
  - Bask: `T(t) = 37 − 9·e^(−0.14 t)`
  - In water (`T_w = 17°C`): `T(t) = T_w + (T_in − T_w)·e^(−k_c (t − t_in))`, `k_c = 0.016 s⁻¹`
  - Warm-up: `T(t) = 38 − (38 − T_out)·e^(−k_h (t − t_out))`, `k_h = 0.056 s⁻¹`
  - Average on-screen rates are `~0.22°C/s` cooling vs `~0.40°C/s` warming, which gives the "~2× faster" claim (time-compressed; one real foraging trip lasts tens of minutes).
- **4 Clickable Targets**: `iguana_body` (Sun-Powered Body), `iguana_claws` (Rock-Gripping Claws), `iguana_salt_gland` (Salt-Sneezing Nose), `iguana_algae` (Red Algae Garden).
- **12 Chapter-Synced Spotlights** (3 per chapter):
  - Ch 1: `iguana_black_skin` (Black Skin = Solar Panel), `iguana_only_sea_lizard` (The Only Sea-Going Lizard), `iguana_heat_charge` (Charging to 36°C • Press X)
  - Ch 2: `iguana_cold_current` (17°C Cromwell Current), `iguana_tail_scull` (Flat Tail, Tucked Legs), `iguana_slow_heart` (Heart Slows Underwater • Press X)
  - Ch 3: `iguana_claw_grip` (Claws vs. Surge), `iguana_three_point_teeth` (Three-Pointed Teeth), `iguana_turn_back` (Too Cold = Too Slow • Press X)
  - Ch 4: `iguana_double_speed_warmup` (Warms 2× Faster • Press X), `iguana_salt_sneeze` (ACHOO! Salt Sneeze), `iguana_salt_wig` (The Salt Wig)

---

## 6. Planned Architecture Hook

- `ts/types.ts`: add `'iguana_cold_dive'` to `RareEpisodeId`; `IguanaColdDiveState`; 4 `iguana_*` feature IDs; 12 spotlight keys; 4 narration cue IDs.
- `ts/episodes.ts`: `EPISODE_CATALOG.iguana_cold_dive` (pin `-0.27, -91.44`), sub-feature facts, pure `computeIguanaBodyTempC(elapsed)` (piecewise Newtonian model above), `computeIguanaHeartBpm(tempC, submerged)`, parametric `evaluateIguanaPath(elapsed)` (bask → walk → plunge → swim → grip → return → bask), `createIguanaColdDiveState` / `stepIguanaColdDiveEpisode`, spotlight world positions, telemetry.
- `ts/simEngine.ts`: trip setup, step dispatch, sound events (`iguana_splash`, `iguana_surge`, `iguana_heartbeat`, `iguana_sneeze`), static split-level camera, 12 spotlight rows.
- `ts/render/episodes.ts`: `drawIguanaColdDiveEpisode`: split sky/water frame, lava shore + surf foam, cold-current streaks, swaying red algae with graze depletion, articulated iguana (sprawl / walk / swim-tuck / claw-grip poses, foreshortened tail sculling, head bob + jaw), thermal X-Ray (temperature recolouring, vessel width, heat arrows, heart, salt gland, stomach), sneeze spray + salt crust, Sally Lightfoot crabs.
- `ts/renderer.ts`: dispatch, hit-testing, portrait thumbnail.
- `ts/app.ts`, `ts/ui/controllers.ts`, `ts/chatContext.ts`, `ts/content.ts`, `ts/audio.ts`: story cards, mission HUD (thermometer gauge with the 27°C turn-back line), completion summary, Gemini grounding + starter chips, narration cues, synth SFX (surf wash, splash, soft heartbeat, a comic sneeze).
- `index.html`: increase the atlas counts by one ("Deep-Sea Stories" and "All").
- Narration `.wav` clips can come later with `npm run generate:narration -- --skip-existing`; Web Speech fallback until then.
