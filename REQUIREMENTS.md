# DeepForagers — Polar Ocean Explorer — Requirements Specification

## 1. Project Overview & Educational Goals

**DeepForagers — Polar Ocean Explorer** is an interactive, kid-friendly web exhibit spanning the polar ocean extremes—from frozen sea-ice shelves to 2,400 m abyssal volcanic vents across **Antarctic (Southern Ocean)** and **Arctic (Baffin Bay)** waters—where users follow polar deep-diving champions (**Bull Sperm Whale**, **Bull Southern Elephant Seal**, **Weddell Seal**, and **Arctic Narwhal**) with live X-Ray physiology or watch **Rare Ocean Episodes** (**The Antarctic Brinicle** and **Black Smokers & Yeti Crabs**).

### Core Objectives
- **Educate kids** through live storytelling, visual telemetry, transparent X-Ray physiology, and interactive creature facts about every stage of an Antarctic deep-sea foraging trip.
- **Compare two evolutionary champions**: contrast the **bull sperm whale** (230 dB echolocation sonar, spermaceti buoyancy, inhalation dive) with the **bull Southern elephant seal** (exhaling before diving, extreme 6–8 bpm bradycardia, core-only vasoconstriction, whisker wake-sensing, and mid-dive REM "Sleep Spiral" naps!).
- **Encourage replayability**: every foraging trip randomizes its target depth and prey—mixing typical 400–1,000 m hunts with epic Midnight Zone dives down to **2,150 m** (whale) or **2,388 m** (seal record!)—so kids want to dive again and complete their Antarctic Field Guide.

---

## 2. Main Characteristics of the Foraging Dive

### 2.1 Subject Profiles
- **Bull Sperm Whale** (*Physeter macrocephalus*): ~16–18 m long, massive boxy spermaceti head (~1/3 of length), wrinkly slate-blue/charcoal skin, narrow underslung lower jaw with peg-like teeth, front-left blowhole, mighty triangular tail flukes, and circular sucker battle scars.
- **Bull Southern Elephant Seal** (*Mirounga leonina*): ~4.5–5 m long, ~3 tons, plump torpedo body, bulbous proboscis snout, large light-gathering eyes, bumpy radar-sensitive whiskers (vibrissae), and side-to-side twin rear flippers.

### 2.2 Dive Lifecycle Phases
Every foraging trip must progress smoothly through the following sequential phases:

1. **Surface Launch (`0 m`)**
   - *Sperm Whale*: Launches in a towering angled **surface breach** out of the Antarctic Ocean, splashing back down with droplets and sound effects.
   - *Elephant Seal*: Performs a realistic low **surface porpoising** arc (`0–2 m`) skimming above the icy chop (never an 18 m whale-style leap).
2. **Surface Breathing & Oxygen Recharge (`0 m`)**
   - *Sperm Whale*: Rests ("logging") at the surface, blowing tall **45° forward-angled spouts** from its front-left blowhole and loading oxygen into myoglobin-rich muscles.
   - *Elephant Seal*: Loads super-rich blood oxygen (`~20%` body weight, `~100 bpm`), then **exhales** small misty puffs from its snout tip right before diving to eliminate nitrogen from its lungs.
3. **Fluking Up (`0 m → 30 m`)**
   - The whale arches its back, pitches steeply nose-down, lifts its giant triangular tail flukes high out of the water, and plunges vertically into the ocean.
4. **Descent & Deep-Sea Adaptations (`30 m → Target Depth`)**
   - The whale glides downward through the ocean zones while live narration and telemetry highlight key adaptations:
     - **~100–200 m — Collapsible Lungs**: Flexible hinged ribcage lets the lungs safely collapse under rising pressure, preventing nitrogen bubbles ("the bends").
     - **~200–500 m — Spermaceti Buoyancy Control**: The whale draws icy Antarctic water into its nasal passages to cool the waxy **spermaceti oil** in its giant head, increasing density so it sinks with minimal swimming effort.
     - **~300–600 m — Bradycardia (Slow-Motion Heartbeat)**: Heart rate drops from ~58–60 bpm at the surface down to ~12–15 bpm to conserve oxygen for the brain, heart, and swimming muscles.
     - **~260 m+ — Progressive Echolocation**: Starts with slow search clicks (about once every 1–2 seconds) and progressively accelerates in click rate and frequency as the whale approaches its prey, culminating in a rapid **10–30 kHz terminal buzz** at close proximity!
