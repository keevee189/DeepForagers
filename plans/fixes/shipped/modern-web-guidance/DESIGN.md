# Fix Spec: Modern Web Guidance Audit Remediation (`modern-web-guidance`)

> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` with `Status: Exploring`. Do not modify production code until signed off (*"Fix spec approved"*). Keep in `plans/fixes/<id>/` after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixes/shipped/<id>/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Approved | 2026-12-05 | "Fix spec approved" — 5 commits on `20261205_modern_web_guidance` |
| Fix Spec (Round 2: A1–A5) | Approved | 2026-12-05 | "Fix spec approved" — Commits 6–10 (`42ddaa6`..`b44a6a1`) on `20261205_modern_web_guidance` |
| Implemented | Done (Rounds 1 & 2) | 2026-12-05 | Round 1: `199c9dd`..`5953100`; Round 2: `42ddaa6`, `d581ab4`, `7c60049`, `73245ba`, `b44a6a1` |
| Archived | Done | 2026-12-05 | "verfied, archive the fix" → moved to `plans/fixes/shipped/modern-web-guidance/` |

- **Track:** `Both` (`Track A — UI / Routing / State` and `Track B — Visual / Simulation / Retrofit`)
- **Governing standards (if Track B):** [`canvas-callouts-spec.md`](../../../../rules/standards/canvas-callouts-spec.md), [`dimensional-rendering-spec.md`](../../../../rules/standards/dimensional-rendering-spec.md), [`episode-pacing-and-continuity-spec.md`](../../../../rules/standards/episode-pacing-and-continuity-spec.md), [`episode-platform-and-ux-spec.md`](../../../../rules/standards/episode-platform-and-ux-spec.md)

---

## 1. Problem & Root Cause

Audit findings recorded in [`plans/code_reviews/20261205_modern_web_guidance/findings.md`](../../../code_reviews/20261205_modern_web_guidance/findings.md) identified five performance, accessibility, and platform modernization gaps against `/modern-web-guidance` (`motion` and `performance` guides):

1. **Webfont preloading & canvas font readiness (Medium):** `index.html:1–16` has no `<link rel="preload" as="font" type="font/woff2" crossorigin>` for the three local `.woff2` fonts (`outfit-latin.woff2`, `plus-jakarta-sans-latin.woff2`, `nunito-latin.woff2`), delaying discovery until `styles.css?v=60` is parsed and risking frame-1 canvas pill width measurement against fallback font metrics.
2. **`prefers-reduced-motion` consistency & live updates (Medium):** `ts/renderer.ts` reads `matchMedia('(prefers-reduced-motion: reduce)').matches` only once in the constructor (`prefersReducedMotion`), ignoring mid-session OS changes; `ts/app.ts:344` stores `this.reducedMotionQuery` without a `'change'` listener; `ts/ui/controllers.ts:446` checks `.matches` ad hoc; and `styles.css` spreads reduced-motion rules across 5 separate `@media` blocks rather than a unified policy.
3. **Per-frame Canvas2D gradients, `shadowBlur`, and DOM `backdrop-filter` (High):** `ts/render/episodes.ts` has 174 `createLinearGradient`/`createRadialGradient` calls and 2 `shadowBlur` calls (lines `13812`, `14890`), and `ts/renderer.ts` has 41 gradient calls—allocating per-frame gradients inside the 60 Hz loop despite `Renderer` already having `localGradCache` and `drawGlowSprite`. Meanwhile, `styles.css` uses 38 `backdrop-filter` declarations over the full-screen 60 FPS `<canvas>`.
4. **Monolithic episode renderer bundle (Medium):** `dist/render/episodes.js` is `682K` (`ts/render/episodes.ts` is 18,755 lines) and is statically imported upfront even though users view one episode at a time.
5. **Hand-rolled modal/popover overlays vs. native `<dialog>` / `[popover]` (Low–Medium):** `index.html` implements 7 overlays/popovers as `<div class="... hidden" role="dialog">` (`#settings-popover`, `#shortcuts-popover`, `#atlas-preview-card`, `#complete-overlay`, `#fact-popup`, `#gemini-drawer`, and the onboarding/field-guide dialog), requiring manual `hidden` toggling, `Esc` stacking, backdrop handling, and focus restoration in `ts/ui/controllers.ts`.

---

## 2. Proposed Fix & Files Touched

Executed as **5 separate commits** (in priority order below) on branch `20261205_modern_web_guidance`, with `npm run typecheck && npm run build && npm test` plus a targeted browser smoke check after each commit, and a single combined `/check-code` + `/check-ui` pass at the end.

