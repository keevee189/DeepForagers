# DeepForagers — Project Standards & Permanent Agent Rules

Before designing, implementing, or modifying any **Hero Diver**, **Rare Ocean Episode**, **Radiographic X-Ray**, **on-canvas callout/telemetry**, or **narration/animation timeline** in DeepForagers, **always list, read, and strictly follow every active standard in `plans/standards/`**:

- **`plans/standards/x-ray-spec.md`** — 5-layer Radiographic Glass X-Ray visual & anatomical language (never opaque FLIR; translucent cyan glass shell + articulated skeleton/internal structure + canonical organ colors + upright museum pills).
- **`plans/standards/canvas-callouts-spec.md`** — 4-tier on-canvas messaging hierarchy, bundled fonts (`Nunito`/`Outfit`), HUD exclusion margins, right-edge telemetry clearance (`rightMargin`), and deterministic vertical anti-overlap.
- **`plans/standards/episode-pacing-and-continuity-spec.md`** — Universal narration headroom (`≥ 1.5 s` hard floor everywhere; `≥ 3.0 s` target for new/widened episodes via `EPISODE_STORY_CLOCKS`, with no artificial upper duration cap), `state.time`-driven continuous living/ambient motion so boundary holds never freeze the ocean, fluid completion with and without voice, and $C^0$ continuity across all chapter boundaries (zero position, pitch, or morph blips).
- **`plans/standards/high-speed-replay-spec.md`** — Forensic two-pass replay standard for ballistic/sub-half-second skills (`< ~0.5 s`): always show the unfiltered `1.0×` Real-Speed action first (motion-blur + aftermath beat), then `↺ Rewind` (`u: 1 → 0` + cyan flash), then `↺ Slow-Mo Replay` using one shared zero-buffer pure `evaluate<Action>(strikeU)` evaluator.

> **Living Directory Rule:** Treat `plans/standards/` as the single source of truth. Any new `*.md` standard added to `plans/standards/` in the future is automatically binding and must be read and enforced before making changes.

## Mandatory Pre-Ship Verification
- Run `npm run typecheck && npm run build && npm test` and verify all suites pass (including `tests/narration.test.ts` headroom & voice-fluidity checks and `tests/simulation.test.ts` continuity & pill-layout invariants).
