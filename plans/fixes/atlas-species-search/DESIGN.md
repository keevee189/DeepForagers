# Fix Spec: Expedition Atlas Species Search (`atlas-species-search`)

> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` with `Status: Exploring`. Do not modify production code until signed off (*"Fix spec approved"*). Keep in `plans/fixes/<id>/` after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixed/<id>/`).

**Status: Implemented (Pending Review)** — Implementing on `20261210-atlas-species-search`.

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Approved | 2026-12-10 | "20261210-atlas-species-search is the correct branch for this feature. fix spec approved. lets implement it right on this branch." |
| Implemented | Done | 2026-12-10 | Commit (`fix(atlas-species-search): implemented`): |
| Archived | Pending | | |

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
   - **Full-Width Animated Expedition Carousel (below the map):** Two-column full-width card (HiDPI procedural hero canvas on the left via `renderEntityPortrait`, 3-line description + CTA on the right) cycling randomly through all 32 expeditions via a non-repeating shuffle bag (`createAtlasCarouselOrder`) every `3.8 s` with smooth slide/fade transitions, hover/focus pause, Prev/Next controls, and `prefers-reduced-motion` support.

### Planned `REQUIREMENTS.md` Promotion (Stage 2 Only — Do Not Edit During Exploring)
Update the **Expedition Atlas** section in `REQUIREMENTS.md` when this fix ships:
> - **Atlas Species Search (`/`):** Typing a species, common alias, or region in the Atlas toolbar dims non-matching markers and glows matching standalone pins and parent cluster orbs (with matched counts) in place; clicking a glowing cluster zooms in with the filter preserved, clicking a glowing pin (or pressing `Enter` on a single match) launches the expedition directly, and `Esc` steps back out to the World Atlas first before an explicit `Esc` (or `×`) clears the search.

### Exact Files to Modify (Stage 2)
- `ts/atlasMap.ts` — pure `matchAtlasExpedition` / `filterAtlasExpeditions` helpers and searchable species/alias index.
- `ts/ui/controllers.ts` — `ExpeditionAtlasController` search state, live pin/cluster glow & matched-count rendering, direct-launch click handling on lit pins, `All` list filtering, and search-preserving `stepOutCluster()`.
- `ts/app.ts` — `/` focus shortcut, `Enter` single-match launch, and layered `Esc` handling.
- `index.html` & `styles.css` — `.atlas-toolbar` search input, match pill, `×` clear button, and `.is-search-match` / `.is-search-dimmed` pin/cluster styles (desktop + `< 700 px` mobile).
- `ts/pwa.ts` — bump `SHELL_CACHE`.
- `tests/simulation.test.ts` — unit tests for species/alias matching (`"whale"`, `"humboldt"`, `"killer whale"`), cluster match counts, and layered `Esc` state transitions.
- `REQUIREMENTS.md` — promote final shipped behavior above.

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
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-10 | 421/421 tests pass (60 suites) |
| Live browser check (`1280×800` & `390×844`; `/` search, cluster zoom, direct pin launch, layered `Esc`) | | | |
| Local checkpoint commit (`fix(atlas-species-search): implemented`) | | | Clean git tree before review |
| `/check-code <base-branch> plans/fixes/atlas-species-search` | | | Reviewed sha; Must-Fix resolved and re-checked to `PASS`; deferred items |
| `/check-ui plans/fixes/atlas-species-search <base-branch> <url>` | | | Fresh build; Must-Fix resolved and re-checked to `PASS` |
