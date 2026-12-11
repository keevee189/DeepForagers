# Fix Spec: Bull Sperm Whale ("Spermy") 2.5D Depth & Optics Makeover (`spermy-in-2.5d`)

> **How to use:** `Status: Exploring`. Do not modify production code (`ts/`, `tests/`, etc.) until signed off (*"Fix spec approved"*). Keep in `plans/fixes/spermy-in-2.5d/` after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixes/shipped/spermy-in-2.5d/`; now in `plans/product-features/shipped/spermy-in-2.5d/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Approved | 2026-12-08 | *"1. fix spec approved. lets see how the hunt looks in all its glory / 2. Z-parallax on spermy is good as a first try. Or should we also have it around the prey too."* — Scoped to Spermy's dive (`diver === 'whale'`), with Z-parallax snow + foreground DOF spanning both Spermy and prey, plus 3D-layered Colossal Squid tentacles & bioluminescent bloom. |
| Implemented | Done | 2026-12-08 | Commits `118b274`..`b8248f7` on `20261208-spermy-in-2.5D` (Spermy 2.5D + Colossal Squid + Z-layered wildlife + Tier B Antarctic fauna + sunlit 2.5D Vertical Logging Pod). |
| Archived | Archived | 2026-12-08 | *"verified, archive the fixes"* → moved to `plans/fixes/shipped/spermy-in-2.5d/` (now `plans/product-features/shipped/spermy-in-2.5d/`). |

- **Track:** `Track B — Visual / Simulation / Retrofit`
- **Governing standards:** [`dimensional-rendering-spec.md`](../../../../rules/standards/dimensional-rendering-spec.md) · [`x-ray-spec.md`](../../../../rules/standards/x-ray-spec.md) · [`canvas-callouts-spec.md`](../../../../rules/standards/canvas-callouts-spec.md) · [`episode-pacing-and-continuity-spec.md`](../../../../rules/standards/episode-pacing-and-continuity-spec.md)
- **Interactive A/B Lab:** [`./preview.html`](./preview.html)

---

## 1. Problem & Opportunity

The **Bull Sperm Whale ("Spermy")** is DeepForagers' flagship Hero Diver, spanning the entire ocean water column (`0 m` Antarctic sea-ice surface → `400 m` twilight descent → `2,150 m` midnight colossal-squid hunt). Because Spermy was one of the earliest implemented divers, its natural rendering predates modern multiplane depth techniques and reads largely as a **flat 2D side-elevation plane**:

1. **Flat water column:** Marine snow, icebergs, and sonar arcs move on a single 2D plane without true perspective depth (`z`), so the ocean feels like a flat backdrop rather than a 3D volume you are looking *into*.
2. **No foreground framing:** Every scene element sits at or behind the whale's plane; nothing drifts *closer to the camera than the hero* to anchor scale and lens depth.
3. **Missing water optics:** Sunlit surface phases lack animated caustics wrapping over Spermy's curved back, and midnight hunting phases lack volumetric depth in the acoustic sonar cone and bioluminescent ink/photophore bloom.
4. **Side-plane body shading:** Spermy's iconic boxy spermaceti head, dorsal knuckles, sucker scars, and upside-down Colossal Squid jaw-alignment roll can convey much stronger 3D cylindrical volume, near/far flipper separation, and perspective foreshortening—without leaving pure TypeScript + HTML5 Canvas 2D or adding a 3D asset pipeline.

**Strategic Goal:** Prove a **zero-dependency 2.5D visual toolkit** on Spermy first via an interactive A/B lab, then extract the winning primitives into a shared helper (`ts/render/depth25d.ts`) so *all* Hero Divers and future Rare Ocean Episodes benefit without per-species Blender/WebGL asset overhead.

---

## 2. Proposed 2.5D Architecture & Design

### 2.1 Four Reusable 2.5D Primitives (Tested in `./preview.html`)

| Primitive | Mechanism (Pure Canvas 2D, 60 fps) | Visual Payoff |
| :--- | :--- | :--- |
| **1. True `(x, y, z)` Perspective Camera** | Project particles, icebergs, bubbles, and ink plumes via `scale = focal / (focal + z)` with depth-sorted back/mid/front buckets and distance-haze tinting toward ambient water color. | Water column reads as deep 3D space; particles and ink genuinely pass *behind* and *in front of* the whale and squid. |
| **2. Foreground "Through-the-Lens" DOF** | Pre-render a small set of soft-edged radial-gradient bokeh sprites (bubbles, marine snow flakes, ice crystals) onto an offscreen canvas **once** at init (`zero` per-frame `ctx.filter = 'blur(...)'`). Draw `z < 0` particles faster and larger in front of the hero. | Instant Disney-multiplane depth cue at negligible GPU/CPU cost (`< 0.3 ms/frame`). |
| **3. Depth-Matched Water Optics** | **Sunlit (`0–50 m`):** procedural rippling caustic mesh clipped to Spermy's dorsal silhouette + multiplane icebergs + waterline Snell band & volumetric light shafts.<br>**Twilight (`200–800 m`):** no fake sun; cool ambient gradient + subtle depth vignette.<br>**Midnight (`1,050–2,150 m`):** perspective-foreshortened 3D volumetric sonar cone + additive (`screen`/`lighter`) bioluminescent bloom sprites on squid photophores and ink sparks. | Each ocean zone gains unmistakable physical light behavior grounded in real optics. |
| **4. Sculpted 2.5D Hero Form & 3D Roll** | Cylindrical cross-section countershading (`#1a2b42` dorsal → `#334d6e` flank → `#647f9e` rim / `#0f1a2b` shadowed belly), sculpted dorsal knuckles, curved battle-scar highlights, darkened far pectoral/fluke behind body vs. lit near pectoral/fluke in front, plus sinusoidal **roll foreshortening** (`cos(roll)` vertical squeeze + shifting dorsal/ventral light band) during the upside-down Colossal Squid jaw-alignment roll. | Spermy feels like a massive, round, 45-ton 3D body turning in space while staying 100% readable as a stylized science illustration. |

