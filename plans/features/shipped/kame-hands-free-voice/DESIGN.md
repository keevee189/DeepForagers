# Feature Spec: Hands-Free Audio Mode for Kame (`kame-hands-free-voice`)

> **How to use:** Copy to `plans/features/<id>/DESIGN.md` with `Status: Exploring`. Do not modify production code until signed off (*"Fix spec approved"*). Keep in the active folder after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/features/shipped/<id>/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Approved | 2026-12-15 | Vijay: "spec approved. but lets not build it yet. I want to clean up the branch of a few more things :)" |
| 2a — Build & Polish | Approved | 2026-12-15 | "2a approved." (Vijay) |
| 2b — Checkpoint & Review | Approved | 2026-12-15 | Commit (`feat(kame-hands-free-voice): implemented`): `5575a16` (fixes `ac25b37`, `06a1d4a`) |
| Archived | Approved | 2026-12-15 | "verified, archive it" (Vijay) |

- **Track:** `Track A — UI / Routing / State`
- **Governing standards (if Track B):** `N/A — Track A only (DOM/CSS/WebSocket voice UX; no canvas, simulation, or science content changes).`
- **Builds on:** [`plans/features/shipped/kame-hold-to-talk/DESIGN.md`](../shipped/kame-hold-to-talk/DESIGN.md)

## 1. Problem & Root Cause
Today's voice Q&A (`ts/voiceDock.ts:17,525-577`, `ts/liveVoiceClient.ts:185-305`) uses **push-to-talk**: users must keep holding Kame (or the chat/fact-card mic button, or `K`) for the entire spoken question, and releasing ends capture.
- Holding a button down for 5–10 seconds is uncomfortable on laptop trackpads and phones, and young explorers frequently release early and clip their question.
- Each follow-up question requires another full hold-and-release cycle and consumes another slot of the `0/4` per-episode budget (`ts/voiceDock.ts:242`).

## 2. Proposed Fix & Files Touched

### Design Summary
1. **Long-press to latch into hands-free audio mode (Kame dock button):**
   - **Tap (`< 600 ms`) while idle:** Opens Kame text chat (unchanged).
   - **Long-press (`KAME_LATCH_THRESHOLD_MS = 600` ms) while idle:**
     - `0 → 600 ms` (`is-pressing`): Cyan progress ring fills around Kame (no growing gold ripple yet so "pressing" and "active audio mode" look visually distinct).
     - At `600 ms`: Latches into **hands-free audio mode** (`listening`), pauses the story, turns on the **glowing, growing circle ripple** (`kamePressRipple`) around Kame (reactive to `--voice-level`), and fires a subtle mobile haptic (`navigator.vibrate?.(15)`) when supported.
     - Releasing the pointer/finger after `600 ms` does **not** end capture—the user speaks hands-free.
   - **Tap while in audio mode (`listening`, `thinking`, or `answering`):** Immediately stops/exits audio mode, flips back to the default Kame button, and resumes the story.
2. **Multi-turn hands-free conversation & Gemini Live automatic VAD (`ts/liveVoiceClient.ts`):**
   - Switch Gemini Live setup (`ts/liveVoiceClient.ts:438-440`) from manual VAD (`automaticActivityDetection: { disabled: true }` + manual `activityStart`/`activityEnd`) to **automatic VAD** (`automaticActivityDetection: { disabled: false }`), so Gemini detects natural end-of-sentence pauses (~1–1.5 s) and responds immediately.
   - Phase lifecycle: `'idle' | 'listening' | 'thinking' | 'answering'`.
   - **Half-duplex echo protection:** Upload 16 kHz PCM mic frames **only** while `phase === 'listening'`. Pause mic frame upload while `phase === 'thinking'` or `phase === 'answering'` so Kame's own speaker output on phones/laptops cannot trigger false barge-in or reset the silence timer. Tapping Kame (or `Esc` / `K`) still stops playback and exits audio mode immediately.
   - **5-second silence auto-exit (`SILENCE_EXIT_MS = 5_000`):**
     - Runs **only** during `phase === 'listening'` (starts when entering audio mode and restarts when Kame finishes an answer and returns to `'listening'` for a follow-up).
     - Pauses/resets when speech activity is detected (incoming `inputTranscription` or sustained mic RMS above `LISTENING_RMS_THRESHOLD = 0.035`), and is cleared during `'thinking'` and `'answering'`.
     - If 5 seconds elapse with no speech, audio mode exits cleanly back to `'idle'` (default Kame button) and the story resumes.
   - **Per-conversation safety caps:** To prevent noisy rooms or endless sessions from keeping the story paused and audio streaming indefinitely, cap a single hands-free conversation at **`MAX_TURNS_PER_CONVERSATION = 5` completed turns** or **`MAX_CONVERSATION_MS = 180_000` (3 minutes)** (and `MAX_UTTERANCE_MS = 30_000` per listening turn). When a cap is reached after an answer completes, audio mode flips cleanly back to `'idle'` and resumes the story immediately (no extra notice).
