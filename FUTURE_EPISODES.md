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

> Graduated platform & AI features (**Idea 1: Context-Aware Gemini Sidekick**, **Idea 2: Documentary-Style Voiceover Narration**, and **Idea 3: Installable Desktop PWA**) have moved to [ALREADY-IMPLEMENTED_EPISODES.md](file:///home/vijay/work/Antigravity/DeepForagers/ALREADY-IMPLEMENTED_EPISODES.md).

---

### Idea 4: Two-Way Voice Chat with Gemini Marine Guide (`Gemini Live API`)

#### Concept & UX Flow
- **Microphone / "Talk Live" Control inside `#gemini-drawer`**: Places a compact voice toggle next to `#gemini-chat-input` so learners can speak questions naturally and hear the Gemini Marine Guide reply out loud in real time—without leaving `#gemini-drawer`.
- **Dual-Synced Live Transcripts**: Displays interim and finalized text transcripts for both spoken user questions and Gemini's spoken answers right in `#gemini-messages` (preserving the existing per-question Copy & Replay actions and the Expand/Restore reading window).
- **Two Interaction Modes**:
  1. **Hands-Free Voice (Server / Hybrid VAD)**: Continuous back-and-forth dialogue with instant barge-in so kids can interrupt mid-sentence with a curious follow-up.
  2. **Push-to-Talk Mode**: Hold-to-speak option for noisy classrooms, shared speakers, or desktop testing.

#### Live Simulation Grounding & Audio Coordination
- **Shared Scene Grounding**: Seeds the live session's `systemInstruction` directly from `buildSystemInstruction()` (`ts/chatContext.ts`) using the clicked entity's lore alongside live depth (`m`), pressure (`atm`), temperature (`°C`), active diver, dive phase / episode chapter, and X-Ray state.
- **Zero Audio Clash**: Automatically pauses documentary narrator clips (`ts/narrator.ts`) and ducks ocean SFX via `ts/audio.ts` (`setDucking`) while a live voice session is active, restoring ambient audio smoothly when the session ends.
- **Graceful Fallback**: Keeps existing text SSE streaming (`POST /api/chat`) as the instant fallback whenever microphone permissions are denied, unavailable, or offline.

#### Planned Architecture Hook (`gemini-3.8-live` + Ephemeral Tokens)
- **Backend (`ts/server.ts`, `API.md`)**: Add a rate-limited `POST /api/live/token` endpoint using `@google/genai` to mint short-lived single-use **ephemeral auth tokens** so `GEMINI_API_KEY` stays strictly on the server.
- **Browser Audio Pipeline (`ts/liveClient.ts`, `ts/app.ts`)**: Connect over WebSocket directly to `gemini-3.8-live` (`responseModalities: ['audio']` with input and output audio transcriptions enabled), capture 16 kHz mono 16-bit PCM (`audio/pcm;rate=16000`) via an `AudioWorklet`, and stream 24 kHz PCM playback through the Web Audio output bus.
- **PWA & Offline Compatibility (`ts/pwa.ts`)**: Keep `/api/live/*` bypassed in the Service Worker and auto-hide/disable the live voice control whenever offline or `geminiEnabled === false`.

---

### Recommended Build Order
1. **Phases 1–3** *(Completed — see [ALREADY-IMPLEMENTED_EPISODES.md](file:///home/vijay/work/Antigravity/DeepForagers/ALREADY-IMPLEMENTED_EPISODES.md))*: Documentary Voiceover Narration, Context-Aware Gemini Sidekick + unified Node.js proxy, and Installable Desktop PWA + local offline fonts.
2. **Next Up**:
   - **Episodes 3–5**: **Humpback Whale Bubble-Net Feeding**, **The Great Diel Vertical Migration**, and **Abyssal Whale Fall**.
   - **Idea 4 (AI Voice Upgrade)**: **Two-Way Voice Chat with Gemini Marine Guide (`gemini-3.8-live`)**.
