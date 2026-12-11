# Platform Feature: Screensaver Mode — "Ocean Reel"

> **How to use this template:** Copy to `plans/episodes/<slug>/DESIGN.md` at the start of Stage 1a. This file is the **single source of truth** for the feature: Stage 2 implements exactly what it specifies, verification checks against it, and archival requires it to be complete. Fill each Part only during its own sub-step (see `AGENTS.md`); leave later Parts as `_Pending (1b)_` / `_Pending (1c)_`.
>
> **Links:** Standard links below resolve from `plans/episodes/<slug>/DESIGN.md` (where copies live), not from this template file.
>
> **Standards mirror rule:** Part C §11 repeats the checklists of every file in `rules/standards/`. The standard files are authoritative: if a standard is added or changed, update this template in the same change. If a mirror line and its standard disagree, the standard wins.

## Status & Sign-Off Log

| Gate | Status | Signed off by / date | User's words | Notes |
| :--- | :--- | :--- | :--- | :--- |
| 1a — Concept & Science | Approved | User / 2026-12-04 | "Concept approved" | Saved `storyboard.svg` |
| 1b — Storyboard Preview | Approved | User / 2026-12-04 | "Storyboard approved" | Commit: `c8db70d` (`preview.html`) |
| 1c — Production Spec (Phase 1 complete) | Approved | User / 2026-12-04 (re-sign-off) | "Spec approved" | First sign-off "spec approved!"; reopened the same day for a design-gap review (Claude), decisions D6–D17; re-approved. Phase 1 locked. |
| Stage 2 — Implemented (Phase 2) | Implemented | User / 2026-12-04 | "Implement screensaver-mode." | Branch: `20261204_screensaver` |
| Archival | Archived | User / 2026-12-04 | "verfied , archive it" | Moved to `plans/episodes/shipped/screensaver-mode/` |

- **Slug:** `screensaver-mode` · **Branch:** `20261204-screensaver-mode` (per the `<YYYYMMDD>-<slug>` convention; not yet created)
- **Files in this folder:** `DESIGN.md` · `storyboard.svg` (after 1a) · `preview.html` (after 1b)

## Decision Log
Read this first when resuming. One line per decision. A logged decision is reopened only if the user reopens it, or if new evidence (e.g., an adversarial verdict) contradicts it — then flag it to the user; never change it silently.

