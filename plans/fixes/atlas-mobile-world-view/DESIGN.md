# Fix Spec: Redo the Atlas World View for Phones (`atlas-mobile-world-view`)

> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` with `Status: Exploring`. Do not modify production code until signed off (*"Fix spec approved"*). Keep in `plans/fixes/<id>/` after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixed/<id>/`).

> **Logged 2026-12-04 for the future.** Ideation only. Picks up the follow-up deferred by [`atlas-pacific-coast-cluster`](../../fixed/atlas-pacific-coast-cluster/DESIGN.md) §5.

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Exploring | 2026-12-04 | User (with a phone screenshot of the World Ocean View): *"can you add an issue for future for me. It should be of "fix" type. we need to redo the mobile map view. I have a feeling we should build groupings based on both how proximal the pins are to each other and viewport width :)"* |
| Idea refined | Exploring | 2026-12-04 | User: *"we can go on continent by continent basis grouping on mobile if we want an easy cop out"* · *"Or ocean by ocean"* → compared with the real pin locations; continents chosen as the leading option (D, §2). User: *"Add it"* |
| Implemented | Pending | | Commit (`fix(atlas-mobile-world-view): implemented`): |
| Archived | Pending | | |

- **Track:** `Both`. Track A because cluster deep links (`?atlas=<id>`), Back/Forward and `Esc` must keep working. Track B because this is a visual layout change.
- **Governing standards (if Track B):** [`episode-platform-and-ux-spec.md`](../../../rules/standards/episode-platform-and-ux-spec.md) (every episode keeps a real-world Atlas geo-pin).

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

## 2. Proposed Fix & Files Touched *(direction only, to be designed)*

**User's idea:** build the groups from **both** how close pins are to each other **and** the viewport width.

**First-principles note:** these are really one quantity. A pin's on-screen distance is its distance in degrees × a map scale that grows with the width. So "group pins closer than *N* px on screen" already depends on the width: the same two pins group on a phone and stay apart on desktop. The real design questions are:
1. **What counts as "too close":** disc only (54 px) or disc plus name tag (about 110 × 66 px)? The phone numbers above show that name tags matter most.
2. **What the groups are called:** a group made on the fly has no curated title (today: "Pacific Coast", "Gulf & Florida").
3. **Keeping it stable:** dragging the window a few px should not reshuffle the groups.

**Candidate approaches (to compare in Stage 1):**
- **A. Grouping by on-screen distance (fully on the fly).** Greedily merge markers whose name-tag boxes overlap at the current map size, then name each group from its members' regions. It adapts to any width, but titles and deep links get hard to keep stable.
- **B. A fixed tree of groups, chosen by width** *(leaning)*. Hand-name groups at two or three levels, for example "Pacific Coast" → "Eastern Pacific" (adding Hammerhead, Iguana), or "Indo-Pacific reefs" (Cuttlefish, Mantis Shrimp, Manta, Thresher). At each width, use the finest level whose markers don't collide. Names stay curated, existing `?atlas=` ids keep working, and the layout can be tested at fixed widths.
- **D. Continents as the phone's top level, today's clusters as the second level** *(leading; see "Continents vs. oceans" below)*. On narrow maps the world view shows one group per continent. Zooming into a continent shows its pins, or today's sub-clusters (Pacific Coast, Gulf & Florida) where it is still crowded. This is B with continents as the coarsest level.
- **C. Phone fallback.** Below about 480 px, open the "All" list by default, or use smaller discs with names only on hover or tap. This is the cheapest, but the map loses its value on phones.

