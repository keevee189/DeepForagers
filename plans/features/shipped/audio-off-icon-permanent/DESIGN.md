# Feature Spec: Permanent Audio-Off Icon & Disabled Hold at Quota (`audio-off-icon-permanent`)

> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` (or `plans/features/<id>/DESIGN.md`) with `Status: Exploring`. Do not modify production code until signed off (*"Fix spec approved"*). Keep in the active folder after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixes/shipped/<id>/` or `plans/features/shipped/<id>/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Approved | 2026-12-16 | "lets do the dev for this on branch 20261216-audio-off-icon-permanent. 1. yes please. static by default and pulses when someone is trying to long press Kame 2. both places. good find." + "no lets tackle both of these issues. My idea is to also test our new check-code and check-ui commands. So lets fix this and for all the fixes we did, we need to write a spec doc (we forgot :)). Lets first finish all this. that will be our passing criteria for stage 2a." |
| 2a — Build & Polish | Done | 2026-12-16 | "2a approved." |
| 2b — Checkpoint & Review | PASS | 2026-12-16 | Commit (`feat(audio-off-icon-permanent): support 0 voice limit`): d579e43 (from 2c10316) |
| Archived | Implemented | 2026-12-16 | "verified archive fix" → moved to `plans/features/shipped/audio-off-icon-permanent/` |

- **Track:** `Track A — UI / Routing / State`

## 1. Problem & Root Cause
1. **Kame Speak Button at 4/4 (`ts/voiceDock.ts`):** When the chapter voice quota is exhausted (`4/4`), `canUseVoiceHold()` returns `false`, yet `pointerdown` (lines 590–627) and `handleKeyDown()` (`K` key, lines 537–549) only guard on `this.voiceFeatureActive()`. As a result, holding Kame still starts the 600 ms progress ring (`startFillRing()`) and only reveals the red mic-off icon (`#story-voice-limit-msg`) for 2.6 s after the hold completes.
2. **Gemini Chat & Fact Card Quota Footer (`index.html`, `styles.css`):** When quota is reached, `#gemini-voice-quota` and `#fact-voice-quota` show `"Talk quota reached"` in red text without the matching red mic-off icon.
3. **Creature Fact Card Vertical Jump on Audio (`styles.css`):** On desktop, `.fact-popup` is positioned at `bottom: 118px; max-height: calc(100vh - 138px)`, whereas `.gemini-drawer` is at `bottom: 18px; max-height: min(580px, calc(100vh - 92px))`. Clicking audio (or sending a question) on `.fact-popup` closes `.fact-popup` and opens `.gemini-drawer`, causing a jarring 100 px vertical drop. (Mobile already places `.fact-popup` at `bottom: 10px`.)
4. **Fact Card → Chat Drawer White-to-Blue Flash (`styles.css`):** `.fact-popup` has a large white `.fact-paper` body, whereas `.gemini-drawer` has a transparent `.gemini-messages` area over `--gd-frame` (ocean blue) when empty, so `.gemini-empty-hint` sits on a blue background and makes the card flip from mostly-white to mostly-blue when clicking audio on a creature fact card.

## 2. Proposed Fix & Files Touched
1. **`ts/voiceDock.ts`:**
   - Gate `0 (Test: Text only)` and `1 (Test: 1 conversation)` options in `#settings-voice-limit-select` to `?test=true` mode (`isVoiceTestMode()`) via `syncSettingsUi()`, updating `testLimitOverride` in-memory on change without overwriting `localStorage`; regular settings keep `4`, `6`, `8`.
   - Support `0` in `loadVoiceQaSettings()`, `isAtLimit()`, `computeVoiceBudgetRing()`, and `syncVisibility()` so voice can start already exhausted (`0/0`) from the get-go in `?test=true` mode (disabling long-press and showing the red mic-off icon immediately).
   - In `syncVisibility()`: when `voiceFeatureActive && ring.exhausted`, permanently show `storyVoiceLimitMsg` (removing `.hidden` and keeping it static by default) instead of hiding it after 2.6 s; hide it when quota is not exhausted or voice is inactive.
   - In `bindEvents()` (`pointerdown`) and `handleKeyDown()` (`K`): when `this.isBudgetExhausted()` is true, **do not** start the 600 ms hold ring (`startFillRing()`). Instead, start a short tap-guard timer (~200 ms) so quick taps to open text chat don't flash the icon; if held past ~200 ms (or when `pointerup` / `pointercancel` / `keyup` clears it), trigger a pulse/on-off animation class (`.is-pulsing`) on `storyVoiceLimitMsg` for ~1.1 s (and clear any prior timer cleanly). Also handle `this.isBudgetExhausted()` in the chat/fact mic button click handler if ever triggered.
