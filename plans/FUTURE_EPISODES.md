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

## Future Platform & AI Experience Ideas

> Graduated episodes & features (**Episode 5: Abyssal Whale Fall**, **Idea 1: Context-Aware Gemini Sidekick**, **Idea 2: Documentary-Style Voiceover Narration**, **Idea 3: Installable Desktop PWA**, **Idea 5: Structured Gemini Responses + Smooth Read Aloud**, **Idea 6: Smart Click Forgiveness**, and **Live Bio-Physics Ideas A, B, C, D, E, F, G, J, M**) have moved to [plans/ALREADY-IMPLEMENTED_EPISODES.md](file:///home/antigravity_users/work/DeepForagers/plans/ALREADY-IMPLEMENTED_EPISODES.md).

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
- **Backend (`ts/server.ts`, `plans/API.md`)**: Add a rate-limited `POST /api/live/token` endpoint using `@google/genai` to mint short-lived single-use **ephemeral auth tokens** so `GEMINI_API_KEY` stays strictly on the server.
- **Browser Audio Pipeline (`ts/liveClient.ts`, `ts/app.ts`)**: Connect over WebSocket directly to `gemini-3.8-live` (`responseModalities: ['audio']` with input and output audio transcriptions enabled), capture 16 kHz mono 16-bit PCM (`audio/pcm;rate=16000`) via an `AudioWorklet`, and stream 24 kHz PCM playback through the Web Audio output bus.
- **PWA & Offline Compatibility (`ts/pwa.ts`)**: Keep `/api/live/*` bypassed in the Service Worker and auto-hide/disable the live voice control whenever offline or `geminiEnabled === false`.

---

## Future Polar Marine Biology, Physics & Chemistry Ideas

High-impact, scientifically authentic live-dive behaviors designed to enrich every polar dive alongside the X-Ray physiology HUD and Canvas 2D ocean renderer:

### H. Red-Light Absorption & "Invisible Crimson" Camouflage *(Physics & Optics — Medium Effort)*
- **Real Science**: Seawater absorbs red wavelengths (`> 600 nm`) within the first `~10–15 m` and orange/yellow by `~60 m`, leaving only blue-green (`470–490 nm`) light in the Twilight Zone. Deep-sea species like **Colossal Squid**, **Warty Squid**, **Dragonfish**, and **Vent Shrimp** are bright crimson *because* under blue-only light, red reflects zero ambient light and turns pitch-black/invisible! (Only the Dragonfish's rare far-red cheek headlamp can see red prey.)
- **Visual Payoff**: Depth-driven spectral attenuation darkens crimson creatures in ambient Twilight, then flashes them vivid crimson when illuminated by diver sonar/flashlights or Dragonfish headlamps.

### I. Alveolar Collapse & "No Bends" (`N₂` Block) in X-Ray *(Gas Physics & Physiology — Small Effort)*
- **Real Science**: Deep-diving marine mammals avoid decompression sickness ("the bends") at `200+ atm` because flexible alveoli collapse around `~70–100 m`, shunting remaining air into the rigid, cartilage-lined trachea/bronchi where nitrogen cannot diffuse into the bloodstream.
- **Visual Payoff**: In X-Ray mode past lung collapse, show the compressed air pocket shifted into the trachea/airway with a crisp X-Ray pill: `Alveoli Sealed • No Bends (N₂ Blocked)`.

### K. Supercooled Under-Ice Platelet Crystal Forest *(Cryosphere Physics & Chemistry — Small–Medium Effort)*
- **Real Science**: Beneath Antarctic fast ice, pressure-supercooled Ice Shelf Water (`-1.9°C`) rises and grows delicate, translucent **platelet ice crystals** hanging downward like an upside-down crystal forest—the exact nursery where **Antarctic Silverfish** hide their eggs and **Weddell Seals** patrol.
- **Visual Payoff**: Render shimmering, translucent hanging platelet ice crystal plates beneath Antarctic pack ice (`0–18 m`) with silverfish and krill darting between the plates.

### L. Polar Carbonate Compensation Depth (CCD) & Dissolving Snow *(Ocean Chemistry — Small Effort)*
- **Real Science**: In the cold, CO₂-rich Southern Ocean, high pressure makes seawater corrosive to calcium carbonate (`CaCO₃`) shells at surprisingly shallow abyssal depths (`~1,200–1,600 m` vs. `4,500 m` in the tropics). Sinking pteropod/foram shells dissolve before reaching the seafloor—explaining why deep Antarctic beds grow silica glass sponges instead of limestone.
- **Visual Payoff**: Below `~1,200 m`, show subtle dissolving `CaCO₃` shell flecks fading out as they sink, paired with a depth-zone science hook connecting to seafloor glass sponges.

---

### Recommended Build Order
1. **Phases 1–4 + Live Bio-Physics A–G, J, M** *(Completed — see [plans/ALREADY-IMPLEMENTED_EPISODES.md](file:///home/antigravity_users/work/DeepForagers/plans/ALREADY-IMPLEMENTED_EPISODES.md))*: Documentary Voiceover Narration, Context-Aware Gemini Sidekick + unified proxy, Installable Desktop PWA, Structured Gemini Responses + Smooth Read Aloud, Smart Click Forgiveness, Stroke-and-Glide Negative Buoyancy, Boyle's Law Bubble Sizing, Bioluminescent Burglar Alarm & Counter-Illumination, Polar Thermocline Shimmer & Sonar Refraction, Icefish Clear-Blood X-Ray, Sperm Whale Codas, Horizontal Wiggle-Dive Foraging, Myoglobin Muscle O₂ Store, and Bioluminescent Liquid-Light Wake.
2. **Phase 5 — New Rare Ocean Episodes, Remaining Bio-Physics & Live Voice**:
   - **Remaining Bio-Physics & Optics (Ideas H, I, K, L)**: Red-Light Absorption, Alveolar "No Bends" X-Ray, Supercooled Platelet Ice Forest, and Polar Carbonate Compensation Depth (CCD).
   - **Episodes 3–4**: **Humpback Whale Bubble-Net Feeding** and **The Great Diel Vertical Migration**.
   - **Idea 4 (AI Voice Upgrade)**: **Two-Way Voice Chat with Gemini Marine Guide (`gemini-3.8-live`)**.
