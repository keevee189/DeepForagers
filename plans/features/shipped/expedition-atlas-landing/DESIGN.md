# Design Document — Idea 15: Living Ocean Expedition Atlas Landing Page & Decluttered Live Top Bar

> **Idea ID:** `idea-15-expedition-atlas-landing`  
> **Status:** `Implemented` *(Taxonomy: `Exploring` | `Approved` | `Parked` | `Implemented`)*  
> **Category:** Platform UX — Unified Geographic Landing Experience & Scalable Navigation  
> **Interactive Prototype:** Prototype not kept; see the live Atlas.  
> **Backlog Reference:** [ideas.md — Idea 15](../../../episodes/shipped/ideas.md)

---

## 1. Problem & UX Vision
DeepForagers currently separates its landing page into two arbitrary gallery tabs (**Foraging Heroes** vs. **Miracles from the Deep**) and duplicates a full multi-button switcher across the live top bar (`5` diver buttons or `9` episode buttons). As the catalog grows past `14` experiences (toward `20–30+` global ocean habitats), both the tabbed gallery and the top-bar switcher crowd out viewport space and hide the shared geographic thread connecting every dive and deep-sea phenomenon.

**Core Vision**:
1. **One Unified Living World Atlas (Zero Tabs)**: Replace the two-tab landing grid with a single translucent, dark-ocean **Equal-Earth Expedition Atlas** overlaid on the live breathing ocean canvas. Every Hero Diver and Deep-Sea Story lives as an iconic marker at its real-world ocean basin (reusing each experience's authoritative `location` metadata from `ts/divers.ts` and `ts/episodes.ts`).
2. **Living Regional Clusters → Smooth Zoom → Auto-Spiderfy**: Because `10` of the current `14` experiences sit in two tight Antarctic sectors, World View (`1.0×`) displays **4 standalone animated markers** plus **2 living regional habitat clusters** (**Antarctic Peninsula & Scotia Sea `7`**, **Ross Sea & McMurdo Sound `3`**) featuring gentle animated creature silhouettes/icons. Tapping a cluster smoothly zooms into that coastal sector (`~3.8×–4.5×`) where individual markers bloom cleanly—automatically spiderfying co-located spots (e.g., Weddell Seal & Antarctic Brinicle at McMurdo Sound, `0.1°` apart) on short glowing radial stems anchored to their true coordinates.
3. **Decluttered Live Top Bar & In-Experience Dive Profiles**: Remove the top-left multi-experience switcher (`#diver-switcher` / `#episode-switcher`) completely. Returning to the Atlas via the top-left brand button (`#btn-brand`) becomes the single scalable way to pick any story. For **Hero Divers**, replace the top-bar switcher with a compact **`Typical Dive | Deep Record | Sleep 💤`** profile strip right inside the live experience—allowing users to switch dive profiles mid-session without going home.

---

## 2. First-Principles Cartography & Spatial Invariants
- **Why Equal-Earth Flat Projection (Not Mercator or Equirectangular)**:
  - Unlike a 3D sphere (where half of Earth is always hidden on the back hemisphere), a flat world projection lets kids see **all 14 ocean expeditions in one glance**.
  - Standard Mercator/equirectangular projections stretch Antarctica into an unrecognizable ribbon across the bottom edge. The **Equal Earth pseudocylindrical projection** (Šavrič et al., 2018) is equal-area, visually curved like a museum atlas, and keeps polar basins legible:
    $$\sin\theta = \frac{\sqrt{3}}{2}\sin\phi, \qquad x = \frac{2\sqrt{3}\,\lambda\cos\theta}{3\bigl(A_1 + 3A_2\theta^2 + \theta^6(7A_3 + 9A_4\theta^2)\bigr)}, \qquad y = -\theta\bigl(A_1 + A_2\theta^2 + \theta^6(A_3 + A_4\theta^2)\bigr)$$
    with $A_1 = 1.340264,\; A_2 = -0.081106,\; A_3 = 0.000893,\; A_4 = 0.003796$.
  - **Antimeridian Split Invariant**: Our bundled offline `LAND_POLYGONS` in `ts/geoMap.ts` closes Antarctica across `±180°` for 3D spherical projection. For flat Equal-Earth rendering, Antarctica is split cleanly at `±180°` and closed along the southern edge (`-89.5°S`) so zero cross-map horizontal chord artifacts occur.
- **Why Zoom Capping (`~3.8×–4.5×`) + Deterministic Auto-Spiderfy Is Essential**:
  - **McMurdo Sound**: Weddell Seal (`77.6°S, 166.4°E`) and Antarctic Brinicle (`77.7°S, 166.5°E`) are `0.1°` (~11 km) apart—separating them purely by map zoom would require `~145×` zoom, far beyond offline low-poly coastline vectors (`5°–20°` vertex spacing).
  - **Antarctic Peninsula**: Humpback Bubble-Net (`64.6°S, 62.2°W`) and Orca Wave-Washing (`65.1°S, 64.0°W`) are `~0.9°` apart (`~16×` zoom needed purely by projection).
  - Capping cluster zoom at **`~3.8×–4.5×`** keeps offline coastlines (Antarctic Peninsula, Tierra del Fuego, Falklands, South Georgia, Victoria Land / Ross Sea) crisp and 100% offline/PWA-safe, while any pins within `< 48 px` at regional zoom automatically bloom outward onto a guaranteed non-overlapping radial ring (`≥ 50 px` spacing) linked by thin glowing leader stems to their exact true dot.
- **Regional Geographic Honesty (Intentional Pedagogical Abstraction)**:
  - At World View (`1.0×`), living animated icons sit over their **real ocean sectors**—Ross Sea (`3`) near `166°E` and Antarctic Peninsula / Scotia Sea (`7`) near `49°W`, never scattered artificially over East Antarctica—so tapping a cluster zooms cleanly into the exact real sector with zero geographic bait-and-switch.
  - Once launched, the top-right **Idea 14 3D Mini-Globe** immediately flies to and locks onto the exact audited hotspot coordinates, pairing macro-geography (Atlas) with micro-precision (3D Mini-Globe).

---

## 3. Marker Taxonomy, Living Animations & Interaction Flow

| View Level | Marker Type | Visual Anatomy & Motion | Hover / Tap Behavior |
| :--- | :--- | :--- | :--- |
| **World View (`1.0×`)** | **Standalone Hero Diver** (`Arctic Narwhal`) | `46 px` circular glass badge with **aqua ring (`#38e8ff`)** + vector silhouette; gentle `3.6 s` CSS bob. | **Hover**: Rich frosted-glass preview card (title, depth pill, full description, science tag, `Launch →`).<br>**Click** (desktop): Launches directly. **Tap** (touch): Opens card → tap `Launch →`. |
| **World View (`1.0×`)** | **Standalone Miracle** (`Barreleye`, `Brine Pool`, `Thresher`) | `46 px` circular glass badge with **coral/amber ring (`#ff6b78` / `#f5b942`)** + luminous emoji; subtle bioluminescent pulse. | Same rich hover preview card + 1-click desktop launch (2-tap on touch). |
| **World View (`1.0×`)** | **Living Habitat Cluster** (`Peninsula & Scotia • 7`, `Ross Sea • 3`) | `64 px` glowing ocean habitat portal featuring **animated cross-fading / bobbing species icons** from that region + crisp count pill (`7` / `3`) + region label below. | **Hover**: Regional card listing all stories inside with emojis & "Click to Zoom In →".<br>**Click**: Smooth `0.65 s` zoom into `~4.0×` regional sector + spiderfy bloom. |
| **Regional Zoom (`~4.0×`)** | **Individual Sector Pin** (all 7 Peninsula/Scotia or 3 Ross Sea pins) | `44 px` iconic badge (aqua ring = Diver, coral/amber ring = Miracle) with optional glowing spiderfy stem anchored to exact `(lat, lon)` dot. | **Hover**: Full experience preview card (identical content to legacy landing cards).<br>**Click**: Launches experience directly. `← World Atlas` button / `Esc` / clicking open ocean zooms back to `1.0×`. |

- **Accessibility & Scannability Fallback**:
  - Provide a subtle top-right view toggle pill (**`🗺️ Atlas`** | **`☰ All 14`**) so mobile users (`<= 768 px`), keyboard-first users, and visitors looking for a specific title can switch to a clean searchable/scrollable index anytime without re-introducing tabs.
  - Honor `@media (prefers-reduced-motion: reduce)` by freezing all marker bobbing/cycling animations and snapping cluster zoom transitions immediately.

---

## 4. Decluttered Live Top Bar Design
- **Remove**: `#diver-switcher` (`5` buttons) and `#episode-switcher` (`9` buttons) from `.top-bar`.
- **Keep**:
  - Top-left **`#btn-brand`** (`DeepForagers` + hover cross-fade `← Return to Atlas`) as the primary home return button.
  - **For Hero Divers only**: A compact 3-pill **Dive Profile Strip** (`Typical | Deep | Sleep 💤`) + `Replay (R)` button in `.top-bar` so kids can switch between Typical Hunt, Deep Record, and Sleep Dive live without leaving the animal.
  - **For Deep-Sea Stories**: Ultra-clean `.top-bar` showing only `#btn-brand`, compact `Replay (R)` button, top-center `#zone-pill`, and top-right controls (`Play/Pause`, `X-Ray`, `Field Guide`, `Settings`).
  - Keep existing `D` / `E` keyboard shortcuts and completion-modal `Explore Atlas` / `Replay` actions intact for rapid browsing.

```mermaid
stateDiagram-v2
    [*] --> WorldAtlas: Landing Page (1.0x Equal-Earth • 4 Standalone + 2 Living Clusters)
    WorldAtlas --> PreviewCard: Hover Standalone Pin / Tap on Touch
    WorldAtlas --> RegionalZoom: Click Living Cluster (Peninsula 7 or Ross Sea 3 • ~4.0x)
    RegionalZoom --> SpiderfyBloom: Auto-Fan Co-Located Pins (<48px -> Radial Stems)
    SpiderfyBloom --> PreviewCard: Hover Expanded Pin / Tap on Touch
    RegionalZoom --> WorldAtlas: Click "Back to World Atlas" / Esc / Open Ocean
    PreviewCard --> LiveHeroDive: Launch Foraging Hero (Top Bar = Dive Profiles: Typical/Deep/Sleep)
    PreviewCard --> LiveDeepStory: Launch Deep-Sea Story (Top Bar = Clean Brand + Replay)
    LiveHeroDive --> WorldAtlas: Click Brand ("Return to Atlas")
    LiveDeepStory --> WorldAtlas: Click Brand ("Return to Atlas")
    WorldAtlas --> ListFallback: Toggle "All 14" / Narrow Mobile (<=768px)
    ListFallback --> WorldAtlas: Toggle "Atlas"
```

---

## 5. Planned Architecture Hook (For Future Implementation After Visual Go/No-Go)
- **`ts/geoMap.ts`**: Export Equal-Earth flat projection helpers (`projectEqualEarth(lat, lon)`), antimeridian-split flat Antarctica polygon (`FLAT_LAND_POLYGONS`), deterministic cluster definitions & auto-spiderfy layout (`computeAtlasClusterLayout()`), and shared `renderExpeditionAtlas()` canvas backdrop renderer—keeping 100% offline/PWA parity with zero external tiles or dependencies.
- **`index.html` & `styles.css`**:
  - Replace `.landing-stage` two-tab card gallery inside `#welcome-overlay` with `#atlas-stage` (Equal-Earth `<canvas>` + accessible `<button>` marker layer + floating frosted-glass `#atlas-preview-card` + `Atlas / All 14` fallback toggle).
  - Replace `#diver-switcher` / `#episode-switcher` in `.top-bar` with compact `#live-profile-switcher` (`Typical | Deep | Sleep`, hidden in Rare Episodes) + unified `#btn-live-replay`.
- **`ts/ui/controllers.ts` & `ts/app.ts`**: Bind atlas cluster zoom/spiderfy state, hover/touch preview card positioning (viewport-clamped so cards never clip off edges), live dive-profile switching (`startNewTrip(profile)` mid-session), and `#btn-brand` return-to-atlas flow.
- **`tests/simulation.test.ts`**: Add pure unit tests for Equal-Earth projection monotonicity/bounds, antimeridian Antarctica split (zero cross-map chords), cluster membership parity across all `DIVER_SPECS` + `EPISODE_CATALOG` entries, and deterministic spiderfy minimum pixel clearance (`>= 48 px`).
