# Feature Check — `atlas-view-shortcuts`

- **Reviewer:** Antigravity (second reviewer, fresh session, independent of builder Opus 5.6 / Claude)
- **Feature spec:** `plans/features/shipped/atlas-view-shortcuts/DESIGN.md`
- **Branch & Commit:** `20261226-feature` at `d207ff8` (feature range `411ddad..e4863bf`; archived in `4014439` / `0c0987c`)
- **Date:** 2026-12-27
- **Live URL:** `http://localhost:46287/` (isolated review server started from worktree, stopped by PID `737026`)
- **Standards read:** 1 of 7 (`episode-platform-and-ux-spec.md`); not touched: `canvas-callouts-spec.md`, `dimensional-rendering-spec.md`, `episode-pacing-and-continuity-spec.md`, `episode-soundscape-spec.md`, `high-speed-replay-spec.md`, `x-ray-spec.md`
- **Sound and smoothness:** not measured, the change does not touch sound, narration, timing, episode content, or continuous per-frame drawing
- **Old build comparison:** Old build 411ddad6: stopped and removed. Used 0 times, 0 s in all, 0 old pictures.
- **Pictures captured:** 17 own pictures (all saved in scratch `20261226-check-daily/atlas-view-shortcuts/shots/`; 0 bug pictures needed)

## Test & Check Status Summary

