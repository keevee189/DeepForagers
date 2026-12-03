# Design & Requirements: Unique Routes to Experiences

- **ID:** `unique_routes_to_experiences`
- **Status:** `Implemented` (pending post-implementation testing & validation before archival)

---

## 1. Problem Statement

DeepForagers currently has no URL routing: [app.ts](../../../ts/app.ts) boots into the default landing state without reading `window.location`, and [server.ts](../../../ts/server.ts) (`resolveAllowedStaticRelPath`) only maps `/` to `index.html`. As a result:

1. Automated browser tests (e.g., Playwright / Chrome DevTools sweeps) cannot jump directly to a specific Hero Diver, Rare Ocean Episode, or subsidiary view in a single page load.
2. Page refreshes reset the user back to the default landing screen.
3. Experiences and subsidiary pages cannot be bookmarked or shared via deep link.

---

## 2. Scope & Non-Goals

### In Scope (Routable Views)
1. **Landing / World Atlas (`/`):** Default world view (`welcomeOverlay` visible, atlas zoomed out).
2. **Zoomed Atlas Region (`/?atlas=<regionId>`):** Subsidiary view on the Welcome/Atlas screen when zoomed into a geographic region (e.g., `peninsula_scotia`, `ross_sea`, `california_current`, `gulf_florida`, etc. from [atlasMap.ts](../../../ts/atlasMap.ts)).
3. **Hero Diver Experience (`/?diver=<DiverSpecies>&mode=<HeroMode>`):**
   - `DiverSpecies`: `whale | seal | weddell | narwhal | penguin`
   - `HeroMode`: `typical | deep | sleep` (defaults/normalizes to `typical` if omitted or legacy `random`)
4. **Rare Ocean Episode (`/?episode=<RareEpisodeId>`):**
   - All 18 `RareEpisodeId` values from [types.ts](../../../ts/types.ts): `brinicle`, `hydrothermal`, `whalefall`, `dvm`, `bubble_net`, `orca_wave_wash`, `brine_pool`, `barreleye_thief`, `thresher_whip`, `blue_whale_gulp`, `iguana_cold_dive`, `swordfish_bullet_time`, `gannet_plunge_dive`, `cuttlefish_hypnosis`, `mantis_shrimp_strike`, `manta_ricochet`, `electric_ray_battery`, `hammerhead_breath_hold`.
5. **Field Guide Subsidiary Page (`view=guide` + optional `tab=<GuideTab>`):**
   - `GuideTab`: `prey | neighbors | adaptations`
   - Can be opened standalone from Landing (`/?view=guide&tab=prey`) or layered over an active experience (`/?episode=thresher_whip&view=guide&tab=adaptations`) without resetting the underlying dive.
6. **Optional Test / Deep-Link State Flags (One-Shot, Non-Destructive):**
   - `xray=1` (or `xray=0`) — explicitly sets Radiographic X-Ray on load; when omitted (`null`), the user's saved X-Ray preference is preserved.
   - `chapter=1..4` — jumps directly to a specific episode chapter on load (for deterministic visual/snapshot testing).
   - Both `xray` and `chapter` are one-shot load flags and are stripped from the canonical URL after initial hydration so normal browsing URLs stay clean.

### Out of Scope (Not Routed)
- **Click-triggered text/fact modals** (`factPopup` / hotspot tooltips), **Settings/Shortcuts popovers**, **Gemini drawer**, and **Cinema Mode** remain ephemeral UI overlays and do **not** alter the URL.

---

## 3. URL Scheme Choice: Query Parameters

Use **query-parameter routing** (`URLSearchParams`) on `/` rather than path segments (`/episode/...`):

- **Zero server rewrite fragility:** Static servers, relative asset paths (`styles.css`, `dist/app.js`, `audio/narration/*.wav`), and the service worker in [sw.ts](../../../ts/sw.ts) continue working without path-resolution changes.
- **Composable subsidiary state:** Layering `view=guide&tab=adaptations` on top of `?episode=thresher_whip` is trivial and preserves the parent experience URL cleanly.
- **Canonical normalization:** Unknown or invalid query params (including unrecognized parameters such as `utm_*`) are stripped and fall back gracefully to the canonical route using `history.replaceState`.

