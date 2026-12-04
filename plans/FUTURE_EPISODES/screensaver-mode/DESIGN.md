# Platform Feature: Screensaver Mode — "Ocean Reel"

> **How to use this template:** Copy to `plans/FUTURE_EPISODES/<slug>/DESIGN.md` at the start of Stage 1a. This file is the **single source of truth** for the feature: Stage 2 implements exactly what it specifies, verification checks against it, and archival requires it to be complete. Fill each Part only during its own sub-step (see `AGENTS.md`); leave later Parts as `_Pending (1b)_` / `_Pending (1c)_`.
>
> **Links:** Standard links below resolve from `plans/FUTURE_EPISODES/<slug>/DESIGN.md` (where copies live), not from this template file.
>
> **Standards mirror rule:** Part C §11 repeats the checklists of every file in `rules/standards/`. The standard files are authoritative: if a standard is added or changed, update this template in the same change. If a mirror line and its standard disagree, the standard wins.

## Status & Sign-Off Log

| Gate | Status | Signed off by / date | User's words | Notes |
| :--- | :--- | :--- | :--- | :--- |
| 1a — Concept & Science | Approved | User / 2026-12-04 | "Concept approved" | Saved `storyboard.svg` |
| 1b — Storyboard Preview | Approved | User / 2026-12-04 | "Storyboard approved" | Commit: `c8db70d` (`preview.html`) |
| 1c — Production Spec (Phase 1 complete) | Approved | User / 2026-12-04 | "spec approved!" | Phase 1 locked |
| Stage 2 — Implemented (Phase 2) | Pending | | | Commit / branch: |
| Archival | Pending | | | |

- **Slug:** `screensaver-mode` · **Branch:** `20261204_screensaver_animations`
- **Files in this folder:** `DESIGN.md` · `storyboard.svg` (after 1a) · `preview.html` (after 1b)

## Decision Log
Read this first when resuming. One line per decision. A logged decision is reopened only if the user reopens it, or if new evidence (e.g., an adversarial verdict) contradicts it — then flag it to the user; never change it silently.

| Date | Gate | Decision | Rejected alternatives | Why |
| :--- | :--- | :--- | :--- | :--- |
| 2026-12-04 | 1a | Shuffle 10 of the 20 Rare Ocean Episodes, each playing a curated 7–9 s highlight window | Random timestamps; including 5 Hero Divers | Random timestamps often hit slow intros/holds; curated windows guarantee signature spectacle while shuffled order keeps every reel fresh |
| 2026-12-04 | 1a | Mix natural view with curated X-Ray on 4–5 anatomy-star clips (Barreleye, Mantis Shrimp, Electric Ray, Swordfish) | Natural-only; manual X-Ray toggle only | Showcases DeepForagers' signature Radiographic X-Ray language automatically in the reel |
| 2026-12-04 | 1a | `V` hotkey starts screensaver everywhere; `Esc` exits to Atlas World View | `S` landing-only; `Shift+S` | `S` is already Speed (`1×/2×/4×`) during dives; `V` is conflict-free across the whole app |
| 2026-12-04 | 1a | Mute narration, keep gentle `EPISODE_SOUNDSCAPE` bed + SFX, 0.6 s fade-to-deep-blue transitions, minimal corner pill (`Now playing + Open Episode + Esc to exit`) | Silent reel; zero HUD pill | Ambient ocean audio + minimal corner pill makes the reel feel like a living museum exhibit and lets viewers jump straight into any episode |
| 2026-12-04 | 1c (reopened) | Auto-trigger screensaver after `60 s` of inactivity on the landing page (silent if `AudioContext` is locked; suppressed when overlays are open or tab is hidden); keep intentional `Esc`/pill exit | Mouse-move exit; no idle trigger | True desktop/kiosk screensaver behavior without accidental trackpad-bump exits or browser autoplay errors |

---

# Part A — Concept & Science (Stage 1a)