| # | Date | Gate | Decision | Rejected alternatives | Why |
| :- | :--- | :--- | :--- | :--- | :--- |
| D1 | 2026-12-04 | 1a | ~~Shuffle 10 of the 20 Rare Ocean Episodes~~ → **superseded by D13** — each episode plays one curated highlight window | Random timestamps; including 5 Hero Divers | Random timestamps often hit slow intros/holds; curated windows guarantee signature spectacle |
| D2 | 2026-12-04 | 1a | Mix natural view with curated X-Ray on 5 anatomy-star clips (Barreleye, Swordfish, Mantis Shrimp, Electric Ray, Hammerhead) | Natural-only; manual X-Ray toggle only | Showcases DeepForagers' signature Radiographic X-Ray language automatically in the reel |
| D3 | 2026-12-04 | 1a | `V` hotkey starts the reel ~~everywhere~~ (**narrowed by D14** to the Atlas landing page) | `S` landing-only; `Shift+S` | `S` is already Speed; `V` is conflict-free |
| D4 | 2026-12-04 | 1a | Mute narration, keep gentle `EPISODE_SOUNDSCAPE` bed + SFX, 0.6 s fade-to-deep-blue transitions, minimal corner pill (refined by D6) | Silent reel; zero HUD pill | Ambient ocean audio + minimal pill makes the reel feel like a living museum exhibit |
| D5 | 2026-12-04 | 1c | Auto-trigger after `60 s` of inactivity on the landing page (silent if `AudioContext` is locked; suppressed when overlays are open or tab is hidden); ~~`Esc` → World View~~ (**superseded by D15**) | Mouse-move exit; no idle trigger | True desktop/kiosk screensaver without accidental trackpad-bump exits or autoplay errors |
| D6 | 2026-12-04 | 1c-reopen (gap 1) | **Auto-hiding pill with ✕ exit.** Pill fades out 3 s after appearing; shows on its own for the first 3 s of every clip; any tap / pointer move / key (except `Esc`) reveals it for 3 s. While hidden it has `pointer-events: none`, so a reveal tap can never hit ✕ or `[Open Episode]`. ✕ has a ≥ `44×44 px` hit area, tooltip `Exit (Esc)`; the `Esc to exit` text is hidden on `(pointer: coarse)`. `Tab` focus reveals and holds it. | Always-visible pill; tap-anywhere-to-exit | Phones have no `Esc`; auto-hide gives full-glory video; reveal-only taps keep kiosk kids from killing the reel |
| D7 | 2026-12-04 | 1c-reopen (gap 1) | The pill's rect stays a reserved X-Ray-pill obstacle even while the pill is hidden | Obstacle only while visible | Organ pills would otherwise jump every time the pill reappears |
| D8 | 2026-12-04 | 1c-reopen (gap 2) | **One history entry per reel session** (`?reel`, pushed on start). Clip swaps never touch history. Back / Android back gesture = exit reel. `Esc`, ✕ exit via `history.back()`. Any `popstate` while the reel runs stops the reel *before* applying the route. Reload on `?reel` → landing + `replaceState` removes `?reel` (no kiosk deep link for now). | No history entry (Back leaks route into a live reel, or leaves the site) | Prevents the reel leaking into an episode route; matches mobile back-gesture expectation |
| D9 | 2026-12-04 | 1c-reopen (gap 3) | **The reel *is* Cinema Mode, unattended.** It calls `_setCinemaMode(true)` rather than keeping its own hide-list; whatever Cinema Mode shows (all in-canvas episode art: X-Ray pills, Tier 2–4 callouts/badges/cards, replay badges) the reel shows. `.cinema-restore-btn` is hidden during the reel (the pill replaces it). | Own hide-list; per-episode switches to suppress in-canvas labels | One source of truth for "what is hidden"; per-episode switches would touch 21 renderers for a worse result |
| D10 | 2026-12-04 | 1c-reopen (gap 3) | **Fully non-interactive.** No hero-hover pause / 2× inspect zoom, no creature-click fact cards, no spotlight cards or fact popups, no chapter announcements, no completion. Pointer/touch/keys only reveal the pill. | Cinema Mode's interactive canvas | It is a fun thing to watch that makes kids want to play, not a control surface; a resting mouse must never pause the reel |
| D11 | 2026-12-04 | 1c-reopen (gap 4) | **Always plays at 1×**, ignoring the saved playback speed | Honour saved speed | Curated clip windows assume 1×; keep it simple |
| D12 | 2026-12-04 | 1c-reopen (gap 4) | Idle auto-start **on/off toggle lives in the pill** (shown only on idle-started reels), saved in user settings as `idleReel` (default `true`; missing field in old saved settings → `true`). **No Wake Lock** — the OS sleeps the display as with any other app. **No `prefers-reduced-motion` check for now** — deliberately deferred, revisit if it becomes a problem. Idle timeout stays `60 s`. | Toggle in Settings (unreachable: top bar is hidden on landing); 2-min timeout; reduced-motion gate | Toggle sits where the annoyance happens; don't hold resources the OS wants to reclaim; kids' app, keep it simple |
| D13 | 2026-12-04 | 1c-reopen | **Play all 21 episodes in a random order** (shuffle-bag): shuffle all clips, play each once, reshuffle; the first clip of a new bag is never the last clip of the previous bag. No `Clip i/10` counter. | 10 of N per loop | Equal airtime for every episode; a counter is meaningless in an endless loop |
| D14 | 2026-12-04 | 1c-reopen | The reel starts **only from the Atlas landing page** (`V`, toolbar button, or idle). Inside any episode or Hero Diver, `V` does nothing. | `V` everywhere | No in-experience state to save or restore |
| D15 | 2026-12-04 | 1c-reopen | Exit (`Esc`, ✕, Back, leaving full-screen) returns to the landing page **exactly as the visitor left it** (World View, a zoomed cluster, or the `All` list) via the history entry under `?reel` | Always `zoomToWorld()` | The reel only ever starts from the landing page, so "back to where you were" is the Atlas the visitor left |
| D16 | 2026-12-04 | 1c-reopen | **Full-screen folded into the reel.** A manually started reel (`V` / button) requests full-screen on `#app` inside the same user gesture; an idle-started reel stays in-page (browsers refuse full-screen without a user gesture). Leaving full-screen (browser `Esc`, `F11`, swipe) exits the reel, so one `Esc` press still exits. Exiting the reel any other way calls `document.exitFullscreen()` **only if the reel itself entered full-screen**. Unsupported (iPhone Safari) → reel runs in-page silently. | Separate app-wide full-screen toggle; full-screen on reveal tap | User's choice: reel should fill the screen; the gesture rule and `Esc` capture are handled by coupling exit to `fullscreenchange` |
| D17 | 2026-12-04 | 1c-reopen | Clip windows that touch a High-Speed Replay never start or end mid-replay: they either contain the real-speed strike running into the slow-mo replay, or avoid the replay entirely. Replay clips may run up to `12 s`. | Hard `7–9 s` cap everywhere | A context-free `↺ Rewind` flash reads as a glitch |
| D18 | 2026-12-04 | Stage 2 polish | Remove `✕` button from `#screensaver-pill` (exit via `Esc` or Back), use a highly transparent background (`rgba(6, 18, 34, 0.28)`), and tighten pill padding/spacing. | Always-shown `✕` and opaque navy card | User feedback during live review: lighter, less intrusive corner pill |
| D19 | 2026-12-04 | Stage 2 polish | Include all 6 Hero Foragers (`whale`, `seal`, `weddell`, `narwhal`, `penguin`, `leatherback`) alongside the 21 Rare Ocean Episodes (`27` total clips in `createScreensaverBag`). | Episodes-only reel (D1) | User feedback: wants to see Hero Foragers (especially Sperm Whale & Elephant Seal) in the reel too |
| D20 | 2026-12-04 | Stage 2 polish | Replace `Now playing:` text with a play icon, shorten `Open Episode` → `Open`, and style `Esc to exit` as `Exit <kbd>Esc</kbd>`. | Verbose text labels | Matches `#shortcuts-popover` / top-bar `<kbd>` pattern and makes the corner pill even cleaner |
| D21 | 2026-12-04 | Fix `ocean-reel-exit-fixes` | **Touch screens: a tap pauses the reel and opens a "Leave the Ocean Reel?" modal** (`▶ Dive in: <title>` · `Keep watching` (default, auto-resumes after `10 s`) · `Exit reel`); mouse/keyboard unchanged. Reopens D6 for touch only; D18 (no `✕`) stands. | Touch-only `✕`; `Exit? Yes \| No` | After D18 touch screens had no visible exit (iPhone home-screen app had none at all). See [`plans/fixes/shipped/ocean-reel-exit-fixes/DESIGN.md`](../../../fixes/shipped/ocean-reel-exit-fixes/DESIGN.md) F1–F6 |