3. **Budget counts conversations (`0/4` → `4/4`), not individual questions:**
   - A multi-turn audio session counts as **1 conversation** toward the `4/4` per-episode limit (`ChapterQuestionBudget`), recorded once at least **one** turn produces an answer (even if tapped off mid-answer). Each completed turn is recorded to Story Archive / Chat Drawer immediately when its answer finishes, while the story stays paused during the 5 s follow-up window until the session exits to `'idle'`.
   - Empty or cancelled sessions (e.g., latched and exited after 5 s of silence with no question, or tapped off during `'listening'`/`'thinking'` before any answer) do **not** increment the budget.
   - **Exhausted (`4/4`):** Chat drawer & creature fact-card mic/send buttons (`#btn-gemini-send`, `#btn-fact-ask-send`) switch **fully to text mode** (Send arrow, no `4/4` badge on the button) and show a red `"Talk quota reached"` line at the bottom of the panel. Kame in the Story Dock keeps its red `4/4` pill; long-pressing Kame at `4/4` stays in story mode (no panel swap, no pause) and shows a red mic-off icon (`aria-label="Voice limit reached"`) under the Kame icon (above Kame on mobile) for `2.6 s` with zero layout shift.
   - Update Settings label (`index.html:224`): `"Voice questions per episode"` → `"Voice conversations per episode"`, and add `#settings-voice-language-row` (`"Your spoken language"`, `deepforagers.voiceQaInputLanguage`, default `en-US`) wired to `inputAudioTranscription.languageCodes` and `buildVoiceSystemInstruction()`.
4. **Uniform hands-free experience across all entry points:**
   - **Chat drawer & Creature fact card mic/send button** (`btnGeminiSend`, `btnFactAskSend` when text input is empty & voice is active): Toggles the exact same hands-free audio mode (glowing ripple while active, 5 s silence auto-exit, tap to stop, shared `4/4` conversation budget). Entering via a quick tap (or hold) starts hands-free audio mode immediately since the empty-input button has no conflicting "open chat" action; typing text still switches it to the Send arrow.
   - **Keyboard `K` & `Esc`:** Idle: tap `K` = open/close chat; hold `K` (`600 ms`) = enter hands-free audio mode. Active: tap `K` or `Esc` = stop and exit audio mode.
5. **Visual & copy polish:**
   - Keep the existing glowing, growing circle ripple (`kamePressRipple` in `styles.css:3050-3081`) active across the hands-free audio session (`is-listening`, `is-thinking`, `is-answering`), and remove it from `is-pressing` so the latch transition pops clearly.
   - Story Dock `listening` layout: `qaQuestion` shows live `inputTranscription` (defaulting to `"Speak your question…"` initially or `"Ask a follow-up…"` post-answer before speech starts), while `qaStatus` shows `"Kame is listening · tap Kame to stop"` (initial) and `"Still listening · tap Kame to stop"` (post-answer 5 s follow-up window); answering footer: `"▶ Tap Kame or Esc to stop"`.
   - Story Dock height-lock: prevent `.story-card` height jump when toggling between chapter text and audio mode (lock `.story-card` `min-height` to its pre-voice height while `is-voice-active` on desktop, give `.voice-qa-status` a fixed `min-height`, and fix the stray `}` at `styles.css:8006`).
   - Chat voice bar status: `"Kame is listening… tap mic to stop"`.
   - Per-episode hint (no hover tooltip): `"Tap to chat · Hold to start talking"` appears once per episode/diver when Kame renders for `3 s` (`KAME_HOLD_HINT_MS = 3000`) and fades out (hover `data-tooltip` / `title` removed from `#btn-story-archive` to prevent sticky hover popups).
   - Test mode (`?test=true`): sets effective voice conversation limit to `1` without overwriting `localStorage`, and `_syncUrl()` preserves `test=true` across route updates.

### Decisions
- **D1 (Vijay, 2026-12-15):** Long-press threshold set to `600 ms` (cyan fill ring during press → glowing, growing circle ripple once latched).
- **D2 (Vijay, 2026-12-15):** Multi-turn hands-free conversation (Option A) with Gemini Live automatic VAD, 5 s idle-listening silence auto-exit (reset on `inputTranscription` or `LISTENING_RMS_THRESHOLD = 0.035`), and half-duplex mic pause while Kame speaks to prevent speaker-echo false triggers.
- **D3 (Vijay, 2026-12-15):** Budget changes from 4 questions to **4 conversations** per episode (count once ≥1 turn produces an answer; empty/cancelled sessions during listening/thinking = 0; each completed turn records immediately while story stays paused until idle; cap exit = silent return to idle).
- **D4 (Vijay, 2026-12-15):** Uniform hands-free audio mode across Kame dock button, chat drawer mic, creature fact-card mic, and keyboard `K`/`Esc`.
- **D5 (Vijay, 2026-12-15):** Story Dock `listening` shows live `inputTranscription` in `qaQuestion` and stop hint in `qaStatus`; lock `.story-card` height between text and audio mode.
- **D6 (Vijay, 2026-12-15):** At `4/4` quota, chat/fact-card inputs switch fully to text Send mode with `"Talk quota reached"` in red at the bottom; long-pressing Kame in the Story Dock at `4/4` stays in story mode and shows a red mic-off icon (`aria-label="Voice limit reached"`) under the Kame icon (above Kame on mobile) for `2.6 s` with zero height jerk or text collision.
- **D7 (Vijay, 2026-12-15):** Remove hover `data-tooltip`/`title` on `#btn-story-archive`; show the `"Tap to chat · Hold to start talking"` bubble once per episode when rendered for `3 s`. Add `"Your spoken language"` setting (`en-US` default) and `?test=true` (`limit = 1`, persisted in URL across route syncs).

