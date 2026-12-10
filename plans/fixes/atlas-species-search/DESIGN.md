# Fix Spec: Expedition Atlas Species Search (`atlas-species-search`)

> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` with `Status: Exploring`. Do not modify production code until signed off (*"Fix spec approved"*). Keep in `plans/fixes/<id>/` after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixed/<id>/`).

**Status: Exploring** — Awaiting design sign-off (*"Fix spec approved"*).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Exploring | 2026-12-10 | Map-first species search with live pin/cluster glow, direct launch on lit pin click, and layered `Esc` stack. |
| Implemented | Pending | | Commit (`fix(atlas-species-search): implemented`): |
| Archived | Pending | | |

- **Track:** `Track A — UI / Routing / State` (`Track B` is `N/A — no simulation, canvas renderer, or X-Ray changes`).

---

## 1. Problem & Root Cause

With 30+ expeditions across **Hero Divers** and **Deep-Sea Stories**, most locations are grouped into habitat clusters (and macro-region orbs on narrow `< 700 px` viewports) in `ts/atlasMap.ts` and `ts/ui/controllers.ts`. Users looking for a specific marine mammal, fish, or cephalopod currently have to click through multiple clusters and individual pins to discover where it lives and launch it.

---

## 2. Proposed Fix & Files Touched

### Map-First Spatial Search UX
1. **Pure Species & Alias Filter (`ts/atlasMap.ts`):**
   - Export pure helpers (`matchAtlasExpedition`, `filterAtlasExpeditions`) matching case-insensitive substring/token queries across:
     - Common species names and kid-friendly aliases (e.g., `"killer whale"` → Orca, `"whale"` → Sperm Whale / Blue Whale / Humpback Whale / Cuvier's Beaked Whale / Whale Fall, `"humboldt"` → Humboldt Squid, `"seal"` → Elephant Seal / Weddell Seal).
     - Expedition title, scientific name, and habitat/region label.
2. **Compact Search Bar in `.atlas-toolbar` (`index.html`, `styles.css`):**
   - Add a compact search input (`/` hotkey when on the Atlas landing page, never hijacking Gemini chat or active dives), live match-count badge (e.g. `3 matches` or `1 match • Enter to launch`), and `×` clear button.
   - Inline pill on desktop; clean collapsible/full-width row on narrow viewports (`< 700 px`) so it never crowds `Screensaver` or `Atlas / All`.
3. **Live Spatial Highlighting (`ts/ui/controllers.ts`):**
   - As the user types, **the map camera stays steady** (no mid-word auto-zooming).
   - Matching standalone pins and parent cluster orbs **glow brightly**, and matching cluster orbs display their **matched count** instead of the total cluster count.
   - Non-matching pins and cluster orbs dim down (`~15%` opacity) and ignore pointer clicks (`pointer-events: none`) so users never misclick.
   - When the user is in `☰ All` list view, the same filter helper filters the expedition cards cleanly.
4. **Direct Actions While Search Is Active (`ts/ui/controllers.ts`, `ts/app.ts`):**
   - **Click a glowing cluster orb:** Zooms deeper into that region with the search filter still active, so only the matching pin(s) inside are lit.
   - **Click a glowing expedition pin:** Launches that diver/episode directly.
   - **Press `Enter` when narrowed to 1 match:** Launches that single matched expedition directly (whether currently on World View or inside a cluster).
5. **Layered `Esc` Stack (`ts/app.ts`, `ts/ui/controllers.ts`):**
   - Handled consistently even when the search input has focus:
     1. Zoomed inside a cluster/sub-cluster with an active search → **1st `Esc`** steps out one level (`stepOutCluster()`, back to parent macro-region or World Atlas) **with the search query and lit results preserved**.
     2. Back on the World Atlas with an active search → **next `Esc`** (or clicking `×`) clears the search query and restores the full un-filtered Atlas.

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
- [ ] **Omitted vs. Explicit Inputs (Tri-State):** Search filter is ephemeral UI state and never mutates `?atlas=` / `?episode=` URL deep-link restoration or `localStorage` preferences when omitted.
- [ ] **Idempotency & Re-Entry:** Typing or clearing search while already on World View or inside a cluster preserves the active cluster view (`stepOutCluster()` steps out cleanly without resetting search until World View `Esc` or `×`).
- [ ] **History & Focus Hygiene:** Search filtering and `Esc` clear push zero browser history entries; closing/clearing search or launching an expedition blurs/moves focus cleanly out of hidden elements.

### Track B — Visual, Simulation & Standards Retrofit
`N/A — no simulation, canvas renderer, or X-Ray changes.`

---

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | |
| Live browser check (`1280×800` & `390×844`; `/` search, cluster zoom, direct pin launch, layered `Esc`) | | | |
| Local checkpoint commit (`fix(atlas-species-search): implemented`) | | | Clean git tree before review |
| `/check-code <base-branch> plans/fixes/atlas-species-search` | | | Reviewed sha; Must-Fix resolved and re-checked to `PASS`; deferred items |
| `/check-ui plans/fixes/atlas-species-search <base-branch> <url>` | | | Fresh build; Must-Fix resolved and re-checked to `PASS` |
