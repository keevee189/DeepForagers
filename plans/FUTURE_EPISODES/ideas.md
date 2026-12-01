# DeepForagers — Future Rare Ocean Episodes Backlog

This document stores curated future episode ideas designed to plug directly into the **Rare Ocean Episodes** framework (`ts/episodes.ts` / `RareEpisodeId`), maintaining DeepForagers's four core pillars:
1. Captures a real, extraordinary aspect of ocean life.
2. Grounded in authentic marine physics, hydrodynamics, and realistic creature anatomy/animation.
3. Rare and curiosity-sparking ("wow factor") while staying genuinely educational.
4. Teachable as a memorable ~1.5–2 minute episode for kids.

> **Status Taxonomy:** `Backlog` (curated idea, awaiting design package) · `Exploring` (design + preview created for visual go/no-go) · `Approved` (visually signed off, ready to build) · `Low Priority` (valid science, lower 2D animation drama/distinctiveness) · `Parked` (decided not to pursue for now) · `Implemented` (shipped & archived in `../IMPLEMENTED_EPISODES/ideas.md`)

---

*All episodes from Wave 1 plus **Episode 7 (Abyssal Brine Pool)**, **Episode 8 (Deep-Sea Barreleye Fish)**, **Episode 9 (Pelagic Thresher Shark)**, **Episode 11 (Blue Whale — The Biggest Gulp on Earth)**, **Episode 12 (Galápagos Marine Iguana — The Sun-Powered Cold-Current Diver)**, **Episode 13 (Swordfish — Bullet-Time at Midnight)**, **Episode 14 (Cape Gannet & The Sardine Run — The 100 km/h Plunge-Dive)**, and **Episode 15 (Giant Australian Cuttlefish — The Living Hypnotic Billboard)** (**Antarctic Brinicle**, **Hydrothermal Black Smokers**, **Abyssal Whale Fall**, **The Great Vertical Migration**, **Humpback Whale Bubble-Net Feeding**, **Antarctic Orca Wave-Washing**, **Abyssal Brine Pool**, **Deep-Sea Barreleye Fish**, **Pelagic Thresher Shark**, **Blue Whale**, **Marine Iguana**, **Swordfish**, **Cape Gannet**, and **Giant Australian Cuttlefish**), **Hero Diver B (Emperor Penguin)**, and platform **Ideas 1–11**, **Idea 13**, **Idea 14 (Interactive Expedition Mini-Globe)**, and **Idea 15 (Living Ocean Expedition Atlas & Decluttered Live Top Bar)** are now implemented and archived in [IMPLEMENTED_EPISODES/ideas.md](file:///home/antigravity_users/work/DeepForagers/plans/IMPLEMENTED_EPISODES/ideas.md).*

*Platform **Idea 12 (Compare Divers Physiology Lab)** has been marked `ABANDONED - NOT APPLICABLE` and archived in [ARCHIVED_IDEAS/idea-12-compare-divers-lab/DESIGN.md](file:///home/antigravity_users/work/DeepForagers/plans/ARCHIVED_IDEAS/idea-12-compare-divers-lab/DESIGN.md).*

---

## Future Rare Ocean Episodes (Wave 2)

### Episode 10: Giant Deep-Sea Larvacean — "The 1-Meter Mucus Palace" (`200–600 m`, `21–61 atm`, ~96 s) · `[Exploring]`
- **Design Package**: [DESIGN.md](file:///home/antigravity_users/work/DeepForagers/plans/FUTURE_EPISODES/episode-10-giant-larvacean/DESIGN.md) • [Interactive Preview (`preview.html`)](file:///home/antigravity_users/work/DeepForagers/plans/FUTURE_EPISODES/episode-10-giant-larvacean/preview.html)
- **Phenomenon & Marine Physics**:
  - **Dual-Mesh Hydrodynamic Filtration**: A finger-sized (`~9 cm`) *Bathochordaeus* secretes an intricate, translucent `1 m`-wide two-chambered mucus house around itself daily; rhythmic tail beats (`~1.5 Hz`) pump `40–80 liters/hour` of seawater through a coarse outer pre-filter and an ultra-fine inner bacterial/marine-snow mesh.
  - **Abandonment & Biological Carbon Pump**: When the mesh clogs after `~24 hours`, the tiny architect darts out an escape hatch; the abandoned palace collapses into a dense, fast-sinking carbon "sinker" that feeds abyssal scavengers and locks carbon on the seafloor.
- **4-Chapter Arc**:
  1. *Ch 1 — Architecture in the Dark*: Reveal the glowing, cathedral-like translucent mucus palace pulsing around the tiny tail-beating tadpole.
  2. *Ch 2 — Dual-Mesh Pump*: Laminar water streams flow through outer and inner filters, separating coarse debris from micron-scale food particles.
  3. *Ch 3 — Clog & Escape Hatch*: Outer mesh clogs with marine snow; the larvacean slips out the escape hatch and begins secreting a fresh bud.
  4. *Ch 4 — Sinking Carbon Elevator*: The discarded palace collapses into a dense sinker plummeting toward the abyssal plain, driving Earth's biological carbon pump (**X-Ray (`X`)** reveals laminar flow vectors and carbon flux).
- **Planned Architecture Hook**: Add `'giant_larvacean'` to `RareEpisodeId` (`ts/types.ts`), dual-mesh filtration rate + sinker drag/carbon-flux math in `ts/episodes.ts`, multi-chamber translucent mucus + flow-streamline renderer in `ts/render/episodes.ts`, and soft rhythmic pumping acoustics in `ts/audio.ts`.

### Episode 16: Peacock Mantis Shrimp (*Odontodactylus scyllarus*) — "The Crossbow Cavitation Boxer" (`8 m`, `1.8 atm`, `26°C`, ~114 s real / 96 s story) · `[Exploring]`
- **Design Package**: [DESIGN.md](file:///home/antigravity_users/work/DeepForagers/plans/FUTURE_EPISODES/episode-16-peacock-mantis-shrimp/DESIGN.md) • [Interactive Preview (`preview.html`)](file:///home/antigravity_users/work/DeepForagers/plans/FUTURE_EPISODES/episode-16-peacock-mantis-shrimp/preview.html)
- **Location**: Outer Ribbon Reefs / Lizard Island, Great Barrier Reef, Coral Sea (`18.3°S, 147.7°E` — first Coral Sea pin).
- **Phenomenon & Marine Physics**:
  - **16-Channel Circular-Polarized Trinocular Vision**: Twin independently articulated stalked compound eyes pack 12 narrow-band spectral barcode channels + 4 polarization channels (including circularly polarized light) and 3 stacked pseudopupils per eye for single-eye rangefinding.
  - **LaMSA Crossbow Saddle-Spring & Double-Hit Sonoluminescence**: Extensor muscles compress a hyperbolic-paraboloid (**Pringle-shaped**) calcified **meral saddle** behind a **sclerite latch**; unlatching fires the **Bouligand spiral-armored** dactyl club in `2.7 ms` at `23 m/s` (`10,400 g`)—delivering **Hit #1 (`1,500 N`)** directly to a Reef Turban Snail shell and **Hit #2 (`~0.5 ms` later)** via vapor cavitation collapse (`~4,700°C` core, microsecond **sonoluminescence** light flash, `650 N` secondary shockwave).
- **4-Chapter Arc**:
  1. *Ch 1 — The 16-Channel Reef Scanner*: Burrow emergence and independent 3-pupil circular-polarized lock onto an armored *Turbo* snail.
  2. *Ch 2 — Cocking the Biological Crossbow*: Extensor muscles load the meral saddle spring behind the locked sclerite latch while the snail seals its operculum.
  3. *Ch 3 — 23 m/s Double-Hit & 4,700°C Flash*: `0.04×` bullet-time reveals latch release, `1,500 N` Hit #1, Bouligand crack deflection, and `4,700°C` cavitation Hit #2 shattering the shell.
  4. *Ch 4 — Bouligand Armor & Burrow Victory*: Hauls meal to burrow (**X-Ray (`X`)** shows dorsal tubular heart, blue hemocyanin vessels, and stomach filling) and flares a circular-polarized meral-spread display to ward off a Picasso Triggerfish.
- **Planned Architecture Hook**: Add `'mantis_shrimp_strike'` to `RareEpisodeId` (`ts/types.ts`), `EPISODE_STORY_CLOCKS.mantis_shrimp_strike` (`[0, 29, 58, 86, 114]` → `[0, 24, 48, 72, 96]`) and LaMSA/cavitation kinematics in `ts/episodes.ts`, 5-layer crustacean Radiographic X-Ray (`drawXrayOrganPills` with `rightMargin = 178 px`) in `ts/render/episodes.ts`, and twin-pulse cavitation *THWACK-POP* SFX in `ts/audio.ts`.

### Global Tropics & Arid-Coast Expansion (Normal Priority) · `[Backlog]`

- **Giant Oceanic Manta Ray — "Cyclone Barrel-Roll & Ricochet Filtration"** *(Maldives / Raja Ampat / Tropical Upwellings • Episode)*
  - **Phenomenon & Physics**: Dozens of mantas spiral in a synchronized cyclone vortex to concentrate zooplankton, while their gill plates use **ricochet filtration**—particles bounce off angled lobes into the throat without ever clogging.
  - **Visual Hook**: Sweeping winged silhouettes in sunlit turquoise-to-indigo water, luminous plankton ribbons, synchronized spiral choreography, and X-Ray ricochet-flow particles (a great non-clogging contrast to the Giant Larvacean).

- **Indo-Pacific Sailfish — "The 110 km/h Fencing Match"** *(Tropical Open Ocean / Baja • Episode)*
  - **Phenomenon & Physics**: Flares its iridescent dorsal sail to herd baitballs, then uses its serrated bill like a rapier—tapping and slashing individual sardines faster than the school's escape reflex.
  - **Visual Hook**: Electric cobalt-and-gold color shifts, dramatic sail flare, morphing silver sardine baitball, and crisp high-speed bill-slash trails.

- **Bryde's Whale — "Tread-Water Trap Feeding"** *(Gulf of Thailand / Tropical & Arid-Coast Shallows • Episode)*
  - **Phenomenon & Physics**: Hangs vertically at the surface with its lower jaw just below the waterline, letting gentle surface waves and inflow eddies pull fleeing anchovies straight into its open mouth like a living whirlpool before snapping shut.
  - **Visual Hook**: Surreal vertical silhouette at the sunlit surface with inflow streamlines and a dramatic splash-snap finale (visually distinct from Humpback bubble-netting).

- **Bottlenose Dolphin — "Mud-Ring Feeding"** *(Warm Arid Coasts / Florida Bay & Shallow Carbonate Banks • Episode)*
  - **Phenomenon & Physics**: A lead dolphin beats its fluke along shallow carbonate mud to raise a circular turbidity curtain; trapped mullet leap *above* the waterline over the silt wall straight into the waiting pod's mouths.
  - **Visual Hook**: Bright sunlit turquoise shallows, billowing golden-white silt curtain, and synchronized silver mullet arcs above the surface.

### Eastern Hemisphere & Euro-African Atlantic Expansion (Map Gap Fillers) · `[Backlog]`

*Curated to light up the currently empty **Euro-African Atlantic** and **Coral Sea** regions on the Expedition Atlas with genuinely distinct marine physics (Episodes 14 Cape Gannet & 15 Giant Australian Cuttlefish implemented; Episode 16 Peacock Mantis Shrimp in `[Exploring]` above):*

- **Marbled Electric Ray (*Torpedo marmorata*) — "The 200-Volt Living Battery"** *(Mediterranean / Azores • `37.5°N, 15.2°E` • Euro-African Atlantic • Episode)*
  - **Phenomenon & Physics**: Paired kidney-shaped electrogenic organs stack thousands of modified muscle cells (**electrocytes**) in series like biological batteries, discharging up to `~200 V` pulses to stun prey from beneath a camouflaged seafloor sand cloak.
  - **Visual Hook**: Subtle sand-floor ambush bursting into crisp concentric bioelectric field arcs, with **X-Ray (`X`)** revealing the stacked electrocyte columns and voltage discharge wavefronts.

- **Great Barrier Reef Mass Coral Spawning — "The Inverted Lunar Snowstorm"** *(Great Barrier Reef, Australia • `18.3°S, 147.7°E` • Coral Sea • Episode)*
  - **Phenomenon & Physics**: Synchronized across `2,300 km` by **blue-light lunar cryptochrome photoreceptors**, warm seasonal water (`>26°C`), and slack neap tides; millions of coral polyps release buoyant, lipid-packed egg-sperm bundles that rise upward together like an underwater blizzard in reverse.
  - **Visual Hook**: Moonlit reef silhouettes erupting into a luminous rose-and-gold rising snowstorm, with **X-Ray (`X`)** showing moonlight cueing polyp release and lipid-droplet buoyancy physics.

---

## Future Hero Foragers (Diver Expansion Candidates)

Expanding beyond our 5 implemented Hero Divers (`whale`, `seal`, `weddell`, `narwhal`, `penguin`) into reptilian and extreme-depth cetacean breath-hold foragers:

### Hero Diver Candidate A: Leatherback Sea Turtle (*Dermochelys coriacea*) — "Warm-Blooded Reptile of the Twilight Zone" (`0–1,200 m`, `121 atm`) · `[Exploring]`
- **Design Package**: [DESIGN.md](file:///home/antigravity_users/work/DeepForagers/plans/FUTURE_EPISODES/diver-a-leatherback-turtle/DESIGN.md) • [Interactive Preview (`preview.html`)](file:///home/antigravity_users/work/DeepForagers/plans/FUTURE_EPISODES/diver-a-leatherback-turtle/preview.html)
- **Foraging & Physiology Highlights**:
  - **Gigantothermy & Countercurrent Flipper Heat Exchangers**: Maintains body core up to `18°C` warmer than `0–4°C` subpolar water.
  - **Compressible Leathery Carapace**: Lacks rigid fused ribs so the shell flexes safely under `121 atm`.
  - **Venomous Jellyfish Foraging & Papillae Ratchet**: Hunts deep bioluminescent siphonophores and lion's mane jellyfish using an esophagus lined with backward-pointing keratin spikes that expel seawater while trapping slippery prey.
  - **X-Ray (`X`) Showcase**: Glowing red countercurrent heat-exchange loops in the flippers + one-way esophageal papillae ratchet.
  - **Sleep Mode Note**: Models calm shallow pelagic resting rather than a deep seal-style sleep spiral.
- **Planned Architecture Hook**: Add `'leatherback'` to `DiverSpecies` (`ts/types.ts`) and `DIVER_SPECS` (`ts/divers.ts`), flapping underwater-flight kinematics + X-Ray heat-exchanger/papillae overlay in `ts/render/divers.ts`, and jellyfish/siphonophore prey interactions in `ts/data.ts`.

### Hero Diver Candidate C: Cuvier's Beaked Whale (*Ziphius cavirostris*) — "The Silent 3,000-Meter Ghost" (`0–2,992 m`, `300 atm`) · `[Exploring]`
- **Design Package**: [DESIGN.md](file:///home/antigravity_users/work/DeepForagers/plans/FUTURE_EPISODES/diver-c-cuviers-beaked-whale/DESIGN.md) • [Interactive Preview (`preview.html`)](file:///home/antigravity_users/work/DeepForagers/plans/FUTURE_EPISODES/diver-c-cuviers-beaked-whale/preview.html)
- **Foraging & Physiology Highlights**:
  - **Deepest-Diving Mammal on Earth**: Dives to `2,992 m` (`300 atm`) for up to `3 h 42 m` on a single breath.
  - **Acoustic Stealth & Flipper Pockets**: Dives in total sonar silence down past `250–400 m` (evading orcas), tucks pectoral flippers into recessed body pockets to minimize drag, and ascends along a slow, shallow diagonal trajectory.
  - **Piston-Tongue Suction Feeding**: Nearly toothless; generates rapid intra-oral negative pressure to vacuum abyssal squid whole.
  - **X-Ray (`X`) Showcase**: Recessed flipper-pocket streamlining, silent-to-active sonar transition, and piston-tongue suction vortex.
- **Planned Architecture Hook**: Add `'beaked_whale'` to `DiverSpecies` (`ts/types.ts`) and `DIVER_SPECS` (`ts/divers.ts`), extend depth scale to `3,000 m`, and add diagonal silent-ascent kinematics in `ts/simEngine.ts`.

### Global Hero Forager Expansion Candidates · `[Backlog]`

- **Scalloped Hammerhead Shark (*Sphyrna lewini*) — "The Breath-Holding Shark"** (`0–1,000 m`, Tropical Seamounts: Galápagos, Cocos, Red Sea)
  - **Foraging & Physiology Highlights**: Closes its gills and holds its breath when diving into `4°C` deep water to stop cold water from chilling its blood across the gills; hunts deep squid using 360° binocular vision and electroreception.
  - **X-Ray (`X`) Showcase**: Sealed gill slits conserving warm core blood + glowing **Ampullae of Lorenzini** electromagnetic field across the hammer head.

- **Whale Shark (*Rhincodon typus*) — "The Spotted Abyssal Cruiser"** (`0–1,928 m`, Tropical Oceans: Red Sea, Ningaloo, Galápagos, Yucatán)
  - **Foraging & Physiology Highlights**: Plunges to `1,928 m` (`194 atm`) into `3°C` abyssal water before basking at the sunlit surface to recharge body heat; filters plankton with **non-clogging cross-flow gill pads**.
  - **X-Ray (`X`) Showcase**: Spongy cross-flow filter pads + massive thermal-inertia core cooling and warming across a `25°C` temperature swing.

- **Pacific Bluefin Tuna (*Thunnus orientalis*) — "The Warm-Blooded Torpedo"** (`0–1,000 m`, Open Pacific)
  - **Foraging & Physiology Highlights**: Retracts fins into body slots for fighter-jet hydrodynamics, heats swimming muscles up to `+20°C` above ambient water, and sprints at `70+ km/h` using **ram ventilation** (must never stop swimming to breathe).
  - **X-Ray (`X`) Showcase**: Glowing endothermic red-muscle heat engine + retractable fin slots + ram-ventilation gill flow.

---

## Low Priority Future Ideas · `[Low Priority]`

*Scientifically authentic and interesting, but deprioritized for now because their 2D canvas animation drama is subtler or overlaps visually with existing/higher-priority divers:*

- **Dugong — "The Seagrass Meadow Gardener"** *(Red Sea, Persian Gulf, Shark Bay)*: Strictly herbivorous marine mammal using a bristle-lined prehensile snout to uproot seagrass rhizomes and leave "cultivation trails" that boost regrowth and blue carbon. *(Low priority: slow horizontal grazing lacks multi-stage kinetic drama in 2D.)*
- **Short-Finned Pilot Whale — "The Cheetah of the Deep"** *(Tropical Atlantic / Canary Islands & Hawaii)*: Sprints vertically at `~9 m/s` (`32 km/h`) at `800–1,000 m` depth to ambush deep-sea squid. *(Low priority: dark deep-diving cetacean silhouette overlaps heavily with Sperm Whale and Cuvier's Beaked Whale.)*
- **Bottlenose Dolphin — "Shark Bay Sponge Tool-Use"** *(Shark Bay, Western Australia)*: Female dolphins wear marine basket sponges on their rostrums like protective gloves to probe rocky seafloor sediment for camouflaged fish. *(Low priority: subtle small-scale visual in 2D compared to Mud-Ring Feeding.)*