### 2.2 X-Ray Compatibility & Performance Guardrails
- **Clean X-Ray handoff (`x-ray-spec.md`):** All natural-view 2.5D skin shading, caustics, and foreground lens-blur bokeh scale down smoothly with `globalAlpha = 1 - 0.74 * xa` (foreground bokeh fades even faster: `1 - 0.85 * xa`) so the 5-layer Radiographic Glass X-Ray (cyan rim, flexing ribs, collapsing lungs, cooling spermaceti wax, beating heart, upright museum pills) remains razor-sharp with zero clutter.
- **No live CSS/Canvas blur filters:** `ctx.filter = 'blur(...)'` is forbidden inside the animation loop. All soft foreground bokeh and bioluminescent bloom use **cached offscreen sprites** created once at startup.
- **Continuous living motion:** Every caustic wave, snow drift, sonar pulse, and whale fluke stroke is driven by continuous `state.time` (`episode-pacing-and-continuity-spec.md`).
- **HUD & Pill Safety:** Organ pills continue to run through `layoutXrayOrganPills()` with live top/bottom insets and side-card/FAB exclusions (`canvas-callouts-spec.md`).

### 2.3 Three Lab Scenes in `./preview.html`
1. **Scene 1 — Sunlit Surface & Fluke-Up (`0 → 30 m`):** Multiplane Antarctic icebergs at 3 `z`-depths, surface chop + waterline reflection band, volumetric light shafts, animated caustics across Spermy's back, and soft-bokeh foreground bubbles/spray.
2. **Scene 2 — Twilight Descent + Live X-Ray (`~400 m`):** True 3D `(x, y, z)` marine snow parallax, sculpted Spermy descending at pitch with near/far flippers, plus full 5-layer Radiographic X-Ray (`X`) with collapsing lungs, cooling spermaceti oil, bradycardia heart (`14 bpm`), and HUD-safe museum pills.
3. **Scene 3 — Midnight Colossal Squid Hunt (`~1,600 m`):** Pitch-black abyss, 3D volumetric echolocation sonar cone lighting up drifting abyssal dust, Colossal Squid with depth-layered tentacles and glowing photophore bloom, and Spermy's 3D upside-down jaw-alignment roll with bioluminescent ink sparks layered behind and in front of the struggle.

### 2.4 Planned Files Touched (Stage 2 — Only After Approval)
- `ts/render/depth25d.ts` *(new shared helper)* — cached bokeh/bloom sprite atlas, `(x, y, z)` perspective projection & depth-bucketed marine snow, ambient wildlife Z-depth placement (`computeCreatureDepth`) & synced parallax X (`projectCreatureScreenX`), procedural dorsal caustics helper, volumetric sonar cone helper.
- `ts/render/divers.ts` — upgrade Sperm Whale natural renderer (cylindrical form shading, dorsal knuckles, curved scars, near/far flippers, caustic wrap, 3D roll foreshortening) while preserving `1 - 0.74 * xa` X-Ray fade and exact X-Ray anatomy.
- `ts/render/creatures.ts` — upgrade Colossal Squid (back/front tentacles, cylindrical crimson mantle, rim light) and Antarctic ambient wildlife (`penguin`, `krill`, `seal`, `crabeater_seal`, `leopard_seal`, `elephant_seal`, `orca`, `shark`, `bottlenose_whale`, `sperm_whale`, `comb_jelly`, `lanternfish`, `dragonfish`, `dumbo`, `jellyfish`) to Tier B 2.5D form shading, back/front school layering, and translucent dome sheen.
- `ts/renderer.ts` — wire multiplane Antarctic icebergs, 3D perspective marine snow (back + foreground DOF pass), 3D Z-sorted ambient wildlife (with synced click/hover hit-testing and foreground small-creature pass), midnight volumetric sonar / Colossal Squid bioluminescent bloom, and sunlit 2.5D Vertical Logging Pod companions into the Sperm Whale dive column.
- `ts/pwa.ts` — register `/dist/render/depth25d.js` in `SHELL_PRECACHE_URLS` (`SHELL_CACHE = v103` in draft; shipped `v104` at `daa18ae`, now `v105` after polish).
- `tests/depth25d.test.ts` — unit tests for pure `depth25d.ts` projection/bounds/wildlife-depth math + existing full test suite (`npm test`) + live browser check at `1280×800` and `390×844`.