**Continents vs. oceans** (user's two candidates, checked against all 27 pin locations on 2026-12-04):
- **Ocean by ocean doesn't work on this map.**
  - The Atlas uses Equal Earth centred on 0° longitude, so the two biggest groups are cut in two by the map's left and right edges.
  - The **Pacific** (8 stories) has Hawaii and the American coast on the far left and the Philippines and the Great Barrier Reef on the far right. One "Pacific" orb has no sensible place, and zooming into it means showing the whole map width, which is the crowded world view again.
  - The **Southern Ocean** (10 stories) has the same flaw: the Antarctic Peninsula (60° W) and the Ross Sea (166° E) sit at opposite ends. That is why it is already two clusters.
  - Ocean borders are also unclear where the pins sit, so labels would have to settle debatable calls:
    - Spencer Gulf: Indian Ocean (IHO) or Southern Ocean (Australian usage)?
    - The Mediterranean counts as part of the Atlantic.
    - Baffin Bay is borderline Arctic.
- **Continent by continent works:** each group is a compact area that can be zoomed into, which is what clears the phone. The draft grouping:

  | Phone group | Stories |
  | :--- | :--- |
  | North America (Pacific Coast, Gulf & Florida, Nova Scotia, Nunavut narwhal, + Hawaii) | 10 |
  | Antarctic Peninsula & Scotia Sea | 7 |
  | Ross Sea | 3 |
  | Asia (Maldives, Philippines) | 2 |
  | Australia (Spencer Gulf, Lizard Island) | 2 |
  | South America (Galápagos) | 1 |
  | Europe (Sicily) | 1 |
  | Africa (Wild Coast) | 1 |

  - That is 8 markers against a phone capacity of about 5–7. A 330 × 290 map is about 96,000 px², roughly 70 % of which is the map shape. One marker with its name tag needs about 7,000 px², and real pins bunch together.
  - To get under the cap, show the single-story regions as plain pins, or merge "Europe & Africa".
- **Watch-outs:**
  - Hawaii is on no continent, so the label must say so (for example "North America & Hawaii").
  - North America (10 stories) needs the existing sub-clusters as a second level when zoomed in.
  - Name each group by its coasts or seas ("Coasts of Australia"), so the app still reads as an ocean atlas, and check every name against its members (Track B).

**Likely files:**
- `ts/atlasMap.ts`: the classifier and layout, and possibly a group tree;
- `ts/ui/controllers.ts`: world-view markers, orb labels, the resize hook (the pattern `regionalZoomForWidth` already uses);
- `ts/routing.ts`: if new group ids become deep-linkable;
- `styles.css`: the phone marker size;
- `tests/simulation.test.ts`: the world-view clearance test (`never hides a standalone pin or cluster orb…`), extended to phone sizes and to name tags;
- `REQUIREMENTS.md`.

## 3. Track Checklists

### Track A — UI, Routing & State Edge Cases
- [ ] **Omitted vs. Explicit Inputs (Tri-State):** `?atlas=` omitted opens the World View. Every existing id (`peninsula_scotia`, `ross_sea`, `california_current`, `gulf_florida`) keeps opening the same region at every width, even if the world view groups differently.
- [ ] **Idempotency & Re-Entry:** resizing (rotating the phone, dragging a side pane) regroups without losing the zoomed-in region, the open preview card, or focus.
- [ ] **History & Focus Hygiene:** regrouping on resize never pushes history entries. Focus leaves markers that disappear into a group.

### Track B — Visual, Simulation & Standards Retrofit
- [ ] **Applicable `rules/standards/*.md` invariants:** every episode keeps its real geo-pin coordinates. Grouping and labels change only how pins are shown.
- [ ] **Factual claims & telemetry:** group names are plain geography. Check each name against its members, as the Pacific Coast fix did (never call a place part of a region it isn't).

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | World-view clearance asserted at `330×290`, `646×415` and desktop, counting name tags |
| Live browser check (`1280×800` & `390×844`; routing/`Esc`/Back if Track A) | | | Plus a resize sweep from desktop down to phone width while zoomed in and while zoomed out |
| Local checkpoint commit (`fix(atlas-mobile-world-view): implemented`) | | | Clean git tree before review |
| `/grill-this <base-branch>` (plus `/audit-me` if UX/visuals changed significantly) | | | Must-fix items resolved? |

## 5. Open Questions
1. **Approach:** D (continents on top, today's clusters below) is leading. Still open: the width at which the phone level takes over; and whether single-story regions show as plain pins or regions merge ("Europe & Africa") to stay within about 5–7 markers.
2. **What collides:** must name tags clear each other too, or only discs, with names shown on tap?
3. **Group ids:** should new width-only groups be deep-linkable, or only the four existing regions?
4. **Smallest width supported:** is a 320 px wide phone in scope?