## 1. Hook & Logline
- **Feature hook (1–2 sentences):** One click, pressing `V`, or `60 s` of idle time on the landing page turns the Expedition Atlas into a living ocean aquarium—shuffling 10 of the 19 Rare Ocean Episodes and playing their most breathtaking 7–9 second natural and X-Ray moments in a continuous loop with ambient habitat sound.
- **Logline:** Press `V`, click Screensaver, or leave the Atlas idle for 60 s to turn DeepForagers into a looping 10-clip ocean highlight reel—and jump into any episode with one click.
- **Scope & timing:** All 19 shipped Rare Ocean Episodes (`0–4,000 m` across sunlit, twilight, and abyssal zones) · 10 shuffled clips × `7–9 s` + `0.6 s` deep-blue crossfades (`~80–90 s` per shuffled loop, repeating endlessly until exited).

## 2. Four-State Progression Outline (Storyboard Frames)
*(Adapted for a platform/UX feature: the 4 frames show the end-to-end user journey.)*

| Frame | Title | What happens on screen | What the user experiences | Signature visual |
| :--- | :--- | :--- | :--- | :--- |
| 1 | Launch from Atlas Toolbar (or 60 s Idle) | In `.atlas-toolbar`, a distinct `✦ Screensaver` pill sits to the left of the `Atlas \| All 25` segmented toggle; pressing `V`, clicking it, or leaving the landing page idle for `60 s` launches the reel. | Instant, zero-friction entry (or automatic desktop-style attract mode) without disturbing Atlas cluster state. | Landing toolbar with `✦ Screensaver` pill highlighted left of `Atlas \| All 25`. |
| 2 | Natural Highlight Clip + Corner Pill | Heavy dive HUD (Story Dock, telemetry, spotlights, Gemini FAB) stays hidden; a curated sunlit/pelagic highlight (e.g., Sailfish Ch 3 slash or Humpback bubble net) plays with gentle `EPISODE_SOUNDSCAPE` audio. | Uncluttered living-ocean spectacle; a translucent bottom-left corner pill shows `"Now playing: <Title>"`, `[Open Episode]`, and `Esc to exit`. | Full-bleed sunlit ocean scene with clean minimal corner pill. |
| 3 | Deep-Blue Crossfade → X-Ray Highlight | A `0.6 s` fade-to-deep-blue (`#040c18`) + soundscape dip smoothly bridges habitats into an X-Ray anatomy-star clip (e.g., Barreleye rotating eyes or Mantis Shrimp saddle spring) in Radiographic Glass X-Ray. | Seamless depth/biome transitions with zero visual snap, showcasing DeepForagers' signature X-Ray craft. | `0.6 s` deep-blue crossfade into glowing cyan-glass X-Ray barreleye/mantis shrimp. |
| 4 | Jump In or `Esc` to World View | Clicking `[Open Episode]` launches that episode cleanly from Chapter 1 with full HUD/narration; pressing `Esc` (or clicking exit) stops the reel, resets audio/X-Ray, and returns to Atlas **World View**. | Zero state contamination: no fake completions, no history spam, and deterministic return to World View. | Clean return to Equal-Earth World View (or full episode launch). |

## 3. Differentiation
Closest existing features (1–3): **Cinema Mode (`H`)**, **Expedition Atlas Landing View**, **Episode Chapter Stepper (`1–4`)**.

| Dimension | Screensaver Mode (`V`) | Cinema Mode (`H`) | Expedition Atlas Landing |
| :--- | :--- | :--- | :--- |
| Core behavior / purpose | Autonomous, looping 10-clip highlight reel across 10 shuffled episodes | Hides HUD chrome during a single active dive/episode | Interactive Equal-Earth map & `All 25` catalog for choosing an expedition |
| Habitat & depth band | Spans all 20 episodes (`0–4,000 m`, sunlit → abyssal) with crossfades | Single episode/diver currently loaded | Static world map overview + hover preview cards |
| X-Ray story | Auto-enables Radiographic X-Ray on 4–5 curated anatomy-star clips | Preserves user's manual `X` toggle | N/A (map markers only) |
| Signature on-screen moment | Continuous `7–9 s` action highlights + `0.6 s` deep-blue crossfade + minimal corner pill | Full HUD-less single dive | Zoomable polar/tropical habitat clusters |
| Audio & state side-effects | Narration muted; gentle `EPISODE_SOUNDSCAPE` bed/SFX; zero completion/history/log side-effects | Normal narration & completion tracking | Silent map UI |

