# Fix Spec: Unify Kame Read-Aloud Voice with Gemini Live (`kame-read-aloud-voice`)

> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` (or `plans/features/<id>/DESIGN.md`) with `Status: Exploring`. Do not modify production code until signed off (*"Fix spec approved"*). Keep in the active folder after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixes/shipped/<id>/` or `plans/features/shipped/<id>/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Exploring | 2026-12-12 | Filed during `kame-hold-to-talk` 2a review: same Kame panel uses two different voices (Live `Kore` vs. browser `speechSynthesis`). |
| 2a — Build & Polish | Pending | | |
| 2b — Checkpoint & Review | Pending | | Commit (`fix(kame-read-aloud-voice): implemented`): |
| Archived | Pending | | |

- **Track:** `Track A — UI / Routing / State`
- **Governing standards (if Track B):** N/A — audio playback / UI state only.

## 1. Problem & Root Cause
Inside the Kame chat panel (`#gemini-drawer`), Kame speaks in two different voices:
- **Voice Q&A (hold-to-talk):** Streams Gemini Live audio using the `Kore` (`en-AU`) voice (`ts/server.ts`, `ts/liveVoiceClient.ts`).
- **Read aloud button on text replies (`ts/ui/controllers.ts`):** Uses `window.speechSynthesis` via `pickNaturalistVoice()` (`ts/narrator.ts`), which falls back to the OS/browser's local TTS voice — sounding like a completely different character in the same panel.

## 2. Proposed Fix & Files Touched
- **Unified voice when online & Gemini-enabled:** When the user taps **Read aloud** on a Kame chat bubble while online, synthesize/stream the reply in Kame's `Kore` (`en-AU`) voice (via Gemini Live or a dedicated TTS endpoint, without counting against the child's voice-question budget), with `window.speechSynthesis` kept as the instant offline/rate-limit fallback.
- **Files to inspect/modify:** `ts/ui/controllers.ts`, `ts/liveVoiceClient.ts`, `ts/server.ts`, `tests/askOutLoud.test.ts` / `tests/chat.test.ts`.
- **Open design question for Fix Spec review:** Gemini Live verbatim-read prompt vs. Gemini TTS API (`generateContent` with audio output) to avoid verbatim drift and `/api/live-token` rate-limit contention.

## 3. Track Checklists
Complete the active track(s) before coding; mark an unused track `N/A — <reason>`.

### Track A — UI, Routing & State Edge Cases
- [ ] **Omitted vs. Explicit Inputs (Tri-State):** Preserve existing audio/mute and voice settings; Read aloud must not mutate `voiceQaEnabled` or `ChapterQuestionBudget`.
- [ ] **Idempotency & Re-Entry:** Tapping **Read aloud** while already speaking stops playback cleanly; tapping another bubble stops the previous one first.
- [ ] **History & Focus Hygiene:** Closing the drawer or starting a new voice turn cancels active Read aloud playback without altering browser history.

### Track B — Visual, Simulation & Standards Retrofit
N/A — no canvas, simulation, or visual rendering changes.

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | |
| Live browser check (`1280×800` & `390×844`; routing/`Esc`/Back if Track A) | | | |
| Local checkpoint commit (`fix(kame-read-aloud-voice): implemented`) | | | Clean git tree before review |
| `/check-code <base-branch> plans/fixes/kame-read-aloud-voice` | | | Reviewed sha; Must-Fix resolved and re-checked to `PASS`; deferred items |
| `/check-ui plans/fixes/kame-read-aloud-voice <base-branch> <url>` (whenever shipped files changed; else `N/A — nothing shipped changed`) | | | Fresh build; Must-Fix resolved and re-checked to `PASS` |
