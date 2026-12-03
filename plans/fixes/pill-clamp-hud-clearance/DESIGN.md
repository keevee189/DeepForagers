# Fix Spec: X-Ray Pill Clamp vs. Live HUD Clearance

- **ID:** `pill-clamp-hud-clearance`
- **Status:** `Implemented` — approved 2026-12-03 ("Fix spec approved"); kept in `plans/fixes/` for post-implementation validation (no auto-archival). Nunito bundled 2026-12-03.
- **Governing standard:** [`rules/standards/canvas-callouts-spec.md`](../../../rules/standards/canvas-callouts-spec.md) §2 (Viewport Safe-Zone & Collision Contract) and §3.1 (Bundled Fonts Only)
- **Related:** [`rules/standards/x-ray-spec.md`](../../../rules/standards/x-ray-spec.md) (Layer 5 upright pills), [`plans/FUTURE_EPISODES/preview-base.html`](../../FUTURE_EPISODES/preview-base.html) (`rects()` mirrors the HUD for Stage 1 storyboards)
- **Measured:** 2026-12-03, live app on `localhost:8123`, DOM rects via `getBoundingClientRect()`

---

## 1. Problem Statement

The canvas-callouts standard says every Tier 1–3 pill must be clamped to
`y ∈ [92, h − 134]` and `x ∈ [10 + bw/2, w − rightMargin − bw/2]` so that pills
"clear the top bar, bottom dock, and any right-edge telemetry card". The two pill
helpers implement exactly those constants:

| Helper | File | Clamp today | Anti-overlap |
| :-- | :-- | :-- | :-- |
| `layoutXrayOrganPills()` (used by `drawXrayOrganPills()`, 11 call sites) | [`ts/render/episodes.ts:152`](../../../ts/render/episodes.ts) | `topMargin 92`, `bottomMargin 134`, `leftMargin 10`, `rightMargin` (default 10) | yes, ≥ 22 px |
| `renderLabelPills()` (Hero Divers, 6 call sites) | [`ts/render/divers.ts:115`](../../../ts/render/divers.ts) | hard-coded `92` / `h − 134` / `10` | **none** |

Those constants do not match the HUD the app actually renders. The canvas is full-viewport
(`Renderer.resize()` sets it to `innerWidth × innerHeight`) and the HTML HUD floats on
top of it, so any pill whose box intersects a HUD element is hidden behind
frosted glass.

### 1.1 Measured HUD rects

`[x, y, w, h]` in CSS px. "Card top from bottom" = `H − storyCard.y`; the
standard assumes **134**.

**Desktop 1280×800 — Rare Ocean Episodes** (`#app.is-rare-episode`: `.hud-left`
hidden, `.hud-right` becomes a full-width row)

| Element | Rect |
| :-- | :-- |
| `.top-bar` | `[16, 14, 1248, 47]` → bottom edge 61 |
| `.mission-card` | `[16, 74, 248, 252]` → covers x 16–264, y 74–326 |
| `.expedition-globe-card` | `[996, 74, 268, 173]` → covers x 996–1264, y 74–247 |
| `.story-card` | `[128, H−card, 1024, card]` (x 128–1152) |
| `.gemini-fab` | `[1210, 730, 52, 52]` |

| Episode | Ch1 | Ch2 | Ch3 | Ch4 |
| :-- | --: | --: | --: | --: |
| `cuttlefish_hypnosis` | 167 | 167 | 167 | 167 |
| `iguana_cold_dive` | 167 | 141 | 167 | 167 |
| `swordfish_bullet_time` | 167 | 167 | 141 | 141 |
| `brinicle` | 141 | 141 | 141 | 141 |
| `hammerhead_breath_hold` | 167 | 167 | 167 | 167 |
| `manta_ricochet` | **190** | 167 | 167 | 167 |
| `electric_ray_battery` | **190** | **190** | 167 | 167 |
| `mantis_shrimp_strike` | 164 | 141 | 141 | 141 |

→ Story card top ranges **H−141 … H−190**; worst-case pills sit up to **56 px**
under the card.

**Desktop 1280×800 — Hero Divers** (`whale`, `seal`, `penguin`, `mode=typical`)

| Element | Rect |
| :-- | :-- |
| `.hud-left` | `[16, 74, 216, 604]` → x 16–232, y 74–678 |
| `.mission-card` | `[1016, 74, 248, 186]` |
| `.expedition-globe-card` | `[1016, 268, 248, 163]` → right column x 1016–1264, y 74–431 |
| `.story-card` | `[128, 659, 1024, 127]` → 141 from bottom |

