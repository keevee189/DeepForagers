# Modern Web Guidance Review — Episodes & Animations

- **Date:** 2026-12-05
- **Target:** Live app (`http://localhost:8123/`) and repository (`/home/antigravity_users/work/DeepForagers`)
- **Guidance Source:** `/modern-web-guidance` (`motion` and `performance` guides)
- **Scope:** Read-only audit of episode rendering, canvas animations, HUD compositing, asset loading, and UI overlays. No production code was modified.

---

## Summary of Findings

| # | Area | Severity / Impact | Primary Files |
|---|------|-------------------|---------------|
| 1 | Per-frame Canvas2D gradients, `shadowBlur`, and DOM `backdrop-filter` | **High** (60 FPS frame budget & GPU compositing) | `ts/render/episodes.ts`, `ts/renderer.ts`, `styles.css` |
| 2 | `prefers-reduced-motion` coverage & live-change handling | **Medium** (Accessibility & motion sensitivity) | `ts/renderer.ts`, `ts/app.ts`, `ts/ui/controllers.ts`, `styles.css` |
| 3 | Bundled webfont preloading & Canvas font readiness | **Medium** (First-paint text/canvas FOUT) | `index.html`, `styles.css`, `ts/pwa.ts` |
| 4 | Monolithic episode renderer bundle (`dist/render/episodes.js`) | **Medium** (Initial parse/compile & cold-start cost) | `ts/render/episodes.ts`, `dist/render/episodes.js` |
| 5 | Hand-rolled modal/popover overlays vs. native `<dialog>` / `[popover]` | **Low–Medium** (Top-layer, focus trap, `Esc` & scroll-lock hygiene) | `index.html`, `ts/ui/controllers.ts`, `styles.css` |

---

## 1. Per-Frame Canvas2D Gradients, `shadowBlur`, and `backdrop-filter` Layers

### Observations
- **`ts/render/episodes.ts` (18,755 lines):** Contains **174** `createLinearGradient` / `createRadialGradient` calls and **2** `shadowBlur` assignments (lines `13812` and `14890`). Because episode renderers run inside the 60 Hz animation loop, allocating and rasterizing gradients every frame creates avoidable GC churn and GPU/CPU upload overhead.
- **`ts/renderer.ts` (4,681 lines):** Contains **41** `createLinearGradient` / `createRadialGradient` calls. Notably, `ts/renderer.ts` already includes a pre-rendered elliptical glow sprite helper (`drawGlowSprite`, documented at line `1262` as *"without shadowBlur overhead"*), showing the repo already has the right pattern—it just hasn't been applied everywhere in `episodes.ts` and `renderer.ts`.
- **`styles.css`:** Contains **38** `backdrop-filter` declarations across HUD pills, docks, popovers, and drawers. Multiple overlapping `backdrop-filter` surfaces over a full-screen 60 FPS `<canvas>` force the compositor to re-sample and blur live canvas pixels every frame.

### Recommendations
1. **Cache static/viewport-keyed gradients & glows** in `ts/render/episodes.ts` and `ts/renderer.ts` (keyed by quantized dimensions/palette, invalidated on resize), and replace the remaining `ctx.shadowBlur = 10` / `10 * hb` calls at `ts/render/episodes.ts:13812` and `ts/render/episodes.ts:14890` with `drawGlowSprite`.
2. **Audit stacked `backdrop-filter` surfaces** in `styles.css`: keep live blur only on primary translucent HUD chrome, and use solid/high-opacity `--glass-bg-elevated` / `--glass-bg-modal` fallbacks on secondary/nested overlays and mobile (`@media (hover: none)`), or add `contain: layout paint` on isolated HUD cards so canvas invalidations don't trigger broad style/layout work.

---

## 2. `prefers-reduced-motion` Consistency & Dynamic Updates

### Observations
- **CSS:** `styles.css` has 5 `@media (prefers-reduced-motion: reduce)` blocks (lines `2144`, `2520`, `3667`, `4005`, `5886`), covering specific UI animations rather than a unified global motion/transition policy.
- **Canvas & JS:**
  - `ts/renderer.ts:1094–1097` reads `window.matchMedia('(prefers-reduced-motion: reduce)').matches` **once** in the constructor (`this.prefersReducedMotion`), so toggling the OS reduced-motion setting mid-session does not update canvas motion behavior.
  - `ts/app.ts:344` stores `this.reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')`, and `ts/ui/controllers.ts:446` checks `.matches` ad hoc.

### Recommendations
1. Subscribe to `reducedMotionQuery.addEventListener('change', ...)` in `ts/app.ts` and propagate updates to `Renderer` so mid-session OS changes take effect immediately.
2. In reduced-motion mode, keep continuous scientific storytelling readable while suppressing non-essential ambient parallax, camera shake/bob, high-frequency particle bursts, and decorative CSS transitions (`scroll-behavior: auto`, shortened/disabled keyframe pulses).

