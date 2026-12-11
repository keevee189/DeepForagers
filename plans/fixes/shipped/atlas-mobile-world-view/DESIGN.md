# Fix Spec: Redo the Atlas World View for Phones (`atlas-mobile-world-view`)

> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` with `Status: Exploring`. Do not modify production code until signed off (*"Fix spec approved"*). Keep in `plans/fixes/<id>/` after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixes/shipped/<id>/`).

> **Picks up** the follow-up deferred by [`atlas-pacific-coast-cluster`](../atlas-pacific-coast-cluster/DESIGN.md) §5.

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Exploring | 2026-12-04 | User (with a phone screenshot of the World Ocean View): *"can you add an issue for future for me. It should be of "fix" type. we need to redo the mobile map view. I have a feeling we should build groupings based on both how proximal the pins are to each other and viewport width :)"* |
| Idea refined | Exploring | 2026-12-04 | User: *"we can go on continent by continent basis grouping on mobile if we want an easy cop out"* · *"Or ocean by ocean"* → compared with the real pin locations; continents chosen as the leading option (D, §2). User: *"Add it"* |
| Open questions settled | Approved | 2026-12-04 | User: *"fix spec approved"* |
| Implemented | Done | 2026-12-04 | Commit (`fix(atlas-mobile-world-view): implemented`): `7e3b71f` (+ post-review fixes) |
| Archived | Done | 2026-12-04 | User: *"verified, archive it"* |

- **Track:** `Both`. Track A because macro-region deep links (`?atlas=<id>`), Back/Forward, `← World View` / step-up navigation, and `Esc` must keep working. Track B because this is a visual layout and marker-sizing change.
- **Governing standards (if Track B):** [`episode-platform-and-ux-spec.md`](../../../../rules/standards/episode-platform-and-ux-spec.md) (every episode keeps a real-world Atlas geo-pin).

## 1. Problem & Root Cause

**What the user saw:** on a phone, the World Ocean View is a pile of overlapping discs, name tags and cluster orbs. Pins and their names are hard to read or tap. Examples from the screenshot:
- "Hammerhead" sits under "Pacific Coast";
- "Leatherback" sits under "Gulf & Florida";
- "Marine Iguana" sits under the Pacific Coast orb;
- "Mantis Shrimp" and "Cuttlefish" overlap.

**Measured** with `computeAtlasClusterLayout` at world view on the `20261204` build (`d66ec2e`). The 14 markers are 10 standalone pins plus 4 cluster orbs. A placed marker is about `110 × 66 px`: a 44 px disc (64 px for an orb) plus its name tag, centred on the point.

| Map size | Discs overlapping | Markers overlapping, counting name tags |
| :--- | :--- | :--- |
| `330 × 290` (phone, `375×812`) | **12 pairs** | **43 pairs** |
| `646 × 415` (side pane / narrow window) | 1 pair (Leatherback ↔ Gulf & Florida orb, 53 px < 54) | 12 pairs |
| `1162 × 480` (desktop) | 0 | 5 pairs |

The phone disc overlaps, in px between centres:
- Pin ↔ pin: Narwhal ↔ Leatherback 22, Cuttlefish ↔ Mantis Shrimp 20, Thresher ↔ Mantis Shrimp 35, Thresher ↔ Manta 40.
- Pin ↔ orb: Iguana ↔ Gulf & Florida orb 29, Iguana ↔ Pacific Coast orb 44, Leatherback ↔ Gulf & Florida orb 26, Leatherback ↔ Pacific Coast orb 45, Hammerhead ↔ Pacific Coast orb 37, Cuttlefish ↔ Ross Sea orb 37, Narwhal ↔ Gulf & Florida orb 45.
- Orb ↔ orb: Pacific Coast ↔ Gulf & Florida 28.

**Root cause:**
1. Clusters are **fixed geographic boxes** (`classifyAtlasCluster()`, `ts/atlasMap.ts`), chosen once for a desktop-sized map.
2. Pin size is fixed in **pixels**, but the distance between pins shrinks with the map. The phone map is about 3.5× narrower than desktop, so pins that are 70 px apart on desktop end up about 20 px apart.
3. Only the zoomed-in cluster view spreads crowded pins apart; the world view never does.
4. Name tags (about 110 px wide) take far more room than discs (44 px), and nothing checks them.

## 2. Proposed Fix & Files Touched

### Design Summary (Approach D — Two-Level Narrow-Map Hierarchy)

