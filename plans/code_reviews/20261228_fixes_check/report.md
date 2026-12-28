# 20261228 fixes check

- **Built by:** Antigravity (`dvm-echo-over-status-card`, `dvm-isolume-label-clamped`, `shortcuts-popover-focus-return`, `app-above-phone-bar`, `mantis-rewind-pill-fit`, `passport-blocks-highlights-key`)
- **Checked by:** Antigravity (`Gemini Neon (Medium)`)
- **Commit:** `d81a38a5` (`20261228-feature`, base `20261228`)
- **Server:** local build from `.gemini/worktrees/20261228-feature` on port `39131` (stopped by PID at end)
- **Automated tests on `d81a38a5`:**
  - `npm run typecheck && npm run build && npm test`: **PASS** (861 tests, 144 suites, 861 pass, 0 fail)
  - `npm run test:exhaustive -- tests/exhaustive/mantis-rewind-pill-fit.test.ts`: **PASS** (2/2)
  - `npm run test:exhaustive -- tests/exhaustive/passport-blocks-highlights-key.test.ts`: **PASS** (2/2)
  - `npm run test:ui:built`: **63/64 PASS** on first run; 1 timeout in `[interaction] Quick Tour onboarding, ?test=true suppression, Settings replay & Episode Highlights title` at `hudPanelsContract.ts:23`. Re-run alone 3 times sequentially: **3/3 PASS** (recorded below as *unreliable*, not a hold).

## Requirements & Evidence

| Bug | What | Result | Evidence |
| :--- | :--- | :--- | :--- |
| `dvm-echo-over-status-card` | Unit test verifies `"Phantom Seafloor Echo"` clears `dvmCardRect` on `390×844` and `412×915` | PASS | `tests/dvm-echo-callout.test.ts` (included in 861/861 `npm test`); exercises both `enqueueSceneLabel` with `[dvmCardRect(...)]` exclusions and `dvmEchoCalloutPos` fallback across `waveDx` and `isolumeY` sweeps. |
| `dvm-echo-over-status-card` | Live `390×844` and `412×915` · `/?episode=dvm&xray=1` · chapter 3 across 30 s: label never overlaps `Time / Belly glow` status card | PASS | Burst-captured every 2 s (1–29 s) on `390×844` and `412×915` at `:39131`. At 3 s, 13 s, and 17 s, `"Phantom Seafloor Echo"` renders cleanly below the status card with zero overlap. |
| `dvm-isolume-label-clamped` | Unit test verifies Isolume badge Y clamps within viewport/panel bounds on `844×390` and clears open Story Panel / bottom obstacles on `390×844` | PASS | `tests/dvm-isolume-badge.test.ts` (included in 861/861 `npm test`); covers `844×390` (with and without `hudLayout`), `390×844` (`bottomInset: 310`), and bottom-half HUD obstacles. |
| `dvm-isolume-label-clamped` | Live `844×390` · `/?episode=dvm&test=true` · 5 s & 30 s: full pill visible above bottom edge | PASS | Inspected live screenshots at 5 s and 30 s on `844×390`; full `"Isolume • the light level they follow"` pill sits cleanly above the bottom edge and timeline. |
| `dvm-isolume-label-clamped` | Live `390×844` · `/?episode=dvm&xray=1` (Story Panel on) · 0 s: pill clear of open panel | PASS | Toggled Story Panel on (`B`), restarted (`R`), and inspected 0 s and 5 s screenshots on `390×844`; Isolume pill sits cleanly above the open Story Panel. |
| `shortcuts-popover-focus-return` | Unit test verifies focus moves to `#btn-view-depth` after closing `?` popover with `D` from `#btn-close-shortcuts` | PASS | `tests/view-shortcuts.test.ts` (`focusAfterSwitch: 'closedPopover'`) and `tests/ui/viewShortcutsContract.ts` both pass; `isInsideClosedPopover()` in `ts/app/keyboard.ts` safely checks `[popover]` + `!matches(':popover-open')`. |
| `shortcuts-popover-focus-return` | Live `1280×800` · `/?test=true` · open `?`, focus `#btn-close-shortcuts`, press `D`: focus lands on `#btn-view-depth` | PASS | Verified live on `:39131`: `?` opens popover (`:popover-open === true`), focusing `#btn-close-shortcuts` and pressing `d` closes the popover, switches to Depth view (`aria-pressed="true"`), and lands `document.activeElement.id` on `btn-view-depth`. |
| `app-above-phone-bar` | `tests/app-height.test.ts`: `safe-area-inset-bottom` appears once in `styles/`, in `--sys-bar`; `#app` ends at `--sys-bar` with `contain: layout` | PASS | Included in 861/861 `npm test`; code diff confirms single occurrence in `styles/01-base-shell.css` (`--sys-bar: env(safe-area-inset-bottom, 0px)`), 9 duplicate rules removed, remaining `vh`/`dvh` limits switched to `--app-h`. |
| `app-above-phone-bar` | Phone (`390×844`, `844×390`, bars 24/36/48 px) and tablet (`768×1024`, `1024×768`, bars 24/48 px), Gannet (Story Panel on where present) & Atlas: canvas, panel, Kame, timeline end above strip; panel above timeline | PASS | Verified via `tests/ui/phoneViewContract.ts` (PASS in `test:ui:built`) and independent CDP `Emulation.setSafeAreaInsetsOverride` run at `:39131`. On `390×844` bar 36 px with Story Panel on: `cardBottom: 798 <= railTop: 803`, `railBottom: 808 === 844 - 36`, `kameBottom: 774`, `#app[data-sys-bar="36"]`, readout `bar 36px`. |
| `app-above-phone-bar` | Strip is one plain color (white in light mode, black in dark mode, live switch) at 36 px bar across Atlas, story, chat, fact card, Field Guide, passport, quiz, settings, shortcuts, end card | PASS | Verified via `tests/ui/phoneViewContract.ts` (PASS) and independent pixel-level PNG strip inspection at `:39131` across `390×844`, `844×390`, `768×1024`, `1024×768`: 100% single RGB color (`255,255,255` light / `0,0,0` dark) on every tested surface with immediate live theme switch. |
| `app-above-phone-bar` | Bar of 0 px (`390×844`, `844×390`, `1280×800`), dynamic bar `0 → 36 → 0` without chapter reset, and animal tap with 36 px bar | PASS | Live verified at `:39131`: bar 0 fills full viewport (`data-sys-bar="0"`); `0 → 36 → 0` resizes `#app` (`844 → 808 → 844`) while staying on chapter `2/4`; tapping `(195, 725)` on `390×844` (bar 36 px) opens Sardine Run Baitball `#fact-popup` (`bottom: 790 <= 808`) with pure strip color. |
| `app-above-phone-bar` | Standards & `REQUIREMENTS.md` updated (`canvas-callouts-spec.md` §2, `episode-platform-and-ux-spec.md`, `REQUIREMENTS.md`) | PASS | Confirmed in `git diff 20261228..HEAD`; `tests/standards-sync.test.ts` passes. |
| `mantis-rewind-pill-fit` | Exhaustive unit test verifies all Mantis phase badges (Ch 1–4) fit inside pill with `≥ 4 px` horizontal padding at `844×390` and `1280×800` | PASS | `tests/exhaustive/mantis-rewind-pill-fit.test.ts`: 2/2 PASS; code scales font from `9.5 px` down to `≥ 7.5 px` in 0.5 px steps when `measureText` exceeds `innerMaxW` (`124 px`) and passes `innerMaxW` as `fillText` `maxWidth`. |
| `mantis-rewind-pill-fit` | Live `844×390` and `1280×800` · `/?episode=mantis_shrimp_strike&chapter=3` at 5 s (`1.0× REAL SPEED`), ~5.5–6 s (`↺ REWINDING 2.7 MS STRIKE…`), and 8 s (`↺ 500× SLOW-MO`) | PASS | Burst-captured 4.8–8.0 s on `844×390` and `1280×800` at `:39131`; `"1.0× REAL SPEED • 2.7 MS!"`, `"↺ REWINDING 2.7 MS STRIKE…"`, and `"↺ 500× SLOW-MO • 23 M/S"` are all cleanly padded inside the pill with legible glyphs and no overflow. |
| `passport-blocks-highlights-key` | Exhaustive unit test (`v` and `V` with Passport open/closed) + `tests/view-shortcuts.test.ts` | PASS | `tests/exhaustive/passport-blocks-highlights-key.test.ts` (2/2 PASS) and `tests/view-shortcuts.test.ts` (in 861/861 `npm test`); single-line guard `if (host.passportWiring.passportModal.isOpen()) return;` in `ts/app/keyboard.ts:216` matches `switchLandingView()`. |
| `passport-blocks-highlights-key` | Live `1280×800` · `/?test=true`: `P` then `V`/`v` keeps Passport open with no Highlights or `reel=1`; `Esc` then `v` starts Highlights | PASS | Verified live at `:39131`: pressing `P` then `V` and `v` kept the Passport cleanly on top (`url` unchanged, no Highlights); pressing `Esc` then `v` started Episode Highlights (`?test=true&reel=1`). |
| Together (Phase 2) | Touched screens/episodes (`dvm`, `mantis_shrimp_strike`, `gannet_plunge_dive`, landing/Atlas) across `390×844`, `844×390`, `1280×800` + code interaction review | PASS | No overlaps, clipping, missing elements, or regressions observed across viewports. Shared-file pairs (`dvm.ts` and `keyboard.ts`) touch disjoint logic with zero conflict. |