2. **`index.html`:**
   - Add the red mic-off `<svg>` icon (`stroke-width="2.6"`) inline inside `#gemini-voice-quota` and `#fact-voice-quota` alongside `<span>Talk quota reached</span>`, and bump `#story-voice-limit-msg` SVG `stroke-width` to `2.6` for bolder legibility.
3. **`styles.css`:**
   - Increase `.story-voice-limit-msg` desktop vertical offset from `top: calc(100% + 6px)` to `top: calc(100% + 14px)` for extra breathing room below Kame and the quota pill.
   - Move `.fact-popup` on desktop from `bottom: 118px; max-height: calc(100vh - 138px)` to `bottom: 18px; max-height: calc(100vh - 92px)` so it aligns with `.gemini-drawer` and does not jump vertically when audio is clicked.
   - Style `.gemini-empty-hint` as a light `--gd-paper` card (`background: var(--gd-paper)`, `border: 1px solid var(--gd-paper-border)`, `color: #1e3d4f`, `border-radius: 12px`, `padding: 10px 12px`) so `.gemini-drawer` keeps a consistent light-paper body before the first Q&A card appears.
   - Style `.voice-quota-reached` as an inline-flex/flex centered row with a small gap so the mic-off SVG aligns cleanly with `Talk quota reached`.
   - Add `@keyframes voiceLimitPulse` and `.story-voice-limit-msg.is-pulsing` (with `prefers-reduced-motion: reduce` fallback) for the on/off pulse animation when attempting a long press at 4/4.
4. **`tests/askOutLoud.test.ts`:**
   - Add/update tests verifying:
     - `storyVoiceLimitMsg` is permanently visible when `used >= limit` (`4/4`) and hidden below limit.
     - Holding Kame at `4/4` does not start the hold ring (`is-pressing`) and pulses `storyVoiceLimitMsg` after the short tap-guard threshold, while a quick tap still opens chat without pulsing.

## 3. Track Checklists
Complete the active track(s) before coding; mark an unused track `N/A — <reason>`.

### Track A — UI, Routing & State Edge Cases
- [x] **Omitted vs. Explicit Inputs (Tri-State):** No new optional flags/settings; existing `voiceFeatureActive` and `budget` state are preserved.
- [x] **Idempotency & Re-Entry:** Calling `syncVisibility()` repeatedly at `4/4` idempotently keeps `storyVoiceLimitMsg` visible without resetting an active pulse or chapter state.
- [x] **History & Focus Hygiene:** No overlay or history changes; tap on Kame still opens/closes chat normally, and `storyVoiceLimitMsg` has `pointer-events: none`.

### Track B — Visual, Simulation & Standards Retrofit
`N/A — UI dock/chat DOM feedback only; no canvas rendering, physics, or narration changes.`

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS (511/511) | 2026-12-16 | Clean typecheck, build, and full test suite (at `f6b89fe`) |
| Live browser check (`1280×800` & `390×844`; routing/`Esc`/Back if Track A) | PASS | 2026-12-16 | Verified via `/check-ui` on `http://localhost:8123/` |
| Local checkpoint commit (`feat(audio-off-icon-permanent): gate 0 and 1 voice limit options to ?test=true`) | PASS | 2026-12-16 | `f6b89fe` (clean git tree before review) |
| `/check-code 20261216 plans/features/audio-off-icon-permanent` | PASS | 2026-12-16 | Reviewed `2c10316`, `d579e43`, and `f6b89fe`; Must-Fix: 0; deferred: none |
| `/check-ui plans/features/audio-off-icon-permanent 20261216 http://localhost:8123/` | PASS | 2026-12-16 | Built from `d579e43`; T1–T4, T6 PASS, T5 errors/network PASS; Must-Fix: 0; blocked: T5 rAF sampler (webview_browser worker has no page.evaluate) |
