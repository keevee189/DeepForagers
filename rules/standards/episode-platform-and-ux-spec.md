# DeepForagers — Episode Platform, Navigation, Story Archive & Gemini UX Spec

> **Status:** Active Project Standard  
> **Scope:** All Rare Ocean Episodes (`ts/episodes.ts`, `ts/simEngine.ts`, `ts/app.ts`, `ts/ui/controllers.ts`, `ts/chatContext.ts`, `ts/atlasMap.ts`) and Hero Diver expeditions.  
> **Reference Implementation:** Bull Sperm Whale Hero Dive & Episode 19 (`hammerhead_breath_hold`).  
> **Companion Specs:** [x-ray-spec.md](./x-ray-spec.md) · [canvas-callouts-spec.md](./canvas-callouts-spec.md) · [episode-pacing-and-continuity-spec.md](./episode-pacing-and-continuity-spec.md) · [high-speed-replay-spec.md](./high-speed-replay-spec.md)

---

## 1. Mandatory Platform & UX Requirements (Every Episode)

Throughout this standard, "the screen" means `#app`, which ends above the phone's system bar (`--sys-bar`).

### 1.1 Bottom Chapter Progress Meter (`#episode-progress-rail`)
- Every episode MUST render the continuous bottom progress rail (`computeEpisodeProgress(ep)` in `ts/episodes.ts`, synced by `ts/ui/controllers.ts`), displaying live `0 → 100%` completion and **3 chapter tick markers** (`chapterTicksPct`) aligned to `EPISODE_CATALOG[id].chapterBoundariesSec`.
- The segmented **chapter circle** (`#chapter-circle`) replaces the 4-step row: a ring with `2/4` inside (blue = done, white = active, gray = remaining; works for any chapter count), large upper/lower previous/next arrow buttons (`aria-disabled` at ends so focus never drops), and chapter names from `EPISODE_CATALOG[id].chapters` shown in the yellow heading (`#story-phase`, without episode name or `CH 3/4`). When the Story Panel is hidden or on sideways phones, the circle mirrors Kame at bottom-left (`44 px` ring on sideways phones) with the transient chapter title to its right, and is registered as a HUD obstacle. Keys `1`–`4`, `[` and `]` still support direct chapter jumping (`seekEpisodeToChapter`).

### 1.2 Completion Triple Chime (`playCompleteTripleChime`)
- Every episode MUST transition cleanly to `state.phase = 'COMPLETE'` and emit `{ kind: 'experience_complete' }` **once** on the `!wasCompleted && ep.completed` edge (never repeatedly on subsequent frames, so `completeChimeQuietSec` is never reset).
- Once `stepCompleteChimeWait` observes `2.0 s` of continuous quiet (no active voiceover, spotlights, popups, or sonar waves), the app MUST play `audio.playCompleteTripleChime()` and reveal the Expedition Complete summary modal (when no other overlay is open).

### 1.3 Expedition Atlas Geo-Location Pin (`EPISODE_CATALOG[id].location`)
- Every episode MUST define a real-world `GeoLocation` (`name`, `region`, `lat`, `lon`, `targetZoom`, `whyHere`) corresponding to the primary geographic location where the featured marine behavior is observed in nature.
- The pin MUST be registered in `EPISODE_CATALOG[id].location` and `ts/atlasMap.ts` with valid cluster membership / standalone pin parity in `tests/sim-*.test.ts` and fly-to globe support (`flyGeoGlobeTo`).

### 1.4 Bottom Story Dock & Clickable Story Archive → Gemini Debrief
- Every chapter's narration text and live beat updates MUST display in the bottom Story Dock (`hud.setStory(...)`) while the **Story Panel** button (right after X-Ray in the top-right bar, shortcut `B`) is on (off by default on all screens; phones and larger screens keep their own saved choices), and MUST always be saved to the story log. With the panel off (`#app.story-panel-off`), the chapter circle sits bottom-left mirroring Kame at bottom-right (both raised ~23 px to clear the timeline bar), each chapter title shows to the right of the circle for `4 s`, and Kame pulses instead of the ghost-pill glide.
- Whenever a new story beat replaces the current one (excluding transient spotlight restores and duplicate adjacent beats), the previous beat MUST be archived into the warm-gold Story Archive counter box (`#btn-story-archive` / `storyArchive`) at the bottom-right of the Story Dock with the ghost-pill glide animation.
- Clicking `#btn-story-archive` MUST open the Dive Story Log inside the Gemini drawer (`openStoryLogDrawer`), passing the full chronological `storyLog` as the default conversation context to `buildSystemInstruction(snapshot, storyLog)` and `/api/chat`.

### 1.5 Gemini Sidekick Experience Enabled by Default
- Every episode MUST be registered in `VALID_EPISODE_KINDS` (`ts/chatContext.ts`), provide episode-aware `buildSystemInstruction()` context (title, active chapter, depth, zone, and `storyLog`), and define **3 tailored starter chips** in `getStarterChips()` for both the `scene` snapshot and any clickable `episode_feature` / `creature` snapshots.

