# Fix Spec: Kame experience review fixes (`kame-experience-review-fixes`)

> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` (or `plans/features/<id>/DESIGN.md`) with `Status: Exploring`. Do not modify production code until signed off (*"Fix spec approved"*). Keep in the active folder after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixes/shipped/<id>/` or `plans/features/shipped/<id>/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Approved | 2026-12-12 | Vijay: 'fix spec approved and lets get antigravity to fix it'. Drafted from Claude's adversarial review (report [`plans/code_reviews/20261212_kame-experience_feature_check/report.md`](../../code_reviews/20261212_kame-experience_feature_check/report.md), `4cd171a`), PASS AFTER FIXES. Vijay: "lets write out this report in our fixes". |
| 2a — Build & Polish | Approved | 2026-12-12 | Vijay: "2a approved." |
| 2b — Checkpoint & Review | PASS | 2026-12-13 | Commit (`fix(kame-experience-review-fixes): implemented`): `94672dc`, fixes `86a5a11` |
| Archived | Archived | 2026-12-13 | Vijay: "verified, archive the fix". Moved to `plans/fixes/shipped/kame-experience-review-fixes/`. |

- **Track:** `Track A — UI / Routing / State` (pointer/keyboard gestures, mic state, DOM copy, CSS containment, docs and tests).
- **Builder:** Antigravity
- **Governing standards (if Track B):** N/A — no canvas, X-Ray, callout, narration-timing or soundscape changes. The one CSS change (M2) touches the story dock's containment, not canvas rendering.
- **Specs this fixes:** [`story-panel-gemini`](../../features/shipped/story-panel-gemini/DESIGN.md), [`kame-hold-to-talk`](../../features/shipped/kame-hold-to-talk/DESIGN.md), [`read-aloud-uk-female`](../shipped/read-aloud-uk-female/DESIGN.md) (no Must-Fix of its own; only N4 below). Reviewed code: `c9a25b8` on `20261212-kame-experience-feedback`; line numbers below were re-checked on `4cd171a`.

## 1. Problem & Root Cause

**M1 — First mic permission: Kame keeps listening after the child lets go.** `VoiceDock` starts a hold after 300 ms and calls `LiveVoiceClient.startHold`, which awaits `ensureMicStream()` (`getUserMedia`, i.e. the browser's permission prompt) while the phase is still `idle` (`ts/liveVoiceClient.ts:170-196`). If the finger lifts during that wait, `releaseKamePointer` only calls `endHold()` when `phase === 'holding'` (`ts/voiceDock.ts:538-550`), so the release is lost. When permission resolves, the client switches to `holding` and listens until `MAX_HOLD_MS` (20 s) with no finger down: the story is paused and room noise can be sent as a question. Same gap for the `K` hold (`ts/voiceDock.ts:473-485`) and the chat/card mic (`ts/voiceDock.ts:668-672`). Repro (`walk/walk6.cjs`): 390×844 touch, voice on, `getUserMedia` delayed 1.5 s, hold Kame 600 ms, release → at +2 s and +6 s the dock reads "KAME IS LISTENING · STORY PAUSED" (`shots/phone-390x844-20-R5-listening-after-release.png`). Pre-build review item R5 asked for a "Mic ready, hold again" path; it never reached the build spec (see S7).

**M2 — The one-time "Tap to chat · Hold to talk" hint is unreadable on every touch device.** On `@media (hover: none)`, `.story-dock` gets `contain: layout paint` (`styles.css:7214-7226`, line 7224), which clips painting to the dock box. `.kame-hold-hint` (`index.html:520`, `styles.css:2934-2937`) sits above the card at `bottom: calc(100% + 12px)`, so its text row is cut off; only a sliver of the bubble shows. Repro: 390×844 with `isMobile` + `hasTouch`, voice on, fresh profile, open `/?episode=sailfish_invisible_sword` → `document.elementFromPoint` at the hint's text row returns `ocean-canvas` (`shots/phone-390x844-19-first-time-hint-2x.png`; desktop is fine). The hint shows once per device, so phone families never see it. The "Hold longer to talk" nudge is clipped the same way. `/check-ui` missed it because its phone viewport still reported `hover: hover`.

**S1 — A tap on the empty chat/creature-card mic opens a Gemini Live session.** `bindChatMicButton` calls `beginHold(mode)` on `pointerdown` with no hold threshold (`ts/voiceDock.ts:652-666`), so a tap acquires the mic, mints `/api/live-token` and opens the socket before release shows "Hold the mic while you talk!". Live: 1 live-token call per tap at every viewport (`*-10-chat-mic-tap.png`). Kame and `K` already wait 300 ms (`ts/voiceDock.ts:530-535`, `:457-466`).

**S2 — "Gemini" still appears on screen, against story-panel-gemini D11.** `ts/ui/controllers.ts:1874` ("✦ Gemini knows this whole story…", shown on every Kame tap), `ts/chatClient.ts:106` ("Gemini had trouble answering just now"), `ts/chatContext.ts:1271` ("…before asking Gemini."), `index.html:262` (shortcut "Expand / Restore Gemini Window"), `ts/episodes.ts:252` ("…ask Gemini about whale acoustics!"), and the system prompt `ts/chatContext.ts:198` ("You are the Gemini Marine Guide…"), which is reused by the voice instruction, so asked "who are you?" both chat and voice introduce themselves as the Gemini Marine Guide, not Kame.

**S3 — Exhausted voice budget: a hold silently opens the chat.** At 4/4 the red counter shows, but `canUseVoiceHold()` is false (`ts/voiceDock.ts:270-275`), so a hold on Kame falls through to a tap (`ts/voiceDock.ts:516-518`) and just opens the chat, with no explanation. Note: the budget key is per episode/diver (`ts/app.ts:462-465`), so in practice it is a per-dive budget, not per chapter.

**S4 — The shared mic/send button is 36×36 px on phones** (`.kame-action-btn`, `styles.css:7386-7392`), in both the chat and the creature card. A press-and-hold target under 44 px is hard for children.

**S5 — User docs are stale.** `README.md:151` still documents `G` "Open / Close Ask Gemini", `README.md:160` documents `V` "Hold to Ask Gemini", and there is no `K` row. `REQUIREMENTS.md:202` still names the `G` shortcut and has no hold-to-talk, life stages, `K`, creature-card Kame look, or UK-female read-aloud. The shortcuts help (`index.html:262`) also still has the Gemini wording (S2).

**S6 — Promised tests are missing.** `kame-hold-to-talk` promised K tap/hold, shared mic/send, budget and life-stage tests; only one coarse controller test exists (`tests/askOutLoud.test.ts:308-339+`). Missing: 299/301 ms pointer threshold, no Live connect on tap, the typing guard, first-permission hold, chat transcript with no unpause, creature context, backward life-stage jump, reduced-motion flip skip, a11y labels.

**S7 — Process: the pre-build review was lost.** R1–R14 lived only on `be7dc1b` / `893043a` and were never merged into the spec the builder approved (`e2a805c`), which explains most Partly / Not-done rows (M1, S3, S6).

**S8 — `plans/fixes/meet-kame/DESIGN.md` §1 describes a drawer that no longer exists.** It says the drawer shows "Ask Gemini Marine Guide" / "YOUR STORY WITH GEMINI" with no footer, but it now reads "ASK KAME" / "YOUR STORY WITH KAME" with the footer (`ts/ui/controllers.ts:1619,1689`, `index.html:833`). It also still lists the life-stage line as future work.

## 2. Proposed Fix & Files Touched

### In scope
1. **M1 — Cancel a hold released during mic startup.**
   - `ts/liveVoiceClient.ts`: add a pending-hold flag (`holdStarting`) set on entry to `startHold`, and `cancelPendingHold()` which sets `releasedBeforeReady = true` while `holdStarting`. After `await this.ensureMicStream()`, if `releasedBeforeReady` is set: clear both flags, stay `idle`, don't connect, send nothing, emit `onNotice('mic-ready', 'Mic ready — hold Kame again')`, return `false`.
   - `ts/voiceDock.ts`: on release of any triggered hold (Kame `:538-550`, `K` `:473-485`, chat/card mic `:668-672`), call `client.endHold()` if `phase === 'holding'`, else `client.cancelPendingHold()`. Undo `suspendStoryForVoice` so the story resumes. Show the notice in the dock status line (chat/card mode: in the chat status line, same text).
   - Budget: nothing is recorded (it only counts in `onTurnComplete` with a question or answer, `ts/voiceDock.ts:238-241`); a test asserts it stays unchanged.
2. **M2 — Make the hint readable on touch devices.** In the `@media (hover: none)` rule (`styles.css:7214-7226`), give `.story-dock` `contain: layout` (keep `layout paint` for the other four selectors). Don't move the hint (Decision 1). The "Hold longer to talk" nudge must be readable too. Check frame cost on the phone viewport stays within the 60 Hz budget (the paint containment was a mobile GPU optimisation).
3. **S1 — Same 300 ms hold threshold for the chat and creature-card mic.** `bindChatMicButton` (`ts/voiceDock.ts:652-672`) reuses Kame's hold timer and fill ring (shared helper): `pointerdown` arms the timer, `beginHold(mode)` only fires at 300 ms; release before that shows the "Hold to talk" nudge and never touches the mic or `/api/live-token`. Press while thinking/answering still stops the turn (R6 behaviour unchanged).
4. **S2 — Rename the remaining Gemini wording to Kame (D11).**
   - `ts/ui/controllers.ts:1874` → "✦ Kame knows this whole story — pick a question below or ask anything."
   - `ts/chatClient.ts:106` → "Kame had trouble answering just now. Try again!"
   - `ts/chatContext.ts:1271` → "Please type a question before asking Kame."
   - `index.html:262` → "Expand / Restore Kame chat"
   - `ts/episodes.ts:252` → "…or click the pod anytime to ask Kame about whale acoustics!"
   - `ts/chatContext.ts:198` system prompt → "You are Kame (say KAH-meh), a friendly sea-turtle guide powered by Google Gemini, inside Living Ocean Atlas, an interactive ocean exhibit for curious explorers, students, and families. You are an AI: if asked, say so plainly." The voice instruction reuses it, so both chat and voice introduce themselves as Kame while staying honest that it is an AI powered by Google Gemini.
   - Plain-text attribution lines allowed by D11 (chat footer, Settings legal line) stay as they are.
5. **S3 — Exhausted budget explains itself.** When voice is otherwise available (`settings.enabled`, mic not denied, online, Gemini on) but the budget is at the limit, a Kame hold still runs the fill ring; at 300 ms it shows "All voice questions used for this dive — try typing" (Decision 2; the budget stays per dive) in the dock status line and does **not** open the chat. A tap still opens the chat. Same for a `K` hold and a chat/card mic hold. Split `canUseVoiceHold()` into `voiceFeatureActive()` + `isBudgetExhausted()` so the gesture code can tell the cases apart.
6. **S4 — 44×44 px mic/send button on phones.** `.kame-action-btn` (`styles.css:7386-7392`) becomes 44×44 under the phone media query, in both the chat input row and the creature card; check the input row still fits at 390×844 and 844×390.
7. **S5 — Docs.**
   - `README.md`: replace the `G` row (`:151`) with `K` "Ask Kame · tap to chat, hold to talk (when voice is unlocked)"; fix the `V` row (`:160`) to the Ocean Reel only; add hold-to-talk, Kame's life stages and the UK-female read-aloud voice to the overview/controls.
   - `REQUIREMENTS.md:202` and the Kame section: `K` instead of `G`, hold-to-talk (300 ms threshold, fill ring, budget counter, first-time hint, mic-ready notice), life stages per chapter incl. backward jumps, creature-card Kame look, UK-female read-aloud picker.
   - Shortcuts help (`index.html:262`): per S2.
8. **S6 — Tests** (from the report's Test candidates):
   - `tests/askOutLoud.test.ts`: M1 (stub `getUserMedia` resolving after 50 ms; release at 20 ms → phase `idle`, no `activityStart`, "Mic ready" notice, budget unchanged); S1 (chat mic down/up at 100 ms → `startHold` never called); R4 (Kame release at 299 ms → `onTapKame` once, no `startHold`; 301 ms → `beginHold('dock')`); S3 (at limit, hold → notice, chat not opened); R7/R8 (`onTurnComplete` in `chat`/`fact` → `onRecordChatQa`, never `onSuspendStory`; `getSystemInstruction('fact')` names the creature); R12 (chapter 4 → 1 gives `hatchling`; reduced motion → no `is-flipping-mid`); a11y label text with voice on/off.
   - `tests/ui/smoke.ui.ts`: M2 (390×844, `hasTouch` + `isMobile`, voice on → `elementFromPoint` at the hint's centre is inside `#kame-hold-hint`); S1 (tap chat mic → no `/api/live-token` request); R10 (type "k" in `#gemini-chat-input` → drawer stays open).
   - A unit test that the system prompt contains "Kame" and not "Gemini Marine Guide" (S2).
