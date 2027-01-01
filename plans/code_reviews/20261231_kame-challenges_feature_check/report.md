# Feature Check Report: Kame Challenges (`kame-challenges`)

- **Spec:** `plans/features/shipped/kame-challenges/DESIGN.md`
- **Built by:** Codex
- **Checked by:** Antigravity, Gemini Neon (Medium)
- **Reviewed commit:** `dc0ccda2` on `20261231-feature` (feature commits `3048b1fe..4b9cfc7d`)
- **Review date:** 2026-12-31
- **Mode:** `--interactive=false` (nightly `/check-daily` independent second review)

---

## Test & Check Status Summary

| ID | Test / Check | Req | Status | Evidence / Notes |
| :--- | :--- | :--- | :--- | :--- |
| T1 | Settings toggle (`Kame Challenges`) & reload persistence | R1, R16 | PASS | **Tried** (sample of covered `kame-challenges-setting`): verified default ON in `#settings-popover` on desktop (`shots/R1-settings-desktop.jpg`) and phone (`shots/R1-settings-phone.jpg`); toggled OFF on `390×844` phone, reloaded, replayed (`r`), confirmed `aria-checked="false"` and `#kame-challenge-coin` hidden before & after reload (`0` app errors). |
| T2 | 1st vs 2nd episode pacing, `?hud=0`, `?hud=1`, `?test=true` | R2, R3, R16 | PASS | **Tried** via `shots.mjs --batch` (`s6-testmode`, `s7-hud0`, `s8-hud1` all `1 of 1 checks right`, `0` errors) and Playwright walk (`coinFirst=false`, 2nd launch shows coin); also `covered by tests/kameChallenges.test.ts` and `kame-challenges-playback`. |
| T3 | Non-blocking intro, ~10 s auto-tuck, pause/resume & coin `×` dismiss | R3, R4, R16 | PASS | **Tried** coin `×` dismiss & no-reoffer on 3rd dive (`playAfterDismiss=Pause simulation`, `coinAfter2nd=false`); auto-tuck & Esc resume `covered by kame-challenges-playback`. |
| T4 | Full offline 3/3 flow, status card, reload persistence & micro-stamp | R8, R9, R10, R11, R12, R14, R15, R16 | PASS | **Tried** end-to-end on Emperor Penguin with `/api/health` mocked `geminiEnabled: false`: accepted card (`Open the Dive Story Log`), completed X-Ray (`1/3`), checked `#kame-challenge-status-card` (`1` `.is-done`), reloaded, resumed `1/3` from Passport (`shots/R15-passport-partial-desktop.jpg`), opened Story Log (`2/3`), tapped swimming creature (`3/3`), observed toast `"Kame Challenge Complete! Micro-stamp added to your Passport."` and `Challenges (1)` earned card (`shots/R15-passport-earned-desktop.jpg`, `shots/R15-passport-earned-phone.jpg`). Also `covered by kame-challenges-persistence` and `kame-challenges-stamp`. |
| T5 | Passport 3rd tab empty state, partial Resume, earned stamp & existing tabs parity | R14, R15 | PASS | **Tried** on desktop (`1280×800`) and phone (`390×844`, `360×640`): `Challenges (0)` empty text exact (`shots/R15-passport-empty-desktop.jpg`), partial `1/3` card with `Resume` (`shots/R15-passport-partial-desktop.jpg`, `shots/T8-passport-partial-360phone.jpg`), earned stamp card with date, 3 green checkmarks & `Certified by Kame` seal (`shots/R15-passport-earned-desktop.jpg`, `shots/R15-passport-earned-phone.jpg`), and `Expedition Stamps` / `Species Stickers` tabs switch cleanly. |
| T6 | HUD clearance on desktop, tablet, portrait/landscape phone, Manta Ray M1 & X-Ray pills | R5, R6, R7, R16 | PASS | **Tried** Penguin accepted X-Ray on `1280×800` (`shots/R7-penguin-xray-desktop.jpg`), `390×844` (`shots/R7-penguin-xray-phone.jpg`), `844×390` (`shots/R7-penguin-xray-landscape.jpg`), Manta Ray tablet `834×1194` (`shots/R5-manta-invite-tablet.jpg`), and Manta Ray phone rotation (`shots/R6-manta-rotate-phone.jpg`): coin, `×` button, HUD panels, and X-Ray pills all clear; `covered by kame-challenges-dock`. |
| T7 | Fresh-eyes inspection of all builder sheets | R5, R6, R7, R14, R15 | PASS | **Tried**: inspected all 16 builder sheets (`captures/invite/sheet-1..4.jpg`, `captures/accepted/sheet-1..7.jpg`, `captures/manta/sheet-1.jpg`, `captures/narwhal/sheet-1.jpg`, `recheck-manta/sheet-1..3.jpg`) in full size; M1 fix verified clean on `390×844` and `360×640`; only already-deferred `X.261230212616` and `X.261230212617` visible. |
| T8 | Try to break it: manual pause ownership, phone rotation, mid-challenge episode switch, `360×640` Passport | R4, R6, R9, R15 | PASS | **Tried**: manually pausing before clicking coin and dismissing via `Esc` preserves manual pause (`pausedBefore=Play simulation`, `pausedAfter=Play simulation`); rotating Manta Ray `390×844 → 844×390 → 390×844` dynamically flips `×` left/right (`shots/R6-manta-rotate-phone.jpg`); returning to Atlas and launching Manta Ray mid-challenge leaks no coin (`coinOnAtlas=false`, `coinOnNewEpisode=false`); `360×640` Passport card readable (`shots/T8-passport-partial-360phone.jpg`). |
| T9 | Shared-code side-effect spot checks on other experiences | Drift | PASS | **Tried**: 2 clean phone (`390×844`) captures on Manta Ray (`shots/T9-manta-clean-phone.jpg`) and Narwhal (`shots/T9-narwhal-clean-phone.jpg`) — zero HUD regressions or errors. |
| C1 | Trace `ts/kameChallenges.ts` & `ts/app/settings.ts` | R1, R2, R11, R12 | PASS | **Tried**: `shouldOfferKameChallenge`, `KameChallengeSession`, `generateKameChallenges`, `useLocalCuriosity`, `recordKameChallenge`, `createKameChallengesStore`, `applyKameChallengesEnabled`, and `parseUserSettings` all match spec and guard corrupted storage. |
| C2 | Trace `ts/ui/kameChallengeHud.ts`, `ts/app.ts`, `hudLayout.ts`, `overlays.ts` | R3–R10, R13 | PASS | **Tried**: non-blocking intro with `9700 + 300 ms` auto-tuck, `pausedByIntro` ownership, `#kame-challenge-coin` obstacle registration in `measureHudLayout()` and `HudLayoutObserver`, M1 left-side dismiss fallback, `prefers-reduced-motion: reduce`, `audio.playChime(0.022)` mute respect, and all event callbacks verified. |
| C3 | Trace Passport UI, HTML & CSS (`passportModal.ts`, `passportWiring.ts`, `index.html`, `styles/*.css`) | R5, R6, R14, R15 | PASS | **Tried**: 3rd tab markup, focus restoration, `Resume` action gated by `kameChallengesEnabled`, `44×44 px` phone dismiss rules in `06-field-guide-responsive.css` and `08-voice-landscape.css`. |
| C4 | Audit extra footprint files not named in `DESIGN.md` | Drift | PASS | **Tried**: `bindings.ts`, `routing.ts`, `audio.ts`, `chatContext.ts`, `pwa.ts`, `sceneText.ts` — all minimal, clean, scoped to Kame Challenges (`showAppToast`, `playChime(volume)`, `kameChallengesEnabled`, PWA precache entries, `buildStoryLogFactData`). |
| C5 | Verify `Also fixed` (M1 `4b9cfc7d`) & standards compliance | R6, R7, Drift | PASS | **Tried**: `ts/ui/kameChallengeHud.ts:210-221` keeps coin centered and flips `is-dismiss-left` when right side collides with `.scene-panel-btn`/obstacles; compliant with `canvas-callouts-spec.md` and `episode-platform-and-ux-spec.md`. |
| C6 | Audit automatic tests against all 7 Essential Tests | R16 | PASS | **Tried**: `tests/kameChallenges.test.ts`, `tests/exhaustive/kameChallenges.test.ts`, and the 5 Kame Challenges cases in `tests/ui/smoke.ui.ts` genuinely assert all 7 Essential Tests; `tests/chat.test.ts` and `tests/screensaver.test.ts` updated without weakening assertions. |
| C7 | Verify user-facing docs (`README.md`, `REQUIREMENTS.md`) | R17 | PASS | **Tried**: `README.md:180` and `REQUIREMENTS.md:237` accurately describe Kame Challenges pacing, Settings toggle, offline fallback, and Passport `Challenges` tab. |

