# 20261229 fixes check

- **Checked by:** Antigravity (`Gemini Neon (Medium)`)
- **Commit:** `f6203d13` (`20261229-feature`, base `20261229`)
- **Server:** own random port `38709` (`dist-server/server.js` started from `/data/agent-home/DeepForagers/.gemini/worktrees/20261229-feature`, stopped by PID)
- **Browser:** Playwright headless Chromium (`channel: "chromium"`, Vulkan GPU flags)
- **Built by:**
  - `modals-block-shortcuts`: Antigravity (`Gemini Neon (Medium)`, `d8b29053`, essential UI tests `f6203d13`)
  - `dolphin-ring-size-touches`: Antigravity (`Gemini 3.1 Pro`, `4750f232`)
  - `dolphin-mud-bank-sign-covered`: Antigravity (`165d74a5`)
  - `atlas-indo-pacific-pin-overlap`: Antigravity (`f552c5fb`)
  - `splash-word-free-corner`: Antigravity (`407b8325`)
  - `test-mode-clock`: Antigravity (`Gemini Helium (Medium)`, `371ce8a6`, round 1 `5b43ff96`, round 2 `bcdad70c`)
  - `press-x-on-phones`: Antigravity (`Gemini Helium (Medium)`, `73adc6fc`)
- **Tests (all passed on `f6203d13`):**
  - `npm run typecheck && npm run build`: PASS
  - `npm test`: `871/871` PASS (146 suites)
  - `npm run test:exhaustive -- --unit-only`: `38/38` PASS (5 suites)
  - `npm run test:ui:built`: `56/56` PASS (`UI_SMOKE_SUMMARY={"passed":47,"failed":0}`)

## Requirements Check