9. **S8 — Refresh `plans/fixes/meet-kame/DESIGN.md` §1–§2** so they describe what shipped (drawer eyebrow "ASK KAME" / "YOUR STORY WITH KAME", footer present, life stages shipped, system-prompt identity now set here) and leave only the genuinely unbuilt work (Meet Kame card, say-my-name clip, Settings legal line if still missing). Spec text only.
10. **N1 — Dead code** from the removed FAB, mic and `V` hold: `.voice-mic-wrap`, `.voice-locked-toast`, `.voice-wave-ring`, `.voice-book-nudge`, `.voice-book-arrow`, `.gemini-cursor`, `.story-archive-box` (`styles.css:7260-7289, 7691, 7701`); `LOCKED_VOICE_TOAST_MS` (`ts/voiceDock.ts:23`) and its test (`tests/askOutLoud.test.ts:249-251`).
11. **N2 — R11 guard:** no Kame flip and no stage swap while Kame is pressed or listening: queue `_flipKameToStage` / the stage swap while `#btn-story-archive` has `is-pressing|is-holding|is-thinking|is-answering` (`ts/ui/controllers.ts:503-513, 671`), and apply it once the press/turn ends.
12. **N3 — Creature placeholder** drops the Latin name: "Ask Kame about the Bull Sperm Whale…" (`ts/ui/controllers.ts:1361`).
13. **Spotlight bar corner overhang (`styles.css:2713-2725`):** inset `.story-spotlight-bar` horizontally inside `.story-card`'s `18px` corner radius (`left: 18px; right: 18px; border-radius: 999px;`) so the `3px` progress bar runs along the flat top edge and never protrudes past the rounded corners at `0%` or `100%` (while keeping `overflow: visible` on `.story-card`).

