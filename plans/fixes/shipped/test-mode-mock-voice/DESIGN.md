# Fix Spec: Test-Mode Mock Voice Flow (`test-mode-mock-voice`)

> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` (or `plans/features/<id>/DESIGN.md`) with `Status: Exploring`. Do not modify production code until signed off (*"Fix spec approved"*). Keep in the active folder after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixes/shipped/<id>/` or `plans/features/shipped/<id>/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Approved | 2026-12-16 | "fix spec approved." |
| 2a — Build & Polish | Done | 2026-12-16 | "fix spec approved." |
| 2b — Checkpoint & Review | PASS | 2026-12-16 | Commit (`fix(test-mode-mock-voice): implemented`): 289a628 |
| Archived | Implemented | 2026-12-16 | "verified archive the fix" → moved to `plans/fixes/shipped/test-mode-mock-voice/` |

- **Track:** `Track A — UI / Routing / State`

## 1. Problem & Root Cause
During `/check-ui` and headless browser QA, the browser subagent has no physical microphone or speech input (`getUserMedia` / Gemini Live WebSocket audio). While `?test=true` now exposes `0 (Text only)` and `1 (Test: 1 conversation)` in Settings to test the already-exhausted (`0/0`) state, there is no way for an automated browser test to exercise the active voice Q&A UI flow (`listening` → `thinking` → `answering` → `1/1` quota reached) end-to-end without a real mic.

## 2. Proposed Fix & Files Touched
Consolidate four UI-testing improvements from the `audio-off-icon-permanent` review:
1. **`ts/liveVoiceClient.ts` & `ts/voiceDock.ts` (`?test=true&mockVoice=1`):**
   - Add `isMockVoiceTestMode(search: string | undefined): boolean` requiring **both** `test=true` and `mockVoice=1|true` in `window.location.search` (never active in normal user sessions).
   - When mock voice mode is active, `LiveVoiceClient.startHandsFree()` skips `navigator.mediaDevices.getUserMedia` and WebSocket connection, and instead steps cleanly through `listening` (~450 ms, sample `onInputTranscript` + `onAudioLevel`) → `thinking` (~300 ms) → `answering` (~500 ms, sample `onOutputTranscript`) → `onTurnComplete` (recording `1/1` in `ChapterQuestionBudget` and transitioning Kame to exhausted) → `idle`, with `stopEarly()` / `cancelPendingStart()` clearing all mock timers cleanly.
2. **`ts/app.ts` (`?test=true` 60 Hz rAF DOM telemetry):**
   - When `isVoiceTestMode(window.location?.search)` is true, track a rolling ~10 s frame-time window in `_loop()` and publish `data-raf-smooth-pct`, `data-raf-max-ms`, and `data-raf-samples` on `#app` (`this.dom.appRoot.dataset`) every ~1 s so `webview_browser` (which has no `page.evaluate`) can read real 60 Hz smoothness metrics directly from the DOM. Zero overhead when `?test=true` is absent.
3. **`AGENTS.md` (Browser-subagent `/check-ui` testing rules):**
   - Document that browser-subagent `/check-ui` runs on voice features must use `?test=true` (`0`/`1`/`mockVoice=1`) instead of real `getUserMedia`, use explicit `pointerdown` → `wait` → `pointerup` (or `K` hold) instead of `click()` for hold gestures, and read `data-raf-smooth-pct` / `data-raf-max-ms` from `#app` when `page.evaluate` is unavailable.
4. **`plans/fixes/FIX_TEMPLATE.md` (Track A Panel-Swap Checklist):**
   - Add a concise Track A item: **Panel-Swap Consistency** (when an action swaps one floating panel for another, align anchor offsets, surface tone, and width transitions).
5. **`tests/askOutLoud.test.ts`:**
   - Add unit tests verifying `isMockVoiceTestMode()`, mock voice turn lifecycle (`listening` → `thinking` → `answering` → `idle` + `onTurnComplete`), and `stopEarly()` cancellation.

## 3. Track Checklists
Complete the active track(s) before coding; mark an unused track `N/A — <reason>`.

### Track A — UI, Routing & State Edge Cases
- [x] **Omitted vs. Explicit Inputs (Tri-State):** Omitted `mockVoice` param leaves real `LiveVoiceClient` mic/WebSocket behavior completely untouched.
- [x] **Idempotency & Re-Entry:** Calling `cancelActiveTurn()` / `Esc` during a mock voice turn clears all mock timers cleanly and returns to `idle` without recording a completed turn.
- [x] **History & Focus Hygiene:** No history or overlay changes; `Esc` cancellation follows the exact same path as real voice turns.

### Track B — Visual, Simulation & Standards Retrofit
`N/A — Test-mode voice client simulation only; no canvas rendering, physics, or narration changes.`

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS (512/512) | 2026-12-16 | Clean typecheck, build, and full test suite |
| Live browser check (`1280×800` & `390×844`; `?test=true&mockVoice=1` hold-to-talk → `1/1` exhausted) | | | |
| Local checkpoint commit (`fix(test-mode-mock-voice): implemented`) | PASS | 2026-12-16 | `289a628` (clean git tree before review) |
| `/check-code 20261216 plans/fixes/test-mode-mock-voice` | PASS | 2026-12-16 | Reviewed `289a628`; Must-Fix: 0; deferred: none |
| `/check-ui plans/fixes/test-mode-mock-voice 20261216 <url>` | N/A — skipped per user | 2026-12-16 | User requested `/check-code` only ("just run check-code on it. no need for check-ui") |