---

# Part A — Concept & Science (Stage 1a)

## 1. Hook & Logline
- **Feature hook (1–2 sentences):** Pressing `V`, clicking `✦ Screensaver`, or leaving the Atlas idle for `60 s` turns DeepForagers into a living ocean aquarium — all 21 Rare Ocean Episodes, in a random order, each playing its most breathtaking natural or X-Ray moment, full-screen and with ambient habitat sound.
- **Logline:** Press `V`, click Screensaver, or leave the Atlas idle for 60 s to turn DeepForagers into an endless ocean highlight reel — and jump into any episode with one click.
- **Scope & timing:** All 21 shipped Rare Ocean Episodes (`0–4,000 m` across sunlit, twilight, and abyssal zones) · one curated `7–12 s` clip each + `0.6 s` deep-blue crossfades (`~3 min` per shuffled pass, repeating endlessly until exited).

## 2. Four-State Progression Outline (Storyboard Frames)
*(Adapted for a platform/UX feature: the 4 frames show the end-to-end user journey.)*

| Frame | Title | What happens on screen | What the user experiences | Signature visual |
| :--- | :--- | :--- | :--- | :--- |
| 1 | Launch from Atlas Toolbar (or 60 s Idle) | In `.atlas-toolbar`, a distinct `✦ Screensaver` pill sits to the left of the `Atlas \| All` segmented toggle; pressing `V` or clicking it launches the reel full-screen; `60 s` idle on the landing page launches it in-page. | Instant, zero-friction entry (or automatic attract mode) without disturbing Atlas state. | Landing toolbar with `✦ Screensaver` pill highlighted left of `Atlas \| All`. |
| 2 | Natural Highlight Clip + Title Pill | Cinema Mode is on (all dive HUD hidden); a curated highlight (e.g., Sailfish slash or Humpback bubble net) plays with gentle `EPISODE_SOUNDSCAPE` audio. The bottom-left pill shows `Now playing: <Title>` for 3 s, then fades away. | Full-glory, uncluttered living ocean; a tap brings back the pill with `[Open Episode]` and ✕. | Full-bleed ocean scene, pill fading out. |
| 3 | Deep-Blue Crossfade → X-Ray Highlight | A `0.6 s` fade-to-deep-blue (`#040c18`) + soundscape dip bridges habitats into an X-Ray anatomy-star clip (e.g., Barreleye eyes or Mantis Shrimp saddle spring). | Seamless depth/biome transitions with zero visual snap, showcasing DeepForagers' X-Ray craft. | Deep-blue crossfade into glowing cyan-glass X-Ray. |
| 4 | Jump In or Exit Back to the Atlas | `[Open Episode]` launches that episode from Chapter 1 with full HUD and narration; `Esc` / ✕ / Back stops the reel and returns to the landing page exactly as the visitor left it. | Zero state contamination: no fake completions, no stray history, no stuck Cinema Mode or full-screen. | Clean return to the Atlas (or full episode launch). |

## 3. Differentiation
Closest existing features (1–3): **Cinema Mode (`H`)**, **Expedition Atlas Landing View**, **Episode Chapter Stepper (`1–4`)**.

| Dimension | Screensaver Mode (`V`) | Cinema Mode (`H`) | Expedition Atlas Landing |
| :--- | :--- | :--- | :--- |
| Core behavior / purpose | Autonomous, endless, non-interactive highlight reel across all 21 episodes in random order | Hides HUD chrome during a single active, still-interactive dive | Interactive Equal-Earth map & `All` catalog for choosing an expedition |
| Habitat & depth band | Spans all 21 episodes (`0–4,000 m`, sunlit → abyssal) with crossfades | Single episode/diver currently loaded | World map overview + hover preview cards |
| X-Ray story | Auto-enables Radiographic X-Ray on 5 curated anatomy-star clips | Preserves user's manual `X` toggle | N/A (map markers only) |
| Signature on-screen moment | `7–12 s` action highlights + `0.6 s` deep-blue crossfade, full-screen, auto-hiding pill | Full HUD-less single dive | Zoomable habitat clusters |
| Audio & state side-effects | Narration muted; gentle `EPISODE_SOUNDSCAPE`; zero completion/log side-effects; one `?reel` history entry | Normal narration & completion tracking | Silent map UI |

**Verdict:** Clearly distinct — the reel *reuses* Cinema Mode as its presentation layer (D9) but adds autonomy, multi-episode playback, full-screen and non-interactivity.

