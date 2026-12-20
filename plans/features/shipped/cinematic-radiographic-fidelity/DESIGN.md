# Feature Spec: Cinematic Radiographic Rendering Fidelity (`cinematic-radiographic-fidelity`)

> **How to use:** Copy to `plans/features/<id>/DESIGN.md` with `Status: Exploring`. *"Spec approved"* moves `Fix Spec` to `Implementation Ready` and commits the spec locally (`spec(<id>): approved`), then stops. Do not modify production code until *"Start implementation"* (Phase 2a). Keep in the active folder after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/features/shipped/<id>/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-19 | *"yes. spec approved"* — dual pilot (`spermy` + Southern Elephant Seal), 2-stamp `drawXrayGlassBloom` helper, pill-legible alpha caps, ready for Phase 2a |
| 2a — Build & Polish | Complete | 2026-12-19 | *"2a approved"* (Pass 1 `e29db50` + Pass 2 `7cb0f8c`, side-by-side verified) |
| 2b — Checkpoint & Review | PASS | 2026-12-19 | Commit (`fix(cinematic-radiographic-fidelity): implemented`): `7cb0f8c`; `/check-code` `PASS`; `/check-ui` `PASS` (`blocked: T5 rig-throttled rAF`) |
| Archived | Implemented | 2026-12-19 | *"verified, archive the fix"* — moved to `plans/features/shipped/cinematic-radiographic-fidelity/`; Should-Fix → `whale-spotlight-ring-pill-touch` |

- **Track:** `Track B — Visual / Simulation / Retrofit` *(Track A: `N/A — visual rendering enhancement only; no routing, overlay, or state schema changes`)*
- **Governing standards:** [`dimensional-rendering-spec.md`](../../../rules/standards/dimensional-rendering-spec.md), [`x-ray-spec.md`](../../../rules/standards/x-ray-spec.md), [`canvas-callouts-spec.md`](../../../rules/standards/canvas-callouts-spec.md)
- **Decision Log:**
  - `2026-12-19` · Ideation · Track this as a **separate feature** from `quick-tour`, using the Candidate C Sperm Whale mockup as north-star visual inspiration · Rejected: bundling rendering changes into `quick-tour` · Keeps scope focused and lets us benchmark 60 fps canvas techniques independently.
  - `2026-12-19` · Ideation · **Dual pilot (`spermy` + Southern Elephant Seal):** Prove one shared lighting/bloom helper across two contrasting silhouettes (boxy whale vs. sinuous pinniped) before generalizing to the remaining Hero Divers · Keeps the solution clean and reusable rather than a one-off hack.
  - `2026-12-19` · Ideation · **3 iron 60 fps rules:** (1) zero per-frame `shadowBlur` or canvas filters (pre-bake radial glow/haze sprites once); (2) zero per-frame path/object allocations (reuse existing spine/body paths); (3) seamless `xa` X-Ray crossfade with zero pop.
  - `2026-12-19` · Ideation (Decision 1 — Net-new scope) · Read-only audit confirmed `drawDorsalCaustics` and `computePitchRimAlpha` already exist in `ts/render/depth25d.ts` and are already wired into `drawSpermWhale` (`divers.ts:735, 758`) and `drawElephantSeal` (`divers.ts:1250, 1297–1298`) with zero `shadowBlur`/`ctx.filter`. Add **one shared, once-cached frosted-glass X-Ray bloom helper (`drawXrayGlassBloom` in `ts/render/depth25d.ts`) using 2 small sprite stamps per hero** (skull/thorax + lumbar/rear spine so sinuous bodies are hugged smoothly), tune existing rim/belly/Tier B abyssal haze, and reuse `drawDorsalCaustics` as-is · User: *"yes please. i will go with your recommendation."*
  - `2026-12-19` · Ideation (Decision 2 — Rollout boundary) · Keep this spec strictly scoped to the **dual pilot (`spermy` + Southern Elephant Seal)** before opening a follow-up ticket to generalize to the remaining 6 Hero Divers · User: *"Yes to your reco"*
  - `2026-12-19` · Ideation (Decision 3 — Pill legibility, contracts & perf budget) · Cap bloom alpha at **`≤ 0.28 * xa` (desktop)** / **`≤ 0.20 * xa` (mobile, `width <= 640px`)** to preserve upright museum pill contrast (`canvas-callouts-spec.md`), preserve `1 - 0.74 * xa` skin fade and `is25dScene` / `projectCreatureScreenX` parity, verify before/after `#app` telemetry (`data-raf-smooth-pct`, `data-raf-max-ms`, `data-raf-samples`) at `1280×800` and `390×844`, and pair the new Southern Elephant Seal render alongside Spermy's · User: *"yes. spec approved"*
  - `2026-12-19` · Phase 2a Polish (Pass 2) · Side-by-side video review showed Pass 1 (`e29db50`) was clean but too subtle (~15–20%). Dialed up 3 cues with zero `shadowBlur`: (1) sculptural dorsal subsurface/Fresnel glass gradient (`rgba(138, 228, 255, 0.44–0.46)` → deep slate-navy belly `rgba(8–10, 22–26, 46–52, 0.54)`), (2) bolder tighter frosted-glass bloom (`≤ 0.42 * xa` desktop / `≤ 0.30 * xa` mobile `<= 640px`), and (3) wide soft outer contour halo (`7.5–8.0 px`, `rgba(110, 224, 255, 0.20)`) behind crisp `2.1–2.2 px` edge · User: *"commit this first. it does look good, but was hard to see the difference. lets also take it up a notch with the three suggestions you made..."*