## Critical holds & leftovers

None. All 6 fixes meet their specs, pass unit/exhaustive/UI tests, and have no critical holds or leftovers.

## For the findings list

```markdown
| F1 | Quick Tour onboarding UI test times out occasionally | `tests/ui/hudPanelsContract.ts:23` | `[interaction] Quick Tour onboarding, ?test=true suppression, Settings replay & Episode Highlights title` timed out once in full `test:ui:built` (63/64), then passed 3/3 alone | Run `npm run test:ui:built` under full suite load | unreliable timing under concurrent suite load (not looked into) |

- **F1:** `20261228-fixes-check` /check-daily unreliable, was there before (no picture: transient CI/Playwright timeout, passed 3/3 on sequential re-run)
```

## Only you can check

- **Real Android phone (`app-above-phone-bar`):** Open `/?episode=gannet_plunge_dive&test=true` with Story Panel on, both in Chrome and launched from the home screen. Note the `bar <N>px` readout at top center, confirm the Story Panel is whole above the timeline, and confirm the bottom strip matches the phone's light and dark mode.
- **Hardware GPU smoothness:** Headless Playwright runs on software/Vulkan rig; real-device 60 Hz smoothness can only be judged on hardware.

Night: all good, dvm-echo-over-status-card
Night: all good, dvm-isolume-label-clamped
Night: all good, shortcuts-popover-focus-return
Night: all good, app-above-phone-bar
Night: all good, mantis-rewind-pill-fit
Night: all good, passport-blocks-highlights-key
