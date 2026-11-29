# Design Document — Idea 14: Interactive Expedition Mini-Globe ("Where on Earth?")

> **Idea ID:** `idea-14-expedition-mini-globe`  
> **Status:** `Exploring` *(Taxonomy: `Exploring` | `Approved` | `Parked` | `Implemented`)*  
> **Category:** Platform UX — Global Ocean Geography & Spatial Context  
> **Interactive Prototype:** [preview.html](./preview.html)  
> **Backlog Reference:** [ideas.md — Idea 14](../ideas.md)

---

## 1. Problem & Learning Goal
DeepForagers transports kids and families across Earth's most extraordinary ocean habitats—from McMurdo Sound and the Antarctic Peninsula to Baffin Bay in the high Arctic, Monterey Canyon, the Gulf of Mexico, and Pescador Island in the Philippines. Without a geographic anchor, younger learners often don't realize *where* on Earth each dive or phenomenon happens—or how far apart the poles and tropics really are.

---

## 2. First-Principles Cartography & Motion Invariants
- **Why Orthographic 3D Globe (Not Flat Map)**:
  - Over half of DeepForagers takes place in **Antarctica** and the **Arctic**. Flat Mercator/equirectangular projections severely distort the poles into an unrecognizable bottom/top strip, whereas an orthographic sphere renders the Antarctic Peninsula, Ross Sea, and Baffin Bay with **zero polar distortion**.
  - 100% self-contained & offline/PWA-safe: uses bundled low-poly continent vectors (`~3–4 KB`, zero external map tiles or npm dependencies) projected via exact spherical orthographic math:
    $$x = R\cos\phi\sin(\lambda - \lambda_0), \quad y = -R\bigl(\cos\phi_0\sin\phi - \sin\phi_0\cos\phi\cos(\lambda - \lambda_0)\bigr)$$
    with hemisphere visibility test $\cos c = \sin\phi_0\sin\phi + \cos\phi_0\cos\phi\cos(\lambda - \lambda_0) \ge 0$.
- **Documentary "Fly-To" Choreography (`~2.0 s` total)**:
  1. **Neutral Home Start (`39°N, -98°W`, Central North America)** on first launch from the landing page so learners immediately recognize a familiar continental anchor.
  2. **Smooth Spherical Rotation (`~1.2 s`, cubic ease-in-out)** rotating the globe from the starting `(lat, lon)` to the experience's target `(lat, lon)` (taking the shortest longitude wrap). When switching directly between two experiences, zoom out (`targetZoom → 1.0×`, `0.35 s`) → rotate from the *previous* location to the *new* one (e.g., pole-to-pole flip!) → zoom in.
  3. **Experience-Aware Regional Zoom (`1.0× → 2.4×–3.2×`, `~0.9 s`)**: Uses a per-experience `targetZoom`—stopping at **`~2.4×–2.6×`** for open-ocean basins (East Scotia Ridge, South Georgia, Polar Front) so South America and Antarctica stay in frame, and zooming deeper to **`~3.0×–3.2×`** for coastal/island hotspots (Monterey Canyon, Gulf of Mexico, Pescador Island, McMurdo Sound, Antarctic Peninsula).
  4. **Coral-Red Location Beacon**: Once landed, marks the exact spot with a crisp **coral-red dot (`#ff4d5a`)** surrounded by a soft, slow, translucent expanding red radar ring (`rgba(255, 77, 90, 0.35)`, `~2.2 s` calm cycle)—high contrast against our navy/cyan HUD without clashing with cyan sonar or gold spotlights.
- **High-Contrast Visual Styling (Stands Out Against Blue Ocean Canvas)**:
  - **Porthole Separation**: Crisp frosted-glass bezel (`rgba(125, 226, 255, 0.55)`) + subtle outer shadow/glow so the circular globe pops cleanly off the live blue underwater canvas.
  - **Deep Ocean vs. Bright Land Contrast**: Dark midnight-navy sphere (`#062346` → `#020c1c`) paired with **high-contrast emerald-sage continents** (`#3b9b8f` fill + `#99f6e4` crisp coastlines) and **bright glacial ice-white** (`#e0f2fe` fill + `#ffffff` rim) for Antarctica & Greenland—eliminating blue-on-blue washout even over open-ocean spots like East Scotia Ridge.
- **CPU & Accessibility Guardrails**:
  - Once the `~2.0 s` fly-to settles, the globe caches its static base sphere onto an offscreen canvas and only repaints the lightweight pulsing red beacon ring (~0% CPU overhead during dives).
  - Honors `prefers-reduced-motion: reduce` (jumps directly to target location and static soft halo without spinning).
  - Clicking the mini-globe toggles between **Zoomed Region (`targetZoom`)** and **Full-Earth (`1.0×`)** view (or double-click / button to replay fly-to from North America).

---

## 3. Experience Coordinate Catalog (Audited Real-World Hotspots)