| ID | Test / Check | Req | Status | Evidence / Notes |
| :--- | :--- | :--- | :--- | :--- |
| T1 | Core switching (`A`/`D`/`I` lower & uppercase), tooltips, search preservation, history & reduced-motion (`1280×800`, `390×844`) | [R1, R4, R6, R10] | PASS | Tooltips exact (`"Atlas view (A)"`, `"Depth view (D)"`, `"Index view (I)"`); `d→i→a` and `Shift+D→Shift+I→Shift+A` switched active buttons/panels cleanly; search `"squid"` preserved across all 3 views (`R6-search-preserved-desktop.png`); `history.length` stayed `2 → 2`; `prefers-reduced-motion: reduce` switched to Depth immediately; 0 console/page/HTTP errors. |
| T2 | Strict no-op when already on target view (`1280×800`) | [R2] | PASS | On Ross Sea cluster (`?test=true&atlas=ross_sea`) with open `#atlas-preview-card` (`Weddell Seal`), `a` preserved zoom (`#btn-atlas-back` visible) and card (`R2-noop-atlas-desktop.png`); `a` preserved `#landing-explorer-popover` and `#shortcuts-popover`; on Depth `d` preserved starting card and `?` popover; on Index `i` preserved Explorer menu. |
| T3 | Lightweight popup dismissal & focus hygiene on real transition (`1280×800`) | [R3, R5] | PASS | `?` popover closed on `d` (`ae: body`, not hidden; minor polish logged as `N1`); Explorer menu closed on `i` (`ae: #btn-view-list`, `R3-dismiss-to-index-desktop.png`); Index card focus moved to `#btn-view-atlas` on `a`; Atlas preview CTA focus dismissed card and moved to `#btn-view-list` on `i`; Depth marker focus dismissed card and moved to `#btn-view-list` on `i`; `?test=true` clear-storage confirm inside Explorer menu closed cleanly on `a` (`ae: #btn-view-atlas`). |
| T4 | Mouse hover on Atlas pin + `D` Depth starting-animal card (`Also fixed` `/check-code` S1), rapid switching & `Esc` mid-transition (`1280×800`) | [R13, R4] | PASS | Hovered `.atlas-pin` (`Narwhal`), confirmed hover card opened, pressed `d` without moving mouse, waited `800 ms` (> `180 ms` grace timer): Depth stayed open with `Bull Sperm Whale` card visible (`R13-hover-pin-to-depth-desktop.png`); returning via `a` restored normal pin hover; rapid `d i a d i a d` ended cleanly on Depth; `a` followed by `Esc` at `40 ms` settled cleanly on Atlas. |
| T5 | Input, modifier (`Ctrl`/`Meta`/`Alt`) & key-repeat guards (`1280×800`) | [R7] | PASS | Typing `adiADI` inside `#atlas-search-input` stayed on Atlas with value `"adiADI"`; `Control+d`, `Alt+i`, `Meta+d` kept Atlas; synthetic `KeyboardEvent('keydown', { key: 'd', repeat: true })` kept Atlas. |
| T6 | Blocking modals protected (`1280×800`) | [R8] | PASS | Quick Tour (`Q`), Episode Highlights (`V`), Ocean Passport (`P`), and Expedition Quiz (flipped whale stamp → `Redo Quiz`, `R8-modals-quiz-desktop.png`) all kept Atlas untouched on `d`/`i`/`a` and restored cleanly on `Esc`. Verified `F` (Field Guide) and `,` (Settings) cannot open on landing page (`fgOpenOnLanding: false`, `settingsOpenOnLanding: false`). |
| T7 | `?` Shortcuts popover row & sideways-phone width (`Also fixed` `/check-ui` S1) across `1280×800`, `390×844`, `360×640`, `844×390`, `740×360`, `667×375` + live dive (`844×390`) | [R11, R12] | PASS | `Switch to Atlas, Depth, or Index view` row present on all sizes; zero vertical overflow (`overflowY: 0`) and zero clipping on `1280×800` (`296 px`), `390×844` (`296 px`), `360×640` (`296 px`, `R12-shortcuts-360x640.png`), `844×390` (`400 px`, `R12-shortcuts-844x390.png`), `740×360` (`400 px`), `667×375` (`400 px`, `R12-shortcuts-667x375.png`); live dive `?` on `844×390` stayed `296 px` (`R12-shortcuts-dive-landscape.png`). *(Extra stress probe at tiny `568×320`: `400 px` wide, scrolls `26 px` because `max-height: calc(100dvh - 80px) = 240 px`, expected.)* |
| T8 | Live expedition isolation (`diver=whale`, `episode=brinicle`) & mobile touch/rotation (`390×844 ↔ 844×390`) | [R9, R12] | PASS | `a`/`d`/`i` during live whale dive (`R9-live-dive-desktop.png`) and brinicle episode kept `#welcome-overlay` hidden with 0 errors; `Esc` returned to Atlas and `d` then switched to Depth. Touch tap on `#btn-view-depth` (`R1-views-phone-390x844.png`) worked; rotating `390×844 → 844×390 → 390×844` with `?` open resized popover `296 → 400 (ov: 0) → 296 px`. |
| T9 | Review builder's `/check-ui` sheets (`20261226-atlas-view-shortcuts-check-ui/`) | [R10, R11, R12] | PASS | Inspected `after-list-sheet-1..3`, `after-small-sheet-1`, `after-dive-sheet-1..3`, `views-sheet-1..5`, `menu-sheet-1..2`, `zoom-sheet-1`, `search-sheet-1`, `fast-sheet-1`, `quiz-desktop`, `story-sheet-1`, `story2-sheet-1`. All post-fix landing and dive popovers clean; no missed defects. |
| T10 | Shared-code side-effect check on 2 other stories (`390×844`) | [Drift / Side effects] | PASS | `T10-brinicle-phone.png` (`?test=true&episode=brinicle&chapter=1`) and `T10-seal-phone.png` (`?test=true&diver=seal&chapter=1`) rendered cleanly at `2.5 s` with intact HUD/X-Ray and 0 errors. |
| C1 | Diff & spec fidelity (`keyboard.ts`, `expeditionAtlas.ts`, `passportWiring.ts`, `index.html`, `02-top-bar-popovers.css`) | [R1–R14] | PASS | All 14 functional/UI requirements verified line-by-line in diff `411ddad..e4863bf`; `switchLandingView` (`ts/app/keyboard.ts:65-79`) guards `e.repeat`, `passportModal.isOpen()`, `getViewMode() === mode`, calls `e.preventDefault()`, closes shortcuts & landing menu, invokes `host.atlas.switchView(mode)`, and rescues hidden focus (minor polish `N1` on native popover focus). |
| C2 | `Also fixed` commits (`c60b19a` and `e4863bf`) | [R12, R13] | PASS | `c60b19a` guards `if (this.viewMode !== 'atlas') return;` inside `_schedulePreviewClose()` (`ts/ui/controllers/expeditionAtlas.ts:1092-1093`) covering both pin and card `mouseleave` (Depth-to-Atlas reverse hover also verified clean in browser). `e4863bf` scopes landscape widening strictly via `@media (orientation: landscape) and (max-height: 500px)` + `.shortcuts-popover:has(#shortcuts-grid-atlas:not(.hidden))` (`styles/02-top-bar-popovers.css:941-946`). |
| C3 | Binding standards check (`episode-platform-and-ux-spec.md`) | [Standards] | PASS | Read `rules/standards/episode-platform-and-ux-spec.md` in full. §1.6 keyboard/controls parity intact (`Space`, `R`, `X`, `1–4`, `1×/1.5×/2×`, live HUD unaffected); landing shortcuts do not collide with or intercept any live-expedition control. |
| C4 | Automated test quality (`tests/view-shortcuts.test.ts`, `tests/ui/viewShortcutsContract.ts`, `tests/ui/smoke.ui.ts`) | [R16] | PASS | Unit suite (`tests/view-shortcuts.test.ts:1-142`) asserts all 6 view switches in both cases, `preventDefault`, popup dismissal, strict no-op, all 7 blocking modals, inputs/modifiers/repeat, live dive isolation, and 4 focus cases. Browser contract (`tests/ui/viewShortcutsContract.ts:1-108`, wired at `tests/ui/smoke.ui.ts:22,1621`) asserts real DOM switching, hover-pin+`D` `400 ms` hold, popup dismissal/preservation, search survival, Passport/Quick Tour blocking, `history.length`, and `844×390` `?` popover `hiddenPx === 0`. |
| C5 | Docs sync (`README.md`, `REQUIREMENTS.md`) & builder's `/check-code` findings | [R15] | PASS | `README.md:166` documents `` `A` / `D` / `I` ``; `REQUIREMENTS.md:241` accurately documents view switching, popup dismissal, no-op, and modal/input guards. Builder's listed pre-existing finding `F1` (`plans/fixes/findings/20261226-atlas-view-shortcuts/findings.md`, `V` starts Highlights behind Passport) is unrelated to `A`/`D`/`I`. |
| C6 | Later commits drift hunt (`e4863bf..d207ff8`) | [Drift] | PASS | Only later commit touching the footprint is `673547f` (`fix(always-on-8124): implemented`), which edited `README.md` port instructions only — harmless to `atlas-view-shortcuts`. |
| C7 | Unrequested behavior & shared-code side effects | [Drift / Maintainability] | PASS | No unrequested app behavior, dead code, or listener leaks; `no contenteditable` elements exist in `index.html`/`ts/`; Depth cluster panels close cleanly via `this.depth.setActive(false)` on view switch. |
| C8 | Security & data | [Security] | N/A | `N/A — not touched` (no server, auth, storage, URL parsing, or HTML insertion paths modified). |