| Bug | What | Result | Evidence |
| :--- | :--- | :--- | :--- |
| `modals-block-shortcuts` | Unit proof (`tests/exhaustive/modals-block-shortcuts.test.ts`), `view-shortcuts.test.ts`, `story-panel-toggle.test.ts` | PASS | Included in `npm run test:exhaustive -- --unit-only` (38/38) and `npm test` (871/871) on `f6203d13` |
| `modals-block-shortcuts` | `1280×800`, episode: all 9 modals block `Space`, `R`, `X`, `3`; `Esc` closes only the 4 small ones; keys work again after closing | PASS | Verified live in Hammerhead ch 1 (`t=5.0`, ch 4 completion for Episode Complete & Passport Quiz): Passport, Field Guide, Episode Complete, Quiz, Quick Tour ignore `R`/`X`/`3`/`Esc`; Settings, Shortcuts, Kame chat, Fact Card block keys and close on `Esc`; `X` toggles X-Ray again after each close |
| `modals-block-shortcuts` | `1280×800`: in all 5 full-screen modals, `Tab` reaches X and `Enter` closes it | PASS | Verified live: Passport (`#btn-close-passport`, step 0), Field Guide (`#btn-close-guide`, step 13), Quick Tour (`#btn-quick-tour-close`, step 0), Episode Complete (`#btn-close-complete`), Quiz (close button) all closed via `Tab` + `Enter` |
| `modals-block-shortcuts` | `1280×800`, landing: `P`, `/`, `shark`, then X leaves search empty & Atlas still; Back from episode w/ fact card leaves `/` working | PASS | Verified live: after `P`, `/`, `shark`, `Esc` kept Passport open, `Tab`+`Enter` closed it with `#atlas-search` empty (`""`); navigating from Atlas pin → episode → fact card → `goBack()` → `/` focused search input |
| `modals-block-shortcuts` | `1280×800` & `390×844`: Settings shows no `<kbd>` letters & rows look tidy; Shortcuts drops `T` and `(↑/↓ to navigate)` | PASS | Verified live screenshots on `1280×800` & `390×844`: `kbdCount=0` in `#settings-popover`, tidy rows; `#shortcuts-popover` has no `T` row, no `(↑/↓ to navigate)`, and `,`/`?` say Open Settings / Open Expedition Shortcuts |
| `dolphin-ring-size-touches` | Unit proof (`tests/exhaustive/dolphin-ring-size-touches.test.ts`) | PASS | Part of 38/38 exhaustive unit tests on `f6203d13`; `ts/render/sideCards.ts` widens `dolphin_mud_ring` small card from `178` to `190` |
| `dolphin-ring-size-touches` | `390×844` & `360×740`, ch 2 at 16 s: clear gap between `Ring Size` and `Whipped (~3.3 m)`, 14 px right margin; tap opens & closes big card | PASS | Verified live screenshots on both `390×844` and `360×740` (`t=16.0`): wide clear gap, right edge aligned, tap opens `MUD-RING HUNT` big card and second tap closes it back to small card |
| `dolphin-mud-bank-sign-covered` | Unit proof (`tests/exhaustive/dolphin-mud-bank-sign-covered.test.ts`) & `tests/scene-room.test.ts` | PASS | Part of 38/38 exhaustive and 871/871 unit tests on `f6203d13`; `dolphinMudRing.ts:787` gates sign on `ep.chapter <= 1 && xa <= 0.25 && !short` |
| `dolphin-mud-bank-sign-covered` | `844×390`, ch 1 & ch 2 at 9 s (and ch 2 at 17 s), X-Ray on & off: no sand sign, right card shows `Bank Depth` | PASS | Verified live screenshots across all 5 states on `844×390`: no `CARBONATE MUD BANK` sign drawn; `MUD-RING HUNT` card displays `Bank Depth 0.7 m` / `0.5 m` |
| `dolphin-mud-bank-sign-covered` | `1280×800` & `390×844`, ch 1, X-Ray off: sign still shows | PASS | Verified live screenshots at `ch 1 · 9.0 s` (`xray=0`): `CARBONATE MUD BANK · 0.6 M` still visible on both desktop and upright phone |
| `atlas-indo-pacific-pin-overlap` | Unit proof (`tests/exhaustive/atlas-indo-pacific-pin-overlap.test.ts`) & `tests/sim-atlas-navigation.test.ts` | PASS | Part of 38/38 exhaustive and 871/871 unit tests; `ts/atlasMap.ts:987-993` sets `moved = true` when clamping moves a pin; only `bluefin_tuna` & `thresher_whip` snapshot coords updated |
| `atlas-indo-pacific-pin-overlap` | `844×390` & `1280×800` `/?atlas=indo_pacific&test=true`: Tuna & Thresher pins/names clear, tapping each opens its own experience | PASS | Verified live screenshots & DOM rects (`844×390`: Tuna `x=484..563`, Thresher `x=401..464`; `1280×800`: Tuna `x=724..803`, Thresher `x=648..711`); clicking each opened `?diver=bluefin_tuna` and `?episode=thresher_whip` |
| `atlas-indo-pacific-pin-overlap` | `390×844` `/?test=true` → tap Indo-Pacific → rotate to `844×390`: upright unchanged, landscape pins clear | PASS | Verified live before & after viewport rotation: upright map normal, rotated `844×390` pins cleanly separated |
| `splash-word-free-corner` | Unit proof (`tests/exhaustive/splash-word-free-corner.test.ts`), `low-seabeds.test.ts`, `pwa.test.ts` | PASS | Part of 38/38 exhaustive and 871/871 unit tests; `/dist/render/phoneSplash.js` added to `SHELL_PRECACHE_URLS` |
| `splash-word-free-corner` | `390×844` & `844×390`, X-Ray on & off: Hammerhead ch 2, Dolphin ch 2, Sailfish ch 2, Humboldt ch 4, Coral ch 3 readable & no jump | PASS | Verified live screenshots: `GILLS SHUT!` (bottom-right), `JAWS READY!` (top-left), `Water push!` (bottom-right), `UPWARD SNOW!` (top-left) all cleanly clear of labels, cards, animals, and Kame |
| `splash-word-free-corner` | `390×844` & `844×390`: Beaked Whale & Sperm Whale dives: two words stack cleanly without overlapping or covering head | PASS | Verified live on `beaked_whale` step 3 (`Caught Deep-Sea Fish (2/3)! 🎉` stacked above `SLURP!` at bottom-right, clear of head & `Piston Tongue`) and `whale` (`Krill swarm`, `Penguins!` clean at bottom-right) |
| `splash-word-free-corner` | `1280×800` & `768×1024`: Hammerhead ch 2 unchanged | PASS | Verified live screenshots: `GILLS SHUT!` remains centered on desktop and tablet |
| `test-mode-clock` | Routing (`t=17.3` with `test=true`; ignored without `test=true` or for `abc`/`-1`), pause, 2× speed, tap-to-copy, clamp `t=999`, `t` stripped from URL | PASS | Verified live: `#test-mode-clock` shows `ch 2 · 7.0 s · bar 0px` paused; hidden without `test=true`; `abc`/`-1` ignored; `t=999` clamps to chapter end; 1× delta `1.0 s` vs 2× delta `2.0 s`; tap copies full `&t=7.0` URL; live URL strips `t=` |
| `test-mode-clock` | **The same picture:** `/?episode=hammerhead_breath_hold&chapter=2&xray=1&test=true&t=7.0` shows `"GILLS SHUT!"` and the same labels as playing from ch 2 start to `7.0 s` | **FAIL (Leftover)** | `GILLS SHUT!` appears, **but all 4 organ/spotlight labels are missing** (`Gills: SEALED`, `Tropical Thermocline • 26 → 5°C`, `Oily Liver (No Lungs)`, `Electro-Pores (<1 m)`), whereas live play to `7.1 s` shows all 4. Same on Swordfish ch 2 `t=4.0` (spotlight badge missing). Logged below as Leftover `G.261229201440` (`?test=true` tooling only; does not affect players) |
| `press-x-on-phones` | Unit proof (`tests/exhaustive/press-x-on-phones.test.ts`) + helper/HUD/fact-card wiring | PASS | Part of 38/38 exhaustive tests; `adaptXrayHint()` + `isTouchOnlyScreen()` wired cleanly in `ts/data.ts`, `ts/renderer.ts`, `ts/ui/controllers/hud.ts`, `ts/app.ts`, `ts/ui/sceneText.ts` |
| `press-x-on-phones` | `390×844` (touch, `hover: none`) vs `1280×800` (mouse, `hover: hover`) Swordfish ch 2 live at ~4–5 s | PASS | Verified live screenshots (`ch 2 · 4.8 s`): touch phone shows `Eye Heater • Tap X-Ray` cleanly; desktop keeps `Eye Heater • Press X` verbatim |

