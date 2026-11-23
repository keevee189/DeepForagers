# DeepForagers — Future Rare Ocean Episodes Backlog

This document stores curated future episode ideas designed to plug directly into the **Rare Ocean Episodes** framework (`ts/episodes.ts` / `RareEpisodeId`), maintaining DeepForagers's four core pillars:
1. Captures a real, extraordinary aspect of ocean life.
2. Grounded in authentic marine physics, hydrodynamics, and realistic creature anatomy/animation.
3. Rare and curiosity-sparking ("wow factor") while staying genuinely educational.
4. Teachable as a memorable ~1.5–2 minute episode for kids.

---

## Episode 3: Humpback Whale Bubble-Net Feeding — *An Acoustic Trap Made of Air*

- **Region & Depth**: Antarctic Peninsula Summer Krill Blooms (`0 – 60 m`, Sunlight Zone & Surface)
- **Featured Subject**: **Humpback Whale Pod** (*Megaptera novaeangliae*) — optional 5th Diver / Baleen Filter-Feeder contrast against our toothed divers (Sperm Whale & Narwhal)
- **Rarity & Wow Factor**: Cooperative tool-use and teamwork—whales build a temporary cylindrical fishing net purely out of rising air bubbles and booming underwater sound.

### Real Physics & Simulation Mechanics
1. **Boyle's Law Rising Bubble Curtain**:
   - Individual bubbles released in an ascending spiral from ~35–45 m visibly expand in radius as hydrostatic pressure drops toward `0 m` ($V \propto 1/P$, $r \propto (1 + d/10)^{-1/3}$).
2. **Acoustic Containment Wall**:
   - Lead whale emits a booming `~120 dB` feeding trumpet call; sound waves refract and scatter off the rising bubble curtain, creating an acoustic wall that krill refuse to cross.
   - Reuses/extends `ts/steering.ts` to herd a dense krill swarm inward into a tightly spinning baitball inside the bubble cylinder.
3. **Vertical Lunge-Engulfment & Baleen Filtration**:
   - Synchronized vertical rocket-lunge through the center of the bubble ring with accordion-like **ventral throat grooves** expanding to engulf ~15,000 gallons of water, followed by comb-like **baleen plate** filtration streams (visible in X-Ray mode!).

### 4 Episode Chapters (~90 s)
1. `Spiral Dive` — Lead whale circles beneath a loose Antarctic krill cloud.
2. `Bubble Curtain` — Expanding Boyle's-Law bubbles + feeding trumpet herd krill into a tight column.
3. `Vertical Lunge` — Synchronized open-mouth surge up through the center of the net!
4. `Baleen Filter` — Throat pleats squeeze seawater out through hairy baleen combs, leaving a feast of krill.

### Kid-Memorable Science Hook
> *"Humpback whales build an invisible fishing net out of nothing but rising bubbles and sound—using teamwork to turn a giant ocean into one huge snack!"*

### Planned Architecture Hook (`ts/episodes.ts`)
- Add `'bubble_net'` to `RareEpisodeId` and `DiveMode`.
- Pure physics helpers: `computeBubbleExpansionRadius(baseRadius, depthMeters)` and `applyBubbleNetHerding(krill, ringCenterX, ringRadius)`.
- Audio (`ts/audio.ts`): `playHumpbackTrumpet()` + rising bubble chorus.

---

## Episode 4: The Great Diel Vertical Migration — *Earth's Largest Living Wave*

- **Region & Depth**: Open Southern Ocean / Arctic Basin (`0 – 800 m`, Midnight/Twilight → Surface → Descent)
- **Featured Divers**: Works across **all 4 existing divers** (Sperm Whale, Elephant Seal, Weddell Seal, Arctic Narwhal)
- **Rarity & Wow Factor**: The **largest daily migration of animals on Planet Earth**—so massive that WWII sonar operators mistook it for a moving **"Phantom Seafloor"** (the Deep Scattering Layer).

