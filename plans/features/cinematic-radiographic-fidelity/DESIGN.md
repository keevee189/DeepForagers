# Feature Spec: Cinematic Radiographic Rendering Fidelity (`cinematic-radiographic-fidelity`)

> **How to use:** Copy to `plans/features/<id>/DESIGN.md` with `Status: Exploring`. *"Spec approved"* moves `Fix Spec` to `Implementation Ready` and commits the spec locally (`spec(<id>): approved`), then stops. Do not modify production code until *"Start implementation"* (Phase 2a). Keep in the active folder after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/features/shipped/<id>/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Exploring | 2026-12-19 | Parked as a separate feature from the Quick Tour ideation session with reference mockup |
| 2a — Build & Polish | Pending | | Trigger: *"Start implementation"* |
| 2b — Checkpoint & Review | Pending | | Commit (`fix(cinematic-radiographic-fidelity): implemented`): |
| Archived | Pending | | |

- **Track:** `Track B — Visual / Simulation / Retrofit` *(Track A: `N/A — visual rendering enhancement only; no routing, overlay, or state schema changes`)*
- **Governing standards:** [`dimensional-rendering-spec.md`](../../../rules/standards/dimensional-rendering-spec.md), [`x-ray-spec.md`](../../../rules/standards/x-ray-spec.md), [`canvas-callouts-spec.md`](../../../rules/standards/canvas-callouts-spec.md)
- **Decision Log:**
  - `2026-12-19` · Ideation · Track this as a **separate feature** from `quick-tour`, using the Candidate C Sperm Whale mockup as north-star visual inspiration · Rejected: bundling rendering changes into `quick-tour` · Keeps scope focused and lets us benchmark 60 fps canvas techniques independently.
  - `2026-12-19` · Ideation · **Dual pilot (`spermy` + Southern Elephant Seal):** Prove one shared lighting/bloom helper across two contrasting silhouettes (boxy whale vs. sinuous pinniped) before generalizing to the remaining Hero Divers · Keeps the solution clean and reusable rather than a one-off hack.
  - `2026-12-19` · Ideation · **3 iron 60 fps rules:** (1) zero per-frame `shadowBlur` or canvas filters (pre-bake radial glow/haze sprites once); (2) zero per-frame path/object allocations (reuse existing spine/body paths); (3) seamless `xa` X-Ray crossfade with zero pop.

## Visual Inspiration (North Star)
Saved reference image: [`inspiration-sperm-whale-candidate-c.jpg`](./inspiration-sperm-whale-candidate-c.jpg)

![Inspiration — Translucent radiographic Sperm Whale diving in volumetric deep ocean](./inspiration-sperm-whale-candidate-c.jpg)

> **Important framing:** This AI-rendered image is an **art-direction target, not a literal pixel spec**. DeepForagers renders everything live at 60 fps in 2D Canvas with dynamic X-Ray crossfades, camera zoom, and interactive hit-testing. The goal is to borrow its highest-leverage *procedural* cues without sacrificing 60 fps smoothness or breaking our 5-layer Radiographic X-Ray grammar.

## 1. Problem & Root Cause
Our live 2D Canvas heroes (such as `spermy`, the Sperm Whale) are clean and anatomically legible, but compared against the inspiration image they have room to gain dramatic depth and museum-grade atmosphere:
- Dorsal/head lighting and top-down volumetric light shafts can feel flatter than the soft subsurface-lit look in the reference.
- The transition from deep-water background to the translucent cyan X-Ray shell lacks subtle layered rim glow and soft internal bloom around the skeleton.
- Distant prey (Tier B silhouettes like giant squid) can pop too uniformly instead of receding naturally into abyssal depth haze.

