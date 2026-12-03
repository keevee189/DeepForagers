# Response to Claude Review: Unique Routes to Experiences

- **In response to:** [claude-review.md](./claude-review.md)
- **Design spec:** [DESIGN.md](./DESIGN.md)
- **Branch:** `20261202_unique_routes_to_experiences`
- **Verification:** `npm run typecheck && npm run build && npm test` — **189 / 189 tests passing across 37 suites**

---

## 1. Summary of Claude's Findings

Claude verified the build (`188` tests passing at review time) and live browser behavior, identifying:
- **Confirmed bugs:**
  1. **Back/Forward (`popstate`) on Field Guide restarts the dive** (`_applyRoute` unconditionally called `startNewTrip` without checking whether the target experience was already running).
  2. **Deep links override saved X-Ray setting** (omitted `xray` param defaulted to `false` and overwrote `this.state.xrayMode`).
  3. **Field Guide open/close floods browser history** (both open and close called `pushState`).
  4. **`mode=random` mismatch** between the URL, the UI profile strip (`Typical | Deep | Sleep`), and `this.selectedMode` not being coerced on Atlas launch.
- **Maintainability & test gaps:**
  - Duplicate launch and mode-coercion logic in `ts/app.ts` (and a perceived duplicate `_syncUrl('push')` call).
  - Missing parser edge cases (`sleep`, `xray=true`, precedence, prototype keys, invalid chapters, `view=other`, `view=guide` without `tab`), hand-copied `ALL_EPISODES` in `tests/routing.test.ts`, and lack of route-reconciliation tests.
  - Undocumented one-shot `xray`/`chapter` behavior and startup query-param normalization in `DESIGN.md`.
  - Minor/low-priority items: `F` key disabled on Landing while `?view=guide` works there, out-of-scope 1-line copy edit in `ts/episodes.ts:536`, and `VALID_EPISODES` / `VALID_ATLAS_CLUSTERS` restating keys in `ts/routing.ts`.

---

## 2. Items Fixed & Corrective Actions Applied

1. **Same-experience `popstate` guard (`ts/routing.ts`, `ts/app.ts`):**
   - Added pure `isSameRouteExperience(current, target)` in `ts/routing.ts`.
   - Updated `_applyRoute` in `ts/app.ts` to compare the target route against `_buildCurrentRoute()`. When the active diver+mode or episode already matches, `startNewTrip` is skipped and only `guideOverlay` (plus explicit `xray`/`chapter` if provided) is reconciled.
2. **Tri-state `xray` preserving saved X-Ray setting (`ts/routing.ts`, `ts/app.ts`):**
   - Changed `AppRoute.xray` from `boolean` to `boolean | null` (`1`/`true` → `true`, `0`/`false` → `false`, omitted → `null`).
   - Added `resolveAppliedXray(savedXray, routeXray)` and updated `_applyRoute` so omitted `xray` (`null`) preserves `this.state.xrayMode`.
3. **Eliminated Field Guide history flooding (`ts/app.ts`):**
   - Switched `btnGuide` and `btnCloseGuide` click handlers to `_syncUrl('replace')` (matching `.tab-btn`), so toggling `F` / `Esc` adds `0` extra history entries.
4. **Dropped `'random'` from `HeroRouteMode` & unified mode coercion (`ts/routing.ts`, `ts/app.ts`):**
   - Removed `'random'` from `HeroRouteMode` (`'typical' | 'deep' | 'sleep'`) so `?mode=random` normalizes to `'typical'`, matching the 3 UI profile buttons.
   - Exported `coerceHeroRouteMode(...)` in `ts/routing.ts` and replaced all 4 inline mode-coercion checks in `ts/app.ts` (`onLaunchDiver`, `_replayCurrentExperience`, `_syncProfileLabels`, `_buildCurrentRoute`).
5. **Extracted shared experience launch helper (`ts/app.ts`):**
   - Added `_launchExperience(target)` and routed `onLaunchDiver`, `onLaunchEpisode`, and `_applyRoute` through it, eliminating duplicated init/modal-close/launch code.
   - *(Note on duplicate `_syncUrl('push')`: `startNewTrip` returns early after calling `_startEpisodeTrip`, so only one `_syncUrl('push')` executes per trip launch.)*
6. **Expanded unit & reconciliation tests (`tests/routing.test.ts`):**
   - Derived `ALL_EPISODES` dynamically from `Object.keys(EPISODE_CATALOG)`.
   - Added tests for all 3 `HeroRouteMode` values, `?mode=random` → `'typical'` normalization, tri-state `xray` (`1`/`true`/`0`/`false`/omitted), `episode > diver > atlas` precedence, prototype keys (`__proto__`, `constructor`, `toString`), invalid chapters (`0`, `5`, `03`, `99`), `view=other`, `view=guide` without `tab`, `isSameRouteExperience`, and `resolveAppliedXray`.
7. **Updated `DESIGN.md` documentation (`plans/fixes/unique_routes_to_experiences/DESIGN.md`):**
   - Documented that `xray` and `chapter` are one-shot load flags stripped after hydration, `HeroMode` is `typical | deep | sleep`, and unknown query parameters (e.g. `utm_*`) are normalized away on startup.

---

## 3. Items Chosen Not to Fix

1. **Using `history.back()` when closing the Field Guide (Punch List #3):**
   - **Resolution reason:** Consultation with developer.
   - **Rationale:** The History API does not provide a reliable way to inspect the previous history entry's URL, and calling `history.back()` risks leaving the app or hitting stale state on deep links. Using `replaceState` for both opening and closing the Field Guide eliminates history flooding (`0` extra entries) while keeping `Esc` 100% deterministic.
2. **Enabling `F` to open the Field Guide on the Landing/Atlas screen:**
   - **Resolution reason:** Consultation with developer.
   - **Rationale:** On Landing (`.is-onboarding`), `.top-bar` and `#btn-guide` are intentionally hidden because the Polar Field Guide tracks in-dive species discoveries (whereas Landing's List View serves as the expedition launcher). Keeping `F` scoped to active dives matches the visible UI.
3. **Moving the 1-line copy edit (`ts/episodes.ts:536`) off this branch (Punch List #8):**
   - **Resolution reason:** Consultation with developer.
   - **Rationale:** The change was explicitly requested during this session, is already committed and verified, and splitting it onto a separate branch would create unnecessary churn.
4. **Deriving `VALID_EPISODES` / `VALID_ATLAS_CLUSTERS` dynamically in `ts/routing.ts`:**
   - **Resolution reason:** Consultation with developer.
   - **Rationale:** `Record<RareEpisodeId, true>` and `Record<AtlasClusterId, true>` already enforce compile-time exhaustiveness while keeping `ts/routing.ts` decoupled from `ts/episodes.ts` (9,400+ lines).