---

## 3. Bundled Webfont Preloading & Canvas Font Readiness

### Observations
- `styles.css:1–24` declares three local `.woff2` `@font-face` rules (`Outfit`, `Plus Jakarta Sans`, `Nunito`) with `font-display: swap`.
- `fonts/` holds:
  - `nunito-latin.woff2` (`39,128` bytes — used for canvas pills/readouts)
  - `outfit-latin.woff2` (`32,292` bytes — `--font-display`)
  - `plus-jakarta-sans-latin.woff2` (`27,348` bytes — `--font-body`)
- `index.html:1–16` (`<head>`) has **no** `<link rel="preload" as="font" type="font/woff2" crossorigin>` tags, even though `ts/pwa.ts:16–18` already precaches all three in `SHELL_PRECACHE_URLS`.
- Without `<link rel="preload">`, the browser discovers the font URLs only after downloading and parsing `styles.css?v=60`, which can delay `Nunito` availability for initial canvas pill text or cause a swap flash on first load.

### Recommendations
1. Add `<link rel="preload" href="/fonts/outfit-latin.woff2" as="font" type="font/woff2" crossorigin />`, `<link rel="preload" href="/fonts/plus-jakarta-sans-latin.woff2" as="font" type="font/woff2" crossorigin />`, and `<link rel="preload" href="/fonts/nunito-latin.woff2" as="font" type="font/woff2" crossorigin />` in `index.html` `<head>` before `styles.css`.
2. Ensure canvas pill measurement/rendering waits for or re-measures on `document.fonts.ready` so pill widths computed on frame 1 aren't cached against fallback system font metrics.

---

## 4. Code-Splitting Episode Renderers (`dist/render/episodes.js`)

### Observations
- `dist/render/episodes.js` is **`682K`** (`ts/render/episodes.ts` is `18,755` lines), making it by far the largest runtime script in `dist/` (next largest: `simEngine.js` at `261K`, `app.js` at `201K`, `renderer.js` at `185K`).
- All episode renderers are bundled into one static ES module loaded upfront, even though a user only views one episode at a time (or starts on the Atlas / Hero Diver).

### Recommendations
1. Split `ts/render/episodes.ts` into per-episode modules (or grouped chunks) loaded via dynamic `import()` when an episode is selected/previewed, keeping shared helpers in a small common module.
2. Keep `SHELL_PRECACHE_URLS` in `ts/pwa.ts` (or a runtime-cached `/dist/render/episodes/*.js` rule in `ts/sw.ts`) aligned so offline PWA behavior stays intact.

---

## 5. Native `<dialog>` and `[popover]` for Overlays

### Observations
- `index.html` currently implements **7** overlays/popovers using `<div class="... hidden" role="dialog">` (`#settings-popover`, `#shortcuts-popover`, `#atlas-preview-card`, `#complete-overlay`, `#fact-popup`, `#gemini-drawer`, and the onboarding/field-guide dialog at line `765`).
- This requires manual `hidden` class toggling, `aria-expanded` synchronization, custom `Esc` stacking, focus restoration, and backdrop/outside-click handling in `ts/ui/controllers.ts`.

### Recommendations
1. Incrementally migrate transient popovers (`#settings-popover`, `#shortcuts-popover`, `#fact-popup`) to the native HTML **Popover API** (`popover="auto"`) and modal/drawer overlays (`#complete-overlay`, `#gemini-drawer`) to native **`<dialog>`** (`showModal()` / `show()`).
2. Native top-layer promotion eliminates `z-index` wars with the canvas/HUD and gives built-in `Esc` dismissal, inert background handling, and focus restoration—while preserving DeepForagers' existing `Esc` hierarchy and URL-routing tests.

---

## Suggested Next Step (If Pursuing Implementation)

Per `AGENTS.md`, convert any chosen item above into a tracked fix spec under `plans/fixes/<id>/DESIGN.md` (starting from `plans/fixes/FIX_TEMPLATE.md`) and get explicit `"Fix spec approved"` sign-off before modifying `ts/`, `styles.css`, `index.html`, or `tests/`.

---

## Follow-Up Adversarial Audit (Post-Fix Verification)

- **Date:** 2026-12-05
- **Audited Commit:** `5953100` (on `20261205_modern_web_guidance`)
- **Guidance Source:** `/modern-web-guidance` (`performance`, `motion`, `dialog`, `declarative-dialog-popover-control`)