### Real Physics & Simulation Mechanics
1. **Dynamic Polar Twilight Cycle & Isolume Tracking**:
   - Smooth sky & water transition: `Polar Dusk → Starlight Midnight → Polar Dawn`.
   - Computes an authentic **isolume depth** (constant low-light comfort contour) that rises from ~600 m at dusk to ~25 m at midnight and plunges back before dawn.
2. **Counter-Illumination Camouflage**:
   - Migrating **Antarctic Lanternfish**, **Glass Squids**, and **Krill** dynamically adjust the brightness of their downward-facing ventral photophores to match overhead skylight/starlight intensity—making their silhouettes disappear to predators looking up!
3. **"Phantom Seafloor" Sonar Reflection**:
   - When a Sperm Whale or Narwhal fires echolocation clicks into the dense rising band of gas-filled swim bladders, visible acoustic backscatter echoes bounce right off the living layer like a false seabed!

### 4 Episode Chapters (~100 s)
1. `Polar Dusk` — Sun dips below icebergs; the twilight isolume begins climbing from 600 m.
2. `The Rising Wave` — Layered clouds of krill, lanternfish, comb jellies, and squids ascend together.
3. `Phantom Seafloor` — Diver sonar reflects off the dense Deep Scattering Layer; counter-illumination matches starlight.
4. `Pre-Dawn Retreat` — First rays of polar dawn send the entire living city racing back into safe darkness.

### Kid-Memorable Science Hook
> *"Every night, a hidden city of glowing deep-sea creatures takes a 500-meter elevator to the surface to eat dinner in the dark—and tricks sonar into seeing a fake ocean floor!"*

### Planned Architecture Hook (`ts/episodes.ts`)
- Add `'dvm'` to `RareEpisodeId` and `DiveMode`.
- Pure physics helpers: `computeIsolumeDepth(solarElevationDeg)` and `computeCounterIlluminationAlpha(depth, solarElevationDeg)`.
- Renderer (`ts/renderer.ts`): time-of-day sky tinting + layered migrating bioluminescent shoals + acoustic backscatter ripple along the scattering layer.

---

## Episode 5: Abyssal Whale Fall — *A 50-Year Deep-Sea City Born From One Giant*

- **Region & Depth**: Pitch-Black Abyssal Plain (`~1,800 – 2,000 m`, Midnight Zone Seafloor)
- **Featured Subject**: Self-contained 3-chapter **Living Deep-Sea Time-Lapse** (explored alongside a gliding deep-sea observer or sibling Sperm Whale / Elephant Seal passing overhead)
- **Rarity & Wow Factor**: Shows nature's ultimate recycling miracle—one sunken giant transforms a barren abyssal desert into a thriving underwater city for half a century, starring mouthless bone-eating **"Zombie Worms" (*Osedax*)**.

### Real Physics & Simulation Mechanics
1. **Deep-Current Scent Plume Advection**:
   - Subtle abyssal current carries faint chemical scent ribbons horizontally across the dark seafloor, steering distant scavengers upstream toward the oasis.
2. **3-Stage Ecological Succession Time-Lapse** (`Month 1 → Year 2 → Year 25`, auto-advancing with optional chapter click/scrub):
   - **Stage 1 — Mobile Scavengers (`Months 0–2`)**: Slow-gliding **Sleeper Sharks**, knot-tying **Hagfish** (with mucus defense trails!), and **Giant Deep-Sea Isopods** feast calmly on soft tissue.
   - **Stage 2 — Enrichment Opportunists (`Years 1–2`)**: Soft red feathery plumes of **Bone-Eating "Zombie Worms" (*Osedax*)**—animals with no mouths or stomachs—bloom across the ribs, using acid roots and symbiotic bacteria to digest bone marrow fats!
   - **Stage 3 — Sulfophilic Reef (`Years 5–50+`)**: Anaerobic bacteria break down deep bone lipids into hydrogen sulfide, turning the weathered skeleton into a glowing miniature deep-sea reef hosting clams, mussels, tube worms, and abyssal octopuses.

