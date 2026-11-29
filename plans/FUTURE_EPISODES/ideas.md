# DeepForagers — Future Rare Ocean Episodes Backlog

This document stores curated future episode ideas designed to plug directly into the **Rare Ocean Episodes** framework (`ts/episodes.ts` / `RareEpisodeId`), maintaining DeepForagers's four core pillars:
1. Captures a real, extraordinary aspect of ocean life.
2. Grounded in authentic marine physics, hydrodynamics, and realistic creature anatomy/animation.
3. Rare and curiosity-sparking ("wow factor") while staying genuinely educational.
4. Teachable as a memorable ~1.5–2 minute episode for kids.

> **Status Taxonomy:** `Exploring` (design + preview created for visual go/no-go) · `Approved` (visually signed off, ready to build) · `Parked` (decided not to pursue for now) · `Implemented` (shipped & archived in `../IMPLEMENTED_EPISODES/ideas.md`)

---

*All episodes from Wave 1 plus **Episode 7 (Abyssal Brine Pool)** (**Antarctic Brinicle**, **Hydrothermal Black Smokers**, **Abyssal Whale Fall**, **The Great Vertical Migration**, **Humpback Whale Bubble-Net Feeding**, **Antarctic Orca Wave-Washing**, and **Abyssal Brine Pool**) and platform **Ideas 1–10** are now implemented and archived in [IMPLEMENTED_EPISODES/ideas.md](file:///home/antigravity_users/work/DeepForagers/plans/IMPLEMENTED_EPISODES/ideas.md).*

---

## Future Rare Ocean Episodes (Wave 2)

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
