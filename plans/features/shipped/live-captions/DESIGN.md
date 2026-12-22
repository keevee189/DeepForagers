# Feature Spec: Live Captions (`live-captions`)

> **How to use:** Copy to `plans/features/<id>/DESIGN.md` with `Status: Exploring`. *"Spec approved"* moves `Fix Spec` to `Implementation Ready` and commits the spec locally (`spec(<id>): approved`), then stops. Do not modify production code until *"Start implementation"* (Phase 2a). Keep in the active folder after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/features/shipped/<id>/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-19 | *"spec approved"* — ready for Phase 2a |
| 2a — Build & Polish | Done | 2026-12-22 | *"looks excellent."* — strict either/or CC mode, quiet Kame badge, inline pulsing-red `CC` badge |
| 2b — Checkpoint & Review | PASS | 2026-12-22 | Commits `abc95b7` / `f47f7bc`; `/check-code` `PASS`; `/check-ui` `PASS` (blocked: `T6` rig-throttled rAF) |
| Archived | Implemented | 2026-12-22 | Archived to `plans/features/shipped/live-captions/` |

- **Track:** `Track A — UI / Audio Sync / Accessibility / State` *(Track B: `N/A — no simulation physics, creature rendering, or narration audio file changes`)*
- **Decision Log:**
  - `2026-12-19` · Ideation · **Reuse the existing Story Dock body slot** — zero extra subtitle bar or HUD chrome! Keep the Story Dock's chapter title/kicker intact above it; swap only the body text to the live spoken caption while active · Rejected: separate floating Netflix/BBC strip stacked above the Story Dock (adds visual clutter and forces readers to reconcile two different paragraphs).
  - `2026-12-19` · Ideation · **3-tier unified transcript priority:** (1) **Kame Talk Live** transcript (highest priority) → (2) **Documentary Narration** live caption → (3) **Existing static chapter summary** fallback when quiet or when `Live Captions (CC)` is OFF · Turns the Story Dock into the app's single, cohesive live audio-translation surface.
  - `2026-12-19` · Ideation · **`Live Captions (CC)` defaults to ON** (`localStorage` persisted) and lives inside **Settings right next to Documentary Voiceover / Commentary** (no extra button cluttering the Story Dock).
  - `2026-12-19` · Ideation · **Muted classroom support:** Even when Commentary / Audio is OFF, leaving **`CC` ON** still displays each narration cue's text for its natural reading window before fading back to the static chapter summary.
  - `2026-12-19` · Ideation · **Drop legacy `?kiosk=1` / auto-screensaver pairing** from `plans/features/ideas.md` since `quick-tour` retires the auto-idle screensaver.
  - `2026-12-20` · Spec Patch · Specify silent-caption lifecycle in `DocumentaryNarrator`: freeze/resume the reading timer on `suspend('pause')` / `resumeInterrupted()` (everything pauses); keep `narrator.isBusy === true` during active silent captions so chapter/completion timing is identical whether voice is ON or OFF; and skip live captions at `2×` speed (`speedMultiplier >= 2`, clearing on `suspend('fast_forward')`) to match voice behavior. Cap the Story Dock live-caption slot to **2 lines max**, rolling to show only the **last 2 lines** (audio-stream style) so the dock never grows upward. Also fix `ts/ui/hud.ts` → `ts/ui/controllers/hud.ts`, rename Settings modal → `#settings-popover`, and add Section 4 Verification table. *(User: "2. yes. it can only be 2 lines long. after that it needs to only show the last 2 lines... / 3. yes / 1a: option a please. everything pauses / 1b: same behavior from animation (timing) with both voice on and voice off / 1c: option A... at 2x there is no voice and no voice captions")*
  - `2026-12-21` · Spec Patch · **Captions follow the Story Panel switch:** while the Story Panel is off, captions count as off (§2.D). Carries over the rule agreed in [story-panel-toggle](../shipped/story-panel-toggle/DESIGN.md) (*"Hide with the panel"*), which that spec left to whichever feature is built second. *(User: "yes yes. lets add it.")*
  - `2026-12-22` · Phase 2a Polish · **Strict either/or Story Dock mode & quiet Kame badge:** When `Live Captions (CC)` is ON (default ON, with Story Panel ON), the Story Dock body shows **only** documentary voiceover captions — holding the latest caption until the next cue replaces it (never falling back to the static chapter summary; cleared on new trip or `2×` fast-forward). When `CC` is OFF, the Story Dock shows the default static chapter summaries. Gemini / Dive Story Log continues archiving only the static story summaries for full Q&A context. While `CC` is active, Kame's numeric message counter (`#story-archive-count`) is hidden and `.story-fly-ghost` pills are suppressed (Kame stays clickable to open Dive Story Log / Ask Kame). *(User: "1. we should have a separate option under voice commentary (cc = true| false). If cc is on, only the voice commentary will be in the story box. If it is false, we will show the default static chapter summary / 2. But in the gemini chat, we will only use the story static summary. / 3. Also the kame should not count the messages (disable the message counter) when cc = true" · "1. yes. that is how other CC systems work, right? / 2. sure.")*
  - `2026-12-22` · Phase 2a Polish · **Glowing `CC` indicator badge:** Show a pulsing translucent red squared `CC` box (`#caption-indicator`, `border-radius: 4px`, bold white text, `1.5s` pulse) inline to the left of `#story-text` whenever `CC` is active (`liveCaptions && storyPanel`), keeping `#narrator-wave` strictly for live voiceover audio. *(User: "1. can we have it as a translucent red box wth white fonts. also a bit more squarey (not so much border radius) / 2. also can we align it to the bottom left. might fit well with the text" · "is it glowing:). I cannot see it. Also. may be we do not need a line brreak between the icon and text (what do you think?).")*

