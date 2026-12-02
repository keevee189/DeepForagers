# DeepForagers — Episode Platform, Navigation, Story Archive & Gemini UX Spec

> **Status:** Active Project Standard  
> **Scope:** All Rare Ocean Episodes (`ts/episodes.ts`, `ts/simEngine.ts`, `ts/app.ts`, `ts/ui/controllers.ts`, `ts/chatContext.ts`, `ts/atlasMap.ts`) and Hero Diver expeditions.  
> **Reference Implementation:** Bull Sperm Whale Hero Dive & Episode 19 (`hammerhead_breath_hold`).  
> **Companion Specs:** [x-ray-spec.md](./x-ray-spec.md) · [canvas-callouts-spec.md](./canvas-callouts-spec.md) · [episode-pacing-and-continuity-spec.md](./episode-pacing-and-continuity-spec.md) · [high-speed-replay-spec.md](./high-speed-replay-spec.md)

---

## 1. Mandatory Platform & UX Requirements (Every Episode)

### 1.1 Bottom Chapter Progress Meter (`#episode-progress-rail`)
- Every episode MUST render the continuous bottom progress rail (`computeEpisodeProgress(ep)` in `ts/episodes.ts`, synced by `ts/ui/controllers.ts`), displaying live `0 → 100%` completion and **3 chapter tick markers** (`chapterTicksPct`) aligned to `EPISODE_CATALOG[id].chapterBoundariesSec`.
- The 4-step bottom phase stepper MUST display all 4 chapter titles (`EPISODE_CATALOG[id].chapters`), highlight the active chapter, mark completed chapters, and support **deterministic chapter-jumping** via click or keys `1`–`4` (`seekEpisodeToChapter`).

### 1.2 Completion Triple Chime (`playCompleteTripleChime`)
- Every episode MUST transition cleanly to `state.phase = 'COMPLETE'` and emit `{ kind: 'experience_complete' }` **once** on the `!wasCompleted && ep.completed` edge (never repeatedly on subsequent frames, so `completeChimeQuietSec` is never reset).
- Once `stepCompleteChimeWait` observes `2.0 s` of continuous quiet (no active voiceover, spotlights, popups, or sonar waves), the app MUST play `audio.playCompleteTripleChime()` and reveal the Expedition Complete summary modal (when no other overlay is open).

### 1.3 Expedition Atlas Geo-Location Pin (`EPISODE_CATALOG[id].location`)
- Every episode MUST define a real-world `GeoLocation` (`name`, `region`, `lat`, `lon`, `targetZoom`, `whyHere`) corresponding to the primary geographic location where the featured marine behavior is observed in nature.
- The pin MUST be registered in `EPISODE_CATALOG[id].location` and `ts/atlasMap.ts` with valid cluster membership / standalone pin parity in `tests/simulation.test.ts` and fly-to globe support (`flyGeoGlobeTo`).

### 1.4 Bottom Story Dock & Clickable Story Archive → Gemini Debrief
- Every chapter's narration text and live beat updates MUST display in the bottom Story Dock (`hud.setStory(...)`).
- Whenever a new story beat replaces the current one (excluding transient spotlight restores and duplicate adjacent beats), the previous beat MUST be archived into the warm-gold Story Archive counter box (`#btn-story-archive` / `storyArchive`) at the bottom-right of the Story Dock with the ghost-pill glide animation.
- Clicking `#btn-story-archive` MUST open the Dive Story Log inside the Gemini drawer (`openStoryLogDrawer`), passing the full chronological `storyLog` as the default conversation context to `buildSystemInstruction(snapshot, storyLog)` and `/api/chat`.

### 1.5 Gemini Sidekick Experience Enabled by Default
- Every episode MUST be registered in `VALID_EPISODE_KINDS` (`ts/chatContext.ts`), provide episode-aware `buildSystemInstruction()` context (title, active chapter, depth, zone, and `storyLog`), and define **3 tailored starter chips** in `getStarterChips()` for both the `scene` snapshot and any clickable `episode_feature` / `creature` snapshots.

### 1.6 Top-Bar Controls & Keyboard Parity
- Every episode MUST support `Space` (Pause/Play), `R` (Live Replay), `X` (Radiographic X-Ray toggle), `1`–`4` (Chapter Jumper), `1× / 1.5× / 2×` playback speed, and `E` (Episode cycling), plus live Mission HUD telemetry (`getEpisodeTelemetry()`).

### 1.7 Expedition Complete Summary Modal
- Every episode MUST populate `sumPrey`, depth range, and `sumSpotted` (`location.region`) cleanly in the Expedition Complete summary modal on completion.

### 1.8 Chapter-Synced Spotlights (`12` per episode)
- Every episode MUST define `EPISODE_SPOTLIGHT_KEYS_BY_EPISODE[id]` and `EPISODE_SPOTLIGHT_CUES` (`3` cues per chapter), with `resolveEpisodeFeatureWorldPos()` returning finite, visible world coordinates for every key.

### 1.9 Clickable Interactive Targets, Fact Cards & Mini-Portraits
- Every episode MUST define `3–4` distinct hit-tested canvas targets (`EpisodeFeatureId` in `ts/types.ts`, hit-tested in `ts/renderer.ts`) with `EPISODE_SUB_FEATURE_FACTS` entries, mini-portrait rendering, and **"Ask Gemini…"** integration.
