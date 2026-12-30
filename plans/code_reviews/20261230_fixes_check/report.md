# 20261230 fixes check

- **Reviewer:** `Antigravity (Gemini Neon (Medium))`
- **Branch / Commit:** `20261230-feature` at `e3f2d91e` (base `20261230`)
- **Server:** own random port `33155` (`PORT=33155 node --env-file-if-exists=.env dist-server/server.js`, verified cwd `/data/agent-home/DeepForagers/.gemini/worktrees/20261230-feature`, stopped by PID)
- **Builders:**
  - `small-panel-above-animals` (`5ab3d368`): Antigravity (Gemini Helium (Medium))
  - `splash-one-at-a-time` (`484f4d3f`): Antigravity (Gemini Helium (Medium))
  - `brine-pool-small-screen-labels` (`cf398243`): Antigravity (Gemini 3.8)
  - `unused-kame-story-text-mode` (`df1c560f`): Antigravity (Gemini Neon (Medium))
  - `test-mode-clock-missing-labels` (`e60b4c10`): Antigravity
- **Tests at `e3f2d91e`:**
  - `npm run typecheck && npm run build && npm test`: **798/798 PASS**
  - `npm run test:ui:built`: **56/56 PASS**
  - Exhaustive unit tests: `tests/exhaustive/small-panel-above-animals.test.ts` **4/4 PASS**, `tests/exhaustive/splash-one-at-a-time.test.ts` **18/18 PASS**, `tests/exhaustive/splash-word-free-corner.test.ts` **7/7 PASS**, `tests/exhaustive/brine-pool-small-screen-labels.test.ts` **1/1 PASS**, `tests/exhaustive/test-mode-clock-missing-labels.test.ts` **2/2 PASS**

## Requirements Verification

