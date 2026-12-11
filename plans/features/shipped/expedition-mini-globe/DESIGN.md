# Design Document — Idea 14: Interactive Expedition Mini-Globe ("Where on Earth?")

> **Idea ID:** `idea-14-expedition-mini-globe`  
> **Status:** `Implemented` *(Taxonomy: `Exploring` | `Approved` | `Parked` | `Implemented`)*  
> **Category:** Platform UX — Global Ocean Geography & Spatial Context  
> **Interactive Prototype:** [preview.html](./preview.html)  
> **Backlog Reference:** [ideas.md — Idea 14](../../../episodes/shipped/ideas.md)

---

## 1. Problem & Learning Goal
DeepForagers transports kids and families across Earth's most extraordinary ocean habitats—from McMurdo Sound and the Antarctic Peninsula to Baffin Bay in the high Arctic, Monterey Canyon, the Gulf of Mexico, and Pescador Island in the Philippines. Without a geographic anchor, younger learners often don't realize *where* on Earth each dive or phenomenon happens—or how far apart the poles and tropics really are.

---

## 2. First-Principles Cartography & Motion Invariants
- **Why Orthographic 3D Globe (Not Flat Map)**:
  - Over half of DeepForagers takes place in **Antarctica** and the **Arctic**. Flat Mercator/equirectangular projections severely distort the poles into an unrecognizable bottom/top strip, whereas an orthographic sphere renders the Antarctic Peninsula, Ross Sea, and Baffin Bay with **zero polar distortion**.
  - 100% self-contained & offline/PWA-safe: uses enriched bundled low-poly landmass vectors (`~5–8 KB`, zero external map tiles or npm dependencies) explicitly tagged `{ ice?: boolean, points: [lon, lat][] }` and covering **North America** (Alaska, Baja California, Yucatan, Florida, Hudson Bay), **Baffin & Ellesmere Islands** (Narwhal), **Victoria Island**, **Greenland** (ice sheet), **Iceland**, **Cuba & Hispaniola** (Gulf of Mexico), **South America** (with Tierra del Fuego), **South Georgia & Falkland Islands** (Elephant Seal / Scotia Sea), **UK & Ireland**, **Europe**, **Africa**, **Madagascar**, **Asia** (Arabia, India, SE Asia, Kamchatka), **Sri Lanka**, **Japan**, **Taiwan**, **Philippines** (Luzon, Visayas/Cebu, Mindanao), **Sumatra/Java**, **Borneo**, **Sulawesi**, **New Guinea**, **Australia**, **Tasmania**, **New Zealand (North & South Islands)**, and detailed **Antarctica** (ice sheet with Peninsula, Weddell Sea, Ross Sea embayment, Victoria Land).
- **Exact 3D Camera Basis & Front-Hemisphere Clipping (`z >= 0`)**:
  - Every `(lat, lon)` coordinate is converted to a 3D unit vector $\mathbf{p} = (\cos\phi\cos\lambda,\; \cos\phi\sin\lambda,\; \sin\phi)$ and projected into an orthonormal camera basis $(\mathbf{right}, \mathbf{up}, \mathbf{forward})$ centered on $(\phi_0, \lambda_0)$ with center latitude $\phi_0$ clamped to `[-89.5°, 89.5°]` to avoid North-up gimbal flip:
    $$x = cx + R \cdot (\mathbf{p}\cdot\mathbf{right}), \quad y = cy - R \cdot (\mathbf{p}\cdot\mathbf{up}), \quad z = \mathbf{p}\cdot\mathbf{forward}$$
  - **True Sutherland–Hodgman `z >= 0` Clipping + Limb Arc Stitching**: Instead of radially clamping back-hemisphere vertices to radius $R$ (which creates straight chord artifacts when continents straddle the horizon), each subdivided polygon (`maxStepDeg = 4°`) is clipped against the $z = 0$ plane in camera space. When consecutive output vertices lie on the limb ($z = 0$) bridging a clipped back-hemisphere gap, intermediate points are stitched along the shorter circular limb arc ($\operatorname{atan2}(v_y, v_x)$ every `~6°`) so coastlines wrap cleanly around the sphere's edge. Back-hemisphere-only polygons are skipped cleanly.