**Verdict:** Clearly distinct—Screensaver Mode is an autonomous multi-episode attract/exhibit loop launched from the landing toolbar, whereas Cinema Mode only hides chrome inside one manually launched dive.

## 4. Science Claims Table
*Screensaver Mode introduces no new biological claims of its own; every animal, depth, and physics rendering inside a clip comes directly from the 20 shipped Rare Ocean Episodes (each governed by its own verified Science Claims Table). The table below audits the feature's own UI/copy claims:*

| # | Claim | Where used | Source (author, year, venue / URL) | Confidence (H/M/L) | Adversarial verdict (Holds / Weakened / Refuted) | Decision (Use / Hedge / Cut) | Approved wording |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| C1 | DeepForagers includes 19 shipped Rare Ocean Episodes, and Screensaver Mode shuffles 10 of them per loop | Tooltip, `DESIGN.md`, corner pill | Codebase ground truth: `EPISODE_CATALOG` in `ts/episodes.ts` (19 `RareEpisodeId` entries) | H | Holds (verified in repo) | Use | `10-episode Ocean Reel` |
| C2 | Every species visual, X-Ray organ, and ambient habitat soundscape matches its shipped episode's verified science | All 10 clips | Inherited 1:1 from each shipped episode's `DESIGN.md` Science Claims Table & `ts/soundscape.ts` | H | Holds (pure `createEpisodeTripState` + `EPISODE_SOUNDSCAPE`) | Use | *(No extra telemetry/callouts added by Screensaver Mode)* |

- **Adversarial check record:** Verified on 2026-12-04 against `ts/data.ts`, `ts/app.ts`, and `ts/soundscape.ts`. Note: `All 25` on the landing toggle counts `20` Rare Ocean Episodes + `5` Hero Divers; Screensaver Mode draws from the `20` Rare Ocean Episodes, so copy must not say "all 25 episodes".

## 5. Storyboard Thumbnails
- Inline SVG strip iterated in chat; the signed-off version will be saved as [`storyboard.svg`](./storyboard.svg).
- Palette: Deep-ocean `#040c18`, Atlas navy `#0b1829`, cyan accent `#38bdf8`, X-Ray glass `#8ae8ff`, warm pill `#f5b942`.
- Composition notes:
  - Frame 1: Landing `.atlas-toolbar` with `✦ Screensaver (V)` pill left of `Atlas | All 25`.
  - Frame 2: Sunlit episode highlight (Sailfish/Sardine ball) with HUD hidden and minimal bottom-left corner pill.
  - Frame 3: `0.6 s` deep-blue crossfade into glowing cyan Radiographic X-Ray clip (Barreleye / Mantis Shrimp).
  - Frame 4: `Esc` → clean return to Atlas World View (or `[Open Episode]` → full episode).

## 6. Open Questions
*(All Stage 1a questions resolved in interactive Q&A on 2026-12-04; clip-by-clip `startSec` / `durationSec` / `xray` table will be authored in Stage 1c.)*

---

# Part B — Storyboard Preview (Stage 1b)

## 7. Preview Notes
- [`preview.html`](./preview.html) — started from `plans/FUTURE_EPISODES/preview-base.html`; keys `1–4` frames, `D` depth zone (`sunlit` / `twilight` / `abyssal`), `X` X-Ray, `Z` exclusion-zone overlay, `M` mobile frame (`390×844`).
- **What it demonstrates:**
  - Frame 1: `.atlas-toolbar` with the `✦ Screensaver (V)` pill spaced cleanly to the left of `Atlas | All 25`.
  - Frame 2: Natural sunlit highlight with dive HUD hidden and the minimal bottom-left corner pill (`Now playing + [Open Episode] + Esc to exit`).
  - Frame 3: `0.6 s` deep-blue crossfade into a curated X-Ray clip (X-Ray pills clamped clear of the corner pill obstacle).
  - Frame 4: Clean `Esc → World View` return with zero state leakage.