### 4 Episode Chapters (~110 s)
1. `Abyssal Arrival` — Scent plumes drift across the empty 1,900 m seafloor.
2. `Scavenger Feast (Month 1)` — Sleeper Sharks, Hagfish, and Giant Isopods gather.
3. `Zombie Worm Garden (Year 2)` — Feathery red *Osedax* worms bloom directly out of whale bones!
4. `50-Year Reef (Year 25)` — Chemosynthetic life turns the skeleton into a thriving deep-sea city.

### Kid-Memorable Science Hook
> *"Nothing in the ocean ever goes to waste—even after a whale's life ends, it feeds an entire hidden underwater city for 50 years, including 'zombie worms' that eat bones without a mouth!"*

### Planned Architecture Hook (`ts/episodes.ts`)
- Add `'whale_fall'` to `RareEpisodeId` and `DiveMode`.
- Pure physics/progression helpers: `computeWhaleFallStage(elapsedYears)` and `computeScentPlumeConcentration(dx, dy, currentSpeed)`.
- New Field Guide species: **Pacific/Southern Hagfish**, **Giant Deep-Sea Isopod**, and **Bone-Eating Zombie Worm (*Osedax*)**.

---

## Future Platform & AI Experience Ideas

> Planned interactively alongside the **Gemini API** plugin (`antigravity-plugins-official/plugin/gemini-api`). These two concepts complement each other: **Documentary Voiceover** builds passive *Planet Earth*-style wonder while watching, and the **Context-Aware Gemini Sidekick** catches the exact curiosity moment when a learner clicks a creature or phenomenon and asks *"Wait — why?!"*.

---

### Idea 1: Context-Aware Gemini Sidekick ("Ask Gemini" on Clicked Entities — Grok-on-X Style)

#### Concept & UX Flow
- **Trigger inside `#fact-popup`**: Keep `#fact-popup` crisp and readable while pausing the simulation automatically, and add a compact **"Ask Gemini…"** prompt bar / button docked cleanly at the bottom of the fact popup.
- **Bottom-Right Conversation Drawer**: Submitting a question or clicking a quick-start prompt expands a docked **bottom-right Gemini conversation modal** containing:
  - **Visual Creature / Phenomenon Portrait**: Rendered directly from our procedural `<canvas>` art into an offscreen mini-canvas thumbnail in the drawer header (no external image scraping needed across 35+ species).
  - **Condensed Fact Summary**: Core description + diver interaction snippet for quick reference.
  - **One-Tap Kid Starter Chips (3 per entity)**: Reduces blank-box typing friction for younger learners (e.g., *"Why doesn't 380°C water boil?"*, *"Compare its size to a school bus"*, *"What eats it?"*).
  - **Free-Text Follow-Up Input + Streaming Replies**: Uses a fast Flash-class model with SSE token streaming so replies start appearing immediately.

#### Live Simulation Context Grounding
Every chat request includes a structured snapshot of what is happening on screen right now (`ts/app.ts`), so answers feel anchored to the live dive rather than generic encyclopedia copy:
- Active diver species, dive phase / Rare Episode chapter
- Current depth (`m`), hydrostatic pressure (`atm`), and water temperature (`°C`)
- Species lore (`description`, `huntFact`, and diver interaction notes)

