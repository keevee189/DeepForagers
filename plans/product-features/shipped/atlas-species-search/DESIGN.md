# Fix Spec: Expedition Atlas Species Search (`atlas-species-search`)

> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` with `Status: Exploring`. Do not modify production code until signed off (*"Fix spec approved"*). Keep in `plans/fixes/<id>/` after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixes/shipped/<id>/`).

**Status: Implemented (Archived)** — Shipped on `20261210-atlas-species-search`.

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Approved | 2026-12-10 | "20261210-atlas-species-search is the correct branch for this feature. fix spec approved. lets implement it right on this branch." |
| 2a — Build & Polish | Approved | 2026-12-10 | "Yes the fade in fade out looks amazing. I will give you sign off at this point in time. You can finish all you need to do to take care of 2b." |
| 2b — Checkpoint & Review | PASS | 2026-12-10 | Checkpoints `df4fce3`, `fbf88f4`; `/check-code` PASS, `/check-ui` PASS (0 Must-Fix). |
| Archived | Done | 2026-12-10 | "verified archive the fix" → moved to `plans/fixes/shipped/atlas-species-search/` (now `plans/product-features/shipped/atlas-species-search/`) |

- **Track:** `Track A — UI / Routing / State` (`Track B` is `N/A — no simulation, canvas renderer, or X-Ray changes`).

---

## 1. Problem & Root Cause

With 30+ expeditions across **Hero Divers** and **Deep-Sea Stories**, most locations are grouped into habitat clusters (and macro-region orbs on narrow `< 700 px` viewports) in `ts/atlasMap.ts` and `ts/ui/controllers.ts`. Users looking for a specific marine mammal, fish, or cephalopod currently have to click through multiple clusters and individual pins to discover where it lives and launch it.

---

## 2. Proposed Fix & Files Touched

