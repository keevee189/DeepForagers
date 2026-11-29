# DeepForagers — Future Rare Ocean Episodes Backlog

This document stores curated future episode ideas designed to plug directly into the **Rare Ocean Episodes** framework (`ts/episodes.ts` / `RareEpisodeId`), maintaining DeepForagers's four core pillars:
1. Captures a real, extraordinary aspect of ocean life.
2. Grounded in authentic marine physics, hydrodynamics, and realistic creature anatomy/animation.
3. Rare and curiosity-sparking ("wow factor") while staying genuinely educational.
4. Teachable as a memorable ~1.5–2 minute episode for kids.

> **Status Taxonomy:** `Exploring` (design + preview created for visual go/no-go) · `Approved` (visually signed off, ready to build) · `Parked` (decided not to pursue for now) · `Implemented` (shipped & archived in `ALREADY-IMPLEMENTED_EPISODES.md`)

---

*All planned episodes from the initial backlog (**Antarctic Brinicle**, **Hydrothermal Black Smokers**, **Abyssal Whale Fall**, **The Great Vertical Migration**, **Humpback Whale Bubble-Net Feeding**, and **Antarctic Orca Wave-Washing**) and **Idea 7 (v1 — 10 Diver-Experience Phenomenon Spotlights)** are now implemented! See [plans/ALREADY-IMPLEMENTED_EPISODES.md](file:///home/antigravity_users/work/DeepForagers/plans/ALREADY-IMPLEMENTED_EPISODES.md).*

---

## Future Rare Ocean Episodes (Wave 2)

### Episode 7: Abyssal Brine Pool — "The Underwater Lake" (`~1,800 m`, `181 atm`, ~96 s) *(Implemented — see [ALREADY-IMPLEMENTED_EPISODES.md](file:///home/antigravity_users/work/DeepForagers/plans/ALREADY-IMPLEMENTED_EPISODES.md))*
- **Phenomenon & Marine Physics**:
  - **Hypersaline Halocline (`4–5×` Ocean Salinity)**: Dense, hypersaline methane-rich brine seeps from ancient buried salt deposits and pools in seafloor basins, creating a crisp liquid-on-liquid "shoreline" with visible underwater ripples and waves that do not mix with overlying seawater.
  - **Anoxic Brine & Cutthroat Eel Recoil**: The brine is oxygen-free and toxic; scavenging cutthroat eels that dart below the halocline experience osmotic/toxic shock and recoil upward back into oxygenated water.
  - **Chemosynthetic Shoreline Reef**: Dense rings of *Bathymodiolus* mussels and symbiotic bacteria thrive along the oxygenated rim, oxidizing dissolved methane—a cold-seep ecological counterpart to the `380°C` Hydrothermal Black Smokers.
- **4-Chapter Arc**:
  1. *Ch 1 — Descending to the Underwater Shore*: Camera pans across an eerie seafloor lake with rippling halocline reflections.
  2. *Ch 2 — Density Physics*: Floating/bouncing brine boundary demonstrating why `4–5×` saltier water refuses to mix.
  3. *Ch 3 — The Toxic Plunge*: Cutthroat eels dart in after sunken food, seize up in the anoxic brine, and recoil back above the rim.
  4. *Ch 4 — Methane Oasis*: Chemosynthetic mussel beds and crabs flourishing around the lake's edge in pitch darkness.
- **Planned Architecture Hook**: Add `'brine_pool'` to `RareEpisodeId` (`ts/types.ts`), halocline wave + salinity/density profile (`computeBrineDensity`) in `ts/episodes.ts`, reflective underwater-lake + rim-reef renderer in `ts/render/episodes.ts`, and deep low-frequency seep acoustics in `ts/audio.ts`.

### Episode 8: Deep-Sea Barreleye Fish — "The Glass-Domed Thief" (`600–800 m`, `61–81 atm`, ~96 s) · `[Exploring]`
- **Design Package**: [DESIGN.md](file:///home/antigravity_users/work/DeepForagers/plans/FUTURE_EPISODES/episode-08-barreleye-fish/DESIGN.md) • [Interactive Preview (`preview.html`)](file:///home/antigravity_users/work/DeepForagers/plans/FUTURE_EPISODES/episode-08-barreleye-fish/preview.html)
- **Phenomenon & Marine Physics**:
  - **Transparent Fluid-Filled Skull Dome**: *Macropinna microstoma* hovers motionless in the twilight-midnight boundary with a crystal-clear, protective head dome housing two glowing emerald tubular eyes that rotate *inside its skull*.
  - **Green-Tinted Optical Filtering**: Emerald lenses filter out faint downwelling blue sunlight so bioluminescent prey stand out in silhouette against giant stinging siphonophore curtains (`10 m+` colonial predators).
  - **Kleptoparasitism**: After spotting captured prey upward, the barreleye rotates its eyes *forward* to delicately pluck copepods and small crustaceans directly out of the siphonophore's venomous tentacles while its dome shields its eyes from stings.
- **4-Chapter Arc**:
  1. *Ch 1 — Ghost of the Twilight*: Reveal the motionless barreleye beneath a drifting, pulsing bioluminescent siphonophore curtain.
  2. *Ch 2 — Green-Lens Silhouette Scan*: Tubular eyes lock upward through the glass dome, filtering blue skylight to spot trapped glowing prey.
  3. *Ch 3 — The Tentacle Heist*: Eyes swivel forward; the fish darts between stinging tentacles to pluck a stolen crustacean while its transparent dome deflects venom.
  4. *Ch 4 — Living Optical Instrument*: Wide twilight view highlighting deep-sea visual adaptation and optical filtering (with **X-Ray (`X`)** revealing the rotating light-cones and green-filter spectrum).
- **Planned Architecture Hook**: Add `'barreleye_thief'` to `RareEpisodeId` (`ts/types.ts`), eye-rotation + optical filter attenuation math in `ts/episodes.ts`, translucent dome + siphonophore ribbon renderer in `ts/render/episodes.ts`, and ethereal twilight shimmer acoustics in `ts/audio.ts`.

### Episode 9: Pelagic Thresher Shark — "The Underwater Bullwhip" (`0–150 m`, `1–16 atm`, ~90 s) · `[Exploring]`
- **Design Package**: [DESIGN.md](file:///home/antigravity_users/work/DeepForagers/plans/FUTURE_EPISODES/episode-09-thresher-shark/DESIGN.md) • [Interactive Preview (`preview.html`)](file:///home/antigravity_users/work/DeepForagers/plans/FUTURE_EPISODES/episode-09-thresher-shark/preview.html)
- **Phenomenon & Marine Physics**:
  - **Pectoral Braking & Overhead Tail-Whip**: Using an elongated upper caudal lobe as long as its entire body, *Alopias pelagicus* brakes abruptly with its pectoral fins, pitches nose-down, and catapults its tail overhead at `>80 km/h`.
  - **Hydrodynamic Shockwave & Cavitation Crescent**: Extreme tip velocity generates a localized pressure shockwave and a luminous white arc of cavitation bubbles that stuns or kills `2–7` sardines simultaneously—even without direct contact.
- **4-Chapter Arc**:
  1. *Ch 1 — Herding the Baitball*: Thresher shark circles a shimmering silver sardine school to compress it.
  2. *Ch 2 — The Pectoral Brake*: Sudden deceleration, nose-down pitch, and stored elastic wind-up of the elongated tail.
  3. *Ch 3 — Sonic Whip & Cavitation*: Overhead tail snap leaves a glowing cavitation-bubble crescent; stunned fish tumble in slow motion.
  4. *Ch 4 — Calm Harvest*: Shark loops back gracefully to collect stunned sardines while **X-Ray (`X`)** visualizes the pressure shockwave and cavitation physics.
- **Planned Architecture Hook**: Add `'thresher_whip'` to `RareEpisodeId` (`ts/types.ts`), caudal tip kinematics + cavitation pressure-drop model in `ts/episodes.ts`, articulated whip-tail + baitball scatter renderer in `ts/render/episodes.ts`, and crisp underwater crack/shockwave SFX in `ts/audio.ts`.

### Episode 10: Giant Deep-Sea Larvacean — "The 1-Meter Mucus Palace" (`200–600 m`, `21–61 atm`, ~96 s) · `[Exploring]`
- **Design Package**: [DESIGN.md](file:///home/antigravity_users/work/DeepForagers/plans/FUTURE_EPISODES/episode-10-giant-larvacean/DESIGN.md) • [Interactive Preview (`preview.html`)](file:///home/antigravity_users/work/DeepForagers/plans/FUTURE_EPISODES/episode-10-giant-larvacean/preview.html)
- **Phenomenon & Marine Physics**:
  - **Dual-Mesh Hydrodynamic Filtration**: A finger-sized (`~9 cm`) *Bathochordaeus* secretes an intricate, translucent `1 m`-wide two-chambered mucus house around itself daily; rhythmic tail beats pump hundreds of liters of water through a coarse outer pre-filter and an ultra-fine inner bacterial/marine-snow mesh.
  - **Abandonment & Biological Carbon Pump**: When the mesh clogs after `~24 hours`, the tiny architect darts out an escape hatch; the abandoned palace collapses into a dense, fast-sinking carbon "sinker" that feeds abyssal scavengers and locks carbon on the seafloor.
- **4-Chapter Arc**:
  1. *Ch 1 — Architecture in the Dark*: Reveal the glowing, cathedral-like translucent mucus palace pulsing around the tiny tail-beating tadpole.
  2. *Ch 2 — Dual-Mesh Pump*: Laminar water streams flow through outer and inner filters, separating coarse debris from micron-scale food particles.
  3. *Ch 3 — Clog & Escape Hatch*: Outer mesh clogs with marine snow; the larvacean slips out the escape hatch and begins secreting a fresh bud.
  4. *Ch 4 — Sinking Carbon Elevator*: The discarded palace collapses into a dense sinker plummeting toward the abyssal plain, driving Earth's biological carbon pump (**X-Ray (`X`)** reveals laminar flow vectors and carbon flux).
- **Planned Architecture Hook**: Add `'giant_larvacean'` to `RareEpisodeId` (`ts/types.ts`), dual-mesh filtration rate + sinker drag/carbon-flux math in `ts/episodes.ts`, multi-chamber translucent mucus + flow-streamline renderer in `ts/render/episodes.ts`, and soft rhythmic pumping acoustics in `ts/audio.ts`.

---

## Future Hero Foragers (Diver Expansion Candidates)

Expanding beyond our 4 polar marine-mammal Hero Divers (`whale`, `seal`, `weddell`, `narwhal`) into avian, reptilian, and extreme-depth cetacean breath-hold foragers:

### Hero Diver Candidate A: Leatherback Sea Turtle (*Dermochelys coriacea*) — "Warm-Blooded Reptile of the Twilight Zone" (`0–1,200 m`, `121 atm`) · `[Exploring]`
- **Design Package**: [DESIGN.md](file:///home/antigravity_users/work/DeepForagers/plans/FUTURE_EPISODES/diver-a-leatherback-turtle/DESIGN.md) • [Interactive Preview (`preview.html`)](file:///home/antigravity_users/work/DeepForagers/plans/FUTURE_EPISODES/diver-a-leatherback-turtle/preview.html)
- **Foraging & Physiology Highlights**:
  - **Gigantothermy & Countercurrent Flipper Heat Exchangers**: Maintains body core up to `18°C` warmer than `0–4°C` subpolar water.
  - **Compressible Leathery Carapace**: Lacks rigid fused ribs so the shell flexes safely under `121 atm`.
  - **Venomous Jellyfish Foraging & Papillae Ratchet**: Hunts deep bioluminescent siphonophores and lion's mane jellyfish using an esophagus lined with backward-pointing keratin spikes that expel seawater while trapping slippery prey.
  - **X-Ray (`X`) Showcase**: Glowing red countercurrent heat-exchange loops in the flippers + one-way esophageal papillae ratchet.
  - **Sleep Mode Note**: Models calm shallow pelagic resting rather than a deep seal-style sleep spiral.
- **Planned Architecture Hook**: Add `'leatherback'` to `DiverSpecies` (`ts/types.ts`) and `DIVER_SPECS` (`ts/divers.ts`), flapping underwater-flight kinematics + X-Ray heat-exchanger/papillae overlay in `ts/render/divers.ts`, and jellyfish/siphonophore prey interactions in `ts/data.ts`.

### Hero Diver Candidate B: Emperor Penguin (*Aptenodytes forsteri*) — "The Micro-Bubble Torpedo" (`0–565 m`, `57 atm`) · `[Exploring]`
- **Design Package**: [DESIGN.md](file:///home/antigravity_users/work/DeepForagers/plans/FUTURE_EPISODES/diver-b-emperor-penguin/DESIGN.md) • [Interactive Preview (`preview.html`)](file:///home/antigravity_users/work/DeepForagers/plans/FUTURE_EPISODES/diver-b-emperor-penguin/preview.html)
- **Foraging & Physiology Highlights**:
  - **Micro-Bubble Drag Reduction**: Compresses air inside interlocked plumage before diving, then releases millions of microscopic air bubbles during high-speed chases and ascent to lubricate its boundary layer—slashing skin-friction drag and doubling burst speed to rocket `2 m` onto sea ice!
  - **Extreme Avian Hypoxia Tolerance**: High-affinity myoglobin/hemoglobin sustains 25+ minute hunts for Antarctic silverfish (*Pleuragramma*) beneath fast ice.
  - **X-Ray (`X`) Showcase**: Compressed plumage air-pocket layer, high-myoglobin flight muscles, and avian air-sac compression.
- **Planned Architecture Hook**: Add `'penguin'` to `DiverSpecies` (`ts/types.ts`) and `DIVER_SPECS` (`ts/divers.ts`), wing-propelled burst-pursuit + micro-bubble boundary-layer particle trail in `ts/render/divers.ts` / `ts/simEngine.ts`, and ballistic ice-shelf haul-out animation.

### Hero Diver Candidate C: Cuvier's Beaked Whale (*Ziphius cavirostris*) — "The Silent 3,000-Meter Ghost" (`0–2,992 m`, `300 atm`) · `[Exploring]`
- **Design Package**: [DESIGN.md](file:///home/antigravity_users/work/DeepForagers/plans/FUTURE_EPISODES/diver-c-cuviers-beaked-whale/DESIGN.md) • [Interactive Preview (`preview.html`)](file:///home/antigravity_users/work/DeepForagers/plans/FUTURE_EPISODES/diver-c-cuviers-beaked-whale/preview.html)
- **Foraging & Physiology Highlights**:
  - **Deepest-Diving Mammal on Earth**: Dives to `2,992 m` (`300 atm`) for up to `3 h 42 m` on a single breath.
  - **Acoustic Stealth & Flipper Pockets**: Dives in total sonar silence down past `250–400 m` (evading orcas), tucks pectoral flippers into recessed body pockets to minimize drag, and ascends along a slow, shallow diagonal trajectory.
  - **Piston-Tongue Suction Feeding**: Nearly toothless; generates rapid intra-oral negative pressure to vacuum abyssal squid whole.
  - **X-Ray (`X`) Showcase**: Recessed flipper-pocket streamlining, silent-to-active sonar transition, and piston-tongue suction vortex.
- **Planned Architecture Hook**: Add `'beaked_whale'` to `DiverSpecies` (`ts/types.ts`) and `DIVER_SPECS` (`ts/divers.ts`), extend depth scale to `3,000 m`, and add diagonal silent-ascent kinematics in `ts/simEngine.ts`.

---

## Future Platform & UX Experience Ideas

### Idea 8: Phenomenon Spotlight Balloons — Phase 2 (Rare Ocean Episodes & Remaining Diver Bio-Physics) *(Implemented)*

#### 1. Audit — Where Phenomena Are Not Yet Highlighted
While **Idea 7 (v1)** spotlights 10 high-impact phenomena across Foraging and Sleep Dives, two large groups of simulated biological, physical, and chemical phenomena still have **zero spotlight balloons**:

##### A. All 5 Rare Ocean Episodes (`0/5` Highlighted — Currently Suppressed When `state.episode !== null`)
| Episode | Unhighlighted Physical / Biological Phenomena | Current State |
| :--- | :--- | :--- |
| **1. Antarctic Brinicle** | `-6.2°C` hypersaline brine rejection & freezing-point depression (`computeFreezingPointDepressionC`), hollow ice chimney accretion, seafloor frost-web encasement of sea stars/urchins (`frozenProgress`), and agile Icefish lateral escape | 4-chapter Story Dock text + scene art only; `updateWildlife` Icefish spotlights suppressed |
| **2. Hydrothermal Black Smokers** | `380°C` supercritical "No-Boil" plume at `241 atm` (`computeWaterBoilingPoint`), polymetallic sulfide chimney precipitation, Yeti Crab bacterial claw farming, and sunless Giant Tube Worm chemosynthesis | 4-chapter Story Dock text + vent HUD tag only |
| **3. Abyssal Whale Fall** | 4-stage 50-year ecological succession: Mobile Scavengers (Sleeper Sharks & Hagfish), Opportunistic Enrichers (Giant Isopods), Sulfophilic *Osedax* bone-eating acid roots, and Deep-Sea Reef colonization | 4-chapter Story Dock text + time-lapse art only |
| **4. The Great Diel Vertical Migration (DVM)** | Isolume light-level elevator (`isolumeDepthM`), Lanternfish ventral counter-illumination photophores, "Phantom Seafloor" (Deep Scattering Layer) false sonar echo (`sonarEchoWaveX`), and pre-dawn retreat | 4-chapter Story Dock text + brief `Phantom Seafloor Echo! 📡` pill |
| **5. Humpback Whale Bubble-Net Feeding** | `120 dB` acoustic trumpet call (`trumpetPulse`), spiraling Boyle's-Law `~6×` expanding bubble curtain (`boyleExpansionFactor`), `~80°` articulated lower mandible & `15,000`-gal pleated throat-pouch lunge (`jawGape`, `throatExpansion`), and X-Ray keratin baleen sieve + muscular tongue-press filtration (`tonguePress`, `baleenFilterPhase`) | 4-chapter Story Dock text + brief `120 dB Trumpet Call!` / `15,000 Gal Lunge!` pills |

##### B. Remaining Simulated Diver-Experience Phenomena (Outside the v1 10-Phenomenon Suite)
| # | Phenomenon | Diver(s) | Current State |
| :--- | :--- | :--- | :--- |
| 1 | **Diving Bradycardia** (`60 bpm -> 6–14 bpm` extreme heart-rate slowdown) | All 4 | Left HUD gauge + X-Ray heart pill only |
| 2 | **Exhale-Before-Dive** (exhaling `~50%` lung air at surface to drop buoyancy & nitrogen load) | Elephant & Weddell Seals | Brief `~2.3 s` `EXHALE Before Diving! 💨` pill |
| 3 | **Species-Specific Sleep Adaptations** (Vertical Logging pod, upside-down REM Sleep Spiral, Narwhal L/R Unihemispheric Half-Brain Sleep, Weddell Under-Ice Breathing-Hole Nap) | All 4 (`SLEEPING`) | `💤` / `🧠💤` pills + phase banner only |
| 4 | **Hydrodynamic Whisker Vortex Tracking** (`whiskerGlow` sensing prey trails in pitch darkness) | Elephant Seal | Subtle canvas whisker glow + HUD label |
| 5 | **Dragonfish Red Sniper-Beam Bioluminescence** (far-red stealth illumination invisible to prey) | Wildlife encounter | Brief `~2.3 s` `Red sniper-beam Dragonfish! 🔴` pill |
| 6 | **Lanternfish Twilight Counter-Illumination** (ventral photophores matching overhead skylight) | Wildlife encounter | Brief `~2.3 s` `Lanternfish flash cyan! ✨` pill |
| 7 | **Prey Capture & Evasion Bio-Mechanics** (Narwhal `Instant Suction Slurp!`, Squid mantle jet-bursts & ink clouds, benthic silt kicks) | All 4 (`HUNTING`) | Brief `~2.3 s` pills + particle burst |
| 8 | **Acoustic Terminal Buzz & Weddell Laser Trills** (`230 dB` echolocation accelerating to hunting buzz; sci-fi downward laser trills) | Sperm Whale, Weddell Seal | Brief `~2.3 s` pills + SFX |
| 9 | **Polar Temperature Inversion (`650 m+`)** (`-1.3°C` meltwater floating above warmer `+0.5°C` to `+1.1°C` Circumpolar Deep Water) | All deep dives | Descent milestone text + Temp HUD gauge |

---

#### 2. Phase 2 Design & Implementation — Non-Destructive Episode Spotlights & Pacing Controls

##### Concept & UX Design
1. **Chapter-Synced Non-Destructive Episode Spotlights (`storyMode: 'chapter_sync'`)**:
   - Rare Episodes rely on their 4 curated Story Dock chapters and Idea 10's Dive Story Archive—overwriting chapter prose or logging extra archive rows would fragment the storyline.
   - `SpotlightStoryMode = 'override' | 'chapter_sync'` drives 3 visual highlights per chapter across all 5 episodes (`12` per episode, `60` episode beats total) spaced at most `2.5 s` apart (`4.0 s` active + `2.5 s` recovery pause), plus quiet-gap ambient wildlife spotlights (Icefish in Brinicle, Lanternfish / Burglar Alarm in DVM). In `'chapter_sync'` mode, the Canvas 2D magnifying-lens balloon + corner badge + `.story-card.is-spotlight` rim/countdown bar animate smoothly **without** altering Story Dock prose or adding rows to `storyArchive`.
   - X-Ray-enhanced episode features remain visible when X-Ray is OFF with an explicit badge hint (e.g., `"Baleen Filter • Press X"`, `"Tongue Press • Press X"`, `"Clear Blood • Press X"`) rather than auto-toggling X-Ray.
2. **Episode-Feature Anchor Resolution (`SpotlightAnchor` extension)**:
   - `{ kind: 'episode_feature'; episode: RareEpisodeId; featureKey: EpisodeSpotlightFeatureKey }` resolves live in `OceanRenderer._resolveSpotlightScreenPos()`, `simEngine`, and tests via the single shared `resolveEpisodeFeatureWorldPos()` helper (no duplicate coordinate math).
3. **Calm Diver Phase 2 Pacing, Pill Replacement & Replay Variety**:
   - Expanding diver spotlights from `10` to `19` phenomena uses a **`2.5 s`** inter-spotlight recovery pause (`<= 3 s`), caps background physiology spotlights at **max 4 per dive phase**, prioritizes rare behavioral/sensory moments (`'high'` priority), replaces overlapping `addPopup()` pills on spotlighted first occurrences (keeping pills as fallbacks on repeat/skipped beats), and applies deterministic seeded per-trip physiology sampling (`selectTripPhysiologySpotlights(..., 6)`) so repeat dives stay dense and varied.

##### Architecture & Files
- **Domain & Constants (`ts/types.ts`, `ts/data.ts`)**: Extended `PhenomenonSpotlightId`, added `SpotlightStoryMode`, `SpotlightCategory`, `EpisodeSpotlightFeatureKey` (`60` keys), `SpotlightAnchor` (`episode_feature`), `SPOTLIGHT_COOLDOWN_SEC = 2.5`, `EPISODE_SPOTLIGHT_COOLDOWN_SEC = 2.5`, and `MAX_PHYSIOLOGY_SPOTLIGHTS_PER_PHASE = 4`.
- **Episode Anchors & Triggers (`ts/episodes.ts`, `ts/simEngine.ts`)**: Added `EPISODE_SPOTLIGHT_KEYS_BY_EPISODE`, `resolveEpisodeFeatureWorldPos()`, `selectTripPhysiologySpotlights()`, `EPISODE_SPOTLIGHT_BEATS` (`60` chapter-synced episode feature beats across all 5 episodes), quiet-gap ambient episode wildlife spotlights, and all 9 remaining diver-experience phenomena with pill-replacement fallbacks.
- **Renderer, Story Dock & App (`ts/renderer.ts`, `ts/ui/controllers.ts`, `ts/app.ts`, `ts/pwa.ts`, `index.html`, `tests/simulation.test.ts`)**: Resolved `episode_feature` anchors in `_resolveSpotlightScreenPos()`, allowed `'chapter_sync'` spotlights in `_drawPhenomenonSpotlight()` and `syncSpotlightUI()` while emitting `'spotlight_sync'` (skipping `hud.setStory()`), bumped `SHELL_CACHE` (`v46`) / `app.js?v=64`, and verified all 60 episode anchors, all 5 episodes, all 9 diver phenomena, pacing caps, and seeded rotation in `tests/simulation.test.ts`.

---

### Idea 9: Decluttered Icon-Only Top Bar, Settings Popover & Circular Gemini FAB

#### Problem & UX Goal
The top-right control bar currently displays 8–9 labeled pills (`Pause`, `1×`, `X-Ray`, `Audio`, `Voice`, `Cinema`, `Shortcuts`, optional `Install`, and `Field Guide [N]`), crowding the header—forcing `.zone-pill` onto a second row even on `1440 px` laptops—while the bottom-right `"Ask Gemini"` FAB carries redundant pill text. Replacing both with minimal, unmistakable icon-only controls frees screen space for live marine animations and Phenomenon Spotlight Balloons without sacrificing any control, state visibility, or hotkey.

#### Concept & UI Design
- **4 Compact Icon-Only Top-Right Controls (`~180 px` total)**:
  1. **Play / Pause (`#btn-play-pause`)**: `pause` ↔ `play` primary cyan pill, preserving `2×` X-Ray hover-inspect latch/release; tooltip `Pause · Space` ↔ `Play · Space`.
  2. **X-Ray Physiology (`#btn-xray`)**: New `'xray'` **Ribcage-in-Scan-Brackets** `24×24` Lucide-style stroke SVG kept consistent across both states (bright cyan `.active-toggle` glow when ON vs. muted dark outline when OFF, replacing the diver-silhouette swap); `aria-pressed` synced; tooltip `X-Ray: On · X` ↔ `X-Ray: Off · X`.
  3. **Polar Field Guide (`#btn-guide`)**: `bookOpen` icon + numeric `#spotted-count` badge in the warm gold pill (`"Field Guide"` text removed); dynamic `aria-label` reflects discovered count; tooltip `Field Guide · G`.
  4. **Settings & Controls (`#btn-settings`)**: New `'settings'` Lucide gear SVG (`aria-haspopup="dialog"`, `aria-expanded`) toggling `#settings-popover`; displays a subtle `.has-custom-state` status dot whenever playback speed `≠ 1×`, Ocean Audio is muted, or Documentary Voiceover is off; tooltip `Settings`.
- **Custom Frosted-Glass Hover Tooltips**:
  - Pure CSS (`data-tooltip` via `::after`, `~150 ms` hover delay, `pointer-events: none`) matching DeepForagers's frosted glass.
  - Wrapped in `@media (hover: hover)` so touch taps never leave stuck tooltips; right-aligned on trailing controls (`#btn-guide`, `#btn-settings`) to avoid viewport clipping; automatically suppressed while `#settings-popover` is open.
- **Top-Right Settings & Controls Popover (`#settings-popover`)**:
  - Non-blocking floating glass popover anchored top-right (`top: 64px; right: 16px`, matching `#shortcuts-popover`—does **not** pause the dive so Speed, Audio, and Voiceover changes apply live). Closes on `⚙` toggle, `×`, outside click, `Esc`, or entering Cinema Mode.
  - Grouped controls with inline `<kbd>` badges:
    - **Playback Speed (`S`)**: 3-way segmented selector **`1×` | `1.5×` | `2×`** (`2×` stops active voiceover narration; `S` cycles and keeps segments synced).
    - **Audio & Voice**: Toggle switch rows for **Ocean & Sonar Audio** (`#btn-sound`, `M`) and **Documentary Voiceover** (`#btn-narrator`, `N`).
    - **View & Utilities**: **Cinema Mode — Hide HUD** (`#btn-cinema`, `H`), **Keyboard Shortcuts** (`#btn-shortcuts`, `?` — closes `#settings-popover` and opens existing `#shortcuts-popover`), and **Install Desktop App** (`#btn-install`, shown on `beforeinstallprompt`).
  - Zero hotkey regressions (`Space`, `S`, `X`, `M`, `N`, `H`, `G`, `?`, `Esc`, `D`, `E`, `R` stay synchronized), and `.zone-pill`'s second-row wrap threshold relaxes from `1480 px` down to `1120 px` for a clean single-row laptop header.
- **Circular Icon-Only Gemini Chat FAB (`#btn-gemini-fab`)**:
  - Remove `<span class="gemini-fab-label">Ask Gemini</span>`, keep `aria-label="Ask Gemini about this ocean scene"`, and add `data-tooltip="Ask Gemini"` (frosted tooltip positioned above and right-aligned).
  - Style `.gemini-fab` as a true circle (`52×52 px`, `border-radius: 50%`, `padding: 0`; `46×46 px` on `<= 768 px` mobile) with an enlarged **`26×26 px`** (`24×24 px` mobile) glowing cyan Gemini star icon (`.gemini-fab-icon`).

#### Planned Architecture Hook
- **Icons (`ts/icons.ts`)**: Add `'xray'` (Ribcage-in-Scan-Brackets) and `'settings'` (gear) to `IconName` and `ICON_PATHS`.
- **Markup & Styles (`index.html`, `styles.css`)**: Replace the 9 `.controls` buttons with the 4 icon-only controls, add `#settings-popover`, remove `.gemini-fab-label` + add `data-tooltip`, add `@media (hover: hover)` frosted tooltips, `.settings-dot`, `.settings-popover` / segmented speed / toggle switch styles, circular `.gemini-fab` (`52×52 px` / `26×26 px` icon), relax `.zone-pill` wrap breakpoint to `1120 px`, and bump versioned asset query strings.
- **Controller & App Wiring (`ts/app.ts`, `ts/ui/controllers.ts`, `ts/pwa.ts`, `tests/chat.test.ts`)**: Add `_setSettingsOpen()`, `_syncSettingsBadge()`, `_setSpeed()`, updated `_syncXrayButton()` & `_setPaused()`, popover mutual exclusion + `Esc`/outside-click dismissal, dynamic `#btn-guide` `aria-label` in `HudController.updateSpottedBadge()`, `SHELL_CACHE` + precache URL bump, and `iconHtml` test assertions for `'xray'` and `'settings'`.

---

### Idea 10: Turn-by-Turn Dive Story Archive & Gemini Story Debrief *(Implemented)*

#### Problem & Learning Goal
The bottom Story Narration Dock (`#story-card`) tells a rich, turn-by-turn story of each dive or Rare Ocean Episode, but `HudController.setStory()` overwrites `#story-title` and `#story-text` in place. As a result, earlier causal beats (*exhale → alveolar collapse → negative-buoyancy freefall → bradycardia → hunting buzz → ascent*) vanish as soon as the next card arrives. Capturing every story beat into a visible archive box and opening it directly in the **Gemini corner**—with the full chronological story and structured telemetry grounded as conversation context—turns Gemini from a single-moment explainer into an interactive **dive debrief tutor**.

#### Finalized UX & Visual Spec
1. **Bottom-Right Story Archive Box (Inside `.story-card`)**:
   - Place a compact archive trigger box at the bottom-right of `#story-card` (visually distinct from the floating viewport-level `#btn-gemini-fab`), displaying a small archive/log icon and a live count badge of archived beats.
   - Styled in the **warm gold learning palette** matching the top-bar Field Guide book (`.ctrl-btn.guide-btn`) and Gemini FAB (`.gemini-fab`): subtle warm gold glass fill (`rgba(245, 185, 66, 0.14)`), gold border (`rgba(245, 185, 66, 0.42)`), warm cream text (`#fff3d4`), and a subtle gold glow pulse when a new beat lands.
   - Whenever the current story beat is replaced by a new beat, archive the outgoing beat into the trip's story collection:
     - **Stored structured metadata (for Gemini & UI)**: `{ timeLabel: string; title: string; text: string; phase?: string; depthMeters?: number; oxygenPct?: number; bpm?: number }`.
     - **Start-time stamping**: Record `diveElapsedMinutes` (e.g., `4 min`) and vitals when a beat **first appears** rather than when it is evicted, so timestamps accurately reflect when the event occurred. For Rare Ocean Episodes, format `timeLabel` from episode chapter / time-lapse context (e.g., `Ch 2/4 • Year 1`, `02:15 AM`) instead of `diveElapsedMinutes`.
     - **Conditional telemetry (only when available & meaningful)**: Include `depthMeters`, `oxygenPct`, and `bpm` on Diver trips; omit unavailable/irrelevant vitals during Rare Ocean Episodes (showing depth only where meaningful, or omitting it when not relevant).
     - **Revert & duplicate suppression**: Skip archiving when `app.ts` restores `lastMainStory` after a temporary banner or `spotlight_expired` event, and deduplicate adjacent identical `title + text` beats.
     - **Lifecycle**: Reset the archive when a **new** dive, diver switch, or episode starts—not on dive completion—so the entire turn-by-turn storyline remains available to review and chat about at the end of the dive/episode.
2. **Fly-to-Archive Animation**:
   - When a beat is replaced, update `#story-title` / `#story-text` immediately and spawn a lightweight cloned ghost pill animated purely via GPU-composited `transform: translate(...) scale(...)` and `opacity` (`~350–450 ms`, respecting `prefers-reduced-motion`) gliding from the story text into the bottom-right archive box, bumping the badge counter on arrival. Using a detached ghost prevents layout jitter during rapid updates at `2×` speed.
3. **Gemini Corner Story Log & Chat Debrief (Warm Gold Glass Theme)**:
   - Clicking the archive box **auto-pauses** the simulation (resuming on close, matching the existing Gemini drawer) and opens `#gemini-drawer` in **Dive Story Log** mode:
     - **Visual Theme**: Unified with the Field Guide book and Gemini icon via warm gold accents—dark frosted glass body (`var(--glass-bg-modal)` with a subtle warm-amber tint for effortless long-form readability), a warm gold top accent gradient bar (`#fff6df → #f6c458 → #c68419`), gold border & glow (`rgba(245, 185, 66, 0.45)`), and warm gold-tinted badges/timestamps.
     - **Chronological Story List**: Scrollable list of all archived beats (plus the currently active beat at the bottom, badged `Now`, so the latest chapter isn't missing). Each entry uses a crisp two-row layout:
       - **Row 1 (smaller muted font, `tabular-nums`, single compact line)**: Conditional telemetry tokens—e.g. `4 min · 185 m · O₂ 88% · 12 bpm` for dives, or compact time/depth only when available in episodes—while full labeled metadata is passed behind the scenes to Gemini.
       - **Row 2 (primary readable text)**: Both the bold story **headline** and full **body text** for clear scanning and rich Gemini grounding.
     - **Gemini Chat Box at the End of the List**: Pinned directly below the story list so the entire turn-by-turn storyline is part of the conversation, with story-aware starter chips (e.g., *"Summarize what happened on this dive"*, *"Why did those adaptations happen in that order?"*, *"What was the biggest turning point?"*).
     - **Offline / No-API-Key Graceful Mode**: If `GEMINI_API_KEY` is unavailable, the drawer still opens and displays the full readable story timeline while hiding/disabling the Gemini input with a clear offline note.

#### Planned Architecture Hook
- **Shared Chat Schema & Prompt Grounding (`ts/chatContext.ts`, `ts/server.ts`)**:
  - Add bounded `StoryLogEntry` (`{ timeLabel: string; title: string; text: string; phase?: string; depthMeters?: number; oxygenPct?: number; bpm?: number }`) and optional `storyLog?: StoryLogEntry[]` (capped at `30` entries, bounded string lengths well within `MAX_BODY_BYTES = 196_608`) to `ChatEntitySnapshot` / `ChatRequestPayload`.
  - Validate and sanitize `storyLog` in `validateChatRequest()`, inject a `DIVE STORY LOG (CHRONOLOGICAL):` section (with explicit labeled telemetry fields) in `buildSystemInstruction()`, and send `storyLog` on the first turn of a drawer session (relying on `previousInteractionId` for follow-up turns, matching the `screenshot` pattern).
- **Story Tracking, Fly Animation & Gold-Themed Drawer (`ts/app.ts`, `ts/ui/controllers.ts`, `index.html`, `styles.css`)**:
  - Add the bottom-right archive box button inside `#story-card` in `index.html` and warm-gold theme styles (`.story-archive-btn`, `.story-fly-ghost`, `.gemini-drawer.is-story-log`, and two-row `.story-log-item` layout) in `styles.css` (with responsive layout checks for `<= 768 px`).
  - Track the active stamped beat and trip `storyArchive` in `HudController` / `app.ts` with an `isRestore` flag on `setStory()` so spotlight/temporary reverts never create duplicate archive entries.
  - Extend `OverlaysController` with `openStoryLogDrawer()` to auto-pause, render the two-row timeline inside `#gemini-drawer`, populate story-aware starter chips, and pass `storyLog` into `streamChatQuestion()`.
- **Tests (`tests/chat.test.ts`, `tests/simulation.test.ts`)**:
  - Unit-test `validateChatRequest()` bounds/sanitization for `storyLog`, `buildSystemInstruction()` chronological log + metadata formatting, and story archive deduplication / revert suppression / conditional telemetry omission.

---

### Idea 11: Rare Episode Chapter Jumper (4-Dot Scrubber & Beat Replay) · `[Exploring]`
- **Design Package**: [DESIGN.md](file:///home/antigravity_users/work/DeepForagers/plans/FUTURE_EPISODES/idea-11-chapter-jumper/DESIGN.md) • [Interactive Preview (`preview.html`)](file:///home/antigravity_users/work/DeepForagers/plans/FUTURE_EPISODES/idea-11-chapter-jumper/preview.html)

#### Problem & UX Goal
Rare Ocean Episodes run linearly for `~90–120 s` across 4 distinct chapters. Curious learners, kids, and teachers who want to revisit a favorite moment (such as *Osedax* bone-eating worms in Whale Fall, or the `15,000`-gal lunge in Humpback Bubble-Net Feeding) currently have to replay the entire episode from `0 s`.

#### Concept & UI Design
- **Compact 4-Chapter Scrubber Pill**: Displayed only while `state.episode !== null` (docked cleanly above or integrated with the episode HUD badge, hidden in Cinema Mode), showing 4 clickable chapter dots/pills with hover tooltips of each chapter title (`Ch 1` – `Ch 4`) and a subtle live progress fill on the active segment.
- **Deterministic Seek & Clean Reset**: Clicking any chapter jumps `episode.elapsed` to that chapter's canonical start time, deterministically re-seeds chapter-dependent visual state (ice chimney length, whale-fall decay stage, bubble-net spiral radius, DVM isolume depth), cancels stale narration/SFX, updates the Story Dock immediately, and preserves clean Story Archive continuity.
- **Keyboard Shortcuts**: Optional `1`–`4` or `[` / `]` previous/next chapter stepping while an episode is active (guarded against text inputs).

#### Planned Architecture Hook
- **Simulation (`ts/episodes.ts`, `ts/simEngine.ts`)**: Add `seekEpisodeToChapter(state, chapterIndex)` that sets `episode.elapsed` and synchronizes derived episode geometry/chapter flags without needing to fast-forward thousands of ticks.
- **UI & Wiring (`index.html`, `styles.css`, `ts/ui/controllers.ts`, `ts/app.ts`)**: Render the 4-chapter scrubber in episode mode, bind click/keyboard seek handlers, stop active voiceover via `narrator.stop()`, and add chapter-seek determinism tests in `tests/simulation.test.ts`.

---

### Idea 12: Side-by-Side "Compare Divers" Physiology Lab · `[Exploring]`
- **Design Package**: [DESIGN.md](file:///home/antigravity_users/work/DeepForagers/plans/FUTURE_EPISODES/idea-12-compare-divers-lab/DESIGN.md) • [Interactive Preview (`preview.html`)](file:///home/antigravity_users/work/DeepForagers/plans/FUTURE_EPISODES/idea-12-compare-divers-lab/preview.html)

#### Problem & Learning Goal
DeepForagers simulates four extraordinary polar divers (**Bull Sperm Whale**, **Bull Southern Elephant Seal**, **Weddell Seal**, and **Arctic Narwhal**), each with distinct diving physics—but users currently observe them one at a time. A visual side-by-side comparison turns raw numbers into instant intuition (e.g., *why can a Sperm Whale dive to `2,200 m` at `221 atm` while a Weddell Seal caps around `600 m`?*).

#### Concept & UI Design
- **Frosted-Glass Comparison Modal**: Accessible from the Field Guide header or Settings popover (auto-pausing the simulation while open, `Esc` to close).
- **Data-Driven Comparison Bars (Zero Hardcoded Duplicates)**: Reads directly from `DIVER_SPECS` in `ts/divers.ts` to render aligned visual bars and badges for:
  - **Max Dive Depth & Pressure** (`m` and `atm`), with ocean-zone markers (Sunlight / Twilight / Midnight).
  - **Dive Duration** (`min`) & **Bradycardia Heart-Rate Drop** (surface `bpm` → deep `bpm`).
  - **Alveolar Collapse / Freefall Glide Depth** (`m`) & **Primary Oxygen Store** (myoglobin vs. splenic blood reserve).
  - **Signature Sensory / Hunting Skill** (230 dB echolocation, hydrodynamic whiskers, ice-hole trills, tusk-tap stun).
- **One-Click Launch**: Clicking any diver column closes the modal and switches directly into that diver's live dive.

#### Planned Architecture Hook
- **Pure Data Helper (`ts/divers.ts`)**: Export a clean `getDiverComparisonMetrics()` projection over `DIVER_SPECS` so comparison numbers never drift from simulation parameters.
- **Overlay & Styles (`index.html`, `styles.css`, `ts/ui/controllers.ts`, `ts/app.ts`)**: Add the comparison modal markup, responsive 4-column card/bar layout, and unit tests verifying metric parity in `tests/simulation.test.ts`.

---

### Idea 13: Full-Viewport Tabbed Landing Page & Simplified Completion Modal · `[Approved]`
- **Design Package**: [DESIGN.md](file:///home/antigravity_users/work/DeepForagers/plans/FUTURE_EPISODES/idea-13-landing-page/DESIGN.md) • [Interactive Preview (`preview.html`)](file:///home/antigravity_users/work/DeepForagers/plans/FUTURE_EPISODES/idea-13-landing-page/preview.html)

#### Problem & UX Goal
As DeepForagers expands past 11+ experiences (**Foraging Heroes** + **Miracles from the Deep**), the original bottom-docked `#welcome-overlay` modal feels overcrowded—and `#complete-overlay` duplicates the entire experience picker. Replacing the modal with a spacious, full-viewport in-app Landing Page over the live ambient ocean canvas gives the app an inviting ocean-atlas front door that scales effortlessly as new divers and episodes are added.

#### Finalized UX & Visual Spec
- **Translucent Dark-Glass Full-Viewport Shell**: Full-viewport (`inset: 0`) scrollable landing view over the calm, live ambient ocean canvas (zero page-reload latency; preserves Web Audio unlock, PWA state, and Field Guide progress). In-dive HUD and top bar remain hidden while on Home (`appRoot.is-onboarding`).
- **5-Sentence Editorial Hero**: Concise ~65–75 word mission statement (`max-width: 66ch`) describing the miracles of the deep underworld, keeping the tabs and first row of cards cleanly visible above the fold on `1440×900` laptops.
- **Responsive Tabbed Gallery (`width: min(92vw, 1120px)` — `~70vw` on desktop laptops)**:
  - **Tab 1 — Foraging Heroes**: Compact shared `Typical | Deep | Sleep` dive-profile pill bar above a responsive scrollable grid of diver cards.
  - **Tab 2 — Miracles from the Deep**: Responsive 3→2→1 column scrollable grid of all Rare Ocean Episodes.
  - **1-Click Direct Launch**: Clicking any card launches that diver or episode immediately (no separate bottom "Begin" CTA bar).
- **Always-Available Home Reset (`#btn-brand`)**: Clicking the top-left **DeepForagers** brand button at any point during a dive or episode stops active narration, resets cleanly back to the calm ambient ocean (no resume state), and returns to the Landing Page.
- **Simplified Expedition Complete Modal (`#complete-overlay`)**: Displays the expedition summary + 3-stat strip + **Replay Expedition** + **Explore All Experiences (Home)**, removing the duplicated 11-card picker.

#### Planned Architecture Hook
- **Markup & Styles (`index.html`, `styles.css`)**: Convert `#welcome-overlay` into `.landing-shell` with hero copy, 2-tab gallery, inline dive-profile strip, and 1-click responsive cards; remove duplicated pickers from `#complete-overlay` and add `#btn-complete-home`.
- **App Wiring & Cache (`ts/app.ts`, `ts/pwa.ts`, `REQUIREMENTS.md`, `README.md`)**: Add `_returnToLandingHome()` bound to `#btn-brand` and `#btn-complete-home`, wire 1-click direct launch on `.diver-btn` and `.episode-card`, remove obsolete `#btn-start-adventure` / duplicate complete-modal handlers, and bump `SHELL_CACHE`.