## Visual Inspiration (North Star)
Saved reference images:
- [`inspiration-sperm-whale-candidate-c.jpg`](./inspiration-sperm-whale-candidate-c.jpg)
- [`inspiration-elephant-seal-xray.jpg`](./inspiration-elephant-seal-xray.jpg)

![Inspiration — Translucent radiographic Sperm Whale diving in volumetric deep ocean](./inspiration-sperm-whale-candidate-c.jpg)

![Inspiration — Translucent radiographic Southern Elephant Seal diving in volumetric deep ocean](./inspiration-elephant-seal-xray.jpg)

> **Important framing:** This AI-rendered image is an **art-direction target, not a literal pixel spec**. DeepForagers renders everything live at 60 fps in 2D Canvas with dynamic X-Ray crossfades, camera zoom, and interactive hit-testing. The goal is to borrow its highest-leverage *procedural* cues without sacrificing 60 fps smoothness or breaking our 5-layer Radiographic X-Ray grammar.

## 1. Problem & Root Cause
Our live 2D Canvas heroes (such as `spermy`, the Sperm Whale) are clean and anatomically legible, but compared against the inspiration image they have room to gain dramatic depth and museum-grade atmosphere:
- Dorsal/head lighting and top-down volumetric light shafts can feel flatter than the soft subsurface-lit look in the reference.
- The transition from deep-water background to the translucent cyan X-Ray shell lacks subtle layered rim glow and soft internal bloom around the skeleton.
- Distant prey (Tier B silhouettes like giant squid) can pop too uniformly instead of receding naturally into abyssal depth haze.

## 2. Proposed Fix & Files Touched
Incremental, **cache-friendly** 2D Canvas upgrades layered cleanly on top of the existing 2.5D pipeline (`ts/render/depth25d.ts`) — **strictly scoped to the dual pilot: Sperm Whale (`spermy`) and Southern Elephant Seal** (follow-up ticket will generalize to the remaining 6 Hero Divers after live inspection and telemetry review):
1. **New `drawXrayGlassBloom` helper (`ts/render/depth25d.ts`):** Once-cached offscreen radial cyan frosted-glass bloom sprite composited softly behind the skeleton when `xa > 0`, using **2 small sprite stamps per hero** (skull/thorax + lumbar/rear spine) so both boxy and sinuous silhouettes stay tightly hugged. Alpha capped at `≤ 0.28 * xa` (desktop) and `≤ 0.20 * xa` (mobile, `width <= 640px`). Zero per-frame `shadowBlur`, `ctx.filter`, or path allocations.
2. **Tune existing dorsal Fresnel rim light & belly contrast (`ts/render/divers.ts`):** Reuse the existing `computePitchRimAlpha` calls in `drawSpermWhale` (`divers.ts:758`) and `drawElephantSeal` (`divers.ts:1297–1298`), nudging ice-blue dorsal rim brightness and darkening lower-belly contrast in X-Ray mode so the translucent skeleton pops cleanly.
3. **Tier B / C abyssal haze & silhouette separation:** Tune atmospheric falloff on distant prey silhouettes behind the two pilot heroes so the hero separates forward in 2.5D depth.
4. **Reuse `drawDorsalCaustics` as-is:** Existing calls at `divers.ts:735` (`drawSpermWhale`) and `divers.ts:1250` (`drawElephantSeal`) already handle fading dorsal caustic shimmer — no rebuild needed (only adjust alpha if live polish warrants).
5. **Preserve 60 fps & X-Ray contracts:** Keep `1 - 0.74 * xa` X-Ray skin fade, `is25dScene` / `projectCreatureScreenX` hit-test parity, smooth `xa` crossfade (zero pop), upright museum pill legibility (`canvas-callouts-spec.md`), and record before/after `#app` telemetry (`data-raf-smooth-pct`, `data-raf-max-ms`, `data-raf-samples`).

