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

> Graduated episodes & features (**Episode 5: Abyssal Whale Fall**, **Idea 1: Context-Aware Gemini Sidekick**, **Idea 2: Documentary-Style Voiceover Narration**, **Idea 3: Installable Desktop PWA**, **Idea 5: Structured Gemini Responses + Smooth Read Aloud**, **Idea 6: Smart Click Forgiveness**, and **Live Bio-Physics Ideas A, C, E, F**) have moved to [plans/ALREADY-IMPLEMENTED_EPISODES.md](file:///home/antigravity_users/work/DeepForagers/plans/ALREADY-IMPLEMENTED_EPISODES.md).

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

## Future Polar Marine Biology & Ocean Physics Ideas

High-impact, scientifically authentic live-dive behaviors designed to enrich every polar dive alongside the X-Ray physiology HUD and Canvas 2D ocean renderer:

### B. Boyle's Law Dynamic Bubble Sizing *(Dive Physics — Small Effort)*
- **Real Science**: Gas volume is inversely proportional to hydrostatic pressure ($V \propto 1/P$, $r \propto (1 + d/10)^{-1/3}$).
- **Visual & Audio Payoff**: Rising bubbles visibly expand as they climb toward `0 m`, while bubbles dragged downward visibly compress—reinforcing why lungs collapse at `100 m`.

### D. Polar Thermocline / Halocline Shimmer & Sonar Refraction *(Ocean Physics — Medium Effort)*
- **Real Science**: Cold fresh meltwater (`-1.3°C`) floats above denser, saltier, slightly warmer Circumpolar Deep Water (`+1.1°C`), creating a density boundary that bends sound waves (Snell's Law / SOFAR sound channel).
- **Visual & Audio Payoff**: Subtle undulating refraction shimmer band around `~200–260 m` where sinking marine snow drifts sideways and sonar arcs visibly bend slightly across the boundary.

### G. Horizontal Bottom-Phase Foraging ("Wiggle Dive") & Prey-Tailored Hunt Pacing *(Dive Biomechanics & Ecology — **Next Immediate Release**)*
- **Real Biologging Science (DTAG / TDR Telemetry)**:
  - Real foraging dives of **Sperm Whales**, **Southern Elephant Seals**, **Weddell Seals**, and **Arctic Narwhals** are **U-shaped or W-shaped ("wiggle" dives)** rather than sharp V-shaped drops:
    1. **Steep Transit Descent (~20–30% of dive)**: `~60–80°` pitch downward, switching into passive negative-buoyancy glide to reach target strata economically.
    2. **Extended Horizontal Bottom Phase (~50–65% of dive)**: Once inside the Deep Scattering Layer (DSL) or just above the continental shelf, the diver levels out (`~0–20°` pitch) and travels predominantly **horizontally**, weaving in subtle vertical foraging wiggles while scanning/stalking.
    3. **Steep Transit Ascent (~20–30% of dive)**: Active stroking back to the surface.
- **Locked-In Design Decisions**:
  1. **First-Class `FORAGING` Phase (Single- & Multi-Stop W-Dives)**:
     - Add `'FORAGING'` to `DivePhase` (`ts/types.ts`, `ts/simEngine.ts`, `ts/episodes.ts`).
     - **Stop 1**: `DESCENDING` flares into `FORAGING` (`~4–5 s`) before `HUNTING` lock-on.
     - **Stops 2–3**: `REPOSITIONING` transitions into a shorter `FORAGING` search (`~2–2.5 s`) before `HUNTING`, creating a true **W-shaped** biologging profile on multi-stop dives.
  2. **Vertical Pacing & Pelagic Level-Out Flare**:
     - Keep existing vertical `descentRate` and ascent speeds (allowing dives to run `~7–9 s` longer overall so the horizontal bottom phase gets rich screen time without rushing descent milestones or Glide Mode).
     - Apply the smooth level-out flare (`~70–80 m` above `targetDepth`, easing pitch from `~58°` (`1.02 rad`) down to `~10°` while ramping horizontal cruise speed and `cameraX` scroll) to **all** foraging dives (both pelagic and benthic).
  3. **Foraging Wiggles**:
     - **Pelagic**: Smooth `±10–16 m` vertical search wiggles while cruising horizontally—clearly visible on both the canvas and the HUD dive-profile sparkline.
     - **Benthic**: Gentler `±2–5 m` terrain-following undulations hugging the shelf contour safely above `applySafeFloorClearance`.
  4. **Species-Specific Search Cues & Lock-On Reveal**:
     - *Sperm Whale & Narwhal*: Sweeping echolocation clicks into the pitch-black water ahead.
     - *Elephant Seal*: Glowing whiskers (`whiskerGlow`) + faint shimmering hydrodynamic wake-trail particles drifting ahead in the gloom.
     - *Weddell Seal*: Shelf / under-ice patrol with scanning trills.
     - At `HUNTING` lock-on, prey glides/fades in `~320 px` ahead of the diver (instead of popping in at `265 px`).
  5. **Prey-Guild-Tailored Terminal Capture (`HUNTING`) & Colossal Squid Kinematics**:
     - *Small / sluggish mesopelagic prey* (`lanternfish`, `glass_squid`, `grenadier`, `silverfish`, `arctic_cod`): Crisp `~3.5 s` terminal buzz + suction slurp (`~7.5–8.5 s` total horizontal time on Stop 1).
     - *Benthic / shelf prey* (`deep_octopus`, `toothfish`, `halibut`, `starry_skate`): `~5 s` shelf-hugging flush & downward suction lunge (`~9–10 s` total horizontal time on Stop 1).
     - *Large active cephalopods* (`colossal_squid`, `warty_squid`): `~6.5–7 s` jet-burst pursuit with vertical evasion (`±15–28 m`) and a brief `upsideDown` jaw-alignment roll during capture/struggle (`~10.5–12 s` total horizontal time on Stop 1).
- **Planned Architecture Touchpoints (`ts/types.ts`, `ts/data.ts`, `ts/simEngine.ts`, `ts/episodes.ts`, `ts/renderer.ts`, `tests/trajectory.test.ts`, `REQUIREMENTS.md`)**:
  - Add `'FORAGING'` to `DivePhase`, `foragingDuration` / prey fade-in alpha state, and update `computeDiveProgress()` to cover `FORAGING` smoothly within each stop slice.
  - Replace uniform `computeHuntDuration()` with prey-guild-aware duration helpers and add pure helpers for wiggle kinematics / level-out flare.
  - Extend `tests/trajectory.test.ts` to verify `FORAGING` transitions, U/W-shaped depth traces, seafloor clearance during benthic wiggles, and Colossal Squid roll/evasion bounds.

---

### Recommended Build Order
1. **Phases 1–4 + Live Bio-Physics A, C, E, F** *(Completed — see [plans/ALREADY-IMPLEMENTED_EPISODES.md](file:///home/antigravity_users/work/DeepForagers/plans/ALREADY-IMPLEMENTED_EPISODES.md))*: Documentary Voiceover Narration, Context-Aware Gemini Sidekick + unified proxy, Installable Desktop PWA, Structured Gemini Responses + Smooth Read Aloud, Smart Click Forgiveness, Stroke-and-Glide Negative Buoyancy, Bioluminescent Burglar Alarm & Counter-Illumination, Icefish Clear-Blood X-Ray, and Sperm Whale Codas.
2. **Next Immediate Release — Idea G** *(Tracked as a critical realism fix in [plans/immediate/high_priority.md](file:///home/antigravity_users/work/DeepForagers/plans/immediate/high_priority.md))*: **Horizontal Bottom-Phase Foraging ("Wiggle Dive") & Prey-Tailored Hunt Pacing** right after Tier 4 Item 12 finishes.
3. **Phase 5 — New Rare Ocean Episodes, Remaining Bio-Physics & Live Voice**:
   - **Episodes 3–4**: **Humpback Whale Bubble-Net Feeding** and **The Great Diel Vertical Migration**.
   - **Remaining Bio-Physics Polish (Ideas B, D)**: Boyle's Law Bubble Sizing and Thermocline Shimmer.
   - **Idea 4 (AI Voice Upgrade)**: **Two-Way Voice Chat with Gemini Marine Guide (`gemini-3.8-live`)**.