### Process note (not code)
- **S7:** pre-build review findings must be merged into the spec before the builder starts. When a spec is revised on a specs branch, merge it into the build branch before *"Fix spec approved"*, or have the approval name the spec commit.

### Deferred (Decision 3 — not in this fix)
- **N4 — Read aloud:** bind `voiceschanged` and prime `getVoices()` when the drawer controller is built, not on the first tap (`ts/ui/controllers.ts:2494-2508`).
- **N5 — Kid-facing text:** offline footer "set GEMINI_API_KEY on the server" (`ts/ui/controllers.ts:1875`) → a kid-friendly "Kame is resting right now — the chat is offline." Also update server error strings (`ts/server.ts`: `"Gemini is temporarily busy…"` / `"Gemini request failed (500)"`) and review "via Gemini Live API" in Settings (`index.html:185`) against D11.
- **N6 — 844×390 landscape:** chat message area is a ~70 px sliver; hide the progress strip/summary in short landscape.
- **N7 — `micDenied` sticky for the session** (`ts/voiceDock.ts:253-259`): re-check `navigator.permissions.query({ name: 'microphone' })` in `syncVisibility`.

### Files
`ts/liveVoiceClient.ts`, `ts/voiceDock.ts`, `ts/ui/controllers.ts`, `ts/chatClient.ts`, `ts/chatContext.ts`, `ts/episodes.ts`, `index.html`, `styles.css`, `tests/askOutLoud.test.ts`, `tests/ui/smoke.ui.ts` (and a chat-context test), `README.md`, `REQUIREMENTS.md`, `plans/fixes/meet-kame/DESIGN.md`. N2 adds `ts/app.ts` only if it needs it.