## 1. Problem & Goal
- Right now, **Documentary Narration** (`ts/content.ts` `NARRATION_CUES`, spoken by `DocumentaryNarrator` in [ts/narrator.ts](../../../ts/narrator.ts)) and the **Story Dock** summary ([ts/ui/episodeChapterStory.ts](../../../ts/ui/episodeChapterStory.ts)) are **different scripts** — and Hero Dives fire extra mid-dive cues (oxygen/heart-rate drops, echolocation clicks, prey catches, surfacing) that never appear in the Story Dock text.
- Visitors on muted devices, in noisy classrooms, or who prefer reading along miss the exact documentary commentary — yet adding a *second* bottom subtitle bar would clutter an already rich HUD.
- **Live Captions** solves both cleanly by turning the existing **Story Dock body slot** into the app's single unified caption surface for **both Kame Talk Live and Documentary Narration**.

## 2. Proposed Design & Files Touched

### A. Narrator Caption Callback (`ts/narrator.ts`)
- Extend `DocumentaryNarratorOptions` (alongside existing `onSpeakingChange?: (speaking: boolean) => void`) with:
  ```ts
  onCaptionChange?: (caption: { id: NarrationCueId; text: string } | null) => void;
  ```
- When a cue begins speaking: emit `{ id: cue.id, text: cue.text }`.
- When a cue finishes, is interrupted by a `major` cue, or is stopped/reset: emit `null` (or replace immediately with the interrupting cue).
- **Muted / Commentary-OFF silent caption mode:**
  - When `narrator.enabled === false` **and** `liveCaptionsEnabled === true`, emit the cue text for a deterministic reading window (using the cue's known audio duration when available, or a pure reading-rate fallback `clamp(words * 0.36 + 1.5, 4.0, 9.0)` seconds), then emit `null` so the Story Dock returns smoothly to the static chapter summary.
  - **Pause / Fact Card:** Freeze the remaining reading-window timer on `suspend('pause')` and resume the remaining time on `resumeInterrupted()` (everything pauses).
  - **Identical animation timing (`isBusy`):** Keep `narrator.isBusy === true` while a silent caption is active so `clampEpisodeDtForNarration` and `stepCompleteChimeWait` produce identical chapter/completion timing whether voice is ON or OFF (and clear cleanly on chapter jump / episode exit).
  - **`2×` fast-forward:** Mirror audio narration — skip cues at `speedMultiplier >= 2` and clear active silent captions on `suspend('fast_forward')`, falling back to the static chapter summary until speed drops below `2×`.
  - Never trigger Web Audio or Web Speech API when Commentary is OFF — silent captioning produces zero sound.

### B. Unified Story Dock Priority & Smooth Crossfade (`ts/ui/controllers/hud.ts` / `ts/app.ts`)
- Maintain a pure helper `resolveStoryDockBodyText(input)` with strict **either/or** precedence:
  1. **Kame Talk Live active** → render Kame's live transcript (unchanged behavior).
  2. **`liveCaptionsEnabled && storyPanelVisible`** → render **only** the active/held documentary narration caption (holding the latest line until replaced by the next cue; cleared on new trip or `2×` fast-forward — never falls back to the static chapter summary).
  3. **Otherwise (`CC` OFF or Story Panel hidden)** → render the existing static chapter summary.
- Gemini / Dive Story Log continues archiving only the static story summary beats for full Q&A context.
- While `CC` is active (`liveCaptionsEnabled && storyPanelVisible`), hide Kame's numeric message counter (`#story-archive-count` via `.is-cc-active`) and suppress `.story-fly-ghost` pills while keeping Kame clickable.
- Enforce a **strict 2-line max height** on the Story Dock live-caption slot: when a caption exceeds 2 lines, roll it to show only the **latest 2 lines** (audio-stream style), paired with a subtle opacity crossfade so longer cues never push the Story Dock upward over the canvas on desktop (`1280×720` / `1440×900`) or mobile (`390×844`).
- Respect `prefers-reduced-motion: reduce` (instant swap instead of fade).

### C. Settings Toggle (`index.html`, `ts/app/settings.ts`)
- Add `liveCaptionsEnabled: boolean` (default **`true`**) to persisted user settings (`localStorage`).
- Add a **`Live Captions (CC)`** toggle row inside `#settings-popover` **right next to Documentary Voiceover / Commentary**.
- Toggling `CC` OFF immediately restores the static chapter summary (unless Kame Talk Live is actively speaking); toggling `CC` ON immediately shows any active cue caption.

### D. Story Panel Off (`storyPanel === false`)
- Captions show inside the story panel, so they are active only when **`liveCaptionsEnabled && storyPanel`**. Use this combined value wherever sections A and B check `liveCaptionsEnabled`.
- While the panel is off: no caption text and **no silent-caption reading timer** (so no `isBusy` hold from it). Turning the panel off mid-caption clears the active caption, the same as toggling `CC` OFF.
- The **`Live Captions (CC)`** row in `#settings-popover` is disabled with the note **`Needs Story Panel`**.
- The saved `liveCaptionsEnabled` choice is never changed by the panel switch (Settings or `B`); it applies again when the panel is turned back on.
- Kame's conversation box beside Kame is unaffected: it still shows Kame's answers with the panel off.

### Exact Files Likely Touched
- `ts/narrator.ts` — add `onCaptionChange` callback + silent reading-window timer when `liveCaptionsEnabled && !commentaryEnabled` (with pause/resume timer freezing, `isBusy` timing parity, and `2×` skip).
- `ts/app/settings.ts` — persist `liveCaptionsEnabled` (default `true`) and wire the Settings toggle right beside Commentary.
  - Also disable the `CC` row with `Needs Story Panel` while `storyPanel` is off, without changing the saved choice (§2.D).
- `ts/app.ts` / `ts/ui/controllers/hud.ts` — add pure `resolveStoryDockBodyText()` enforcing Kame → Narration → Chapter Summary priority and update the Story Dock body cleanly without resetting the chapter title/kicker.
- `index.html`, `styles.css` — add **`Live Captions (CC)`** toggle next to Documentary Voiceover in `#settings-popover`; add gentle crossfade and strict 2-line rolling caption cap for the Story Dock body slot (`@media (prefers-reduced-motion)` safe).
- `tests/liveCaptions.test.ts` *(new unit test)* — verify 3-tier precedence (Kame overrides Narration overrides Summary), `CC` default ON, `CC` OFF fallback, muted-classroom silent timer duration bounds, pause/resume timer freeze, `isBusy` timing parity, `2×` skip, clean cancellation on chapter switch / episode exit, and Story Panel off (no caption, no silent timer, row disabled, saved choice returns with the panel).
- `REQUIREMENTS.md`, `README.md` — document **`Live Captions (CC)`** in Settings and the unified Story Dock behavior.

## 3. Track Checklists

### Track A — UI, Audio Sync, Accessibility & State
- [x] **Zero Extra HUD Chrome:** Reuses the existing Story Dock body slot; no second bottom bar or floating strip added.
- [x] **Clear 3-Tier Precedence:** Kame Talk Live always wins → Documentary Narration caption when `CC` is ON → static chapter summary fallback.
- [x] **Muted Classroom Parity:** With Commentary OFF and `CC` ON, timed captions still play silently with zero audio output, freeze/resume on pause (`suspend('pause')` / `resumeInterrupted()`), keep `narrator.isBusy === true` for identical chapter/completion timing, skip at `2×` speed, and clear cleanly on chapter-jump/exit.
- [x] **No Layout Jump:** Strict 2-line rolling caption cap (showing only the latest 2 lines, audio-stream style) + gentle crossfade prevent Story Dock bounce or upward growth on desktop and `390×844` mobile; `prefers-reduced-motion` disables the transition.
- [x] **Defaults & Persistence:** `Live Captions (CC)` defaults to **`true`** and persists in `localStorage` right beside Documentary Voiceover / Commentary.
- [x] **Story Panel Off:** Captions count as off, with no text and no silent timer; the `CC` row is disabled with `Needs Story Panel`; the saved choice returns with the panel (§2.D).
- [x] **No Auto-Screensaver Coupling:** Legacy `?kiosk=1` / `screensaver.ts` pairing intentionally excluded.

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-22 | `632 / 632` unit tests passed (`0` failures); `npm run test:ui` `52 / 52` passed before polish checkpoint |
| Live browser check (`1280×800` & `390×844`; strict either/or, 2-line rolling captions, pause freeze, `2×` skip, `#settings-popover` toggle, Story Panel off and on again) | PASS | 2026-12-22 | Verified live on Antigravity `:8129` (`f47f7bc`) — `T1`–`T5` & `T7` passed |
| Local checkpoint commit (`feat(live-captions): implemented`) | PASS | 2026-12-22 | `abc95b7` (+ fix commit `f47f7bc`) |
| `/check-code 20261222` | PASS | 2026-12-22 | Reviewed `abc95b7`, fixes verified at `f47f7bc`; Must-Fix: 0 (fixed `SHELL_CACHE` v162→v163 & `?v=` bumps + step-jump caption clear); Should-Fix → `live-captions-voice-exit-sync`, `live-captions-edge-unit-tests`; deferred: visual glow, 2-line rolling scroll & mobile layout (check-ui) |
| `/check-ui plans/features/live-captions 20261222 http://localhost:8129` | PASS | 2026-12-22 | Fresh build `f47f7bc` on Antigravity `:8129`; `T1`–`T5` & `T7` `PASS`, `0` console/page/network errors; Must-Fix: 0; deferred: none; blocked: `T6` (rig-throttled rAF: Atlas `87.1%`, `82.6 ms`, `564` samples) |