#### Critique, Safeguards & Architecture Notes
1. **Backend Proxy Required**: DeepForagers currently runs on a static HTTP server. Because a Gemini API key cannot be embedded safely in client-side browser TypeScript, introduce a lightweight Node.js backend service exposing a streaming `POST /api/chat` endpoint (plus a corresponding `API.md`), server-side rate limiting, and **graceful offline fallback** (hiding/disabling chat cleanly when offline or unconfigured).
2. **Kid-Friendly Persona Constraints**: Enforce a strict system prompt limiting answers to **2–3 punchy, curious, scientifically accurate sentences** calibrated for kids (everyday size analogies, zero jargon walls, strictly factual biology/physics).
3. **HUD Layout Coordination**: While the bottom-right Gemini drawer is open, temporarily collapse/dim `.hud-right` (`mission-card`) and replace `#fact-popup` so overlays never collide or clip on smaller viewports.

---

### Idea 2: Documentary-Style Voiceover Narration (*Planet Earth* Naturalist Archetype)

#### Concept & Narration Beats
- **Fixes the "Reading vs. Watching" Split**: Lets kids keep their eyes fixed on X-Ray organs, depth gauges, sonar waves, and wildlife instead of reading bottom banner paragraphs—turning **Cinema Mode (`H`)** into a true mini-documentary.
- **Naturalist Voice Archetype**: Direct a **warm, hushed, unhurried wildlife narrator** (measured cadence, gentle awe, crisp pause before the science punchline)—explicitly crafting an original archetype rather than cloning or imitating a real celebrity's voice.
- **Factual Evidence Cue Scripts**: Leverage existing milestones (`DESCENT_MILESTONES`, hunt reveals) and fixed Rare Episode chapters (`The Antarctic Brinicle` & `Black Smokers & Yeti Crabs`), rewritten specifically for **spoken cadence** (**10–16 words**, `~3–5 s` per beat) so speech complements rather than duplicates the banner text.

#### Critique, Pacing Physics & Audio Mixing
1. **Real-Time Pacing & Anti-Queue Rules (Critical)**:
   - Milestones can trigger only seconds apart—and faster at `1.5×` or `2×` speed. Long 8–10 s narration clips would queue out of sync or cut off mid-sentence.
   - **Fix**: Anchor narration only to major transitions (launch, 1–2 signature descent adaptations, hunt/sleep reveal, and the 4 episode chapters), **drop stale pending cues** instead of stacking a backlog, **auto-skip cues at `2×` speed**, and smoothly fade out on pause or diver switch.
2. **Audio Mixing (`ts/audio.ts`)**:
   - Duck ambient ocean rumble and sharp SFX by **~6–10 dB** whenever voiceover plays, smoothly swelling sound effects back up between lines.
   - Expose an independent **Narrator On/Off** toggle inside the Gear settings popover (`#settings-popover`) alongside Ocean & Sonar SFX (`M`).
3. **Pre-Generated Static Clips vs. Live TTS Trade-Off**:
   - **Pre-Generated Static Clips** (batch-generated offline via Gemini TTS for the 2 Rare Episodes + core dive beats): **$0 runtime cost**, **0 ms playback latency**, offline-friendly, and verified pronunciation for scientific terms (*spermaceti*, *brinicle*, *chemosynthesis*, *Kiwa tyleri*).
   - **Live TTS**: Reserve for dynamic numbers (exact custom dive depths/prey combos) or an optional **"Read Aloud"** accessibility button on Idea 1's Gemini chat responses for early readers.

---

### Recommended Synergy & Build Order
1. **Phase 1 — Documentary Voiceover on Rare Ocean Episodes (`Brinicle` & `Black Smokers`)**: Fixed 4-chapter ~90-second episodes are ideal for pre-generated naturalist clips + audio ducking in `ts/audio.ts`, delivering huge *Planet Earth* polish with zero runtime backend required.
2. **Phase 2 — Node.js Gemini Proxy & Interactive Creature Chat**: Add the lightweight Node.js backend (`POST /api/chat` streaming SSE + `API.md`), wire the bottom-right "Ask Gemini" drawer onto `#fact-popup` with offscreen canvas thumbnails and starter chips, and optionally add a **"Read Aloud"** toggle linking Idea 1 and Idea 2.
