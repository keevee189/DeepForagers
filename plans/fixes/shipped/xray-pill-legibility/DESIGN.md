# Fix Spec: X-Ray Organ Pill Legibility & Popup Clearance (`xray-pill-legibility`)

> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` with `Status: Exploring`. Do not modify production code until signed off (*"Fix spec approved"*). Keep in `plans/fixes/<id>/` after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixes/shipped/<id>/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Approved | 2026-12-07 | Vijay: *"ok now i have created a new branch 20261207-xray-pill-legibility. lets do the xray pill legibility fixes here."* |
| Implemented | Implemented | 2026-12-07 | Commits `9e47f54` + `7d315bb` + `efd537a`; `/check-code` & `/check-ui` `PASS` |
| Archived | Archived | 2026-12-07 | Vijay: *"lets archive it."* (moved from `plans/fixes/xray-pill-legibility/` to `plans/fixes/shipped/xray-pill-legibility/`) |

- **Track:** `Track B — Visual / Simulation / Retrofit` *(with UI/HUD pill-layout impact)*
- **Governing standards:** [`canvas-callouts-spec.md`](../../../../rules/standards/canvas-callouts-spec.md), [`x-ray-spec.md`](../../../../rules/standards/x-ray-spec.md)

### Decision Log
| Date | Decision | Rejected alternatives | Why |
| :--- | :--- | :--- | :--- |
| 2026-12-07 | Keep Tier 1 X-Ray organ pills on-canvas rather than moving them into `.hud-left` | Moving organ text into `.hud-left` as a color-coded legend | Rare Ocean Episodes (e.g., Giant Cuttlefish) have no `.hud-left` vitals panel, `.hud-left` is hidden on mobile, and X-Ray's core value is pinpoint anatomical leaders directly on each organ. |
| 2026-12-07 | Responsive Tier 1 pill typography: **`700 12px Nunito, sans-serif`** (`22 px` height, `11 px` radius, `minVerticalGap = 26 px`, `bw = textWidth + 14`) on desktop/tablet (`W > 640`), and **`700 11.5px Nunito, sans-serif`** (`20 px` height, `10 px` radius, `minVerticalGap = 24 px`, `bw = textWidth + 12`) on mobile (`W ≤ 640`) | Keeping `10.5px`; jumping to `12.5px` everywhere | `10.5px` is cramped on moving canvas scenes; `12px` desktop / `11.5px` mobile gives clear legibility without crowding a `390 px` phone screen. |
| 2026-12-07 | Keep all Hero Diver vital pills (`♥ bpm`, `Lungs %`, etc.) and shorten the 9 longest Hero Diver pill strings by 18–38% | Dropping Hero Diver vital pills on desktop | Keeps X-Ray self-contained on mobile and in Cinema Mode while making pill boxes equal or narrower at the larger `12px` font size. |
| 2026-12-07 | Pass placed Tier 1 X-Ray pill rects as exclusions into the transient popup layout helper (`ts/renderer.ts:3526`) | Leaving popups unaware of Tier 1 pills | Prevents transient creature/event popups (such as `Comb Jelly rainbow alarm wave! ✨`) from stamping over organ pills (`♥ 38 bpm`). |

## 1. Problem & Root Cause
1. **Small Tier 1 X-Ray typography (`10.5px`):** Both shared Tier 1 renderers (`renderLabelPills()` at `ts/render/divers.ts:155` and `drawXrayOrganPills()` at `ts/render/episodesShared.ts:202`) hardcode `'700 10.5px Nunito, sans-serif'` and `XRAY_PILL_HEIGHT = 18` (`ts/render/hudLayout.ts:34`), matching `canvas-callouts-spec.md` §1. Compared with Tier 3 kinetic badges (`11.5–13px`), Tier 1 organ pills look noticeably small and hard to skim while the creature moves.
2. **Verbose Hero Diver pill copy:** Several Hero Diver pills in `ts/render/divers.ts` and `DIVER_SPECS[*].oxygenStores.pillLabel` in `ts/divers.ts` run 21–29 characters, adding width without adding science.
3. **Transient popups overlap Tier 1 pills:** `ts/renderer.ts:3526` lays out floating creature/event popups without knowing the frame's placed Tier 1 X-Ray pill rectangles, so a popup can render directly on top of an organ pill.

## 2. Proposed Fix & Files Touched

### 2.1 Shared Responsive Tier 1 Pill Metrics (`ts/render/hudLayout.ts`)
Add a pure `xrayPillMetrics(viewportWidth: number)` helper returning two zero-allocation `Object.freeze` module-level constants:
- **`W > 640` (desktop / tablet):** `{ font: '700 12px Nunito, sans-serif', height: 22, radius: 11, padX: 14, baselineOffset: 4, minVerticalGap: 26 }`
- **`W ≤ 640` (mobile):** `{ font: '700 11.5px Nunito, sans-serif', height: 20, radius: 10, padX: 12, baselineOffset: 3.8, minVerticalGap: 24 }`

Wire `layoutXrayOrganPills()` to default `bh` and `minVerticalGap` from `xrayPillMetrics(viewportWidth)` (while honoring explicit overrides in tests/callers).

### 2.2 Tighten Hero Diver Pill Copy & Emit Placed Pill Rects (`ts/render/divers.ts`, `ts/divers.ts`)
Update `renderLabelPills()` (`ts/render/divers.ts:139`) to use `xrayPillMetrics(rctx.width)` and record placed Tier 1 pill bounding boxes onto the frame's shared collector/context so popups avoid them.

Shorten the 9 verbose Hero Diver strings while keeping every vital pill present and preserving hedged science claims (e.g., `Low N₂`, never `No Bends`):

| Current (`10.5px`) | Chars | Tighter (`12px` / `11.5px`) | Chars | Source |
| :--- | :---: | :--- | :---: | :--- |
| `Air Sacs + Lungs 15% (45% O₂)` | 29 | `Air Sacs + Lungs 15%` | 20 | `ts/render/divers.ts` |
| `Spermaceti • Cooled (Dense)` | 27 | `Spermaceti • Cooled` | 19 | `ts/render/divers.ts` |
| `Myoglobin O₂ (~50% Store)` | 25 | `Myoglobin O₂ (~50%)` | 19 | `ts/divers.ts` (`pillLabel`, whale & narwhal) |
| `♥ Heart • slows on dives` | 24 | `♥ Slow Dive Heart` | 17 | `ts/render/divers.ts` |
| `Stomach • barely filling` | 24 | `Stomach • Low Fill` | 18 | `ts/render/divers.ts` |
| `Core Blood (Restricted)` | 23 | `Core Blood Only` | 15 | `ts/render/divers.ts` |
| `Blood: Full Circulation` | 23 | `Full Circulation` | 16 | `ts/render/divers.ts` |
| `Lungs 15% • N₂ Limited` | 22 | `Lungs 15% • Low N₂` | 18 | `ts/render/divers.ts` |
| `Plumage Air-Coat 100%` | 21 | `Air-Coat 100%` | 13 | `ts/render/divers.ts` |

### 2.3 Episode Tier 1 Pills, Mobile Cuttlefish Clearance & Popup Avoidance (`ts/render/episodesShared.ts`, `ts/render/episodes/sensoryReef.ts`, `ts/renderer.ts`)
- Update `drawXrayOrganPills()` (`ts/render/episodesShared.ts:170`) to use `xrayPillMetrics(width)` and append each placed pill rect to the frame's placed Tier 1 pill list.
- Update `cuttlefishTelemetryCardRect(w, h)` (`ts/render/episodesShared.ts`) and `drawCuttlefishTelemetryCard()` (`ts/render/episodes/sensoryReef.ts`) to use a compact top-right mobile card (`128×156` at `x = w - 138`, `y = 112` for `w < 640`, freeing `y = 276..520` for all 5 X-Ray pills above the `314 px` mobile Story Dock while keeping `148×196` on desktop).
- In `ts/renderer.ts` pass the frame's placed Tier 1 pill rects as exclusions into both `_drawPhenomenonSpotlight()` (`ts/renderer.ts:3486`) and `_drawPopups()` (`ts/renderer.ts:3551`) so spotlight corner badges and transient popups route cleanly around visible X-Ray organ pills.

### 2.4 Standards, Preview Base & Tests (`rules/standards/canvas-callouts-spec.md`, `rules/standards/x-ray-spec.md`, `plans/episodes/preview-base.html`, `tests/simulation.test.ts`, `tests/fixtures/runtime-text.catalog.txt`)
- Update `rules/standards/canvas-callouts-spec.md` §1–§2 and `rules/standards/x-ray-spec.md` (§2, §4, §6) to document the responsive `12px` (`22 px`, `r11`, `+14`, `≥ 26 px`) desktop / `11.5px` (`20 px`, `r10`, `+12`, `≥ 24 px`) mobile Tier 1 metrics and popup/badge clearance against Tier 1 pills.
- Sync `plans/episodes/preview-base.html` header comments and responsive `pillSpec()`/`place()`/`pills()` helpers to match `xrayPillMetrics(W)` (staying `≤ 150` lines).
- Update pill height/gap unit assertions in `tests/simulation.test.ts`, add unit tests for transient popups/spotlights avoiding Tier 1 pill rects and Cuttlefish's 5 X-Ray pills clearing the compact telemetry card + `314 px` Story Dock at `390×844`, and regenerate `tests/fixtures/runtime-text.catalog.txt` via `npm run update:text-catalog` (checking the diff shows only the 9 shortened Hero Diver pill strings).

## 3. Track Checklists
### Track A — UI, Routing & State Edge Cases
`N/A — no routing, localStorage, URL parameter, history, or DOM focus changes.`

### Track B — Visual, Simulation & Standards Retrofit
- [x] **Applicable `rules/standards/*.md` invariants:**
  - `canvas-callouts-spec.md`: all Tier 1 pills render through `renderLabelPills()` / `drawXrayOrganPills()` using `xrayPillMetrics()`; `layoutXrayOrganPills()` clears live HUD insets, obstacles, and Tier 4 rects at `1280×800`, `768×1024`, and `390×844`; vertical anti-overlap enforces `≥ 26 px` desktop / `≥ 24 px` mobile spacing; spotlight badges and transient popups clear Tier 1 pill rects.
  - `x-ray-spec.md`: all 5 Radiographic Glass layers, upright `0°` pill orientation, pinpoint leader dots, and canonical organ colors preserved.
- [x] **Factual claims & telemetry:** Tightened Hero Diver strings preserve exact numeric figures (`15%`, `~50%`, `100%`) and hedged phrasing (`Low N₂`, never `No Bends`).

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-07 | Verified at `7d315bb`: 375/375 tests in 58 suites pass (0 failed, 0 skipped), including `xrayPillMetrics()`, popup/spotlight-vs-pill, and mobile Cuttlefish clearance tests |
| Live browser check (`1280×800` & `390×844`) | PASS | 2026-12-07 | Fresh build at `7d315bb`: 0 console/page/network errors. Verified mobile `390×844` Cuttlefish Ch1–Ch3 compact `SKIN & BUOYANCY` card + 5 non-overlapping X-Ray pills, desktop Cuttlefish Ch2, Bull Sperm Whale (`?diver=whale`) X-Ray, Atlas/Sailfish smoke pass, and Back navigation. |
| Local checkpoint commit (`fix(xray-pill-legibility): implemented`) | `9e47f54` → `7d315bb` | 2026-12-07 | `9e47f54` initial implementation; `7d315bb` synced `x-ray-spec.md`, `preview-base.html`, zero-alloc `xrayPillMetrics()`, and mobile Cuttlefish clearance |
| `/check-code 6dffd26 plans/fixes/xray-pill-legibility` | PASS | 2026-12-07 | Reviewed `9e47f54`, fixes verified at `7d315bb`; Must-Fix: 0 (after follow-up); deferred: none |
| `/check-ui plans/fixes/xray-pill-legibility 6dffd26 http://127.0.0.1:8123` | PASS | 2026-12-07 | Reviewed `9e47f54`, fixes verified at `7d315bb` (built from `7d315bb`); Must-Fix: 0 (after follow-up); deferred (pre-existing / separate scope): desktop Elephant Seal `Whisker Lock #1` / `Thermocline` collisions, mobile Leatherback Surface `Nova Scotia shelf` HTML zone pill clipping, mobile `390×844` Cuttlefish Ch3 `↺ SLOW-MO REPLAY` top banner clipping under mobile telemetry bar / touching top-left of `SKIN & BUOYANCY` card |