## Decisions
Claude's recommendations, approved by Vijay together with the spec (2026-12-12, "fix spec approved").
1. **M2 approach:** change `.story-dock` to `contain: layout` under `@media (hover: none)` (one line). Don't move the hint out of the dock. Rejected: a fixed-position hint outside the dock (keeps paint containment but costs more code).
2. **S3 budget scope:** keep the budget per dive (keyed per episode/diver, `ts/app.ts:462-465`). Shortened notice to `"Voice limit reached — try typing"` so it never truncates at `390 px` (and only shows `"▶ Story resumes in a moment"` when the story was actually suspended). Rejected: re-keying the budget per chapter.
3. **Nice-to-haves:** fold in only the cheap ones — N1 (dead CSS/constant from the old mic and FAB), N2 (no flip/stage swap while Kame is pressed or listening, R11) and N3 (no Latin name in the creature placeholder) — now in-scope items 10–12. N4–N7 stay deferred.
4. **Spotlight bar corner overhang (item 13, 2026-12-12, Vijay: *"pls go ahead"*):** inset `.story-spotlight-bar` horizontally (`left: 18px; right: 18px; border-radius: 999px;`) inside `.story-card`'s `18px` corner radius so it never juts out past rounded corners while keeping `overflow: visible` on `.story-card`. Rejected: wrapping `.story-card` in an extra overflow-clipping container.

