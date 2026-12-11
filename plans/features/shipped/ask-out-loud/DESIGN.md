# Product Feature: Ask Out Loud — push-to-talk voice questions (`ask-out-loud`)

> First entry in `plans/features/`. Folder layout and `FEATURE_TEMPLATE.md` are still being agreed (thread "Brighten the Story Log look", Dec 11); this doc follows the fix template's gates until then. Source idea: `plans/episodes/ideas.md` Idea 16.

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Feature Spec | Approved | 2026-12-11 | Vijay: "spec approved, implement it." |
| Transcript spike | Passed | 2026-12-11 | `gemini-4-live` + `Kore` hit `1822 ms` first audio (`351 ms` input transcript); `voice_n2e77lfd8ruo` not accessible on Live API (`1008`) — Vijay: "Kore seems good. We can go with it for now" |
| 2a — Build & Polish | Complete | 2026-12-11 | `typecheck`, `build`, `441` tests, and `1280×800` / `390×844` browser checks passed; Vijay approved |
| 2b — Checkpoint & Review | PASS | 2026-12-11 | Commit `66579d3`, fixes verified at `b65779a` (`/check-code` PASS, `/check-ui` PASS) |
| Archived | Done | 2026-12-11 | Vijay: "lets archive the feature" |

- **Track:** `Both` (`Track A — UI / Routing / State` & `Track B — Visual / Simulation / Retrofit`)
- **Governing standards:** [`episode-pacing-and-continuity-spec.md`](../../../rules/standards/episode-pacing-and-continuity-spec.md), [`episode-platform-and-ux-spec.md`](../../../rules/standards/episode-platform-and-ux-spec.md), [`canvas-callouts-spec.md`](../../../rules/standards/canvas-callouts-spec.md)

## 1. User Value & UX
Young viewers can't type, so today's Gemini chat is out of reach for the app's core audience. A big mic in the Story Dock lets a kid ask a question by voice at the moment curiosity strikes ("Why does the narwhal have a tusk?"), and hear the answer in the narrator's voice.

**Flow** ([`mockup-voice-dock.png`](mockup-voice-dock.png), plus the "Thinking…" transition and recovery states):
1. **Listening to the story:** yellow circular mic on the left of the Story Dock (`"Hold to ask a question"`; compact `44–48px` on mobile `390×844` with short label or icon-only so it never adds vertical dock height). Story text on the light story-paper look (matches `plans/features/shipped/story-log-one-story`). Gold Story Archive box stays (episode-platform-and-ux-spec §1.4), and the existing Gemini FAB remains visible for typing/history anytime.
2. **Holding the mic:** hold-to-talk (`pointerdown` → `pointerup`) or hold `V` on keyboard (quick taps `< 300 ms` show a gentle `"Hold the mic while you talk!"` tooltip; max hold capped at `20 s`). Narration audio and the chapter clock pause at once while the ocean/fish keep swimming gently (`state.time`); mic turns coral with **colorful circular ocean waves** (layered aqua, seafoam, coral, and bioluminescent cyan wave rings) swirling inside the button face and rippling around its rim, plus a live waveform from the browser's own mic level (no API needed). **No spoken text on this screen** (Vijay, Dec 11): input transcription timing isn't guaranteed. `"■ Story paused"` badge; `"Type instead"` link opens the existing Gemini drawer (hiding the Story Dock while open).
3. **Waiting for a response ("Thinking…"):** on release, while waiting for Gemini's first audio (`~0.5–2 s`), the button shows **colorful circular ocean waves** rotating smoothly inside and around the muted-teal button with `"Thinking…"` status so the child knows their question was sent.
4. **Gemini answering out loud:** mic becomes a blue/teal speaker with **colorful circular ocean waves** pulsing inside and around the button in rhythm with the answer; a small 1-line `"You asked: …"` appears once the input transcript arrives; below it, a big single-line billboard ticker (`1.28rem`, bright aqua) glides right-to-left as output-transcript chunks arrive (with the full transcript saved in the Story Log Book icon drawer), alongside a teal waveform and `"▶ Story resumes after the answer"`. Tapping the speaker button or pressing `Esc` stops Gemini and resumes the story early. Otherwise, the story resumes **from where narration paused** after the spoken answer ends.
5. **Silence / network recovery:** if the child releases after silence/background noise or a network error occurs before Gemini answers, show a friendly 2-second inline card message (`"Didn't catch that — try holding and asking again!"` or `"Lost connection — check Wi-Fi"`) and auto-resume the story without polluting the Story Log.

