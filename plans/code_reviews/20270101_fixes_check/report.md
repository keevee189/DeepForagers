# 20270101 fixes check

- **Fix under review:** `atlas-focus-ring-pad-scale` (`plans/fixes/shipped/atlas-focus-ring-pad-scale/DESIGN.md`, fix commit `71b7c200`, built by Claude)
- **Checked by:** Antigravity (Gemini Helium (Medium))
- **Branch / commit:** `20270101-feature` at `8ca862ec` (base `20270101`)
- **Tests (coordinator run at `8ca862ec`):**
  - `npm run typecheck && npm run build && npm test`: PASS (801/801 unit tests)
  - `npm run test:ui:built`: PASS (61/61 essential browser tests)
  - `npm run test:exhaustive`: unit 162/162 PASS (incl. `atlas-focus-ring-pad-scale.test.ts` and `atlasMap.test.ts`); UI 13/15 (2 unrelated failures: `A, D and I switch the landing view` and `Quick Tour onboarding`)
  - `measure.mjs`: `Sound and smoothness: 1 bad` (`Cuttlefish Hypnosis: narration goes on after the end · was there before`; `Mantis Shrimp Strike`: Fine)
- **Live check:** headless Playwright (`vulkan`), own server on port `41859` from `/data/agent-home/DeepForagers/.worktrees/gemini/20270101-feature`

## Requirements & Evidence

| Bug | What | Result | Evidence |
| :--- | :--- | :--- | :--- |
| `G.261230104630` | `tests/exhaustive/atlas-focus-ring-pad-scale.test.ts` fails before the fix, passes after it | PASS | Coordinator exhaustive run 162/162 PASS. Code review confirms the 3 tests cover the exact measured phone coordinates (`americas_hawaii` -> `diver:beaked_whale`, `california_current` -> `episode:blue_whale_gulp`) and the scaled 5 px ring geometry (`(18 + 5) * 1.22 = 28.06` vs `27.5` px gap). |
| `G.261230104630` | `tests/exhaustive/atlasMap.test.ts` passes with updated fixtures | PASS | Coordinator exhaustive run 162/162 PASS. Diff in `71b7c200` updates fixture coordinates and comments cleanly to match the drawn ring + resting box model. |
| `G.261230104630` | `390×844` `/?atlas=americas_hawaii`: `Beaked Whale` highlighted on load; ring touches no neighbor or tag | PASS | Focused: `Cuvier’s Beaked Whale — Cape Hatteras Slope`; `ringR=28.06px`, `minRingClear=19.7px` (to `Arctic Narwhal`), `minBoxClear=7.6px`. ![Americas & Hawaii phone](phone-americas-hawaii.webp) |
| `G.261230104630` | `390×844` `/?atlas=california_current`: `Blue Whale` highlighted on load; ring touches no neighbor or tag | PASS | Focused: `Blue Whale — The Biggest Gulp on Earth`; `ringR=28.06px`, `minRingClear=4.4px` (to `Deep-Sea Barreleye Fish`), `minBoxClear=7px`. ![California Current phone](phone-california-current.webp) |
| `G.261230104630` | `1280×800` `/?atlas=ross_sea`: ring on load touches no neighbor or tag | PASS | Focused: `Emperor Penguin — Cape Washington, Ross Sea`; `ringR=32.94px`, `minRingClear=14.9px` (to `The Antarctic Brinicle`), `minBoxClear=1.4px`. ![Ross Sea desktop](desktop-ross-sea.webp) |
| `G.261230104630` | `844×390` `/`: ring on load touches no neighbor or tag | PASS | Focused: `Cape Gannet — 100 km/h Plunge-Dive`; `ringR=32.94px`, `minRingClear=17.7px` (to `Reef Manta Ray`), `minBoxClear=8px`. ![World landscape](landscape-world.webp) |
| `G.261230104630` | All 8 Atlas views × 3 viewports (`390×844`, `844×390`, `1280×800`) clear of ring overlap | PASS | 24/24 views have `minRingClear > 0` and `minBoxClear > 0`. Tightest gap across all 24: `844×390` `/?atlas=california_current` (`Giant Larvacean` -> `Barreleye`, `minRingClear=1.1px`, `minBoxClear=2.1px`). ![California Current landscape](landscape-california-current.webp) |
| `G.261230104630` | Tap, arrow key, `Esc`, and search on the Atlas work without errors | PASS | `1280×800`: `ArrowRight` moved focus from `Pacific Coast` to `Cuvier’s Beaked Whale`; search `"Blue Whale"` filtered to 1 matching expedition inside `Pacific Coast`; clicking `Brinicle` navigated to `/?episode=brinicle`; `Esc` on `ross_sea` returned to `/`. 0 console/page errors. |
| `G.261230104630` | Code check (`71b7c200`): correctness, standards, line cap | PASS | `pickCenterAtlasTarget` checks both drawn ring circle (`(discR + ATLAS_FOCUS_RING_PAD_PX) * s` around `discY`) and unscaled resting box against each neighbor's resting box. Matches `styles/07-atlas.css:545-554,677-686` (`1.22` pin, `1.14` orb, `5px` ring). `ts/atlasMap.ts` is exactly `1600` lines (at cap). Scope minimal (4 files, +31/-29). |

## Critical holds & leftovers

None.

## For the findings list

None.

## Only you can check

- Real-phone check of the Atlas focus ring and tap feel (not verifiable in headless Chromium).

Night: all good, atlas-focus-ring-pad-scale