### Files Touched
- `ts/liveVoiceClient.ts` — Automatic VAD setup, `'listening'` phase, 5 s silence exit timer, multi-turn loop (return to `'listening'` after `'answering'` until cap/silence/stop), half-duplex mic gating during `'thinking'`/`'answering'`, per-conversation turn & duration caps, session completion callback.
- `ts/voiceDock.ts` — `KAME_LATCH_THRESHOLD_MS = 600`, long-press-to-latch + tap-to-exit state machine on Kame and `K`, uniform hands-free toggle on chat/fact-card mic buttons, conversation-based budget counting (only on ≥1 completed turn), updated status/hint/tooltip copy.
- `ts/ui/controllers.ts` — Update Kame `aria-label` suffix (`"Hold to talk."` → `"Hold to start talking."`) and `_isKameVoiceBusy()` (`is-holding` → `is-listening`).
- `styles.css` — Apply `is-listening` glowing ripple + ring styles across active audio mode; remove ripple from `is-pressing` so latch pop is distinct; stabilize `.voice-qa-status` `min-height` and fix stray `}` at line 8006.
- `index.html` — Update shortcut row (`K`), `#kame-hold-hint` text, Kame default tooltip/title, and `#settings-voice-limit-row` label (`"Voice conversations per episode"`).
- `tests/askOutLoud.test.ts` — Update and expand unit tests for 600 ms latch, pointer release staying hands-free, tap-to-exit, 5 s silence auto-exit, multi-turn conversation budget counting (empty session = 0, multi-turn session = 1), per-conversation cap, and uniform chat/fact mic toggle.
- `REQUIREMENTS.md` / `README.md` — Sync voice Q&A description and `K` shortcut docs once implemented.

## 3. Track Checklists

### Track A — UI, Routing & State Edge Cases
- [x] **Omitted vs. Explicit Inputs (Tri-State):** Existing `localStorage` keys (`deepforagers.voiceQaEnabled`, `deepforagers.voiceQaLimitPerEpisode`, `deepforagers.voiceQaInputLanguage`) are preserved untouched when omitted or unchanged; `?test=true` overrides the effective limit to `1` in memory only without overwriting `localStorage`.
- [x] **Idempotency & Re-Entry:** Re-triggering `pointerup` after latching does not cancel audio mode; tapping Kame / mic / `K` / `Esc` while in any active voice phase (`listening`, `thinking`, `answering`) cleanly exits once without opening the text chat or double-counting the conversation; switching episodes or closing the chat drawer cancels any active audio session cleanly via `cancelActiveTurn()` / `resetTrip()`.
- [x] **History & Focus Hygiene:** Entering or exiting audio mode adds no browser history entries; focus remains on the triggering control (Kame button or chat mic button) when exiting audio mode, and never stays trapped on a hidden element.

### Track B — Visual, Simulation & Standards Retrofit
N/A — no canvas rendering, physics/simulation, or scientific content changes (DOM/CSS/WebSocket voice interaction only).

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS (510/510) | 2026-12-15 | 79 suites, 0 failures (verified at `9388f87` / `497baa4`) |
| Live browser check (`1280×800` & `390×844`; routing/`Esc`/Back if Track A) | PASS (Vijay) | 2026-12-15 | Continuous audio, Story Dock height-lock, `4/4` quota UX, spoken language, and per-episode 3s hint verified live |
| Local checkpoint commit (`feat(kame-hands-free-voice): implemented`) | PASS | 2026-12-15 | `5575a16` (2a polish through `497baa4`) |
| `/check-code 20261215 plans/features/kame-hands-free-voice` | PASS | 2026-12-15 | Reviewed `5575a16`, fixes & polish verified at `ac25b37`, `4ef6bc5`, and `497baa4`; deferred: none |
| `/check-ui plans/features/kame-hands-free-voice 20261215 http://localhost:8123` | PASS | 2026-12-15 | Built from `4ef6bc5` (`1280×800` & `390×844`) + re-check at `497baa4` (per-episode 3s hint, `?test=true` URL persistence, Settings, 0 console/network errors; `1/1` exhausted quota UI verified live by Vijay); deferred: none |
