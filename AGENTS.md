# DeepForagers — Project Standards & Permanent Agent Rules

## Mandatory Two-Stage Gate (Ideation & Design Review Before Implementation)

For any new **Hero Diver**, **Rare Ocean Episode**, or **major visual/platform feature**, you MUST follow two strictly separated stages:

### Stage 1 — Ideation & Visual Design Review (`[Exploring]`)
- **Trigger:** Any request to brainstorm, explore, design, or create visual storytelling for a new episode/diver/feature (including questions like *"Can we do..."*, *"How should we tell the story of..."*, or *"Let's design..."*).
- **Allowed outputs ONLY:**
  1. `plans/FUTURE_EPISODES/<slug>/DESIGN.md`
  2. `plans/FUTURE_EPISODES/<slug>/preview.html` (lightweight standalone visual storyboard — **~250–400 lines max**, never a 1,000+ line production engine clone)
  3. Marking the item `[Exploring]` in `plans/FUTURE_EPISODES/ideas.md`
- **Lightweight `preview.html` Scope (Context-Safe):**
  - Focus ONLY on **composition, color palette, 4-chapter keyframe progression (`1–4` switcher), basic X-Ray (`X`) organ/shell layout, and HUD/telemetry clearance zones**.
  - Use simple geometric silhouettes and minimal motion cues; do **NOT** duplicate production physics engines, large particle arrays, live oscilloscope shaders, or hotspot modal systems.
  - Do **NOT** read full 1,000+ line `preview.html` files or `ts/render/episodes.ts` as templates during Stage 1.
- **FORBIDDEN during Stage 1:** Do **NOT** modify `ts/`, `tests/`, `audio/narration/`, `index.html`, `styles.css`, `REQUIREMENTS.md`, or `plans/IMPLEMENTED_EPISODES/`, and do **NOT** generate narration WAVs.
- **HARD STOP:** Present `DESIGN.md` and `preview.html` to the user and **stop**. Wait for explicit review and approval before doing anything in Stage 2.

### Stage 2 — Production Implementation (`[Approved]` → `[Implemented]`)
- **Trigger:** ONLY after the user explicitly approves the design/preview and gives a clear go-ahead to implement (e.g., *"Approved, implement it"* or *"Go ahead and build this in the app"*).
- **Actions:** Implement in `ts/`, `tests/`, `audio/narration/`, move the design folder to `plans/IMPLEMENTED_EPISODES/<slug>/`, update `REQUIREMENTS.md` & `ideas.md`, and run Mandatory Pre-Ship Verification.

---

## Fixes Workflow (`plans/fixes/` → `plans/fixed/`)

Fixes and targeted platform improvements follow a separate lifecycle from `FUTURE_EPISODES/` releases:
- **Active Fix Spec:** Create the design and requirements spec under `plans/fixes/<id>/DESIGN.md` (with `Status: Exploring` during design review). Do not modify production code until the spec is approved.
- **State & Edge-Case Checklist (Required in `DESIGN.md`):** Before coding, every fix spec must explicitly address:
  1. **Omitted vs. Explicit Inputs (Tri-State):** When an optional flag/parameter is omitted (`null`), preserve existing user state (`localStorage`, active toggles) rather than overwriting it with a default `false`.
  2. **Idempotency & Re-Entry:** When an action, route, or `popstate` fires for the *already active* experience, preserve in-flight state (chapter, simulation progress) instead of resetting.
  3. **History & Focus Hygiene:** Overlay/subsidiary transitions must avoid flooding browser history and clear focus from newly hidden elements.
- **No Auto-Archival:** Once implemented, keep the folder in `plans/fixes/<id>/` while post-implementation testing and validation take place.
- **Explicit Archival Gate:** Move `plans/fixes/<id>/` to `plans/fixed/<id>/` **only** after post-implementation testing and validation are complete and the user and agent explicitly agree to archive it.

---

## Directory Separation (`plans/` vs `rules/`)
- **`rules/standards/`**: Common expectations, invariants, and technical standards for the entire DeepForagers application.
- **`plans/`**: Solely for feature plans, episode designs, fixes, and implementation/refactoring roadmaps (`FUTURE_EPISODES/`, `IMPLEMENTED_EPISODES/`, `fixes/`, `fixed/`, etc.).

## Technical Standards (`rules/standards/`)

Before designing, implementing, or modifying any **Hero Diver**, **Rare Ocean Episode**, **Radiographic X-Ray**, **on-canvas callout/telemetry**, or **narration/animation timeline** in DeepForagers, **always list, read, and strictly follow every active standard in `rules/standards/`**:

- **`rules/standards/x-ray-spec.md`** — 5-layer Radiographic Glass X-Ray visual & anatomical language (never opaque FLIR; translucent cyan glass shell + articulated skeleton/internal structure + canonical organ colors + upright museum pills).
- **`rules/standards/canvas-callouts-spec.md`** — 4-tier on-canvas messaging hierarchy, bundled fonts (`Nunito`/`Outfit`), HUD exclusion margins, right-edge telemetry clearance (`rightMargin`), and deterministic vertical anti-overlap.
- **`rules/standards/episode-pacing-and-continuity-spec.md`** — Universal narration headroom (`≥ 1.5 s` hard floor everywhere; `≥ 3.0 s` target for new/widened episodes via `EPISODE_STORY_CLOCKS`, with no artificial upper duration cap), `state.time`-driven continuous living/ambient motion so boundary holds never freeze the ocean, fluid completion with and without voice, and $C^0$ continuity across all chapter boundaries (zero position, pitch, or morph blips).
- **`rules/standards/high-speed-replay-spec.md`** — Forensic two-pass replay standard for ballistic/sub-half-second skills (`< ~0.5 s`): always show the unfiltered `1.0×` Real-Speed action first (motion-blur + aftermath beat), then `↺ Rewind` (`u: 1 → 0` + cyan flash), then `↺ Slow-Mo Replay` using one shared zero-buffer pure `evaluate<Action>(strikeU)` evaluator.

> **Living Directory Rule:** Treat `rules/standards/` as the single source of truth. Any new `*.md` standard added to `rules/standards/` in the future is automatically binding and must be read and enforced before making changes.

## Mandatory Pre-Ship Verification
- Run `npm run typecheck && npm run build && npm test` and verify all suites pass (including `tests/narration.test.ts` headroom & voice-fluidity checks and `tests/simulation.test.ts` continuity & pill-layout invariants).
- **Browser-Level Verification (UI / Routing / State Changes):** Whenever a change touches DOM wiring, routing, `localStorage`, `popstate`, or keyboard navigation, run a live browser check (or E2E smoke script) verifying deep links, `Esc` hierarchy, Back/Forward state preservation, and zero console/page errors before review or archival.