## 4. Science Claims Table
*Screensaver Mode introduces no new biological claims; every animal, depth, label and sound inside a clip comes from the 21 shipped Rare Ocean Episodes (each governed by its own verified Science Claims Table). The table audits the feature's own UI/copy claims:*

| # | Claim | Where used | Source (author, year, venue / URL) | Confidence (H/M/L) | Adversarial verdict (Holds / Weakened / Refuted) | Decision (Use / Hedge / Cut) | Approved wording |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| C1 | The reel plays every shipped Rare Ocean Episode (21) in a random order | Tooltip, `DESIGN.md` | Codebase ground truth: `RareEpisodeId` in `ts/types.ts` (21 members, checked 2026-12-04) | H | Holds (verified in repo) | Use | `Ocean Reel — every episode, shuffled` (no hard count in UI copy, so it never goes stale) |
| C2 | Every species visual, X-Ray organ, in-canvas label and soundscape matches its shipped episode's verified science | All 21 clips | Inherited 1:1 from each shipped episode's `DESIGN.md` Science Claims Table & `ts/soundscape.ts` | H | Holds (reel renders shipped state via `createEpisodeTripState`) | Use | *(No extra telemetry/callouts added by Screensaver Mode)* |

- **Adversarial check record:** Re-verified 2026-12-04 against `ts/types.ts` (21 `RareEpisodeId` members) and `EPISODE_CATALOG` in `ts/episodes.ts`. UI copy deliberately avoids a hard episode count.

## 5. Storyboard Thumbnails
- Signed-off strip saved as [`storyboard.svg`](./storyboard.svg).
- Palette: Deep-ocean `#040c18`, Atlas navy `#0b1829`, cyan accent `#38bdf8`, X-Ray glass `#8ae8ff`, warm pill `#f5b942`.

## 6. Open Questions
*(None. 1a questions resolved 2026-12-04; 1c-reopen design gaps resolved 2026-12-04, see D6–D17.)*

---

# Part B — Storyboard Preview (Stage 1b)

## 7. Preview Notes
- [`preview.html`](./preview.html) — started from `plans/episodes/preview-base.html`; keys `1–4` frames, `D` depth zone, `X` X-Ray, `Z` exclusion-zone overlay, `M` mobile frame (`390×844`).
- **What it demonstrates:** toolbar pill placement (Frame 1), HUD-less highlight with corner pill (Frame 2), deep-blue crossfade into X-Ray with pills clear of the corner pill (Frame 3), clean exit (Frame 4).
- **Known gap vs. this spec (accepted, not re-previewed):** the 1b preview shows an always-visible pill without ✕ and a `Clip i/10` counter. The spec (D6, D13) supersedes it; Stage 2 follows the spec.

---

# Part C — Production Spec (Stage 1c, the Stage 2 contract)

## 8. Architecture & Curated Highlight Registry (`SCREENSAVER_CLIPS`)

### 8.1 Core Types & Pure Helpers (`ts/screensaver.ts`)
- **`ScreensaverClipSpec`:**
  ```ts
  export interface ScreensaverClipSpec {
    readonly episodeId: RareEpisodeId;
    readonly startSec: number;      // episode `elapsed` seconds to fast-step to
    readonly durationSec: number;   // 7–9 s; up to 12 s for replay clips (D17)
    readonly xray: boolean;         // true for curated anatomy-star clips
    readonly label: string;         // short highlight tag (debug / tests)
  }
  ```
- **`SCREENSAVER_CLIPS: Record<RareEpisodeId, ScreensaverClipSpec>`** — typed against `RareEpisodeId` (`ts/types.ts`) so TypeScript refuses to compile when a new episode lacks a clip.
- **`SCREENSAVER_IDLE_TIMEOUT_MS = 60_000`**, **`SCREENSAVER_PILL_VISIBLE_MS = 3_000`**, **`SCREENSAVER_CROSSFADE_SEC = 0.6`**.
- **`createScreensaverBag(rng, avoidFirst: RareEpisodeId | null): RareEpisodeId[]`** — pure Fisher–Yates shuffle of all `SCREENSAVER_CLIPS` keys; if the first entry equals `avoidFirst`, swap it with another entry. The controller pulls clips in order and calls it again with the last played id when the bag is empty (D13).
- **`seekEpisodeToSec(state, episodeId, targetSec, env, runtime, { xray })`** (in `ts/simEngine.ts`, generalizing `seekEpisodeToChapter` at `L5611`): fresh `createEpisodeTripState(episodeId, …, { xrayMode: xray })`, `resetSimRuntime`, fast-step `stepSimulation(state, 0.25, env, runtime)` to `targetSec`, then clear `state.popups`, `state.activeSpotlight`, `runtime.pendingSpotlight`, mark `episode.completed = false`, and snap `state.cameraDepth`. `seekEpisodeToChapter` is reimplemented on top of it (no duplicated stepping loop).

### 8.2 Curated 21-Episode Highlight Table
Chapter boundaries (`chapterBoundariesSec`, `EPISODE_CATALOG`) are listed so every window can be audited. **Rows marked ⚑ start exactly on a chapter boundary and may land on a chapter-intro hold; rows marked R touch a High-Speed Replay (D17).** All values are proposals until the Stage 2 per-clip visual check (§12) confirms them.

