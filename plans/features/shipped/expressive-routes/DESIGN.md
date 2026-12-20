# Feature Spec: Expressive Routes & Share Episode (`expressive-routes`)

> **How to use:** Copy to `plans/features/<id>/DESIGN.md` with `Status: Exploring`. *"Spec approved"* moves `Fix Spec` to `Implementation Ready` and commits the spec locally (`spec(<id>): approved`), then stops. Do not modify production code until *"Start implementation"* (Phase 2a). Keep in the active folder after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/features/shipped/<id>/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-19 | *"spec approved."* — ready for Phase 2a |
| 2a — Build & Polish | Complete | 2026-12-20 | Trigger: *"/build do you want to take a crack at the implementation of #1 ."* |
| 2b — Checkpoint & Review | PASS | 2026-12-20 | Commit (`feat(expressive-routes): implemented`): `bf419d6` |
| Archived | Implemented | 2026-12-20 | `"/ship-build"` — archived to `plans/features/shipped/expressive-routes/` |

- **Track:** `Track A — UI / Routing / State` *(Track B: `N/A — no simulation, physics, canvas creature rendering, or narration changes`)*
- **Decision Log:**
  - `2026-12-19` · Ideation · Extend existing `diver`/`episode` routes with three tri-state flags: **`hud=0|1`**, **`commentary=0|1`**, and **`audio=0|1`** alongside existing `chapter=1..4` and `xray=0|1` · Rejected: `cinema=1|0` (less intuitive to link recipients than `hud=0|1`), `speed` & `paused` in v1 (extra edge-case surface without clear first-release need) · Keeps the contract minimal, readable, and independent (`?commentary=1&audio=0` works).
  - `2026-12-19` · Ideation · Show a tiny **autoplay-unlock pill** (`"Tap screen for narration & ocean sounds"` / `"Tap screen for episode narration"` / `"Tap screen for ocean sounds"`) only when the URL explicitly requests `audio=1` and/or `commentary=1` while browser audio is locked; dismiss on first tap/click anywhere · Rejected: silent arming (looks broken on `hud=0` shares if visitor never clicks) · Clear feedback even in Cinema Mode.
  - `2026-12-19` · Ideation · **Session-only URL overrides** — omitted params (`null`) preserve saved `localStorage` preferences; explicit URL flags override in memory only (`persist: false`), manual toggles save normally, `Esc` exits `hud=0`, and leaving the experience restores saved preferences · Rejected: overwriting `localStorage` on load (opening a friend's muted link shouldn't permanently mute future visits) · Matches existing `resolveAppliedXray` pattern.
  - `2026-12-19` · Ideation · **Live address bar mirroring (`history.replaceState`)** with compact **defaults-omitted** URLs · Rejected: static URL bar while toggling (surprises power users; breaks direct `Cmd+C` sharing & refresh preservation) · Zero Back-button spam while always reflecting live state.
  - `2026-12-19` · Ideation · Add **`Share Episode`** inside the top-right **Explorer Menu** (`#explorer-menu-popover`, alongside `Field Guide`, `Ocean Passport`, `Settings`) — emits the **explicit 5-flag snapshot URL** (`chapter`, `xray`, `hud`, `commentary`, `audio`) via `navigator.share` on mobile or clipboard copy + toast on desktop · Rejected: extra icon on the dive HUD (adds visual clutter); relying on default-omitted bar alone (recipients' own saved defaults could differ from sender's view) · Zero HUD clutter and faithful cross-device sharing.
  - `2026-12-20` · Spec Patch · Simplify URL flag persistence so explicit `audio=0|1`, `commentary=0|1`, and `xray=0|1` flags persist directly to `localStorage` (last-viewed state wins), removing session-only override tracking and Atlas-return restoration; `hud=0` (Cinema Mode) remains session-only (exits on `Esc` or returning to Atlas). Also retain `'true'`/`'false'` parsing in `parseBinaryFlag` for backward compatibility with existing `xray` tests, and preserve `?test=true` / `?mockVoice` in `syncLiveRouteUrl()`. *(User: "can we make all of this easier, by just keeping the last viewed state in local storage, even if it comes from a url from your friend. seems like unncessary complication for not a very clearly served use case.")*
  - `2026-12-20` · Phase 2a Polish · Add tri-state **`speed=0.5|1|1.5|2`** to `diver`/`episode` routes (omitted when `1` in compact live `replaceState`, emitted as the 6th explicit flag in `Share Episode`, persisted to `localStorage` as last-viewed state, and suppressing the commentary portion of the autoplay-unlock pill when effective speed is `2×`). Also anchor `#share-toast` top-right below `#btn-explorer-menu` so it never overlaps the top-center zone pill. *(User: "i inspected and found that the speed is not part of the url param. it makes sense to also add that , right?" → "yes please")*