Every experience is pinned to its **highest-activity, scientifically verified real-world hotspot** matching the exact species and behavior depicted:

| Experience | Region Label | Coordinates | Target Zoom |
| :--- | :--- | :--- | :--- |
| **Bull Sperm Whale** | Drake Passage / Antarctic Peninsula | `-62.5°S, -61.0°W` | `2.8×` |
| **Southern Elephant Seal** | South Georgia, Southern Ocean | `-54.3°S, -36.5°W` | `2.4×` |
| **Weddell Seal** | McMurdo Sound, Ross Sea | `-77.6°S, 166.4°E` | `3.1×` |
| **Arctic Narwhal** | Baffin Bay / Lancaster Sound, Nunavut | `73.5°N, -76.0°W` | `3.0×` |
| **Emperor Penguin** | Cape Washington, Ross Sea | `-74.6°S, 165.4°E` | `3.0×` |
| **Ep 1 — Antarctic Brinicle** | McMurdo Sound (Little Razorback I.) | `-77.7°S, 166.5°E` | `3.2×` |
| **Ep 2 — Black Smokers** | East Scotia Ridge (Vents E2/E9) | `-56.1°S, -30.3°W` | `2.4×` |
| **Ep 3 — Abyssal Whale Fall** | Kemp Caldera, South Sandwich Islands | `-59.7°S, -28.3°W` | `2.5×` |
| **Ep 4 — Vertical Migration** | Antarctic Polar Front, Scotia Sea | `-58.5°S, -55.0°W` | `2.5×` |
| **Ep 5 — Humpback Bubble-Net** | Wilhelmina Bay, Antarctic Peninsula | `-64.6°S, -62.2°W` | `3.1×` |
| **Ep 6 — Orca Wave-Washing** | Western Antarctic Peninsula (Gerlache Strait) | `-65.1°S, -64.0°W` | `3.1×` |
| **Ep 7 — Abyssal Brine Pool** | Gulf of Mexico (Brine Pool NR-1) | `27.7°N, -91.3°W` | `3.2×` |
| **Ep 8 — Deep-Sea Barreleye** | Monterey Bay Canyon, California | `36.7°N, -122.2°W` | `3.2×` |
| **Ep 9 — Pelagic Thresher Shark** | Pescador Island / Monad Shoal, Philippines | `9.9°N, 123.3°E` | `3.2×` |

---

## 4. Layout & HUD Integration
- **Placement — Live Experience Page Only (Not the Landing Page)**:
  - The landing page stays a clean 1-click gallery (`Foraging Heroes` / `Miracles from the Deep`); the mini-globe lives exclusively inside the **live experience HUD**, spinning in right as the dive or episode starts.
  - **Rare Ocean Episodes (`#app.is-rare-episode`)**: Docked cleanly on the **left** directly beneath `#mission-card` (`left: 16px`, `width: 248px`, compact `~148 px` tall card).
  - **Hero Diver Dives**: Because `.hud-left` is already stacked with `.depth-ruler-card` + `.vitals-card`, the globe docks cleanly beneath `#mission-card` on the **right** (keeping `#mission-card` + Expedition Globe as one unified mission stack in both modes!).
- **Visibility**: Hidden during `#app.is-onboarding`, `#app.cinema-mode` (`H`), `#app.gemini-open`, and narrow mobile screens (`<= 768px`).

```mermaid
stateDiagram-v2
    [*] --> NeutralHome: First Launch (39°N, -98°W • 1.0x)
    NeutralHome --> Rotating: Cubic Spherical Slerp (~1.2s)
    Rotating --> ZoomingIn: Gentle Zoom 1.0x -> 1.75x (~0.8s)
    ZoomingIn --> LandedBeacon: Pulsing Coral-Red Beacon (Cached Base Sphere)
    LandedBeacon --> ZoomingOut: Switch Experience (1.75x -> 1.0x, 0.35s)
    ZoomingOut --> Rotating: Pole-to-Pole / Basin-to-Basin Spin
    LandedBeacon --> LandedBeacon: Click Globe to Toggle 1.0x / 1.75x
```

---

## 5. Planned Architecture Hook
- `ts/geoMap.ts`: Pure orthographic projection math, bundled offline continent polygons, `createGeoGlobeState()`, `stepGeoGlobeTransition()`, and HiDPI `<canvas>` renderer with offscreen base-sphere caching.
- `ts/divers.ts` & `ts/episodes.ts`: Add `location: { name: string; region: string; lat: number; lon: number }` to `DIVER_SPECS` and `EPISODE_CATALOG`.
- `index.html`, `styles.css`, `ts/ui/controllers.ts`, `ts/app.ts`: Add `#expedition-globe-card` docked inside `.hud-right` (which naturally sits on the left during Rare Episodes and right during Diver Dives), wire transition triggers on diver/episode start, and add projection/transition unit tests in `tests/simulation.test.ts`.