---

## Critical Holds & Leftovers

### Leftover 1 (`G.261229201440`): `?test=true&t=<sec>` opens paused without organ or spotlight labels
- **Severity:** Leftover (not a critical hold — `Track: Process / Tooling`, `?test=true` only; players never see it and all tests pass).
- **Caused by:** `test-mode-clock` (`371ce8a6`, `bcdad70c`).
- **What a tester sees:** Opening `/?episode=hammerhead_breath_hold&chapter=2&xray=1&test=true&t=7.0` shows the shark, the side card, and `"GILLS SHUT!"`, **but zero organ or spotlight labels** (`Gills: SEALED`, `Tropical Thermocline • 26 → 5°C`, `Oily Liver (No Lungs)`, `Electro-Pores (<1 m)`). Playing live from chapter 2 start to `7.1 s` shows all four labels. Similarly, `/?episode=swordfish_bullet_time&chapter=2&xray=0&test=true&t=4.0` omits the `Eye Heater • Press X` / `Tap X-Ray` spotlight badge.
- **How to see it:** Open `/?episode=hammerhead_breath_hold&chapter=2&xray=1&test=true&t=7.0` at `1280×800` (paused) and compare with `/?episode=hammerhead_breath_hold&chapter=2&xray=1&test=true` played live to `7.0 s`.
- **Likely cause:** `seekEpisodeToMoment()` (`ts/app/routing.ts:570-578`) pre-plays the last 5 s via `stepSimulation()` + `stepSpotlight()` without stepping `OceanRenderer` / `SceneLabelManager`, then `applyEpisodeMomentSeek()` immediately pauses (`host.setPaused(true)`). On the single paused render frame (`dt = 0`), newly enqueued scene labels stay at initial fade-in `alpha ≈ 0` and never appear until the user unpauses.

![Hammerhead ch 2 opened via &t=7.0 shows GILLS SHUT! but zero organ/spotlight labels](test-mode-clock-missing-labels.webp)
*1280×800 · `/?episode=hammerhead_breath_hold&chapter=2&xray=1&test=true&t=7.0` · paused · `f6203d13`*

---

## For the findings list

| # | Bug | Where | What's wrong | How to see it | Likely cause |
| :-- | :--- | :--- | :--- | :--- | :--- |
| G.261229201440 | `?test=true&t=` opens paused without organ or spotlight labels | `ts/app/routing.ts:570-578` | Jumping to `t=7.0` shows splash words but zero scene/spotlight labels until unpaused | `1280×800` · `/?episode=hammerhead_breath_hold&chapter=2&xray=1&test=true&t=7.0` | `seekEpisodeToMoment` does not warm up `SceneLabelManager` fade-in before pausing |
| G.261229201441 | Quick Tour close button tooltip still says `Dismiss (Esc)` | `index.html` (`#btn-quick-tour-close`) | Tooltip says `Dismiss (Esc)` even though `Esc` no longer closes Quick Tour | `1280×800` · press `Q`, hover `×` close button | Stale `title` attribute left after `modals-block-shortcuts` removed `Esc` on Quick Tour |
| G.261229201442 | Chapter pill covers `Lungs • rapid breath` label on sideways phone | Dolphin, ch 1, `844×390`, X-Ray off | `"The Chalky Shallows"` pill overlaps `"Lungs • rapid breath"` in bottom-left | `844×390` · `/?episode=dolphin_mud_ring&chapter=1&xray=0&test=true&t=9.0` | not looked into |

- **G.261229201440:** `test-mode-clock` `/check-daily` fixes check Leftover 1, caused by this change
- **G.261229201441:** `modals-block-shortcuts` `/check-daily` fixes check N1, caused by this change (no picture: native HTML `title` tooltip on `#btn-quick-tour-close`)
- **G.261229201442:** `dolphin-mud-bank-sign-covered` `/check-daily` fixes check N2, was there before

![G.261229201442: bottom-left chapter pill covers Lungs • rapid breath](dolphin-ch1-pill-over-lungs.webp)
*844×390 · `/?episode=dolphin_mud_ring&chapter=1&xray=0&test=true&t=9.0` · `f6203d13`*

---

## Only you can check
- Real-phone touch & hardware `(hover: none)` verification for `press-x-on-phones` (iOS Safari / Android Chrome) and `splash-word-free-corner`.
- Real-GPU 60 Hz frame smoothness (headless Chromium rig throttles rAF).

---

Night: all good, modals-block-shortcuts
Night: all good, dolphin-ring-size-touches
Night: all good, dolphin-mud-bank-sign-covered
Night: all good, atlas-indo-pacific-pin-overlap
Night: all good, splash-word-free-corner
Night: all good, test-mode-clock
Night: all good, press-x-on-phones
