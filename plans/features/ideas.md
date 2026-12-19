# DeepForagers — Product Features & Infrastructure Backlog

This document tracks curated **product feature** and **product infrastructure** ideas for DeepForagers, with particular focus on increasing depth, retention, reliability, and polish across the **32 existing experiences** (`8` Foraging Heroes + `24` Deep-Sea Stories).

> **Status Taxonomy:** `Backlog` (curated idea, awaiting `/ideate` spec) · `Exploring` (`EXPLORATION.md` or `DESIGN.md` in progress) · `Approved` (spec signed off, ready to `/build`) · `Low Priority` (valid idea, deferred) · `Parked` (decided not to pursue for now) · `Implemented` (shipped in [shipped/](./shipped/))

*Shipped feature specs live in [shipped/](./shipped/). Abandoned feature specs live in [abandoned/](./abandoned/) (e.g., [idea-12-compare-divers-lab](./abandoned/idea-12-compare-divers-lab/DESIGN.md)). Episode and Hero Diver ideas live separately in [plans/episodes/ideas.md](../episodes/ideas.md).*

---

## In Flight

_None._

---

## 1. Product Features (More Value from the Existing 32 Experiences)

### 1. Ocean Field Passport & Species Collection · `[Backlog]`
- **Goal**: Turn 32 standalone dives into a connected ocean exploration loop that rewards re-visiting and completing experiences.
- **What**:
  - Persistent local **Field Journal / Passport** (building on local storage / `ts/chatHistoryStore.ts`) showing `%` of the 32 expeditions completed.
  - A **species sticker-book grid** collecting the wildlife targets spotted via `#fact-popup` across episodes.
  - **Cross-episode ecosystem links** (e.g., *Emperor Penguin* ↔ *Antarctic Orca* ↔ *Brinicle*) so finishing one dive naturally surfaces neighboring expeditions.

### 2. Interactive Depth-Column Explorer · `[Backlog]`
- **Goal**: Turn existing telemetry in `ts/divers.ts` and `ts/episodeData.ts` into a visual "aha" comparison without inventing new episodes.
- **What**:
  - A lightweight **Ocean Depth Column** (`0 m` → `>2,388 m`) on the Atlas showing how all 8 Hero Divers and 24 Deep-Sea Stories stack up vertically by zone, max depth, and dive duration.
  - *(Note: Keep distinct from the abandoned [idea-12-compare-divers-lab](./abandoned/idea-12-compare-divers-lab/DESIGN.md); focus on visual depth-column context rather than a heavy physiology lab.)*

### 3. Kame's Mini Field Missions (Active Discovery) · `[Backlog]`
- **Goal**: Turn passive episode watching into active curiosity using existing UI mechanics (`#fact-popup`, X-Ray `X`, and Kame Q&A).
- **What**:
  - 2–3 optional, per-episode micro-prompts from Kame (e.g., *"Spot the cleaner wrasse"*, *"Toggle X-Ray during the lunge"*, *"Ask Kame one question"*).
  - Lightweight progress feedback without modifying any episode animation choreography.

### 4. Documentary Subtitles / Live Captions & Classroom/Kiosk Mode · `[Backlog]`
- **Goal**: Make narrated episodes accessible on muted devices, in noisy classrooms, and in museum/exhibit settings.
- **What**:
  - Synced **caption strip toggle** driven by `ts/narrator.ts` audio/script timing.
  - Clean **Kiosk Mode** flag (`?kiosk=1`) that pairs with `ts/screensaver.ts` and auto-resets idle sessions back to the Ocean Reel.

### 5. Deep-Linkable Chapters & View States · `[Backlog]`
- **Goal**: Let teachers, parents, and shares link straight to a specific climax beat or inspection mode.
- **What**:
  - Extend `ts/routing.ts` experience routes with optional query parameters such as `?chapter=3&xray=1` (e.g., jumping directly to a high-speed strike replay).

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
