# Fix Spec: Atlas Marker & Badge Minor Overlap (`atlas-marker-badge-overlap`)

> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` (or `plans/features/<id>/DESIGN.md`) with `Status: Exploring`. *"Spec approved"* moves `Fix Spec` to `Implementation Ready` and commits the spec locally (`spec(<id>): approved`), then stops. Do not modify production code until *"Start implementation"* (Phase 2a). Keep in the active folder after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixes/shipped/<id>/` or `plans/features/shipped/<id>/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implemented | 2026-12-22 | "Approve all" (Vijay, in `fix-bugs`). Carded from `split-hotties-followup` `/check-ui` Should-Fix (`T2`, `T8`) during `/ship-build` archival |
| 2a — Build & Polish | Done | 2026-12-22 | Started by "Approve all" in `fix-bugs`; "Ready for review" |
| 2b — Checkpoint & Review | PASS | 2026-12-22 | Commit (`fix(atlas-marker-badge-overlap): implemented`): fb292de; live check approved with "Go" |
| Archived | Done | 2026-12-22 | "Archive and merge" (Vijay) |

- **Track:** `Track A — UI / Routing / State`
- **Source:** `split-hotties-followup /check-ui 2026-12-21` (`T2`, `T8`)
- **Player impact:** blocked · on opening · stays · some players
- **Prepared:** 2026-12-22, claude, at 1e84513
- **Suggestion:** approve, one shared fix clears every marker overlap on wide maps, not only the two reported

![Gulf & Florida count badge covers the start of the Leatherback label](shots/atlas-marker-badge-overlap-desktop.webp)
*`1280×800` · `/`, close the Quick Tour, no scrolling · all the time · `cf87242` · 2026-12-22*

![Electric Ray circle covers the middle of the Leatherback label](shots/atlas-marker-badge-overlap-landscape.webp)
*`844×390` · `/`, close the Quick Tour, scroll to the map · all the time · `cf87242` · 2026-12-22*

## 1. Problem & Root Cause
**Still happens**, and on more screens than first reported. On the World View, whenever the map itself is at least 700 px wide, markers cover each other's name tags. Measured in the browser at `1e84513` (map size in brackets):

| Screen | Overlaps on Leatherback | All overlapping pairs |
| :--- | :--- | :--- |
| `1280×800` (1162×528) | `Gulf & Florida` badge covers 11×14 px of its tag; Beaked Whale's circle 38×4 | 6 |
| `1920×1080` (1162×575) | badge 5×18 | 4 |
| `1024×768` (938×464) | badge 19×7, orb 17×20, Beaked Whale's circle 30×10 | 9 |
| `844×390` (773×360) | Electric Ray's circle 44×18 | 16 |
| `768×1024` (703×454) | Electric Ray's circle 44×4 | 9 |

Others in the same lists: Coral Spawning on Mantis Shrimp and Giant Cuttlefish, Marine Iguana on the `Gulf & Florida` tag, Giant Cuttlefish on the Ross Sea orb. Maps under 700 px wide have none.

- **Cause:** `computeAtlasClusterLayout()` in `ts/atlasMap.ts` (block *"Desktop world view: nudge any standalone pin…"*, from line 744) looks at distances between marker centres and at fixed guesses for tag size. The first pass only moves a pin whose centre is within 54 px of an orb's centre, so a tag under a badge is never noticed. The second pass moves a pin that is close to an earlier one, but gives up when none of 8 fixed spots is free. On small maps it also pushes Leatherback all the way over to Sicily, onto Electric Ray.
- Narrow maps are clean because they use `separateNarrowFootprints()`, which compares the whole box of each marker (circle, badge and tag).

## 2. Proposed Fix & Files Touched
Use the same whole-box spacing on wide World Views, in place of both passes.

1. Add `atlasWideMarkerFootprint(kind, label)` beside `atlasNarrowMarkerFootprint`, relative to the marker's centre:
   - pin: `top −34`, `bottom +34`, half width `max(22, tag / 2)`;
   - orb: `top −50` (badge), `bottom +46`, left `max(32, tag / 2)`, right `max(36, tag / 2)`.
   - Tag width from the existing estimator, scaled to the larger type: pin `(atlasNarrowLabelWidth(label) − 12) × 0.70 / 0.62 + 16`; orb `(… − 12) × 0.74 / 0.62 + 20`, with `def.shortLabel`. Checked on all 17 live tags: always 3–14 px wider than the real tag, never narrower.
2. In the `!isNarrow` World View branch, replace both passes with one call of `separateNarrowFootprints()` on all pins (`mobility: 1`) and orbs (`mobility: 0.4`), then copy the positions back. The function no longer serves only narrow maps, so rename it `separateMarkerFootprints` and update its comment and callers.
3. Set `spiderfied: true` on a pin moved more than 24 px from its real place. The map then draws the dotted line to that place, as it does today.

Zoomed-in regions keep their own spacing code. Marker sizes, tags and CSS do not change.

**Tried in scratch:** no overlaps in 620 layouts (map widths 700–1162 px, four heights each), and none in the browser at `768×1024`, `844×390` and `1280×800`. At `820×1180` only the enlarged circle of the focused marker still touches a tag, by 1 px.

**Files:** `ts/atlasMap.ts`, `tests/sim-atlas-navigation.test.ts`, `REQUIREMENTS.md` (the Expedition Atlas line).

**Failing test first** (`tests/sim-atlas-navigation.test.ts`, next to *"keeps every marker box … on narrow maps"*): *"keeps every marker box clear of every other on wide World Views"*. For map sizes 703×454, 751×372, 773×360, 854×360, 938×464, 1083×536, 1162×507, 1162×528 and 1162×575, no two boxes from `atlasWideMarkerFootprint` overlap. Also assert that no pin moves more than 140 px. The overlap part fails today at every size.

**What could go wrong**
- Some markers sit further from their real place, joined to it by a dotted line: up to about 85 px at `1280×800`, and up to 136 px on smaller maps (Marine Iguana, Narwhal, Beaked Whale). Orbs move up to about 42 px on desktop and 80 px on small maps.
- Arrow keys choose the next marker by position, so their order can change. Checked: from any marker, the arrows still reach all 17, at all ten map sizes tried.
- Preview cards are placed around markers: the existing preview-card test covers World View at 1080×520.

**Added while building (2026-12-22):** the snapshot test *"keeps the desktop Atlas layouts exactly as recorded"* holds the old World View positions, so its `world` line was re-recorded. Its seven region lines still match unchanged. `REQUIREMENTS.md` also said 10 standalone pins; there are 13.

**Changed after the first code review (2026-12-22, Must-Fix M1):** with the spacing worked out on every frame, markers piled up at the map's edges and hopped while the map zoomed back out of a region. The spacing is now always worked out for the map at rest, and each marker keeps that offset from its real place during the zoom. Test: *"moves wide World View markers with the map while it zooms back out …"*.

- **Found** (carded as `atlas-moved-marker-dot-hidden`): on the wide World View, the dot at a moved marker's real place can sit under a marker or name tag, so its dotted line seems to end nowhere (Leatherback at `1280×800`: under its own tag; Marine Iguana at `844×390`: under the `Gulf & Florida` tag); caused by the fix, minor. Pictures are on that card

**Out of scope:** zoomed-in regions; maps under 700 px; the enlarged focused marker; grouping markers differently.

## 3. Track Checklists

### Track A — UI, Routing & State Edge Cases
- [x] **Omitted vs. Explicit Inputs (Tri-State):** N/A — layout geometry only.
- [x] **Idempotency & Re-Entry:** Zooming in/out of clusters restores clean spacing.
- [x] **History & Focus Hygiene:** Keyboard/pointer focus rings stay aligned with repositioned markers.
- [x] **Panel-Swap Consistency:** N/A.

### Track B — Visual, Simulation & Standards Retrofit
`N/A — no simulation, canvas, X-Ray, narration, or soundscape changes.`

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-22 | 645/645 |
| Live browser check (`1280×800` & `390×844`; routing/`Esc`/Back if Track A) | PASS | 2026-12-22 | See `/check-ui` below |
| Local checkpoint commit (`fix(atlas-marker-badge-overlap): implemented`) | fb292de | 2026-12-22 | Clean git tree before review |
| `/check-code 20261222` | PASS | 2026-12-22 | Reviewed fb292de, fixes verified at 532ebdd; Must-Fix: M1 (markers piled up and hopped while zooming out), fixed; S1 (size estimate had no test of its own), fixed; deferred: none. Built and reviewed by the same agent (Claude) |
| `/check-ui plans/fixes/atlas-marker-badge-overlap 20261222 http://localhost:8124` | PASS | 2026-12-22 | Reviewed 93413b1 (built from 93413b1), Claude's server `:8124`; Must-Fix: 0; deferred: S1 (real-place dot can be hidden under a marker); Should-Fix → `atlas-moved-marker-dot-hidden`; blocked: T10 (rig-throttled rAF) |