→ `renderLabelPills()` only reserves 10 px on each side, so a pill can sit under the
216 px left telemetry column or the 248 px right column.

**Mobile 390×844** (`max-width: 768px`: side cards hidden, `#mobile-telemetry-bar` shown)

| Element | Rect |
| :-- | :-- |
| `.top-bar` | `[10, 14, 370, 34]` |
| `#mobile-telemetry-bar` | `[12, 62, 366, 42]` → bottom edge **104** (> 92 clamp) |
| `.story-card` | `[39, H−card, 312, card]` (80vw) |
| `.gemini-fab` | `[332, 786, 46, 46]` |

| Episode | Ch1 | Ch2 | Ch3 | Ch4 |
| :-- | --: | --: | --: | --: |
| `cuttlefish_hypnosis` | 326 | 346 | 346 | 346 |
| `iguana_cold_dive` | 307 | 307 | 287 | 346 |
| `swordfish_bullet_time` | 326 | 307 | 346 | 287 |
| `brinicle` | 307 | 307 | 288 | 288 |
| `manta_ricochet` | 346 | 326 | 346 | 326 |
| `electric_ray_battery` | 346 | **379** | 346 | 360 |
| `whale` (Hero Diver) | 244 | — | — | — |

→ Story card top ranges **H−244 … H−379**; worst case pills sit up to **245 px**
under the card (almost half the phone). The top clamp is 12 px short of the
telemetry bar.

**Tablet 768×1024** (still the `≤ 768px` layout): telemetry bar `[12, 62, 744, 42]`,
story card `[77, 819, 614, 191]` → 205 from bottom (71 px under).

### 1.2 Further findings

1. **Story card height is dynamic.** It changes per chapter (text length, line
   wrapping) and with viewport width; it can also change mid-chapter (spotlight
   bar, archive button, font swap). No single constant is right.
2. **Side cards are partial-height.** The rare-episode mission card only occupies
   y 74–326 and the globe card y 74–247; reserving them as full-height
   `rightMargin`/`leftMargin` strips would waste most of the canvas. Some call sites
   already over-reserve: hammerhead uses `rightMargin: 314` on desktop
   ([`episodes.ts:14694`](../../../ts/render/episodes.ts)) for the whole height.
3. **Tier 4 `rightMargin` on phones.** `rightMargin = cardWidth + 24..28`
   (e.g. swordfish `122` mobile / `156` desktop, electric ray `180` in tests) is a
   full-height strip. At 390 px, 156 px is 40 % of the width; and the canvas Tier 4
   card itself is only ~150 px tall.
4. **`Nunito` is not bundled.** `styles.css` declares only `Outfit` and
   `Plus Jakarta Sans` (`fonts/outfit-latin.woff2`, `fonts/plus-jakarta-sans-latin.woff2`);
   `document.fonts` lists only those two. Every `'700 10.5px Nunito, sans-serif'`
   falls back to the OS sans-serif, so pill widths (`measureText`) and appearance
   vary by platform. (`document.fonts.check('700 10.5px Nunito')` returns `true`
   only because no face matches, which is a known quirk, not proof it loaded.)
5. **HUD visibility states change the real exclusions.**
   - `#app.cinema-mode`: top bar, telemetry bar, side cards and Story Dock all fade
     out (`opacity: 0` + translate) → pills may use the full canvas.
   - `#app.gemini-open`: `.hud-right` hidden; Story Dock stays at `opacity: 0.55`
     (still occludes).
   - `#app.is-onboarding`: whole HUD hidden (no pills drawn in practice).
   - `max-height: 580px`: globe card `display: none`.

---

## 2. Goals & Non-Goals

**Goals**

- G1. No Tier 1–3 pill box (plus a small padding) ever intersects a visible HUD
  element, at any viewport size, chapter, or HUD state.
- G2. One shared clamp for both helpers (`layoutXrayOrganPills` and
  `renderLabelPills`), deterministic and pure (unit-testable without a DOM).
- G3. Tier 4 canvas cards reserve only their own rectangle, not a full-height strip.
- G4. The font the standard names is actually loaded.
- G5. The standard and the Stage 1 preview starter describe the same contract the
  code enforces.

**Non-Goals**

- Redesigning the Story Dock or making the mobile Story card shorter (the 379 px
  mobile card is a UX issue in its own right; see §9 Follow-ups).