1. **Width Threshold (`NARROW_ATLAS_WIDTH_PX = 700`):**
   - For `view.width >= 700` (desktop / wide tablet), World View behaves identically to today: the 4 regional clusters (`peninsula_scotia`, `ross_sea`, `california_current`, `gulf_florida`) + 10 standalone pins.
   - For `view.width < 700` (narrow side-panes and phones down to `320 px` viewport / `~296 × 300` map), World View switches to **5 coarse macro-region orbs** (zero loose standalone pins on World View).
   - **Why 5 macro-regions:** On a `296 × 300` map, `availW ≈ 252 px` for the whole 360° globe (~0.7 px/deg). Keeping Galápagos (`-0.27° S, -91.44° W`) as a separate standalone pin places it `33 px` below North America (`dy = 33 px`), colliding with its orb and label. Grouping it into **Americas & Hawaii** leaves 5 well-separated orbs that clear both discs and labels even at `296 × 300`:

   | Macro-Region ID | Short Label (narrow) | Full Title | Members (27 total) | Sub-clusters when zoomed |
   | :--- | :--- | :--- | :--- | :--- |
   | `americas_hawaii` | `Americas & HI` | `Americas & Hawaii` | 11 (Pacific Coast 3, Gulf & Florida 3, Narwhal, Great White, Hawaii, Galápagos, + any future Americas pins) | `california_current`, `gulf_florida` orbs + remaining standalone pins |
   | `euro_africa` | `Euro-Africa` | `Europe & Africa` | 2 (Sicily / Mediterranean, Wild Coast / South Africa) | Direct pins (auto-spiderfied if `< minClearancePx`) |
   | `indo_pacific` | `Indo-Pacific` | `Indo-Pacific & Australia` | 4 (Maldives, Philippines, Great Barrier Reef, Spencer Gulf) | Direct pins (auto-spiderfied if `< minClearancePx`) |
   | `peninsula_scotia` | `Scotia Sea` | `Antarctic Peninsula & Scotia Sea` | 7 (existing cluster) | Direct pins (same as today) |
   | `ross_sea` | `Ross Sea` | `Ross Sea & McMurdo` | 3 (existing cluster) | Direct pins (same as today) |

   *(Note: `peninsula_scotia` and `ross_sea` reuse their existing IDs so they remain 1-step zooms at all widths.)*

2. **Zoom Hierarchy & Navigation (`ts/atlasMap.ts`, `ts/ui/controllers.ts`):**
   - `AtlasClusterId` expands to include `'americas_hawaii' | 'euro_africa' | 'indo_pacific'` alongside the 4 existing IDs.
   - Zooming into `americas_hawaii` shows its 2 regional sub-cluster orbs (`california_current`, `gulf_florida`) plus its standalone pins (`narwhal`, `white_shark`, `hawaii_...`, `galapagos_...`), with `parentClusterId: 'americas_hawaii'` on those 2 sub-clusters.
   - Clicking `← Back` (or `Esc` when zoomed in):
     - From a sub-cluster (`california_current` or `gulf_florida`) when `mapWidth < 700`: steps back to `americas_hawaii` (or World View if entered directly via `?atlas=california_current`? No — stepping back to `americas_hawaii` on narrow viewports or World View is consistent; specifically, if `parentClusterId` exists and `mapWidth < 700`, `← Back` returns to `parentClusterId`, and a second `← Back` returns to World View).
     - From any top-level macro-region (`americas_hawaii`, `euro_africa`, `indo_pacific`, `peninsula_scotia`, `ross_sea`): returns to World View (`activeClusterId = null`).
   - If the user resizes from `< 700` to `>= 700` while viewing `americas_hawaii`, `euro_africa`, or `indo_pacific`, the zoomed-in view remains valid and usable (all its members still render cleanly); `← Back` returns to World View.

3. **Compact Narrow-Screen Marker Sizing & Label Clearance (`styles.css`, `ts/atlasMap.ts`):**
   - At `@media (max-width: 700px)` (or `.atlas-map-wrap.is-narrow` driven by `cssW < 700` so narrow desktop side-panes get the exact same styling as phones):
     - `.atlas-cluster-orb`: `44 px × 44 px` (down from `64 px`), `.atlas-cluster-glyph`: `1.2rem`, `.atlas-cluster-count`: `20 px` badge.
     - `.atlas-cluster-label` & `.atlas-pin-label`: `0.62rem`, `padding: 1px 6px`, max label width `~72 px` on World View so all 5 macro-region orbs + labels clear each other with zero overlap at `296 × 300`, `330 × 300`, and `646 × 415`.
     - `.atlas-pin-disc`: `38 px × 38 px` (down from `44 px`) inside zoomed views on narrow maps, with `minClearancePx` adjusted cleanly for spiderfying.
   - `computeAtlasClusterLayout` also accepts/uses `view.width` so `World View` orb positions (`centerLat`, `centerLon`) and label text (`shortLabel` vs `narrowLabel`) are deterministic and testable in pure Node tests (`tests/simulation.test.ts`).