## 2. Gate 0 — Terms & Consent
- Gemini API Additional Terms: users must be 18+, and the API may not be used in an app "directed towards or is likely to be accessed by individuals under the age of 18" (https://ai.google.dev/terms). Google declines legal guidance on adult gates (https://discuss.ai.google.dev/t/age-requirements-clarification-adults-only-gate-around-a-gemini-powered-feature-on-a-mixed-age-platform/210656).
- **Decided (Vijay, Dec 11):**
  - **Scope:** Home / family-only deployment (local or private family use).
  - **Adult gate:** Before an adult unlocks Voice Questions in Settings (`7 × 8 = ?` + 18+ consent checkbox, persisted in `localStorage`), the mic button appears in a **locked** state during active dives (hidden on Atlas home and Screensaver). Tapping it or pressing `V` never touches the mic or `/api/live-token` and never pauses the story; it shows a transient 3-second pill above the mic (`"Grown-up setup (18+) needed — turn on Voice Questions in Settings."`) that auto-dismisses after `3 s` or on `Esc`.

## 3. Product-Fit Decisions (Dec 11)
- Accuracy: same gap as the existing text chat, not a new one. Every completed voice Q&A is written into the Story Log and shown in a dedicated **"🎙️ Your Voice Questions"** section below the storyline when clicking the Book icon (`#btn-story-archive`), right above the Gemini chat box so viewers can continue asking follow-up questions. Grounding answers in the episode's Science Claims Table is a nice-to-have for chat and voice alike.
- Voice: answers use `gemini-4-live` with prebuilt female voice **`Kore`** (`languageCode: 'en-AU'`). Having a distinct live Q&A voice (`Kore`) from the pre-recorded documentary narrator (`voice_n2e77lfd8ruo`, which is also inaccessible on Live API `1008`) makes it clearer to young viewers when Gemini is answering vs. when the story narration is playing.
- Pacing is the user's choice; expected use is at home (desk/couch). Only hide the mic in Screensaver mode.
- Episode limit: **4 voice questions per episode/dive** (configurable in Adult Settings), shown by a circular progress ring around the idle mic (`0%` no glow → `25%` → `50%` → `75%` → `100%` glow). At `100%` (`4/4`), the mic button automatically disables itself until the next episode/dive or refresh.
- Same context as the Gemini chat (story log, chapter, scene); answers short (~15–20 s), kid-friendly, ocean-topic.

## 4. Technical Notes
- Gemini Live API with automatic voice activity detection **disabled**; send activity start/end on press/release (documented for push-to-talk).
- Enable input and output audio transcription; interim input text is documented as emitted while speaking, final text at turn end; a server event can carry audio and transcript parts together (https://ai.google.dev/gemini-api/docs/live-api/live-transcribe, https://ai.google.dev/gemini-api/docs/live-guide).
- API key stays on the server; the browser gets short-lived tokens.
- Mic greys out with `"Type instead"` when offline or mic permission is denied.
- **Cheaper alternative:** push-to-talk → speech-to-text → existing text chat → text-to-speech (cheaper, more controllable, ~1 s slower).

## 5. Spike Before Spec Approval (Passed — Dec 11)
Tested in `plans/features/ask-out-loud/spike/` (`gemini-4-live` + manual VAD `automaticActivityDetection: { disabled: true }` + ephemeral tokens):
- **`Kore` (prebuilt female):** First Input Transcript `351 ms`, First Audio `1822 ms` (`≤ 2.0 s` target passed), First Output Transcript `1823 ms`.
- **`voice_n2e77lfd8ruo` (narration TTS voice):** Closed with `1008` (not found / no permission on Live API).
- **Outcome:** Proceed with **Gemini Live API (`gemini-4-live`) + `Kore`**.

## 6. Settled Questions (Dec 11)
1. **Home-only or public (Gate 0)?** → Settled: Home / family-only, behind a persisted parental math + 18+ consent gate in Settings.
2. **Live API or cheaper STT + TTS path?** → Settled: **Gemini Live API (`gemini-4-live`, voice `Kore`)** based on §5 spike (`1822 ms` first audio).
3. **Limit on questions per episode?** → Settled: 4 voice questions per episode/dive (with `0/25/50/75/100%` ring, auto-disabling at `100%` until next episode/dive or refresh; configurable in Adult Settings).

## 7. Planned Architecture & Files Touched
- **`ts/server.ts` & `API.md`**: Add rate-limited `POST /api/live-token` minting short-lived `v1beta` ephemeral tokens via `authTokens.create` (constrained to `models/gemini-4-live`, `AUDIO`, voice `Kore`, `en-AU`).
- **`ts/liveVoiceClient.ts` (new)**: Native WebSocket client for `gemini-4-live` using ephemeral tokens, manual VAD (`automaticActivityDetection: { disabled: true }`, `activityStart`/`activityEnd`), 16 kHz PCM mic capture + live level meter, 24 kHz PCM playback queue, input/output transcription streaming, `20 s` hold cap, and early stop.
- **`ts/voiceDock.ts` (new), `ts/app.ts` & `ts/ui/controllers.ts`**: 4-state Voice Dock controller (`listening` → `holding` → `thinking` → `answering`, plus 2 s silence/error recovery), reusing `DocumentaryNarrator.suspend('pause')` / `resumeInterrupted` for narration pause/resume, chapter-clock hold without freezing `state.time` ambient ocean motion, `V` hold / `Esc` early-stop shortcuts, `4`/episode limit with `0/25/50/75/100%` ring, Story Log recording (`THE STORY SO FAR` + `🎙️ YOUR VOICE QUESTIONS`), and Settings parental gate (`7 × 8 = ?` + 18+ consent + limit setting in `localStorage`).
- **`index.html`, `styles.css`, `ts/pwa.ts`**: Left-side Story Dock mic/speaker button with colorful circular ocean-wave animations inside and around the rim, compact `390×844` mobile layout (no added dock height), `"Type instead"` drawer link, quick-tap tooltip, and Settings adult-gate UI.
- **`tests/askOutLoud.test.ts` (new), `REQUIREMENTS.md`, `README.md`**: Unit tests for parental gate persistence, soft-limit counter, voice-dock state machine, and `/api/live-token` validation/rate limiting; doc updates for `V` shortcut and feature behavior.

## 8. Track Checklists

### Track A — UI, Routing & State Edge Cases
- [x] **Omitted vs. Explicit Inputs (Tri-State):** Deep links, chapter jumps, and Settings updates preserve existing `localStorage` adult-consent unlock and soft-limit preferences unless explicitly toggled by the user.
- [x] **Idempotency & Re-Entry:** Re-entering or switching chapters cleanly cancels any active mic/Live session and resets per-chapter voice state without corrupting narration or chapter progress.
- [x] **History & Focus Hygiene:** `"Type instead"` opening the Gemini drawer, Settings parental gate dialog, and early-stop transitions avoid pushing extra browser history entries and never leave focus on newly hidden controls.

### Track B — Visual, Simulation & Standards Retrofit
- [x] **Applicable `rules/standards/*.md` invariants:** Holding the mic and waiting/answering pause only narration & chapter clock while keeping `state.time` ambient ocean motion alive (`episode-pacing-and-continuity-spec.md`); Story Dock height stays unchanged on desktop (`1280×800`) and mobile (`390×844`) so `hudLayout` / `exclusions` clearance holds (`canvas-callouts-spec.md`); Gold Story Archive box remains intact and mic hides in Screensaver mode (`episode-platform-and-ux-spec.md`).
- [x] **Factual claims & telemetry:** Voice answers reuse the existing Gemini Sidekick entity snapshot & accuracy framing (`DESIGN.md` §3); no unverified telemetry numbers added.

## 9. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-11 | `441 / 441` tests passed (`0` failed, `0` skipped) |
| Live browser check (`1280×800` & `390×844`; hold `V`, `Esc`, mobile dock height) | PASS | 2026-12-11 | Verified locked mic + 3s toast, parental unlock, `0%`–`100%` ring, mobile & desktop clearances, `0` console/network errors |
| Local checkpoint commit (`feat(ask-out-loud): implemented`) | PASS | 2026-12-11 | `66579d3` (fixes at `b65779a`) |
| `/check-code 20261211-1 plans/features/ask-out-loud` | PASS | 2026-12-11 | Reviewed `66579d3`, fixes verified at `b65779a`; deferred: none |
| `/check-ui plans/features/ask-out-loud 20261211-1 http://localhost:8123` | PASS | 2026-12-11 | Reviewed `66579d3`, fixes verified at `b65779a`; deferred: none |
