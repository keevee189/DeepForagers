# Fix Spec: Pacific Coast Atlas Cluster (`atlas-pacific-coast-cluster`)

> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` with `Status: Exploring`. Do not modify production code until signed off (*"Fix spec approved"*). Keep in `plans/fixes/<id>/` after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixes/shipped/<id>/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | **Approved** | 2026-12-04 | User: "should these standalone pins be clustered into the big pin based around california" → "Draft the fix spec" → "Fix spec approved" (open questions 1–3 accepted as recommended: name "Pacific Coast of North America" / "Pacific Coast", episodes join the cluster, orb label checked at 390×844 with fallback "Pacific") |
| Implemented | **Implemented** | 2026-12-04 | Commits `8da26c0` (implemented) + `6f31da0` (review fixes), local, not pushed |
| Archived | **Done** | 2026-12-04 | User: *"Verified, archive the fix"*. Moved `plans/fixes/atlas-pacific-coast-cluster/` → `plans/fixes/shipped/atlas-pacific-coast-cluster/` on branch `20261204-atlas-pacific-coast-cluster` (after review fixes `6f31da0`), then merged into day branch `20261204` (merge `d7f84ef`; clean build 304/304) |

- **Track:** `Both`. Track A because `?atlas=california_current` deep links and cluster zoom state must keep working. Track B because this is a visual layout change, plus new on-screen geographic labels.
- **Governing standards (if Track B):** [`episode-platform-and-ux-spec.md`](../../../../rules/standards/episode-platform-and-ux-spec.md) (real-world Atlas geo-pin for every episode). No episode renderer, X-Ray, callout, pacing, replay, dimensional-rendering or soundscape code is touched.
- **Branch (at implementation):** `20261204-atlas-pacific-coast-cluster`, cut from day branch `20261204` (or the current day branch when built).

## 1. Problem & Root Cause

**What the user saw:** on the World Ocean View, the Episode 21 octopus pin (Puget Sound) seemed to be missing. It appeared only in the "All" list. On a wide screen it shows just above the "California" cluster orb. In a narrower window it is hidden under the orb, and so is Episode 22's Humboldt squid pin (Santa Rosalía).

**Measured** (`computeAtlasClusterLayout`, world view, on the merged `20261204` build): pin discs are `44 px` (`styles.css:5067`) and cluster orbs `64 px` (`styles.css:5150`), so a pin and an orb collide when their centres are `< 54 px` apart.

| Map size | Coast collisions today |
| :--- | :--- |
| `1180 × 560` (desktop) | octopus ↔ California orb **48 px**; Humboldt ↔ California orb **42 px** |
| `646 × 415` (narrow window / side pane) | octopus ↔ orb **30 px**; Humboldt ↔ orb **26 px**; octopus ↔ Humboldt 40 px; Humboldt ↔ Gulf & Florida orb 42 px; California orb ↔ Gulf orb 62 px (`< 64`) |
| `345 × 300` (phone, `390×844`) | 20 collisions across the whole map (see §5): the phone map is crowded everywhere, not only on the coast |

**Root cause:**
1. `classifyAtlasCluster()` (`ts/atlasMap.ts:255`) puts only `30–40° N, 126–116° W` into `california_current`, which today holds the Monterey Barreleye and the Santa Barbara Blue Whale.
2. Puget Sound (`47.6° N, 122.5° W`) and Santa Rosalía (`27.3° N, 112.2° W`) fall outside that box, so both became standalone pins.
3. The orb sits deliberately offshore at `37.0° N, 129.0° W` (`ts/atlasMap.ts:227`, to clear the Gulf of Mexico pin), which places a 64 px badge right between the two new pins.
4. Episode 21's DESIGN.md (Q5) assumed "nearest pin is Monterey, ~11° south, no crowding". It measured from the Monterey *pin*, not the cluster *orb*, and ignored orb size.
5. The atlas tests count standalone pins (`tests/simulation.test.ts` ~5546) but never check that markers don't overlap, so nothing caught it.

## 2. Proposed Fix & Files Touched

**Idea:** grow the California cluster into one **Pacific Coast of North America** cluster: one coast, four stories, from the octopus den in the Salish Sea to the Humboldt squid in the Gulf of California. This removes the overlap structurally, with no collision-avoidance code.

**Geography check (why the cluster is renamed):** neither new site is part of the California Current. The Gulf of California is a separate, almost enclosed sea, and Puget Sound is an inland sea next to the open coast. Keeping the "California Current" title would be a geography error, so only the *labels* change; the internal id stays `california_current` (see Track A).

### Changes
1. **`ts/atlasMap.ts` — `classifyAtlasCluster()`:** widen the coast box from `30–40° N, 126–116° W` to **`22–50° N, 132–105° W`**.
   - It still excludes Hawaii (hammerhead, `157.8° W`), the Gulf of Mexico cluster (`98–76° W`), the Galápagos (`0.3° S`) and Atlantic Canada.
   - Its only new members are Puget Sound and Santa Rosalía.
2. **`ts/atlasMap.ts` — `ATLAS_CLUSTERS.california_current`** (labels and placement only):

   | Field | Today | Proposed |
   | :--- | :--- | :--- |
   | `title` | `California Current` | `Pacific Coast of North America` |
   | `shortLabel` | `California` | `Pacific Coast` |
   | `subtitle` | `Monterey Canyon & the Channel Islands upwelling` | `Salish Sea, Monterey Canyon & the Gulf of California` |
   | `centerLat`, `centerLon` (orb) | `37.0, −129.0` | **`40.0, −134.0`** (still offshore, a little further north-west) |
   | `zoomLat`, `zoomLon` | `35.4, −121.0` | **`37.5, −118.0`** |
   | `targetZoom` | `5.0` | **`4.0`** |
3. **`ts/atlasMap.ts` — regional sea labels** for this cluster (*revised after review, 2026-12-04*): `PACIFIC OCEAN (33.0, −128.5)`, `UNITED STATES (40.5, −111.5, Utah)` and `MEXICO (25.5, −100.5, Coahuila / Nuevo León)`.
   - The first plan (state and gulf names) could not be placed truthfully: each pin's ~110 × 66 px disc + pill sits on its own state or sea, so `WASHINGTON` ended up over Idaho/Montana, `CALIFORNIA` over Nevada and `GULF OF CALIFORNIA` in the open Pacific. Country and ocean names fit inside their real areas, clear of the pins at every width (tested). The Salish Sea and the Gulf of California are named in the cluster subtitle.
4. **Narrow maps zoom in further (*added after review*):** new optional `AtlasClusterDef.compactBelowWidth` and pure `regionalZoomForWidth(def, mapWidth)` in `ts/atlasMap.ts`.
   - Below `646 px` map width the coast cluster's zoom grows to `4.0 × 646 / width` (capped at `2×`, so about `7.8` on a phone).
   - Without it, at `≤ 560 px` all four pins fell into one spiderfy group, so the octopus was drawn off central California.
   - `ts/ui/controllers.ts`: `zoomToCluster()` uses it, and `syncLayout()` re-applies it when the map is resized while zoomed in.
   - The other three clusters don't set the field, so they are unchanged.
5. **Tests (`tests/simulation.test.ts`):**
   - Update the counts:
     - world-view standalone markers `12 → 10` (message lists the remaining pins);
     - the coast cluster's regional pins `2 → 4` (~5593);
     - the "2-pin California Current" comments (~5678, ~5719).
   - Keep test ~4878 (Blue Whale + Barreleye share the cluster).
   - Add classifier asserts: Puget Sound and Santa Rosalía → `california_current`; Hawaii hammerhead and Galápagos iguana → `null`.
   - **New invariant (the missing guard):** at world view, for map sizes `1180×560` and `646×415`:
     - no standalone pin centre within `54 px` of any cluster orb centre;
     - no two orbs within `64 px`.
     - Pin ↔ pin clearance is asserted at `1180×560` only (the pre-existing Cuttlefish ↔ Mantis Shrimp overlap, 42 px at 646, is out of scope; see §5).
   - **Regional fit (*strengthened after review*):** using the real placed (spiderfied) layout at `regionalZoomForWidth`, for six map widths from `1180` down to `330`:
     - all 4 coast pins stay inside the map with a `30 px` margin;
     - the octopus, Barreleye and Humboldt pins stay in their real north-to-south order;
     - the octopus and Humboldt pins move at most `30 px` from their true spot.
   - **Labels:** at five map sizes, all three labels sit on the map and clear of every pin.
6. **`REQUIREMENTS.md`:**
   - the Atlas cluster description, plus the Ep 21 and Ep 22 catalog lines ("standalone pin" → "Pacific Coast of North America cluster");
   - the Blue Whale / Barreleye lines if they name the "California Current cluster".
7. **Cross-references (one line each, no other edits):** a Decision Log line in the archived `plans/episodes/shipped/episode-21-giant-pacific-octopus/DESIGN.md`, reopening Q5 ("standalone pin") with a link to this fix. Add the same line to Episode 22's DESIGN.md if it records a standalone-pin decision.

**Simulated result** (orb at `40, −134`, both pins moved into the cluster):

| Map size | Coast collisions after |
| :--- | :--- |
| `1180 × 560` | **none** |
| `646 × 415` | **none** (also clears today's California ↔ Gulf orb overlap) |
| `345 × 300` | still crowded: Hammerhead, Iguana and Leatherback sit near the orb, and the rest of the map is crowded too (§5) |

**Regional view check** (centre `37.5, −118`, zoom `4.0`):
- `1180×560`: octopus `(624,157)`, Monterey `(544,290)`, Humboldt `(590,415)`;
- `345×300`: `(183,112)`, `(158,153)`, `(172,192)`;
- all inside the map. Barreleye and Blue Whale keep using the existing auto-spiderfy.

**Not changed:** pin coordinates, episode content, routing ids, the other three clusters, and pin/orb sizes.

```mermaid
stateDiagram-v2
    [*] --> WorldView
    WorldView --> CoastCluster: click "Pacific Coast" orb / ?atlas=california_current
    CoastCluster --> PinCard: click octopus · Monterey · Santa Barbara · Humboldt pin
    PinCard --> Episode: Watch Story
    CoastCluster --> WorldView: Back / Esc / ↺
    Episode --> CoastCluster: Esc (returns to the Atlas view it came from)