5. **Horizontal Bottom-Phase Foraging (`FORAGING`) & Prey-Guild Capture (`HUNTING`)**
   - **Pelagic & Benthic Level-Out Flare**: Beginning `~75 m` above `targetDepth`, all foraging dives smoothly ease pitch from steep transit (`~58°`) down toward `~10°` while ramping horizontal cruise speed and `cameraX` scroll (`computeDescentLevelOutFlare`) into the target stratum without altering vertical descent/ascent speeds.
   - **First-Class `FORAGING` Search Phase**: Before prey lock-on, divers enter `'FORAGING'` (`~4–5 s` on Stop 1, and `~2–2.5 s` on Stops 2–3 after `'REPOSITIONING'`), cruising horizontally with biologging-authentic vertical wiggles (`±10–16 m` in open pelagic water, gentler `±2–5 m` terrain-following undulations on benthic shelves via `computeForagingWiggleTarget`) and species-specific search cues (Sperm Whale & Narwhal echolocation sweeps, Elephant Seal glowing whiskers following shimmering hydrodynamic wake-trail particles, Weddell Seal shelf/ice patrol trills). This naturally turns the HUD dive-profile sparkline into a true **U- or W-shaped** foraging curve.
   - **Prey Lock-On & Guild-Tailored Terminal Capture (`HUNTING`)**: At lock-on, the target prey glides and fades smoothly out of the dark (`revealAlpha` over `0.75 s`) `~320 px` ahead of the diver, with capture duration scaled by ecological guild (`computeHuntDuration(rng, prey)`):
     - *Small / sluggish mesopelagic prey* (`lanternfish`, `glass_squid`, `grenadier`, `silverfish`, `arctic_cod`): crisp `~3.2–3.8 s` buzz + suction slurp.
     - *Benthic / shelf prey* (`deep_octopus`, `toothfish`, `halibut`, `starry_skate`): `~4.7–5.4 s` terrain-hugging flush & downward lunge.
     - *Large active cephalopods* (`colossal_squid`, `warty_squid`): `~6.4–7.2 s` jet-burst pursuit with `±15–28 m` vertical evasion and a brief `upsideDown` jaw-alignment roll during Colossal Squid capture and struggle.
   - **Squid Jet Propulsion**: Squids (**Colossal Squid**, **Giant Warty Squid**, **Glacial Glass Squid**) flee via realistic jet propulsion—brief water-intake pauses (where the mantle visibly expands to draw water in) followed by sharp, jerky jet bursts and vertical evasion.
   - **Prey-Scaled Fight-Back Struggle**: Once caught in jaws, Stage 2 behavior scales by `struggleLevel`:
     - `'none'` (**Glacial Glass Squid**, **Whiptail Grenadier**): Quick suction slurp (`~0.08` wobble, no multi-second fight).
     - `'medium'` (**Antarctic Toothfish**, **Giant Warty Squid**, **Starry Skate**, **Deep-Sea Octopus**): Brief twisting/evasive wrestle.
     - `'epic'` (**Colossal Squid**): Dramatic unpredictable thrashing and bioluminescent ink sparks.
   - **Benthic Seafloor Environment**: Hunting benthic prey (`toothfish`, `starry_skate`, `deep_octopus`, `halibut`) renders the undulating continental-shelf seafloor with glass sponges, brittle stars, and Giant Antarctic Sea Spiders. Divers flare smoothly before reaching the bottom and perform terrain-following seafloor skimming with a 3-point ridge-crest belly clearance clamp (`computeBenthicDiverTarget`), dipping down only in a smooth final suction-lunge (`chaseT >= 0.78`) with targeted silt clouds—while benthic octopuses alternate between crawling along the seabed contour and low jet-hops (`computeBenthicPreyMotion`), starry skates glide cleanly along the mud, and Greenland halibut use terrain-hugging burst-glides.
   - **Multi-Prey Foraging Bouts (`3–4` Catches per Dive)**:
     - Every foraging dive selects **`2` to `4` distinct prey species** (`stops`), each hunted at its own realistic depth (`400–2,388 m`) so no two catches repeat the same species in a single dive.
     - Between catches, the diver enters `'REPOSITIONING'`—both diving deeper to benthic/midnight layers and **climbing upward closer toward the surface** (including shallower `~165–310 m` surface-approach excursions into sunlit waters before descending to the next target, creating W-shaped / stepped dive profiles).
     - Both the Right HUD Mission Card (`Hunt X of Y` + caught species pills), Depth Ruler target marker (`#target-marker`), and adaptive benthic seafloor (`seafloorDepth`) dynamically update stop-by-stop.
   - **Proportion Accuracy & Suction Swallow**: Even at ~10–14 m total length with tentacles stretched, the Colossal Squid's slim mantle is vastly less bulky (~1/50th the mass) than the 17 m, 35–50 ton bull sperm whale, making it clear how the whale overpowers it, reverse-suctions the whole prey into its stomach, and moves on to the next target or ascends.
   - Slow search clicks accelerate into a rapid **10–30 kHz terminal hunting buzz** ("BZZZZZ!") during close-range pursuit.
6. **Dedicated Sleep Dives (`sleep` mode — Zero Foraging)**
   - Foraging dives contain **0 sleep**; sleeping happens only on dedicated Sleep Dives (`100%` in Sleep Dive mode, `~18%` in Random Adventure):
     - *Bull Elephant Seal (`260–375 m`)*: Glides to predator-safe mesopelagic waters, flips **upside-down in full-brain REM sleep** at `~6 bpm`, spirals downward like a falling leaf (**Sleep Spiral**) for ~30 simulated minutes, then wakes and swims directly to the surface without hunting.
     - *Bull Sperm Whale (`14–20 m`)*: Calmly breathes at the surface (no 18 m airborne breach or fluke-up dive), sinks gently tails-first, and hangs **motionless vertically head-up** (`~85°`) with closed eye and warm buoyant spermaceti oil keeping the entire pod cleanly submerged beneath the waves for ~10–15 simulated minutes before leveling out to resurface.
7. **Buoyant / Flipper Ascent (`Target Depth → 0 m`)**
   - The whale pumps warm blood to its head to warm the waxy spermaceti oil, becoming lighter and gliding steadily upward.
   - Pressure eases, lungs safely re-expand, heart rate climbs back toward surface levels, and sunlight returns.
7. **Surfacing & Recovery (`0 m`)**
   - The whale bursts back to the Antarctic surface with a celebratory splash and deep recovery spouts to recharge oxygen, followed by a Trip Summary showing max depth, prey caught, and creatures met, with an option to launch a new randomized dive.

