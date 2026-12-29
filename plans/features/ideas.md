# DeepForagers — Product Features & Infrastructure Backlog

This document tracks curated **product feature** and **product infrastructure** ideas for DeepForagers, with particular focus on increasing depth, retention, reliability, and polish across the **32 existing experiences** (`8` Foraging Heroes + `24` Deep-Sea Stories).

> **Status Taxonomy:** `Backlog` (curated idea, awaiting `/ideate` spec) · `Exploring` (`EXPLORATION.md` or `DESIGN.md` in progress) · `Approved` (spec signed off, ready to `/build`) · `Low Priority` (valid idea, deferred) · `Parked` (decided not to pursue for now) · `Implemented` (shipped in [shipped/](./shipped/))

*Shipped feature specs live in [shipped/](./shipped/). Abandoned feature specs live in [abandoned/](./abandoned/) (e.g., [idea-12-compare-divers-lab](./abandoned/idea-12-compare-divers-lab/DESIGN.md)). Episode and Hero Diver ideas live separately in [plans/episodes/ideas.md](../episodes/ideas.md).*

---

## In Flight

_None._

---

## 1. Product Features (More Value from the Existing 32 Experiences)

### 1. Ocean Field Passport & Species Collection · `[Implemented]`
- **Status**: Shipped in [passport-full-rollout](./shipped/passport-full-rollout/DESIGN.md) (`2026-12-18`).
- **Goal**: Turn 32 standalone dives into a connected ocean exploration loop that rewards re-visiting and completing experiences.
- **What**:
  - Persistent local **Field Journal / Passport** (building on local storage / `ts/chatHistoryStore.ts`) showing `%` of the 32 expeditions completed.
  - A **species sticker-book grid** collecting the wildlife targets spotted via `#fact-popup` across episodes.
  - **Cross-episode ecosystem links** (e.g., *Emperor Penguin* ↔ *Antarctic Orca* ↔ *Brinicle*) so finishing one dive naturally surfaces neighboring expeditions.

### 2. Interactive Depth-Column Explorer · `[Approved]`
- **Status**: Spec `Implementation Ready` in [depth-column-explorer](./depth-column-explorer/DESIGN.md) (`2026-12-19`).
- **Goal**: Turn existing telemetry in `ts/divers.ts` and `ts/episodeData.ts` into a visual "aha" comparison without inventing new episodes.
- **What**:
  - A lightweight **Ocean Depth Column** (`0 m` → `>2,388 m`) on the Atlas showing how all 8 Hero Divers and 24 Deep-Sea Stories stack up vertically by zone, max depth, and dive duration.
  - *(Note: Keep distinct from the abandoned [idea-12-compare-divers-lab](./abandoned/idea-12-compare-divers-lab/DESIGN.md); focus on visual depth-column context rather than a heavy physiology lab.)*

### 3. Kame's Mini Field Missions (Active Discovery) · `[Approved]`
- **Status**: Renamed to **Kame Challenges**; spec `Implementation Ready` in [kame-challenges](./kame-challenges/DESIGN.md) (`2026-12-19`).
- **Goal**: Turn passive episode watching into active curiosity using existing UI mechanics (`#fact-popup`, X-Ray `X`, and Kame Q&A).
- **What**:
  - 2–3 optional, per-episode micro-prompts from Kame (e.g., *"Spot the cleaner wrasse"*, *"Toggle X-Ray during the lunge"*, *"Ask Kame one question"*).
  - Lightweight progress feedback without modifying any episode animation choreography.

### 4. Documentary Subtitles / Live Captions & Classroom/Kiosk Mode · `[Implemented]`
- **Status**: Shipped in [live-captions](./shipped/live-captions/DESIGN.md) (`2026-12-22`). Legacy `?kiosk=1` / auto-screensaver pairing dropped since `quick-tour` retired the auto-idle screensaver.
- **Goal**: Make narrated episodes accessible on muted devices, in noisy classrooms, and in museum/exhibit settings.
- **What**:
  - Synced **caption strip toggle** driven by `ts/narrator.ts` audio/script timing.
  - Clean **Kiosk Mode** flag (`?kiosk=1`) that pairs with `ts/screensaver.ts` and auto-resets idle sessions back to the Ocean Reel.