**Verdict:** PASS

---

## Brief, Surface Area, Footprint & Baseline

### Surface Area
- **Can affect:** Episode/Hero Diver launch & replay flow (2nd-episode trigger), top-center HUD (`#zone-pill`, `#mobile-telemetry-bar`, `.top-bar`, side panels, X-Ray organ pills), pause/resume ownership, Settings popover (`#settings-popover`), Ocean Field Passport modal (all 3 tabs + Resume launch), fact-popup / X-Ray / chapter / Ask Kame / Story Log hooks, and shared shell/routing/chat context.
- **Cannot affect:** Episode animation choreography, creature rendering, simulation physics, or narration audio.
- **Viewports & limits:** Desktop (`1280×800`), Tablet (`834×1194`), Phone portrait (`390×844`, `360×640`) and landscape (`844×390`). **19 own screenshots** taken (within the ~40 limit); **no sound or smoothness measurement**, because this change does not require sound/smoothness measurement.
- **Browser automation note:** Used `shots.mjs --batch` first for settings, rotation, `?hud=0`/`?hud=1`/`?test=true`, and shared-screen checks; used Playwright scripts only for `/api/health` offline mocking, canvas creature hover-scan clicking, and pause-ownership / mid-challenge episode-switch assertions that `shots.mjs` cannot perform.
- **Old build:** `Old build 3048b1fe: stopped and removed. Used 0 times, 0 s in all, 0 old pictures.`