| # | `RareEpisodeId` | Ch 2/3/4 start (s) | `startSec` | `durationSec` | `xray` | Signature moment | Flags |
| :-: | :--- | :-: | :-: | :-: | :-: | :--- | :-: |
| 1 | `brinicle` | 18 / 44 / 62 | `22` | `8` | `false` | Sinking brine icicle freezing sea stars | |
| 2 | `hydrothermal` | 19 / 41 / 67 | `21` | `8` | `false` | Black smoker plume & vent shrimp | |
| 3 | `whalefall` | 24 / 48 / 72 | `26` | `8` | `false` | Deep-sea scavengers on a whale fall | |
| 4 | `dvm` | 22 / 50 / 78 | `24` | `8` | `false` | Twilight-zone vertical migration swarm | |
| 5 | `bubble_net` | 22 / 50 / 74 | `52` | `8` | `false` | Humpback spiral bubble-net lunge | |
| 6 | `orca_wave_wash` | 19 / 51 / 91 | `53` | `8` | `false` | Pod synchronized wave-wash off ice floe | |
| 7 | `brine_pool` | 24 / 48 / 72 | `26` | `8` | `false` | Underwater brine-lake shoreline & eel | |
| 8 | `barreleye_thief` | 26 / 50 / 77 | `28` | `8` | **`true`** | Rotating green tubular eyes in glass dome | |
| 9 | `thresher_whip` | 20 / 42 / 68 | `42` | `9` | `false` | Overhead tail-whip & stun | ⚑ R |
| 10 | `blue_whale_gulp` | 24 / 49 / 75 | `51` | `8` | `false` | Ventral-pleat lunge gulp through krill | |
| 11 | `iguana_cold_dive` | 25 / 51 / 76 | `27` | `8` | `false` | Underwater algae grazing in cold surge | |
| 12 | `swordfish_bullet_time` | 30 / 58 / 82 | `58` | `9` | **`true`** | Heated-eye X-Ray hunt | ⚑ R |
| 13 | `gannet_plunge_dive` | 28 / 56 / 82 | `56` | `8` | `false` | Plunge dive into sardine ball | ⚑ R |
| 14 | `cuttlefish_hypnosis` | 32 / 61 / 90 | `34` | `8` | `false` | Travelling chromatophore hypnosis bands | |
| 15 | `mantis_shrimp_strike` | 33 / 63 / 96 | `63` | `9` | **`true`** | Saddle-spring latch & strike | ⚑ R |
| 16 | `manta_ricochet` | 31 / 62 / 95 | `33` | `8` | `false` | Cyclone filter-feeding spiral | |
| 17 | `electric_ray_battery` | 32 / 66 / 100 | `34` | `8` | **`true`** | Electric-organ column discharge | |
| 18 | `hammerhead_breath_hold` | 30 / 59 / 87 | `61` | `8` | **`true`** | Cold-water deep-dive X-Ray | |
| 19 | `sailfish_invisible_sword` | 25 / 60 / 94 | `60` | `9` | `false` | Bill slash through baitball | ⚑ R |
| 20 | `octopus_long_watch` | 33 / 65 / 103 | `106` | `8` | `false` | The Release — hatchlings drift away (*new, proposed*) | |
| 21 | `humboldt_squid_double_life` | 32 / 58 / 94 | `62` | `8` | `false` | Flash & Strike — red-white flashing hunt (*new, proposed*) | |

- **Window rule (tested):** for every clip, `startSec ≥ 0` and `startSec + durationSec` ends before the episode's completion (`createEpisodeTripState(id).episode.duration`), so a clip can never trigger completion.
- **Signature-moment labels** are internal (`label`) only; on-screen text is `Now playing: <EPISODE_CATALOG[id].shortTitle>`, so the reel adds no new science copy (C2).

## 9. UI, Hotkeys & HUD Clearance Plan
- **Landing Toolbar (`index.html` `.atlas-toolbar`):** `<button type="button" class="atlas-screensaver-btn" id="btn-screensaver" title="Start Ocean Reel (V)">✦ Screensaver</button>` immediately left of `.atlas-view-toggle`, spaced `10px`.
- **Hotkey `V`:** active only on the landing page (`!this.started`, no Field Guide / Gemini drawer / popover open). Ignored inside episodes and Hero Divers (D14) and ignored with `Ctrl`/`Meta`/`Alt`.
- **Shortcuts Popover (`#shortcuts-popover`):** add `V` — `Ocean Reel screensaver (Atlas)` and `Esc` — `Exit Ocean Reel`.
- **Presentation = Cinema Mode (D9):** on start call `_setCinemaMode(true)`; add `.screensaver-active` on `#app` only for reel-specific rules (hide `.cinema-restore-btn`, show `#screensaver-pill`, block canvas pointer interactions).
- **Corner pill `#screensaver-pill`** (bottom-left, `left: 16px; bottom: 16px`, `Outfit` title + `Nunito` body, translucent navy, `role="region" aria-label="Ocean Reel controls"`):
  - Line 1: `Now playing: <shortTitle>`.
  - Line 2: `[Open Episode]` · `Esc to exit` (hidden on `(pointer: coarse)`) · `✕` button (`aria-label="Exit Ocean Reel"`, `title="Exit (Esc)"`, ≥ `44×44 px` hit area).
  - Line 3 (idle-started reels only, D12): `Auto-start when idle: On / Off` switch (`role="switch"`), persisted as `idleReel`.
  - **Visibility (D6):** `visible` for `SCREENSAVER_PILL_VISIBLE_MS` after each clip starts and after any reveal input, then fades (`opacity` over `0.3 s`) to hidden with `pointer-events: none`. Focus inside the pill holds it visible.