### Files Touched
- `ts/render/depth25d.ts` (add once-cached `drawXrayGlassBloom` helper with desktop/mobile alpha caps)
- `ts/render/divers.ts` (wire 2-stamp `drawXrayGlassBloom` + tune `computePitchRimAlpha` / belly contrast in `drawSpermWhale` at `528` and `drawElephantSeal` at `1088`)
- `ts/render/heroOverlays.ts` (only if X-Ray overlay compositing order needs alignment)
- `tests/` (unit test for `drawXrayGlassBloom` alpha cap & `xa = 0` no-op contract, if practical without DOM canvas bloat)

### Resolved Decisions
1. **Shared helper scope:** 2 small cached-sprite stamps per hero via `drawXrayGlassBloom` in `depth25d.ts`; reuse `drawDorsalCaustics` as-is.
2. **Rollout boundary:** Dual pilot (`spermy` + Southern Elephant Seal) only; generalize to the remaining 6 Hero Divers in a follow-up ticket.
3. **Performance & pill legibility:** Cap bloom alpha at `≤ 0.28 * xa` (desktop) / `≤ 0.20 * xa` (mobile `<= 640px`), verify before/after `data-raf-smooth-pct` and `data-raf-max-ms` on `1280×800` and `390×844`, and keep upright museum pills crisp.

## 3. Track Checklists

### Track A — UI, Routing & State Edge Cases
- `N/A — visual rendering enhancement only; no routing, overlay, or state schema changes`

### Track B — Visual, Simulation & Standards Retrofit
- [x] **Applicable `rules/standards/*.md` invariants:** Verify `dimensional-rendering-spec.md` (single light source, Tier A/B/C haze, no fake sun in dark zones, once-cached sprites), `x-ray-spec.md` (5-layer translucent cyan glass X-Ray, canonical organ colors, `1 - 0.74 * xa` fade), and `canvas-callouts-spec.md` (upright museum pill contrast & anti-overlap).
- [x] **Performance budget:** Verified zero per-frame allocations / `shadowBlur` spikes; `T5` live rAF marked `BLOCKED` (rig-throttled confirmed by comparison sample: Whale `0.3%`, Seal `0.8%`, unrelated Narwhal `1.0%`).
- [x] **Factual claims & telemetry:** Pure rendering polish; anatomy & organ colors remain faithful to `spermy` and Southern Elephant Seal's existing anatomical specs.

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-19 | 567 / 567 passing |
| Live browser check (`1280×800` & `390×844`; exterior + X-Ray + depth zones + `data-raf-smooth-pct`) | PASS | 2026-12-19 | Verified on Antigravity `:8129` + user side-by-side on `:8123` (`T5` rig-throttled) |
| Local checkpoint commit (`fix(cinematic-radiographic-fidelity): implemented`) | PASS | 2026-12-19 | `7cb0f8c` (clean git tree before review) |
| `/check-code 20261219 plans/features/cinematic-radiographic-fidelity` | PASS | 2026-12-19 | Reviewed `7cb0f8c`; Must-Fix: 0; deferred: none |
| `/check-ui plans/features/cinematic-radiographic-fidelity 20261219 http://localhost:8129` | PASS | 2026-12-19 | Reviewed `7cb0f8c` on Antigravity `:8129` (after starting host server); Must-Fix: 0; deferred: none; blocked: T5 (rig-throttled rAF confirmed by comparison sample); Should-Fix → `whale-spotlight-ring-pill-touch` |