- **What it intentionally omits:** Full per-episode simulation stepping, Web Audio `EPISODE_SOUNDSCAPE` crossfades, and live DOM routing.

---

# Part C — Production Spec (Stage 1c, the Stage 2 contract)

## 8. Architecture & Curated Highlight Registry (`SCREENSAVER_CLIPS`)

### 8.1 Core Types & Pure Helpers (`ts/screensaver.ts`)
- **`ScreensaverClipSpec`:**
  ```ts
  export interface ScreensaverClipSpec {
    readonly episodeId: RareEpisodeId;
    readonly startSec: number;      // elapsed seconds to fast-step to
    readonly durationSec: number;   // 7–9 s highlight window
    readonly xray: boolean;         // true for curated anatomy-star clips
    readonly label: string;         // short highlight tag for corner pill / debug
  }
  ```
- **`SCREENSAVER_CLIPS: Record<RareEpisodeId, ScreensaverClipSpec>`** — typed against `RareEpisodeId` (`ts/types.ts`) so TypeScript enforces 100% coverage whenever a new episode is added.
- **`buildScreensaverPlaylist(rng, count = 10): ScreensaverClipSpec[]`** — Fisher–Yates shuffles all `Object.values(SCREENSAVER_CLIPS)` and slices `count` (`10`) entries per loop; reshuffles at the end of each 10-clip cycle without repeating the last clip first.
- **`seekEpisodeToSec(state, episodeId, targetSec, env, runtime)`** (in `ts/simEngine.ts`, generalizing `seekEpisodeToChapter` at `L5407`): creates a fresh `createEpisodeTripState(episodeId, ...)` with `xrayMode: clip.xray`, resets `SimRuntime`, fast-steps `stepSimulation(state, 0.25, env, runtime)` up to `targetSec`, clears `state.popups` and `state.activeSpotlight`, and snaps `state.cameraDepth`.

### 8.2 Curated 19-Episode Highlight Table
| # | `RareEpisodeId` | `startSec` | `durationSec` | `xray` | Signature moment |
| :-: | :--- | :-: | :-: | :-: | :--- |
| 1 | `brinicle` | `22` | `8` | `false` | Sinking brine icicle freezing sea stars |
| 2 | `hydrothermal` | `21` | `8` | `false` | 380 °C black smoker plume & vent shrimp |
| 3 | `whalefall` | `26` | `8` | `false` | Deep-sea scavengers on abyssal whale fall |
| 4 | `dvm` | `24` | `8` | `false` | Twilight-zone vertical migration swarm |
| 5 | `bubble_net` | `52` | `8` | `false` | Humpback spiral bubble-net lunge |
| 6 | `orca_wave_wash` | `53` | `8` | `false` | Pod synchronized wave-wash off ice floe |
| 7 | `brine_pool` | `26` | `8` | `false` | Underwater brine-lake shoreline & eel |
| 8 | `barreleye_thief` | `28` | `8` | **`true`** | Rotating green tubular eyes in glass dome |
| 9 | `thresher_whip` | `42` | `9` | `false` | Overhead tail-whip & cavitation stun |
| 10 | `blue_whale_gulp` | `51` | `8` | `false` | Ventral-pleat lunge gulp through krill |
| 11 | `iguana_cold_dive` | `27` | `8` | `false` | Underwater kelp grazing in cold surge |
| 12 | `swordfish_bullet_time` | `58` | `9` | **`true`** | Heated-eye brain/orbit X-Ray hunt |
| 13 | `gannet_plunge_dive` | `56` | `8` | `false` | High-speed plunge dive into sardine ball |
| 14 | `cuttlefish_hypnosis` | `34` | `8` | `false` | Travelling chromatophore hypnosis bands |
| 15 | `mantis_shrimp_strike` | `63` | `9` | **`true`** | Saddle-spring latch & cavitation punch |
| 16 | `manta_ricochet` | `33` | `8` | `false` | Cyclone filter-feeding spiral |
| 17 | `electric_ray_battery` | `34` | `8` | **`true`** | 200 V electroplax column discharge |
| 18 | `hammerhead_breath_hold` | `61` | `8` | **`true`** | Cold-water gill vasoconstriction X-Ray |
| 19 | `sailfish_invisible_sword` | `60` | `9` | `false` | High-speed bill slash through baitball |