```

## 3. Track Checklists

### Track A — UI, Routing & State Edge Cases
- [x] **Omitted vs. Explicit Inputs (Tri-State):** `?atlas=` omitted still opens World View. `?atlas=california_current` still opens the (renamed) coast cluster. The id is **kept** (`VALID_ATLAS_CLUSTERS`, `ts/routing.ts:83`; `tests/routing.test.ts:22`), so existing links and history entries keep working.
- [x] **Idempotency & Re-Entry:** clicking the coast orb while already zoomed into it, or hitting Back/Forward onto `?atlas=california_current`, keeps the current regional view without re-animating from World View.
- [x] **History & Focus Hygiene:** the zoom in and out of the bigger cluster pushes the same single history entry as today, and focus moves out of the hidden world-view orb.

### Track B — Visual, Simulation & Standards Retrofit
- [x] **Applicable `rules/standards/*.md` invariants:** platform & UX spec "real-world Atlas geo-pin": every episode keeps its real coordinates; only grouping and labels change. No other standard is touched.
- [x] **Factual claims & telemetry:** the new labels are plain geography with no science claims. Do **not** describe Puget Sound or the Gulf of California as "California Current" anywhere on screen.

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | **Pass 304/304** (after review fixes; 303/303 at 8da26c0) | 2026-12-04 | Includes the 3 new tests: whole-coast classifier, world-view pin↔orb/orb↔orb clearance (1180×560, 646×415), regional fit (1180×560, 345×300) |
| Live browser check (`1280×800` & `390×844`; routing/`Esc`/Back if Track A) | **Pass** | 2026-12-04 | 1280: world view has no coast overlaps, "Pacific Coast" orb; regional view shows all 4 pins + WASHINGTON / CALIFORNIA / GULF OF CALIFORNIA / PACIFIC OCEAN labels clear of pins. ~700 px: no coast overlaps. 390×844: the regional view at 8da26c0 was **not** good (the audit found that the pins fanned out and the octopus was drawn off central California); after the review fixes it is good: true coast order, all labels clear. The world view is still crowded elsewhere (out of scope, §5). `?atlas=california_current` deep link, `Esc` → World, Back → cluster OK. Fix build (port 8124): zero console errors, SW active. A stale older server on 8123 logs a SW script-fetch error unrelated to this change. Real DOM at 639×412 also shows the pre-existing Leatherback ↔ Gulf orb 53 px (< 54) and Cuttlefish ↔ Mantis 42 px, both folded into the §5 phone follow-up. | Also a ~700 px wide window. `?atlas=california_current` deep link, Back/Forward, `Esc`, all 4 coast pins reachable. Service worker: reload twice after a rebuild |
| Local checkpoint commit (`fix(atlas-pacific-coast-cluster): implemented`) | | | Clean git tree before review |
| `/grill-this <base-branch>` (plus `/audit-me` if UX/visuals changed significantly) | **Changes requested → resolved** | 2026-12-04 | Reviewed commit `8da26c0` against `20261204` (`/grill-this 20261204` + `/audit-me … http://localhost:8124/?atlas=california_current`). Must-Fix M1: the phone regional view scrambled the coast → width-aware regional zoom. M2: the fit test used raw projections → now uses the placed layout and checks the real order. Should-fix S1: labels in the wrong states/sea → ocean + country labels. All resolved in the review-fix commit; 304/304; live check at 1280×800 and 375×812, no console errors. Deferred: world-view Leatherback ↔ Gulf orb 53 px at a 639 px map and the phone world-map crowding (§5); the coast box stops at 50° N (a future northern BC site would need the box widened). |

## 5. Open Questions & Out of Scope

**Open questions (answer before "Fix spec approved"):**
1. **Name.** "Pacific Coast of North America" / short "Pacific Coast" (recommended). The alternative "Northeast Pacific" is accurate but reads less well. "West Coast" is US-centric (Santa Rosalía is in Mexico).
2. **Visibility trade-off.** Episodes 21 and 22 lose their own world-map pins and are found inside the coast cluster (one more click), as the Barreleye and Blue Whale already are. OK?
3. **Orb label.** Does "Pacific Coast" fit the orb label at `390×844` next to "Gulf & Florida"? To be checked in the live view, with fallback short label "Pacific".

**Out of scope (separate follow-ups):**
- **Phone world map crowding.** At a `345 × 300` map, 20 marker pairs collide, among them Narwhal ↔ Leatherback (24 px), Cuttlefish ↔ Mantis Shrimp (22 px) and Ross Sea orb ↔ Cuttlefish (27 px), plus Gulf & Florida with Iguana and Leatherback.
  - This fix does not solve that, and no single cluster merge can.
  - Candidates for a later fix: phones open the "All" list by default, cluster by on-screen distance, or smaller discs below 768 px.
- **Cuttlefish ↔ Mantis Shrimp** at mid widths (42 px at `646×415`, just under 44): pre-existing, fold into the phone follow-up.
