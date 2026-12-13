# Feature check: the Kame experience (`story-panel-gemini` + `kame-hold-to-talk` + `read-aloud-uk-female`)

- **Skill:** `/check-feature` (one combined review of three shipped specs), plus the 14 pre-build findings R1–R14 as a checklist.
- **Reviewer:** Claude, 2026-12-12, in the review worktree `/data/agent-home/DeepForagers-kame-review`.
- **Code reviewed:** `c9a25b8` on `20261212-kame-experience-feedback` = merge of `20261212` (tip `91dbfe6`) into `be7dc1b`. Base for the footprint: `c9abf81` (ancestor of `20261212`, last commit before `story-panel-gemini`'s build).
- **Specs:** [`plans/features/shipped/story-panel-gemini/DESIGN.md`](../../features/shipped/story-panel-gemini/DESIGN.md), [`plans/features/shipped/kame-hold-to-talk/DESIGN.md`](../../features/shipped/kame-hold-to-talk/DESIGN.md), [`plans/fixes/shipped/read-aloud-uk-female/DESIGN.md`](../../fixes/shipped/read-aloud-uk-female/DESIGN.md). `meet-kame` and `kame-read-aloud-voice` are unbuilt specs (no code landed), so they were not reviewed, apart from a stale-spec note (S8).
- **Live URL:** `http://localhost:8124` (served from the review worktree, `.env` from the main checkout so Gemini reports enabled). `/api/live-token` and `/api/chat` were blocked or held in the walk, so no Gemini calls were made.

## Verdict: **PASS AFTER FIXES**

2 Must-Fix items, both small and clear. This is not a pass: re-check after the fixes.

| | Count |
| :--- | :--- |
| Must-Fix | 2 |
| Should-Fix | 8 |
| Nice-to-have | 7 |

## Phase 0: brief, footprint, tests

- **Brief:** set by Vijay ("critical/adversarial review of the feature implementation") and the coordinator's checklist. The skill's confirm gate was skipped because this session ran unattended from the brief; scenes and viewports came from the brief (1280×800, 390×844, 412×915, 844×390, reduced motion).
- **Merge:** `git merge --no-ff 20261212` had no textual conflicts, but it left `be7dc1b`'s stale `plans/features/kame-hold-to-talk/` (the pre-build spec with section 2R) next to the archived `plans/features/shipped/kame-hold-to-talk/`. The stale copy was removed in the merge commit, as the brief asked. The pre-build spec was saved to `/tmp/kame-prebuild-spec.md` first.
- **Footprint** (`git diff --stat c9abf81..20261212`): `index.html`, `styles.css`, `ts/app.ts`, `ts/icons.ts`, `ts/narrator.ts`, `ts/pwa.ts`, `ts/ui/controllers.ts`, `ts/voiceDock.ts`, `tests/askOutLoud.test.ts`, `tests/simulation.test.ts`, `tests/ui/smoke.ui.ts` and the spec folders. Every commit in the range belongs to one of the three features; there are no later unrelated commits to check for drift.
- **Tests:** `npm run typecheck && npm run build && npm test` → **PASS, 447/447** (65 suites, 0 fail, 0 skipped).
- **Smoke (`npm run test:ui`):** not run. *Test-rig note:* this machine has no Playwright browser for the installed Playwright version (`~/.cache/ms-playwright/chromium_headless_shell-1255` is missing). The live walk used the installed `/usr/bin/google-chrome-stable` via `executablePath` instead. The scripts are in [`walk/`](./walk/).
- **Review-row authenticity:** every commit the three specs cite exists on `20261212` (`e923ed8`, `ef82444`, `1747002`, `1e015a6`, `098e181`, `b7c5374`). `/check-code` and `/check-ui` write no report files by design, so the PASS rows can only be traced to their fix commits (`1e015a6` "resolve 2b review findings", `b7c5374` "resolve check-code findings"). That is plausible but not independently verifiable. Two process notes:
  - `story-panel-gemini`'s `/check-ui` row names `http://localhost:8123`, Vijay's port, which agents must not use.
  - The `kame-hold-to-talk` live-check row says "hint once" PASS, but the hint is unreadable on every touch device (M2). Its desktop-emulated phone viewport has `hover: hover`, which is how this escaped.
- **The pre-build review never reached the build.** The approved `kame-hold-to-talk` spec (`e2a805c`, from the `db6c466` lineage) has no section 2R. R1–R14 lived only on `be7dc1b` / `893043a`. The builder therefore built without them, which explains most of the Partly / Not done rows below.

## R1–R14 checklist (pre-build review, `be7dc1b` §2R)

| R# | Item | Status | Evidence |
| :--- | :--- | :--- | :--- |
| R1 | Locked voice keeps a discovery path | **Fixed** (by D1) | Settings card stays the path. The hint only shows once voice is unlocked: `ts/voiceDock.ts:341-348` (`canShowHint` needs `voiceReady`). No dock badge when locked, live: `*-01-dock-locked.png`. |
| R2 | Per-chapter budget + exhausted state | **Partly** | Red `4/4` counter replaces the mic badge: `ts/voiceDock.ts:318-327`, test `tests/askOutLoud.test.ts:520-526`. No "All voice questions used…" toast: at 4/4 `canUseVoiceHold()` is false (`ts/voiceDock.ts:270-276`), so a hold silently acts as a tap and opens the chat (S3). The budget key is per episode (`ts/app.ts:462-465`, unchanged since `c9abf81`), so "per chapter" really means per dive. |
| R3 | Offline / mic denied / Gemini off → no badge, hold = tap | **Fixed** | `voiceFeatureActive` gates everything: `ts/voiceDock.ts:310-325`. Mic-denied notice: `ts/voiceDock.ts:253-259`. Note: `micDenied` sticks until reload (N7). |
| R4 | A tap on Kame never opens Live or asks for the mic | **Fixed for Kame and K, not for the chat/card mic** | Kame: `beginHold` only from the 300 ms timer, `ts/voiceDock.ts:530-535`. K: `ts/voiceDock.ts:457-466`. Live, all 4 viewports: tap → **0** `/api/live-token` calls, hold → 1. The shared mic/send button calls `beginHold` on `pointerdown` (`ts/voiceDock.ts:652-666`): a tap on the empty chat box's mic made **1** live-token call at every viewport (S1, `*-10-chat-mic-tap.png`). |
| R5 | First-ever mic permission during a hold | **Not done (Must-Fix M1)** | No "Mic ready, hold again" path exists. Release during `getUserMedia` is lost, so the mic listens with no finger down (repro below). |
| R6 | Press while thinking/answering stops it and opens nothing | **Fixed** | `ts/voiceDock.ts:509-514` (Kame), `:450-454` (K), `:656-659` (chat mic). The click is swallowed via `holdTriggered`: `:554-560`. |
| R7 | Voice from the open chat doesn't unpause; transcript lands in chat | **Fixed** | Chat and card modes never call `suspendStoryForVoice` (`ts/voiceDock.ts:781-783`). `onRecordChatQa` → `appendVoiceTurnToDrawer` (`ts/app.ts:484-490`, `ts/ui/controllers.ts:1973-2006`). `onResumeStory` only resumes when not paused (`ts/app.ts:475-480`). No test. |
| R8 | Creature card voice turn gets creature context | **Fixed** | `beginHold('fact')` opens the drawer on the creature first (`ts/voiceDock.ts:774-777`, `ts/app.ts:501-505`). `getSystemInstruction('fact')` uses `getActiveFactData()` (`ts/app.ts:454-460`). Live: the drawer shows "ASK KAME · Weddell Seal" mid-hold (`desktop-1280x800-16-fact-mic-hold.png`). Pointer capture survives the card hiding (event trace: `gotpointercapture → pointerup → lostpointercapture` on `#btn-fact-ask-send`). No test that a creature voice turn names the creature. |
| R9 | Don't touch drawer header/footer (meet-kame owns them) | **Changed** | This work set the eyebrow (`'ASK KAME'` `ts/ui/controllers.ts:1619`, `'YOUR STORY WITH KAME'` `:1689`) and the footer exists (`index.html:833`). That is fine per D9(d), but `plans/fixes/meet-kame/DESIGN.md` §1 still says the drawer shows "Ask Gemini Marine Guide" / "YOUR STORY WITH GEMINI" and the footer is missing. That spec is stale (S8). |
| R10 | K tap/hold, `repeat`, modifiers, typing guard, V/G retired | **Fixed** | Typing guard `ts/app.ts:1645-1646`, modifiers/`repeat` `ts/voiceDock.ts:436-443`. Live at 1280×800 and 844×390: typing "kk" in the chat keeps the drawer open and types. A second K (focus outside input) closes it. G and voice-V are gone; `V` only starts the Atlas screensaver (`ts/app.ts:1561`). README is stale (S5). |
| R11 | No flip/stage swap while pressed/listening; badges don't collide at 48 px | **Partly** | Badges: live mic badge ↔ count badge overlap **0 px** at 48 px on all phones (`*-08-dock-voice-on-mic-badge.png`). No guard: `_flipKameToStage` (`ts/ui/controllers.ts:671-708`) and the in-place swap (`:510-513`) ignore `is-pressing`/`is-holding`. Low risk, because the chapter clock is held during voice (`ts/voiceDock.ts:278-280`) (N2). |
| R12 | Life-stage mapping incl. backward jump | **Fixed** | `getKameLifeStage` `ts/icons.ts:109-118`. Applied per beat: `ts/ui/controllers.ts:503-513`. Reset on a new dive: `:450-458`. Divers use the phase step (`ts/app.ts:3617-3618`). Live, keys 1→2→3→4→1: hatchling → juvenile → adult → **elder → hatchling** at every viewport (`*-02-chapter-key*.png`). Flip timing measured in-page: ventral at 300 ms, back at 1261 ms (≈0.76 s hold). Reduced motion: no `is-flipping-mid` at any sample. |
| R13 | Inactive in Screensaver | **Fixed** | K: `ts/voiceDock.ts:428`. Hint: `:345`. Pointer: the dock is hidden in the screensaver. |
| R14 | Tests promised | **Partly** | Present: constants, life-stage mapping, SVG stages, one controller test (K tap/hold, mic/send, 0/4..4/4) in `tests/askOutLoud.test.ts:308-339+`, and read-aloud pickers in `tests/simulation.test.ts:2727`. Missing: pointer 299/301 ms, no Live connect on tap, the typing guard, first-permission hold, chat transcript + no unpause, creature context, backward jump, reduced-motion skip, a11y labels (S6). |

## Spec requirement trace (short)

| Spec item | Status | Evidence |
| :--- | :--- | :--- |
| SPG A1–A3 corner FAB gone, Kame in panel, count badge, fly-in | built | `index.html:519-545`. No `gemini-fab` in `index.html`/`ts/`. Live `*-01-dock-locked.png`. |
| SPG A5 one click = story + screenshot | built | `ts/app.ts:1102-1106`, `ts/ui/controllers.ts:1661`. Live meta "… • Live frame attached". |
| SPG A12 HUD obstacles | built | `ts/ui/controllers.ts:4068` |
| SPG B fixed-height phone card, 2-line clamp | built | `styles.css:7741-7760`. Live: 96 px at 390/412/844-landscape across chapters 1-4 and back. Titles 2 lines, no overflow. |
| SPG D11 "Gemini" only in plain-text labels/footer/legal | **partial** | 6 on-screen leaks (S2) |
| KHT 1 tap/hold | built | see R4 |
| KHT 2 mic badge / counter | built | see R2/R11 |
| KHT 3 first-time hint above icon | **broken on touch** | M2 |
| KHT 4 fill ring | built | live `is-pressing` at 150 ms on all viewports (`*-11-hold-ring-150ms.png`). Locked → no ring, hold = tap, 0 Live calls. |
| KHT 5/D6 shared mic/send | built, tap-connects | S1. 36 px targets (S4). |
| KHT 6 K key, help panel | built | help row "K Ask Kame · tap to chat, hold to talk". The "T Expand / Restore Gemini Window" row remains (S2). |
| KHT 7 long-press suppression | built | `styles.css:2987-2990`, `ts/voiceDock.ts:503-505` |
| KHT 8 a11y label | built | live aria-label "Ask Kame, a Gemini-powered chat. Hold to talk." only when voice is on |
| KHT 9 life stages + flip | built | see R12 |
| KHT 10/D9 creature card | built | live: "Ask Kame" + Kame icon, placeholder "Ask Kame about the Weddell Seal...", eyebrow "ASK KAME", footer shown (`*-14-*`, `*-15-*`) |
| RAUF 1–2 picker + pitch 1.0 | built | `ts/narrator.ts:105-152`. `pickNaturalistVoice` unchanged (diff is additive only). `ts/ui/controllers.ts:2536,2552` |
| RAUF 3 `voiceschanged` | built (lazy) | `ts/ui/controllers.ts:2494-2508` (N4) |
| RAUF 4 retry next voice once | built | `ts/ui/controllers.ts:2565-2575` |
| RAUF 5 Read aloud on voice answers | built | `ts/ui/controllers.ts:1993-2000` |
| REQUIREMENTS / README promotion | **missing** | S5 |

## Findings

### Must-Fix

**M1. First mic permission: the mic keeps listening after the child lets go (R5).**
- `ts/liveVoiceClient.ts:170-196` and `ts/voiceDock.ts:538-550`. `startHold` awaits `getUserMedia` while the phase is still `idle`. A release during that wait hits `releaseKamePointer` → `wasHoldTriggered && phase === 'holding'` is false → nothing. When permission resolves, `startHold` sets `holding` and listens until `MAX_HOLD_MS` (20 s) with no finger down. The story sits paused, and whatever the room says may be sent as a question. The same applies to K (`:473-485`) and the chat mic (`:668-672`).
- **Repro** (`walk/walk6.cjs`): 390×844 touch, voice on, `getUserMedia` delayed 1.5 s to stand in for the browser prompt. Hold Kame 600 ms, release. Expected (pre-build R5): no listening, "Mic ready, hold Kame again to ask". Actual: +2 s and +6 s after release, "KAME IS LISTENING · STORY PAUSED", `is-holding` true. Screenshot: `shots/phone-390x844-20-R5-listening-after-release.png`. Before that, at +0.5 s, the story is already paused ("■ Story paused") with the Q&A panel hidden.
- **Fix:** in `LiveVoiceClient`, flag a release that happens while the mic is being acquired (e.g. `endHold()` while `startingHold` sets `releasedBeforeReady`). After `ensureMicStream()`, if the flag is set, return `false` and emit a notice "Mic ready — hold Kame again to ask", not counted against the budget. Also let `VoiceDock` call `client.endHold()` (or a new `cancelPendingHold()`) on release whenever a hold was triggered, not only in `holding`.
- **Escaped:** `/check-code` and `/check-ui` (the permission was pre-granted in their runs). R5 never reached the build spec. Test candidate in §Test candidates.

**M2. The one-time "Tap to chat · Hold to talk" hint is clipped and unreadable on every phone and tablet (D2).**
- `styles.css:7215-7225`: under `@media (hover: none)`, `.story-dock` gets `contain: layout paint`, which clips paint to the dock box. The hint sits above the card (`styles.css:2934-2937`, `bottom: calc(100% + 12px)`), so its top ~17 px, the text, is cut off. It also covers the kicker line.
- **Repro:** 390×844, `isMobile`+`hasTouch`, voice on, fresh profile → open `/?episode=sailfish_invisible_sword`. Expected (KHT item 3): a readable bubble above Kame for 3 s. Actual: only the bottom sliver of the bubble shows, and the text is cut. `document.elementFromPoint` at the hint's text row returns `ocean-canvas`. Screenshot: `shots/phone-390x844-19-first-time-hint-2x.png` (desktop is fine: `shots/desktop-1280x800-19-first-time-hint-2x.png`). The hint is shown once per device, so a family on a phone never sees it. The same clipping applies to the "Hold longer to talk" nudge.
- **Fix:** either drop `paint` from that rule (`contain: layout`), or render `.kame-hold-hint` outside `.story-dock` (e.g. a fixed-position sibling positioned from Kame's rect). Then re-check at 390×844 with touch emulation.
- **Escaped:** `/check-ui` (phone viewport without `hover: none`). Smoke candidate below.

### Should-Fix

- **S1. A tap on the empty chat/card mic opens a Gemini Live session** (`ts/voiceDock.ts:652-666`). `pointerdown` → `beginHold` at once: the mic is acquired, `/api/live-token` minted, and the socket opened. Release <300 ms → "Hold the mic while you talk!". Live: 1 live-token call per tap at every viewport (`*-10-chat-mic-tap.png`). Under D6 a kid will tap the round button expecting "send". **Fix:** reuse the Kame 300 ms timer + fill ring for `bindChatMicButton`. A tap shows the "Hold to talk" nudge and never connects.
- **S2. "Gemini" still shows on screen against D11:**
  - `ts/ui/controllers.ts:1874` "✦ Gemini knows this whole story…": in every Kame tap's Story Log (`*-03-tap-chat-open.png`, `*-09-*`).
  - `ts/chatClient.ts:106` "Gemini had trouble answering just now".
  - `ts/chatContext.ts:1271` "Please type a question before asking Gemini."
  - `index.html:262` shortcuts "Expand / Restore Gemini Window".
  - `ts/episodes.ts:252` "…ask Gemini about whale acoustics!" (fact card interaction text).
  - `ts/chatContext.ts:198` system prompt "You are the Gemini Marine Guide". Asked "who are you?", the chat and the voice (it is reused by `buildVoiceSystemInstruction`) will introduce themselves as "the Gemini Marine Guide", not Kame.
  - **Fix:** "Kame knows this whole story…", "Kame had trouble answering just now", "…before asking Kame.", "Expand / Restore Kame chat", "…ask Kame about whale acoustics!", and "You are Kame (say KAH-meh), a friendly sea-turtle guide powered by Google Gemini, inside Living Ocean Atlas…". The prompt line belongs in the `meet-kame` copy deck if that spec owns Kame's voice.
- **S3. Exhausted budget: a hold silently opens the chat** (`ts/voiceDock.ts:270-276`, `:516-518`). At 4/4 the red counter shows, but holding Kame just acts as a tap, with no "All voice questions used for this dive — try typing!" toast (pre-build R2). **Fix:** in `pointerdown`, if `voiceFeatureActive && exhausted`, run the ring; on threshold, show the notice instead of opening the chat.
- **S4. Shared mic/send button is 36×36 px on phones** (`styles.css:7386-7392`), in both the chat and the creature card (live `btnSize [36,36]` at 390×844). A press-and-hold target under 44 px is hard for kids. **Fix:** 44×44 under the phone media query (the input row has room, see `phone-390x844-09-voice-on-tap-chat.png`).
- **S5. User docs not updated.** `README.md:151` still documents `G` "Open / Close Ask Gemini", `README.md:160` documents `V` "Hold to Ask Gemini", and there is no `K` row. `REQUIREMENTS.md:202` says "Kame … button (`#btn-story-archive`, `G` shortcut…)" and has no hold-to-talk, life stages, K, creature-card Kame look or UK-female read-aloud. The archival rule says to promote shipped behavior to REQUIREMENTS. **Fix:** update both.
- **S6. Promised tests missing** (R14, and KHT §4's "K tap/hold, shared mic/send, budget, life stages" is only one coarse controller test). Add the cases in §Test candidates.
- **S7. The pre-build review was lost** (process). R1–R14 (`893043a`/`be7dc1b`) were never merged into the spec the builder approved (`e2a805c`). **Fix:** when a spec is revised on a specs branch, merge it into the build branch before "Fix spec approved", or have the approval name the spec commit.
- **S8. `plans/fixes/meet-kame/DESIGN.md` §1 is stale.** It still says the drawer shows "Ask Gemini Marine Guide" / "YOUR STORY WITH GEMINI" with no footer. The drawer now reads "ASK KAME" / "YOUR STORY WITH KAME" with the footer (`ts/ui/controllers.ts:1619,1689`, `index.html:833`). It also still lists the Meet Kame life-stage line. **Fix:** refresh §1/§2 before that spec is approved, so the builder doesn't redo shipped work.

### Nice-to-have

- **N1. Dead code from the removed FAB, mic and V hold.**
  - CSS rules for classes no longer in HTML/TS: `.voice-mic-wrap`, `.voice-locked-toast`, `.voice-wave-ring`, `.voice-book-nudge`, `.voice-book-arrow`, `.gemini-cursor`, `.story-archive-box` (`styles.css:7260-7289`, `7691`, `7701`).
  - `LOCKED_VOICE_TOAST_MS` (`ts/voiceDock.ts:23`) is unused except by a test that asserts its value (`tests/askOutLoud.test.ts:249-251`).
- **N2. R11 guard:** queue `_flipKameToStage` / the stage swap while `#btn-story-archive` has `is-pressing|is-holding|is-thinking|is-answering` (`ts/ui/controllers.ts:503-513, 671`).
- **N3. Creature placeholder carries the Latin name** and truncates on phones: "Ask Kame about the Bull Sperm Whale (Physeter macrocephalus)..." (`ts/ui/controllers.ts:1361`, `phone-390x844-14-*.png`). Strip the parenthetical, as SPG D9 does for chips.
- **N4. Read aloud:** the `voiceschanged` listener is bound lazily on the first tap (`ts/ui/controllers.ts:2494-2508`). The first tap of a session can still see `[]` and fall back to `lang='en-GB'`. Bind it (and prime `getVoices()`) when the drawer controller is built.
- **N5. Kid-facing text:** the offline Story Log footer tells kids to "set GEMINI_API_KEY on the server" (`ts/ui/controllers.ts:1875`). The Settings line "via Gemini Live API" (`index.html:185`) is borderline under D11 (Settings is allowed the legal line only).
- **N6. 844×390 landscape:** with the chat open, the message area is a ~70 px sliver between the header and chips (`landscape-844x390-09-voice-on-tap-chat.png`). Consider hiding the progress strip/summary in short landscape.
- **N7. `micDenied` is sticky for the session** (`ts/voiceDock.ts:253-259`). After the parent allows the mic in browser settings, voice stays off until reload. Re-check `navigator.permissions.query({name:'microphone'})` on `syncVisibility`.

## Test candidates

1. **M1 (unit, `tests/askOutLoud.test.ts`):** stub `navigator.mediaDevices.getUserMedia` to resolve after 50 ms. Call `beginHold('dock')` via the 300 ms timer, release at 20 ms, await 100 ms. Assert phase `idle`, no `activityStart` sent, a "Mic ready" notice, and the budget unchanged.
2. **M2 (smoke, `tests/ui/smoke.ui.ts`):** 390×844 with `hasTouch: true, isMobile: true`, voice enabled in `localStorage`. Assert `document.elementFromPoint(center of #kame-hold-hint)` is the hint (or inside it).
3. **S1:** chat mic `pointerdown` + `pointerup` at 100 ms → `client.startHold` not called (spy), and no `/api/live-token` request in smoke.
4. **R4 regression:** Kame `pointerdown`/`pointerup` at 299 ms → `onTapKame` once, `startHold` never; at 301 ms → `beginHold('dock')`.
5. **R10:** `keydown` K with `target` = INPUT in `app.ts` → `voiceDock.handleKeyDown` not reached (smoke: type "k" in `#gemini-chat-input`, drawer stays open). This was verified live here.
6. **R7/R8:** `onTurnComplete` in mode `chat`/`fact` → `onRecordChatQa` called, `onSuspendStory` never. `getSystemInstruction('fact')` contains the creature name.
7. **R12:** `setStory` with chapter 4 then chapter 1 → `getKameStage()` = `hatchling`. With `prefers-reduced-motion` → no `is-flipping-mid`.

## Proposed spec corrections (for Vijay to approve)

- `kame-hold-to-talk` §4 live-check row: add "hint readable on a touch device (`hover: none`)", and record the M1/M2 fixes in a re-check row.
- `kame-hold-to-talk` §2 item 2: say "per dive" instead of "per episode" only if that is the intended budget scope (the code keys by episode/diver, `ts/app.ts:462-465`).
- `meet-kame` §1–§2: per S8.

## Ready-to-paste review rows

`| \`/check-feature plans/features/shipped/kame-hold-to-talk http://localhost:8124\` | PASS AFTER FIXES | 2026-12-12 | Reviewed c9a25b8 on 20261212-kame-experience-feedback (combined Kame review); Must-Fix: 2 (M1 first-permission hold keeps listening, M2 hint clipped on touch); report: plans/code_reviews/20261212_kame-experience_feature_check/report.md; deferred: none |`

`| \`/check-feature plans/features/shipped/story-panel-gemini http://localhost:8124\` | PASS AFTER FIXES | 2026-12-12 | Reviewed c9a25b8 (combined Kame review); Must-Fix: 0 own (Should-Fix S2 Gemini wording, S5 docs); report: plans/code_reviews/20261212_kame-experience_feature_check/report.md; deferred: none |`

`| \`/check-feature plans/fixes/shipped/read-aloud-uk-female http://localhost:8124\` | PASS | 2026-12-12 | Reviewed c9a25b8 (combined Kame review); Must-Fix: 0; report: plans/code_reviews/20261212_kame-experience_feature_check/report.md; deferred: N4 lazy voiceschanged |`