4. **Deep Linking & Routing (`ts/routing.ts`):**
   - Add `'americas_hawaii'`, `'euro_africa'`, `'indo_pacific'` to `VALID_ATLAS_CLUSTERS` in `ts/routing.ts` so `?atlas=americas_hawaii`, `?atlas=euro_africa`, `?atlas=indo_pacific` deep-link directly into those regions at any width, and Back/Forward + `Esc` work seamlessly.

### Files Touched
- `ts/atlasMap.ts` — expand `AtlasClusterId`, add macro-region definitions (`americas_hawaii`, `euro_africa`, `indo_pacific`), `NARROW_ATLAS_WIDTH_PX = 700`, width-aware World View & Level-2 sub-cluster layout in `computeAtlasClusterLayout`.
- `ts/routing.ts` — add new IDs to `VALID_ATLAS_CLUSTERS`.
- `ts/ui/controllers.ts` — handle `.is-narrow` class on `atlasMapWrap`, narrow labels, step-up `← Back` navigation (`parentClusterId`), and resize regrouping without losing zoomed region/preview/history.
- `styles.css` — compact orb, disc, and label sizing under `.atlas-map-wrap.is-narrow` / `@media (max-width: 700px)`.
- `tests/simulation.test.ts` — extend World-View clearance tests to `296×300` (320 px phone), `330×300` (375 px phone), `646×415` (side-pane), and `1162×480` (desktop), asserting **zero disc AND name-tag bounding-box overlaps**.
- `tests/routing.test.ts` (if applicable) — verify `?atlas=americas_hawaii` / `euro_africa` / `indo_pacific` round-trip.
- `REQUIREMENTS.md` — document the narrow-viewport two-level Atlas hierarchy.

## 3. Track Checklists

### Track A — UI, Routing & State Edge Cases
- [x] **Omitted vs. Explicit Inputs (Tri-State):** `?atlas=` omitted opens the World View. Every existing id (`peninsula_scotia`, `ross_sea`, `california_current`, `gulf_florida`) keeps opening the same region at every width, and the 3 new macro-region ids (`americas_hawaii`, `euro_africa`, `indo_pacific`) also deep-link cleanly at any width.
- [x] **Idempotency & Re-Entry:** resizing (rotating the phone, dragging a side pane across 700 px) regroups without losing the zoomed-in region, the open preview card, or focus.
- [x] **History & Focus Hygiene:** regrouping on resize never pushes history entries. Focus leaves markers that disappear into a group.

### Track B — Visual, Simulation & Standards Retrofit
- [x] **Applicable `rules/standards/*.md` invariants:** every episode keeps its real geo-pin coordinates. Grouping and labels change only how pins are shown.
- [x] **Factual claims & telemetry:** group names are plain geography (`Americas & Hawaii`, `Europe & Africa`, `Indo-Pacific & Australia`, `Antarctic Peninsula & Scotia Sea`, `Ross Sea & McMurdo`). Every name matches all of its members.

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | Pass (310/310) | 2026-12-04 | World-view disc + name-tag clearance asserted at `296×300`, `330×300`, `646×415`, and `1180×560`, plus macro-region zoom & routing tests |
| Live browser check (`1280×800`, `390×844`, `320×568`; routing/`Esc`/Back) | Pass | 2026-12-04 | Zero console/page errors; zero overlaps on `390×844` World View & `320×568` `americas_hawaii`; drill-down & `← Americas & HI` / `Esc` verified |
| Local checkpoint commit (`fix(atlas-mobile-world-view): implemented`) | `7e3b71f` | 2026-12-04 | Clean git tree before review |
| `/grill-this <base-branch>` (plus `/audit-me` if UX/visuals changed significantly) | Pass (0 Must-Fix remaining) | 2026-12-04 | Reviewed `7e3b71f` against `20261204` (`46ce694`): synced `REQUIREMENTS.md` §Atlas, updated World-View hint copy, and added zoomed pairwise disc-clearance assertions |

## 5. Decision Log
- **2026-12-04 (Threshold):** `< 700 px` map width (`NARROW_ATLAS_WIDTH_PX = 700`), covering both phones and narrow side-panes where desktop markers already collide.
- **2026-12-04 (Clearance):** Both discs and name tags must clear each other on World View (compact narrow orbs/labels rather than hiding names until tap).
- **2026-12-04 (Americas grouping):** Folded Galápagos into `americas_hawaii` (instead of keeping it standalone on World View) because at `296 × 300` (320 px phone) it sits only `33 px` below North America and collides with its orb/label.
- **2026-12-04 (Deep links & Scope):** Macro-region IDs (`americas_hawaii`, `euro_africa`, `indo_pacific`) are deep-linkable via `?atlas=<id>`; `320 px` phone (`~296 × 300` map) is explicitly in scope.