| Bug | What | Result | Evidence |
| :--- | :--- | :--- | :--- |
| `small-panel-above-animals` | Exhaustive draw-order proof (`whalefall`, `hydrothermal`, `bubble_net`, `brinicle`) | PASS | `tests/exhaustive/small-panel-above-animals.test.ts` 4/4 PASS; code diff (`5ab3d368`) moves `drawPhoneOnlySmallCard` from step 6.75 to step 11.6 (`!this.cinemaMode`), after wildlife & vignette and before spotlights/labels/popups. |
| `small-panel-above-animals` | `844×390`: Whale Fall ch 2 (5–12 s) & Hydrothermal Vents ch 2 (15–17 s): every letter of panel readable while animal passes behind | PASS | Live headless Playwright shots at `5,8,10,12 s` (Whale Fall) and `15,16,17 s` (Hydrothermal Vents): passing fish at `15 s` and red anemone pass behind the dark card; every character of `Week 2/3 • Mobile Scavengers` and `Vent 380°C` is crisp and unobstructed. 0 app errors. |
| `small-panel-above-animals` | `390×844` Whale Fall & Hydrothermal Vents ch 2, and `844×390` Brinicle ch 2: panel unchanged | PASS | Verified at `390×844` (Whale Fall, Hydrothermal Vents) and `844×390` (Brinicle ch 2 at 6 & 10 s, Bubble Net ch 2 at 6 & 12 s) plus `1280×800` desktop: panel renders cleanly above wildlife; desktop unaffected. |
| `splash-one-at-a-time` | Exhaustive 8-diver proof (`390×844`, `844×390`) & Beaked Whale `"SLURP!"` ≥ 1 s → `"Caught …"` in same spot | PASS | `tests/exhaustive/splash-one-at-a-time.test.ts` 18/18 PASS; `PhoneSplashes` (`484f4d3f`) enforces single active word, `MIN_SHOW_SEC = 1.0`, `POPUP_LIFE_SEC = 3.0`, `_retired` anti-resurrection, and time-jump/resize reset. |
| `splash-one-at-a-time` | `tests/exhaustive/splash-word-free-corner.test.ts` still passes | PASS | Re-run at `e3f2d91e`: 7/7 PASS (`516 ms`). |
| `splash-one-at-a-time` | `844×390` and `390×844`: `/?diver=whale&xray=1&test=true` (3–12 s): `"SPLASH!"`, `"WHOOSH!"`, `"Ready!"` one after another in one anchored spot; desktop unchanged | PASS | Live shots every 1 s from 3 to 12 s on `844×390` and `390×844`: strictly one splash word per frame at fixed bottom-right (`SPLASH! 🌊` → `WHOOSH!` → `Ready!`), zero stacking or vertical drop. Desktop (`1280×800`) unchanged. `rules/standards/canvas-callouts-spec.md` & `REQUIREMENTS.md` updated. |
| `brine-pool-small-screen-labels` | Exhaustive exclusion proof + `tests/side-cards-phone.test.ts` card geometry unchanged | PASS | `tests/exhaustive/brine-pool-small-screen-labels.test.ts` 1/1 PASS; `tests/side-cards-phone.test.ts` PASS (in 798/798). Diff (`cf398243`) computes `xrayCardLayout` before `shockSplash`, registers `seaCard` & `brineCard` via `rctx.addSceneExclusion`, and leaves `brinePoolXrayCardLayout` geometry untouched. |
| `brine-pool-small-screen-labels` | `568×320` ch 2 at 11.5 s: `"165 PSU Density Wall"` clears `BRINE` card (and left `CH₄ + O₂ → Mussel Symbiosis`) | PASS | Live shot (`568×320t` at `11.5 s`): `"165 PSU Density Wall"` sits cleanly left of `BRINE` card with zero overlap with `BRINE` or `CH₄ + O₂ → Mussel Symbiosis`. |
| `brine-pool-small-screen-labels` | `360×640` & `375×667` ch 2 at 2 s: `"Carcass Bounces on Brine!"` does not overlap `OCEAN` card | PASS | Live shots (`360×640t`, `375×667t` at `2 s` and `11.5 s`): `OCEAN` card completely unobstructed; `"165 PSU Density Wall"` sits cleanly above `BRINE` at `11.5 s`. |
| `brine-pool-small-screen-labels` | `667×375` ch 2 at 11.5 s: `"165 PSU Density Wall"` stays visible and clear | PASS | Live shot (`667×375t` at `11.5 s`): `"165 PSU Density Wall"` is visible and cleanly left of `BRINE`. |
| `brine-pool-small-screen-labels` | `360×640` & `375×667` ch 3 at 4 s: `"Salt shock!"` does not overlap `BRINE` / `OCEAN` cards | PASS | Live shots (`360×640t`, `375×667t` at `3,4,5 s`, plus `390×844`, `844×390`, `1280×800` ch 1–3): `"Salt shock!"` takes the free left-side position below the brine line (zero overlap with `OCEAN`/`BRINE`), and `Cutthroat Eel Brine Plunge` sits clear above `BRINE`. |
| `unused-kame-story-text-mode` | `npm run typecheck`, `tests/liveCaptions.test.ts` pass, and `grep` finds zero `kameTalkActive`/`kameTranscript` | PASS | 798/798 PASS; `grep -rn "kameTalkActive\|kameTranscript" ts tests` returned 0 matches. Diff (`df1c560f`) cleanly removes only dead `'kame'` mode from `ts/ui/controllers/hud.ts` and `tests/liveCaptions.test.ts`. |
| `unused-kame-story-text-mode` | `1280×800` story: captions on, captions off, and Kame talk (`?test=true&mockVoice=1`) look as before | PASS | Verified on `brinicle` ch 1 at `1280×800` (Story Panel on with `[CC]` live caption, Explorer Menu → Settings → Live Captions off showing static chapter summary, Kame talk panel opening cleanly over Story Dock, `Esc` restoring) and on `390×844` / `844×390`. 0 app errors. |
| `test-mode-clock-missing-labels` | Exhaustive unit proof for hammerhead (`xray=1`, `t=7.0`) and swordfish (`xray=0`, `t=4.0`) + `scene-labels` / `test-mode-clock` tests | PASS | `tests/exhaustive/test-mode-clock-missing-labels.test.ts` 2/2 PASS; essential suite 798/798 PASS. Diff (`e60b4c10`) snaps `xrayAlpha` and arms `SceneLabelManager._settleTimeSec` across async chunk loads without affecting live `0.5 s` fade-in once `state.time` advances. |
| `test-mode-clock-missing-labels` | Live browser (`1280×800`, `390×844`, `844×390`): both URLs open paused with expected labels & zero ghost X-Ray labels, and resume cleanly on `Space` | PASS | Verified on all 3 viewports: `hammerhead_breath_hold&chapter=2&xray=1&test=true&t=7.0` opens paused at `7.0 s` showing `GILLS SHUT!` + all 4 labels (`Tropical Thermocline • 26 → 5°C`, `Gills: SEALED`, `Oily Liver (No Lungs)`, `Electro-Pores (<1 m)`); `swordfish_bullet_time&chapter=2&xray=0&test=true&t=4.0` opens paused at `4.0 s` showing `Eye Heater • Press X` / `Tap X-Ray` and 0 ghost X-Ray labels; pressing `Space` resumes cleanly on both. |

## Critical holds & leftovers

None. All 5 bug fixes are clean, verified code-blind in the browser and in code diff review, and do not interfere with one another.

## For the findings list

Observed incidentally while checking `small-panel-above-animals` on `20261230-feature` (not caused by any of the 5 fixes — belongs to the separate `episode-animal-names` feature on `20261230-feature`):

| # | Bug | Where | What's wrong | How to see it | Likely cause |
| :-- | :--- | :--- | :--- | :--- | :--- |
| G.261230173055 | "Vent shrimp!" highlight covers pill | Hydrothermal Vents, ch 2, sideways phone | Animal highlight "Vent shrimp!" draws directly over "380°C • 241 atm (No Boil!)" pill | `844×390` · `/?episode=hydrothermal&chapter=2&xray=1` · 15 s | World-space animal highlight (`episode-animal-names`) does not yield to scene label pills |

- **G.261230173055:** `20261230-fixes-check` /check-daily incidental observation, was there before (from `episode-animal-names`, not the 5 fixes)

![G.261230173055: Vent shrimp highlight over 380°C pill](G.261230173055-landscape.webp) *844×390 · `/?episode=hydrothermal&chapter=2&xray=1` · 15 s*

## Only you can check

- Real-phone touch ergonomics, 60 Hz frame smoothness on physical mobile GPU, and real-microphone voice input for Kame talk.

## Verdicts

Night: all good, small-panel-above-animals
Night: all good, splash-one-at-a-time
Night: all good, brine-pool-small-screen-labels
Night: all good, unused-kame-story-text-mode
Night: all good, test-mode-clock-missing-labels