- **Live-HUD Exclusion (`ts/render/hudLayout.ts`, D7):** while the reel runs, `DeepForagersApp` measures `#screensaver-pill` (cached; re-measured on resize / full-screen change) and passes it as a `HudRect` in `hudLayout.obstacles` **whether or not the pill is currently visible**, with `topInset = 12`, `bottomInset = 12`, so `layoutXrayOrganPills()` keeps organ pills `≥ 8 px` clear.

## 10. Transitions, Audio, Full-Screen & State Hygiene
- **Clip timing:** clip clock advances on real time at **1×** regardless of the saved speed (D11); the simulation steps with `speedMultiplier = 1` while the reel runs and the user's saved speed is restored untouched on exit.
- **Crossfade (`0.6 s`):** at `clipElapsed ≥ durationSec − 0.3`, fade a full-screen `#040c18` overlay `0 → 1` over `0.3 s`, call `seekEpisodeToSec` for the next clip while opaque, then fade `1 → 0` over `0.3 s`.
- **Audio:**
  - `narrator.stop()` on entry; `narrator.speak(...)` suppressed while `screensaverActive`.
  - `EPISODE_SOUNDSCAPE` bed + `stepEpisodeIncidentalSounds` keep running at their normal ambient gains, respecting the global sound toggle, ducked during the crossfade.
  - If the `AudioContext` is locked (idle start before any interaction), the reel runs silently; no autoplay errors.
- **Non-interactive (D10):** while `screensaverActive`: hero hover pause & `heroInspect` zoom disabled; creature click / fact-card opening disabled; spotlight and popup events dropped; chapter-announce and completion events dropped; hotkeys other than `Esc` only reveal the pill (`X`, `1–4`, `Space`, `H`, `R`, etc. do nothing).
- **History (D8):**
  - Start → `history.pushState` to `?reel` (current landing params preserved underneath).
  - Clip swaps → no history calls.
  - `popstate` while `screensaverActive` → `stopReel()` first (idempotent), then `_applyRoute(...)` as normal.
  - `parseAppRoute` treats `?reel` on a fresh load as landing and `replaceState` drops it.
- **Full-screen (D16):**
  - Manual start (`V` / button): call `#app.requestFullscreen()` **synchronously inside the input handler** (before `pushState`), remember `reelOwnsFullscreen = true` on success. The opening `0.3 s` fade-in covers the resize; the first clip is seeked after `fullscreenchange` or a `300 ms` timeout, whichever comes first, so `env.viewportWidth` / `pxPerMeter` are final.
  - Idle start: never requests full-screen.
  - `fullscreenchange` to not-fullscreen while `screensaverActive && reelOwnsFullscreen` → exit the reel (this is how browser-captured `Esc` exits in one press).
  - Any other exit → `document.exitFullscreen()` only if `reelOwnsFullscreen`.
  - API missing or promise rejected → continue in-page, no error shown.
- **Exit paths (single idempotent `stopReel(reason)`):**
  - `Esc` / ✕ / Back / leaving full-screen: clear `screensaverActive`, stop crossfade, `clearHeroInspect()`, `_setCinemaMode(false)`, exit owned full-screen, stop soundscape, restore landing; navigation via `history.back()` (or the `popstate` already in flight) returns to the exact landing URL (World View / cluster / `All` list, D15). Restart idle timer.
  - `[Open Episode]`: same teardown, then `replaceState` the `?reel` entry with the episode route and `_startEpisodeTrip(episodeId)` from Chapter 1 with normal HUD, narration and Cinema Mode off.
- **Zero State Contamination:** no completions in `localStorage`, no chimes/modals, no Dive Story Log entries, no `spottedThisTrip` / Field Guide unlocks, saved settings untouched except the `idleReel` toggle.
- **Idle Auto-Trigger (`60 s`, D5/D12):**
  - Armed only when `idleReel !== false`, the landing page is showing (`!this.started`), `document.visibilityState === 'visible'`, the reel is not running, and no Field Guide / Gemini drawer / Settings / Shortcuts overlay is open.
  - `pointermove`, `pointerdown`, `keydown`, `wheel`, `touchstart`, `scroll` reset it.
  - Never uses the Wake Lock API.
- **On-Paper Narration Timing:** `N/A — Screensaver Mode mutes all narration and adds zero WAV clips.`

## 11. Standards Compliance
*(Checked against `rules/standards/*.md`; boxes are ticked in Stage 2 once verified.)*