### 5. Sub-Chapter Replay & Paused Deep-Links (`?replay=slow`, `?paused=1`) · `[Low Priority]`
- **Status**: Core deep-linking (`chapter=1..4`, `xray`, `hud`, `commentary`, `audio`, `speed`, live `replaceState`, and `Share Episode`) shipped via [expressive-routes](./shipped/expressive-routes/DESIGN.md) on `2026-12-20`.
- **Deferred delta**: Only if a clear need arises (e.g., teachers/parents asking to share an exact frozen moment or jump straight into a high-speed strike's slow-mo replay Beat C), add optional `?replay=slow` / sub-chapter beat targeting and/or `?paused=1` to `ts/routing.ts`.

### 6. Ocean Physics Lenses (Light, Pressure & Sound Overlays) · `[Backlog]`
- **Goal**: Let kids flip on real marine physics overlays alongside X-Ray (`X`) during *any* dive to see why the deep ocean works the way it does.
- **What**:
  - **Wavelength / Light Lens:** Beer-Lambert absorption (red vanishes by ~10 m, orange ~20 m, yellow ~30 m, blue lingers past 200 m — explaining deep-sea red camouflage).
  - **Pressure Lens:** Live Boyle's Law visual (`P = 1 + depth/10` atm, `V ∝ 1/P`) showing a reference air pocket/lung compressing with depth.
- **Caveat / Sparring Note**: Start with **one** lens (Wavelength/Light is sharpest) to avoid competing with X-Ray `X` or cluttering the HUD; label clearly as an idealized open-ocean model (real water clarity varies sharply between coast and open sea).

### 7. Living Food-Web & Energy-Flow Map (Sunlit vs. Chemosynthetic Ocean) · `[Backlog]`
- **Goal**: Connect the 32 standalone experiences into one living energy system contrasting sunlight-driven chains with zero-sunlight chemosynthesis.
- **What**:
  - Curated **3–5 node trophic pathways** (e.g., *phytoplankton → sardines → Sailfish/Bluefin → Whale Fall* vs. *Hydrothermal Vents* chemosynthesis).
  - Interactive **energy-transfer calculator** (e.g., how much krill powers one Blue Whale lunge).
- **Caveat / Sparring Note**: Avoid presenting the textbook "10% rule" as a hard law (marine efficiencies vary roughly ~5–20% with omnivory and life-stage shifts); show curated pathways rather than a tangled 32-node spiderweb on mobile (`390×844`).

### 8. Hydrophone & Ocean Acoustics Lab (Frequency-Shifted Listening) · `[Backlog]`
- **Goal**: Open the invisible acoustic world of the ocean — infrasound (baleen whales, ~10–40 Hz), human hearing (20 Hz–20 kHz), and ultrasonic echolocation (toothed whales, 40–130 kHz).
- **What**:
  - Interactive frequency slider + spectrogram with an explicit **"What Humans Hear" vs. "Pitch-Shifted for Humans"** toggle.
- **Caveat / Sparring Note**: Science-integrity risk — `EPISODE_SOUNDSCAPE` uses stylized Web Audio synths, *not* real NOAA/MBARI field recordings. Either source public-domain hydrophone clips or explicitly label interactive waves as a *"simplified frequency model."*

### 9. "Mystery Dive" — Kame's Ocean Forensics Game · `[Backlog]`
- **Goal**: Turn adaptations and ocean physics into a high-replayability clue-by-clue deduction game launched from the Atlas.
- **What**:
  - Kame hides the animal/phenomenon and reveals one biological/physical clue at a time (depth, heart rate, silhouette, X-Ray skeleton peek); fewer clues = higher score.
- **Caveat / Sparring Note**: Gate/scope the pool to **watched experiences** (or a starter pool) so new visitors aren't guessing blindly, and keep its Atlas entry distinct from in-episode `Kame Challenges`.

### 10. Living Ocean Currents & Upwelling Globe Layer · `[Backlog]`
- **Goal**: Turn the Atlas from a map of pins into a planetary engine showing *why* each creature lives where it does.
- **What**:
  - Animated current-stream and **upwelling** layer on the Atlas globe (e.g., why cold-water Galápagos Marine Iguanas and Humboldt Squid thrive near the equator).
- **Caveat / Sparring Note**: Keep it strictly to **one** physical layer (major currents + upwelling) — resist bundling acidification/OMZ/conveyor into a heavy slideshow. Stay honest about simplified seasonal/ENSO shifts (e.g., El Niño).

### 11. Google Sign-In for the Family Account · `[Exploring]`
- **Status**: Parked draft in [google-sign-in](./google-sign-in/DESIGN.md) (`2026-12-21`), to resume after the current tasks. Phase 1 has no blocking open questions, but the spec is not approved.
- **Goal**: A grown-up signs in once with Google to unlock Kame's Gemini features for the family, replacing the `7 × 8` math gate.
- **What**:
  - Phase 1: Google sign-in, family account, sessions, daily Gemini cap, account deletion (SQLite on a paid Render disk).
  - Later: nickname profiles with chats synced across devices, then Apple sign-in.
- **Caveat / Sparring Note**: Any Google account can sign in and use Gemini on the project's key, limited only by the per-family cap.

### 12. Splash Words for Stories Without Any · `[Backlog]`
- **Goal**: Give dramatic moments a brief `Chewy` splash cue in the seven stories that currently showed none in a single passive playthrough (no taps): **Brinicle**, **Bubble Net**, **Vertical Migration (`dvm`)**, **Hydrothermal Vents**, **Manta**, **Orca**, and **Whale Fall**.
- **Caveat / Sparring Note**: A splash word should mark a real dramatic beat, not filler. **Orca** and **Bubble Net** clearly have one; **Whale Fall** may be better left quiet and contemplative.

---

## 2. Product Infrastructure (Speed, Reliability & Safe Iteration)

### 1. Monolith Split & Render Chrome Deduplication · `[Backlog]`
- **Goal**: Reduce bug surface and cut agent/human context cost when touching shared UI across all 32 experiences.
- **What**:
  - Complete the queued architectural cleanups in [plans/fixes/shipped/split-hotties](../fixes/shipped/split-hotties/) (shipped 2026-12-18) and [plans/fixes/dedupe-render-chrome](../fixes/dedupe-render-chrome/).

### 2. Viewport & Collision Regression Assertions in `test:ui` · `[Backlog]`
- **Goal**: Catch clipped buttons, overlapping text, and mobile layout breaks automatically across all 32 experiences.
- **What**:
  - Deterministic Playwright bounding-box assertions across desktop and mobile (`390×844`) verifying `#fact-popup`, X-Ray pills, and Atlas cards have zero text/button overlap and zero horizontal overflow.

### 3. Asset, Audio & PWA Prefetch Budget Gate · `[Backlog]`
- **Goal**: Keep mobile load times fast and prevent audio stalls across 32 narrated experiences (`audio/narration/`, 2.5D sprites, `ts/sw.ts`).
- **What**:
  - Automated build/test check enforcing sprite and narration audio size budgets and verifying narration asset/metadata parity.
  - Smart prefetching of only the active/next chapter's audio so network requests don't compete with initial canvas startup.

### 4. Privacy-Safe Client/API Health & Perf Diagnostics · `[Backlog]`
- **Goal**: Surface silent real-device failures in Gemini/voice calls and 60 Hz canvas rendering.
- **What**:
  - Structured `/api/health` metrics and lightweight local diagnostics for Gemini text/voice error rates and latency (`ts/chatClient.ts`, `ts/liveVoiceClient.ts`), paired with `#app`'s existing `data-raf-smooth-pct` frame-rate telemetry.

### 5. Cross-Episode Invariant Test Suite · `[Backlog]`
- **Goal**: Ensure shared UI or platform refactors never silently break 1 of the 32 experiences.
- **What**:
  - Extend the `tests/soundscape.test.ts` / `tests/standards-sync.test.ts` pattern to validate all 32 experiences in one fast `npm test` pass (route uniqueness, compact card copy-length bounds, narration headroom, and Kame starter-chip completeness).