### Known Gaps (Deferred, Not Findings)
- `X.261230212616` (`plans/fixes/findings/20261230-kame-challenges/findings.md`): Challenge dialogs (`#kame-challenge-card`, `#kame-challenge-status-card`) sit flush to top/left viewport edges — deferred per Vijay (`2026-12-30` UI review: *"Defer both and verify only the overlap fix"*). Note: observed on desktop/tablet as well as phone.
- `X.261230212617`: Invitation coin image shows square backing corners during the dance animation (and celebration animation) — deferred per Vijay (`2026-12-30` UI review).

### Footprint & Later Commits
- **Feature commits (`3048b1fe..4b9cfc7d`):** `6b331365`, `52691a90`, `6765e1f1`, `c1c73f07`, `1bff93dc`, `4b9cfc7d` (plus docs/archive commits `99b220e4`, `7cae1cb6`, `d9db78e5`).
- **Footprint check:** 27 files changed in `3048b1fe..4b9cfc7d`; **14** were named in `DESIGN.md` (including `DESIGN.md`), and **13** were additional supporting/test files (`ts/ui/kameChallengeHud.ts`, `ts/app/bindings.ts`, `ts/app/routing.ts`, `ts/audio.ts`, `ts/chatContext.ts`, `ts/pwa.ts`, `ts/ui/controllers/hudLayout.ts`, `ts/ui/controllers/overlays.ts`, `ts/ui/sceneText.ts`, `tests/chat.test.ts`, `tests/exhaustive/kameChallenges.test.ts`, `tests/screensaver.test.ts`, `tests/ui/smoke.ui.ts`).
- **Later commits touching footprint (`4b9cfc7d..dc0ccda2`):** none (0 commits).

### Automated Test & Smoke Baseline (on `dc0ccda2`)
- `npm run typecheck && npm run build && npm test`: **800/801 passed**, 1 failed — `tests/standards-sync.test.js:318:5` (`plans/fixes/shipped/type1-button-per-agent/DESIGN.md` `/check-code` row has verdict `Pending`, from commit `f18f9000`, unrelated to `kame-challenges`).
- `npm run test:ui:built`: **61/61 passed** (UI Smoke Guard 52/52, App updates never mix two builds 7/7), including all 5 Kame Challenges browser cases.

---

## Spec Trace (`R1..R17`)