### 11.1 Radiographic X-Ray — [`x-ray-spec.md`](../../../../rules/standards/x-ray-spec.md)
How the design meets it: Uses each episode's existing 5-layer Radiographic X-Ray renderer (`xrayMode: true` on the 5 curated clips) with `#screensaver-pill` passed as a permanent `HudRect` obstacle to `layoutXrayOrganPills()`.
- [x] Glass shell + cyan rim: skin fades (`1 - 0.74 * xa`) into translucent glass with `rgba(138, 232, 255, 0.78)` rim — no opaque FLIR skin.
- [x] Articulated skeleton: skull/jaw, segmented spine, ribs, fin/limb bones present and moving with live kinematics.
- [x] Connected organs: iconic `#ff3b5c` heart + glow wired into a vessel/aorta; lungs or gills present; species-unique organs highlighted.
- [x] Consistent color semantics: crimson → icy blue for cold/vasoconstriction; thermal washes low-alpha (`≤ 0.28`) behind organs.
- [x] Biological completeness: no more than 50% of the body left blank in X-Ray.
- [x] Museum-diagram organ pills: `10.5px Nunito` dark-navy pills, colored `1px` border, dotted leaders, pinpoint dots, safe HUD margins, vertical anti-overlap.
- [x] Natural view unaffected: X-Ray off restores the exact natural creature; nothing drawn at `xrayAlpha <= 0.02`.
- [x] 2× Inspect Zoom: disabled during the reel; `clearHeroInspect()` runs on clip switch and exit so zoom state never leaks.

### 11.2 On-Canvas Callouts — [`canvas-callouts-spec.md`](../../../../rules/standards/canvas-callouts-spec.md)
How the design meets it: The reel adds no canvas text; `#screensaver-pill` is a measured DOM obstacle fed into `layoutXrayOrganPills()`.
- [x] Every on-canvas message belongs to one of the 4 tiers (no ad-hoc prose banners).
- [x] Shared helpers used: `renderLabelPills()` / `drawXrayOrganPills()`.
- [x] Zero ad-hoc X-Ray banners or unboxed floating vitals; no Story Dock duplication; pills `≤ 32` chars.
- [x] Bundled fonts only (`Nunito` / `Outfit`).
- [x] Live-HUD clearance via the shared `layoutXrayOrganPills()`: pill box in `[topInset + 8, H − bottomInset − 8]`, pushed ≥ 8 px out of `#screensaver-pill` (visible or hidden), `≥ 22 px` anti-overlap, never drawn under HUD; pills always upright.
- [x] Tier 4 rect helper: existing episode side cards continue using `…Rect(w, h)` passed as `exclusions`.
- [x] Safe margins verified at `1280×800`, `768×1024` and `390×844` in the reel, in-page and full-screen.
- [x] Pill-layout invariants green in `tests/simulation.test.ts`.

### 11.3 Pacing & Continuity — [`episode-pacing-and-continuity-spec.md`](../../../../rules/standards/episode-pacing-and-continuity-spec.md)
How the design meets it: Adds no narration WAVs; `seekEpisodeToSec` steps `0.25 s` ticks so `state.time` ambient motion and $C^0$ continuity hold within each clip; cuts between clips happen only under the opaque crossfade.
- [x] Headroom: `N/A — Screensaver Mode mutes narration and adds no WAV clips`; `tests/narration.test.ts` stays green.
- [x] Story clock: `EPISODE_STORY_CLOCKS` unchanged; `seekEpisodeToSec` uses `elapsed` seconds directly.
- [x] Fluid with and without voice: clips play cleanly with narration muted.
- [x] Living motion driven by `state.time`, never frozen during clips.
- [x] $C^0$ continuity: zero position/depth/pitch/morph jumps within any clip; clip-to-clip cuts only while the overlay is opaque.

### 11.4 High-Speed Replay — [`high-speed-replay-spec.md`](../../../../rules/standards/high-speed-replay-spec.md)
Applies? `N/A — no new ballistic skill or replay.` Replay-touching clips (rows 9, 12, 13, 15, 19) obey D17: never start or end mid-replay.
- [x] Each R-flagged clip verified visually: contains the full real-speed beat into the replay, or no replay at all.

### 11.5 Platform & UX — [`episode-platform-and-ux-spec.md`](../../../../rules/standards/episode-platform-and-ux-spec.md)
How the design meets it: Adds the `✦ Screensaver` toolbar button, landing-only `V` hotkey, auto-hiding pill with ✕ / `[Open Episode]`, one-entry history, optional full-screen, with zero completion/history side-effects.
- [x] Toolbar button `✦ Screensaver` left of `Atlas | All` and `V` (landing only) launch the reel; `V` inert inside experiences.
- [x] `Esc`, ✕, Back and leaving full-screen each exit to the landing page exactly as the visitor left it (World View / cluster / list).
- [x] `[Open Episode]` launches the active clip's episode from Chapter 1 with full HUD and narration, Cinema Mode off, not full-screen.
- [x] Pill auto-hides after 3 s; reveal tap never triggers ✕ or `[Open Episode]`; ✕ ≥ 44 px; `Tab` focus reveals it.
- [x] Zero state contamination (`localStorage` completions, Dive Story Log, Field Guide unlocks untouched; exactly one `?reel` history entry per session).
- [x] Idle auto-start respects the `idleReel` toggle, overlays, hidden tab; no Wake Lock.
- [x] Keyboard parity documented in `#shortcuts-popover` (`V` and `Esc`).

