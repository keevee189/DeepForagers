# Fix Spec: Bug Bag (`20261213_bug_bag`)

> **How to use:** Bucket fix spec for small bugs fixed on `20261213_bug_bag`. Each bug gets its own entry below with problem, root cause, proposed fix, and files touched. Keep in `plans/fixes/20261213_bug_bag/` until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixes/shipped/20261213_bug_bag/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Approved | 2026-12-13 | User: "awesome. lets start the implementation :)" |
| 2a — Build & Polish | Approved | 2026-12-13 | User: "yes both are fixed. all good now. lets go to 2b" |
| 2b — Checkpoint & Review | PASS | 2026-12-13 | Commit (`fix(20261213_bug_bag): implemented`): `b1ac309` → fixes verified at `14597e5` |
| Archived | Shipped | 2026-12-13 | User: "verified archive the fix" |

- **Track:** `Both` *(per-bug applicability noted in each entry)*
- **Governing standards (if Track B):** [`dimensional-rendering-spec.md`](../../../rules/standards/dimensional-rendering-spec.md), [`x-ray-spec.md`](../../../rules/standards/x-ray-spec.md), [`canvas-callouts-spec.md`](../../../rules/standards/canvas-callouts-spec.md), [`episode-pacing-and-continuity-spec.md`](../../../rules/standards/episode-pacing-and-continuity-spec.md), [`episode-platform-and-ux-spec.md`](../../../rules/standards/episode-platform-and-ux-spec.md)

## 1. Bugs & Fixes

### Bug 1: Unify Kame text chat Q&A into single `[Question + Answer]` card (matching `YOUR VOICE QUESTIONS`)
- **Track:** `Track A — UI / Routing / State`
- **Problem:** In the Story Log / Kame drawer (`ts/ui/controllers.ts`), voice Q&A renders as a compact unified card (`story-voice-qa-card` with `Asked: ...` above the answer), whereas text chat (`submitGeminiQuestion` and `appendVoiceTurnToDrawer`) renders split two-sided bubbles (`gemini-user-turn` right-aligned yellow + `gemini-model-turn` left-aligned white).
- **Proposed Fix:**
  - Replace the split `gemini-user-turn` + `gemini-model-turn` rendering in `submitGeminiQuestion` and `appendVoiceTurnToDrawer` with a unified Q&A card matching `story-voice-qa-card` aesthetics:
    - Header row: `Asked: <question>` in smaller bold/accent font, with `Copy` and `Replay` action buttons on the right.
    - Body: streams `appendFormattedChatText` live (`is-streaming`) directly below the question, or shows inline error state + `Replay` on failure.
    - Footer: `Read aloud` button when speech synthesis is available and response completes.
- **Screenshot:** [bug1-qna.jpg](./assets/bug1-qna.jpg)
- **Files Touched:** `ts/ui/controllers.ts`, `styles.css` (and any relevant tests).

### Bug 2: Ask Kame & Gemini chat mic button press/hold feedback invisible under finger on mobile
- **Track:** `Track B — Visual / Simulation / Retrofit` *(CSS animation / HUD feedback)*
- **Problem:** When pressing/holding the Ask Kame button on the Story Dock (observed on mobile and in screen recording) or the mic button in the Gemini chat window, the active/listening glow stays tight around the button border, so the user's finger completely covers the feedback.
- **Proposed Fix:** Add a radiating outward ring/ripple animation around both the Ask Kame button and the Gemini chat window's mic button on press/hold (`:active` / holding / listening state) in the same orange/gold color as the button border with high transparency (so it doesn't obscure surrounding UI), expanding out to ~`2×` the button radius (`transform: scale(2)`) with smooth fade-out so tactile feedback is clearly visible outside a fingertip on mobile.
- **Screenshot:** [bug2-kame-press.jpg](./assets/bug2-kame-press.jpg) *(keyframe from screen recording)*
- **Files Touched:** `styles.css` (and `ts/ui/controllers.ts` if a holding state class is needed).

### Bug 3: Chapter chooser (`.phase-stepper`) jumps between line 1 and line 2
- **Track:** `Track A — UI / Routing / State` *(CSS layout)*
- **Problem:** In `.story-meta-row` (using `flex-wrap: wrap`), `.phase-stepper` wraps onto a second line when `.story-phase` is long (e.g., `SUNLIGHT ZONE · 0–200M`) and sits on the first line when `.story-phase` is short (e.g., `FLUKING UP — DIVING!`), causing the chapter chooser to jump up and down across chapters on mobile (and narrower viewports).
- **Proposed Fix:** Across **both desktop and mobile** in `styles.css`, stack `.story-meta-row` (`flex-direction: column-reverse; align-items: stretch; gap: 6px;`) with `.phase-stepper { align-self: flex-end; }` so `.phase-stepper` always sits uniformly on **line 1, right-aligned**, and `.story-phase-wrap` sits on **line 2** directly above `.story-text`. This gives clean breathing room between the stepper and title and eliminates horizontal crowding and vertical jumping everywhere.
- **Screenshot:** [bug3-mobile-stepper.jpg](./assets/bug3-mobile-stepper.jpg) *(keyframe from screen recording)*
- **Files Touched:** `styles.css`.

