# DeepForagers — Future Rare Ocean Episodes Backlog

This document stores curated future episode ideas designed to plug directly into the **Rare Ocean Episodes** framework (`ts/episodes.ts` / `RareEpisodeId`), maintaining DeepForagers's four core pillars:
1. Captures a real, extraordinary aspect of ocean life.
2. Grounded in authentic marine physics, hydrodynamics, and realistic creature anatomy/animation.
3. Rare and curiosity-sparking ("wow factor") while staying genuinely educational.
4. Teachable as a memorable ~1.5–2 minute episode for kids.

> **Status Taxonomy:** `Exploring` (design + preview created for visual go/no-go) · `Approved` (visually signed off, ready to build) · `Parked` (decided not to pursue for now) · `Implemented` (shipped & archived in `../IMPLEMENTED_EPISODES/ideas.md`)

---

*All episodes from Wave 1 plus **Episode 7 (Abyssal Brine Pool)** (**Antarctic Brinicle**, **Hydrothermal Black Smokers**, **Abyssal Whale Fall**, **The Great Vertical Migration**, **Humpback Whale Bubble-Net Feeding**, **Antarctic Orca Wave-Washing**, and **Abyssal Brine Pool**), **Hero Diver B (Emperor Penguin)**, and platform **Ideas 1–10** and **Idea 13** are now implemented and archived in [IMPLEMENTED_EPISODES/ideas.md](file:///home/antigravity_users/work/DeepForagers/plans/IMPLEMENTED_EPISODES/ideas.md).*

---

## Future Rare Ocean Episodes (Wave 2)

### Episode 8: Deep-Sea Barreleye Fish — "The Glass-Domed Thief" (`600–800 m`, `61–81 atm`, ~96 s) · `[Exploring]`
- **Design Package**: [DESIGN.md](file:///home/antigravity_users/work/DeepForagers/plans/FUTURE_EPISODES/episode-08-barreleye-fish/DESIGN.md) • [Interactive Preview (`preview.html`)](file:///home/antigravity_users/work/DeepForagers/plans/FUTURE_EPISODES/episode-08-barreleye-fish/preview.html)
- **Phenomenon & Marine Physics (Harmonized 4-WOW Arc)**:
  - **Transparent Fluid-Filled Skull Dome & Nostril Misdirection**: *Macropinna microstoma* (`~15 cm`) hovers motionless on broad pectoral fins; the two dark spots above its mouth are **nostrils**, while its real glowing emerald tubular eyes sit inside a crystal-clear fluid dome (a mystery for 70 years until MBARI ROVs filmed one intact).
  - **Green-Tinted Optical Filtering (`475 nm` Skylight)**: Emerald lenses strip out dim `475 nm` downwelling blue glare so bioluminescent and counter-illuminating prey snared inside a ghostly `10 m+` colonial siphonophore chandelier pop into sharp silhouette contrast.
  - **Gimbal Eye-Rotation & Nematocyst Shielding**: As the fish pitches nose-up, its tubular eyes smoothly counter-rotate `90° → 0°` forward to keep continuous target lock, threading between parting tentacles to pluck stolen copepods while its fluid dome deflects grazing nematocyst sparks harmlessly along its outer rim.
- **4-Chapter Arc**:
  1. *Ch 1 — Ghost of the Twilight*: Debunk the fake "nostril eyes", let `475 nm` skylight illuminate the glass dome and emerald globes, and glide in the pulsing `10 m` colonial siphonophore chandelier.
  2. *Ch 2 — Green-Lens Silhouette*: Copepod hits a trailing filament (triggering a cascading violet-pink alarm wave) before an emerald scan cone strips blue haze to lock onto the trapped silhouette.
  3. *Ch 3 — The Tentacle Heist*: Sequential 3-beat climax—gimbal eye counter-rotation (`90° → 0°`), delicate snatch between parting filaments, and magenta-white nematocyst sparks deflecting harmlessly off the fluid dome.
  4. *Ch 4 — Living Optical Instrument*: Fish backs clear and levels horizontal (`0° → 90°` eye reset) as the chandelier drifts into twilight; **X-Ray (`X`)** adds internal optic stalks/brain, dashed FOV cones, and a split **"Through the Emerald Lens"** contrast PiP inset.
- **Planned Architecture Hook**: Add `'barreleye_thief'` to `RareEpisodeId` (`ts/types.ts`), optical blue-attenuation + damped-filament parting/gimbal math in `ts/episodes.ts`, translucent dome + ghostly/snare-flash siphonophore + X-Ray Emerald Lens inset in `ts/render/episodes.ts`, and twilight shimmer + static-deflection SFX in `ts/audio.ts`.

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

---

## Future Platform & UX Experience Ideas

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