**Verdict:** PASS

---

## Brief, Footprint & Automated Baseline

- **Acceptance scenes:** Landing page views (Atlas world/zoomed map, Depth column, Index list), `#atlas-preview-card`, `#landing-explorer-popover`, `#shortcuts-popover` (`?`), `#atlas-search-input`, blocking modals (Quick Tour, Episode Highlights, Ocean Passport, Quiz), and live expeditions (`diver=whale`, `episode=brinicle`) across `1280×800`, `390×844`, `360×640`, `844×390` (plus `740×360` and `667×375` landscape phones), and 2 shared-code stories on `390×844` (`brinicle`, `seal`).
- **Post-spec decisions (from `DESIGN.md` Decision Log):**
  - 2a: `_switchView` renamed directly to public `switchView` rather than adding a wrapper.
  - 2a: Key handler queries `passportWiring.passportModal.isOpen()` directly rather than relying on `passportWiring.handleGlobalKey` (which only blocks all keys during a Quiz).
  - 2b: On sideways phones, landing `?` popover widened to `400 px` (from `296 px`) so all rows fit; live dive `?` popover keeps `296 px` (Vijay: *"Make it wider"*).
- **Known gaps:** None for `atlas-view-shortcuts` itself (pre-existing `F1` — `V` starting Highlights behind an open Passport — was listed in `plans/fixes/findings/20261226-atlas-view-shortcuts/findings.md`).
- **Footprint check:** Feature commits (`84d15ab`..`0c0987c`) changed **10** non-plan files (`README.md`, `REQUIREMENTS.md`, `index.html`, `styles/02-top-bar-popovers.css`, `tests/ui/smoke.ui.ts`, `tests/ui/viewShortcutsContract.ts`, `tests/view-shortcuts.test.ts`, `ts/app/keyboard.ts`, `ts/ui/controllers/expeditionAtlas.ts`, `ts/ui/passportWiring.ts`), plus `DESIGN.md` and `plans/fixes/findings/20261226-atlas-view-shortcuts/{findings.md,F1-desktop.webp}`. `DESIGN.md` §2 and `## Also fixed` named **7 of the 10** code/doc/test files (leaving `REQUIREMENTS.md`, `styles/02-top-bar-popovers.css`, and `tests/ui/smoke.ui.ts` unnamed in §2, though `styles/02-top-bar-popovers.css` is implied by Decision Log 2b).
- **Later commits on footprint (`411ddad..d207ff8`, excluding `atlas-view-shortcuts`):**
  - `673547f` (`fix(always-on-8124): implemented`) — touched `README.md` ports section only. **Harmless.**
