# Feature Spec: Interactive Depth-Column Explorer (`depth-column-explorer`)

> **How to use:** Copy to `plans/features/<id>/DESIGN.md` with `Status: Exploring`. *"Spec approved"* moves `Fix Spec` to `Implementation Ready` and commits the spec locally (`spec(<id>): approved`), then stops. Do not modify production code until *"Start implementation"* (Phase 2a). Keep in the active folder after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/features/shipped/<id>/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implemented | 2026-12-19 | *"spec approved"* — ready for Phase 2a |
| 2a — Build & Polish | Approved | 2026-12-22 | *"love it. 2a approved"* — branch `20261221-depth-column-explorer` |
| 2b — Checkpoint & Review | PASS | 2026-12-22 | Commit `feat(depth-column-explorer): implemented` |
| Archived | Done | 2026-12-22 | *"Verified, archive it"* |

- **Track:** `Track A — UI / Layout / Data / Input Parity` *(Track B: `N/A — no simulation, physics, canvas creature rendering, or narration changes`)*
- **Visual Mockups:**
  - Laptop (`16:9` single-screen desktop): [`mockup-laptop.jpg`](./mockup-laptop.jpg)
  - Tablet (`iPad 11"` portrait): [`mockup-ipad-portrait.jpg`](./mockup-ipad-portrait.jpg)
  - *(Note: The real build keeps DeepForagers' existing top header without the decorative bell/`v1.4` badge from the iPad render, and aligns same-depth icons into neat horizontal alphabetical rows on both laptop and tablet.)*
- **Decision Log:**
  - `2026-12-19` · Ideation · Segmented toggle in `.atlas-toolbar-right` becomes **`Episodes:` `Atlas | Depth | Index`** (moving catch-all list last and renaming `"All"` → `"Index"`); on narrow mobile (`390px`), replace the `"Episodes:"` text label with an **Episodes icon** so the row fits cleanly · Rejected: keeping `"All"` in the middle slot (ambiguous alongside two spatial views) · Clear three-way mental model (**Where** · **How Deep** · **Index**).
  - `2026-12-19` · Ideation · **Non-linear ocean cross-section** framed symmetrically by two slim slivers: **`+50 m → 0 m`** (Sky / Surface, wavy waterline, Cape Gannet perched above `0 m`) → **Sunlight Zone (`0–200 m`)** → **Twilight Zone (`200–1,000 m`)** → **Midnight Zone (`1,000–3,000 m`)** → **`3,000 m+`** bottom teaser sliver below a subtle `≈` scale-break line (ready to expand into a 4th Hadal/Trench zone later when episodes like Mariana Trench ship) · Rejected: linear `0–2,400 m` scale (crushes half the catalog into the top 3%); logarithmic scale (harder for kids to intuit visually).
  - `2026-12-19` · Ideation · **Single-screen viewport-height layout** on desktop (no vertical scroll — museum-poster feel), with an automatic **`min-height` scroll fallback** only on short windows or narrow mobile phones so icons never overlap or shrink below tappable size · Rejected: always-scrolling 1,500 px column (loses the "take it all in at one glance" impact).
  - `2026-12-19` · Ideation · **Pictorial icon-only markers** (no text labels underneath at rest) with **continuously darkening blue → indigo → abyssal black gradient**, **variable vertical spacing** proportional to depth difference within each zone, **horizontal rows sorted alphabetically** when items share a depth band (no longitude sorting), and **distinct ring/size styling** for the **8 Foraging Heroes** vs. **24 Deep-Sea Stories** matching the Atlas map markers · Rejected: card-list rows inside zones (feels redundant with `Index`).
  - `2026-12-19` · Ideation · **Left-side depth ruler / water-level marker** with ticks (`+50 m`, `0 m`, `200 m`, `1,000 m`, `3,000 m+`), faint horizontal dashed zone dividers, and a **sliding glowing cyan depth cursor pill** tracking hover/focus/active depth.
  - `2026-12-19` · Ideation · **Hero Divers anchored at deepest operating/foraging depth** (sleep dives stay secondary), with their hover/tap **vertical cyan dive-range tether** spanning straight up to `0 m`.
  - `2026-12-19` · Ideation · **Input-aware interactions (`pointerType`)**: **mouse/trackpad** → hover opens `#atlas-preview-card` + dive-range tether, click launches immediately; **touchscreen** → first tap opens `#atlas-preview-card` (with **`Launch →`** button) + tether, second tap or `Launch →` starts the episode; **keyboard** → `Tab` focus previews, `Enter`/`Space` launches. Existing Atlas search & filter chips stay live and **dim non-matching icons in place**.
  - `2026-12-19` · Ideation · Add a small structured **`depthRangeM`** field (`minDepthM` / `maxDepthM`, using negative values for sky height like `-30` for Cape Gannet) instead of regex-parsing free-text `depthLabel` strings · Rejected: runtime regex parsing of strings like `'+30 m sky → 12 m sea'` or `'0–40 m • Aerial'` (brittle).
  - `2026-12-20` · Spec Patch · Add **dynamic overflow clustering** for dense depth hotspots (initial 5-band viewport weights ~Sky `7%`, Sunlight `43%`, Twilight `26%`, Midnight `18%`, `3,000 m+` `6%`, tunable in 2a): buckets render as individual icons when they fit cleanly (`≥ 36px` targets), and collapse into a **Depth Cluster badge** only when overflowing; clicking opens a spacious multi-row icon grid overlay (`Esc`/outside-click closes and restores focus). Under search/filter, clusters dim at `0` matches, highlight at `≥ 1` match, and show **only matching entries** when opened (matching Atlas). Also fix `ts/atlas.ts` → `ts/ui/controllers/expeditionAtlas.ts`, confirm `Depth` stays a global view with no v1 URL param, and add Section 4 Verification table. *(User: "1. dynmic overflow clustering : yes i love it / 2. yes / 3. yes -> should work very similar to atlas. The group gets highlighted if it has at least one entry and when the group is selected only the entries matching the search will be shown.")*
  - `2026-12-22` · Phase 2a (Claude) · **Depth numbers follow the app, not this spec's examples:** heroes use the deepest dive in their own `modeLabels.deep` (Sperm Whale `2,150 m`, not `2,200 m`; Leatherback `1,200 m`, not its `1,280 m` record), guarded by a test · Why: the preview card and the dive itself already show these numbers.
  - `2026-12-22` · Phase 2a (Claude) · `DepthRangeM` gets an optional **`cursorLabel`** for the two episodes that deliberately show no bare depth: Octopus (`Shallow den`) and Giant Larvacean (`Canyon floor`) · Why: a made-up `12 m` / `1,001 m` on the ruler would break their approved wording.
  - `2026-12-22` · Phase 2a (Claude) · An entry that starts in the sky (Cape Gannet) is **anchored at its sky height**, with the tether running down to `12 m` · Why: Section 2 asks for it "perched above `0 m`", which the general "anchor at the deepest point" rule would contradict.
  - `2026-12-22` · Phase 2a (Claude) · Band heights tuned to Sky `9%` / Sunlight `31%` / Twilight `26%` / Midnight `28%` / `3,000 m+` `6%` · Why: the sky strip must fit one marker, and Midnight must fit three rows on a 720 px tall window, so `1,800 m` and `2,992 m` never share one.
  - `2026-12-22` · Phase 2a (Claude) · A row that is too wide first splits into two rows when its zone has room (tablet and desktop); otherwise it becomes a Depth Cluster · Why: an iPad has room for every icon. Phones still group the crowded shallows.
  - `2026-12-22` · Phase 2a (Claude) · On phones the zone names run vertically up the ruler, and an open group's preview card sits below the group · Why: there they do not cover icons.
  - `2026-12-22` · Phase 2a (Claude) · In Depth view the intro sentence, the "World Ocean View" row and the Spotlight carousel are hidden · Why: the column must fill one screen without scrolling. The preview card keeps its existing `Launch Dive →` / `Watch Story →` button text.
  - `2026-12-22` · Phase 2a (Claude) · New code lives in `ts/ui/depthColumn.ts` and `styles/10-depth-column.css` · Why: `expeditionAtlas.ts` and `07-atlas.css` are close to the 1,600-line file limit. `DepthRangeM` is declared in `ts/types.ts` because the catalog files may import only from there.
  - `2026-12-22` · Phase 2a polish (Vijay) · **`Episodes:` moves left of the highlights button, which now reads `✦ Highlights`** · Why: the label then covers both controls, and the two pills already keep them apart. The feature keeps the name "Episode Highlights" in its tooltip, `aria-label`, Quick Tour and docs.
  - `2026-12-22` · Phase 2a polish (Vijay) · **The toggle highlight slides between `Atlas`, `Depth` and `Index`** and the new view slides in from the same side (`280 ms`) · Why: *"it would be nice if we have an animation of actually moving the pill"*. Instant under `prefers-reduced-motion`. The three buttons are now equal width. The phone row is tighter so it stays on one line, and the stack icon is dropped at `≤ 380px`.
  - `2026-12-22` · Phase 2a polish (Vijay) · **Depth uses exactly the map's box, and the intro, title row and carousel stay visible** · Replaces the earlier Phase 2a entry that hid them, and Section 2's non-scrolling full-window column · Why: *"it is not the same height as the atlas"*, *"the buttons have all moved around"*. The page scrolls as much as it does in Atlas. Phones keep a taller `620px` column that grows downward, because at the map's `300px` 30 of 32 icons would fold into groups.
  - `2026-12-22` · Phase 2a polish (Claude) · When one row is too wide but its zone has room overall, the zone's icons are shared evenly across its rows · Why: at the map's height an iPad would otherwise fold 13 stories into one group.
  - `2026-12-22` · Phase 2a polish (Vijay) · Removed the white line under the column · Why: the ocean gradient repeated under the bottom border, showing its pale sky color.
  - `2026-12-22` · Phase 2a polish (Vijay: *"yes please"*) · **Arrow keys move between icons**, as on the map: `←` `→` along a row (no wrapping), `↑` `↓` to the nearest icon in the next row, `Enter` launches or opens a group · Why: Depth shares the map's box, so dead arrow keys would feel broken, and `Tab` alone takes about 30 presses to reach the deepest heroes. Row-based `nextDepthTarget` instead of the map's `findNextAtlasTarget`, whose cone search can jump diagonally. As on the map, `↑` `↓` no longer scroll the page there.
  - `2026-12-22` · Phase 2a polish (Vijay) · **The dive-range tether is now a dotted line with the range written at its top** (`0–2,150 m` at the waterline, `600–800 m` for animals that never surface) · Replaces the solid glowing tether · Why: *"it looked like a funny artifact"*; a dotted path with a label explains itself. Labels near the surface sit in the sky strip, clear of the top row. No line or label when it would hide behind its own icon (very shallow stories). The label hides if the card leaves it no room (mostly phones; the card shows the same range). Giant Larvacean uses its approved `~100 m → canyon floor`.
  - `2026-12-22` · Phase 2a polish (Vijay) · **An older keyboard focus ring is hidden while the mouse previews another icon** · Why: two icons looked selected at once. The next key brings it back; if that key is `Enter` or `Space` it only shows the ring, so it cannot launch an icon that looks unselected.
  - `2026-12-22` · Phase 2a polish (Vijay) · **The dive-range line and its label are removed entirely** · Overrides every mention of a tether in this spec (Section 2D, checklists, earlier entries, including the dotted version) · Why: *"It is not consistent on all pins and feels redundant as there is a depth tag that is continously printed on the left side"*. The ruler tag shows the depth, and the preview card shows the full range.
  - `2026-12-22` · Phase 2b fix (Claude, from `/check-code`) · **The taller phone column now applies below `700 px` map width (was `640 px`)**, a full row is kept between zones, and group ranges leave out the Octopus and Larvacean placeholder depths · Why: at `740×360`, 30 of 32 icons folded into three groups and one group read `1,001–2,992 m`; at `915×412` two icons sat `33 px` apart, under the `36 px` rule.

## 1. Problem & Goal
- The Living Ocean Atlas (`index.html`, `ts/ui/controllers/expeditionAtlas.ts`) currently offers only **two** ways to browse the 32 experiences (`8` Foraging Heroes + `24` Deep-Sea Stories): **Atlas** (geographic map) and **All** (flat list).
- Existing depth metadata is locked inside free-text `depthLabel` strings in [ts/episodeData.ts](../../../../ts/episodeData.ts) and dive configs in [ts/divers.ts](../../../../ts/divers.ts), giving visitors no visual way to compare *how deep* every creature lives and dives across the ocean's vertical zones.
- This feature adds **`Depth`** as a pictorial, non-linear ocean cross-section view right between `Atlas` and `Index`, keeping the Atlas minimal and visual while reusing `#atlas-preview-card`, search, filter chips, and existing episode/diver icons.

## 2. Proposed Design & Files Touched

### A. Atlas Toolbar & View Toggle (`index.html`, `styles.css`)
- Update `.atlas-view-toggle` inside `.atlas-toolbar-right`:
  - Add a subtle **`Episodes:`** label (hidden on narrow mobile `≤ 640px`, replaced by a compact **Episodes stack icon** with `aria-label="Episodes view mode"`).
  - Order buttons: **`Atlas`** (`data-view="atlas"`) | **`Depth`** (`data-view="depth"`) | **`Index`** (`data-view="list"`, renamed from `"All"`).
  - Preserve active teal-cyan highlight and `aria-pressed` semantics.
- Keep `✦ Episode Highlights` (renamed from `✦ Screensaver` in `quick-tour`) alongside the toggle with comfortable spacing at `1280×720`, `834×1194` (iPad 11" portrait), and `390×844` (mobile).
- Switching from a zoomed Atlas cluster to `Depth` keeps `Depth` as a global 32-experience view (matching `Index`), and `Depth` adds no new URL query param in v1.

### B. Structured Depth Metadata (`ts/episodeData.ts`, `ts/divers.ts`, `ts/atlasDepth.ts`)
- Add structured numeric depth metadata to every Atlas entry (pure typed field, no regex parsing):
  ```ts
  export interface DepthRangeM {
    /** Shallowest point in meters (negative = sky above waterline, e.g. -30 for Cape Gannet). */
    readonly minDepthM: number;
    /** Deepest operating/foraging point in meters (positive underwater, e.g. 2200 for Sperm Whale). */
    readonly maxDepthM: number;
  }
  ```
- For the **8 Foraging Heroes**, anchor at their **deepest operating/foraging depth** (never secondary sleep dives).
- For the **24 Deep-Sea Stories**, populate exact `minDepthM` / `maxDepthM` from each episode's canonical depth range (e.g., Marine Iguana `0..5`, Cape Gannet `-30..12`, Diel Vertical Migration `38..580`, Cold-Seep `1800..1800`, Whale Fall `0..2200`, Hydrothermal Vent `2400..2400`).
- Pure helper module `ts/atlasDepth.ts`:
  - Defines the canonical **5 vertical segments** (matching [ts/render/sceneMath.ts](../../../../ts/render/sceneMath.ts) zone boundaries), with initial viewport-height proportions (`~7%` Sky, `43%` Sunlight, `26%` Twilight, `18%` Midnight, `6%` `3,000 m+` teaser — tunable in Phase 2a):
    1. **Sky / Surface sliver:** `-50 m → 0 m` (compact top strip)
    2. **Sunlight Zone:** `0 m → 200 m`
    3. **Twilight Zone:** `200 m → 1,000 m`
    4. **Midnight Zone:** `1,000 m → 3,000 m`
    5. **Abyssal / Trench teaser sliver:** `3,000 m+` (compact bottom strip below `≈` break line; expands automatically if any future entry has `maxDepthM > 3000`)
  - Maps any `depthM` to a normalized vertical fraction `0..1` via piecewise-linear interpolation within its band (**variable vertical spacing** reflects real depth differences inside each zone).
  - Groups entries whose anchored depths fall within a small pixel/depth collision bucket into **horizontal rows sorted alphabetically by title**.
  - Provides a **dynamic overflow-clustering** helper that collapses a depth bucket into a Depth Cluster whenever its icons would overflow the available row width/height (keeping `≥ 36px` tappable targets without shrinking or horizontal clipping).

### C. Ocean Cross-Section View (`index.html`, `styles.css`, `ts/ui/controllers/expeditionAtlas.ts`)
- Add `#atlas-depth-wrap` sibling to `#atlas-map-wrap` and `#atlas-list-wrap`:
  - **Height:** Fills remaining viewport height cleanly on desktop (zero vertical scroll); applies a `min-height` with vertical scrolling on short windows or narrow phones so icons remain `≥ 36px` tappable targets without overlap.
  - **Background:** Smooth vertical gradient from pale sunlit cerulean sky → crisp wavy `0 m` waterline → vibrant turquoise (`0–200 m`) → twilight indigo (`200–1,000 m`) → near-black abyss (`1,000–3,000 m`) → quiet pitch-black `3,000 m+` sliver.
  - **Left-side Depth Ruler:** Fixed-width left gutter with crisp hairline ticks at `+50 m`, `0 m`, `200 m`, `1,000 m`, and `3,000 m+`, faint horizontal dashed zone dividers extending across the column, subtle right-aligned zone captions (`SUNLIGHT ZONE · 0–200 m`, `TWILIGHT ZONE · 200–1,000 m`, `MIDNIGHT ZONE · 1,000–3,000 m`, `3,000 m+`), and a **glowing cyan depth cursor pill** aligned horizontally with the hovered/selected/focused marker (or pointer height).
  - **Markers:** Circular icon-only buttons reusing each Hero/Episode's existing icon/thumbnail; **no text captions at rest**. Heroes use larger glowing teal/gold rings matching Atlas map markers; Deep-Sea Stories use slightly smaller sleek thin rings.
  - **Depth Cluster Badge & Popover:** Only when a depth bucket overflows available row width/height (most common around `0–50 m` or on `390×844` mobile), collapse it into a stacked group icon + count badge (e.g., `6`, showing its depth range on hover/focus). Clicking/tapping a Depth Cluster opens a roomy, centered multi-row icon grid overlay reusing `#atlas-preview-card` + launch behavior; `Esc` or outside-click dismisses and returns focus to the cluster badge.
  - **Empty `3,000 m+` Sliver:** Quiet atmospheric teaser at rest; optional understated tooltip on hover/focus (*"Abyssal & Hadal trenches — deeper expeditions coming soon"*).

### D. Input-Aware Interactions & Filter Parity (`ts/ui/controllers/expeditionAtlas.ts`)
- **Vertical Dive-Range Tether** *(removed 2026-12-22, see Decision Log)*: On hover, tap-select, or keyboard focus of any marker, render a glowing cyan vertical line from its anchored `maxDepthM` straight up to its `minDepthM` (e.g., `2,200 m → 0 m` for Sperm Whale, crossing the wavy waterline to `+30 m` sky for Cape Gannet).
- **Per-Input Behavior (`pointerType`):**
  - **Mouse / trackpad (`pointerType !== 'touch'`):** Hover/mouseenter displays `#atlas-preview-card` + ruler depth pill; **click launches the episode immediately**.
  - **Touch (`pointerType === 'touch'`):** First tap selects the marker, shows the ruler depth pill, and opens `#atlas-preview-card` with its **`Launch →`** button; tapping **`Launch →`** (or tapping the same selected marker a second time) launches the episode.
  - **Hybrid laptops:** Driven per interaction via `pointerdown` / `pointerType`, so trackpad clicks act like desktop and finger taps act like touch.
  - **Keyboard:** `Tab` moves shallowest → deepest (alphabetically within same-depth rows); focus shows preview + ruler pill; `Enter` / `Space` launches; `Esc` dismisses the preview card.
- **Search & Filter Chips:** Reuse the existing Atlas search/filter state. Non-matching individual icons stay **in place** at reduced opacity (`~0.18`) with `pointer-events` suppressed so depth context is never lost while filtering. **Depth Clusters** match Atlas cluster behavior: they dim when `0` entries match, highlight when `≥ 1` entry matches (showing match count), and display **only matching entries** when opened into the multi-row overlay.

### Exact Files Likely Touched
- `ts/atlasDepth.ts` *(new pure helper)* — zone bands (initial height weights), piecewise-linear `depthToYFraction`, alphabetical row clustering, dynamic overflow clustering, validation helpers.
- `ts/episodeData.ts` & `ts/divers.ts` — add structured `depthRangeM` (`minDepthM` / `maxDepthM`) for all 32 entries.
- `ts/ui/controllers/expeditionAtlas.ts` — wire `setViewMode('atlas' | 'depth' | 'list')`, depth rendering, ruler cursor pill, Depth Cluster badge & multi-row overlay, per-input (`pointerType`) hover/tap/launch behavior, search/filter dimming (including cluster match-only filtering), and `#atlas-preview-card` anchoring.
- `index.html` & `styles.css` — update `.atlas-view-toggle` (`Episodes:` / mobile icon, `Atlas | Depth | Index`), add `#atlas-depth-wrap`, ruler, gradient bands, wavy waterline, `≈` break line, icon rings, Depth Cluster badge & multi-row overlay styles, and responsive rules (`1440×900`, `834×1194`, `390×844`).
- `tests/atlasDepth.test.ts` *(new unit test)* — verify every one of the 32 entries has valid `depthRangeM`, monotonic band mapping, alphabetical same-depth row ordering, dynamic overflow clustering & match-only cluster filtering, negative sky height (`Cape Gannet`), and automatic `>3,000 m` band expansion readiness.
- `REQUIREMENTS.md` & `README.md` — document the `Depth` view and `Atlas | Depth | Index` toggle.

## 3. Track Checklists

### Track A — UI, Layout, Data & Input Parity
- [x] **No Brittle String Parsing:** Structured `depthRangeM` (`minDepthM` / `maxDepthM`) drives placement and the ruler readout directly.
- [x] **Future-Proof Trench Band:** Empty `3,000 m+` sliver renders cleanly below `≈` break line today and expands automatically once any episode has `maxDepthM > 3,000`.
- [x] **Viewport & Responsive Parity:** Depth shares the Atlas map's exact box on laptop and tablet (`1280×720` / `1440×900`; updated 2026-12-22); portrait tablet (`834×1194`) fills cleanly with generous touch targets; narrow mobile (`390×844`) swaps `"Episodes:"` text for an icon and enables scroll fallback rather than squashing icons.
- [x] **Input-Aware & Accessible:** Mouse hover-previews + 1-click launches; touch tap-previews + `Launch →` button; hybrid laptops detected per `pointerType`; keyboard `Tab` order shallowest → deepest with descriptive `aria-label` (title + depth range + zone) on every icon button.
- [x] **Filter Context Preserved:** Search and filter chips dim non-matching icons in place instead of hiding/re-packing them.
- [x] **Mockup Note Captured:** Real UI preserves DeepForagers' existing top header (no extra bell/`v1.4`) and renders neat horizontal alphabetical rows on both laptop and tablet.

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-22 | 622/622; `npm run test:ui` cases also pass, with a new Depth view case |
| Live browser check (`1280×800`, `834×1194`, & `390×844`; Depth view, clusters, search filter, `Esc`, `pointerType`) | PASS (simulated touch) | 2026-12-22 | Claude, `:8124`, headless Chromium, also `1280×720`, `1440×900`, `1024×768`, `844×390`. Real phone not checked |
| Local checkpoint commit (`feat(depth-column-explorer): implemented`) | Done | 2026-12-22 | `4f1df7d`; clean git tree before review |
| `/check-code 20261221` | PASS | 2026-12-22 | Reviewed 4f1df7d, fixes verified at 0af88d5 (4 Must-Fix, 2 Should-Fix, all fixed); deferred: none |
| `/check-ui plans/features/depth-column-explorer 20261221 http://localhost:8124` | PASS | 2026-12-22 | Claude, `:8124`. Reviewed 69a18e4 (built from 69a18e4); Must-Fix: 0; simulated touch; deferred: the preview card covers neighboring icons (up to 26 of 32 at `834×1194`; every neighbor stays reachable), `3,000 m+` label tight on phones (Nice-to-have, not carded); Should-Fix → `depth-preview-card-coverage`; blocked: T11 (rig-throttled rAF), T14 (real phone touch, manual check) |

**Manual check (2026-12-22, Vijay on a Pixel 10):** *"very smooth and sensitive to touch"*. T14 (real phone touch) passed; T11 (smoothness) accepted by eye, not measured.