---

## 3. Track Checklists

### Track A — UI, Routing & State Edge Cases
`N/A — pure Track B visual/rendering retrofit; no routing, URL parameters, localStorage keys, or overlay/history transitions are modified.`

### Track B — Visual, Simulation & Standards Retrofit
- [x] **Applicable `rules/standards/*.md` invariants:**
  - `dimensional-rendering-spec.md`: Tier A Hero (Spermy) has cylindrical form shading, rim light, curved scar markings, near/far appendages, eye specular, and dynamic caustics; Tier B (Colossal Squid) has shading + back/front tentacle/ink layering; Tier C (distant icebergs, far snow) has mandatory depth haze; dark scenes (`Scene 2/3`) have zero fake sunlight; cached sprites used for all crowds/bokeh/bloom.
  - `x-ray-spec.md`: Natural skin and 2.5D overlays fade smoothly with `1 - 0.74 * xa`; 5-layer radiographic glass shell, flexing ribs, collapsing lungs, spermaceti wax, beating heart, and `2×` inspect zoom remain intact.
  - `canvas-callouts-spec.md`: Upright museum pills (`12px` / `11.5px` Nunito) stay inside live HUD insets and clear of side cards/FABs with deterministic anti-overlap.
  - `episode-pacing-and-continuity-spec.md`: All 2.5D motion (caustics, snow, bokeh, sonar, roll) is `state.time`-driven with $C^0$ continuity across phase transitions.
- [x] **Factual claims & telemetry:** No new scientific claims or altered dive numbers; all existing Sperm Whale parameters (`0–2,150 m`, `14–15 bpm` deep bradycardia, `10–30 kHz` terminal buzz, spermaceti oil cooling, collapsible ribcage/lungs, upside-down Colossal Squid jaw-alignment roll) match `REQUIREMENTS.md`.

---

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS (392/392) | 2026-12-08 | Verified at `daa18ae` (58 suites, 0 failures; 9 tests in `tests/depth25d.test.ts` + PWA `SHELL_CACHE = v104`). |
| Live browser check (`1280×800` & `390×844`) | PASS | 2026-12-08 | Walked 5 of 8 divers at `daa18ae` (whale, bluefin, Weddell, narwhal, penguin; same single review as `heros-in-2.5d`, spermy had no separate review — our choice to defer `check-*` until all heroes finished); full 8-diver coverage completed in `/check-feature` below. |
| Local checkpoint commit (`fix(spermy-in-2.5d): implemented`) | PASS | 2026-12-08 | Clean git tree on `20261208-heros-in-2.5D` (`daa18ae`) |
| `/check-code da25f64 plans/fixes/heros-2.5d-review-fixes` (combined re-run covering spermy-in-2.5d, heros-in-2.5d, polish, and review-fixes) | PASS | 2026-12-09 | Reviewed `dcebaff`; Must-Fix: 0; deferred: S4 flukes, S5 proboscis, N1–N4, plus minor Should-Fix (ghost timer cancel, `SHELL_CACHE` v106, lanternfish/krill loop gradient hoist, `storyGhostPath` transform-origin rect). Replaces the 2026-12-08 row below, which did not run as recorded. |
| Original check-code record (2026-12-08, `daa18ae`) | NOT RUN AS RECORDED | 2026-12-08 | Our choice: deferred `check-*` until all heroes were finished; no separate inside review of `daa18ae` ran (same copied row as `heros-in-2.5d`). |
| `/check-ui plans/fixes/spermy-in-2.5d 20261208 http://localhost:8129/` | PASS AFTER FIXES (as returned) | 2026-12-08 | Same single walk as `heros-in-2.5d` (whale, bluefin, Weddell, narwhal, penguin only, at `daa18ae`); 3 Should-Fix — new, not pre-existing. Superseded by the combined `/check-feature` walk (below). |
| `/check-feature plans/fixes/shipped/{spermy-in-2.5d,heros-in-2.5d,heros-2.5d-polish-and-surface} http://localhost:8129` | PASS | 2026-12-09 | Reviewed `d137584` (`PASS AFTER FIXES`, Must-Fix: 2), fixes verified at `dcebaff` via `plans/fixes/heros-2.5d-review-fixes` (M1 ghost arc + M2 honest review rows + combined `/check-code` & `/check-ui` PASS); report: `plans/code_reviews/20261208_heros-2.5d_feature_check/report.md`; deferred: S4, S5, N1–N4. |

---

## Decision Log
- **2026-12-08 (Spec):** Z-parallax marine snow and foreground DOF span both Spermy and its prey.
- **2026-12-08 (Implementation):** "Go for broke" on upgrading all Antarctic small creatures and Tier B fauna alongside Spermy, plus sunlit 2.5D Vertical Logging Pod companions (`118b274`..`b8248f7`).
- **2026-12-08 (Review Gate):** Our choice to defer `check-*` until all Hero Divers were finished; covered by the combined 2.5D review.
