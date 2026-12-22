# Feature Spec: Story Panel Switch (`story-panel-toggle`)

> **How to use:** *"Spec approved"* moves `Fix Spec` to `Implementation Ready` and commits the spec locally (`spec(story-panel-toggle): approved`), then stops. Do not modify production code until *"Start implementation"* (Phase 2a). Keep in the active folder after implementation until verified and explicitly archived (→ `plans/features/shipped/story-panel-toggle/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implemented | 2026-12-21 | *"Spec approved"* — ready for Phase 2a once `hud-shrink-panels` is merged |
| 2a — Build & Polish | Approved | 2026-12-21 | *"2a approved"* — started with *"/build @plans/features/story-panel-toggle/ por favor"* on `20261221-story-panel-toggle` |
| 2b — Checkpoint & Review | PASS | 2026-12-21 | Commit (`feat(story-panel-toggle): implemented`): `cdfc484` |
| Archived | Done | 2026-12-21 | *"Verified, archive it"*. Moved `plans/features/story-panel-toggle/` → `plans/features/shipped/story-panel-toggle/` and merged into day branch `20261221` |

- **Track:** `Both` — mainly Track A (UI / state); Track B only for X-Ray pill clearance and the standards text.
- **Governing standards:** [`canvas-callouts-spec.md`](../../../../rules/standards/canvas-callouts-spec.md) §2, [`episode-platform-and-ux-spec.md`](../../../../rules/standards/episode-platform-and-ux-spec.md) §1.1 and §1.4

### Decision Log
**Agreed with Vijay**
- `2026-12-21` · Ideation · **The bottom panel is too tall** (*"it does seem fatty to me"*) · Rejected: showing the chapter names over the scene on mouse movement (the mouse moves constantly while clicking animals, and touch has no mouse movement).
- `2026-12-21` · Ideation · **The user hides the panel; it never hides by itself, and the choice is remembered** (*"not automatically, but give the user an option to shrink and remember that settings"*).
- `2026-12-21` · Ideation · **A Settings switch controls it.** Off moves Kame to the bottom right; on brings the full panel back (*"when the user goes back to the setting and re enables the story board in the setting, then we will get the full view bak"*) · Rejected: clicking the panel or a title pill to shrink and expand.
- `2026-12-21` · Ideation · **Kame never moves during a tap or hold** (*"kame cannot move"*). It moves only when the switch changes or the layout itself changes (resize, rotation).
- `2026-12-21` · Ideation · **Holding Kame opens a conversation panel, which closes when the conversation ends** (*"when the conversation dies, will go back to its shrunken form"*).
- `2026-12-21` · Ideation · **Chapter title appears beside Kame for 4 s, then fades** (*"Briefly, then fade"*) · Rejected: a permanent title; no title; top-center placement (taken by `#zone-pill`, the replay label and the planned Kame Challenges coin).
- `2026-12-21` · Ideation · **Live captions hide with the panel** (*"Hide with the panel"*) · Rejected: a separate subtitle strip.
- `2026-12-21` · Ideation · **Portrait phones get the switch** (*"Yes, include them"*). Landscape phones already have this layout and do not change.
- `2026-12-21` · Ideation · **The animal fact card stays near the animal, and the Gemini chat opens over Kame, as today** (*"kame cannot be seen when the gemini chat card is active"*) · Rejected: moving the fact card above Kame.

**Build changes agreed with Vijay during 2a**
- `2026-12-21` · 2a · **The conversation panel moves to the left of Kame, much wider, with smaller text on two lines (§2.3)** (*"maybe 80% of the available width and also the text can be a point smaller … may be even 2-3 points smaller and in two lines"*; *"i only want 80% of the available space :). yes build it"*). Why: at `360 px` only about 30 characters of the answer were visible. Two lines scroll up instead of panning sideways (proposed by Claude, so words stay still while being read) · Rejected: a `960 px` maximum width. Up to `640 px` wide the panel stays above Kame, because only about `300 px` is free beside it.
- `2026-12-21` · 2a · **The conversation panel is about 90% transparent (§2.3)** (*"a lot more transparent. almost very close to the background … (90% transparency)"*; *"Build it"* after seeing a mockup). White text with a soft dark outline and a slight blur keep it readable over pale fish and ice · Rejected: cyan answer text, which fades against bright water.
- `2026-12-21` · 2a · **Kame is vertically centered on the conversation panel (§2.2)** (*"can the kame icon be center aligned wrt to the chat box"*; *"Build it"*). Kame's resting place rises for good, so it still never moves during a tap or hold · Rejected: raising Kame only while talking.
- `2026-12-21` · 2a · **`B` (story board) turns the Story Panel on and off (§2.1)** (*"we need to have a keyboard shorcut support for this"*; *"shrinking the story panel"*). Replaces "No hotkey" in P2. Key chosen by Claude: `B` was unused, and `S` and `P` are taken.
- `2026-12-21` · 2a · **`Shift+K` starts and stops talking to Kame (§2.3)** (*"k -> chat, shift+k (K) -> talk to kame"*). Starts on the press, with nothing to hold; `K` keeps tap = chat and hold = talk. Works with the Story Panel on or off.
- `2026-12-21` · 2a · **`Shift+K` without unlocked voice shows a reminder card for 3 s (§2.3)** (*"a nice modal reminder to enable voice talk in settings for 3 seconds"*) · Rejected: opening the chat instead.
- `2026-12-21` · 2a · **"Type instead" is removed, with the Story Panel on or off (§2.3)** (*"remove type instead"*). Typing stays one tap on Kame (or `K`) away after stopping. The microphone-blocked notice now ends "or tap Kame to type."
- `2026-12-21` · 2a · **The stop hint becomes a `3 s` bubble on top of Kame (§2.3)** (*"may be as a pop for 3 secs and disappear. show right on top of kame"*). Reuses Kame's existing hint bubble. Up to `640 px` wide the panel is right above Kame, so the bubble sits to Kame's left. Panel on and landscape phones keep the status line.
- `2026-12-21` · 2a · **The listening prompt reads "Ask me! What do you want to know? 🙂", with the Story Panel on or off (§2.3)** (*"should we say "speak your question". feels funny"*; *"cool"* to the proposal). Leaves out "I am listening" because the badge above already says it.
- `2026-12-21` · 2a · **A thin dashed white border shows only while Kame is listening, Story Panel off (§2.3)** (*"wondering if a nice dashed border (white or gray) around the box would be [c]ool"*; *"cool"* to the proposal; *"only when this mode is on. to have that border"*). It marks the child's turn to talk and fades as Kame answers · Rejected: always on, which brings the boxed look back; gray, which gets lost on dark water.

**Build changes (proposed by Claude during 2a; accepted `2026-12-21` with *"2a approved"*, which was stated to cover this and the unchanged switch note `Hides story text`)**
- `2026-12-21` · 2a · **Chapter-name cut-off differs for Hero Divers and episodes (§2.5).** Measured: the longest episode set plus its own phase tag needs `1266 px` (Cape Gannet), but `.story-body` is never wider than `1068 px`, so one cut-off from the longest set would hide the four names everywhere. Hero Divers (longest need `826 px`) show all four from `840 px`; episodes always show dots plus the active name. A phase tag that still does not fit is cut off with `…`.
- `2026-12-21` · 2b · **Up to `640 px` wide, the voice-limit icon hides during a conversation (§2.3).** `/check-ui` Must-Fix: the conversation panel covered it, leaving a blurred red spot. Offered to Vijay before *"2a approved"*; built by Claude as the review fix.

**Defaults P1–P4** (proposed by Claude; confirmed `2026-12-21` by *"Spec approved"*)
- **P1 · Slimmer full panel:** the phase tag and chapter names share one line (§2.5).
- **P2 · Switch text:** `Story Panel`, with the note `Hides story text` while it is on. ~~No hotkey~~ → `B` (see the 2a Decision Log entry).
- **P3 · Settings gear dot:** lights up while the panel is off, as it does for sound and narrator, so people can find their way back.
- **P4 · Separate spec:** not part of `hud-shrink-panels`, which was already built and in review.

## 1. Problem & Root Cause
- `.story-card` stays on screen for the whole experience. Cinema Mode (`H`) is the only way to hide it, and that hides Kame and every other panel too.
- On desktop, `.story-meta-row` is a column, so `#phase-stepper` takes a full line above `#story-phase` (about 26 px by CSS; not measured live).
- Landscape phones (`isLandscapePhone()`, `styles/08-voice-landscape.css`) already hide the panel, fix Kame bottom right and open `#voice-qa-panel` above it. This feature brings that layout to the other screen sizes behind a switch.

## 2. Proposed Change

### 2.1 The switch
- New row `#btn-story-panel` (`role="switch"`) in Settings → View & Utilities, above Cinema Mode. **On by default.**
- Saved as `storyPanel: boolean` in `deepforagers.settings` (`UserSettings`). Missing or invalid → `true`.
- Off adds the class `story-panel-off` to `#app`. It is applied at startup, before the first dive can start, so the panel never flashes.
- It applies to all 8 Hero Divers and all 24 episodes, and takes effect at once, also while paused.
- `B` does the same as clicking the row and is saved the same way. It is ignored while typing, with `Ctrl` / `Cmd` / `Alt`, in Cinema Mode, on the Atlas and on landscape phones. It is listed in the row, the Keyboard Shortcuts popover and `README.md`.
- The row is hidden on landscape phones, where it would do nothing. The saved value is kept.
- No URL flag. `hud=0` still means Cinema Mode.

### 2.2 Layout when off
Applies at every size except landscape phones, which keep their current rules.

| Element | When off |
|---|---|
| `.story-card` | No background, border, shadow, blur, padding or fixed height; ignores the pointer |
| `.story-icon`, `.story-spotlight-bar` | Hidden |
| `.story-body` | Visually hidden, still read by screen readers |
| Kame (`.kame-dock-wrap`) | Fixed `16 px` from the right edge and centered on the height of the conversation panel (`94 px`, resting `16 px` from the bottom), so `37 px` from the bottom at `52 px` size; `16 px` from the bottom up to `640 px` wide (plus safe areas). Current size, with its message count and mic badges |
| Bottom progress bar | Unchanged |

- Story beats still update and are still saved to Kame's story log. The flying title is replaced by Kame's existing short pulse, because it would start from a hidden title.
- Chapter names are not keyboard-focusable while hidden. Keys `1`–`4` and `[` / `]` still work.
- Cinema Mode, the Atlas and the Ocean Reel hide Kame as they do today.

### 2.3 Kame when off
1. **Tap** (or `K`): opens the chat, as today. The drawer covers Kame until it closes.
2. **Hold** (or hold `K`): the ring fills as today. The conversation panel (`#voice-qa-panel`) opens only when voice starts at `600 ms`, so a tap never flashes it. If voice is not unlocked, a hold behaves as it does today.
   `Shift+K` starts voice at once and stops it when pressed again; releasing it never cancels the microphone prompt. If voice is not unlocked, a centered card (`#voice-off-card`) points to Settings for `3 s`, without pausing the story, taking focus or blocking clicks. If voice is unlocked but offline or the microphone is blocked, it acts like plain `K`. At the voice limit it shows the usual limit notice.
3. **Conversation panel:** left of Kame with a `12 px` gap, `16 px` from the bottom and vertically centered on Kame, `80%` of the width between the left screen margin (`16 px`) and that gap. The answer is `17 px` text on two lines; when they are full it scrolls up one line, so the newest words always show. While Kame listens, a thin dashed white border marks the child's turn and the prompt reads `Ask me! What do you want to know? 🙂`; the border fades when Kame starts to answer. The badge and question share one row above it; at the start of each conversation a bubble on Kame says `Tap Kame or press Esc to stop` for `3 s`; while listening, the question being spoken uses the two lines. Up to `640 px` wide the panel sits directly above Kame instead, `100vw − 32px` wide, with the same two-line answer. Its background is only a 10% dark tint with a `3 px` blur, no border or shadow, and white text with a soft dark outline. Kame does not move.
4. **End** (tapped off, `5 s` of silence or an error): the panel closes as soon as voice returns to idle and any notice has finished. The story resumes as today.
5. A conversation never changes the saved switch. If the switch is changed during a conversation, the conversation continues in the new layout.
6. The voice-limit icon sits above Kame. Its current desktop position, below Kame, would be off screen. Up to `640 px` wide it hides during a conversation, because the panel is there; Kame's red count still shows the limit.
7. `lockStoryCardHeight()` does nothing while the panel is off, so no invisible minimum height is left behind.

### 2.4 Chapter title
- Reuses `#chapter-toast` and its `4 s` timer. `_syncChapterToast()` also runs when the panel is off, instead of only on landscape phones.
- Position: left of Kame, `12 px` gap, vertically centered on Kame, one line, cut off with `…` if it would leave the screen. Landscape phones keep the top-center position.
- Clicking it opens the story log, as today. It is hidden in Cinema Mode, on the Atlas, and while the conversation panel is open.
- Reduced motion: it appears and disappears without movement.
- Turning the panel back on hides it at once.

### 2.5 Slimmer full panel (P1)
- Above `768 px`, `.story-meta-row` becomes one line: phase tag left, chapter names right.
- When four names do not fit beside the phase tag, show four dots plus the **active** name. Decide by the width of `.story-body` (container query), not the window: Hero Divers show all four names from `840 px`; episodes always use dots plus the active name (see the 2a Decision Log entry for the measurements). The line must never wrap or overlap; a phase tag that is still too long ends in `…`.
- Hidden names keep their tooltip, accessible name and click target.
- Keep the `6 px` title gaps (`tests/story-title-gap.test.ts`). Phones (`≤ 768 px` wide or `≤ 600 px` tall) keep their `96 px` card.

### 2.6 Other cards
- **Animal fact card:** no change. From `640 px` wide it opens near the animal and already keeps its bottom edge `96 px` above the screen edge, which clears Kame. Narrower screens keep today's bottom position, which covers Kame; the card has its own Kame button.
- **Conversation panel over a fact card:** the conversation panel is drawn on top. `.story-dock` (`z-index: 20`) must rise above `.fact-popup` (`54`) while voice is active with the panel off.
- **Mission and globe cards:** the conversation panel must not cover them at the sizes in §4. If it would, limit the conversation panel's height; do not move Kame.

### 2.7 X-Ray pills
- `measureHudLayout()` treats `story-panel-off` like a landscape phone for the **bottom** only: `bottomInset = 24`, with `#btn-story-archive`, a visible `#chapter-toast` and an open `#voice-qa-panel` as obstacles instead of `.story-card`. Top measurements are unchanged.
- `HudLayoutObserver` already watches `#app` classes, so changing the switch re-measures. No DOM reads in the frame loop.
- Creature and camera positions do not change; the freed space simply shows more ocean.
- Tier 4 canvas cards must not sit under Kame (check in §4).

### 2.8 Files touched
| File | Change |
|---|---|
| `ts/chatContext.ts` | `storyPanel` in `UserSettings`, defaults and `parseUserSettings()` |
| `ts/app/settings.ts` | Apply, save and sync the switch; gear dot |
| `ts/app.ts`, `ts/app/bindings.ts`, `ts/app/domCache.ts`, `ts/ui/controllers/domRefs.ts` | Wire the row; focusability of chapter names |
| `ts/ui/controllers/hud.ts` | Chapter title condition; pulse instead of flying title |
| `ts/ui/controllers/hudLayout.ts` | Bottom inset and obstacles when off |
| `ts/app/keyboard.ts` | `B` shortcut |
| `ts/voiceDock.ts`, `ts/liveVoiceClient.ts` | Skip the height lock when off; scroll the two-line answer up; `Shift+K`, reminder card, stop bubble, listening prompt; blocked-microphone notice |
| `index.html` | Settings row; reminder card; shortcuts list |
| `styles/01-base-shell.css`, `styles/02-top-bar-popovers.css`, `styles/04-story-dock-modals.css`, `styles/06-field-guide-responsive.css`, `styles/08-voice-landscape.css` | One-line row; panel-off layout, sharing the landscape rules where possible |
| `tests/chat.test.ts`, `tests/story-panel-toggle.test.ts` (new), `tests/ui/smoke.ui.ts`, text catalog fixtures | See §4 |
| `rules/standards/episode-platform-and-ux-spec.md` | §1.1: all four chapter names show when they fit, otherwise dots plus the active name; §1.4: story text shows while the Story Panel is on, and is always logged |
| `rules/standards/canvas-callouts-spec.md` | Bottom inset when the panel is off |
| `AGENTS.md`, `plans/episodes/DESIGN_TEMPLATE.md`, `plans/episodes/preview-base.html` | Same change (Living Directory Rule) |
| `REQUIREMENTS.md`, `README.md` | Story dock requirement; Settings list |

### 2.9 Related work
- **`hud-shrink-panels` (built, in review):** touches many of the same files. Start this build only after it is merged into the day branch.
- **`live-captions` (approved, not built):** while the panel is off, captions count as off: no caption text and no silent-caption timing. Its Settings row is disabled with the note `Needs Story Panel`, and the saved choice returns with the panel. Whichever feature is built second adds this rule.
- **`kame-challenges` (approved, not built):** its coin sits top center; no overlap.

### 2.10 Known risk
With both the panel and the narrator off, the only running story is the brief chapter titles. The user chose this, the switch says so, and Kame's story log keeps every beat.

## 3. Track Checklists

### Track A — UI, Routing & State Edge Cases
- [x] **Omitted vs. Explicit Inputs (Tri-State):** a missing or invalid saved value means on; no URL flag can reset it (§2.1).
- [x] **Idempotency & Re-Entry:** replay, chapter jump, `popstate` and a new experience never change the switch (§2.1).
- [x] **History & Focus Hygiene:** the switch never touches the URL or history; hidden chapter names cannot take focus (§2.2).
- [x] **Panel-Swap Consistency:** the conversation panel and Kame share the same center line (right edge up to `640 px` wide); the panel is a lighter, see-through version of the glass surface (§2.3).

### Track B — Visual, Simulation & Standards Retrofit
- [x] **Applicable standards:** pill clearance holds in both states (§2.7); standards text changes in the same build (§2.8). No simulation, narration, soundscape or creature rendering changes.
- [x] **Factual claims & telemetry:** no new claims or numbers.

## 4. Verification & Review Record

**Acceptance checks**
- [x] `1280×800`, one Hero Diver and one episode: off hides the panel and moves Kame bottom right; on restores the full panel at the current story beat.
- [x] The choice survives a reload, with no flash of the panel.
- [x] Panel off: Kame's position is identical before, during and after a tap, a hold and a full conversation (`?test=true&mockVoice=1`).
- [x] A tap never shows the conversation panel; it closes after tapping off and after `5 s` of silence.
- [x] A chapter change shows the title beside Kame for 4 s; clicking it opens the story log.
- [x] Closing the chat drawer shows Kame in the same place.
- [x] `1280×720` and `834×1194`: the conversation panel does not cover the mission or globe card, big or shrunk, and is drawn above an open fact card.
- [x] `390×844`: the switch works; Kame, title and conversation panel stay on screen.
- [x] `844×390`: identical to before, and the switch row is hidden. Rotating keeps the saved choice.
- [x] X-Ray on with the panel off: no pill under Kame, the title or the conversation panel. No Tier 4 card under Kame in any of the 32 experiences.
- [x] Panel on: the phase tag and chapter names share one line at `1440`, `1280`, `1024` and `834 px`, with the longest names, without wrapping. Panel height before → after: `145 → 125 px` at `1440` and `1280`; `184 → 148 px` at `1024` and `180 → 128 px` at `834` (Cape Gannet, whose phase tag ends in `…` at those two widths).
- [x] Keyboard only: the switch and `B` work, and hidden chapter names never take focus.

**Automated tests:** settings parsing in `tests/chat.test.ts`; layout measurement, chapter title condition and height lock in `tests/story-panel-toggle.test.ts`; one smoke case (off → hold → conversation ends → reload → on).

| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-21 | `605/605`; UI smoke `50/50`, including the Story Panel case (rerun after the last 2a change) |
| Live browser check (`1280×800`, `834×1194`, `390×844`, `844×390`; routing/`Esc`/Back) | PASS (simulated input) | 2026-12-21 | Claude's `:8124`, headless Chromium, mock voice; also `1280×720`, `1024`, `1440`. All 32 experiences × 4 chapters × 4 sizes: no pill or Tier 4 card under Kame. The faint background `Thermocline / Halocline` water label can still pass behind Kame (unchanged code). Wider two-line conversation panel rechecked with a long streamed answer at `1868`, `1440`, `1280`, `1024`, `834`, `640` and `390 px`: `80%` width, newest words in view, no HUD card or pill covered, Kame still. See-through panel checked over all 32 experiences at `1280×720` (text and badge outline strengthened for the pale sand in the dolphin episode); 32-experience Kame sweep rerun at Kame's new height. `B` checked: on/off and saved, with Settings open, mid-conversation; ignored while typing, with `Ctrl`, in Cinema Mode, on the Atlas and at `844×390`. `Shift+K` checked with the panel on and off (starts at once, stops on `Shift+K` or `Esc`), its voice-off card at 3 sizes, and the 3 s stop bubble at 5 sizes (never over the panel or Kame; `844×390` keeps the status line). Real microphone and real phone not tested. |
| Local checkpoint commit (`feat(story-panel-toggle): implemented`) | `cdfc484` | 2026-12-21 | Clean git tree before review |
| `/check-code 20261221 plans/features/story-panel-toggle` | PASS | 2026-12-21 | Reviewed `cdfc484`, fixes verified at `22f476b` (tests for the `B` guards, and for `Shift+K` at the voice limit or with the mic blocked); the later one-rule CSS fix and its test at `04b7c03` also checked; deferred: none |
| `/check-ui plans/features/story-panel-toggle 20261221 http://localhost:8124` | PASS | 2026-12-21 | Claude's `:8124`, simulated input. Reviewed `5350372`, fixes verified at `04b7c03` (voice-limit icon was covered by the conversation panel on phones); deferred: none; blocked: T14 (real mic & phone long-press manual check, with Vijay). Should-Fix → none open |
| `/check-feature plans/features/shipped/story-panel-toggle http://localhost:8129` | PASS | 2026-12-21 | Reviewed 8917855 on 20261221 (detached worktree); Must-Fix: 0; Should-Fix: 4; report: plans/code_reviews/20261221_story-panel-toggle_feature_check/report.md; deferred: none; blocked: T10 (real mic & phone long-press, with Vijay) |
| Real phone & microphone: hold Kame to talk (`/check-ui` T14, `/check-feature` T10) | PASS (per Vijay) | 2026-12-22 | Vijay, manual phone check: *"i checked on the phone, looks fabulous"*; hold-to-talk: *"yup. works fabulous too :)"*. Closes the blocked T14 and T10 |