| R# | Requirement (short) | Status | Evidence | Note |
| :--- | :--- | :--- | :--- | :--- |
| R1 | `kameChallengesEnabled` setting (default `true`), `#settings-popover` toggle, OFF persists after reload | built | `ts/chatContext.ts:1730,1740,1773`, `ts/app/settings.ts:166-175`, `ts/app.ts:405-410`, `shots/R1-settings-desktop.jpg`, `shots/R1-settings-phone.jpg` | Verified OFF reload persistence in T1. |
| R2 | Session pacing (`shouldOfferKameChallenge`): never 1st episode, max 1×/session, skips completed, `?hud=0` (not `?hud=1`), `?test=true`, Highlights | built | `ts/kameChallenges.ts:35-39,115-134`, `ts/app.ts:1224-1236`, `tests/kameChallenges.test.ts:9-32` | Verified `?hud=0`/`?hud=1`/`?test=true` in T2. |
| R3 | Non-blocking intro coin with playful dance & `~10 s` auto-tuck without pausing | built | `ts/ui/kameChallengeHud.ts:69-77`, `styles/02-top-bar-popovers.css:1098-1114` | Auto-tuck `9700 ms + 300 ms` fade; covered by `kame-challenges-playback`. |
| R4 | Clicking coin pauses & opens `#kame-challenge-card` (`Accept`/`Dismiss`); coin `×` dismiss; clean pause/resume | built | `ts/ui/kameChallengeHud.ts:127-155`, `index.html` | Verified manual pause preservation in T8 and coin `×` dismiss in T3. |
| R5 | Docked coin beside `#zone-pill` on desktop & tablet, clear of HUD controls & panels | built | `ts/ui/kameChallengeHud.ts:183-209`, `shots/R7-penguin-xray-desktop.jpg`, `shots/R5-manta-invite-tablet.jpg` | Falls back centered below `#zone-pill` when side space is tight (e.g. tablet Manta Ray). |
| R6 | Phone coin centered below `#mobile-telemetry-bar` (or `.top-bar` landscape), `≥ 44×44 px` tap area, M1 clear-side dismiss | built | `ts/ui/kameChallengeHud.ts:210-221`, `styles/06-field-guide-responsive.css:705-707`, `styles/08-voice-landscape.css:1583-1585`, `shots/R6-manta-rotate-phone.jpg`, `shots/R7-penguin-xray-phone.jpg`, `shots/R7-penguin-xray-landscape.jpg` | Verified M1 fix on `390×844`, `360×640`, and rotation. |
| R7 | `#kame-challenge-coin` registered in `layoutXrayOrganPills()` obstacle rects | built | `ts/ui/controllers/hudLayout.ts:83,125`, `shots/R7-penguin-xray-desktop.jpg`, `shots/R7-penguin-xray-phone.jpg` | Observed by `HudLayoutObserver` ResizeObserver. |
| R8 | Progress badge (`0/3`–`3/3`), 2 s silly celebration animation, quiet chime, reduced-motion & mute respect | built | `ts/ui/kameChallengeHud.ts:116-123,164`, `ts/app.ts:402`, `ts/audio.ts:421`, `styles/02-top-bar-popovers.css:1102-1154` | `playChime(0.022)` respects `OceanAudio.enabled`; `prefers-reduced-motion` disables animations. |
| R9 | Clicking docked coin opens `#kame-challenge-status-card` with completed checkmarks & remaining items | built | `ts/ui/kameChallengeHud.ts:132-135,171-181` | Verified at `1/3` in T4 (`1` `.is-done`). |
| R10 | `3/3` awards Kame micro-stamp, persists `stampAwardedAt` ISO date, shows celebratory toast | built | `ts/kameChallenges.ts:66-69`, `ts/ui/kameChallengeHud.ts:123-125`, `ts/app/routing.ts:377`, `shots/R15-passport-earned-desktop.jpg` | Verified exact toast text & stamp in T4. |
| R11 | Partial progress (`1/3`, `2/3`) persists per episode in `localStorage` across reload | built | `ts/kameChallenges.ts:74-110`, `tests/exhaustive/kameChallenges.test.ts:7-28`, `shots/R15-passport-partial-desktop.jpg` | Verified reload + Resume in T4. |
| R12 | Deterministic 3-challenge generator across all 32 experiences with offline local fallback | built | `ts/kameChallenges.ts:45-58`, `tests/kameChallenges.test.ts:34-51` | Always emits 3 challenges; offline swaps `question` → `story` (`Open the Dive Story Log`). |
| R13 | Event hooks wired from existing handlers without episode choreography changes | built | `ts/app.ts:449,544,564,996-997,1128,1825,1852,1947,1966`, `ts/app/bindings.ts:446,492`, `ts/ui/controllers/overlays.ts:1056` | Deterministic offline fallback uses `story`, so `onReplayWatched` is unneeded. |
| R14 | Ocean Field Passport 3rd tab `<Kame icon> Challenges (X)` reusing tab bar & cream-paper aesthetic | built | `ts/ui/passportModal.ts:391-397`, `styles/09-passport-quiz.css:1104-1131`, `shots/R15-passport-empty-desktop.jpg` | Verified tab parity on desktop & phone in T5. |
| R15 | Passport Challenges tab renders earned stamp cards, in-progress cards with `Resume`, and empty state | built | `ts/ui/passportModal.ts:285-315,524-530`, `ts/ui/passportWiring.ts:146-147`, `shots/R15-passport-empty-desktop.jpg`, `shots/R15-passport-partial-desktop.jpg`, `shots/R15-passport-earned-desktop.jpg`, `shots/R15-passport-earned-phone.jpg` | `Resume` hidden if `kameChallengesEnabled` is OFF. |
| R16 | All 7 Essential Tests exist and genuinely assert their requirements | built | `tests/kameChallenges.test.ts`, `tests/exhaustive/kameChallenges.test.ts`, `tests/ui/smoke.ui.ts:673-863` | Audited in C6; all 7 covered and passing. |
| R17 | `README.md` and `REQUIREMENTS.md` document Kame Challenges & Passport tab | built | `README.md:180`, `REQUIREMENTS.md:237` | Concise and accurate. |

