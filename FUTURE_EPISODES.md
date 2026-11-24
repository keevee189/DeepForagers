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

- **Region & Depth**: Polar Surface (`0 → 200 m`) down to Pitch-Black Abyssal Plain (`~2,200 m`, Midnight Zone Seafloor)
- **Featured Subject**: Self-contained 4-chapter **Living Deep-Sea Time-Lapse** (`~96 s`) opening with surface **epimeletic (caregiving) pod behavior** (Sperm Whales, Orcas / False Killer Whales, or Pilot Whales) followed by a 5-year abyssal ecological succession
- **Rarity & Wow Factor**: Captures both poignant pod compassion at the surface and nature's ultimate recycling miracle—a single 40-ton whale delivers ~2,000 years of normal marine snow to the barren abyssal plain, transforming a dark desert into a thriving underwater reef for **5–50+ years**, starring mouthless bone-eating **"Zombie Worms" (*Osedax*)**.

### Real Physics & Simulation Mechanics
1. **Pre-Settlement *Epimeletic* (Caregiving) Pod Behavior (`Day 1 • Surface`, `0 → 200 m`)**:
   - Observed in Orcas, False Killer Whales, Pilot Whales, and Sperm Whales—2–3 pod companions swim beneath and beside a weakened elder in sunlit polar water, gently lifting it to the surface for a final breath through gentle surface ripples before parting ways as it glides peacefully downward into twilight.
2. **Deep-Current Scent Plume Advection & Stylized Non-Graphic Transition**:
   - Subtle abyssal currents carry faint chemical scent ribbons horizontally across the dark seafloor, steering distant scavengers upstream toward the oasis.
   - Carcass smoothly cross-fades from intact silhouette to exposed pale ribs and an articulated whale skeleton (stylized, kid-friendly, non-graphic).
3. **3-Stage Abyssal Ecological Succession Time-Lapse** (paired with a subtle on-canvas Time-Lapse indicator badge):
   - **Stage 1 — Mobile Scavengers (`Weeks 1–6`, `2,200 m`)**: Slow-gliding **Sleeper Sharks**, sinuous knot-tying **Hagfish**, **Rattail Fish**, and **Giant Deep-Sea Isopods** arrive rapidly to consume soft tissue.
   - **Stage 2 — Enrichment Opportunists (`Months 2–12`, `2,200 m`)**: Nutrient-rich sediment blooms with small crabs and glowing polychaete worms while swaying crimson feathery plumes of **Bone-Eating "Zombie Worms" (*Osedax*)**—animals with no mouths or stomachs—sprout along the vertebrae and ribs, using acid roots and symbiotic bacteria to digest bone lipids.
   - **Stage 3 — Sulfophilic Reef (`Years 2–5+`, lasting `5–50+ years`)**: Anaerobic bacteria digest deep bone marrow lipids into **hydrogen sulfide**—the same chemosynthesis as Black Smokers!—turning weathered white bones into a glowing miniature reef shimmering with golden-white microbial mats and faint sulfide wisps, hosting deep-sea clams, squat lobsters, and a curious benthoctopus.

### 4 Episode Chapters (~96 s)
1. `Pod Vigil` *(0–24 s | `Day 1 • Surface`, `0 → 200 m`)* — Pod companions prop up a weakened elder for a final breath through gentle surface ripples, then peel away as it glides peacefully into twilight.
2. `Mobile Scavengers` *(24–48 s | `Weeks 1–6`, `2,200 m`)* — Camera settles on the abyssal seabed as the time-lapse clock ticks (`Day 1 → Week 6`); scent plumes draw Sleeper Sharks, sinuous Hagfish, Rattails, and Giant Deep-Sea Isopods as the intact silhouette cross-fades cleanly to pale ribs.
3. `Bone-Eater Bloom` *(48–72 s | `Months 2–12`, `2,200 m`)* — Articulated whale skeleton emerges; swaying crimson *Osedax* plumes bloom along the vertebrae and ribs amid bustling crabs and glowing sediment polychaetes.
4. `Abyssal Reef` *(72–96 s | `Years 2–5+`, `2,200 m`)* — Weathered white bones shimmer with golden-white sulfophilic microbial mats and faint sulfide wisps, surrounded by deep-sea clams, squat lobsters, and a curious benthoctopus.

### Kid-Memorable Science Hook
> *"Nothing in the ocean ever goes to waste—even after a whale's life ends, it feeds an entire hidden underwater city for 50 years, including 'zombie worms' that eat bones without a mouth!"*