## 3. Track Checklists
Complete the active track(s) before coding; mark an unused track `N/A — <reason>`.

### Track A — UI, Routing & State Edge Cases
- [x] **Omitted vs. Explicit Inputs (Tri-State):** Omitted optional flags (`null`/`undefined`) preserve existing user state (`localStorage`, active toggles) rather than resetting to `false`. (Voice settings, hint-shown flag and budget are untouched by a cancelled hold.)
- [x] **Idempotency & Re-Entry:** Firing a route, action, or `popstate` for the *already active* experience preserves in-flight state (chapter, elapsed progress). (A cancelled pending hold resumes the story at the same chapter/time; a second hold after "Mic ready" works normally.)
- [x] **History & Focus Hygiene:** Subsidiary/overlay transitions avoid flooding browser history and move focus out of newly hidden elements. (The S3 notice does not open the drawer or push history.)

### Track B — Visual, Simulation & Standards Retrofit
- N/A — no canvas, X-Ray, callout, narration or soundscape change. Copy changes are naming only (no science claims).

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS (452/452) | 2026-12-13 | Includes M1 (client + dock story-resume + budget unchanged), S1, S2, S3 (incl. exhausted mic tap & no fake story-resume), R4, R7/R8, R12 (incl. reduced-motion flip skip), a11y unit tests + updated `runtime-text.catalog.txt`. |
| `npm run test:ui` (incl. new M2 / S1 / R10 smoke cases) | 43/44 passed (`PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/google-chrome-stable`) | 2026-12-13 | M2 (`contain` no `paint` + viewport bounds), S1, and R10 all pass. Only failure is pre-existing `"Tab from #btn-gemini-send…"` (also fails on `d59599a` base). |
| Live browser check (`1280×800` & `390×844`; routing/`Esc`/Back if Track A) | PASS | 2026-12-12 | Verified on `http://localhost:8129`: spotlight bar inset (`left: 18px; right: 18px`), Kame drawer footer, `k` key in chat, empty chat mic tap (`0` `/api/live-token` calls + nudge), whale fact placeholder (`Ask Kame about the Bull Sperm Whale…`), and `44×44` `.kame-action-btn` at `390×844`, `412×915`, `844×390` with zero overflow. |
| Local checkpoint commit (`fix(kame-experience-review-fixes): implemented`) | `94672dc` / `86a5a11` | 2026-12-13 | Clean git tree before review |
| `/check-code d59599a plans/fixes/kame-experience-review-fixes` | PASS | 2026-12-13 | Reviewed `94672dc`, fixes verified at `86a5a11` (0 Must-Fix, 0 Should-Fix); deferred: N4–N7 |
| `/check-ui plans/fixes/kame-experience-review-fixes d59599a http://localhost:8129` | PASS | 2026-12-13 | Re-check at `86a5a11`: PASS (0 Must-Fix; `#fact-popup` `844×390` landscape & Kame tooltip overlap fixed). Not measurable in sandboxed browser: M1/M2/S3/rAF/audio (M1/S3 covered by unit tests). |
| Adversarial review re-check (`/check-feature`, combined Kame review) on the fixed build | CLOSE AFTER FIXES (items 1–2) | 2026-12-13 | 451/451 unit tests, browser tests 42/44 (`PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/google-chrome-stable`; pre-existing `"Tab from #btn-gemini-send…"` also fails on `d59599a`). Follow-up fixes for M2 smoke test & S3 `390 px` truncation applied below. |