---

## Findings

### Must-Fix
none

### Should-Fix
none

### Nice-to-have
none

---

## Not caused by this feature
- **Unrelated baseline test failure (`type1-button-per-agent`, commit `f18f9000`):** `tests/standards-sync.test.js:318:5` fails on `dc0ccda2` because `plans/fixes/shipped/type1-button-per-agent/DESIGN.md` has `/check-code` verdict `Pending`. Unrelated to `kame-challenges`; does not affect `kame-challenges` functionality or verdict.

---

## The builder's pictures
- **Inspected in full size:** `captures/invite/sheet-1..4.jpg`, `captures/accepted/sheet-1..7.jpg`, `captures/manta/sheet-1.jpg`, `captures/narwhal/sheet-1.jpg`, `recheck-manta/sheet-1..3.jpg` (in `.reports/shots/20261230-kame-challenges-check-ui/`).
- **Out of date:** Non-story screens (Settings popover, Passport modal) were out of date / not captured in sheets due to shared code changes, so Settings and Passport (empty, partial, earned, `360×640`) were captured fresh in Phase 1. Story sheets remained valid.
- **Additional observations:** Confirmed M1 fix in `recheck-manta/sheet-2.jpg` (`390×844` and `360×640` keep `×` clear of Manta Ray's Speed panel). Noted that deferred `X.261230212616` (flush top-left dialog) is also visible on desktop and tablet in `captures/invite/sheet-1..2.jpg` and `captures/accepted/sheet-1,3.jpg`, and deferred `X.261230212617` (square coin corners) is also visible during the celebration animation.

---

## Test candidates
- **Manual pause ownership regression:** In `tests/ui/smoke.ui.ts` (`kame-challenges-playback`), add a sub-check that pauses manually (`#btn-play-pause`) before clicking `.kame-coin-button`, closes `#kame-challenge-card` via `Escape`, and asserts `#btn-play-pause` still has `aria-label="Play simulation"`.

## Proposed spec corrections
- none required.

---

## Ready-to-paste `DESIGN.md` Review Row
`| \`/check-feature plans/features/shipped/kame-challenges http://localhost:34827\` | PASS | 2026-12-31 | Reviewed dc0ccda2 on 20261231-feature; Must-Fix: 0; report: plans/code_reviews/20261231_kame-challenges_feature_check/report.md; deferred: X.261230212616, X.261230212617 |`

Signed off: Antigravity, Gemini Neon (Medium), 2026-12-31, at dc0ccda2

**/check-feature** · kame-challenges · Antigravity (Gemini Neon (Medium))

| Task | Time |
| :--- | --: |
| Plan | 1:08 |
| Build and tests | 0:59 |
| Blind walk | 7:48 |
| Spec trace | 0:27 |
| Drift hunt | 0:41 |
| Report | 0:21 |
| **Antigravity in all** | **11:24** |
| Waiting for you | 0:00 |

Night: all good
