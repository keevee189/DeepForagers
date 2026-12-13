# Fix Spec: Bug Bag (`20261213_bug_bag`)

> **How to use:** Bucket fix spec for small bugs fixed on `20261213_bug_bag`. Each bug gets its own entry below with problem, root cause, proposed fix, and files touched. Keep in `plans/fixes/20261213_bug_bag/` until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixes/shipped/20261213_bug_bag/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Exploring | 2026-12-13 | Bucket created for `20261213_bug_bag` |
| 2a — Build & Polish | Pending | | |
| 2b — Checkpoint & Review | Pending | | Commit (`fix(20261213_bug_bag): implemented`): |
| Archived | Pending | | |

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
- **Proposed Fix:**
  1. Buffer captured 16 kHz PCM chunks during `holding` while `ensureConnected()` / `activityStart` is still pending (bounded pre-roll queue), and flush them immediately after `realtimeInput: { activityStart: {} }` is sent.
  2. Run `ensureMicStream()` and `ensureConnected()` in parallel (or kick off `ensureConnected()` as soon as the hold starts) so the WebSocket handshake doesn't wait behind `getUserMedia`.
- **Files Touched:** `ts/liveVoiceClient.ts` (and unit tests in `tests/`).

## 2. Track Checklists
Complete the active track(s) before coding each bug; mark an unused track `N/A — <reason>`.

### Track A — UI, Routing & State Edge Cases
- [ ] **Omitted vs. Explicit Inputs (Tri-State):** Omitted optional flags (`null`/`undefined`) preserve existing user state (`localStorage`, active toggles) rather than resetting to `false`.
- [ ] **Idempotency & Re-Entry:** Firing a route, action, or `popstate` for the *already active* experience preserves in-flight state (chapter, elapsed progress).
- [ ] **History & Focus Hygiene:** Subsidiary/overlay transitions avoid flooding browser history and move focus out of newly hidden elements.

### Track B — Visual, Simulation & Standards Retrofit
- [ ] **Applicable `rules/standards/*.md` invariants:** Every touched standard's checklist items verified ($C^0$ seam continuity, `≥ 3.0 s` narration headroom, `state.time` ambient motion, live-HUD pill clearance via `exclusions`, Tier A/B/C 3D shading + crowd sprite caching, `1 - 0.74 * xa` X-Ray fade).
- [ ] **Factual claims & telemetry:** Any new/changed copy or numbers are backed by verified sources (matching the episode's Science Claims Table if present).

## 3. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | |
| Live browser check (`1280×800` & `390×844`; routing/`Esc`/Back if Track A) | | | |
| Local checkpoint commit (`fix(20261213_bug_bag): implemented`) | | | Clean git tree before review |
| `/check-code 20261213 plans/fixes/20261213_bug_bag` | | | Reviewed sha; Must-Fix resolved and re-checked to `PASS`; deferred items |
| `/check-ui plans/fixes/20261213_bug_bag 20261213 <url>` | | | Fresh build; Must-Fix resolved and re-checked to `PASS` |