- Moving any pill's anatomical anchor (`organ`) or slot logic per episode.
- Changing Tier 4 card visuals.

---

## 3. Options Considered

| Option | Summary | Verdict |
| :-- | :-- | :-- |
| **A. Bump constants** | e.g. `top 112`, `bottom 200` desktop / `390` mobile, width-based table | Rejected as the main fix: card height varies by chapter (141–190 desktop, 244–379 mobile), so any constant is either wrong or wastes 30–45 % of a phone. Still used as the **fallback** (see §4.4). |
| **B. Live DOM-rect exclusions** (recommended) | Measure visible HUD rects in the UI layer, pass a plain `HudLayout` into the renderer, clamp pills against it | Exact, follows chapter/viewport/HUD-state changes, keeps layout pure. |
| **C. CSS-only** (cap Story card height, fixed HUD heights) | Make the HUD fit the constants | Fights responsive text; does not cover side cards or Tier 4 cards. |

---

## 4. Proposed Design (Option B)

### 4.1 Data model (pure, `ts/types.ts` or `ts/render/hudLayout.ts`)

```ts
export interface HudRect { readonly x: number; readonly y: number; readonly w: number; readonly h: number; }

export interface HudLayout {
  /** Lowest bottom edge of full-width top chrome (.top-bar, #mobile-telemetry-bar, .zone-pill). */
  readonly topInset: number;
  /** Distance from viewport bottom to the top edge of .story-card (0 when hidden). */
  readonly bottomInset: number;
  /** Partial-height obstacles: .hud-left, .mission-card, .expedition-globe-card, .gemini-fab. */
  readonly obstacles: ReadonlyArray<HudRect>;
  /** Viewport size the rects were measured at; consumers ignore the layout if it mismatches. */
  readonly viewportW: number;
  readonly viewportH: number;
}
```

`topInset`/`bottomInset` are kept as insets (not raw rects) because the top chrome and
the Story card span (nearly) the full width; treating them as bands keeps the
relaxation pass one-dimensional, as it is today.

### 4.2 Measuring (UI layer: `ts/ui/controllers.ts` helper, wired from `ts/app.ts`)

- New `measureHudLayout(root: HTMLElement): HudLayout` reads `getBoundingClientRect()`
  of each element **only if visible**: `display !== 'none'`, `visibility !== 'hidden'`,
  and computed `opacity > 0.05` (so cinema mode's faded chrome is excluded).
- Re-measure (coalesced into one `requestAnimationFrame`) on:
  - `ResizeObserver` on `.story-card`, `.top-bar`, `#mobile-telemetry-bar`, `.hud-left`, `.hud-right`;
  - `MutationObserver` on `#app`'s `class` attribute (`cinema-mode`, `gemini-open`,
    `is-rare-episode`, `is-onboarding`), plus `transitionend` on those containers
    so the fade-out/in end state is what gets measured;
  - `window` `resize` (already handled at `app.ts:679`, which calls `renderer.resize()`).
- Push via `renderer.setHudLayout(layout)`. No per-frame DOM reads, no layout
  thrash in the 60 FPS loop.

### 4.3 Renderer plumbing (`ts/renderer.ts`)

- `Renderer` stores `hudLayout: HudLayout | null`.
- Both getter-backed contexts expose it: `DiverRenderContext.hudLayout` and
  `EpisodeRenderContext.hudLayout` (read-only getters, same pattern as
  `xrayPillOpacity`; zero allocation per frame).

### 4.4 Shared clamp (`ts/render/episodes.ts` → exported, reused by `divers.ts`)

Extend `XrayOrganPillLayoutOpts`:

```ts
readonly hud?: HudLayout | null;          // live HUD exclusions
readonly exclusions?: ReadonlyArray<HudRect>; // episode Tier 4 canvas cards (replaces full-height rightMargin)
readonly pad?: number;                     // clearance around every obstacle, default 8
```

Algorithm (deterministic, pure):

1. **Vertical band** for pill centres:
   `minY = (hud?.topInset ?? 104) + pad + bh/2`,
   `maxY = h − (hud?.bottomInset ?? FALLBACK_BOTTOM(w)) − pad − bh/2`.
   Without a `hud` the fallback constants are the measured worst cases
   (`topInset 104`; `bottomInset 190` when `w > 768`, `380` when `w ≤ 768`), so
   tests and any context without a DOM stay safe.
   *Note:* today's `92`/`h−134` clamp the pill **centre**, so the pill box already
   extends 9 px beyond them; the new band clamps the **box** edge explicitly.