- **Documentary "Fly-To" Choreography (`~2.0–2.5 s` total)**:
  1. **Neutral Home Start (`39.0°N, 98.0°W`, Central North America)** on first launch from the landing page so learners immediately recognize a familiar continental anchor.
  2. **True 3D Unit-Vector Great-Circle Slerp (`~1.25 s`, cubic ease-in-out)**: Interpolates between unit vectors $\mathbf{v}_0$ and $\mathbf{v}_1$ along the sphere's shortest great-circle arc (with safe small-angle linear fallback and antipodal equatorial midpoint fallback when $\mathbf{v}_0 \cdot \mathbf{v}_1 < -0.9999$), avoiding longitude spin across polar latitudes (e.g., Baffin Bay ↔ Ross Sea). When switching directly between two experiences while zoomed in, zooms out (`curZoom → 1.0×`, `0.35 s`) → slerps from the *previous* location to the *new* one → zooms in.
  3. **Subtle Fading Great-Circle Flight-Path Arc**: Draws the great-circle trail from `fromVec` to `curVec` (front-hemisphere segments only, dashed luminous coral-cyan stroke) during `rotate`, then smoothly fades its opacity `1 → 0` during `zoomIn`.
  4. **Experience-Aware Regional Zoom (`1.0× → targetZoom`, `~0.9 s`)**: Uses per-experience `targetZoom` (`2.4×–3.2×`)—stopping at **`2.4×–2.5×`** for open-ocean basins (East Scotia Ridge, South Georgia, Kemp Caldera, Polar Front) so South America and Antarctica stay in frame, and zooming deeper to **`2.8×–3.2×`** for coastal/island/peninsula hotspots (Drake Passage, Baffin Bay, Cape Washington, Wilhelmina Bay, Gerlache Strait, Monterey Canyon, Gulf of Mexico, Pescador Island, McMurdo Sound).
- **Lifecycle & Clock Invariants**:
  - **Real Wall-Clock Timing**: Advances strictly on `rawDt` (independent of `0.5×–2×` simulation playback speed; clicking to toggle zoom or replay works even while the simulation is paused).
  - **Landing Home Reset**: Returning to the Landing Page (`_returnToLandingHome`) resets the globe anchor back to Neutral Home (`39.0°N, 98.0°W`, `1.0×`), so every launch from the gallery flies fresh from North America.
  - **Calm Same-Experience Continuity**: Pressing Replay (`R`) or starting Trip #2+ for the *same* active diver or episode keeps the globe calmly locked on (no distracting re-spin).
- **Static Canvas + CSS Beacon Overlay (`0%` Idle CPU) & Accessibility**:
  - Because the orthographic projection centers on `(targetLat, targetLon)`, once landed the target beacon sits mathematically at exact `(cx, cy)` in both Zoomed (`targetZoom`) and Full-Earth (`1.0×`) views.
  - **Zero Idle Repaint**: The HiDPI `<canvas>` paints *only* during active transitions (`zoomOut`, `rotate`, `zoomIn`, or zoom toggle easing) or resize—drawing the moving coral-red dot (`#ff4d5a`) on the sphere. Once `animPhase === 'landed'` and `|curZoom - desiredZoom| < 1e-3`, the canvas renders one final clean base sphere (without the canvas beacon) and stops painting completely (`0%` JS/Canvas CPU). A GPU-composited CSS overlay centered on the porthole takes over seamlessly to display the crisp **coral-red core dot (`#ff4d5a`)** and two calm staggered expanding radar rings (`rgba(255, 77, 90, 0.35)`, `~2.2 s` cycle).
  - Honors `@media (prefers-reduced-motion: reduce)` (jumps directly to target location and static soft halo without spinning or pulsing).
- **High-Contrast Visual Styling (Stands Out Against Blue Ocean Canvas)**:
  - **Porthole Separation**: Crisp frosted-glass bezel (`rgba(165, 232, 255, 0.72)`) + subtle outer shadow/glow so the circular globe pops cleanly off the live blue underwater canvas.
  - **Deep Ocean vs. Bright Land Contrast**: Dark midnight-navy sphere (`#093463` → `#051d3b` → `#020b1a`) paired with **high-contrast emerald-sage continents** (`#3b9b8f` fill + `#99f6e4` crisp coastlines) and **bright glacial ice-white** (`#e0f2fe` fill + `#ffffff` rim) for Antarctica & Greenland—eliminating blue-on-blue washout even over open-ocean spots like East Scotia Ridge.