## 9. UI, Hotkeys & HUD Clearance Plan
- **Landing Toolbar (`index.html` `.atlas-toolbar`):** Add `<button type="button" class="atlas-screensaver-btn" id="btn-screensaver" title="Start 10-episode Ocean Reel (V)">✦ Screensaver</button>` immediately left of `.atlas-view-toggle` (`Atlas | All 25`), spaced by `10px`.
- **Shortcuts Popover (`#shortcuts-popover`):** Add `V` — `Start Ocean Reel screensaver` and document `Esc` — `Exit screensaver to World View`.
- **Active Screensaver HUD:**
  - Hide dive chrome (`#hud-top`, `#story-card`, `#btn-gemini-fab`, `.hud-left`, `.hud-right`, `#mobile-telemetry-bar`) via a `.screensaver-active` body/shell class.
  - Show `#screensaver-pill` in bottom-left (`left: 16px; bottom: 16px`, `Outfit` + `Nunito`):
    - Line 1: `Now playing: <EPISODE_CATALOG[id].shortTitle>` + `(Clip i/10)`
    - Line 2: `[Open Episode]` button + `Esc to exit` hint.
  - **Live-HUD Exclusion (`ts/render/hudLayout.ts`):** When Screensaver Mode is active, `DeepForagersApp` measures `#screensaver-pill.getBoundingClientRect()` and passes it as a `HudRect` in `hudLayout.obstacles` (with `topInset = 12`, `bottomInset = 12`) so `layoutXrayOrganPills()` pushes all X-Ray organ pills `≥ 8 px` clear of the corner pill.

