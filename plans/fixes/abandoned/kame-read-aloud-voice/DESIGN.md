# Fix Spec: Unify Kame Read-Aloud Voice with Gemini Live (`kame-read-aloud-voice`)

> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` (or `plans/features/<id>/DESIGN.md`) with `Status: Exploring`. Do not modify production code until signed off (*"Fix spec approved"*). Keep in the active folder after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixes/shipped/<id>/` or `plans/features/shipped/<id>/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Closed (No fix needed) | 2026-12-13 | Vijay: *"we can just close that as 'no fix needed' as using gemini live might incur costs that we do not want to indulge in now"* — keeping the built-in British female `speechSynthesis` voice (`pickReadAloudVoice`). |
| 2a — Build & Polish | N/A — Won't-Fix | | |
| 2b — Checkpoint & Review | N/A — Won't-Fix | | |
| Archived | Abandoned (`plans/fixes/abandoned/kame-read-aloud-voice`) | 2026-12-13 | Moved to `plans/fixes/abandoned/` per `AGENTS.md`. |

- **Track:** `Track A — UI / Routing / State`
- **Governing standards (if Track B):** N/A — audio playback / UI state only.

## 1. Problem & Root Cause
Inside the Kame chat panel (`#gemini-drawer`), Kame speaks in two different voices:
- **Voice Q&A (hold-to-talk):** Streams Gemini Live audio using the `Kore` (`en-AU`) voice (`ts/server.ts`, `ts/liveVoiceClient.ts`).
- **Read aloud button on text replies (`ts/ui/controllers.ts`):** Uses `window.speechSynthesis` via `pickNaturalistVoice()` (`ts/narrator.ts`), which falls back to the OS/browser's local TTS voice — sounding like a completely different character in the same panel.

## 2. Proposed Fix & Files Touched
- **Unified voice when online & Gemini-enabled:** When the user taps **Read aloud** on a Kame chat bubble while online, synthesize/stream the reply in Kame's `Kore` (`en-AU`) voice (via Gemini Live or a dedicated TTS endpoint, without counting against the child's voice-question budget), with `window.speechSynthesis` kept as the instant offline/rate-limit fallback.
- **Files to inspect/modify:** `ts/ui/controllers.ts`, `ts/liveVoiceClient.ts`, `ts/server.ts`, `tests/askOutLoud.test.ts` / `tests/chat.test.ts`.
- **Open design question for Fix Spec review (Recommendation: Gemini Interactions TTS API):**
  - **Recommended:** Add a dedicated `POST /api/tts` endpoint using `@google/genai` `client.interactions.create` with `model: 'gemini-3.8-flash-tts'`, `response_format: { type: 'audio' }`, `generation_config: { speech_config: [{ voice: 'Kore' }] }`, and `speech_metadata` style annotation (matching `scripts/generate-narration.mjs` and the `Kore` `en-AU` voice in `ts/server.ts:484`).
  - **Why not Gemini Live verbatim-read:** Avoids verbatim drift (Live can paraphrase or add filler), avoids `/api/live-token` rate-limit contention, and leaves `ChapterQuestionBudget` untouched.
  - **Fallback:** Keep `window.speechSynthesis` (`pickReadAloudVoice`) as the instant fallback when offline, unconfigured, or rate-limited.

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