### Bug 4: Spotlight Expeditions carousel thumbnail blank for Scalloped Hammerhead (and check other episodes)
- **Track:** `Track B — Visual / Simulation / Retrofit` *(Carousel offscreen snapshot rendering)*
- **Problem:** On the landing page `SPOTLIGHT EXPEDITIONS` carousel, `Scalloped Hammerhead — The Breath-Holding Shark` (`1 / 32`) shows a blank dark thumbnail box instead of a 2.5D snapshot.
- **Root Cause (to verify during fix):** `_renderCarouselSnapshot()` in `ts/app.ts` uses `SCREENSAVER_CLIPS[episodeId]` + `seekEpisodeToSec(...)` + `offscreenRenderer.render(snapState)`. Either the clip timestamp/camera/X-Ray state for `scalloped_hammerhead` (or other episodes) renders an empty/off-canvas frame or throws/draws black.
- **Proposed Fix:** Inspect `_renderCarouselSnapshot()` for `scalloped_hammerhead` (and audit all 32 entries) so every Spotlight Expedition card renders a crisp, centered, clearly visible 2.5D thumbnail.
- **Screenshot:** [bug4-spotlight-blank.png](./assets/bug4-spotlight-blank.png)
- **Files Touched:** `ts/app.ts` (and/or `ts/episodes.ts` / `ts/render/episodes/...` if clip timing or camera needs adjustment).

### Bug 5: First voice question drops/garbles the beginning of speech
- **Track:** `Track A — UI / Routing / State` *(Live Voice client audio buffering & connection)*
- **Problem:** On the first push-to-talk question, the beginning of the user's sentence is often missed or garbled, while subsequent questions work cleanly.
- **Root Cause (`ts/liveVoiceClient.ts:195-236`):** On the first hold, `ensureMicStream()` runs first, then `setPhase('holding')` tells the user to speak, and only *then* does `await this.ensureConnected(...)` fetch the token, open the WebSocket, and wait for `setupComplete` before sending `realtimeInput.activityStart`. All audio captured while `ensureConnected()` is in flight is dropped (not buffered), and `ensureMicStream()` + `ensureConnected()` run sequentially. On question #2+, the mic and WebSocket are already warm.
- **Proposed Fix:** Buffer captured 16 kHz PCM chunks in a bounded pre-roll queue (`MAX_PENDING_AUDIO_CHUNKS = 60`) during `holding` while `ensureConnected()` / `activityStart` is still pending, and flush them immediately after `realtimeInput: { activityStart: {} }` is sent. (`ensureMicStream()` stays first so releasing during `getUserMedia` still makes zero network calls.)
- **Files Touched:** `ts/liveVoiceClient.ts` (and unit tests in `tests/`).

### Bug 6: Kame Q&A drawer stops short of scrolling down to `Read aloud` after streaming completes
- **Track:** `Track A — UI / Routing / State`
- **Problem:** `onDelta` scrolls `geminiMessages` to `scrollHeight`, but `onDone` reveals `card.footer` (`Read aloud` button) without re-scrolling, leaving `Read aloud` clipped below the fold.
- **Proposed Fix:** Scroll `this.dom.geminiMessages.scrollTop = this.dom.geminiMessages.scrollHeight` inside `requestAnimationFrame` at the end of `onDone` after `enableSpeakButton(...)`.
- **Files Touched:** `ts/ui/controllers.ts`.

### Bug 7: Story Card box resizes/jerks when `.story-title` alternates between 1 and 2 lines
- **Track:** `Track A — UI / Routing / State` *(CSS layout stability)*
- **Problem:** `.story-text` already reserves 2 lines (`min-height: calc(1.62em * 2)`), but `.story-title` has no `min-height`, causing `.story-card` height to jump whenever a chapter title wraps to 2 lines.
- **Proposed Fix:** Reserve 2 lines on `.story-title` (`min-height: calc(1.3em * 2)` on desktop/tablet and `calc(1.24em * 2)` on mobile) so `.story-card` height stays steady across chapters.
- **Files Touched:** `styles.css`.

## 2. Track Checklists
Complete the active track(s) before coding each bug; mark an unused track `N/A — <reason>`.

### Track A — UI, Routing & State Edge Cases
- [x] **Omitted vs. Explicit Inputs (Tri-State):** No optional flag defaults changed; pre-existing state preserved.
- [x] **Idempotency & Re-Entry:** Re-opening Kame drawer or replaying a Q&A card replaces/updates in-place cleanly; `activeCarouselKey` guards async chunk-load callbacks against stale swaps.
- [x] **History & Focus Hygiene:** No history mutations; input focus restored cleanly after Q&A submit.

### Track B — Visual, Simulation & Standards Retrofit
- [x] **Applicable `rules/standards/*.md` invariants:** Radiating ripple uses `overflow: visible` + `pointer-events: none`; `.story-meta-row` stacks cleanly across desktop & mobile (`hudLayout.ts` dynamically measures `#story-card` height); Spotlight carousel awaits `ensureEpisodeChunk()` before caching.
- [x] **Factual claims & telemetry:** N/A — no science copy or telemetry numbers changed.

## 3. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-13 | 453/453 tests across 65 suites passing (re-verified at `14597e5`) |
| Live browser check (`1280×800` & `390×844`; routing/`Esc`/Back if Track A) | PASS | 2026-12-13 | Verified carousel thumbnails (no blank cards), Story Card 2-row stepper+title layout, and unified `.gemini-qa-card` on desktop & mobile |
| Local checkpoint commit (`fix(20261213_bug_bag): implemented`) | PASS | 2026-12-13 | `b1ac309` (fixes at `14597e5`) |
| `/check-code 20261213 plans/fixes/20261213_bug_bag` | PASS | 2026-12-13 | Reviewed `b1ac309`, fixes verified at `14597e5`; Must-Fix: 0; deferred: none |
| `/check-ui plans/fixes/20261213_bug_bag 20261213 http://localhost:8123` | PASS | 2026-12-13 | Reviewed `b1ac309`, re-checked at `14597e5` (`1280×800` & `390×844`: Bugs 1–4, 6–7 verified, 0 console/network errors, `390×844` reflow & Settings layering confirmed clean; 60 Hz `rAF` unmeasured due to `webview_browser` sandbox); deferred: none |