## 1. Problem & Root Cause
- [ts/routing.ts](../../../../ts/routing.ts) already parses, serializes, and applies `chapter=1..4` and `xray=0|1` on `diver` and `episode` routes (`resolveAppliedXray`), but lacks URL parameters for **HUD visibility (`hud=0|1`)**, **Documentary Voiceover (`commentary=0|1`)**, and **Ocean & Sonar Audio (`audio=0|1`)**.
- Live toggles (`X`, `H`, `M`, `N`, chapter jumps) do not mirror back to `window.location` via `history.replaceState`, so `Cmd+C` from the address bar or reloading the page does not preserve the exact view state.
- Users have no in-app **`Share Episode`** action to copy or share a moment link containing all five flags explicitly.
- Browsers block unmuted autoplay on fresh shared links with `?audio=1` or `?commentary=1`, leaving recipients unsure why sound has not started (especially in `hud=0` Cinema Mode).

## 2. Proposed Fix & Files Touched

### A. Route Schema & Tri-State Helpers (`ts/routing.ts`)
- Extend both `diver` and `episode` variants of `AppRoute` with:
  - `readonly hud: boolean | null` (`0` → Cinema Mode ON, `1` → HUD visible, `null` → omitted)
  - `readonly commentary: boolean | null` (`0` → narrator OFF, `1` → narrator ON, `null` → omitted)
  - `readonly audio: boolean | null` (`0` → ocean/sonar audio OFF, `1` → audio ON, `null` → omitted)
  - `readonly speed: PlaybackSpeed | null` (`0.5 | 1 | 1.5 | 2`, `null` → omitted)
- Reuse one pure `parseBinaryFlag(raw: string | null): boolean | null` helper for `xray`, `hud`, `commentary`, and `audio` (`'1' | 'true'` → `true`, `'0' | 'false'` → `false`, anything else → `null`), while `serializeAppRoute` always emits canonical `'1'` / `'0'`.
- Add `parseSpeedFlag(raw: string | null): PlaybackSpeed | null` (`'0.5' | '1' | '1.5' | '2'`, anything else → `null`).
- Add pure resolver helpers mirroring `resolveAppliedXray`:
  - `resolveAppliedFlag(saved: boolean, routeFlag: boolean | null): boolean`
  - `resolveAppliedSpeed(saved: PlaybackSpeed, routeSpeed: PlaybackSpeed | null): PlaybackSpeed`
- Add serialization mode option to `serializeAppRoute(route, options?: { explicitFlags?: boolean })`:
  - **Default (`explicitFlags: false`, used for live `replaceState`):** compact defaults-omitted query string (omits values equal to the experience default — X-Ray defaults **on**, so the compact form emits `xray=0`, along with `hud=0`, `commentary=0`, `audio=0`, `speed=0.5`, `chapter=2..4`).
  - **Explicit (`explicitFlags: true`, used by `Share Episode`):** emits all 6 flags (`chapter`, `xray`, `hud`, `commentary`, `audio`, `speed`) so recipients always see the sender's exact setup regardless of their own saved `localStorage` preferences.