- **Automated baseline (recorded on `acbfec6`, before docs-only `d207ff8`):**
  - `npm run typecheck && npm run build && npm test`: **836/836 passed** (139 suites).
  - `npm run test:ui:built`: **64/64 passed** (3 suites; unreliable/red: none).

---

## Spec Trace (`R1..R16`)

| R# | Requirement (short) | Status | Evidence | Note |
| :--- | :--- | :--- | :--- | :--- |
| R1 | Case-insensitive landing-page view shortcuts `A` (`atlas`), `D` (`depth`), `I` (`list`) | built | `ts/app/keyboard.ts:58-62,171,175-176`; `T1` (`R1-depth-desktop.png`, `R1-index-desktop.png`, `R1-views-phone-390x844.png`) | Verified lower & uppercase (`Shift+A/D/I`) |
| R2 | Strict no-op when already on target view (keeps preview card, zoom, Explorer menu, `?` popover) | built | `ts/app/keyboard.ts:67`; `T2` (`R2-noop-atlas-desktop.png`) | Checked before `e.preventDefault()` and popup dismissal |
| R3 | Real view transition calls `e.preventDefault()` and dismisses `?` popover, Explorer menu, and preview card | built | `ts/app/keyboard.ts:68-72`; `T3` (`R3-dismiss-to-index-desktop.png`) | Also closes Depth group panel via `depth.setActive(false)` |
| R4 | Shared public `ExpeditionAtlasController.switchView(mode)` preserving 280 ms directional slide & reduced-motion guard | built | `ts/ui/controllers/expeditionAtlas.ts:150-152,406-416`; `T1`, `T4` | Buttons and keys invoke the exact same method |
| R5 | Focus hygiene on real view transition (never trapped in hidden panel/popup) | built | `ts/app/keyboard.ts:69,75-78`; `T3` | Moves to `#btn-view-*` for hidden panels/menu/card; drops to `body` for native `#shortcuts-popover` (`N1`, within spec) |
| R6 | Active search query preserved across view switches; no browser history entries pushed | built | `ts/ui/controllers/expeditionAtlas.ts:380-403`; `T1` (`R6-search-preserved-desktop.png`) | `history.length` unchanged (`2 → 2`), `"squid"` kept across `D`/`I`/`A` |
| R7 | Ignored inside `INPUT`/`TEXTAREA`/`SELECT`, with `Ctrl`/`Meta`/`Alt`, and on `e.repeat` | built | `ts/app/keyboard.ts:67,160-162,170,175`; `T5` | Confirmed no `contentEditable` elements in app |
| R8 | Blocking modals protected (Quick Tour, Ocean Reel, Quiz, Passport, Field Guide, Gemini, Settings) | built | `ts/app/keyboard.ts:67,83-128,163-165`; `T6` (`R8-modals-quiz-desktop.png`) | Passport checked via `passportModal.isOpen()`; Quiz via `handleGlobalKey` |
| R9 | Live expedition unaffected by `A`/`D`/`I` | built | `ts/app/keyboard.ts:127,215-432`; `T8` (`R9-live-dive-desktop.png`) | Landing branch skipped when `welcomeOverlay` is hidden |
| R10 | View button `title` tooltips (`Atlas view (A)`, `Depth view (D)`, `Index view (I)`) | built | `index.html:816,820,824`; `T1` | Verified exact strings via DOM |
| R11 | Landing `#shortcuts-grid-atlas` row for `A D I` | built | `index.html:400`; `T7` (`R12-shortcuts-360x640.png`) | `<kbd>A</kbd><kbd>D</kbd><kbd>I</kbd><span>Switch to Atlas, Depth, or Index view</span>` |
| R12 | Sideways-phone landing `?` popover `400 px` wide (all lines fit, no clip/scroll); live dive keeps `296 px` | built | `styles/02-top-bar-popovers.css:941-946`; `T7` (`R12-shortcuts-844x390.png`, `R12-shortcuts-667x375.png`, `R12-shortcuts-dive-landscape.png`) | `0 px` overflow on `844×390`, `740×360`, `667×375`; dive stayed `296 px` |
| R13 | Hovering Atlas map pin + pressing `D` keeps Depth starting-animal card past `180 ms` (`Also fixed` `/check-code` S1) | built | `ts/ui/controllers/expeditionAtlas.ts:205,1091-1093`; `T4` (`R13-hover-pin-to-depth-desktop.png`) | Card stayed open at `800 ms`; Atlas re-hover still works |
| R14 | `PassportWiringHandle.setLandingMenuOpen` exposed for `keyboard.ts` | built | `ts/ui/passportWiring.ts:35,77-84,313` | Clean typed exposure |
| R15 | `README.md` §5 and `REQUIREMENTS.md` updated to match shipped behavior | built | `README.md:166`, `REQUIREMENTS.md:241`; `C5` | Accurate and complete |
| R16 | Unit tests (`tests/view-shortcuts.test.ts`) and browser contract (`tests/ui/viewShortcutsContract.ts`) cover spec & `Also fixed` | built | `tests/view-shortcuts.test.ts:1-142`, `tests/ui/viewShortcutsContract.ts:1-108`, `tests/ui/smoke.ui.ts:22,1621`; `C4` | All 836 unit + 64 browser tests green on `acbfec6` |