### 2.3 Dive Depth & Prey Randomization
- **Default Behavior**: Every trip is randomized.
  - **Typical Foraging Dive (~68% probability)**: Target depth between **500 m and 1,000 m**, randomly selecting one prey from a rich Antarctic menu:
    1. **Antarctic Toothfish** (*Dissostichus mawsoni*, 620–880 m)
    2. **Antarctic Giant Warty Squid** (*Moroteuthopsis ingens*, 720–960 m)
    3. **Glacial Glass Squid** (*Galiteuthis glacialis*, 520–740 m)
    4. **Antarctic Starry Skate** (*Amblyraja georgiana*, 820–990 m)
    5. **Whiptail Grenadier Shoal** (*Macrourus*, 540–780 m)
    6. **Antarctic Deep-Sea Octopus** (*Benthoctopus*, 860–995 m)
  - **Epic Abyssal Dive (~32–36% probability)**:
    - *Sperm Whale*: Unpredictable target depth anywhere between **1,050 m and 2,150 m** across the Midnight Zone to hunt a **Colossal Squid** (*Mesonychoteuthis hamiltoni*).
    - *Elephant Seal*: Record-breaking shelf/abyssal dive (**1,200 m to 2,388 m**) hunting deep **toothfish**, **giant warty squid**, **starry skate**, or **deep-sea octopus** (adult Colossal Squid is **excluded** from Elephant Seal prey!).
  - **Dedicated Sleep Dive (`~18%` in Random mode, `100%` in `sleep` mode)**: Zero-foraging **Sleep Spiral (~300 m)** for the Elephant Seal or vertical **Logging Sleep (~15 m)** for the Sperm Whale.
- **Optional Diver & Mode Selectors**: Users/teachers can pick **Bull Sperm Whale**, **Bull Southern Elephant Seal**, **Weddell Seal**, **Arctic Narwhal**, or **Emperor Penguin** at start, between trips, or mid-dive (`D` shortcut / `Switch Diver` button), plus select an intentional profile (*Typical Dive*, *Deep / Colossal*, or *Sleep 💤*) or launch any of the 9 **Rare Ocean Episodes**.

---

## 3. Ocean Characteristics by Depth

The environment, lighting, telemetry, and narration must accurately reflect the changing physical properties of the Southern Ocean from `0 m` to `2,000 m`:

| Ocean Zone | Depth Range | Light & Visual Palette | Pressure | Temperature | Key Ecological Traits |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Antarctic Surface** | `0 m` | Polar pastel sky, soft Aurora Australis ribbons, low polar sun, snow flurries, snow petrels, floating icebergs with underwater icy keels, animated wave crests. | `1 atm` | `-1.3°C` | Air-water boundary for breaching and blowhole respiration. |
| **Sunlight Zone** *(Epipelagic)* | `0 – 200 m` | Vibrant turquoise-to-azure water with animated volumetric sunlight god-rays and clear visibility. | `1 – 21 atm` | `-1.3°C to -0.9°C` | Productive polar waters teeming with krill swarms, penguins, seals, and patrolling orcas. |
| **Twilight Zone** *(Mesopelagic)* | `200 – 1,000 m` | Distinctly twilight dark past 200 m (dim indigo-navy fading toward black); drifting marine snow and soft bioluminescent bokeh appear. | `21 – 101 atm` | `-0.9°C to +0.7°C` | Dim twilight world where animals use transparency, huge eyes, and belly photophores (bioluminescence) to hide and hunt. |
| **Midnight Zone** *(Bathypelagic)* | `1,000 – 2,000 m+` | Completely pitch black (`#000000`) at ~1,000 m+; only twinkling bioluminescent plankton, sonar waves, transparent whale organs, and glowing deep-sea creatures illuminate the abyss. | `101 – 201 atm` | `+0.7°C to +1.1°C` | Zero sunlight, crushing hydrostatic pressure (up to ~200× surface pressure), slow-moving giants, glowing lures, and Colossal Squid habitat. |

### Physical Formulas Expected in Telemetry
- **Hydrostatic Pressure**: `P ≈ 1 + (depth_in_meters / 10)` atmospheres (`1 atm` at `0 m`, `~101 atm` at `1,000 m`, `~201 atm` at `2,000 m`).
- **Southern Ocean Temperature Inversion**: Cold, salty glacial meltwater (`~ -1.3°C`) floats above slightly warmer Circumpolar Deep Water (`~ +1.1°C` below ~500 m)—explained in live descent narration and via the `🌡️ Temp ⓘ` HUD tooltip.
- **Simulated Dive Clock & Heart-Rate-Coupled O2 Burn**: Real-time dive clock tracking realistic simulated durations (`~40–60 min` whale foraging, `~20–30 min` seal foraging, `~30 min` seal drift-sleep, `~12 min` whale logging nap), with oxygen depletion dynamically tied to heart rate and activity.
- **Depth Markers**: Subtle scrolling depth lines at `200 m`, `500 m`, `1,000 m`, `1,500 m`, and `2,000 m` to convey vertical scale.

---

## 4. Antarctic Wildlife & Expected Interactions

All **17 non-prey Antarctic neighbors** populate their natural polar depth ranges and show **diver-specific interactions** (`whaleInteraction` vs `sealInteraction`):

### Surface & Sunlight Zone (`0 – 200 m`)
- **Snow Petrels**: Wheel across the polar sky above the icebergs.
- **Emperor Penguins**: Fly underwater like torpedoes; zip playfully away in sparkling bubble trails.
- **Antarctic Krill Swarm**: Dense polar keystone crustacean cloud.
- **Weddell Seal**: Cruises beneath the sea ice and pauses curiously.
- **Crabeater Seal**: Sleek pack-ice seal filtering Antarctic krill with specialized sieve teeth.
- **Leopard Seal**: Spotted apex pack-ice predator; steers clear of the giant 45-ton whale, but poses a real shallow-water threat that the elephant seal stays alert for!
- **Antarctic Orca (Type A/B)**: Pack-hunting predator; respects a booming 230 dB bull sperm whale click, whereas the elephant seal dives quickly below ~200 m to evade orcas!

