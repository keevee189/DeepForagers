# Late Adversarial Feature Review: `story-panel-toggle`

- **Feature spec:** `plans/features/shipped/story-panel-toggle/DESIGN.md`
- **Date:** 2026-12-21
- **Reviewed ref:** `8917855` on branch `20261221` (evaluated in isolated detached worktree `/tmp/df-check-feature-story-panel-toggle`; main workspace untouched)
- **Live URL:** `http://localhost:8129` (Antigravity's port)
- **Verdict:** **`PASS`** (0 Must-Fix · 4 Should-Fix · 3 Nice-to-have · `T10` hardware-only check remains with Vijay)

---

## Test & Check Status Summary

| ID | Test / Check | Req | Status | Evidence / Notes |
| :--- | :--- | :--- | :--- | :--- |
| T1 | Settings switch, persistence, no-flash reload, gear dot, and `B` shortcut + guards (`1280×800`) | R1, R2 | PASS | Switch above Cinema Mode, ON by default, `story-panel-off` persists across reload with no flash, `#settings-dot` lights up, `B` listed in Settings & Shortcuts popover, ignored in chat input, `Ctrl+B`, `Alt+B`, Cinema Mode (`H`), Atlas. |
| T2 | Panel-off layout, Kame geometry, focus hygiene, paused toggle (`1280×800`) | R1, R3 | PASS | `.story-card` collapsed (`0×0`), `.story-icon`/`.story-spotlight-bar`/`.story-body` hidden, progress bar intact (`y=795.67, h=4.99`), Kame `16 px` right / `37 px` bottom (`x=1212, y=711.67, 52×52`), hidden steps excluded from Tab order, `1`–`4`/`[`/`]` work, paused toggle works, Atlas/Cinema/Reel hide Kame, URL/switch invariant across nav & replay. |
| T3 | Chapter title toast `#chapter-toast` (`1280×800`) | R6 | PASS | Cape Gannet Ch 2 (`x=1023.30, y=720.66, 176.70×34`): exact `12.00 px` left of Kame, `0.01 px` vertical center delta; auto-fades after ~4 s; click opens story log; hides immediately on `B`, `H`, Atlas (`step_75_shot_2.png`). |
| T4 | Kame tap, hold (`600 ms`), `Shift+K`, `#voice-off-card` (`3 s`), zero-movement (`1280×800`) | R4, R5 | PASS | `#voice-off-card` centered (`470, 322.18, 340×156.30`), non-blocking, no focus steal, no pause (`step_82_shot_1.png`). Kame rect identical (`1212, 711.67, 52×52`) before/during/after tap, hold, and voice. Hold opens panel only at `600 ms`. `Shift+K` starts/stops immediately (on & off), `Esc` stops. |
| T5 | Conversation panel geometry, styling & lifecycle (`1280×800`, `?test=true&mockVoice=1`) | R4, R5 | PASS | Listening (`step_106_shot_2.png`): `252.80, 690.77, 947.20×93.89` (`12.00 px` gap, `0.05 px` center delta, exact `80%` width), dashed white border only while listening, prompt `Ask me! What do you want to know? 🙂`, `3 s` stop bubble above Kame, `"Type instead"` absent. Mid-talk `B` toggle adapts cleanly. Silence timeout & `Esc` close panel. *(Note: "tapped off" means tapping Kame, not empty ocean — Nice-to-have #1.)* |
| T6 | Slimmer full panel P1 (`1440`, `1280`, `1024`, `834 px`) | R7 | PASS | Single-line `.story-meta-row` (`h=16.77`) across all widths. Whale shows 4 names at `1440`/`1280` (`.story-body >= 840 px`), dots + active at `1024`/`834`. Cape Gannet always dots + active with clean ellipsis (`step_127_shot_2.png`). Hidden steps keep `aria-label` + `data-tooltip` and remain clickable. *(Transient `"Tap to chat"` bubble overlap on toggle-ON noted as Nice-to-have #1.)* |
| T7 | Other cards & z-index stacking (`1280×720`, `834×1194`) | R8 | PASS | `.story-dock:has(.story-card.is-voice-active)` raises z-index to `55` above `.fact-popup` (`54`). At `1280×720` (`step_139_shot_1.png`) and `834×1194`, `.fact-popup`, Mission, and Globe cards (big & shrunk) do not overlap `#voice-qa-panel`. |
| T8 | Portrait phone (`390×844`) & landscape phone (`844×390`) | R1, R2, R5, R6 | PASS | `(Should-Fix #2)` Portrait: switch works, Kame `16 px` right/bottom (`326.18, 780.80, 48×48`), toast on-screen (`step_24_shot_1.png`), panel above Kame (`358.18 px`), stop bubble left of Kame, voice-limit icon rule hides on `<= 640 px` during voice. Landscape: switch hidden, `B` ignored, top-center toast, inline status line, saved value kept on rotate back. *(Brief 240 ms toast fade behind stop bubble on `390×844` in `step_26_shot_1.png`; pre-existing landscape Cape Gannet Settings/Telemetry overlap logged separately.)* |
| T9 | X-Ray pills & Tier 4 clearance + stress (`1280×800`, `390×844`) | R3, R9 | PASS | Sperm Whale Ch 1–4 + voice at both sizes: zero pills or Tier 4 cards under Kame, toast, or conversation panel. Rapid 6× `B`, resize cycle, and mid-flow `Esc` left no stuck state or errors. |
| T10 | Real microphone & real-phone touch long-press | R11 *(non-core)* | BLOCKED | Hardware-only; not runnable in headless/webview browser. Deferred to Vijay (same as original `/check-ui` `T14`). |
| C1 | Settings parsing, persistence, startup class, gear dot, nav immutability | R1, R3 | PASS | `ts/chatContext.ts:1730-1772`, `ts/app/settings.ts:151-233`, `tests/chat.test.ts:767-776`. Defaults `storyPanel: true`, applies before dive, updates gear dot `has-custom-state`. |
| C2 | `B` shortcut, `Shift+K` / `K`, guards, `#voice-off-card` lifecycle | R2, R4 | PASS | `(Should-Fix #3)` `ts/app/keyboard.ts:333-336`, `ts/voiceDock.ts:564-632`, `ts/liveVoiceClient.ts:256`. Guards & fallbacks match spec; `#voice-off-card` timer lacks cleanup on `Esc`/Atlas/Cinema. |
| C3 | Panel-off CSS, Kame coordinates, SR-only `.story-body`, focusability, pulse, toast | R3, R6 | PASS | `styles/08-voice-landscape.css:1242-1361`, `ts/ui/controllers/hud.ts:283-289,1019-1064`. All coordinates, SR-only rules, `tabindex="-1"`, pulse swap, and reduced-motion match spec. |
| C4 | Conversation panel CSS/DOM, 2-line scroll, dashed border, stop bubble, `"Type instead"`, height lock, limit icon | R4, R5 | PASS | `(Should-Fix #1)` `styles/06-field-guide-responsive.css:589-752`, `ts/voiceDock.ts:965-968,1040-1058,1224-1255`, `index.html:662`. `isStoryPanelOff()` in `ts/app.ts` omits `!isLandscapePhone(...)` (harmless today, inconsistent with `hud.ts`). |
| C5 | Slimmer full panel (P1) container query & truncation | R7 | PASS | `styles/04-story-dock-modals.css:236-277`. `@container story-body (max-width: 839px)` and `#app.is-rare-episode` rule match Decision Log. `tests/story-title-gap.test.ts` passes. |
| C6 | Z-index stacking & `measureHudLayout()` / `HudLayoutObserver` | R8, R9 | PASS | `styles/08-voice-landscape.css:1310-1312`, `ts/ui/controllers/hudLayout.ts:21-28,50-85,113-128`. `bottomInset = 24`, exact obstacles, watches `#app` + toast + QA panel classes, zero frame-loop DOM reads. |
| C7 | Automated tests audit | R10 | PASS | `(Should-Fix #4)` `tests/story-panel-toggle.test.ts` (368 lines) & `tests/ui/storyPanelContract.ts` (107 lines) cover core invariants; minor assertion fragility noted below. |
| C8 | Docs, standards & `rules/skills/*.md` sync audit | R10 | PASS | `README.md`, `REQUIREMENTS.md`, `AGENTS.md`, `rules/standards/canvas-callouts-spec.md`, `rules/standards/episode-platform-and-ux-spec.md` all updated consistently. |
| C9 | Drift hunt: unrequested behavior, shared-code side effects, `35a41a3` overlap | Drift / Smoke | PASS | Atlas & Ocean Reel clean with `story-panel-off`. No unintended regressions from `35a41a3` (`feat(hud-shrink-panels): implemented`). Pre-existing Cape Gannet landscape modal/telemetry overlap noted. |

---

## Baseline Results (Worktree `8917855`)
- `npm run typecheck && npm run build && npm test`: **PASS (`605/605`, 0 fail)**
- `npm run test:ui`: **PASS (`50/50`, `UI_SMOKE_SUMMARY={"passed":48,"failed":0,"score":0,"tripped":false}`)**

## Footprint Check
- Feature commits (`db6ea14`..`3600334`, 15 commits) changed **32 non-spec files** (34 paths including pre/post archive move).
- **27 of 32** were named in `DESIGN.md` §2.8; **5 additional test/helper files** were updated (`tests/helpers/voiceDockHarness.ts`, `tests/kame-hold-controller.test.ts`, `tests/kame-voice-test-mode.test.ts`, `tests/screensaver.test.ts`, `tests/ui/storyPanelContract.ts`).
- Later commits touching footprint: **`35a41a3`** (`feat(hud-shrink-panels): implemented`) — clean merge, no regressions.

---

## Findings

### Must-Fix
none

### Should-Fix
1. **`isStoryPanelOff()` omits landscape-phone guard** (`ts/app.ts` ~line 540, `ts/voiceDock.ts:1045,1253`)
   - *What is wrong:* `isStoryPanelOff: () => this.dom.appRoot.classList.contains('story-panel-off')` returns `true` on landscape phones when the saved setting is `false`, whereas `HudController._isStoryPanelHidden()` (`ts/ui/controllers/hud.ts:1028`) checks `!isLandscapePhone(window.innerWidth, window.innerHeight)`. `showStopHint()` guards against landscape, but `lockStoryCardHeight()` and `qaAnswer.scrollTop = qaAnswer.scrollHeight` do not.
   - *Failure scenario:* Harmless today (landscape uses a 1-line `nowrap` box and transparent card), but future code trusting `isStoryPanelOff()` could mistakenly suppress landscape behavior.
   - *Fix:* Guard `isStoryPanelOff` in `ts/app.ts` with `!isLandscapePhone(window.innerWidth, window.innerHeight)`.
   - *Escaped:* `check-code`.

2. **240 ms `#chapter-toast` fade-out lingers behind the stop bubble on portrait phones** (`styles/08-voice-landscape.css:975,1338`, `ts/voiceDock.ts:1026`)
   - *What is wrong:* Starting voice while `#chapter-toast` is visible relies on CSS `:has(.story-card.is-voice-active)`, which triggers the `0.24s` opacity transition instead of hiding immediately.
   - *Repro (`390×844`):* Story Panel off, press `2`/`3` to show `#chapter-toast`, then immediately press `Shift+K`. The gold toast text briefly peeks behind the white `"Tap Kame or press Esc to stop"` bubble (`step_26_shot_1.png`).
   - *Fix:* Add `transition: none;` to `#app.story-panel-off:has(.story-card.is-voice-active) .chapter-toast` (or call `hud.hideChapterToast()` on voice start).
   - *Escaped:* `check-ui`.

3. **`#voice-off-card` 3 s timer lacks cancellation on `Esc` / Atlas / Cinema** (`ts/voiceDock.ts:625-632`)
   - *What is wrong:* `showVoiceOffCard()` schedules a `3 s` timeout with no cleanup in `cancelActiveTurn()` or route/cinema transitions.
   - *Failure scenario:* Pressing `Shift+K` with voice locked and immediately pressing `Esc` leaves `"Want to talk to Kame?"` floating over the Atlas for up to `3 s`.
   - *Fix:* Add `hideVoiceOffCard()` and invoke it from `cancelActiveTurn()`, `resetTrip()`, and Atlas/Cinema transitions.
   - *Escaped:* `check-code`.

4. **Fragile/narrow assertions in contract and unit tests** (`tests/ui/storyPanelContract.ts:80`, `tests/story-panel-toggle.test.ts:154-168`)
   - `storyPanelContract.ts:80` checks `'dashed rgba(0, 0, 0, 0)'` (couples test to `border: 1px dashed transparent` rather than checking no visible border) and disables transitions (`transition = 'none'`).
   - `story-panel-toggle.test.ts:154-168` does not test `isStoryPanelOff` behavior on a landscape viewport (`844×390`).
   - *Escaped:* `check-code`.

### Nice-to-have
1. **Spec wording & first-time bubble overlap:** §2.3 item 4 says *"tapped off"* (meaning tapping Kame again, not empty canvas — clarified during T5). When toggling Story Panel back ON at `1280×800`, the first-time `"Tap to chat · Hold to start talking"` bubble briefly overlaps the right-side `Hunt`/`Ascent` labels (`step_122_shot_1.png`).
2. **Pre-existing Cape Gannet landscape overlap (outside this feature's footprint):** At `844×390`, Ballistic Telemetry overlaps the right side of the open Settings modal (`step_41_shot_1.png`) and slightly touches the bottom of `#voice-qa-panel` (`step_41_shot_3.png`). Worth a separate fix card under `plans/fixes/`.
3. **Tooltip wording in §2.5:** Hidden `.phase-step` buttons use `aria-label` + custom `data-tooltip` rather than native HTML `title` (consistent with the app).

---

## Test Candidates
- In `tests/story-panel-toggle.test.ts`: assert `hideVoiceOffCard()` clears `is-visible` when `cancelActiveTurn()` runs.
- In `tests/ui/storyPanelContract.ts`: assert `#chapter-toast` is hidden immediately (`opacity === '0'` or `visibility === 'hidden'`) on the frame voice starts.

## Proposed Spec Corrections
- §2.3 item 4: clarify *"tapped off"* → *"tapping Kame again (`Esc` or `Shift+K` also stop)"*.
- §2.5: note tooltip is delivered via custom `data-tooltip` + `aria-label` (not native `title`).

---

## Review Row (ready to paste into `DESIGN.md`)
`| \`/check-feature plans/features/shipped/story-panel-toggle http://localhost:8129\` | PASS | 2026-12-21 | Reviewed 8917855 on 20261221 (detached worktree); Must-Fix: 0; Should-Fix: 4; report: plans/code_reviews/20261221_story-panel-toggle_feature_check/report.md; deferred: none; blocked: T10 (real mic & phone long-press, with Vijay) |`