### Map-First Spatial Search UX
1. **Pure Species & Alias Filter (`ts/atlasMap.ts`):**
   - Export pure helpers (`matchAtlasExpedition`, `filterAtlasExpeditions`) using case-insensitive, space-separated **AND** token matching across:
     - Common species names and kid-friendly aliases (e.g., `"killer whale"` → Orca, `"whale"` → Sperm Whale / Blue Whale / Humpback Whale / Cuvier's Beaked Whale / Whale Fall, `"humboldt"` → Humboldt Squid, `"seal"` → Elephant Seal / Weddell Seal).
     - Expedition title, scientific name, habitat/region label, **and** tag/phenomenon keywords (e.g., `"sonar"`, `"bubble net"`, `"brinicle"`).
2. **Compact Search Bar in `.atlas-toolbar` (`index.html`, `styles.css`):**
   - Add a compact search input (`/` hotkey when on the Atlas landing page, never hijacking Gemini chat or active dives), live match-count badge (e.g., `3 matches`, `1 match • Enter to launch`, or `0 matches`), and `×` clear button.
   - Inline pill on desktop; an **always-visible full-width search row** on narrow viewports (`< 700 px`) sitting cleanly below the `Screensaver` / `Atlas · All` row so it never crowds them.
3. **Live Spatial Highlighting & Lifecycle (`ts/ui/controllers.ts`):**
   - As the user types, **the map camera stays steady** (no mid-word auto-zooming).
   - Matching standalone pins and parent cluster orbs **glow brightly**; matching cluster orbs display their **matched count**, cycle their living emoji **only through matching members**, and filter their hover/focus preview card to show **only matching expeditions** (e.g., `"2 matches of 5"`).
   - Non-matching pins and cluster orbs dim down (`~15%` opacity) and ignore pointer clicks (`pointer-events: none`) so users never misclick.
   - Search persists when toggling between `🗺️ Atlas` and `☰ All`, and **auto-clears when returning from a launched dive** so the user lands back on a fresh, un-dimmed Atlas.
   - In `☰ All` list view, the same filter helper filters the expedition cards cleanly, and `0 matches` renders a compact *"No matching expeditions"* empty-state card with a one-click `Clear search` button.
4. **Direct Actions & Keyboard Navigation (`ts/ui/controllers.ts`, `ts/app.ts`):**
   - **Click a glowing cluster orb:** Zooms deeper into that region with the search filter still active, so only the matching pin(s) inside are lit.
   - **Click / tap a glowing expedition pin:** Desktop click launches that diver/episode directly (hover still shows preview); touch keeps **1st tap = preview card, 2nd tap or CTA = launch** so mobile users can still read the card.
   - **Map `Arrow` navigation:** `Arrow` keys on the map skip dimmed markers and hop only between glowing matches.
   - **`Enter` in the search box:** Launches immediately when narrowed to **1 match** (whether on World View or inside a cluster); when **> 1 matches**, blurs the search input and focuses the first glowing marker so `Arrow` + `Enter` take over seamlessly.
5. **Layered `Esc` Stack (`ts/app.ts`, `ts/ui/controllers.ts`):**
   - Handled consistently even when the search input has focus, unwinding in order:
     1. **Guide modal** (if open) → closes Guide.
     2. **Atlas preview card** (if open) → dismisses preview card.
     3. **Zoomed inside a cluster/sub-cluster** → `stepOutCluster()` steps out one level (back to parent macro-region or World Atlas) **with the search query and lit results preserved**.
     4. **Back on World Atlas with an active search** → `clearSearch()` clears the search query, restores the full un-filtered Atlas, and blurs the search input (if the search box is focused and already empty, `Esc` simply blurs it).
6. **Above-the-Fold Hero Map, 3-Zone Map Chrome & Full-Width Expedition Carousel (`index.html`, `styles.css`, `ts/ui/controllers.ts`, `ts/renderer.ts`):**
   - **Above-the-Fold Hero Map:** Compact `.landing-hero` header (eyebrow + dynamic legend + title + concise 1-line tagline, removing the old 2×2 `.hero-highlights` grid from above the map) so the Equal-Earth Atlas map dominates the above-the-fold viewport (`max-height: 66vh` on desktop).
   - **3-Zone Map Chrome:**
     - Row 1 (`.atlas-header-row`): concise sector title (`World Ocean View` or active cluster title + `← World View` back button).
     - Row 2 (`.atlas-controls-row`): operational controls (Search pill, `✦ Screensaver`, `🗺️ Atlas | ☰ All N`).
     - Bottom footer (`.atlas-map-footer`, outside the map border): contextual helper instructions (`Hover or tap any marker to preview, or select a region cluster to zoom in • Press / to search`).
   - **Full-Width Animated Expedition Carousel (below the map):** Two-column full-width card (cached `960×588` offscreen `OceanRenderer` 2.5D production snapshots via `setExplicitSize` on the left, 3-line description + CTA on the right) cycling randomly through all 32 expeditions via a non-repeating shuffle bag (`createAtlasCarouselOrder`) every `3.8 s` with a pure `380 ms` `ease-in-out` fade-out / fade-in, a subtle centered `96 px × 2 px` muted progress bar, hover/focus pause, Prev/Next controls, and `prefers-reduced-motion` support.
7. **Context-Aware Keyboard Shortcuts (`?` & `#btn-atlas-shortcuts`) (`index.html`, `styles.css`, `ts/app.ts`):**
   - Pressing `?` (or clicking the compact `?` button in `.atlas-toolbar-right`, or opening Shortcuts from Settings) shows **Atlas Shortcuts** (`/`, `← → ↑ ↓`, `Enter`, `V`, `Esc`, `?`) when the Expedition Atlas landing page is active, and **Expedition Shortcuts** (`Space`, `S`, `X`, `1–4` / `[ ]`, `R`, `H`, `M`, `N`, `F`, `G`, `T`, `,`, `Esc`, `?`) when a Hero Diver or Rare Ocean Episode is active.
   - `Esc` on the Atlas landing page closes the shortcuts popover first (before Guide → Preview → `stepOutCluster` → `clearSearch` → `blurSearch`).

### Planned `REQUIREMENTS.md` Promotion (Stage 2 Only — Do Not Edit During Exploring)
Update the **Expedition Atlas** section in `REQUIREMENTS.md` when this fix ships:
> - **Atlas Species Search (`/`):** Typing a species, common alias, or region in the Atlas toolbar dims non-matching markers and glows matching standalone pins and parent cluster orbs (with matched counts) in place; clicking a glowing cluster zooms in with the filter preserved, clicking a glowing pin (or pressing `Enter` on a single match) launches the expedition directly, and `Esc` steps back out to the World Atlas first before an explicit `Esc` (or `×`) clears the search.

### Exact Files to Modify (Stage 2)
- `ts/atlasMap.ts` — pure `matchAtlasExpedition` / `filterAtlasExpeditions` / `countAtlasClusterMatches` / `resolveAtlasEscAction` / `createAtlasCarouselOrder` helpers and searchable species/alias index.
- `ts/renderer.ts` — `OceanRenderer.setExplicitSize` for offscreen 2.5D carousel snapshots.
- `ts/ui/sceneText.ts` — export `EPISODE_SCENE_FEATURE_ID`.
- `ts/ui/controllers.ts` — `ExpeditionAtlasController` search state, live pin/cluster glow & matched-count rendering, direct-launch click handling on lit pins, `All` list filtering, search-preserving `stepOutCluster()`, 3-zone toolbar/footer state, and Spotlight Expedition Carousel.
- `ts/app.ts` — `/` focus shortcut, `Enter` single-match launch, layered `Esc` handling, cached 2.5D carousel snapshot rendering, and context-aware `?` shortcuts + `#btn-atlas-shortcuts`.
- `index.html` & `styles.css` — compact `.landing-hero`, 3-zone `.atlas-stage` (title row, controls row with search + `#btn-atlas-shortcuts`, bottom instruction footer), `.is-search-match` / `.is-search-dimmed` pin/cluster styles, `.atlas-carousel-section`, and split `#shortcuts-grid-atlas` / `#shortcuts-grid-expedition`.
- `ts/pwa.ts` — bump `SHELL_CACHE`.
- `tests/simulation.test.ts` — unit tests for species/alias matching (`"whale"`, `"humboldt"`, `"killer whale"`), cluster match counts, layered `Esc` state transitions, and `createAtlasCarouselOrder`.
- `REQUIREMENTS.md` — promote final shipped behavior above.
- `AGENTS.md`, `plans/episodes/DESIGN_TEMPLATE.md`, `plans/fixes/FIX_TEMPLATE.md` — split Phase 2 into `2a` (Build & Live Polish) and `2b` (Checkpoint & Review Gate).

---

## 3. Track Checklists

### Track A — UI, Routing & State Edge Cases
- [x] **Omitted vs. Explicit Inputs (Tri-State):** Search filter is ephemeral UI state and never mutates `?atlas=` / `?episode=` URL deep-link restoration or `localStorage` preferences when omitted.
- [x] **Idempotency & Re-Entry:** Typing or clearing search while already on World View or inside a cluster preserves the active cluster view (`stepOutCluster()` steps out cleanly without resetting search until World View `Esc` or `×`).
- [x] **History & Focus Hygiene:** Search filtering and `Esc` clear push zero browser history entries; closing/clearing search or launching an expedition blurs/moves focus cleanly out of hidden elements.

### Track B — Visual, Simulation & Standards Retrofit
`N/A — no simulation, canvas renderer, or X-Ray changes.`

---

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-10 | 422/422 tests pass (60 suites) |
| Live browser check (`1280×800` & `390×844`; `/` search, cluster zoom, direct pin launch, layered `Esc`) | PASS | 2026-12-10 | Verified across desktop `1280×800` & mobile `390×844` |
| Local checkpoint commit (`fix(atlas-species-search): implemented`) | PASS | 2026-12-10 | `b28ce8f` → `df4fce3` → `fbf88f4` (clean git tree) |
| `/check-code 20261210 plans/fixes/atlas-species-search` | PASS | 2026-12-10 | Reviewed `df4fce3`, fixes verified at `fbf88f4`; Must-Fix: 0; deferred: none |
| `/check-ui plans/fixes/atlas-species-search 20261210 http://localhost:8129` | PASS | 2026-12-10 | Reviewed `df4fce3`, Must-Fix resolved & verified at `fbf88f4` (0 Must-Fix; 2 minor Should-Fix keyboard polish items noted: `/` inserting `'/'` in synthetic press, 2nd `Esc` blur) |