---

## Findings

### Must-Fix

none

### Should-Fix

none

### Nice-to-have

- **N1 — Focus inside `#shortcuts-popover` falls back to `document.body` instead of `#btn-view-*` when switching views** *(new)*
  - **Where:** `ts/app/keyboard.ts:70,75-78`
  - **What is wrong:** `switchLandingView` checks `(!active || active === document.body || active.closest('.hidden'))` right after calling `host.setShortcutsOpen(false)` (`hidePopover()`). Because `#shortcuts-popover` uses the native HTML Popover API (`:popover-open`) rather than the `.hidden` class, `document.activeElement` is still `#btn-close-shortcuts` synchronously when line 75 runs, and `active.closest('.hidden')` is `null`. Chromium then drops focus to `document.body` after layout. This still satisfies `DESIGN.md` §2 (*"blur it or move focus to the newly active `#btn-view-*` toggle button"*) and never leaves focus trapped in a hidden element, but it differs slightly from the Explorer menu / hidden-panel path where focus lands on `#btn-view-*`.
  - **Failure scenario:** A keyboard user opens `?`, tabs to `#btn-close-shortcuts`, presses `D`, and then presses `Tab`: focus starts from the top of `document.body` instead of continuing from `#btn-view-depth`.
  - **Fix:** Treat focus inside `#shortcuts-popover` (or `!active.closest(':popover-open')` when `shortcutsPopover.contains(active)`) the same as `active.closest('.hidden')`, or save `const wasInShortcuts = host.dom.shortcutsPopover.contains(document.activeElement)` before closing and include it in the condition at line 75.
  - **Escaped:** `check-code`, `check-ui`.