- **User Interactions**:
  - **Single Click** on the circular globe button toggles between **Zoomed Region (`targetZoom`)** and **Full Earth (`1.0×`)** in-place (keyboard-accessible `<button>`).
  - **Double-Click** on the globe OR clicking the subtle **`↺` Replay** icon button re-runs the full fly-to choreography from Neutral Home (`39.0°N, 98.0°W`).
  - **Hover / Focus Geography Card (`.globe-tooltip`)**: On hover-capable devices (`@media (hover: hover)`) or keyboard focus, a pure-CSS glass tooltip pops out to the **left** of the right-docked card showing exact great-circle distances (`from N. America` + nearest pole/Equator via `formatGeoScaleSummary`), a 1-sentence `"Why Here?"` habitat hook (`whyHere`), and a controls hint (`0%` extra CPU).

---

## 3. Experience Coordinate Catalog (Audited Real-World Hotspots)

Every experience is pinned to its **highest-activity, scientifically verified real-world hotspot** matching the exact species and behavior depicted. *(Display labels use unsigned `°N/°S, °E/°W`; numeric `lat`/`lon` fields in code use signed decimal degrees, e.g. `lat: -62.5, lon: -61.0`.)*

| Experience | Region Label | Coordinates | Target Zoom |
| :--- | :--- | :--- | :--- |
| **Bull Sperm Whale** | Drake Passage / Antarctic Peninsula | `62.5°S, 61.0°W` | `2.8×` |
| **Southern Elephant Seal** | South Georgia, Southern Ocean | `54.3°S, 36.5°W` | `2.4×` |
| **Weddell Seal** | McMurdo Sound, Ross Sea | `77.6°S, 166.4°E` | `3.1×` |
| **Arctic Narwhal** | Baffin Bay / Lancaster Sound, Nunavut | `73.5°N, 76.0°W` | `3.0×` |
| **Emperor Penguin** | Cape Washington, Ross Sea | `74.6°S, 165.4°E` | `3.0×` |
| **Ep 1 — Antarctic Brinicle** | McMurdo Sound (Little Razorback I.) | `77.7°S, 166.5°E` | `3.2×` |
| **Ep 2 — Black Smokers** | East Scotia Ridge (Vents E2/E9) | `56.1°S, 30.3°W` | `2.4×` |
| **Ep 3 — Abyssal Whale Fall** | Kemp Caldera, South Sandwich Islands | `59.7°S, 28.3°W` | `2.5×` |
| **Ep 4 — Vertical Migration** | Antarctic Polar Front, Scotia Sea | `58.5°S, 55.0°W` | `2.5×` |
| **Ep 5 — Humpback Bubble-Net** | Wilhelmina Bay, Antarctic Peninsula | `64.6°S, 62.2°W` | `3.1×` |
| **Ep 6 — Orca Wave-Washing** | Western Antarctic Peninsula (Gerlache Strait) | `65.1°S, 64.0°W` | `3.1×` |
| **Ep 7 — Abyssal Brine Pool** | Gulf of Mexico (Brine Pool NR-1) | `27.7°N, 91.3°W` | `3.2×` |
| **Ep 8 — Deep-Sea Barreleye** | Monterey Bay Canyon, California | `36.7°N, 122.2°W` | `3.2×` |
| **Ep 9 — Pelagic Thresher Shark** | Pescador Island / Monad Shoal, Philippines | `9.9°N, 123.3°E` | `3.2×` |

---

