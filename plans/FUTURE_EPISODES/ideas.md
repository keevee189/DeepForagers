# DeepForagers — Future Rare Ocean Episodes Backlog

This document stores curated future episode ideas designed to plug directly into the **Rare Ocean Episodes** framework (`ts/episodes.ts` / `RareEpisodeId`), maintaining DeepForagers's four core pillars:
1. Captures a real, extraordinary aspect of ocean life.
2. Grounded in authentic marine physics, hydrodynamics, and realistic creature anatomy/animation.
3. Rare and curiosity-sparking ("wow factor") while staying genuinely educational.
4. Teachable as a memorable ~1.5–2 minute episode for kids.

> **Status Taxonomy:** `Backlog` (curated idea, awaiting design package) · `Exploring` (design + preview created for visual go/no-go) · `Approved` (visually signed off, ready to build) · `Low Priority` (valid science, lower 2D animation drama/distinctiveness) · `Parked` (decided not to pursue for now) · `Implemented` (shipped & archived in `../IMPLEMENTED_EPISODES/ideas.md`)

---

*All episodes from Wave 1 plus **Episode 7 (Abyssal Brine Pool)**, **Episode 8 (Deep-Sea Barreleye Fish)**, **Episode 9 (Pelagic Thresher Shark)**, and **Episode 11 (Blue Whale — The Biggest Gulp on Earth)** (**Antarctic Brinicle**, **Hydrothermal Black Smokers**, **Abyssal Whale Fall**, **The Great Vertical Migration**, **Humpback Whale Bubble-Net Feeding**, **Antarctic Orca Wave-Washing**, **Abyssal Brine Pool**, **Deep-Sea Barreleye Fish**, **Pelagic Thresher Shark**, and **Blue Whale**), **Hero Diver B (Emperor Penguin)**, and platform **Ideas 1–11**, **Idea 13**, **Idea 14 (Interactive Expedition Mini-Globe)**, and **Idea 15 (Living Ocean Expedition Atlas & Decluttered Live Top Bar)** are now implemented and archived in [IMPLEMENTED_EPISODES/ideas.md](file:///home/antigravity_users/work/DeepForagers/plans/IMPLEMENTED_EPISODES/ideas.md).*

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

### Episode 12: Galápagos Marine Iguana — "The Sun-Powered Cold-Current Diver" (`0–5 m`, waterline split, ~96 s) · `[Exploring]`
- **Design Package**: [DESIGN.md](file:///home/antigravity_users/work/DeepForagers/plans/FUTURE_EPISODES/episode-12-marine-iguana/DESIGN.md) • [Interactive Preview (`preview.html`)](file:///home/antigravity_users/work/DeepForagers/plans/FUTURE_EPISODES/episode-12-marine-iguana/preview.html)
- **Location**: Punta Espinoza, Fernandina Island, Galápagos (`0.27°S, 91.44°W`): the cold Cromwell Current upwelling. Standalone atlas pin.
- **Phenomenon & Physics**:
  - **Cold-Blooded in Cold Water**: The only sea-feeding lizard charges to `~36–37°C` on black lava, then grazes red algae in `~17°C` water while Newtonian cooling drains `~10°C`. The body-heat thermometer is the episode's ticking clock.
  - **Heat Hysteresis & Bradycardia**: Skin blood flow is cut back underwater and opened wide while basking, so it **warms ~2× faster than it cools**. The heart slows when submerged.
  - **Salt Sneeze**: Nasal salt glands concentrate excess seaweed salt, which it sneezes out, leaving a white "salt wig".
- **4-Chapter Arc**:
  1. *Ch 1 — Charging Up on Black Lava*: Flat basking, `28 → 36.7°C`, Sally Lightfoot crabs, slide into the surf.
  2. *Ch 2 — The Plunge*: Legs tucked, flattened tail sculls side to side down to a red algae garden at `~4 m`. Heart slows.
  3. *Ch 3 — Lunch Against the Clock*: Claws grip against the surge, tricuspid teeth crop algae, thermometer falls to the `27°C` turn-back line.
  4. *Ch 4 — Warm-Up & Salt Sneeze*: Haul out, ~2× faster warm-up, **ACHOO!** (**X-Ray (`X`)** shows thermal body colours, vessel width, heat arrows, heart and salt gland).
- **Planned Architecture Hook**: Add `'iguana_cold_dive'` to `RareEpisodeId` (`ts/types.ts`), piecewise Newtonian `computeIguanaBodyTempC` + `evaluateIguanaPath` in `ts/episodes.ts`, split-level lava/cold-current renderer with thermal X-Ray in `ts/render/episodes.ts`, and surf/splash/sneeze SFX in `ts/audio.ts`.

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

- **Swordfish (*Xiphias gladius*) — "The Heated-Eye Midnight Duelist"** (`0–800 m`, Global Tropical & Temperate)
  - **Foraging & Physiology Highlights**: Dives daily from warm sunlit surface into `5°C` midnight water using a specialized **ocular heater organ** to warm its eyes and brain by `+10–15°C`, unlocking **10× faster visual processing** ("bullet-time" vision) than its cold squid prey before slashing with its flat bill.
  - **X-Ray (`X`) Showcase**: Glowing crimson ocular heater organ behind the eye + high-speed visual tracking cones.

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

