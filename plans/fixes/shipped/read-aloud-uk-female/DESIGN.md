# Fix Spec: Read aloud in UK English Female (`read-aloud-uk-female`)

> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` with `Status: Exploring`. Do not modify production code until signed off (*"Fix spec approved"*). Keep in the active folder after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixes/shipped/<id>/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Approved | 2026-12-12 | Vijay: "fix spec approved. Please implement it" |
| 2a — Build & Polish | Approved | 2026-12-12 | Vijay: "2a approved" |
| 2b — Checkpoint & Review | PASS | 2026-12-13 | Commit (`fix(read-aloud-uk-female): implemented`): `098e181` → `b7c5374` |
| Archived | Archived | 2026-12-12 | Vijay: "Yes please." |

- **Track:** `Track A — UI / Routing / State`
- **Governing standards (if Track B):** N/A, no canvas changes.

## 1. Problem & Root Cause
The Kame chat has two voices. A spoken question (Ask Out Loud, Gemini Live) is answered in Gemini's prebuilt female voice "Kore" (`ts/liveVoiceClient.ts:382`). The 🔊 Read aloud button on a typed answer (`_toggleSpeakGeminiReply`, `ts/ui/controllers.ts:~2337`) uses the browser's Web Speech voice, chosen by `pickNaturalistVoice` (`ts/narrator.ts:74`), which deliberately ranks "Google UK English Male" and male names (Daniel, Arthur, Oliver) highest, and also lowers pitch (`0.96`). So the same guide, Kame, speaks with two different genders and accents.

`pickNaturalistVoice` is also used for the story narrator's speech fallback (`ts/narrator.ts:546`); that voice is out of scope and must not change.

## 2. Proposed Fix & Files Touched
1. **New picker `pickReadAloudVoice(voices)`** in `ts/narrator.ts` (next to `pickNaturalistVoice`, which stays unchanged for the narrator). Preference order:
   1. Name contains "Google UK English Female" (desktop Chrome; online voice).
   2. Known female en-GB voices by name: Edge "Libby", "Sonia", "Maisie" (Microsoft ... Online (Natural)); Apple "Kate", "Serena", "Stephanie", "Martha".
   3. Any other `en-GB` voice whose name is not on a known-male list (Male, Daniel, Arthur, Oliver, Ryan, Thomas, George).
   4. Fallback: today's `pickNaturalistVoice` result.
   Decision D1: UK only. No Australian voices in the list (Vijay: "lets just do uk english female"); Chrome on desktop has no Google Australian voice anyway.
2. **Use it in read aloud only.** `_toggleSpeakGeminiReply` calls `pickReadAloudVoice`, and its `pitch` goes from `0.96` to `1.0` (the lower pitch was tuned for the male voice). `rate` stays `0.96`.
3. **Voice list not loaded yet.** Chrome returns `[]` from `getVoices()` until `voiceschanged` fires. Read the list again on `voiceschanged` and cache the pick; if the list is still empty at the first tap, speak with `lang = 'en-GB'` (as today) rather than wait.
4. **Online-only voice.** "Google UK English Female" is a network voice: offline, or if an utterance errors before it starts, retry that chunk once with the next voice in the list. The existing chunking (`splitSpeechChunks`) already avoids Chrome's long-utterance cut-off.
5. **Voice-generated answers also get Read aloud.** `appendVoiceTurnToDrawer` attaches the same `.gemini-bubble-footer` **Read aloud** button (via a shared helper with the text-chat stream) whenever browser speech is supported and the answer is non-empty.

### Files
`ts/narrator.ts`, `ts/ui/controllers.ts`, `tests/` (narrator voice-picker unit tests next to the existing `pickNaturalistVoice` tests, if any).

### Known limitation (accepted)
On Android Chrome (Vijay's Pixel 10) voices are usually named by language only (no gender in the name), so step 3 picks the phone's default en-GB voice, which may be male. The Web Speech API exposes no gender field. Possible later follow-up, not in this fix: a "Read-aloud voice" picker in Settings, or reading aloud with Gemini text-to-speech in the "Kore" voice for one true voice.

## 3. Track Checklists
### Track A — UI, Routing & State Edge Cases
- [x] **Omitted vs. Explicit Inputs (Tri-State):** no new settings; empty voice list falls back to `lang = 'en-GB'`.
- [x] **Idempotency & Re-Entry:** tapping Read aloud on another reply stops the current one (unchanged); `voiceschanged` firing mid-speech doesn't restart speech.
- [x] **History & Focus Hygiene:** unchanged.

### Track B
N/A, no canvas changes.

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS (447/447) | 2026-12-12 | Unit tests: fake voice lists for desktop Chrome (picks Google UK English Female), Edge (Libby/Sonia), macOS/iOS (Kate/Serena), Android (generic en-GB names → first non-male en-GB), empty list, offline fallback; narrator still picks the same voice as before (`pickNaturalistVoice` unchanged). |
| Live browser check (`1280×800` Chrome desktop on port 8124; Vijay on Pixel 10) | PASS | 2026-12-12 | Read aloud on typed & voice Kame answers; 0 console/page errors; Vijay verified voice on live app. |
| Local checkpoint commit (`fix(read-aloud-uk-female): implemented`) | PASS | 2026-12-12 | `098e181` (fixes at `b7c5374`) |
| `/check-code f8366fe` | PASS | 2026-12-13 | Reviewed 098e181, fixes verified at b7c5374; deferred: none |
| `/check-ui plans/fixes/read-aloud-uk-female f8366fe http://localhost:8124` | PASS | 2026-12-13 | Reviewed b7c5374 (built from b7c5374); Must-Fix: 0; deferred: post-stream auto-scroll clips Read aloud footer until scrolled (Should-Fix); live TTS audio/mic turn in Listen checks |