---

## 4. Keyboard Navigation & `Esc` Hierarchy Requirements

1. **Full Keyboard Navigation Preserved (SPA Transitions Only):**
   - All route updates use `history.pushState` / `history.replaceState` and a `window` `popstate` listener—never full document reloads.
   - All `window` `keydown` shortcuts (`Space`, `S`, `X`, `M`, `N`, `F`, `G`, `R`, `H`, `?`, `1–4`, `Esc`) in [app.ts](../../../ts/app.ts) remain mounted and active.
   - Route transitions must blur any previously focused trigger inside a newly hidden view so `Space` or `Enter` never fires a hidden control.
2. **Deterministic `Esc` Parent Routing (Never `history.back()`):**
   - Deep-linking directly to `/?episode=thresher_whip` in a fresh tab has no prior browser history entry, so `Esc` **must not** call `history.back()`.
   - Instead, `Esc` continues to pop the logical UI hierarchy in [app.ts](../../../ts/app.ts):
     - On Welcome/Atlas: `atlas.isZoomedIn()` → `atlas.zoomToWorld()` → sync URL to `/`.
     - Inside an experience: `settingsPopover` → `shortcutsPopover` → `guideOverlay` (closing restores parent `?episode=...` or `?diver=...` URL without resetting the dive) → `completeOverlay` → `geminiDrawer` → `factPopup` → `cinemaMode` → `_returnToLandingHome()` (syncs URL to `/`).
3. **Browser Back / Forward (`popstate`):**
   - Navigating Back/Forward triggers a single `applyRoute(parseRoute(window.location.search))` handler that reconciles the active view (or closes `guideOverlay` if returning from `view=guide` to the parent experience).

---

## 5. Architecture & Planned File Mapping

```mermaid
flowchart TD
  A["window.location.search / popstate"] --> B["parseAppRoute() (pure parser + validator)"]
  B --> C{"Route Kind"}
  C -- "landing" --> D["Welcome Overlay + World Atlas"]
  C -- "atlas" --> E["Welcome Overlay + zoomToRegion(regionId)"]
  C -- "diver" --> F["startNewTrip(mode) for DiverSpecies"]
  C -- "episode" --> G["_startEpisodeTrip(episodeId)"]
  B --> H{"view=guide?"}
  H -- "yes" --> I["Open guideOverlay (and tab) over current view"]
  J["UI Click / Esc / Shortcut"] --> K["State Transition"]
  K --> L["syncRouteUrl(route, push|replace)"]
```

- **New module `ts/routing.ts`:**
  - Pure `AppRoute` discriminated union, `parseAppRoute(search: string)`, and `serializeAppRoute(route: AppRoute): string` functions—100% unit-testable in Node without DOM dependencies.
- **`ts/app.ts`:**
  - Read `parseAppRoute(window.location.search)` on startup instead of unconditionally showing the default landing state.
  - Sync URL (`pushState` for top-level experience/guide/atlas transitions; `replaceState` for tab/mode normalization) whenever the user enters an experience, switches divers/episodes/modes, opens/closes the Field Guide, zooms an atlas region, or presses `Esc` back to a parent view.
  - Attach `window.addEventListener('popstate', ...)` guarded by an internal `isApplyingRoute` flag to avoid feedback loops.
- **`tests/routing.test.ts`:**
  - Unit tests covering every `DiverSpecies`, `DiveMode`, all 18 `RareEpisodeId` values, `view=guide` + `GuideTab`, `atlas=<regionId>`, optional `xray`/`chapter` flags, round-trip serialization, and invalid/malformed query fallback.

---

## 6. Verification Plan (When Approved)

1. `npm run typecheck && npm run build && npm test` (including `tests/routing.test.ts`).
2. Manual/browser check verifying:
   - Direct load of `/?episode=thresher_whip`, `/?diver=whale&mode=deep`, `/?atlas=ross_sea`, and `/?episode=brinicle&view=guide&tab=adaptations`.
   - `Esc` from Field Guide restores parent experience URL without restarting simulation; second `Esc` returns to `/` (Landing).
   - `Esc` from zoomed Atlas region returns to `/`.
   - Browser Back/Forward (`popstate`) transitions cleanly.