2. **Horizontal band:** `[leftMargin + bw/2, w − rightMargin − bw/2]` as today
   (`rightMargin` kept for backward compatibility, default 10).
3. **Obstacle push-out:** for each pill whose padded box intersects any rect in
   `hud.obstacles ∪ exclusions`, move it the shortest distance that clears that
   rect while staying inside the bands (candidate moves: below, above, left, right;
   ties broken in that order for determinism). If no candidate fits, keep the
   least-overlapping candidate.
4. **Relaxation:** the existing ≥ 22 px pairwise pass, but after every move
   re-apply steps 1–3 (bounded to the same 12 iterations).
5. **Collapsed band:** if `maxY < minY` (e.g. landscape phone 844×390 with a tall
   Story card), pills are **not drawn** (`placed` returns `[]`); the X-Ray body
   still renders. Never draw pills over HUD as a fallback.

`renderLabelPills()` keeps its zoom-dependent spread and then calls the same
`layoutXrayOrganPills()` (gaining anti-overlap it lacks today).

### 4.5 Tier 4 cards: rect exclusions instead of full-height strips

Each episode that draws a Tier 4 card already computes its `x, y, cardW, cardH`
(e.g. `episodes.ts:9183`, `12624`). Those call sites pass
`exclusions: [{ x, y, w: cardW, h: cardH }]` and drop their hand-tuned
`rightMargin` (124/156/174/178/180/314/…). This frees the strip above/below the
card and fixes the 40 %-of-phone problem without per-width tables.
Hammerhead's `314` desktop margin (which was really reserving the globe card) is
replaced by the live `.expedition-globe-card` obstacle.

### 4.6 Fonts

Bundle **Nunito** (SIL OFL 1.1) as `fonts/nunito-latin.woff2` (variable,
weights 600–800, latin subset), add an `@font-face` in `styles.css` matching the
existing two, and preload it at boot with `document.fonts.load('700 10.5px Nunito')`
so the first X-Ray frame measures real widths. `server.ts` already allows
`fonts/` + `.woff2`, and `sw.ts` already caches `/fonts/*` stale-while-revalidate.
(Alternative if the user prefers no new asset: change the standard to
`Plus Jakarta Sans` for Tier 1–2 and replace `Nunito` across `ts/render/*`. Not
recommended: it changes the house look of every pill.)

---

## 5. State & Edge-Case Checklist (AGENTS.md Fixes Workflow)

1. **Omitted vs. explicit inputs (tri-state).**
   - `opts.hud` omitted/`undefined` → use the safe fallback constants (§4.4 step 1),
     never "no clamp". `opts.hud === null` (renderer has not measured yet, e.g. first
     frame) → same fallback. An explicit `HudLayout` is used verbatim.
   - `opts.rightMargin` omitted → 10 (as today); explicit values still honoured so
     un-migrated call sites keep working during rollout.
   - A `HudLayout` whose `viewportW/H` differ from the current canvas (resize in
     flight) is treated as omitted for that frame.
   - No user state (`localStorage`, X-Ray toggle, narration) is read or written by
     this fix.
2. **Idempotency & re-entry.**
   - `measureHudLayout()` is pure w.r.t. app state and may run any number of times;
     identical results are not re-pushed (shallow compare) so nothing downstream
     resets.
   - Re-entering the same episode/chapter (`popstate`, deep link, `1–4` key on the
     active chapter) only triggers a re-measure; chapter progress and simulation
     time are untouched.
   - Pill layout stays a pure function of `(pills, w, h, opts)`: same inputs → same
     output, frame to frame (no jitter from iteration order).
3. **History & focus hygiene.** No routes, `pushState`, overlays or focusable
   elements are added. Observers are attached once at boot and disconnected on
   teardown (no duplicates after `_returnToLandingHome()` and re-entry).
4. **HUD state transitions.** Cinema mode, Gemini drawer, onboarding and the
   `max-height: 580px` globe hiding all change obstacles; the
   `MutationObserver` + `transitionend` re-measure covers them. During the 320 ms
   fade the previous (stricter) layout is kept, so pills never flash under a
   still-visible card.
5. **Story text streaming / font swap.** `ResizeObserver` on `.story-card` catches
   height changes from typewriter text, spotlight bar and the `font-display: swap`
   of Outfit/Nunito.
