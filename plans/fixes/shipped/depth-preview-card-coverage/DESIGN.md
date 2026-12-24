# Fix Spec: Depth preview card covers neighboring icons (`depth-preview-card-coverage`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implemented | 2026-12-24 | Solved by [`depth-view-preview`](../../../features/shipped/depth-view-preview/DESIGN.md) |
| 2a — Build & Polish | N/A | | Built as part of `depth-view-preview` |
| 2b — Checkpoint & Review | PASS | 2026-12-24 | Commits `5b236b0`, `45c2c78`, `ee321e9` |
| Archived | Implemented | 2026-12-24 | Vijay: *"Yes, close it"* |

- **Status:** Implemented
- **Track:** `Track A — UI / Routing / State`
- **Source:** `plans/features/shipped/depth-column-explorer/DESIGN.md` `/check-ui` 2026-12-22 (Should-Fix S1)
- **Player impact:** looks wrong · using a feature · stays · everyone
- **Attached to:** `depth-view-preview`

## 1. Problem & Root Cause
In the Atlas `Depth` view, the shared preview card hides many other icons while it is open.

- **Repro:** open `/`, click `Depth`, hover any icon at `834×1194`. The card covers `4–26` of the 32 icons, against `0–13` at `1280×800`. On the `Atlas` map at `1280×800` it covers `0–5` markers.
- **Not blocked:** sliding the mouse sideways reaches every neighbor in the row (94 of 94 pairs at `1280×800` and `834×1194`), and `Esc` or a click on open water closes the card.
- **Cause:** the column is only about `378 px` tall on a portrait tablet, the card is `320 px` wide and up to about `285 px` tall, and the icons sit in dense rows. `computeAtlasPreviewCardPosition` (`ts/atlasMap.ts:1043`) already picks the least-covering of 12 spots beside the icon, but none of them is free. `_positionCard` in `ts/ui/depthColumn.ts` calls it.

## 2. Proposed Fix & Files Touched
Open decision for Vijay. Options:
1. **Compact card in Depth on tablets** (recommended): title, depth and launch button only; the description stays on larger screens.
2. **Dock the card** in the free strip at the right of the column, where the zone names are.
3. **Accept it:** the card is temporary and every icon stays reachable.

Likely files: `ts/ui/depthColumn.ts`, `styles/10-depth-column.css`, `tests/ui/depthColumnContract.ts`.

## 3. Track Checklists
Complete the active track(s) before coding; mark an unused track `N/A — <reason>`.

### Track A — UI, Routing & State Edge Cases
- [x] N/A — solved by `depth-view-preview`: **Omitted vs. Explicit Inputs (Tri-State):** Omitted optional flags (`null`/`undefined`) preserve existing user state (`localStorage`, active toggles) rather than resetting to `false`.
- [x] N/A — solved by `depth-view-preview`: **Idempotency & Re-Entry:** Firing a route, action, or `popstate` for the *already active* experience preserves in-flight state (chapter, elapsed progress).
- [x] N/A — solved by `depth-view-preview`: **History & Focus Hygiene:** Subsidiary/overlay transitions avoid flooding browser history and move focus out of newly hidden elements.
- [x] N/A — solved by `depth-view-preview`: **Panel-Swap Consistency:** When an action swaps one floating panel for another, align anchor offsets (`bottom`/`right`), surface tone, and width transitions.

### Track B — Visual, Simulation & Standards Retrofit
- [x] N/A — solved by `depth-view-preview`: **Applicable `rules/standards/*.md` invariants:** Every touched standard's checklist items verified ($C^0$ seam continuity, narration headroom (`≥ 1.5 s` floor, `≥ 3.0 s` for new or widened episodes), `state.time` ambient motion, live-HUD pill clearance via `exclusions`, Tier A/B/C 3D shading + crowd sprite caching, `1 - 0.74 * xa` X-Ray fade).
- [x] N/A — solved by `depth-view-preview`: **Factual claims & telemetry:** Any new/changed copy or numbers are backed by verified sources (matching the episode's Science Claims Table if present).

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-24 | 699 tests, with `depth-view-preview` |
| Live browser check | PASS | 2026-12-24 | Covered icons, worst case over all 32: `834×1194` 4 to 26 before, 0 now; `1280×800` 0 to 13 before, 0 now |
| Local checkpoint commit | Done | 2026-12-24 | `5b236b0` |
| `/check-code 20261223` | PASS | 2026-12-24 | Reviewed 5b236b0, fixes verified at ee321e9; solved by depth-view-preview |
| `/check-ui plans/features/depth-view-preview 20261223 http://localhost:8124` | PASS | 2026-12-24 | Reviewed de6879b, fixes verified at ee321e9; solved by depth-view-preview |