### Commit 1 — Webfont Preloading & Canvas Font Readiness (Finding #3)
- **`index.html`:** Add `<link rel="preload" href="/fonts/outfit-latin.woff2" as="font" type="font/woff2" crossorigin />`, `plus-jakarta-sans-latin.woff2`, and `nunito-latin.woff2` in `<head>` before `styles.css?v=60`.
- **`ts/renderer.ts` / `ts/render/hudLayout.ts` (as needed):** Ensure canvas text/pill measurement invalidates or re-measures once `document.fonts.ready` resolves so frame-1 fallback metrics never stick.

### Commit 2 — `prefers-reduced-motion` Live Updates & Unified Policy (Finding #2)
- **`ts/app.ts` & `ts/renderer.ts`:** Subscribe to `this.reducedMotionQuery.addEventListener('change', ...)` in `App` and propagate via `setPrefersReducedMotion(reduced: boolean)` on `Renderer` so mid-session OS changes apply immediately (keeping `state.time` progression & $C^0$ continuity intact while suppressing spotlight breath/rotation in `Renderer`). *(Per-episode particle/bob suppression in `ts/render/episodes/*.ts` is deferred.)*
- **`styles.css`:** Add a unified global `@media (prefers-reduced-motion: reduce)` policy (`scroll-behavior: auto !important`, `0.01ms` decorative animation/transition durations) alongside component overrides.

### Commit 3 — Per-Frame Canvas2D Gradients, `shadowBlur`, & `backdrop-filter` (Finding #1)
- **`ts/render/episodes/` & `ts/renderer.ts`:**
  - Replace the two `ctx.shadowBlur` calls (`drawElectricRayBatteryEpisode` and `drawHammerheadBreathHoldEpisode`) with `rctx.drawGlowSprite(...)`.
  - Expose `getCachedGradient` on `EpisodeRenderContext`, cap `localGradCache` at 512 entries, and cache the hot per-frame zoom spotlight and phenomenon spotlight lens gradients in `Renderer`. *(Bulk migration of the remaining ~174 per-episode gradients in `ts/render/episodes/*.ts` is deferred to a follow-up pass.)*
- **`styles.css`:** Remove `backdrop-filter` from high-opacity/nested popovers and tooltips (`.settings-popover`, `.shortcuts-popover`, `.zone-tooltip`, `.fact-popup`) with `contain: layout paint`, and disable `backdrop-filter` on secondary overlays/cards under `@media (hover: none)`.

### Commit 4 — Code-Splitting `ts/render/episodes.ts` (Finding #4)
- **`ts/render/episodes.ts` → `ts/render/episodesShared.ts` + 5 chunks under `ts/render/episodes/`:** Split monolithic `episodes.ts` into `episodesShared.ts` plus 5 grouped lazy modules (`polarAbyssal`, `cetaceanPack`, `pelagicHunters`, `sensoryReef`, `deepTinyLife`) loaded via dynamic `import()` with a 3 s failure-retry cooldown (`ensureEpisodeChunk`) and `Renderer.setOnEpisodeChunkLoaded`.
- **`ts/pwa.ts` & `tests/`:** Bump `SHELL_CACHE` (`deepforagers-shell-v100`), add `/dist/render/episodesShared.js` + the 5 `/dist/render/episodes/*.js` chunks to `SHELL_PRECACHE_URLS`, and add `tests/episodes-chunk-loader.test.ts`.

### Commit 5 — Native `<dialog>` & `[popover]` Migration (Finding #5)
- **`index.html`, `ts/ui/controllers.ts`, `ts/app.ts`, `styles.css`:**
  - Migrate `#settings-popover` and `#shortcuts-popover` to native `popover="auto"` with `popovertarget` invokers on `#btn-settings` / `#btn-shortcuts` and `toggle` event state sync (eliminating manual outside-click listeners).
  - Migrate `#complete-overlay` to native `<dialog>` (non-modal `.show()` / `.close()` so the top bar remains directly clickable).
  - *Note:* `#fact-popup`, `#gemini-drawer`, `#atlas-preview-card`, and `#welcome-overlay` remain `<div>`s in this fix because they participate in `HudLayoutObserver` or canvas click-through.