### Planned Architecture Hook (`ts/types.ts`, `ts/episodes.ts`, `ts/renderer.ts`, `ts/narrator.ts`, `ts/chatContext.ts`, `ts/app.ts`)
- **`ts/types.ts`**: Extend `RareEpisodeId` with `'whalefall'` (which automatically extends `DiveMode`), extend `EpisodeState` with `WhaleFallState` (`elapsed`, `chapter`, `carcassDepth`, `timeLapseLabel`, `fleshAlpha`, `skeletonAlpha`, `osedaxBloom`, `sulfideMatGlow`, `podSeparation`), add `'whalefall_reef'` to `HoveredTarget['featureId']`, and extend `WildlifeKind` for new scavenger/opportunist species.
- **`ts/episodes.ts`**: Register `whalefall` in `EPISODE_CATALOG`, add `createWhaleFallEpisodeState()`, `stepWhaleFallEpisode()`, pure ecological helpers `computeWhaleFallStageMetrics(elapsed)` (biomass remaining %, sulfide flux, time-lapse label) and `computeScentPlumeConcentration(dx, dy, currentSpeed)`, and wire `getEpisodeHazard()` and `maybePickRareEpisode()`.
- **`ts/renderer.ts`**: Add procedural Canvas 2D renderers for the surface pod vigil, smooth non-graphic carcass-to-skeleton cross-fade, swaying crimson *Osedax* plumes, glowing sulfophilic microbial mats, sinuous hagfish and rattail renderers, an on-canvas Time-Lapse indicator badge, and `PortraitTarget` / `renderEntityPortrait()` support for `'whalefall_reef'`.
- **`ts/narrator.ts`**: Add 4 `NarrationCueId` documentary cues (`whalefall_ch0`–`whalefall_ch3`) covering *epimeletic* pod care, mobile scavengers, *Osedax* bone-eating worms, and 5-year sulfophilic chemosynthesis.
- **`ts/chatContext.ts` & `ts/app.ts`**: Register `'whalefall'` in `VALID_EPISODE_KINDS` and `buildSystemInstruction()`, add 3 `'whalefall_reef'` starter chips in `getStarterChips()` (*"Why do whales prop up weak pod members?"*, *"How do Osedax worms eat solid bone?"*, *"How can one whale feed the abyss for 50 years?"*), and wire the clickable `whalefall_reef` feature and launch button in the Rare Episodes picker.
- **New Field Guide Species**: **Pacific/Southern Hagfish**, **Rattail Fish**, **Giant Deep-Sea Isopod**, and **Bone-Eating Zombie Worm (*Osedax*)**.
- **Open Design Decisions**: Choose the surface caregiving pod species (**Sperm Whales** matching our existing hero, **Orcas / False Killer Whales**, or **Pilot Whales**) and confirm the `~96 s` 4-chapter runtime arc.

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

### Idea 5: Structured Gemini Sidekick Responses (Brief Scene Intro + Direct Answer)

#### Concept & UX Flow
- **Clean 2-Paragraph Separation**: Currently `buildSystemInstruction()` asks Gemini both to anchor to the live scene and to write 2 information-dense paragraphs, which often blends scene-setting and the answer together in Paragraph 1.
- **Paragraph 1 (Brief Scene Intro — 1–2 sentences max)**: Briefly grounds the live moment on screen (the clicked creature/phenomenon alongside live depth, pressure, temperature, or dive phase) without burying the answer inside the intro.
- **Paragraph 2 (Direct, Information-Dense Answer)**: Starts immediately after a blank line with a clear, direct, science-rich answer covering every sub-question raised in the user's message, using **bold** highlights for key terms, numbers, and mechanisms (with an optional concise Paragraph 3 when the user asks 3 or more distinct questions so no sub-question is ever skipped).

#### Planned Architecture Hook (`ts/chatContext.ts`, `tests/chat.test.ts`)
- **`ts/chatContext.ts`**: Update `RESPONSE RULES (FOLLOW STRICTLY)` inside `buildSystemInstruction()` to mandate the explicit Paragraph 1 (Brief Scene Intro) + blank line + Paragraph 2 (Direct Answer) structure and complete multi-question coverage, while preserving authentic marine biology/physics rigor and warm off-topic redirection. Fully compatible with browser Read Aloud (`splitSpeechChunks` already splits on blank lines and paragraphs).
- **`tests/chat.test.ts`**: Update the existing `buildSystemInstruction()` assertion (`'2 well-crafted, information-dense paragraphs'`) to verify the explicit Paragraph 1 (Brief Scene Intro) and Paragraph 2 (Direct Answer) instructions.