## 4. Layout & HUD Integration
- **Placement — Live Experience Page Only (Not the Landing Page)**:
  - The landing page stays a clean 1-click gallery (`Foraging Heroes` / `Miracles from the Deep`); the mini-globe lives exclusively inside the **live experience HUD**, spinning in right as the dive or episode starts.
  - **Compact Horizontal Card (`~116 px` tall)**: Houses an `~84–90 px` circular globe porthole on the left alongside stacked place name, `tabular-nums` coordinates, live zoom pill (`targetZoom` / `1.0×`), and a subtle `↺` replay button on the right. Fits cleanly inside both `.hud-right` widths (`224 px` in Hero Diver mode, `248 px` in Rare Episode mode) while preserving generous clearance above `.story-dock` and `.gemini-fab` on `720p+` laptops.
  - **Consistent Right-Side Placement Across All Experiences**:
    - **Rare Ocean Episodes (`#app.is-rare-episode`)**: `.hud-right` spans as a horizontal split row (`left: 16px; right: 16px; top: 74px`), keeping `.mission-card` top-left (`248 px`) and pinning `#expedition-globe-card` consistently to **top-right (`right: 16px`, `width: 248 px`)**—leaving left-side space clear for Episode 6's `SIDE-VIEW X-RAY` inset while Episode 8's circular X-Ray PiP drops cleanly below the globe.
    - **Hero Diver Dives**: Because `.hud-left` is stacked with `.depth-ruler-card` + `.vitals-card`, `#expedition-globe-card` docks directly beneath `#mission-card` on the **right (`right: 16px`, `width: 224 px`)**.
- **Responsive Visibility (Parity with `.mission-card`)**:
  - Hidden in `#app.is-onboarding`, `#app.cinema-mode` (`H`), `#app.gemini-open`, `@media (max-width: 980px)` in Hero Diver mode, `@media (max-width: 768px)` in Rare Episode mode, and `@media (max-height: 580px)`.

```mermaid
stateDiagram-v2
    [*] --> NeutralHome: Landing Page / Init (39°N, 98°W • 1.0x)
    NeutralHome --> Rotating: Launch Experience (3D Great-Circle Slerp ~1.25s + Flight Arc)
    Rotating --> ZoomingIn: Zoom 1.0x -> targetZoom (2.4x–3.2x, ~0.9s) & Fade Arc
    ZoomingIn --> LandedBeacon: Static Canvas + CSS Beacon (0% CPU)
    LandedBeacon --> LandedBeacon: Click Toggle (targetZoom <-> 1.0x) / Same-Exp Replay (R)
    LandedBeacon --> ZoomingOut: Switch Experience (curZoom -> 1.0x, 0.35s)
    ZoomingOut --> Rotating: Slerp Pole-to-Pole / Basin-to-Basin
    LandedBeacon --> Rotating: Replay Button / Double-Click (from 39°N, 98°W)
    LandedBeacon --> NeutralHome: Return to Landing Home
```

---

## 5. Planned Architecture Hook
- `ts/geoMap.ts`: Pure 3D unit-vector great-circle slerp, camera basis & Sutherland–Hodgman front-hemisphere (`z >= 0`) polygon clipping with limb arc stitching, flight-path arc sampling, enriched `~5–8 KB` offline landmass polygons (`{ ice?: boolean, points }`), `createGeoGlobeState()`, `stepGeoGlobeTransition()` (driven by `rawDt`), and on-demand HiDPI `<canvas>` painter (returning whether animation is active so `ts/app.ts` stops painting when idle).
- `ts/divers.ts` & `ts/episodes.ts`: Add `location: { name: string; region: string; lat: number; lon: number; targetZoom: number }` to `DIVER_SPECS` and `EPISODE_CATALOG`.
- `index.html`, `styles.css`, `ts/ui/controllers.ts`, `ts/app.ts`: Add compact horizontal `#expedition-globe-card` inside `.hud-right` (with centered CSS beacon overlay for `0%` idle CPU), wire click/double-click/replay triggers on real wall-clock `rawDt`, reset to Neutral Home on `_returnToLandingHome()`, keep same-experience `R` / Trip #2+ calmly locked on, and match `.mission-card` responsive breakpoints.
- `tests/simulation.test.ts`: Add unit tests covering 3D slerp shortest/polar paths, front-hemisphere clipping, coordinate formatting, `targetZoom` ranges across all 14 experiences, and transition/idle-settle state logic.
- **Out of Scope**: Gemini Sidekick prompt context (`ts/chatContext.ts`) remains unchanged for Idea 14.