## 10. Transitions, Audio & State Hygiene
- **Crossfade (`0.6 s`):** At `clipElapsed >= clip.durationSec - 0.6`, fade a full-screen `#040c18` overlay `0 → 1` over `0.3 s`, swap/seek to the next clip while opaque, then fade `1 → 0` over `0.3 s`.
- **Audio:**
  - `narrator.stop()` on entry; suppress all `narrator.speak(...)` calls while `screensaverActive === true`.
  - Keep `EPISODE_SOUNDSCAPE` bed + `stepEpisodeIncidentalSounds` running at gentle ambient gain (respecting the user's global `M` mute state), ducking smoothly during the `0.6 s` crossfade.
- **Zero State Contamination:**
  - Do **not** call `pushState` / `replaceState` for clip swaps.
  - Do **not** mark episodes completed in `localStorage`, fire completion chimes/modals, or append to the Gemini Dive Story Log.
  - **Exit paths:**
    - `Esc` (or clicking exit): clears `screensaverActive`, stops soundscape/crossfade, clears `heroInspect`, returns to `#welcome-overlay`, and calls `this.atlas.zoomToWorld()` so the user lands cleanly in **Atlas World View**.
    - `[Open Episode]`: clears `screensaverActive`, launches the currently playing `episodeId` cleanly from Chapter 1 (`_startEpisodeTrip(episodeId)` with normal HUD/narration/history).
- **Idle Auto-Trigger (`60 s` on Landing Page):**
  - `SCREENSAVER_IDLE_TIMEOUT_MS = 60_000`.
  - Runs only while `#welcome-overlay` is visible (`!this.started`), `document.visibilityState === 'visible'`, and no subsidiary overlay is open (Field Guide `#guide-overlay`, Settings popover, Shortcuts popover).
  - Any user activity (`pointermove`, `pointerdown`, `keydown`, `wheel`, `touchstart`, `scroll`) resets the `60 s` timer.
  - **Autoplay guard:** If `AudioContext` is not yet unlocked/running when the idle timer fires, start the screensaver silently (no autoplay errors); if already unlocked by prior interaction on the page, play ambient `EPISODE_SOUNDSCAPE` normally.
  - **Intentional exit:** Exiting via `Esc` or the corner pill returns to Atlas World View and restarts the `60 s` idle timer.
- **On-Paper Narration Timing:** `N/A — Screensaver Mode mutes all narration and adds zero WAV clips.`

## 11. Standards Compliance
*(Checked against `rules/standards/*.md`; boxes are ticked in Stage 2 once verified.)*

### 11.1 Radiographic X-Ray — [`x-ray-spec.md`](../../../rules/standards/x-ray-spec.md)
How the design meets it: Uses each episode's existing 5-layer Radiographic X-Ray renderer (`xrayMode: true` on the 5 curated anatomy-star clips) with `#screensaver-pill` passed as a `HudRect` obstacle to `layoutXrayOrganPills()`.
- [ ] Glass shell + cyan rim: skin fades (`1 - 0.74 * xa`) into translucent glass with `rgba(138, 232, 255, 0.78)` rim — no opaque FLIR skin.
- [ ] Articulated skeleton: skull/jaw, segmented spine, ribs, fin/limb bones present and moving with live kinematics.
- [ ] Connected organs: iconic `#ff3b5c` heart + glow wired into a vessel/aorta; lungs or gills present; species-unique organs highlighted.
- [ ] Consistent color semantics: crimson → icy blue for cold/vasoconstriction; thermal washes low-alpha (`≤ 0.28`) behind organs.
- [ ] Biological completeness: no more than 50% of the body left blank in X-Ray.
- [ ] Museum-diagram organ pills: `10.5px Nunito` dark-navy pills, colored `1px` border, dotted leaders, pinpoint dots, safe HUD margins, vertical anti-overlap.
- [ ] Natural view unaffected: X-Ray off restores the exact natural creature; nothing drawn at `xrayAlpha <= 0.02`.
- [ ] 2× Inspect Zoom: `clearHeroInspect()` runs on clip switch and exit so zoom state never leaks between clips or back to the Atlas.

### 11.2 On-Canvas Callouts — [`canvas-callouts-spec.md`](../../../rules/standards/canvas-callouts-spec.md)
How the design meets it: `#screensaver-pill` is a measured DOM obstacle (`HudRect`) fed into `layoutXrayOrganPills()` via `exclusions` / `obstacles`; no ad-hoc canvas banners are added.
- [ ] Every on-canvas message belongs to one of the 4 tiers (no ad-hoc prose banners).
- [ ] Shared helpers used: `renderLabelPills()` / `drawXrayOrganPills()`.
- [ ] Zero ad-hoc X-Ray banners or unboxed floating vitals; no Story Dock duplication; pills `≤ 32` chars.
- [ ] Bundled fonts only (`Nunito` / `Outfit`).
- [ ] Live-HUD clearance via the shared `layoutXrayOrganPills()` (`ts/render/hudLayout.ts`): pill box in `[topInset + 8, H − bottomInset − 8]`, pushed ≥ 8 px out of `#screensaver-pill`, `≥ 22 px` anti-overlap, never drawn under HUD; pills always upright.
- [ ] Tier 4 rect helper: existing episode side cards continue using `…Rect(w, h)` passed as `exclusions` (no `rightMargin` strip).
- [ ] Safe margins verified at `1280×800`, `768×1024` and `390×844` in Screensaver Mode.
- [ ] Pill-layout invariants green in `tests/simulation.test.ts`.

### 11.3 Pacing & Continuity — [`episode-pacing-and-continuity-spec.md`](../../../rules/standards/episode-pacing-and-continuity-spec.md)
How the design meets it: Adds no narration WAVs; `seekEpisodeToSec` steps `0.25 s` ticks cleanly so `state.time` ambient motion and $C^0$ continuity remain intact during each 7–9 s clip.
- [ ] Headroom: `N/A — Screensaver Mode mutes narration and adds no WAV clips`; existing `tests/narration.test.ts` remains green.
- [ ] Story clock: `EPISODE_STORY_CLOCKS` unchanged; `seekEpisodeToSec` uses `elapsed` seconds directly.
- [ ] Fluid with and without voice: completes clips cleanly with narration muted (`narratorBusy` ignored in screensaver).
- [ ] Living motion driven by `state.time`, never frozen during clips.
- [ ] $C^0$ continuity: zero position/depth/pitch/morph jumps within any clip (`tests/simulation.test.ts`).

### 11.4 High-Speed Replay — [`high-speed-replay-spec.md`](../../../rules/standards/high-speed-replay-spec.md)
Applies? `N/A — Screensaver Mode introduces no new ballistic skill or replay; clips 9, 12, 15, and 19 play the existing shipped replay/strike sequences.`

### 11.5 Platform & UX — [`episode-platform-and-ux-spec.md`](../../../rules/standards/episode-platform-and-ux-spec.md)
How the design meets it: Adds the `✦ Screensaver` toolbar button, `V` hotkey, `Esc → World View` exit, `[Open Episode]` handoff, and `?` shortcuts entry with zero completion/history side-effects.
- [ ] Toolbar button `✦ Screensaver` left of `Atlas | All 25` and `V` hotkey launch the 10-clip reel.
- [ ] `Esc` exits screensaver cleanly to Atlas World View (`atlas.zoomToWorld()`).
- [ ] `[Open Episode]` launches the active clip's episode from Chapter 1 with full HUD and narration.
- [ ] Zero state contamination (`localStorage` completions, `pushState` history, Gemini Dive Story Log untouched).
- [ ] Keyboard parity documented in `#shortcuts-popover` (`V` and `Esc`).

### 11.6 Dimensional Rendering — [`dimensional-rendering-spec.md`](../../../rules/standards/dimensional-rendering-spec.md)
How the design meets it: Renders the exact Tier A/B/C scene of each shipped episode without altering its lighting, depth gradient, or cached crowd sprites.
- [ ] All 19 clips render their shipped Tier A/B/C ocean stage cleanly at `1280×800` and `390×844`.
- [ ] `0.6 s` `#040c18` crossfade overlay cleanly separates mismatched depth zones (e.g. sunlit → abyssal).

### 11.7 Episode Soundscape — [`episode-soundscape-spec.md`](../../../rules/standards/episode-soundscape-spec.md)
How the design meets it: Reuses each episode's `EPISODE_SOUNDSCAPE` bed and `stepEpisodeIncidentalSounds` at ambient volume, ducked during the `0.6 s` crossfade, and stopped cleanly on `Esc`.
- [ ] Existing `EPISODE_SOUNDSCAPE` registry and `tests/soundscape.test.ts` remain green.
- [ ] Narration muted; ambient bed + incidental SFX respect global `M` mute toggle and duck during crossfade.
- [ ] Soundscape stops cleanly on `Esc` back to Atlas World View.

---

# Part D — Verification & Archival Record (Stage 2 → Archival Gate)
_Pending (Stage 2)_

## 12. Verification Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | |
| Live browser check (deep links, `Esc`, Back/Forward, zero console errors) | | | |
| `/audit-me plans/FUTURE_EPISODES/screensaver-mode <base-branch> <url>` | | | Clean git tree; Must-fix items resolved? |
| `/grill-this <base-branch>` | | | Clean git tree; Must-fix items resolved? |
| Shipped narration/callouts/telemetry match §4 claims table | | | |
| All §11 checkboxes ticked (or `N/A` with reason) | | | |

## 13. Post-Implementation Findings
| Finding | Source (audit / grill / user) | Resolution | Status |
| :--- | :--- | :--- | :--- |