6. **DPR.** All rects are CSS px; the canvas context is already scaled by `dpr`, so
   no conversion is needed.

---

## 6. Test Changes (`tests/simulation.test.ts`)

Existing tests that hard-code the old contract must be updated (they currently
pass with no `hud` and assert `ly ≤ h − 134` / `ly ≥ 92`):

- `'clamps pills clear of top bar, bottom dock, and right-side…'` (~L5855)
- electric ray safe-zone sweep over `[1280,800]…[390,844]` (~L6434, asserts `h − 134` and `rightMargin=180`)
- hammerhead pill layout (~L6556, asserts `800 − 134` and `rightMargin=314`)

New pure tests (no DOM; fixtures are the §1.1 measurements):

1. **Desktop rare-episode fixture** (1280×800, top 61, card 190, mission
   `[16,74,248,252]`, globe `[996,74,268,173]`): every pill box padded by 8 px misses
   all obstacles and the bands.
2. **Mobile fixture** (390×844, top 104, card 379): pills inside `[104+8, 465−8]`;
   a pill slotted at `y = 30` and one at `y = 800` both land inside.
3. **Hero Diver fixture** (1280×800, `hud-left [16,74,216,604]`, right column
   `[1016,74,248,357]`, card 141): `renderLabelPills`' layout path clears both
   columns and gains ≥ 22 px separation.
4. **Tier 4 exclusion** replaces `rightMargin`: a pill above the card's y-range may
   extend to `w − 10`; a pill in the card's y-range clears it by `pad`.
5. **Fallback**: no `hud` → band equals the fallback constants for `w > 768` and
   `w ≤ 768`.
6. **Collapsed band** (844×390, top 104, card 300): returns `[]`.
7. **Determinism**: two calls with identical inputs return deep-equal output.
8. **Cinema-mode fixture** (`topInset 0`, `bottomInset 0`, no obstacles): pills
   may use the whole canvas minus `pad`.

Plus the mandatory browser check (AGENTS.md): at 1280×800, 768×1024 and 390×844,
for ≥ 3 episodes × 4 chapters with X-Ray on, read `renderer.hudLayout` and the
placed pill rects via a debug hook and assert zero intersections; toggle cinema
mode and the Gemini drawer; zero console errors.

---

## 7. Standard & Preview Updates

**`rules/standards/canvas-callouts-spec.md` — yes, must change** (same PR, after approval):

- §1 table and §3.1: keep `Nunito` (now actually bundled) and note the `@font-face`.
- §2 diagram + Mandatory Layout Rule 1: replace the fixed `[92, h − 134]` band
  with "clamp against the live `HudLayout` (top chrome inset, Story card inset,
  partial-height obstacles) with 8 px padding; fall back to `104` / `190`
  (desktop) / `380` (≤ 768 px) when no layout is available".
- Rule 2: Tier 4 cards pass their rect as `exclusions`, not a full-height
  `rightMargin`.
- Rule 3: anti-overlap applies to Hero Diver pills too (`renderLabelPills`).
- New rule: if the band collapses, pills are hidden, never drawn under HUD.
- §4 checklist: add 768×1024 and "per chapter" to the safe-margin check.

**`plans/FUTURE_EPISODES/preview-base.html` — yes, small change:**
`rects()` already mirrors the measured HUD (good), but its `zones()` still paints
the old `TOP`/`BOT` clamp bands and a full-height `RIGHT_MARGIN` strip. After
approval it should (a) draw the new band from `rects()` (top inset, story-card
inset + 8 px), (b) use the worst-case card heights (190 desktop / 379 mobile) or
a per-chapter value, and (c) show the Tier 4 card as a rect exclusion rather than
a strip. It is a Stage 1 file, so this does not touch `ts/`.

---

## 8. Files Expected to Change (after approval)

| File | Change |
| :-- | :-- |
| `ts/types.ts` (or new `ts/render/hudLayout.ts`) | `HudRect`, `HudLayout` |
| `ts/ui/controllers.ts` | `measureHudLayout()` + observers |
| `ts/app.ts` | wire observers at boot → `renderer.setHudLayout()` |
| `ts/renderer.ts` | store layout; expose on both render contexts |
| `ts/render/episodes.ts` | new clamp in `layoutXrayOrganPills`; pass `hud`; Tier 4 `exclusions` at each call site |
| `ts/render/divers.ts` | `renderLabelPills` delegates to the shared layout |
| `styles.css`, `fonts/nunito-latin.woff2` | Nunito `@font-face` |
| `tests/simulation.test.ts` | §6 |
| `rules/standards/canvas-callouts-spec.md`, `plans/FUTURE_EPISODES/preview-base.html` | §7 |