### Verified Improvements
- **Zero `shadowBlur` calls:** Both `shadowBlur` assignments in episode renderers were replaced with `rctx.drawGlowSprite`.
- **Episode renderer code-splitting:** `dist/render/episodes.js` reduced from `682K` to `3.5K` (+ `16K` `episodesShared.js`) across 5 lazy-loaded chunks (`77K`–`214K`), with a 3s retry cooldown, updated `SHELL_CACHE` (`deepforagers-shell-v100`) & `SHELL_PRECACHE_URLS` in `ts/pwa.ts`, and 23/23 episode coverage in `tests/episodes-chunk-loader.test.ts`.
- **Webfont preloading & canvas readiness:** All 3 local `.woff2` fonts are preloaded in `index.html` (`crossorigin`) before `styles.css?v=60`, and `document.fonts.ready` triggers canvas redraw in `ts/app.ts`.
- **Live reduced-motion listener:** `reducedMotionQuery` `'change'` events propagate to `Renderer.setPrefersReducedMotion()`.
- **Native popover/dialog wiring:** `#btn-settings` and `#btn-shortcuts` use `popovertarget` + `toggle` sync; `#complete-overlay` uses `<dialog>`.

### New & Remaining Adversarial Findings

| # | Area | Severity / Impact | Primary Files |
|---|------|-------------------|---------------|
| A1 | Global `animation-duration: 0.01ms !important` violates `motion` guide | **High** (Motion accessibility & jarring UI) | `styles.css` |
| A2 | Remaining per-frame Canvas2D gradients (`223` calls across `renderer.ts`, `episodesShared.ts`, `episodes/*.ts`) | **Medium** (60 FPS GC & rasterization) | `ts/renderer.ts`, `ts/render/episodesShared.ts`, `ts/render/episodes/*.ts` |
| A3 | `[popover]` pre-Baseline hiding fallback & `<dialog>` semantics (`role="dialog"` on `div[popover]`, 4 remaining `div` overlays) | **Medium** (Compatibility & ARIA semantics) | `index.html`, `styles.css` |
| A4 | Desktop stacked `backdrop-filter` (`34` declarations remaining) | **Medium** (GPU compositing over 60 Hz canvas) | `styles.css` |
| A5 | Canvas reduced-motion scope (`bobPx`/particles/episodes) & `@starting-style` top-layer entry/exit | **Low–Medium** (Motion polish & accessibility) | `ts/renderer.ts`, `ts/render/episodes/*.ts`, `styles.css` |

#### Details
- **A1 (`styles.css:5994–6007`):** The global `@media (prefers-reduced-motion: reduce)` rule applies `animation-duration: 0.01ms !important; transition-duration: 0.01ms !important;` to `*, *::before, *::after`. The `motion` guide explicitly warns: *"DO NOT globally apply `animation-duration: 0.01ms;` as it can cause certain animations to become more jarring"*, and recommends keeping non-motion transitions (`color`, `background-color`) enabled while scoping spatial/pulsing animations case-by-case.
- **A2 (`ts/renderer.ts`, `ts/render/episodesShared.ts`, `ts/render/episodes/*.ts`):** While `rctx.getCachedGradient` is wired up, `42` gradient calls remain in `ts/renderer.ts`, `2` in `ts/render/episodesShared.ts` (including `beginHeroInspect`), and `179` across `ts/render/episodes/*.ts` (`sensoryReef.ts`: 56, `deepTinyLife.ts`: 39, `cetaceanPack.ts`: 37, `pelagicHunters.ts`: 32, `polarAbyssal.ts`: 15).
- **A3 (`index.html`, `styles.css`):** `#settings-popover` and `#shortcuts-popover` removed `.hidden` without a `@supports not selector(:popover-open)` hiding fallback, risking a visible flash on pre-Baseline 2025 browsers; they also retain `role="dialog"` on `<div popover="auto">` instead of using `<dialog popover="auto">` (without `role="dialog"`) or omitting `role="dialog"` on non-dialog popovers. Four overlays (`#fact-popup`, `#gemini-drawer`, `#atlas-preview-card`, `#welcome-overlay`) remain `<div>`s.
- **A4 (`styles.css`):** `34` `backdrop-filter` declarations remain active on desktop over the 60 Hz `<canvas>` (`.story-dock`, `.gemini-drawer`, `.expedition-card`, `.complete-card`, HUD pills).
- **A5 (`ts/renderer.ts`, `ts/render/episodes/*.ts`, `styles.css`):** `Renderer.prefersReducedMotion` currently gates only spotlight breath/rotation (leaving ambient `bobPx`, particles, and episode animations at full amplitude), and `[popover]` entry/exit could use `@starting-style` + `transition-behavior: allow-discrete` inside `@media (prefers-reduced-motion: no-preference)`.