### Twilight Zone (`200 – 1,000 m`)
- **Rainbow Comb Jelly**: Shimmers with animated rainbow comb rows.
- **Antarctic Lanternfish**: Flashes bright cyan bioluminescence in schools.
- **Antarctic Crocodile Icefish**: Ghostly translucent fish with clear hemoglobin-free blood.
- **Southern Sleeper Shark**: Slow-moving deep-sea giant giving a wide berth.
- **Southern Bottlenose Whale**: Deep-diving Antarctic beaked whale sharing mesopelagic sonar territory.

### Midnight Zone & Benthic Shelf (`1,000 – 2,388 m`)
- **Antarctic Black Dragonfish**: Jet-black mesopelagic/bathypelagic ambush predator carrying an invisible deep-red "sniper flashlight" cheek photophore and glowing chin lure.
- **Giant Antarctic Sea Spider**: Benthic cold-water gigantism arachnid walking across the silty continental shelf alongside glass sponges (`benthic` dives).
- **Dumbo Octopus**: Flaps cute pink ear-like fins cleanly in the dark.
- **Crown Bioluminescent Jelly**: Pulses neon purple and cyan "burglar alarm" rings.
- **Sibling Deep Divers**: Other Bull Sperm Whales and Sleeping Bull Elephant Seals cruising their overlapping Antarctic ranges.

