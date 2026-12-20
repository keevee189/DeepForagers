# Feature Spec: Quick Tour & Episode Highlights (`quick-tour`)

> **How to use:** Copy to `plans/features/<id>/DESIGN.md` with `Status: Exploring`. *"Spec approved"* moves `Fix Spec` to `Implementation Ready` and commits the spec locally (`spec(<id>): approved`), then stops. Do not modify production code until *"Start implementation"* (Phase 2a). Keep in the active folder after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/features/shipped/<id>/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-19 | *"spec approved."* — all 6 slides reviewed and accepted/draft-accepted; ready for Phase 2a |
| 2a — Build & Polish | Done | 2026-12-20 | *"looks good. /verify-build pls"* |
| 2b — Checkpoint & Review | PASS | 2026-12-20 | Commit (`feat(quick-tour): implemented`): `c18ffba` |
| Archived | Done | 2026-12-20 | Archived to `plans/features/shipped/quick-tour/` (`Should-Fix → quick-tour-overlay-guards, quick-tour-a11y-focus-trap, settings-popover-locator-visibility`) |

- **Track:** `Track A — UI / Routing / State` *(Track B: `N/A — no simulation, physics, canvas creature rendering, or narration changes`)*
- **Decision Log:**
  - `2026-12-19` · Ideation · Name the onboarding carousel **Quick Tour** (replaces informal "feature modal") · Rejected: *Field Guide* (ambiguous with species catalog), *Dive Briefing* (less clear in Settings) · Clear on first load and as a replay button in Settings.
  - `2026-12-19` · Ideation · **6 slides** (one idea per slide, adding dedicated Quiz & Passport Stamps slide) · Rejected: 5 slides (merging Tap + Quiz + Stamps felt crowded) · Gives each major discoverable loop room to breathe.
  - `2026-12-19` · Ideation · **Silent looping real video clips** for all 6 slides (no audio, `muted autoplay loop playsinline`, lazy-loaded, excluded from `ts/sw.ts` precache) · Rejected: text-only modal (misses visual strength), audio autoplay (blocked by browsers before user gesture), hybrid UI mockups (user requested video) · Reliable autoplay across desktop/mobile without bloating initial load.
  - `2026-12-19` · Ideation · **Explicit Slide 6 handover** (`Watch Episode Highlights →` + `Explore Atlas`), **no auto-launch** · Rejected: auto-launching Episode Highlights after Slide 6 · Prevents hijacking first-time users who want to explore the Atlas directly.
  - `2026-12-19` · Ideation · Rename user-facing `✦ Screensaver` → **`✦ Episode Highlights`** (internal IDs/symbols unchanged) and **remove the auto-idle screensaver timer & `#btn-screensaver-idle` switch completely** · Rejected: keeping an opt-in idle auto-start toggle defaulting to `false` (user found it boring and wants it gone); renaming internal symbols (unnecessary churn) · Cleaner UI and simpler state.
  - `2026-12-19` · Ideation · **User records the 6 silent clips** and shares them one at a time for critique & per-slide acceptance · Rejected: automated capture upfront · Ensures each slide feels curated and authentic.
  - `2026-12-19` · Ideation · Keep existing Episode Highlights clip durations as-is (`7–9 s`, up to `12 s` for replay) · Rejected: extending every clip to `10–15 s` · Keeps full loop length brisk.
  - `2026-12-19` · Ideation · Adopt **Candidate C** top-left borderless documentary title (`HERO FORAGER` / `DEEP-SEA STORY` eyebrow + bold `Outfit` title + 3px cyan accent bar + sunlit scrim) for Episode Highlights · Rejected: Candidate A (boxed top-left chyron — heavier), Candidate B (single unified bottom-left card — user preferred C's BBC/documentary aesthetic) · Most cinematic presentation; radial corner scrim guarantees contrast on sunlit episodes.
  - `2026-12-19` · Ideation · Lock **Quick Tour visual style & Copy Deck** (*"Sure. all of your defaults looks like the right choices"*): **Style A (Cinema Card: Video Top, Copy Below)** with 3 px glowing cyan bar inside the copy band, no floating `1 / 6` video pill, crisp 1-sentence jargon-free copy, max 2 desktop-only cyan keycap pills (hidden `< 640px`), and **clip-synced auto-advance** (`~8–12 s` matching each processed clip duration, paused on hover/focus/tap/nav) · Rejected: Style B overlay (covers Story Dock & lower Settings UI), fixed `5 s` advance (cuts off stitched Slides 4–5), 4 badges on Slide 4 · Keeps real recorded UI pixels 100% readable while matching DeepForagers' aesthetic.
  - `2026-12-19` · Ideation · Switch Quick Tour modal shell from dark glass to **blue-infused sea-mist paper palette** (*"yeah. also feels like an important document that they should read through. i like it"*) · Rejected: dark midnight modal (felt too heavy/uninspiring), stark `#f7fbfe` pure-white band (slightly harsh beneath ocean footage) · Connects visually to the Gemini / Quiz / Passport paper-card family while giving the onboarding modal an inviting, museum-document feel.
  - `2026-12-20` · Spec Patch · Suppress first-load Quick Tour auto-open when `?test=true` is present (manual open from Settings still works), and clarify auto-advance vs. looping: omit `loop` while auto-advance is active so slides advance cleanly on `ended` (enabling `loop` whenever auto-advance is paused via hover/focus/tap/manual nav). *(User: "yes for both 1 and 2")*
  - `2026-12-20` · Phase 2a Polish · Add Quick Tour to the Atlas top-level Explorer menu (`#btn-atlas-quick-tour`) alongside Settings (`#btn-quick-tour`), plus a global `Q` keyboard shortcut in both Atlas and live expedition views (documented in Explorer menu, Settings, Shortcuts modal, and `README.md`). *(User: "fix 1: quick tour should be part of the top level settings in the atlas view. we can also keep it here." / "yes please" for `Q` shortcut)*
  - `2026-12-20` · Phase 2a Polish · Auto-advance Slides 1–5 on `<video>` `ended` without hover/focus/manual-nav loop lock; clicking `#quick-tour-stage` explicitly toggles pause/resume with `#quick-tour-pause-badge` (`Paused · Click to resume`); only Slide 6 (and `prefers-reduced-motion: reduce`) loops. Add a 4 px bottom video progress bar (`#quick-tour-video-progress`) synced in real time to `video.currentTime / video.duration`. *(User: "a chapter loops, a better experience might be to move to the next chapter" / "marker at the bottom of the video indicating progress through a chapter")*
  - `2026-12-20` · Phase 2a Polish · Stabilize card height across slides (`min-height: calc(1.45em * 2)` desktop / `calc(1.45em * 3)` mobile on `.quick-tour-body`, `min-height: 36px` on `.quick-tour-nav`) to eliminate Slide 1 height jerk.
  - `2026-12-20` · Phase 2a Polish · Re-record Slide 1 from full-window capture (`✦ Episode Highlights` → `All 32` → Antarctic cluster → Sperm Whale → `/` search `cuttle` → Giant Cuttlefish); re-encode Slides 5 & 6 with right-anchored cropping (`crop=1280:720:iw-1280:0`) so right-side Settings & Ask Kame panels stay unclipped; append keyboard-driven Octopus finale (`/` search → `Enter` → `X` → `H` Cinema Mode) to Slide 6.
  - `2026-12-20` · Phase 2a Polish · Add a 1.1 s text-free monochromatic cyan-blue Kame medallion interstitial (`media/quick-tour/kame-interstitial.png`, single-shot small → big → small arc `1100ms`, skipped on manual nav / `prefers-reduced-motion`) between auto-advancing chapters, and set video playback speed to `0.8×` (`QUICK_TOUR_VIDEO_PLAYBACK_RATE = 0.8`). *(User: "Ok. 1.1s is good" / "slow it down by 20%" / "small -> big -> small")*
  - `2026-12-20` · Phase 2a Polish · Finalize all 6 slide captions 1-by-1 (using `[Key: X]` / `[1–4]` / `[Key: ?]` notation, `"episode index"` wording in Slide 1 — renaming `All 32` → `Index` deferred to a separate feature — and warm parenthetical icons `(🐢)`, `(⭐)`, `(🥉)`, `(🥇)`, `(⚙️)`, `(🎙️)`, `(💬)`). *(User approved each slide individually)*
  - `2026-12-20` · Post-2b Polish · Remove the bottom-left `#screensaver-pill` (`Open` / `Exit Esc`) from Episode Highlights and add a top-right `#btn-screensaver-dismiss` (`×`) button matching the modal close style (`Esc` still exits). *(User: "1. episode highlights should have a dismiss button / 2. ... pill to take to the episode. we should remove it")*
  - `2026-12-20` · Post-2b Polish · Slide 6 plays once and stops cleanly on its final Octopus Cinema Mode frame (click stage replays from `0s`), and swap Slide 6 handover buttons so **`Explore Atlas`** is the primary teal CTA (right) and **`Watch Episode Highlights`** is secondary (left). *(User: "slide 6 keeps playing in the loop. it should stop after playing once. should explore atlas be the default action button here" → "ok")*

## 1. Problem & Root Cause
First-time DeepForagers users struggle to discover the app's headline interactive features:
- No onboarding walkthrough exists on first launch or in `#settings-popover` (`ts/app/settings.ts`).
- High-value capabilities — **X-Ray (`X`)**, **tapping swimming creatures for facts & stickers**, **10-question quizzes & Ocean Field Passport stamps (`P`)**, **Ask Kame push-to-talk (`K`, which requires unlocking voice in Settings 18+ first)**, and **Settings / Keyboard Shortcuts (`,` / `?`)** — are easy to miss.
- The Atlas toolbar still labels the live highlight reel **`✦ Screensaver`** (`index.html:691`, shortcut hint `index.html:329`), even though the pill already calls it `Ocean Reel` (`index.html:1119`), and includes an auto-idle timer/switch (`SCREENSAVER_IDLE_TIMEOUT_MS` in `ts/screensaver.ts`, `#btn-screensaver-idle` in `index.html:1125-1130`) that the user wants removed.
- During Episode Highlights playback, `#screensaver-pill` (`styles.css:447-469`) sits at bottom-left, displays only a single line, and fades out after `3 s` (`SCREENSAVER_PILL_VISIBLE_MS = 3_000`), leaving viewers unsure what animal/episode they are watching.

## 2. Proposed Fix & Files Touched

### A. Quick Tour Modal (`6` Slides, Silent Video Carousel)
1. **Slides (one idea per slide, silent looping WebM/MP4):**
   1. **Explore the Ocean Atlas** — Picking dives/episodes on the map (and launching **Episode Highlights** with `V`).
   2. **X-Ray & Chapters (`X` / `1–4`)** — Toggling exterior ↔ translucent Radiographic X-Ray anatomy and jumping chapters.
   3. **Tap Sea Life for Facts & Stickers** — Clicking swimming wildlife for Fun Fact Cards (auto-pauses) and Species Stickers.
   4. **Quizzes & Passport Stamps (`P`)** — Earning a Base Stamp on visit and **Bronze (`6–7/10`) / Silver (`8–9/10`) / Gold (`10/10`)** medals via the 10-question quiz.
   5. **Ask Kame (`K`) — Chat or Push-to-Talk** — Tapping for live depth-aware Q&A; holding `K` / Kame (`600 ms`) for voice *(explicit caption note: unlock voice in Settings 18+ first)*.
   6. **Settings & Shortcuts (`,` / `?`)** — Speed, Documentary Voice (`N`), Cinema Mode (`H`), voice unlock, replay **Quick Tour**, and Keyboard Shortcuts (`?`).
      - **Handover actions (no auto-launch):** primary button **`Explore Atlas`** (right, teal — dismisses back to Atlas) and secondary button **`Watch Episode Highlights`** (left, light — closes Quick Tour and launches Episode Highlights immediately).
2. **Trigger & Replay:**
   - First-time auto-open **once** on the Atlas landing page (never mid-dive, never over an active Episode Highlights reel, and **suppressed when `?test=true` is present** so automated UI tests aren't interrupted; manual open from Settings still works), delayed briefly after initial Atlas paint.
   - Persist seen state in `localStorage` (separate key or explicit optional field on user settings — omitted preserves existing state).
   - Add a **Quick Tour** entry in both the Atlas top-level Explorer menu (`#btn-atlas-quick-tour`) and `#settings-popover` (`#btn-quick-tour`, wired into `moveSettingsRowFocus()` for `↑` / `↓` keyboard navigation), plus a global **`Q`** shortcut in both Atlas and live expedition views.
3. **Visual Style, Copy Deck & Timing (Locked):**
   - **Layout (Style A — Sea-Mist Paper Card):** Crisp blue-infused paper modal (`max-width: 820px` desktop, full-width responsive stack on mobile; card `#e1eef6`, copy band `linear-gradient(180deg, #e7f2f9 0%, #ddebf4 100%)`, footer band `#d4e5f0`, border `1.5px solid rgba(15, 92, 115, 0.34)`, dark navy ink `#0d2a40`, ocean-teal accents `#0e6b85` / `#0c98ab`, lighter pelagic backdrop `#163f5b` → `#0e2e45`) with **16:9 video stage on top** (4 px bottom progress bar `#quick-tour-video-progress`, click-to-pause `#quick-tour-pause-badge`, zero floating `1 / 6` pill covering recorded UI) and **copy band below** featuring the `3.5px` vertical teal-cyan accent bar next to the headline, with fixed minimum heights (`.quick-tour-body`: 2 lines desktop / 3 lines mobile; `.quick-tour-nav`: `36px`) to prevent height jerk.
   - **Keycap Pills:** Max 2 sea-mist teal shortcut badges (`#d0e6f2` bg, `#0c4152` ink) on desktop right side; **hidden on touch/mobile (`< 640px`)**.
   - **Auto-Advance, Playback Speed & Interstitial:** Videos play at **`0.8×`** (`QUICK_TOUR_VIDEO_PLAYBACK_RATE = 0.8`). Slides 1–5 auto-advance on `<video>` `ended` (with no implicit hover/focus/manual-nav loop lock), inserting a **1.1 s** (`QUICK_TOUR_INTERSTITIAL_MS = 1_100`) text-free monochromatic blue Kame medallion interstitial (`media/quick-tour/kame-interstitial.png`, small → big → small arc; skipped on manual nav and `prefers-reduced-motion`). Clicking `#quick-tour-stage` explicitly toggles pause/resume (`#quick-tour-pause-badge`), or replays Slide 6 once ended. **Slide 6 plays once and stops cleanly** on its final Octopus Cinema Mode frame (progress bar at `100%`). The 4 px bottom bar (`#quick-tour-video-progress`) and active rail segment track `video.currentTime / video.duration` in real time.
   - **Respect `prefers-reduced-motion: reduce`:** Disable auto-advance and interstitial; keep manual controls; the current slide's video loops in place (no auto-advance, no interstitial).
   - **Controls:** Top-right **`×`**, `Esc`, `Q` to open, Prev / Next buttons, clickable 6-segment progress bar, `←` / `→` arrow keys, click stage to pause/resume.
   - **Finalized Copy Deck (locked 1-by-1 in Phase 2a):**
     | # | Eyebrow | Headline | Body Copy | Desktop Pills |
     | :--- | :--- | :--- | :--- | :--- |
     | 1 | `SLIDE 1 · OCEAN ATLAS` | Explore the Living Ocean Atlas | Pick a pin on the globe, browse the episode index, or search by name—from sunlit reefs to polar trenches. | `/ · Search` `V · Highlights` |
     | 2 | `SLIDE 2 · ANATOMY & CHAPTERS` | See Inside with Live X-Ray | Flip on X-Ray [Key: X] anytime to watch beating hearts, lungs, and prey strikes—or jump between chapters [1–4]. | `X · X-Ray` `1–4 · Chapters` |
     | 3 | `SLIDE 3 · DISCOVERY` | Tap Sea Life for Facts & Stickers | Click any swimming creature (🐢) to pause the dive, read its story, and collect its sticker (⭐). | `F · Field Guide` |
     | 4 | `SLIDE 4 · QUIZZES & STAMPS` | Quizzes & Passport Stamps | Finish an episode, take a quick quiz, and earn passport stamps—from Bronze (🥉) to Gold (🥇). | `P · Passport` |
     | 5 | `SLIDE 5 · AI GUIDE` | Ask Kame Anything | Enable voice chat in Settings (⚙️), hold Kame to talk (🎙️), or tap Kame to chat (💬). | `Hold K · Voice` |
     | 6 | `SLIDE 6 · CONTROLS & SHORTCUTS` | Make It Yours | Use keyboard or mouse to adjust speed, voice, Cinema Mode, or X-Ray. [Key: ?] shows keyboard shortcuts. | `, · Settings` `? · Shortcuts` |
4. **Media Loading & PWA Cache Hygiene:**
   - Short muted clips (`autoplay muted playsinline`, poster frame first; `loop` enabled only when auto-advance is paused/manual and omitted while auto-advance is active) lazy-loaded only when Quick Tour opens (fetch active slide + next slide).
   - Store under `media/quick-tour/` (or agreed static path) and explicitly **exclude from `ts/pwa.ts` `SHELL_ASSETS` precache** so first-load bandwidth stays light.

### B. Episode Highlights Rename, Idle Default & Candidate C Title
1. **UI Copy Rename (internals unchanged):**
   - Update `#btn-screensaver` label from `✦ Screensaver` → **`✦ Episode Highlights`** (`index.html:691`, `title="Start Episode Highlights (V)"`).
   - Update shortcut row (`index.html:329`), `README.md`, and `REQUIREMENTS.md` to refer to **Episode Highlights** (keep internal IDs/symbols like `#btn-screensaver`, `ts/screensaver.ts`, `SCREENSAVER_CLIPS` untouched).
2. **Remove Auto-Start When Idle Completely:**
   - Remove the 60 s idle timer (`SCREENSAVER_IDLE_TIMEOUT_MS` / `clearScreensaverIdleTimer` / idle scheduling), the `#screensaver-idle-row` / `#btn-screensaver-idle` toggle in `index.html`, and the `idleReelEnabled` / `idleReel` settings wiring in `ts/app/settings.ts` and `ts/chatContext.ts` (ignoring any legacy `idleReel` field in saved `localStorage` gracefully).
3. **Keep Clip Durations As-Is:**
   - Leave `SCREENSAVER_CLIPS` / `SCREENSAVER_DIVER_CLIPS` durations unchanged (`7–9 s`, up to `12 s` for replay).
4. **Candidate C Top-Left Editorial Title (`pointer-events: none`):**
   - Add a borderless documentary title overlay anchored top-left during Episode Highlights:
     - `3px` vertical glowing cyan accent bar on the left.
     - Line 1 (small uppercase cyan eyebrow): `HERO FORAGER` (for divers) or `DEEP-SEA STORY` (for rare episodes) — avoids fragile `"Episode 12"` numbering on Hero Divers.
     - Line 2 (bold `Outfit` display title): exact diver/episode display name (e.g., `Sperm Whale Foraging`).
     - Subtle multi-layered `text-shadow` **plus** an ultra-soft corner radial scrim (`rgba(4, 14, 28, 0.35)` fading to transparent) so white text stays crisp on sunlit reef/shallow clips.
   - Add a **top-right dismiss button** (`#btn-screensaver-dismiss`, `×`, `aria-label="Exit Episode Highlights"`, `title="Exit Episode Highlights (Esc)"`) and remove the bottom-left `#screensaver-pill` (`Open` / `Exit Esc`) completely so the reel stays unobstructed (`Esc` continues to exit).
   - Title crossfades smoothly with each clip transition (`SCREENSAVER_CROSSFADE_SEC`) and stays readable for the clip duration (does not fade out after `3 s`).

### Exact Files Likely Touched
- `index.html` — Quick Tour dialog markup, Settings row button, `#btn-screensaver` label, shortcut row copy, Episode Highlights top-left title element.
- `styles.css` — Quick Tour modal/carousel/progress bar styles, Candidate C top-left title & sunlit corner scrim styles.
- `ts/ui/quickTourModal.ts` *(new)* — carousel state machine, lazy video loading, auto-advance timer with pause/reduced-motion rules, keyboard/focus handling.
- `ts/app/settings.ts` — **Quick Tour** row button handler; remove `idleReelEnabled` / `syncScreensaverIdleSwitch`.
- `ts/app/domCache.ts`, `ts/app/bindings.ts`, `ts/app/keyboard.ts` — DOM refs (remove `#btn-screensaver-idle` / `#screensaver-idle-row`), event wiring, `Esc` layer ordering, `←` / `→` inside Quick Tour.
- `ts/chatContext.ts` — drop `idleReel` from active user settings (gracefully ignore legacy stored `idleReel` keys without throwing).
- `ts/screensaver.ts` — remove idle timeout constant/timer scheduling helpers; add helper returning `{ eyebrow, title }` for any `ScreensaverClipId` (clip durations unchanged).
- `ts/pwa.ts` — `SHELL_ASSETS` adds only `dist/quickTour.js` and `dist/ui/quickTourModal.js` (`media/` is never precached).
- `ts/server.ts`, `ts/quickTour.ts`, `ts/ui/passportWiring.ts` — `media/` static serving (`video/mp4`, byte ranges), pure Quick Tour registry/helpers, and closing Atlas landing menu on Quick Tour open.
- `media/quick-tour/*.webm` / `*.mp4` + posters *(new)* — 6 silent looping feature highlight clips (provided by user, reviewed & accepted one by one).
- `README.md`, `REQUIREMENTS.md` — document Quick Tour & Episode Highlights rename / idle removal.
- `tests/` — unit tests for Quick Tour carousel timing/tri-state persistence, graceful handling of legacy `localStorage` settings containing `idleReel`, and `eyebrow`/`title` formatter.

### Clip Delivery Workflow
- User records and shares the 6 silent clips one at a time; we critique each for framing, legibility, pacing (`~5–9 s` loop feel), and accuracy before accepting it into `media/quick-tour/`.
- **Slide Status:**
  - **Slide 1 (Ocean Atlas):** Draft accepted (`~4 s → ~13 s` trim: Atlas → Antarctic cluster → Whale → Breach/Spout, crop bottom 1–2 px green strip, compress to `1280×720` `30 fps` `≤ 1.5 MB`). **TODO:** re-record after `✦ Screensaver` → **`✦ Episode Highlights`** rename ships so the toolbar label matches.
  - **Slide 2 (X-Ray & Chapters):** **Accepted** (`20.6 s` Elephant Seal exterior → X-Ray + jellyfish alarm → chapter jump `Ascent` / `Descent` to sunlit zone; in Phase 2a trim/tighten to `~9–11 s`, crop right-edge sliver, compress to `1280×720` `30 fps` `≤ 1.5 MB`).
  - **Slide 3 (Tap Sea Life for Facts & Stickers):** Draft accepted (`13.4 s` Leatherback sunlit scene with hover halos + Fact Card; trims to `~8–9 s`, crop right-edge sliver, compress `≤ 1.2 MB`). **TODO:** re-record clicking Leatherback or Lion's Mane Jellyfish (current card opened `Antarctic Krill Swarm` off Nova Scotia — separate data bug noted).
  - **Slide 4 (Quizzes & Passport Stamps):** **Accepted** (two-clip stitch: 4A completion modal → Quiz `1/10` → green `Spot on!`, crossfade into 4B tail `8/10 SILVER` stamp seal → `View Passport` → `Kame's Ocean Field Passport`; in Phase 2a trim 4B to tail, crossfade, crop bottom green sliver, compress to `1280×720` `30 fps` `≤ 1 MB`).
  - **Slide 5 (Ask Kame — Chat or Push-to-Talk):** **Accepted** (four-clip Giant Cuttlefish stitch: Adult Voice unlock → Story Dock listening/answer → Ask Kame drawer → Fact Card Kame handoff; in Phase 2a trim each beat to `~3–3.5 s` (`~12 s` total), crossfade, compress to `1280×720` `30 fps` `≤ 1.5 MB`).
  - **Slide 6 (Settings & Shortcuts + Highlights Handover):** **Accepted** (`29.0 s` Giant Cuttlefish backdrop → top-right menu → `Settings & Controls` walkthrough → `Expedition Shortcuts` sheet; zero stale `Screensaver` labels; in Phase 2a trim to `~9–11 s` starting at menu click, crop bottom 1–2 px green strip, compress to `1280×720` `30 fps` `≤ 1.5 MB`).

## 3. Track Checklists

### Track A — UI, Routing & State Edge Cases
- [x] **Omitted vs. Explicit Inputs (Tri-State):** Legacy `localStorage` settings containing an old `idleReel` field are ignored cleanly without resetting other settings. Quick Tour `seen` flag is persisted separately (or as an optional boolean) so saving unrelated settings never resets `seen` to `false`.
- [x] **Idempotency & Re-Entry:** Clicking **Quick Tour** in Settings while already open is a no-op (does not stack overlays); pressing `Watch Episode Highlights →` closes Quick Tour cleanly before launching Episode Highlights without restarting an already-active reel.
- [x] **History & Focus Hygiene:** Opening/closing Quick Tour never pushes browser history entries (`Esc` closes the modal layer before backing out of Atlas). Focus moves into the modal on open (e.g., close `×` or dialog container) and returns cleanly to the triggering Settings row button (or Atlas focus target on first-load dismiss) on close.
- [x] **Panel-Swap Consistency:** Replaying Quick Tour from `#settings-popover` closes the popover before showing the modal so two overlays do not overlap. In Episode Highlights, the Candidate C top-left title (`pointer-events: none`) stays cleanly separated from the top-right red `#btn-screensaver-dismiss` (`×`) button on both `1280×800` desktop and `390×844` mobile.

### Track B — Visual, Simulation & Standards Retrofit
- `N/A — no simulation, physics, canvas creature rendering, or narration changes` *(Candidate C title uses bundled `Outfit` font per `canvas-callouts-spec.md` and respects `pointer-events: none`.)*

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-20 | 576 / 576 passed (0 failures) |
| Live browser check (`1280×800` & `390×844`; routing/`Esc`/Back if Track A) | PASS | 2026-12-20 | `npm run test:ui`: 49 / 49 passed (`UI_SMOKE_SUMMARY` 47/47, score 0); live walk on Antigravity `:8129` |
| Local checkpoint commit (`feat(quick-tour): implemented`) | Done | 2026-12-20 | `c18ffba` (clean git tree before review) |
| `/check-code 20261220` | PASS | 2026-12-20 | Reviewed c18ffba, fixes verified at 51876bb; Should-Fix → quick-tour-overlay-guards, quick-tour-a11y-focus-trap; deferred: C6 visual/playback/layout checks to check-ui |
| `/check-ui plans/features/quick-tour 20261220 http://localhost:8129` | PASS | 2026-12-20 | Reviewed c18ffba, fixes verified at 51876bb (Antigravity :8129); /api/health 200; Must-Fix: 0; Should-Fix → settings-popover-locator-visibility; deferred: none (initial stale-SW cache refreshed cleanly on reload) |
| `/check-feature plans/features/shipped/quick-tour http://localhost:8124` | PASS AFTER FIXES | 2026-12-20 | Reviewed c2765f6 on 20261220 (Claude :8124); Must-Fix: 1 (phone Highlights title under × dismiss); Should-Fix: eager tour media, Settings focus restore, stale README pill; report: plans/code_reviews/20261220_quick-tour_feature_check/report.md; deferred: none; blocked: T18 (rig-throttled rAF) — M1/S1–S3/N2–N3 fixed and verified via npm test + npm run test:ui |