### Round 2 (Adversarial Follow-Up: Commits 6–10, A1–A5)
- **Commit 6 — A1 (Remove global `0.01ms` rule):** Remove the global `*, *::before, *::after { animation-duration: 0.01ms !important; transition-duration: 0.01ms !important; }` block in `styles.css`, keeping `html { scroll-behavior: auto; }` and scoping spatial/pulsing animations case-by-case (`@media (prefers-reduced-motion: no-preference)` or targeted overrides) while preserving non-motion color/background transitions.
- **Commit 7 — A2 (Cache remaining Canvas2D gradients):** Cache `beginHeroInspect` radial spotlight in `ts/render/episodesShared.ts` via `rctx.getCachedGradient` and migrate static/local-space & quantized gradients across `ts/renderer.ts` and the 5 `ts/render/episodes/*.ts` chunks to `getCachedGradient`.
- **Commit 8 — A3 (`[popover]` fallback & `<dialog>` semantics):** Add `@supports not selector(:popover-open)` hiding rule in `styles.css` for pre-Baseline 2025 browsers; convert `#settings-popover` and `#shortcuts-popover` from `<div popover="auto" role="dialog">` to `<dialog popover="auto">` (removing redundant `role="dialog"`) and update `ts/app.ts` / `ts/ui/controllers.ts` types (`HTMLDialogElement`).
- **Commit 9 — A4 (Desktop `backdrop-filter` trim):** Reduce stacked desktop `backdrop-filter` rules in `styles.css` (replacing secondary/nested surfaces like `.gemini-drawer`, `.complete-card`, `.expedition-card` with high-opacity `--glass-bg-modal` / `contain: layout paint` while keeping primary HUD pills clean).
- **Commit 10 — A5 (Canvas reduced-motion scope & `@starting-style`):** Dampen ambient `bobPx` / particle bursts in `Renderer` and episode renderers when `prefersReducedMotion` is true (keeping `state.time` & $C^0$ continuity intact), and add `@starting-style` + `transition-behavior: allow-discrete` entry/exit on `[popover]` under `@media (prefers-reduced-motion: no-preference)`.

---

## 3. Track Checklists

### Track A — UI, Routing & State Edge Cases
- [x] **Omitted vs. Explicit Inputs (Tri-State):** Omitted optional flags (`null`/`undefined`) preserve existing user state (`localStorage`, active toggles) rather than resetting to `false` (verified across `prefers-reduced-motion` live updates and `<dialog>`/`[popover]` state).
- [x] **Idempotency & Re-Entry:** Firing a route, action, or `popstate` for the *already active* experience preserves in-flight state (chapter, elapsed progress), including when episode render chunks are dynamically imported or overlays open/close.
- [x] **History & Focus Hygiene:** `<dialog>` / `[popover]` transitions avoid flooding browser history, preserve the existing `Esc` dismissal hierarchy, and cleanly restore focus when closed.

### Track B — Visual, Simulation & Standards Retrofit
- [x] **Applicable `rules/standards/*.md` invariants:**
  - `canvas-callouts-spec.md`: Pill widths re-measured on `document.fonts.ready`; live-HUD exclusions and vertical anti-overlap unchanged.
  - `dimensional-rendering-spec.md`: Cached gradients and `drawGlowSprite` preserve exact visual shading, rim light, depth haze, and `1 - 0.74 * xa` X-Ray fade.
  - `episode-pacing-and-continuity-spec.md`: Reduced-motion suppression does not freeze `state.time`, break $C^0$ chapter continuity, or alter narration headroom.
  - `episode-platform-and-ux-spec.md`: Lazy-loaded episode chunks preserve progress rail, `1–4` stepping, clickable targets, and Ocean Reel screensaver clips.
- [x] **Factual claims & telemetry:** N/A — no narration text, callout copy, or telemetry numbers are added or modified.

---

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-05 | 342/342 tests across 50 suites (`tests/episodes-chunk-loader.test.ts` included) at `b44a6a1` |
| Live browser check (`1280×800` & `390×844`; routing/`Esc`/Back if Track A) | PASS (partial in sandbox) | 2026-12-05 | Zero console/network errors across `/`, `?diver=whale` (+ Gemini drawer & Hero Inspect Zoom), `?episode=thresher_whip` (+ Back), `?episode=brinicle`; `rAF` & `emulateMedia` unsupported in `webview_browser` |
| Local checkpoint commits (10 commits + review/docs) | PASS | 2026-12-05 | Clean tree on `20261205_modern_web_guidance` (`199c9dd`..`b44a6a1`) |
| `/check-code 20261205` | PASS | 2026-12-05 | Reviewed `de83723`, Round 1 verified at `2c0c3b9`, Round 2 verified at `b44a6a1`; deferred: dynamic/color-interpolated episode gradients |
| `/check-ui plans/fixes/modern-web-guidance 20261205 http://localhost:8123/` | PASS (Round 2 verified; partial rAF) | 2026-12-05 | Reviewed `de83723`, Round 1 verified at `2c0c3b9`, Round 2 verified at `b44a6a1`; `<dialog popover="auto">` 1st-click open/close/re-open & crisp backdrop verified |