- **Marine Collision Avoidance & Orthogonal Predator Evasion**: Non-targeted wildlife predict head-on/close approaches via elliptical bounding envelopes, gently yield speed, and glide vertically clear without overlapping bodies or snapping horizontal facing. Ambient wildlife (`state.creatures`) project the moving Hero Diver's swept forward corridor (`heroVx`, `heroVDepth`), commit to the safest open-water flank, peel off orthogonally (~80°–110°) into a calm safe zone, relax smoothly to `baseSpeed` once clear or beside sleeping divers, scale reactivity across 5 ecological temperament tiers, and tilt up to `±0.55 rad` while swimming.
- **Rare Ocean Episodes & Explorer Landing Experience**:
  - Dedicated 2-tab **Polar Ocean Explorer** onboarding & completion experience (`Polar Deep Divers` vs `Rare Ocean Episodes`), plus `E` shortcut cycling across all 4 episodes and a ~12% region-matched surprise encounter inside `Random Adventure`.
  - **Episode 1 — The Antarctic Brinicle (`0–85 m`, ~90 s)**: Real freezing-point depression (`-1.9°C` → `-6.2°C` at `115 PSU`) and salinity density excess sink super-cold brine beneath fast ice, growing a hollow crystal ice chimney to the seabed and spreading a frost web across slow **Antarctic Sea Stars** & **Antarctic Sea Urchins** while agile fish and our **Weddell Seal** steer clear.
  - **Episode 2 — Antarctic Hydrothermal "Black Smokers" & Yeti Crabs (`2,400 m`, `241 atm`, ~90 s)**: Real Clausius–Clapeyron high-pressure boiling suppression demonstrates why **`380°C` volcanic water never boils into steam at `241 atm`**, illuminating **Antarctic Yeti ("Hoff") Crabs** farming bacteria along `~20°C` flanks alongside **Ghost Vent Octopuses** and **Thermal Vent Shrimp**.
  - **Episode 4 — The Great Diel Vertical Migration (`580 → 38 → 580 m`, ~100 s, all 4 divers)**: 4-chapter polar equinox twilight cycle (`Polar Dusk`, `The Rising Wave`, `Phantom Seafloor`, `Pre-Dawn Retreat`) tracking a dynamic isolume depth (`computeIsolumeDepth`), stratified rising krill/lanternfish/glass-squid/comb-jelly shoals with starlight counter-illumination photophores (`computeDvmCounterIllumination`), "Phantom Seafloor" sonar backscatter ripples, and snoozing surface predators (`z z z`: huddled Penguins, hauled-out Leopard Seal, vertical pillar-sleeping Sperm Whales, and slow-logging Orca).
  - **Episode 5 — Abyssal Whale Fall (`0 → 2,200 m`, `221 atm`, ~96 s)**: 4-chapter surface-to-abyss living time-lapse opening with *epimeletic* pod caregiving near the surface before tracking a 5-year ecological succession across mobile scavengers (**Sleeper Sharks**, **Hagfish**, **Rattail Fish**, **Giant Deep-Sea Isopods**), crimson **Osedax ("Zombie") Bone-Eating Worms**, and glowing chemosynthetic sulfophilic reefs.
  - **Episode 6 — Antarctic Orca Wave-Washing (`0–40 m`, ~95 s, ~75° Aerial View)**: 4-chapter drone-perspective encounter (`Pack-Ice Scout → Formation Surge → Wash & Fracture → Bubble Escape`) where 4 Type B1 killer whales spy-hop, align abreast to merge Kelvin bow wakes into a constructive wave crest, and make 2–3 coordinated passes to crack and shrink an ice floe until the Weddell Seal washes off and weaves past fluke-slap bubble bursts onto solid fast ice—complete with 4 independently clickable targets and Hydrodynamic Sub-Ice X-Ray + Wave-Lift inset.
  - **Episode 7 — Abyssal Brine Pool ("The Underwater Lake", `1,800 m`, `181 atm`, ~96 s)**: 4-chapter cold-seep encounter (`Underwater Shore → Salt Beats Heat → Toxic Plunge → Methane Oasis`) showcasing the razor-sharp two-liquid halocline frontier (`35 PSU / 2.2°C / 1,036 kg/m³` seawater over `165 PSU / 12.0°C / 1,137 kg/m³` anoxic brine), reduced-gravity internal waves (`g′ ≈ 0.96 m/s²`), carcass buoyancy-bounce, articulated cutthroat eel toxic recoil, *Bathymodiolus* methane mussel beds, rim-grazing *Munidopsis* squat lobsters stepping back from lapping waves, *Alvinocaris* shrimp, *Beggiatoa* bacterial mats, 4 clickable targets, 12 chapter-synced spotlights, and live X-Ray stratification/gill-shock/symbiosis overlays.
  - **Episode 8 — Deep-Sea Barreleye Fish ("The Glass-Domed Thief", `600–800 m`, `61–81 atm`, ~96 s)**: 4-chapter twilight kleptoparasitism heist (`Ghost of the Twilight → Green-Lens Silhouette → The Tentacle Heist → Living Optical Instrument`) debunking *Macropinna microstoma*'s fake "nostril eyes", projecting an emerald optical scan cone that strips `475 nm` blue skylight glare to expose a copepod snared inside a pulsing `10 m+` colonial siphonophore chandelier, counter-rotating its tubular eyes `90° → 0° → 90°` like a camera gimbal as it pitches nose-up to snatch the prey while deflecting stinging nematocyst sparks off its transparent fluid skull dome—complete with 4 clickable targets (`barreleye_dome`, `barreleye_eyes`, `barreleye_siphonophore`, `barreleye_prey`) and an X-Ray (`X`) **"Through the Emerald Lens"** split-contrast PiP inset.
  - **Episode 9 — Pelagic Thresher Shark ("The Underwater Bullwhip", `18–25 m`, `2.8–3.5 atm`, ~90 s)**: 4-chapter sunlit pelagic hunt (`Herding the Baitball → The Pectoral Brake → Sonic Whip & Slow-Mo Replay → Calm Harvest`) anchored at `22 m` (`3.2 atm`, `22.0°C`) per Oliver et al. (2013), where *Alopias pelagicus* flares its pectoral air-brakes, coils its dorsal spine, and catapults its 9-segment body-length scythe tail overhead past `94 km/h` (`26 m/s`, $\Delta P_{\text{eff}} \approx 4.6\text{ atm}$)—played first at blinding **`1.0×` full speed** with a sharp underwater crack SFX, then replayed deterministically at **`0.25×` slow motion** (`↺ SLOW-MO REPLAY • 0.25×` + slow-mo sub-bass boom) revealing the white cavitation-bubble crescent, shockwave stunning 6 sardines without contact, glittering detached scales, 4 clickable targets (`thresher_tail`, `thresher_cavitation`, `thresher_pectorals`, `thresher_baitball`), 12 chapter-synced spotlights, and X-Ray dorsal-coil + shockwave iso-bars (plus saved backlog in [plans/FUTURE_EPISODES/ideas.md](file:///home/antigravity_users/work/DeepForagers/plans/FUTURE_EPISODES/ideas.md)).
  - **Bottom-Edge Experience Timeline Rail**: Full-width `5 px` bottom-edge progress rail (`#episode-progress-rail`, active across **all** Polar Deep Diver expeditions and Rare Ocean Episodes including Cinema Mode `H`) sweeping smoothly and monotonically from `0%` to `100%` with theme-matched high-contrast gradients (Polar Cyan-Gold for Sperm Whale, Amber-Gold for Elephant Seal, Frost Cyan for Weddell Seal, Aurora Violet-Teal for Narwhal, Glacier Cyan / Molten Gold / Abyssal Rose for Rare Episodes), a glowing white-core leading tip, and 3 chapter boundary notch ticks (`computeDiveProgress` & `computeEpisodeProgress`).

---

## 5. Expected Properties of the Animation, UI & Audio

### 5.1 Animation & Visual Craft
- **Delightful, Rich & Colorful**: Storybook-meets-nature-documentary illustration style rendered on a full-bleed, HiDPI-scaled HTML5 `<canvas>` targeting smooth **60 FPS** animation.
- **Transparent X-Ray Organ Anatomy & Articulated Diver Motion**:
  - Semi-transparent cutaway body (toggleable via `🩻 X-Ray On`, enabled by default) showing live internal organ responses for **both** divers:
    - **Sperm Whale Organs**: Collapsing lungs (`100%` → `~15%`) & hinged ribs, spermaceti oil chamber (warm amber → cooled icy-cyan), live beating heart (`~60` → `~13 bpm`), flashing phonic lips & acoustic junk, and dorsal myoglobin muscle band.
    - **Elephant Seal Organs**: Exhaled & collapsing lungs (`~38%` → `~10%` flat), extreme-bradycardia heart (`~100` → `~6–8 bpm`), **peripheral vasoconstriction** (flipper vessels turn cool icy blue while brain, heart & core aorta stay vivid crimson), and glowing wake-sensing whiskers.
    - **Upright Mini-Labels & 2× X-Ray Inspect Zoom**: Always-upright labels anchored near the organs with dashed leader lines; hovering over the hero diver with X-Ray ON automatically pauses the dive and smoothly magnifies the protagonist (expanding organ labels around a darkened spotlight scrim, gently framed clear of viewport edges) up to **2×** so deep-sea adaptations can be examined in crisp detail, smoothly restoring to **1×** when the cursor moves away or animation resumes (also works when hovering while manually paused).
  - Continuous sinusoidal tail-fluke / rear-flipper propulsion, smooth pitch interpolation, REM Sleep Spiral upside-down drift (`💤`), and animated jaw opening during prey capture.
  - **Dynamic Visual Effects & Living Bio-Physics**:
    - Expanding cyan sonar arc waves radiating from the whale's forehead—progressively accelerating from once every 1–2 seconds during early search to rapid **10–30 kHz** golden terminal buzz pulses near prey—plus golden **Sperm Whale Coda** call-and-response exchanges (`isCoda`, rhythmic Web Audio clicks) when crossing paths with fellow Sperm Whales.
    - **Bioluminescent "Burglar Alarm" & Counter-Illumination**: Startled Crown Bioluminescent Jellies and Rainbow Comb Jellies spin up an 8-node cyan/violet flash pinwheel (`4.2 s`), startled deep-water squids emit cyan distraction sparkles, and Antarctic Lanternfish scale their downward ventral photophore glow to ambient Twilight skylight.
    - **Antarctic Icefish "Clear Blood" X-Ray Reveal**: With X-Ray mode enabled, passing an Icefish reveals its translucent spine, stark white hemoglobin-free gill arches, pulsing icy-blue clear heart, clear plasma vessels, and an upright `'Clear Blood • 0% Hemoglobin'` label.
    - **Stroke-and-Glide Negative Buoyancy**: Once hydrostatic pressure compresses lungs past species-specific thresholds (**Elephant Seal `75 m`**, **Weddell Seal `85 m`**, **Arctic Narwhal `100 m`**, **Bull Sperm Whale `110 m`**, ramping smoothly over `35 m`), deep-descending and downward-repositioning divers transition via continuous `swimPhase` into sustained motionless freefall (`0% Fluke Effort`, trailing subtle laminar slipstream lines) until seafloor flare, hunting, or ascent—cutting oxygen burn by **50%** (`computeOxygenDrainPerSec`).
    - **Boyle's Law Dynamic Bubble Sizing**: Buoyant underwater air bubbles (`emitBubbles`) rise toward `0 m` and dynamically expand/compress via `computeBoyleBubbleRadius` ($r \propto (1 + d/10)^{-1/3}$).
    - **Polar Thermocline / Halocline Shimmer & Sonar Refraction**: Around `200–260 m`, `computeOceanTemperature` steps across the density boundary from `-1.3°C` Polar Surface Water to warmer Circumpolar Deep Water (`+1.1°C` at `1,200 m`), rendered as a subtle undulating shimmer band with sideways marine-snow shear and slight Snell's-Law deflection on crossing sonar arcs.
    - **Myoglobin Muscle O₂ Store (X-Ray)**: All 4 divers render a species-proportioned dorsal/tail myoglobin band (`computeMyoglobinState`) shifting from bright oxymyoglobin crimson to dark deoxymyoglobin plum as O₂ depletes, highlighting muscle-dominant storage in Sperm Whales & Narwhals (`~50%` muscle / `~41%` blood) vs. blood-dominant storage in Weddell & Elephant Seals (`~60–65%` blood / `~30–35%` muscle).
    - **Bioluminescent "Liquid Light" Wake**: Below `180 m`, active tail/flipper strokes shed glowing cyan plankton wake sparkles (`computeBiolumWakeIntensity`, suppressed during silent `Glide Mode`), paired with a one-time `4.8 s` `🦠` plankton spotlight banner that reverts back to the main diver story.
    - **Alveolar Collapse & "No Bends" (`N₂` Block) in X-Ray**: Past species lung-collapse thresholds (`~75–110 m`, `computeAlveolarCollapseState`), flexible alveoli flatten and shunt remaining air into the rigid cartilage-lined trachea (`drawTracheaAirShunt`), displaying `No Bends (N₂ Sealed)` in X-Ray mode and emitting a one-time `Alveoli Sealed • No Bends! 🛡️` popup.
    - Particle systems for 45° blowhole mist, breach splashes, bubble trails, bioluminescent ink clouds, and discovery sparkles.
  - Floating callout badges that remain clamped inside the safe viewport area (never obscured by the top bar or bottom story dock).

### 5.2 Educational HUD & Interactivity
- **Top-Right Ocean Zone Tag**: Always-visible zone badge on the top-right displaying the current ocean zone (`Antarctic Surface`, `Sunlight Zone`, `Twilight Zone`, `Midnight Zone`), depth range, zone color indicator, and light level (`☀️ Polar Sunlight` → `🌊 Bright Blue` → `🌆 Twilight Dark` → `🌑 Pitch Black`).
- **Live Telemetry HUD**:
  - Vertical depth ruler (`0–2,400 m`) with an aligned **live dive-profile sparkline** (`#depth-sparkline-line`), colored zone bands, live diver position indicator (`🐋` / `🦭`), and dynamic target depth/waypoint marker (`⬆️` during shallow excursions, switching to `🎯`/`🪨`/`🦑` for active prey).
  - Real-time gauges for **Oxygen (Myoglobin %)** (shifting to a neon-emerald conservation tint during passive freefall), **Heart Rate (bpm)**, **Lung Volume (%)**, **Water Pressure (atm)**, **Water Temperature (°C)** (with Temperature Inversion tooltip `ⓘ`), **Sense Mode** (`📡 Sonar` for Sperm Whale; `〰️ Whiskers` / `💤 REM Sleep` for Elephant Seal), **Simulated Dive Time (`min`)**, and a prominent single-row high-contrast locomotion badge switching between **`Stroking`** (amber-gold), **`Gliding (Freefall)`** (slow-breathing neon aqua-mint), and **`Resting`** (soft lavender), with an instant hover science tooltip (`0% Fluke Effort • -50% O₂`).
- **Dynamic Story Narration Banner & Turn-by-Turn Story Archive**: Full-bleed bottom story dock (`min(80vw, 1240px, 100%)` card) with roomy spacing, clear kid-friendly title, icon, phase tag, single-row chapter/phase stepper, and concise educational narration synchronized to every dive phase and depth milestone. Whenever a new story beat replaces the previous one (excluding temporary/spotlight restores and duplicate adjacent beats), a GPU-composited warm-gold ghost pill glides into a bottom-right **Story Archive** box (`#btn-story-archive`) inside `#story-card`, recording `{ timeLabel, title, text, phase, depthMeters?, oxygenPct?, bpm? }` stamped at beat start (omitting unavailable vitals during Rare Ocean Episodes). Clicking the archive box auto-pauses the simulation and opens the warm-gold-themed **Dive Story Log** inside `#gemini-drawer` showing every beat chronologically (Row 1: compact single-line telemetry; Row 2: bold headline + body text) with the Gemini chat box directly underneath so the entire turn-by-turn storyline is grounded as conversation context (and remaining readable even when Gemini is offline).
- **Smart Entity Hover & Clickable Fact Cards**: Hovering over the hero diver, active prey, or any swimming neighbor switches the canvas cursor to a pointer and displays a soft cyan hover halo (`can-click`); clicking opens the **Fun Fact Popup** (including a **Hero Diver Bio Card** for the active diver or Rare Episode feature), automatically pausing the dive while reading and resuming smoothly on close (`✕`, `Esc`, or clicking open water).
- **Context-Aware Gemini Sidekick ("Ask Gemini")**:
  - When `GEMINI_API_KEY` is configured on the unified server, `#fact-popup` docks a compact **`Ask Gemini`** bar (`#fact-ask-bar`) with an inline question form and a **`3 quick ideas ->`** launcher; when unconfigured or offline, the bar remains hidden cleanly with zero disruption to core features.
  - Submitting a question or clicking **`3 quick ideas ->`** opens the docked bottom-right **`#gemini-drawer`** modal (`gemini-open` state smoothly fades `.hud-right` and dims `.story-dock` so overlays never collide):
    - **Procedural Mini-Canvas Portrait**: Renders crisp 2x HiDPI canvas art (`renderEntityPortrait`) for the clicked diver, prey, neighbor, or episode phenomenon with no external images.
    - **Live Scene Grounding, Structured Two-Part Answers & Kid-Friendly Persona**: Pairs the clicked species lore with real-time depth (`m`), pressure (`atm`), water temp (`°C`), active diver, phase, episode chapter, and X-Ray state inside `buildSystemInstruction`. First-turn answers separate **Paragraph 1 (Brief Scene Intro — 1–2 sentences)** from **Paragraph 2 (Direct, Information-Dense Answer)** (plus concise Paragraph 3 for 3+ sub-questions), while follow-up turns jump directly into the answer without repeating the intro.
    - **3 Starter Chips, Question Copy/Replay, Continuous Read Aloud, Text Size Toggle, Expandable Window & Stateful Multi-Turn SSE Streaming**: Generates 3 entity-tailored one-tap starter questions (`getStarterChips`), streams replies incrementally over `POST /api/chat` (`text/event-stream`), places a **Read Aloud / Stop** (`Web Speech API`, zero API quota cost) audio button to the right of each Gemini response bubble that ducks ambient SFX and packs full 2-paragraph answers into a single `SpeechSynthesisUtterance` to eliminate multi-second pauses between paragraphs, provides top-right `11pt` / `12pt` (`A` / `A`) font-size toggle buttons persisted in `localStorage` (`deepforagers.geminiFontSize`) alongside an **Expand / Restore** button next to Close (`#btn-expand-gemini`) that doubles the drawer width and height (`808px × 1120px`, viewport-clamped) on desktop/tablet or expands to the full viewport on small screens (`<= 768px` width or `<= 600px` height), renders compact per-question **Copy** (`check` feedback) and **Replay** actions at the bottom-right of each user prompt (re-sending cleanly and replacing any immediately following failed error bubble in place without duplicating the user bubble), supports multi-turn follow-ups via Gemini Interactions API `previous_interaction_id`, and restores dive playback cleanly on close or `Esc`.
- **Smart Click Forgiveness (`ts/hitHistory.ts`)**: Records visible target prey and wildlife screen-space hitboxes at `~20 Hz` (`ClickTrailBuffer(1000, 50)`) when unpaused so canvas clicks (when no modal/drawer is open) catch fast-moving fish via swept point-to-segment distance up to `1.0 s` afterward without producing false hits on empty water or altering strict hover outlines.
- **Installable Desktop PWA & Offline Readiness (`manifest.webmanifest`, `ts/pwa.ts`, `ts/sw.ts`)**:
  - Installable standalone desktop exhibit (`display: "standalone"`, `#041225` ocean theme, SVG/PNG/maskable app icons in `icons/`, local `Outfit` & `Plus Jakarta Sans` `.woff2` fonts in `fonts/`, and a conditional top-bar `#btn-install` button shown when `beforeinstallprompt` fires).
  - TypeScript Service Worker (`dist/sw.js` served at root `/sw.js` scope) precaches the app shell (`deepforagers-shell-v30`), caches `/audio/narration/*.wav` lazily on first playback (`deepforagers-audio-v1`), bypasses `/api/*` (`Range`, SSE `/api/chat`, `/api/health`) cleanly, and automatically toggles **Ask Gemini** availability on `online`/`offline` events as well as lazily re-checking `/api/health` when opening a species modal while offline/disabled.
  - **Background Auto-Update (`buildVersion` + SW `update()`)**: `GET /api/health` publishes the server asset `buildVersion`; the PWA checks `/api/health` and Service Worker updates (`reg.update()`) cleanly on tab focus, visibility return, `online`, and a visible 60 s interval (20 s throttled), automatically refreshing when `buildVersion` changes or a new Service Worker activates (`controllerchange`, guarded against initial install) — deferring the reload until `#gemini-drawer` closes if a chat session is active.
- **Collectible Field Guide**: Modal with tabs for **🐟 Antarctic Prey**, **🐧 Antarctic Neighbors**, and **🧠 Diver Superpowers** (featuring a side-by-side comparison card), tracking all species discovered/caught across dives and auto-pausing the simulation while open.
- **Playback Controls**: Play/Pause, Animation Speed (`0.5×`, `1×`, `1.5×`, `2×`), Sound On/Off, and a one-click **New Random Dive** button.
- **Interactive Expedition Mini-Globe ("Where on Earth?")**: Compact horizontal card (`#expedition-globe-card`) consistently docked on the **right side** across all experiences—top-right (`248 px`, opposite the top-left `#mission-card`) during Rare Ocean Episodes, and directly beneath `#mission-card` on the right (`224 px`) during Hero Diver dives—featuring an offline-ready 3D orthographic globe (`ts/geoMap.ts`, 33 bundled landmass vectors, Sutherland–Hodgman `z >= 0` front-hemisphere clipping with circular limb stitching, and 3D unit-vector great-circle slerp). On launch from the Landing Page, the globe flies from **Central North America (`39.0°N, 98.0°W`)** along a fading flight-path arc to each experience's audited real-world `GeoLocation` hotspot (`targetZoom: 2.4×–3.2×`), then settles onto a static canvas + GPU-composited CSS coral-red beacon (`0%` idle CPU, honoring `prefers-reduced-motion`). Single-clicking toggles regional `targetZoom` ↔ Full Earth (`1.00×`), double-clicking or `↺` replays from North America, hovering on desktop (`@media (hover: hover)`) or focusing reveals a left-popping **Geography Hover Card** (`.globe-tooltip`) with exact great-circle distance from North America and the nearest pole/equator plus a 1-sentence `"Why Here?"` habitat hook, same-experience Replay (`R`) / Trip #2+ stays calmly locked on, and visibility matches `.mission-card` breakpoints (`<=980 px` Diver, `<=768 px` Episode, `<=580 px` height, Cinema Mode `H`, onboarding, Gemini open).
- **Responsive & Overlap-Free Layout**: Single-line header controls and cleanly positioned HUD panels across desktop and tablet viewports without overlapping text or clipped modals.

### 5.3 Synthesized Audio & Documentary Voiceover Narration
- **Zero-dependency Web Audio API soundscape** (user-toggleable via `M`, initialized on first user interaction):
  - Subtle deep-ocean ambient rumble routed through a master ducking bus (`sfxBus`).
  - Blowhole *WHOOSH* spout and breach splash effects.
  - Rhythmic low-frequency echolocation clicks and rapid terminal hunting buzzes.
  - Cheerful discovery chimes, Weddell trills, Narwhal tusk-taps, ice cracks, vent rumbles, and hunt-victory fanfare.
- **Documentary-Style Voiceover Narration** (`ts/narrator.ts`, independently toggleable via `Voice` / `N`):
  - Spoken-cadence naturalist cues (10–18 words, ~3–5 s) covering all 8 Rare Ocean Episode chapters plus core diver launches, signature X-Ray adaptation milestones, sleep reveals, hunts, and surfacing.
  - Hybrid playback: automatically plays pre-generated studio Gemini TTS clips from `audio/narration/<cueId>.wav` (batch-generated via `npm run generate:narration`) when present, and falls back seamlessly to calm offline Web Speech API synthesis (`pickNaturalistVoice`).
  - Strict anti-queue pacing: deduplicates cues per trip, drops overlapping standard cues, auto-skips at `2×` speed, stops cleanly on pause/new trip, stays active in Cinema Mode (`H`), and ducks ambient/SFX audio by ~8 dB while speaking alongside an animated `.narrator-wave` indicator.

---

## 6. Technical Architecture & Verification

- **Frontend Source (`ts/`)**: Written in strict **TypeScript** (`strict: true`, `noImplicitAny: true`, `strictNullChecks: true`) across pure core modules (`ts/types.ts`, `ts/content.ts`, `ts/divers.ts`, `ts/icons.ts`, `ts/data.ts`, `ts/episodes.ts`, `ts/geoMap.ts`, `ts/simEngine.ts`, `ts/steering.ts`, `ts/chatContext.ts`, `ts/pwa.ts`), browser runtime/renderers (`ts/audio.ts`, `ts/narrator.ts`, `ts/hitHistory.ts`, `ts/chatClient.ts`, `ts/renderer.ts`, `ts/render/divers.ts`, `ts/render/creatures.ts`, `ts/render/episodes.ts`, `ts/ui/controllers.ts`, `ts/app.ts`), and documented in [ARCHITECTURE.md](file:///home/antigravity_users/work/DeepForagers/ARCHITECTURE.md).
- **Service Worker Compilation (`tsconfig.sw.json`)**: Compiles `ts/pwa.ts` and `ts/sw.ts` (`WebWorker` lib) into `dist/sw.js` & `dist/pwa.js` (served cleanly at `/sw.js` and `/pwa.js` with `Cache-Control: no-cache` and `Service-Worker-Allowed: /`).
- **Unified Node.js Server & Gemini Proxy (`ts/server.ts`, `tsconfig.server.json`)**: Single-process Node.js HTTP server compiling to `dist-server/` (`@google/genai` Interactions API + strict allowlisted static asset serving for `index.html`, `styles.css`, `manifest.webmanifest`, `dist/`, `fonts/`, `icons/`, `audio/` with `Range` support + per-IP sliding-window rate limiting; endpoints documented in [plans/API.md](file:///home/antigravity_users/work/DeepForagers/plans/API.md)).
- **Browser Compilation (`tsconfig.json`)**: Compiles browser TypeScript modules (excluding `ts/server.ts` and `ts/sw.ts`) into ES modules in `dist/` (loaded by `index.html` via `<script type="module" src="dist/app.js"></script>`).
- **Automated TypeScript Tests (`tests/simulation.test.ts`, `tests/trajectory.test.ts`, `tests/chat.test.ts`, `tests/pwa.test.ts`)**: Compiled via `tsconfig.test.json` and executed with `npm test` (`node --test`) to verify depth zones, hydrostatic pressure, Southern Ocean temperature, lung compression, bradycardia, ocean color transitions, progressive 10–30 kHz echolocation, headless full-trip & episode trajectories, trip randomization, catalog integrity, Gemini context/guardrails, HTTP/SSE server routes, and PWA Service Worker routing/headers.
