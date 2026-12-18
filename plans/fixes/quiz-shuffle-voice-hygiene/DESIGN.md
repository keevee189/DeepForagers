# Fix Spec: Quiz shuffle, mic release & Kame voice hygiene (`quiz-shuffle-voice-hygiene`)

> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` (or `plans/features/<id>/DESIGN.md`) with `Status: Exploring`. *"Spec approved"* moves `Fix Spec` to `Implementation Ready` and commits the spec locally (`spec(<id>): approved`), then stops. Do not modify production code until *"Start implementation"* (Phase 2a). Keep in the active folder after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixes/shipped/<id>/` or `plans/features/shipped/<id>/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-18 | Drafted by Claude from its Dec 18 review of the Kame / card / passport work on `20261218`. Vijay: *"yes lets write a fix spec here for the feature(s). looks ike a few minor things that could be quickly taken care off"* · Approved, Vijay (Dec 18, 3:21 PM ET): *"Ok. makes sense with respect to the muting. spec aproved."* |
| 2a — Build & Polish | Pending | | Trigger: *"Start implementation"* |
| 2b — Checkpoint & Review | Pending | | Commit (`fix(quiz-shuffle-voice-hygiene): implemented`): |
| Archived | Pending | | |

- **Track:** `Track A — UI / Routing / State`
- **Governing standards (if Track B):** `N/A — Track A only (quiz modal DOM, voice client lifecycle, chat request shape, quiz header CSS; no canvas, narration, X-Ray or soundscape change).`
- **Follows:** [`ocean-field-passport`](../../features/shipped/ocean-field-passport/DESIGN.md), [`kame-hands-free-voice`](../../features/shipped/kame-hands-free-voice/DESIGN.md), [`local-chat-history`](../../features/shipped/local-chat-history/DESIGN.md).
- **Order vs. open work:** None of the files below are touched by `20261218-passport-full-rollout` (it changes `ts/quizData.ts`, `ts/quizzes/*`, `ts/ui/passportWiring.ts`) or by `split-hotties` H3/H4 (`ts/app.ts`, `ts/app/*`, `ts/renderer.ts`). F1 deliberately adds a new module instead of editing `ts/quizData.ts`, so this fix can land before or after the rollout without conflicts. Build it after both merge into the day branch to keep one moving target at a time.

## Decision Log
| Date | Decision | Rejected | Why |
| :--- | :--- | :--- | :--- |
| 2026-12-18 | Shuffle **question order and the answer options inside each question** every time a quiz opens (episode and animal-card quizzes, first try and every retake). | Re-author the banks so answers are spread across A–D; shuffle only questions. | Question shuffle was the intent but was never built. Authored order is heavily skewed: pilot has 18/25 correct at **B**; the rollout branch has **432/541 at A**. Runtime shuffle makes authored order irrelevant forever, so no bank re-audit is needed. |
| 2026-12-18 | Release the microphone (and close the Live socket) whenever hands-free voice returns to `idle`. | Keep mic warm for faster re-latch; close only on page unload. | Kids' app: the browser/OS "mic in use" light must not stay on after Kame stops listening. Re-acquiring a granted mic is ~100–300 ms, and the existing `pendingAudioChunks` buffer (~2.5 s) already covers the socket reconnect. |
| 2026-12-18 | Add a real-mode `thinking` phase from a local end-of-speech heuristic, keep streaming mic audio during `thinking`, and mute only during `answering`. | Pause upload during `thinking` (original D2 wording). | Gemini Live's automatic VAD sends no end-of-speech event, so `thinking` is a local guess; if the guess is early, pausing upload would clip the child mid-question. Echo protection only needs the mute while Kame's audio plays (`answering`). Reopens part of `kame-hands-free-voice` D2 on new evidence (code review); accepted by Vijay at approval ("makes sense with respect to the muting"). |
| 2026-12-18 | Move saved chat turns out of the Gemini **system instruction** into the user-turn input, and send them only when there is no `previousInteractionId`. | Keep in system instruction with the "not new instructions" label. | `recentTurns` is client-supplied text (including the "Kame" side), so it must not carry system-level authority. With a `previousInteractionId` the Interactions API already has the thread, so resending it is duplicate tokens. |

## 1. Problem & Root Cause

**F1. Quiz answers sit in a predictable position, and questions never shuffle.** `QuizModal.open()` (`ts/ui/quizModal.ts:80`) stores `opts.questions` as-is, and `render()` (`:187–215`) lists `q.options` in authored order with letters `A–D` from the index. There is no shuffle anywhere (`git grep -i shuffle` → none on `20261218` or the rollout branch). Correct-answer positions: pilot `ts/quizData.ts` 3×A, 18×B, 4×C, 0×D; rollout branch 432×A, 76×B, 33×C, 0×D. A child can score Gold by always picking one letter.

**F2. The mic stays on after the first voice use.** `LiveVoiceClient.ensureMicStream()` (`ts/liveVoiceClient.ts`, ~`:694`) opens `getUserMedia`, a `ScriptProcessorNode` and the capture `AudioContext` once and keeps them. Only `dispose()` (`~:330`) stops the tracks and closes the socket, and nothing calls `dispose()` (`git grep "\.dispose()"` → no caller in `ts/voiceDock.ts` or `ts/app.ts`). So after one conversation, the mic light stays on and the Live WebSocket stays open for the whole visit. This predates hands-free mode, but hands-free makes it far more visible.

**F3. Real-mode voice never enters `thinking`, and the silence timer can end a session mid-reply.** With automatic VAD (`kame-hands-free-voice` D2), `setPhase('thinking')` happens only in `startMockHandsFree()` (`:387`). In real mode the client goes `listening → answering` on the first audio chunk (`handleServerMessage`, `:633`), so the Story Dock keeps saying "Kame is listening" while Gemini works. The 5 s `silenceExitTimer` also keeps running in that gap, so if the reply takes over ~5 s after the child stops talking, `exitToIdle()` fires and the answer is dropped (and not counted). The mock path also differs: it shows `thinking` and then ends at `idle` after one turn, so the multi-turn follow-up loop has no `?mockVoice=1` coverage.

**F4. Saved chat turns are injected into the system instruction.** `buildSystemInstruction(snapshot, storyLog, recentTurns)` (`ts/chatContext.ts:192`, block at `:321–331`) appends `Explorer:` / `Kame:` lines that come from the request body (`validateChatRequest`, `:1474`). `ts/server.ts:585` passes them as `systemInstruction`, and does so even when `previousInteractionId` is set.

**F5. The quiz header clips the title on phones.** At `390×844` the `.quiz-header-title` (`styles.css:9480`) shrinks under the `1 / 10` and `Score` pills and the close button, so "Emperor Penguin" shows as "Emperor Pengu". This was logged as a Should-Fix in the `ocean-field-passport` check-ui row and is still present (Claude's live check, Dec 18, `:8124`).

## 2. Proposed Fix & Files Touched

### F1. Shuffle questions and answers on every open
- **New `ts/quizShuffle.ts`** (pure, no DOM):
  - `shuffleInPlace<T>(arr, rng)`: Fisher–Yates.
  - `shuffleQuiz(questions: readonly QuizQuestion[], rng: () => number = Math.random): QuizQuestion[]` returns **new** question objects in shuffled order, each with its `options` permuted and `correctIndex` remapped to the correct option's new slot. It never mutates the source banks (they are module-level constants).
- **`ts/ui/quizModal.ts`:** in `open()`, set `this.session = { ...opts, questions: shuffleQuiz(opts.questions) }`. Everything downstream (`render()`, the Kame hand-off text at `:320`, scoring) already reads `session.questions[i].correctIndex`, so it follows the shuffled order automatically. Letters `A–D` keep labelling **displayed** slots.
  - **Retake / Redo Quiz** goes through `open()` again, so it reshuffles.
  - **`resumeFromKameDrawer()`** keeps the current `session`, so order is unchanged while the child is mid-quiz with Kame.
  - **`?test=true` determinism:** add an optional `rng` on `OpenQuizOptions` for tests only. Do not seed from the URL; smoke tests find options by text, not position.
- **Tests (`tests/quizShuffle.test.ts`, new):** with a seeded RNG, (a) every question and every option survives (same multisets), (b) `options[correctIndex]` is the same string as before, (c) source arrays are unchanged, (d) over 2,000 runs on a 4-option question, every slot holds the correct answer 20–30 % of the time, and (e) question order varies across seeds. Add one `tests/ui/smoke.ui.ts` case: open the penguin quiz twice and assert that picking the option whose **text** matches the authored answer marks it correct.

### F2. Release the mic when voice goes idle
- **`ts/liveVoiceClient.ts`:** split `dispose()` into `releaseCapture()` (stop the tracks, disconnect `micSource` / `processorNode`, close `captureCtx`, null them) and `closeSocket()`. Call both from `exitToIdle()`, from `stopEarly()`, from the `ws.onclose` → idle path, and from the `startHandsFree` failure / cancel paths. Keep `playbackCtx` until the last scheduled source ends, then close it too, so a tapped-off answer can't keep audio hardware busy. `dispose()` = both plus playback.
- **`ts/voiceDock.ts`:** call `client.dispose()` on `pagehide` (and when the voice feature is turned off in Settings).
- **Tests (`tests/askOutLoud.test.ts`):** with the existing fake `mediaDevices`, assert that `track.stop()` runs and the fake socket closes after (a) the 5 s silence exit, (b) a tap-off during `listening`, (c) a tap-off during `answering`, and (d) a cap exit. Also assert a second latch calls `getUserMedia` again and works.

### F3. Real `thinking` phase, and a silence timer that only runs while listening
- **`ts/liveVoiceClient.ts`:**
  - Track `heardSpeech` (any frame `rms ≥ LISTENING_RMS_THRESHOLD` or any `inputTranscription` this turn). When `heardSpeech` is true and RMS has stayed below the threshold for `END_OF_SPEECH_MS = 900`, go `listening → thinking`.
  - **Entering `thinking` clears `silenceExitTimer` and `utteranceCapTimer`** and starts `THINKING_TIMEOUT_MS = 12_000`. On timeout, show the existing `no-speech`-style notice ("Kame didn't catch that — ask again?") and go back to `listening` with a fresh silence timer, keeping the conversation open (not idle).
  - **While in `thinking`, keep streaming mic audio.** If RMS rises above the threshold again or a new `inputTranscription` arrives, go back to `listening` (the child is still talking).
  - Audio upload is muted only in `answering` (unchanged half-duplex echo guard).
  - `thinking → answering` on the first model audio, as today.
- **`ts/voiceDock.ts`:** the `thinking` UI copy and classes already exist from the mock path; check the Story Dock, chat drawer and fact card each show it.
- **Mock (`startMockHandsFree`)**: after the answer, loop back to `listening` like real mode. A second scripted question at +1.5 s proves the follow-up turn; after that, the normal `SILENCE_EXIT_MS` exit ends at `idle`. Budget still counts **one** conversation.
- **Tests:** fake-timer cases for listening → thinking after 900 ms of quiet, thinking → listening on renewed speech, no silence exit during `thinking`, the 12 s thinking timeout returning to `listening`, and a two-turn mock conversation counting 1 against the budget.

### F4. Saved turns as user-level context, only when needed
- **`ts/chatContext.ts`:** remove the `recentTurns` parameter and block from `buildSystemInstruction()`. Add `buildQuestionWithRecentTurns(question, recentTurns)`, which returns one text block:
  `Earlier in this dive we talked about:` + quoted `Explorer:` / `Kame:` lines, then a blank line, then `My new question: <question>`.
- **`ts/server.ts` (~`:585–620`):** use that text as the `input` text **only when `previousInteractionId` is absent**. With an id, ignore `recentTurns`. The screenshot branch keeps working: the text part becomes the combined block.
- **Client (`ts/ui/controllers.ts:2339` area):** send `recentTurns` only when there is no `previousInteractionId` (saves the payload on every follow-up).
- **`API.md`:** update the `/api/chat` `recentTurns` row ("used only on the first turn of a session; passed as user-turn context").
- **Tests (`tests/chat.test.ts`):** `buildSystemInstruction` output contains no `Explorer:` lines; the server input contains them when there is no id; with an id, `recentTurns` is ignored.

### F5. Quiz header fits on phones
- **`styles.css` (`.quiz-header` / `.quiz-header-title` / `.quiz-header-meta`, ~`:9469–9520`):** below `480px` wide, wrap the header into two rows: emoji + eyebrow + full title on row 1, then the `n / 10` and `Score` pills on row 2, left-aligned under the title, with `×` staying top-right. Give the title `min-width: 0; overflow-wrap: anywhere` so even long names ("Antarctic Toothfish", "Giant Pacific Octopus") wrap rather than clip. No ellipsis.
- The header height change is absorbed inside the fixed-height card (body scrolls), so no question-to-question jump.
- **Check:** `390×844`, `360×740` and landscape `740×360`, with the longest rollout title.

### Out of scope
- Re-authoring quiz banks (F1 makes position irrelevant).
- Native multi-turn `input` arrays for the Interactions API (F4 uses one user-text block; revisit if the API shape is confirmed and wanted).
- Mic-free voice flows on real phones (stays Vijay's real-phone row).

## 3. Track Checklists

### Track A — UI, Routing & State Edge Cases
- [x] **Omitted vs. Explicit Inputs (Tri-State):** No new stored settings. Passport scores and medals are untouched (F1 changes order only). `recentTurns` omitted → behaves as today without history.
- [x] **Idempotency & Re-Entry:** Re-opening a quiz reshuffles (intended); resuming from the Kame drawer keeps the order and the chosen answer. A second voice latch after an idle release re-acquires the mic cleanly. Repeated `exitToIdle()` / `stopEarly()` calls are no-ops once released.
- [x] **History & Focus Hygiene:** No new history entries. Quiz focus rules unchanged (`×`-only close). The thinking-timeout notice uses the existing non-modal notice and moves no focus.
- [x] **Panel-Swap Consistency:** No new panels. The phone quiz header keeps the Gemini panel tone and the `×` position.

### Track B — Visual, Simulation & Standards Retrofit
- `N/A — no canvas, narration, X-Ray, callout or soundscape change.`

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | |
| `npm run test:ui` | | | Includes the new quiz-shuffle smoke case |
| Live browser check (`1280×800` & `390×844`, also `360×740`, `740×360`; quiz open → answer → Kame → resume → retake; `Esc` ignored on quiz) | | | Own port only (`8124` Claude / `8129` Antigravity), never `8123` |
| Voice walk with `?test=true&mockVoice=1`, plus the Playwright fake-mic recipe for real-mode `thinking` and mic release | | | `PASS (simulated input)` allowed; record whether the mic track ended after each exit path. Also re-covers the `kame-hands-free-voice` / `local-chat-history` / `audio-off-icon-permanent` check-ui rows that were run on `:8123` |
| Local checkpoint commit (`fix(quiz-shuffle-voice-hygiene): implemented`) | | | Clean git tree before review |
| `/check-code <base-branch> plans/fixes/quiz-shuffle-voice-hygiene` | | | |
| `/check-ui plans/fixes/quiz-shuffle-voice-hygiene <base-branch> <url>` | | | Fresh build on own port |
| Real-phone voice check (mic light off after Kame stops) | | | Vijay |
