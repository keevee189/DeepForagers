# Fix Spec: Expedition Atlas Spatial Arrow-Key Navigation (`atlas-arrow-navigation`)

> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` with `Status: Exploring`. Do not modify production code until signed off (*"Fix spec approved"*). Keep in `plans/fixes/<id>/` after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixes/shipped/<id>/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Approved | 2026-12-07 | "spec approved" |
| Implemented | Done | 2026-12-07 | Commit (`fix(atlas-arrow-navigation): implemented`): `61b68fb`, review fixes at `094edd6` |
| Archived | Done | 2026-12-07 | "yes please" (verified & archived) |

- **Track:** `Track A — UI / Routing / State`

## 1. Problem & Root Cause
- **Current behavior:** On the Expedition Atlas (`ts/app.ts`, `ts/ui/controllers.ts`, `ts/atlasMap.ts`), pins and cluster orbs are `<button>` elements inside `#atlas-marker-layer`, but there is no spatial arrow-key navigation and no persistent focused-target state:
  - Pressing `ArrowLeft` / `ArrowRight` / `ArrowUp` / `ArrowDown` while the welcome/Atlas overlay is open does nothing (`ts/app.ts:1241-1268` only handles `Escape` and `v`).
  - `_renderMarkers()` (`ts/ui/controllers.ts:2432-2437`) blurs `document.activeElement` and rebuilds marker buttons on resize or zoom transitions, losing any active keyboard focus.
  - On initial load, no pin or cluster orb is visibly marked as the active focus target.
- **Desired behavior:**
  1. **Always one focused target:** Every Atlas map view (World View and every zoomed-in Cluster View) always has exactly one active focused target (`focusedTargetId`, either a standalone pin ID or `cluster:<clusterId>`).
  2. **Center-first default:** On initial load (and whenever entering a view without a preserved target), focus defaults to the visible target closest to the center of the Atlas map panel (e.g., near Europe / Euro-Africa in World View, or the central pin inside a zoomed cluster).
  3. **Obvious visual focus:** The focused pin or cluster orb displays an unmistakable glowing focus ring/halo (`.is-focused`) at all times, even before any key is pressed (on phones, once the map is scrolled into view).
  4. **Halo-only initial load:** On initial load, only the focus halo is shown so `atlasPreviewCard` does not cover the center of the map; pressing any arrow key opens/glides the preview card to the newly focused target.
  5. **Spatial arrow navigation with horizontal globe wrapping:** `ArrowLeft` / `ArrowRight` / `ArrowUp` / `ArrowDown` move focus to the best-aligned visible target in that direction using a directional-cone / perpendicular-weighted score (preventing diagonal hijacks). `ArrowLeft` / `ArrowRight` wrap horizontally around the globe; `ArrowUp` / `ArrowDown` stop at the top/bottom edges.
  6. **`Return` (`Enter`) + `Escape` loop:**
     - `Enter` on a focused cluster orb zooms into that cluster (and focuses its center-most pin).
     - `Enter` on a focused standalone pin launches that diver/episode.
     - `Escape` in a zoomed cluster steps out to World View and restores focus to that cluster orb.
  7. **Mouse/touch handoff:** Hovering or tapping a pin/orb updates `focusedTargetId` to match, so subsequent arrow-key presses continue smoothly from that target.

## 2. Proposed Fix & Files Touched
1. **Pure spatial navigation helper (`ts/atlasMap.ts`):**
   - Add pure, DOM-free types and functions:
     - `AtlasNavTarget`: `{ id: string; x: number; y: number }`.
     - `pickCenterAtlasTarget(targets, viewWidth, viewHeight)`: returns the target ID closest to `(viewWidth / 2, viewHeight / 2)` (deterministic tie-break by `id`).
     - `findNextAtlasTarget(targets, currentId, direction, wrapWidth)`: finds the next target for `'left' | 'right' | 'up' | 'down'`:
       - Filters out `currentId` (`along > 1`), evaluates the ±49° directional cone (`perp <= 1.15 * along`) scored by `along + 2.5 * perp`, falls back to a bounded diagonal band (`perp <= 2.5 * along`, updated from unbounded half-plane per S1 in `atlas-arrow-navigation-feature-check`), and wraps horizontally (`dx + wrapWidth` / `-dx + wrapWidth`) when `direction` is `'left'` or `'right'` and `wrapWidth > 0`.
       - For `'up'`/`'down'`, no vertical wrapping (stops at the pole/edge).