### 1.6 Top-Bar Controls, Shrinking HUD Panels & Keyboard Parity
- Every episode MUST support `Space` (Pause/Play), `R` (Live Replay), `X` (Radiographic X-Ray toggle), `1`–`4` (Chapter Jumper), and `1× / 1.5× / 2×` playback speed, plus live Mission HUD telemetry (`getEpisodeTelemetry()`). `←` / `→` switch episodes or divers as a testing shortcut, not a required control.
- On desktop and tablet viewports (`≥ 769 px` wide and `≥ 601 px` tall; never in Ocean Reel or on phones), HUD panels (`globe`, `mission`, `depth`, `vitals`) open big on a new launch and shrink together after `5.0 s` of unpaused real time (`rawDt`). Clicking anywhere on a panel (excluding inner controls such as the globe, zoom pill, `↺`, and locomotion badge) toggles expand ↔ shrink with no visible `–` icon; a visually hidden button keeps keyboard (`Tab` + `Enter`/`Space` without toggling playback) and screen-reader access. `depth`, `mission`, and `vitals` remember manual expand in `deepforagers.hudPanels`; the globe always reopens on a new launch.
- **Mobile panel parity:** Every desktop panel (side card, left-card telemetry, or dive vitals/engine card) MUST come with a corresponding mobile panel (`ts/render/sideCards.ts` / `ts/render/divePanels.ts`) or a documented exception in `tests/side-cards-phone.test.ts`. Tappable panels use `<button>` and non-tappable visible panels expose `<div role="region" aria-label="…">` via `ts/ui/scenePanels.ts`.

### 1.7 Expedition Complete Summary Modal
- Every episode MUST populate `sumPrey`, depth range, and `sumSpotted` (`location.region`) cleanly in the Expedition Complete summary modal on completion.

### 1.8 Chapter-Synced Spotlights (`12` per episode)
- Every episode MUST define `EPISODE_SPOTLIGHT_KEYS_BY_EPISODE[id]` and `EPISODE_SPOTLIGHT_CUES` (`3` cues per chapter), with `resolveEpisodeFeatureWorldPos()` returning finite, visible world coordinates for every key. A story may limit one cue to certain screen sizes (`phonesOnly`) where fixed animal highlight names take its place on larger screens.

### 1.9 Clickable Interactive Targets, Fact Cards & Mini-Portraits
- Every episode MUST define `3–4` distinct hit-tested canvas targets (`EpisodeFeatureId` in `ts/types.ts`, hit-tested in `ts/renderer.ts`) with `EPISODE_SUB_FEATURE_FACTS` entries, mini-portrait rendering, and **"Ask Gemini…"** integration.

### 1.10 Ocean Reel Screensaver Clip (`SCREENSAVER_CLIPS[id]`)
- Every episode MUST define a curated highlight clip in `SCREENSAVER_CLIPS` (`ts/screensaver.ts`): `startSec`, `durationSec` (`7–9 s`; up to `12 s` for replay-touching clips), `xray` and an internal `label`, with the window ending before the episode finishes. The registry is typed `Record<RareEpisodeId, …>` and checked by `tests/screensaver.test.ts`, so a new episode without a clip fails the build; the reel's shuffle-bag then includes it automatically. Hero Divers likewise need a `SCREENSAVER_DIVER_CLIPS` entry.
- Pick the episode's signature moment (in the 1c spec), not its opening seconds, and turn on `xray` only when the anatomy is the star.

---

## 2. Pre-Ship Platform & UX Checklist (For `DESIGN.md` & Reviews)

Each item names how it is verified: **Code** = `check-code` and the automated tests; **UI** = `check-ui` on the live app.

- [ ] **Progress rail & chapter stepper (§1.1):** live `0 → 100%` rail with 3 chapter ticks; `#chapter-circle` (segmented ring + Previous/Next arrows, chapter name alone in the phase tag); deterministic jumping by click and `1`–`4` / `[` `]`. *Code: tests. UI: jump to each chapter.*
- [ ] **Completes once (§1.2):** `experience_complete` fires on the `!wasCompleted && ep.completed` edge only; triple chime after `2.0 s` of quiet; summary modal revealed. *Code: tests. UI: play to the end; the audio meter hears the chime once.*
- [ ] **Atlas pin (§1.3):** full `GeoLocation` (`name`, `region`, `lat`, `lon`, `targetZoom`, `whyHere`) at the real observation site, registered in `EPISODE_CATALOG` and `ts/atlasMap.ts` with cluster/standalone test parity. *Code: tests. UI: the pin appears and fly-to lands on it.*
- [ ] **Story Dock → Story Archive → Gemini Dive Story Log (§1.4):** every beat shows in the Story Dock while the Story Panel is on, and is logged either way; replaced beats archive with the ghost-pill glide; the archive opens the full chronological log in the Gemini drawer. *UI: watch beats archive; open the log and check it is complete.*
- [ ] **Gemini (§1.5):** registered in `VALID_EPISODE_KINDS`; episode-aware system instruction (title, chapter, depth, zone, `storyLog`); 3 starter chips for the scene and each clickable target. *Code. UI: chips shown for the scene and each target.*
- [ ] **Controls parity (§1.6):** `Space`, `R`, `X`, `1`–`4`, `1× / 1.5× / 2×`, and live Mission HUD telemetry. *UI: each key and its touch equivalent.*
- [ ] **Mobile panel parity (§1.6):** every desktop panel has a corresponding mobile panel (`ts/render/sideCards.ts` / `ts/render/divePanels.ts`) or a documented exception in `tests/side-cards-phone.test.ts`. *Code: tests. UI: check `390×844` and `844×390`.*
- [ ] **Summary modal (§1.7):** `sumPrey`, depth range and `sumSpotted` (`location.region`) filled in. *UI: read the modal at completion.*
- [ ] **12 chapter-synced spotlights (§1.8):** 3 cues per chapter; every key resolves to a finite, visible world position. *Code: tests. UI: each spotlight appears on screen.*
- [ ] **3–4 clickable targets (§1.9):** hit-tested targets with fact cards, mini-portraits and "Ask Gemini…". *UI: click each target.*
- [ ] **Ocean Reel clip (§1.10):** `SCREENSAVER_CLIPS[id]` set to the signature moment (`startSec`, `durationSec`, `xray`), ending before completion. *Code: tests. UI: start the reel (`V`) and watch the clip play.*