- Keep `isSameRouteExperience()` ignoring `guideTab`, `xray`, `chapter`, `hud`, `commentary`, `audio`, and `speed` so `popstate` or live flag updates never restart an active dive.

### B. URL Flag Application & Persistence (`ts/app/routing.ts`, `ts/app/settings.ts`)
- Apply explicit URL flags on route entry with `persist: true` (last-viewed state wins):
  - `applySoundEnabled(host, targetAudio, true)`
  - `applyNarratorEnabled(host, targetCommentary, true)`
  - persist explicit `xray` via `persistUserSettings(host)`
  - `setCinemaMode(host, !targetHud)` (`hud=0` stays session-only and exits on `Esc` or returning to Atlas via `returnToLandingHome`)
- Omitted flags (`null`) preserve saved `localStorage` preferences via `resolveAppliedFlag` / `initSavedSettings`.
- Keep `commentary` and `audio` strictly independent so `?commentary=1&audio=0` works as specified.
- Manual toggles (`H` / `M` / `N` / `X`) continue to save normally (`persist: true`).
- `Esc` continues to exit `hud=0` Cinema Mode.

### C. Live Address Bar Mirroring (`history.replaceState`)
- Add a single `syncLiveRouteUrl()` helper invoked after experience load and whenever the active chapter, X-Ray, Cinema Mode (`hud`), narrator (`commentary`), or sound (`audio`) changes during an active dive/episode.
- Uses `history.replaceState` with the compact defaults-omitted `serializeAppRoute(currentRoute)` so Back-button history is never polluted.
- Skip `replaceState` during Episode Highlights / Screensaver playback so preview clips do not overwrite the underlying route.
- Preserve active QA query flags (`?test=true`, `?mockVoice=...`) when running `history.replaceState`.

### D. Autoplay-Unlock Pill (`audio=1` / `commentary=1`)
- Track whether the initial route load explicitly requested `audio === true` and/or `commentary === true`.
- If either is explicitly `true` and browser audio is still locked (unactivated `AudioContext` / autoplay-blocked narration), display a small, non-blocking bottom-center pill (visible even under `hud=0` Cinema Mode, `z-index` below modals) with tailored copy:
  - Both: **`"Tap screen for narration & ocean sounds"`**
  - Commentary only: **`"Tap screen for episode narration"`**
  - Audio only: **`"Tap screen for ocean sounds"`**
- On the first `pointerdown` or key gesture anywhere on the page (or clicking the pill), unlock audio, start any armed sound/narration, and dismiss the pill immediately.
- Never show the pill when neither `audio=1` nor `commentary=1` was explicitly in the URL.

### E. `Share Episode` in Explorer Menu (`index.html`, `ts/app/bindings.ts`)
- Add a **`Share Episode`** `.explorer-menu-item` inside `#explorer-menu-popover` (right below `Ocean Passport` and above `Settings`).
- Clicking **`Share Episode`**:
  1. Builds the absolute **explicit 5-flag URL** (`serializeAppRoute(liveSnapshot, { explicitFlags: true })`).
  2. On devices supporting `navigator.share`, invokes the native share sheet (cancelling silently on `AbortError`).
  3. Otherwise copies via `navigator.clipboard.writeText()` (with clean fallback if denied) and shows a brief **`"Link copied!"`** toast.
  4. Closes `#explorer-menu-popover` cleanly and returns focus to `#btn-explorer-menu`.