2. **Atlas controller state & focus sync (`ts/ui/controllers.ts`):**
   - Track `focusedTargetId: string | null` on `ExpeditionAtlasController`.
   - Ensure `_ensureFocusedTarget(layout)` always resolves `focusedTargetId` to a valid visible target in `layout` (preserving it if still present, restoring `cluster:<lastClusterId>` when stepping out to World View, or picking `pickCenterAtlasTarget(...)` on initial load / cluster entry).
   - Apply `.is-focused` class to the active `.atlas-pin` or `.atlas-cluster` in `_renderMarkers()` / `_repositionMarkers()` / `_syncFocusedMarkerClass()`.
   - Add public `handleAtlasKey(key: 'ArrowLeft' | 'ArrowRight' | 'ArrowUp' | 'ArrowDown' | 'Enter'): boolean` on `ExpeditionAtlasController`:
     - Only active when `viewMode === 'atlas'` (not in `list` view).
     - On arrow keys: computes next target via `findNextAtlasTarget(...)`, updates `focusedTargetId`, syncs `.is-focused`, focuses the DOM button (with `preventScroll: true`), and opens `atlasPreviewCard` for that target.
     - On `Enter`: activates the focused target (zooms into cluster or launches pin) — while guarding against double-activation if the `<button>` itself already received `Enter`.
   - Sync `focusedTargetId` when hovering or tapping a pin/cluster orb.
3. **Global keydown routing (`ts/app.ts`):**
   - In the `welcomeOverlay` keydown branch (`ts/app.ts:1241-1268`), when no modal/guide/settings/shortcuts/Gemini drawer is open and `e.target` is not an input/textarea/select, forward `ArrowLeft`, `ArrowRight`, `ArrowUp`, `ArrowDown`, and `Enter` (when focus is not on another non-map control like `btnViewList` / header button) to `this.atlas.handleAtlasKey(...)` and `e.preventDefault()`.
4. **Focus halo styling (`styles.css`):**
   - Add `.atlas-pin.is-focused` / `.atlas-cluster.is-focused` styles with a crisp, high-contrast cyan/gold focus halo and subtle pulse (respecting `prefers-reduced-motion`).
5. **Unit tests (`tests/atlasMap.test.ts`):**
   - Test `pickCenterAtlasTarget` on World View and cluster layouts.
   - Test `findNextAtlasTarget` for all 4 directions: directional cone preference (rejecting near-vertical pins on `ArrowRight`), vertical edge stop, and horizontal globe wrapping.

## 3. Track Checklists

### Track A — UI, Routing & State Edge Cases
- [x] **Omitted vs. Explicit Inputs (Tri-State):** No route/URL parameters are altered; optional `focusedTargetId` preserves existing state across re-renders unless the target is no longer visible in the active layout.
- [x] **Idempotency & Re-Entry:** Re-rendering markers on resize or camera settle preserves `focusedTargetId` if still present; stepping out of a cluster restores `cluster:<id>` instead of resetting to center.
- [x] **History & Focus Hygiene:** Arrow-key navigation and `Enter` on a cluster/pin do not push duplicate history entries beyond existing `zoomToCluster` / `launchEntry` behavior; `List` view and open modals (`guide`, `settings`, `shortcuts`, `gemini`) are never hijacked by map arrow keys.

### Track B — Visual, Simulation & Standards Retrofit
- `N/A — Track A UI & keyboard navigation fix; no canvas 3D rendering, X-Ray, or narration/soundscape code is modified.`

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-07 | 383/383 tests pass (58 suites, 0 failed), including 5 `tests/atlasMap.test.ts` cases |
| Live browser check (`1280×800` & `390×844`; routing/`Esc`/Back if Track A) | PASS | 2026-12-07 | Verified initial center focus halo (card hidden), 4-way arrow nav + card glide, `Enter` cluster zoom & pin launch, `Escape` cluster focus restore, 0 console errors at `1280×800` & `390×844` |
| Local checkpoint commit (`fix(atlas-arrow-navigation): implemented`) | PASS | 2026-12-07 | `61b68fb`, review fixes at `094edd6` |
| `/check-code HEAD~1 plans/fixes/atlas-arrow-navigation` | PASS | 2026-12-07 | Reviewed `61b68fb`, fixes verified at `094edd6`; deferred: none |
| `/check-ui plans/fixes/atlas-arrow-navigation HEAD~1 http://localhost:8123` | PASS | 2026-12-08 | Reviewed `61b68fb`, fixes verified at `094edd6` (`1280×800`, 0 console/network errors; smoothness not measurable via `webview_browser`); deferred: none |

## 5. Decision Log
- **2026-12-07 | Fix Spec:** Cone-then-fallback directional scoring (`perp <= 1.15 * along`, `along + 2.5 * perp`), horizontal globe wrap only on `ArrowLeft`/`ArrowRight`, and halo-only initial load (no preview card until first arrow press).
- **2026-12-08 | Post-Review (`atlas-arrow-navigation-feature-check`):** Bounded fallback to `perp <= 2.5 * along` (S1) to prevent sideways `↑`/`↓` teleports and unblock `←`/`→` wrapping; clarified map-panel center & phone scroll-into-view wording (S-A/S-B).