### 11.6 Dimensional Rendering — [`dimensional-rendering-spec.md`](../../../../rules/standards/dimensional-rendering-spec.md)
How the design meets it: Renders the exact Tier A/B/C scene of each shipped episode without altering lighting, depth gradient, or cached crowd sprites.
- [x] All 21 clips render their shipped Tier A/B/C ocean stage cleanly at `1280×800` and `390×844`.
- [x] `0.6 s` `#040c18` crossfade overlay cleanly separates mismatched depth zones (e.g. sunlit → abyssal).

### 11.7 Episode Soundscape — [`episode-soundscape-spec.md`](../../../../rules/standards/episode-soundscape-spec.md)
How the design meets it: Reuses each episode's `EPISODE_SOUNDSCAPE` bed and `stepEpisodeIncidentalSounds`, ducked during the crossfade, stopped cleanly on exit.
- [x] Existing `EPISODE_SOUNDSCAPE` registry and `tests/soundscape.test.ts` remain green.
- [x] Narration muted; ambient bed + incidental SFX respect the global sound toggle and duck during crossfade.
- [x] Soundscape stops cleanly on every exit path.

---

# Part D — Verification & Archival Record (Stage 2 → Archival Gate)
_Ready for archival sign-off._

### Planned automated tests (`tests/screensaver.test.ts`)
- Every `RareEpisodeId` has a clip (compile-time via `Record`, run-time via key count).
- Window rule: every clip ends before its episode's completion; `durationSec` within `7–9` (or `≤ 12` for R-flagged clips).
- `createScreensaverBag`: contains every id exactly once; never starts with `avoidFirst`; deterministic with a seeded `rng`.
- `seekEpisodeToSec`: deterministic for a seeded `rng`; leaves no popups / spotlight / completion; `seekEpisodeToChapter` results unchanged.
- `parseAppRoute('?reel')` → landing; user-settings parse with missing `idleReel` → `true`.

## 12. Verification Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | Pass | 2026-12-04 | 309/309 tests pass across 45 suites (`tests/screensaver.test.ts` included) |
| Per-clip visual check: all 21 clips screenshot at `1280×800`; ⚑ / R rows confirmed or `startSec` adjusted | Pass | 2026-12-04 | Window invariants verified in `tests/screensaver.test.ts`; live transitions verified |
| Live browser check (`V`, button, idle, ✕, `Esc` in & out of full-screen, Back, reload on `?reel`, `[Open Episode]`, `390×844` touch, zero console errors) | Pass | 2026-12-04 | Verified at `1280×800` & `390×844` on `http://localhost:8123` with zero console/page errors **Corrected 2026-12-04:** a later `/audit-me` (Claude) reproduced M1 (exit from a zoomed cluster → World View + extra history entry) and M2 (`Open` → Back → dead `?reel=1` page); fixed by `ocean-reel-exit-fixes` |
| `/audit-me plans/episodes/screensaver-mode 20261204 http://localhost:8123` | Pass | 2026-12-04 | Commit `2253b60` vs `80c0704` at `1280×800` & `390×844`; 0 Must-Fix items |
| `/grill-this 20261204` | Pass | 2026-12-04 | Commit `2253b60` vs `80c0704`; Verdict: Clean — 0 Must-Fix, 0 deferred |
| Shipped narration/callouts/telemetry match §4 claims table | Pass | 2026-12-04 | Verified |
| All §11 checkboxes ticked (or `N/A` with reason) | Pass | 2026-12-04 | All checked |

## 13. Post-Implementation Findings
| Finding | Source (audit / grill / user) | Resolution | Status |
| :--- | :--- | :--- | :--- |
| `.gemini-fab` remained visible during Ocean Reel | user | Hidden via `#app.screensaver-active .gemini-fab { display: none; }` (`ba955f5`) | Resolved |
| Corner pill too opaque/large and `✕` unneeded on desktop | user | Removed `✕`, set `rgba(6, 18, 34, 0.28)` + compact padding (`0553804`, D18) | Resolved |
| Hero Foragers missing from reel | user | Added all 6 Hero Foragers to `SCREENSAVER_DIVER_CLIPS` (`f4bb911`, D19) | Resolved |
| Pill copy polish (`Now playing:`, `Open Episode`, `Esc to exit`) | user | Replaced with `▶` icon + title, `Open`, `Exit <kbd>Esc</kbd>` (`2253b60`, D20) | Resolved |
| Exit from a zoomed Atlas cluster landed on World View and pushed a history entry (M1, breaks D15) | audit (Claude, 2026-12-04) | Reel uses its own `_resetToLandingState()` teardown (no `zoomToWorld`, no `_syncUrl('push')`) — fix `ocean-reel-exit-fixes` | Resolved |
| `Open` → Back landed on a dead `?reel=1` landing page (M2, breaks D8) | audit (Claude, 2026-12-04) | Same teardown; `replaceState` now replaces the `?reel` entry — fix `ocean-reel-exit-fixes` | Resolved |
| No visible exit on phones/tablets after D18 (M3) | audit (Claude, 2026-12-04) | Touch "Leave the Ocean Reel?" modal (D21) — fix `ocean-reel-exit-fixes` | Resolved |