---

## Not caused by this feature

- No new pre-existing or cross-feature defects were observed during this review. (The pre-existing `F1` — pressing `V` starts Episode Highlights behind an open Ocean Passport — was already logged by the builder's `/check-code` in `plans/fixes/findings/20261226-atlas-view-shortcuts/findings.md`.)

---

## The Builder's Pictures

- **Inspected sheets (`.reports/shots/20261226-atlas-view-shortcuts-check-ui/`):** `after-list-sheet-1..3`, `after-small-sheet-1`, `after-dive-sheet-1..3`, `views-sheet-1..5`, `menu-sheet-1..2`, `zoom-sheet-1`, `search-sheet-1`, `fast-sheet-1`, `quiz-desktop`, `story-sheet-1`, `story2-sheet-1` (plus `results.md`).
- **Freshness:** No stories were out of date; non-story landing screens were flagged out of date due to shared-code changes since `36de117`, so all landing viewports (`1280×800`, `390×844`, `360×640`, `844×390`, `740×360`, `667×375`) and live dive `?` (`844×390`) were re-verified directly on `d207ff8`.
- **Observations:** All post-fix sheets (`e4863bf`) accurately match the live app on `d207ff8`; no visual regressions or missed UI bugs were spotted in the builder's sheets.

---

## Test Candidates

1. **Native popover focus restoration (`tests/ui/viewShortcutsContract.ts`):** If `N1` is polished, focus `#btn-close-shortcuts` while `?` is open, press `d`, and assert `document.activeElement.id === 'btn-view-depth'`.
2. **Quiz & Episode Highlights modal guards (`tests/ui/viewShortcutsContract.ts`):** Extend the modal loop (currently Passport `P` and Quick Tour `Q`) to also verify Episode Highlights (`V`) and Quiz do not switch the underlying landing view on `D`/`I`.

---

## Proposed Spec Corrections

- In `plans/features/shipped/atlas-view-shortcuts/DESIGN.md` §2 ("Proposed Fix & Files Touched"), note the 3 additional files updated during implementation/review: `REQUIREMENTS.md`, `styles/02-top-bar-popovers.css` (from Decision Log 2b / `/check-ui` S1), and `tests/ui/smoke.ui.ts` (wiring `viewShortcutsContract.ts`).

---

## Answers

| Finding | Builder: answer | Builder: commit or reason | Vijay | Reviewer: sign-off |
| :--- | :--- | :--- | :--- | :--- |
| N1 | | | | |

---

## Review Row for `DESIGN.md`

| `/check-feature plans/features/shipped/atlas-view-shortcuts http://localhost:46287/` | PASS | 2026-12-27 | Reviewed d207ff8 on 20261226-feature; Must-Fix: 0; report: plans/code_reviews/20261227_atlas-view-shortcuts_feature_check/report.md; deferred: N1 |

---

**/check-feature** · atlas-view-shortcuts · Antigravity (Antigravity)

| Task | Time |
| :--- | --: |
| Plan | 1:28 |
| Build and tests | 0:52 |
| Blind walk | 7:50 |
| Spec trace | 3:12 |
| Drift hunt | 0:41 |
| Report | 0:32 |
| **Antigravity in all** | **14:35** |
| Waiting for you | 0:00 |

Night: all good
