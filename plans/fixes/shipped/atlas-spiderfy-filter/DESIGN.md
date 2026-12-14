# Fix Spec: Dim Filtered Atlas Spiderfy Leader Stems (`atlas-spiderfy-filter`)

> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` (or `plans/features/<id>/DESIGN.md`) with `Status: Exploring`. Do not modify production code until signed off (*"Fix spec approved"*). Keep in the active folder after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixes/shipped/<id>/` or `plans/features/shipped/<id>/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Approved | 2026-12-14 | *"fix spec approved"* — Scoped to `ts/atlasMap.ts`, `ts/ui/controllers.ts`, `tests/atlasMap.test.ts` on branch `20261213-atlas-spiderfy-filter`. |
| 2a — Build & Polish | Done | 2026-12-14 | Implemented `matchedIds` spiderfy stem/dot dimming in `ts/atlasMap.ts` and canvas redraw in `ts/ui/controllers.ts`; verified `npm test` (467/467) and live browser `1280×800` + `390×844` (`0` errors). |
| 2b — Checkpoint & Review | Done | 2026-12-14 | Commit (`fix(atlas-spiderfy-filter): implemented`): `1d351d4`; `/check-code` & `/check-ui` both `PASS`. |
| Archived | Done | 2026-12-14 | *"verified archive the fix"* — Moved to `plans/fixes/shipped/atlas-spiderfy-filter/`. |

- **Track:** `Track A — UI / Routing / State`

## 1. Problem & Root Cause
When the user filters the World Ocean View (`Atlas`) via the search input (e.g. searching `"whale"`), `controllers.ts` (`_syncSearchMarkerStates()`, lines 3753–3764) dims non-matching DOM pins with `.atlas-pin.is-search-dimmed` (`opacity: 0.15; filter: saturate(0.25)` in `styles.css:6619-6625`).

However, two things are missed for the canvas-drawn spiderfy leader stems and anchor dots (e.g. `Mantis Shrimp` and `Coral Spawning` on the Great Barrier Reef):
1. **`ts/atlasMap.ts` (`renderExpeditionAtlas`, lines 1187–1191 & 1275–1297):** Draws every `pin.spiderfied` dashed leader stem (`rgba(..., 0.85)`) and anchor dot (`#38e8ff` / `#f5b942` + `rgba(255, 255, 255, 0.94)` ring) at full opacity without knowing which pins are active/matched under the search filter.
2. **`ts/ui/controllers.ts` (`setSearchQuery`, lines 3071–3115):** Updates `this.matchedIds` and `_syncSearchMarkerStates()` on the DOM layer without triggering a `<canvas>` redraw, so the canvas stems never repaint when the search query changes.

Result: bright yellow/cyan dashed stems and anchor dots remain at full opacity over empty/dimmed map space while their target pins fade to `0.15` opacity.

## 2. Proposed Fix & Files Touched
1. **`ts/atlasMap.ts` (`renderExpeditionAtlas`)**:
   - Add an optional `matchedIds?: ReadonlySet<string> | null` parameter (defaulting to `null` / omitted = all pins active, no search dimming) to `renderExpeditionAtlas(ctx, view, layout, matchedIds?)`.
   - In the spiderfy leader stem & anchor dot loop (`lines 1276–1297`), compute `const isDimmed = matchedIds != null && !matchedIds.has(pin.id);` and apply `ctx.globalAlpha = isDimmed ? 0.15 : 1;` (inside the existing `ctx.save()` / `ctx.restore()`), matching `.atlas-pin.is-search-dimmed` (`opacity: 0.15`) in `styles.css`.
2. **`ts/ui/controllers.ts`**:
   - Pass `this.hasActiveSearch() ? this.matchedIds : null` into `renderExpeditionAtlas(this.ctx, view, layout, ...)` at the canvas render call site (`line 3503`).
   - Trigger a canvas redraw at the end of `setSearchQuery()` (`line 3114`) when the Atlas is visible so changing or clearing the search query immediately updates the spiderfy stems and anchor dots.
3. **`tests/atlasMap.test.ts`** (or existing Atlas test file):
   - Add a unit test verifying `renderExpeditionAtlas` dims non-matching spiderfied pins' `globalAlpha` to `0.15` when `matchedIds` is provided, and keeps `1` when omitted/null or matching.

## 3. Track Checklists

### Track A — UI, Routing & State Edge Cases
- [x] **Omitted vs. Explicit Inputs (Tri-State):** `matchedIds` defaults to `null`/omitted so callers without an active search render all spiderfy stems at full opacity (`1.0`); `this.hasActiveSearch()` gates passing `this.matchedIds` vs `null`.
- [x] **Idempotency & Re-Entry:** Calling `setSearchQuery(sameQuery)` or re-rendering the Atlas with the same `matchedIds` produces identical canvas output with no accumulated state.
- [x] **History & Focus Hygiene:** No history entries or focus changes are introduced; dimming the canvas stems only mirrors the existing DOM `.is-search-dimmed` visual state.

### Track B — Visual, Simulation & Standards Retrofit
`N/A — Track A UI/canvas filter state sync only; no episode simulation, X-Ray, or narration changes.`

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS (467/467, 68 suites) | 2026-12-14 | Includes new `renderExpeditionAtlas` spiderfy dimming unit test in `tests/atlasMap.test.ts`. |
| Live browser check (`1280×800` & `390×844`; Atlas search `"whale"` + clear) | PASS (`0` console/page errors) | 2026-12-14 | Verified Great Barrier Reef spiderfy stems & anchor dots dim to `0.15` alpha alongside `.is-search-dimmed` pins. |
| Local checkpoint commit (`fix(atlas-spiderfy-filter): implemented`) | `1d351d4` | 2026-12-14 | Clean git tree before review |
| `/check-code 20261213 plans/fixes/atlas-spiderfy-filter` | PASS | 2026-12-14 | Reviewed 1d351d4; Must-Fix: 0; deferred: none |
| `/check-ui plans/fixes/atlas-spiderfy-filter 20261213 http://127.0.0.1:8129` | PASS | 2026-12-14 | Reviewed 1d351d4 (built from 1d351d4); Must-Fix: 0; deferred: none |