---

### Idea 6: Smart Click Forgiveness for Fast-Moving Fish (~1s Screen-Space Trail Buffer)

#### Concept & UX Flow
- **Eliminates Frustrating Misses on Fast Prey & Wildlife**: Human click reaction lag is typically `250–650 ms`, during which both fast-moving fish/fleeing prey and the scrolling ocean camera (`cameraDepth`, `cameraX`) move.
- **Lightweight `~1.0 s` Screen-Space Trail Buffer**: Samples visible creatures and prey at `~20 Hz` (every `50 ms`, ~250 tiny records in memory), recording each entity's screen-space `(sx, sy, radius, key, payload)` so we know the exact screen area it occupied over the last second.
- **Swept Segment Hit-Testing & Zero Empty-Water False Positives**: When a live click misses, walks samples newest-to-oldest and checks swept point-to-segment distance between consecutive positions (`distToSegment <= radius`) so fast fish cannot tunnel between frames. Clicking empty water where no fish passed in the last second returns `null` (and closes open popups normally) instead of snapping to a random nearest fish.
- **Recency Priority & Off-Screen Continuity**: If two fish crossed the same spot within the lookback window, selects the **most recent** entity (smallest `ageMs`). Preserves each entity's `PreyItem` / `WildlifeItem` metadata in the trail sample so the Fact Card & Gemini Sidekick still open seamlessly even if the fish just darted off-screen.

#### Planned Architecture Hook (`ts/hitHistory.ts`, `ts/app.ts`, `ts/pwa.ts`, `tests/simulation.test.ts`)
- **`ts/hitHistory.ts` (New, pure DOM-free module)**: Implement `ClickTrailBuffer(maxAgeMs = 1000, sampleIntervalMs = 50)` with `recordFrame(nowMs, entries)`, `findRecentHit(cx, cy, nowMs)` using swept point-to-segment distance (`distToSegment <= radius`), and `clear()`.
- **`ts/app.ts`**: Instantiate `clickTrail = new ClickTrailBuffer(1000, 50)`; record screen-space hitboxes for visible `s.prey` (`PreyInstance | null`, radius `72 * s.prey.data.size`) and `s.creatures` (`CreatureInstance[]`, radius `Math.max(40, c.data.size + 14)`) in the animation loop when `!this.paused`; fall back to `clickTrail.findRecentHit(cx, cy, performance.now())` inside `_handleCanvasClick(cx, cy)` when `_hitTestCanvas(cx, cy)` misses (emitting sparkles at the creature's current position if on screen or at the clicked spot if it just left the viewport); and call `clickTrail.clear()` in `startNewTrip()` and `_startEpisodeTrip()`.
- **`ts/pwa.ts`**: Add `/dist/hitHistory.js` to `APP_SHELL_ASSETS` so the compiled module is precached for offline PWA playback.
- **`tests/simulation.test.ts`**: Add unit tests covering recent trail hits (`~400 ms` ago), swept-segment hits between consecutive samples, `null` on empty-water clicks, `1000 ms` expiration, and recency tie-breaking.
- **Open Design Parameter**: Confirm whether `1.0 s` is the ideal lookback window versus slightly tighter (`0.75 s`) or wider (`1.2 s`).

---

### Recommended Build Order
1. **Phases 1–3** *(Completed — see [ALREADY-IMPLEMENTED_EPISODES.md](file:///home/vijay/work/Antigravity/DeepForagers/ALREADY-IMPLEMENTED_EPISODES.md))*: Documentary Voiceover Narration, Context-Aware Gemini Sidekick + unified Node.js proxy, and Installable Desktop PWA + local offline fonts.
2. **Phase 4 — Quick Usability & AI Polish (Next Up — Immediate)**:
   - **Idea 5**: Structured Gemini Sidekick Responses (Brief Scene Intro + Direct Answer).
   - **Idea 6**: Smart Click Forgiveness for Fast-Moving Fish (`~1 s` Screen-Space Trail Buffer).
3. **Phase 5 — New Rare Ocean Episodes & Live Voice**:
   - **Episodes 3–5**: **Humpback Whale Bubble-Net Feeding**, **The Great Diel Vertical Migration**, and **Abyssal Whale Fall** (surface *epimeletic* pod vigil & 5-year abyssal time-lapse).
   - **Idea 4 (AI Voice Upgrade)**: **Two-Way Voice Chat with Gemini Marine Guide (`gemini-3.8-live`)**.