### Exact Files Likely Touched
- `ts/routing.ts` — extend `AppRoute`, add `parseBinaryFlag`, `resolveAppliedFlag`, and `explicitFlags` serialization option.
- `ts/app/routing.ts` — apply explicit `hud` / `commentary` / `audio` flags (persisting `commentary`/`audio`/`xray` as last-viewed state; keeping `hud=0` session-only), add `syncLiveRouteUrl()` via `replaceState` (preserving `?test=true`/`?mockVoice`).
- `ts/app/settings.ts` — wire `syncLiveRouteUrl()` on `applySoundEnabled`, `applyNarratorEnabled`, `setCinemaMode`, and X-Ray toggles.
- `ts/app/bindings.ts`, `ts/app/domCache.ts` — wire `#btn-share-episode` and autoplay-unlock pill element/listeners.
- `index.html`, `styles.css` — add **`Share Episode`** item in `#explorer-menu-popover`, tiny autoplay-unlock pill markup/styling (visible in `.cinema-mode`), and copy-link toast reuse.
- `tests/routing.test.ts` — unit tests for parsing/validation, defaults-omitted vs. explicit 5-flag serialization, `isSameRouteExperience`, and `resolveAppliedFlag`.
- `README.md`, `REQUIREMENTS.md` — document the new expressive URL flags and `Share Episode` action.
- `ts/audio.ts`, `ts/icons.ts`, `ts/ui/controllers/domRefs.ts`, `tests/ui/smoke.ui.ts` — `isLocked()` helper, share/volume icons, DOM refs, and Playwright smoke coverage.

## 3. Track Checklists

### Track A — UI, Routing & State Edge Cases
- [x] **Omitted vs. Explicit Inputs (Tri-State):** Omitted flags (`null`) preserve saved `localStorage` preferences; invalid values (e.g. `hud=yes`, `audio=2`) parse safely to `null`. Explicit `audio`/`commentary`/`xray` flags persist as last-viewed state while `hud=0` stays session-only.
- [x] **Idempotency & Re-Entry:** `isSameRouteExperience` ignores `hud`, `commentary`, `audio`, `chapter`, `xray`, and `guideTab` so live `replaceState` or `popstate` on the same experience never restarts the dive.
- [x] **History & Focus Hygiene:** Live mirroring uses `history.replaceState` (zero Back-history spam). `Esc` exits `hud=0` Cinema Mode. Closing `#explorer-menu-popover` after `Share Episode` returns focus to `#btn-explorer-menu`.
- [x] **Panel-Swap Consistency:** `Share Episode` reuses the exact `.explorer-menu-item` row styling in `#explorer-menu-popover`; autoplay-unlock pill remains visible inside `.cinema-mode`, stays unobtrusive on both `1280×800` desktop and `390×844` mobile, and never overlaps modals.

### Track B — Visual, Simulation & Standards Retrofit
- `N/A — no simulation, physics, canvas creature rendering, or narration changes`

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-20 | 568 / 568 pass (89 suites, 0 failed) |
| Live browser check (`1280×800` & `390×844`; URL flags, `replaceState`, `Esc`, `Share Episode`, autoplay pill) | PASS | 2026-12-20 | Built-in browser + Playwright (`--autoplay-policy=document-user-activation-required`) on `http://localhost:8129`; 0 console/page/network errors |
| Local checkpoint commit (`feat(expressive-routes): implemented`) | PASS | 2026-12-20 | `bf419d6` (clean tree on `20261220-expressive-routes`) |
| `/check-code 20261220 plans/features/expressive-routes` | PASS | 2026-12-20 | Reviewed `bf419d6`; Must-Fix: 0; Should-Fix → `expressive-routes-6flag-comments`, `autoplay-unlock-skip-mute-click` |
| `/check-ui plans/features/expressive-routes 20261220 http://localhost:8129` | PASS | 2026-12-20 | Reviewed `bf419d6` (built from `bf419d6`) on `:8129` + Playwright autoplay-blocked check for T2 `history.length`, T5, T6; Must-Fix: 0; Should-Fix → `settings-popover-locator-visibility` |
| `/check-feature plans/features/shipped/expressive-routes http://localhost:8124` | PASS | 2026-12-20 | Reviewed c2765f6 on 20261220 (Claude :8124); Must-Fix: 0; Should-Fix: share fallback focus loss, silent double copy failure; report: plans/code_reviews/20261220_expressive-routes_feature_check/report.md; deferred: none — S1/S2 fixed and verified via npm test + npm run test:ui |