## 2. Proposed Fix & Files Touched *(Draft — to refine during dedicated `/ideate`)*
Explore incremental, **cache-friendly** 2D Canvas upgrades layered cleanly on top of the existing 2.5D pipeline (`ts/render/depth25d.ts`) — **co-piloted on Sperm Whale (`spermy`) and Southern Elephant Seal** before generalizing to all Hero Divers:
1. **Directional top-down Fresnel rim light + deeper belly contrast *(highest visual leap)*:** Soft ice-blue dorsal contour gradient keyed to the scene's single light source (`dimensional-rendering-spec.md`) paired with a darker slate-navy lower belly so the translucent skeleton pops cleanly.
2. **Pre-cached frosted-glass X-Ray bloom *(highest visual leap)*:** Once-cached radial cyan glow sprites composited softly behind the skull, ribs, and spine (zero per-frame `shadowBlur` or heavy canvas filter allocations).
3. **Tier B / C abyssal haze & silhouette separation:** Blue-shifted atmospheric falloff and faint bioluminescent particle layering behind distant prey (e.g., giant squid) so the hero leaps forward in 2.5D depth.
4. **Subtle dorsal caustic shimmer:** Time-driven (`state.time`), low-opacity caustic ribbon bands drifting softly along the upper back in sunlit/twilight transitions, fading naturally to zero in abyssal zones (no fake sun in dark zones).
5. **Preserve 60 fps & X-Ray contracts:** Keep `1 - 0.74 * xa` X-Ray skin fade, `is25dScene` / `projectCreatureScreenX` hit-test parity, and measure `#app` telemetry (`data-raf-smooth-pct`, `data-raf-max-ms`, `data-raf-samples`).

### Likely Files Touched *(TBD in dedicated `/ideate`)*
- `ts/render/divers.ts` (co-pilot **Sperm Whale (`spermy`)** + **Southern Elephant Seal** rendering passes)
- `ts/render/depth25d.ts` (shared cached glow/haze sprites and Fresnel rim helper)
- `ts/render/heroOverlays.ts` (X-Ray glass rim / bloom integration)
- `rules/standards/dimensional-rendering-spec.md` & `rules/standards/x-ray-spec.md` (only if shared grammar is promoted)

### Open Questions for Dedicated `/ideate`
1. Extract shared helper from **Sperm Whale + Southern Elephant Seal** co-pilot to generalize cleanly to Weddell Seal, Narwhal, Emperor Penguin, and the remaining Hero Divers.
2. Measure exact frame-time impact of each cue (`data-raf-smooth-pct`, `data-raf-max-ms`) so we keep locked 60 fps on mobile too.
3. Verify any brightened cyan glow does **not** reduce legibility of upright museum pills (`canvas-callouts-spec.md`).

## 3. Track Checklists

### Track A — UI, Routing & State Edge Cases
- `N/A — visual rendering enhancement only; no routing, overlay, or state schema changes`

### Track B — Visual, Simulation & Standards Retrofit
- [ ] **Applicable `rules/standards/*.md` invariants:** Verify `dimensional-rendering-spec.md` (single light source, Tier A/B/C haze, no fake sun in dark zones, once-cached sprites), `x-ray-spec.md` (5-layer translucent cyan glass X-Ray, canonical organ colors, `1 - 0.74 * xa` fade), and `canvas-callouts-spec.md` (upright museum pill contrast & anti-overlap).
- [ ] **Performance budget:** Verify zero per-frame allocations / `shadowBlur` spikes and record 60 Hz smoothness telemetry (`data-raf-smooth-pct`, `data-raf-max-ms`).
- [ ] **Factual claims & telemetry:** Pure rendering polish; anatomy & organ colors remain faithful to `spermy`'s existing anatomical spec.

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | |
| Live browser check (`1280×800` & `390×844`; exterior + X-Ray + depth zones + `data-raf-smooth-pct`) | | | |
| Local checkpoint commit (`fix(cinematic-radiographic-fidelity): implemented`) | | | Clean git tree before review |
| `/check-code <base-branch> plans/features/cinematic-radiographic-fidelity` | | | Reviewed sha; Must-Fix resolved and re-checked to `PASS`; deferred items |
| `/check-ui plans/features/cinematic-radiographic-fidelity <base-branch> <url>` | | | Fresh build; Must-Fix resolved and re-checked to `PASS` |
