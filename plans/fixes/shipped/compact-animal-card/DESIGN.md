# Fix Spec: Compact Animal Fact Card (`compact-animal-card`)

> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` (or `plans/features/<id>/DESIGN.md`) with `Status: Exploring`. *"Spec approved"* moves `Fix Spec` to `Implementation Ready` and commits the spec locally (`spec(<id>): approved`), then stops. Do not modify production code until *"Start implementation"* (Phase 2a). Keep in the active folder after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixes/shipped/<id>/` or `plans/features/shipped/<id>/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-17 | "spec approved." |
| 2a — Build & Polish | Done | 2026-12-17 | "all good. :) /verify-build" |
| 2b — Checkpoint & Review | PASS | 2026-12-17 | Commit (`fix(compact-animal-card): implemented`): `9e20bd6` (fixes verified at `61300e7`) |
| Archived | Implemented | 2026-12-17 | Archived to `plans/fixes/shipped/compact-animal-card` via `/ship` |

- **Track:** `Track A — UI / Routing / State` (and visual layout polish)
- **Governing standards (if Track B):** N/A — DOM/CSS creature fact popup only; canvas callout exclusions (`#fact-popup` selector in `ts/ui/controllers.ts`) remain intact automatically.

### Decision Log (from `/ideate`)
- **2026-12-17 (Mode 1):** Remove the yellow `.fact-interaction` block and `#fact-depth` subline from the card (keep `interaction` and `depthLabel` in `FactPopupData` / `ts/chatContext.ts` so Kame's Gemini context stays complete). *Why:* Player already sees depth/zone on the HUD, and removing both cuts ~45–50% of card height and eliminates "TMI" clutter.
- **2026-12-17 (Mode 1):** Style `#fact-popup` as a single compact white card (`~272px` wide, down from `352px`) with no outer teal/navy frame or header bar, a top-right `×` close button, and a centered animal icon medallion straddling the top edge (matching `.gemini-kame-medallion`).
- **2026-12-17 (Mode 1):** Move `#btn-fact-kame` inside the white card, centered at the bottom with explicit top and bottom breathing room (`~14px`).
- **2026-12-17 (Phase 2a Live Polish):** (1) Give `#fact-emoji` the deep ocean blue medallion background from `.gemini-portrait-ring` (`linear-gradient(145deg, #0f4c75 0%, #072642 100%)`) so icons pop cleanly; (2) Convert `#btn-fact-kame` to an icon-only `36×36px` Kame gold coin button tucked inside the bottom-right corner (`position: absolute; bottom: 10px; right: 12px`) with `48px` bottom padding on `.fact-paper`; (3) Soften card background to the muted off-white story-log paper tone (`linear-gradient(160deg, #eef7fa 0%, #e4f2f6 100%)`); (4) Use a `3px dashed` postcard/answer-bubble border with `background-clip: padding-box` (`rgba(15, 76, 117, 0.78)` matching the medallion blue in sunlight, light-tinted in twilight/midnight).

## 1. Problem & Root Cause
The creature fact popup (`#fact-popup` in `index.html:762-794`, `styles.css:4001-4240`) is oversized and visually heavy:
1. **Excessive size & TMI:** Width is `min(352px, calc(100vw - 32px))` with a colored outer frame, a separate `.fact-header` bar (`#fact-emoji`, `#fact-name`, `#fact-depth`), a white `.fact-paper` card, and a second yellow `.fact-interaction` box (`#fact-interaction-label` + `#fact-interaction-text`).
2. **Cramped `Ask Kame` button:** `.fact-paper` has `margin: 12px 12px 0` (`styles.css:4196`) and `.fact-kame-btn` has `margin: 0 14px 12px auto` (`styles.css:4064`), leaving `0px` vertical gap between the white box and the button, right-aligned at the bottom.
3. **Top-edge clipping risk:** `#fact-popup` sets `overflow: hidden` and `contain: layout paint` (`styles.css:4018, 4023`), which would clip a straddling top-center icon unless updated and accounted for in `clampFactPopupPosition` (`ts/ui/sceneText.ts:76-113`).

## 2. Proposed Fix & Files Touched
1. **`index.html` (`#fact-popup`, lines 762–794):**
   - Remove `.fact-zone-bar`, `.fact-header` wrapper, `#fact-depth`, and `.fact-interaction` (`#fact-diver-icon`, `#fact-interaction-label`, `#fact-interaction-text`).
   - Place `#fact-emoji` as a centered top-edge medallion (analogous to `.gemini-kame-medallion` in `.gemini-drawer`).
   - Place `#btn-close-fact` (`×`) at the top-right inside the white card.
   - Render `#fact-name` as the single-row centered/top heading inside the white card, followed by `#fact-desc`, and `#btn-fact-kame` as an icon-only Kame coin button straddling the bottom-right edge of `#fact-popup`.
2. **`styles.css` (`#fact-popup` & children, lines 4001–4240 + responsive overrides):**
   - Restyle `#fact-popup` as a compact off-white card (`width: min(272px, calc(100vw - 32px))`, `overflow: visible`, muted story-log paper background `linear-gradient(160deg, #eef7fa 0%, #e4f2f6 100%)`, crisp border & shadow).
   - Style `#fact-emoji` as a centered straddling circular badge (`position: absolute; top: 0; left: 50%; transform: translate(-50%, -50%)`) with the `.gemini-portrait-ring` deep ocean blue gradient (`#0f4c75 → #072642`) and white ring.
   - Update `.fact-popup .close-btn` for high contrast on the off-white surface (dark slate ink, subtle hover/focus ring).
   - Style `.fact-kame-btn` as a `36×36px` circular Kame gold coin tucked inside the bottom-right corner (`position: absolute; bottom: 10px; right: 12px; z-index: 4;`), matching `.gemini-kame-medallion` with `3px dashed` zone-tinted card border.
3. **`ts/app.ts` & `ts/ui/controllers.ts` (`showFactPopup` ~lines 1522–1553):**
   - Remove DOM lookups and writes for the removed elements (`factZoneBar`, `factDepth`, `factDiverIcon`, `factInteractionLabel`, `factInteractionText`).
   - Keep `data.interaction` and `data.depthLabel` in `FactPopupData` and `ts/chatContext.ts` untouched so Kame's Gemini follow-up context retains full detail.
4. **`ts/ui/sceneText.ts` & `ts/ui/chatHistoryUi.ts` (`clampFactPopupPosition`, `applyFactPopupAnchor`):**
   - Update default `cardWidth` from `352` to `272` and reserve `~22px` extra top clearance (`minTop` / `aboveTop`) so the straddling top-center icon never clips against the top bar or viewport edge.
5. **`tests/` (if any existing UI/controller tests assert removed fact-card DOM IDs):**
   - Update or add a targeted unit test for `clampFactPopupPosition` with the compact `272px` width and top-medallion clearance.

## 3. Track Checklists

### Track A — UI, Routing & State Edge Cases
- [x] **Omitted vs. Explicit Inputs (Tri-State):** No new routing/state flags; `fromChat` visibility toggle for `#btn-fact-kame` and `pausedByFactPopup` behavior remain unchanged.
- [x] **Idempotency & Re-Entry:** Re-opening `#fact-popup` for another or the same creature cleanly updates text/emoji and re-anchors without duplicating listeners or state.
- [x] **History & Focus Hygiene:** `#btn-close-fact` remains the first focusable target (`this.dom.btnCloseFact.focus()`); closing via `×` or `Esc` restores prior focus/pause state cleanly.
- [x] **Panel-Swap Consistency:** Gold coin-pill styling on `#btn-fact-kame` and straddling top-center medallion match `.gemini-kame-medallion` in `.gemini-drawer` for visual continuity when swapping from the animal card into Kame chat.

### Track B — Visual, Simulation & Standards Retrofit
- `N/A — DOM/CSS creature fact card only; no canvas rendering, X-Ray, narration, or simulation timeline changes. #fact-popup continues to be included in HUD_OBSTACLE_SELECTORS so canvas callout pills avoid it automatically.`

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-17 | 525/525 unit tests passed; `npm run test:ui` 45/45 passed |
| Live browser check (`1280×800` & `390×844`; animal click + chat coin click + `Ask Kame` handoff + `Esc`) | PASS | 2026-12-17 | Live-polished with user on `http://localhost:8129` |
| Local checkpoint commit (`fix(compact-animal-card): implemented`) | PASS | 2026-12-17 | `9e20bd6` on `20261217-compact-animal-card` |
| `/check-code 20261217 plans/fixes/compact-animal-card` | PASS | 2026-12-17 | Reviewed `9e20bd6`, fixes verified at `61300e7`; Must-Fix: 0; deferred: none |
| `/check-ui plans/fixes/compact-animal-card 20261217 http://localhost:8129` | PASS | 2026-12-17 | Built from `61300e7`; T1–T7 PASS (`1280×800`, `390×844`, `844×500`; 100% smooth 60 Hz rAF); Must-Fix: 0; deferred: none |