Verification: `npm run typecheck && npm run build && npm test`, then the browser
check in §6.

---

## 9. Open Questions for Review

1. **Nunito vs. switching the standard** (§4.6) — bundle Nunito (recommended) or
   standardise on Plus Jakarta Sans?
2. **Collapsed band behaviour** — hide pills (recommended) or allow them to overlap
   the Story card at reduced opacity on very short landscape viewports?
3. **Follow-up (separate fix):** the mobile Story card takes 244–379 px (29–45 % of
   an 844 px phone). A compact/collapsible mobile dock would give X-Ray far more room;
   out of scope here.

---

## 10. Implementation Notes (2026-12-03)

- **Shared layout:** `ts/render/hudLayout.ts` holds `HudRect`, `HudLayout`, the fallback constants and the pure `layoutXrayOrganPills()` (re-exported from `ts/render/episodes.ts`). Relaxation now gives the full push to a pill's partner when one pill is pinned at a band edge (needed for the tall mobile Story card) and runs up to 48 passes.
- **Measurement:** `measureHudLayout()` + `HudLayoutObserver` in `ts/ui/controllers.ts`, connected once in `ts/app.ts`. A class change on `#app` triggers a strict measurement (opacity ignored, unioned with the previous layout) and a settled exact measurement 420 ms later.
- **Renderer:** `OceanRenderer.setHudLayout()` / `hudLayout`; both render contexts expose `hudLayout`.
- **Hero Divers:** `renderLabelPills()` now uses the shared layout (gains anti-overlap and side-column clearance).
- **Tier 4 rect helpers:** `iguanaThermometerRect`, `swordfishTempPanelRect`, `gannetTelemetryCardRect`, `cuttlefishTelemetryCardRect`, `mantisTelemetryCardRect`, `mantaTelemetryCardRect`, `electricRayTelemetryCardRect`, `hammerheadTelemetryCardRect`, `hammerheadTopDownInsetRect` — used by both the card drawers and the pill `exclusions`. All hand-tuned `rightMargin` values were removed except orca's `28`.
- **Standards:** `canvas-callouts-spec.md` §1/§2/§4, `x-ray-spec.md` §4 pill margins and `high-speed-replay-spec.md` replay-pill clamp now point at the live-HUD contract.
- **PWA:** `/dist/render/hudLayout.js` added to `SHELL_PRECACHE_URLS`, shell cache bumped `v95 → v96` (`ts/pwa.ts`).
- **Tests:** three old-contract tests updated; 8 new tests in `X-Ray pill HUD clearance` (`tests/simulation.test.ts`). `npm run typecheck && npm run build && npm test`: 197 pass, 0 fail.
- **Browser check** (worktree build on port 8131, X-Ray on, pill boxes captured from `fillText` vs. visible HUD DOM rects): 0 overlaps for 7 episodes × 4 chapters at 1280×800, 4 Hero Divers at 1280×800, 3 episodes × 4 chapters at 390×844, 2 episodes × 4 chapters at 768×1024; 0 overlaps mid-fade when leaving cinema mode; 0 console errors.

- **Nunito (§4.6):** user approved the download; `fonts/nunito-latin.woff2` (Google Fonts latin subset, weights 600–800, 39 KB, SIL OFL 1.1) + `@font-face` in `styles.css` (`?v=60`), preloaded with `document.fonts.load()` at boot in `ts/app.ts`, precached in `ts/pwa.ts` (shell `v97`). Verified in the browser: face status `loaded`, canvas `measureText` differs from the sans-serif fallback. Note: `♥` (U+2665) is outside the latin subset and still renders from the fallback font.

### Still open

1. **`plans/FUTURE_EPISODES/preview-base.html`** lives in the main checkout (owned by the session building it): its `zones()` should draw the new band from `rects()` with worst-case Story card heights (190 desktop / 379 mobile) and show Tier 4 cards as rects.
2. **Follow-ups (out of scope):** on phones the episode actor and some Tier 4 canvas cards themselves sit under the 244–379 px Story card (e.g. the electric ray at y≈589 on 390×844); several Tier 3 badges still clamp to a fixed `y ≥ 92`; Tier 4 cards are not checked against the HTML side cards (e.g. a desktop card at `y = 96` vs. the globe card at y 74–247).
