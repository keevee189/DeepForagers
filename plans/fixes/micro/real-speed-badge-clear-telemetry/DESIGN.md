# Micro-Spec: "1.0× REAL SPEED" badges clear the phone telemetry bar (`real-speed-badge-clear-telemetry`)
- **Status:** Exploring
- **Suitability:** needs bigger model — the natural fix is in the shared `drawCuttlefishKineticBadge` (`ts/render/episodesShared.ts`), which 32 call sites across 3 episode chunks use, so it moves badges in many episodes and needs a visual check of each.
- **Track:** B (Visual) — `canvas-callouts-spec.md` §2 rule 1: "Tier 2–3 callouts, badges … MUST also stay clear of the same live HUD".
- **Source:** `/check-ui` on `replay-pill-top-clamp` (2026-12-14, Should-Fix). Older than today's branch.

## Evidence (checked at `0d3cf52`)
- Beat A badges (`'1.0× REAL SPEED • …'`) are drawn at centre y = 108 in cuttlefish, electric ray and gannet. `drawCuttlefishKineticBadge` clamps only to `by ≥ 96` (box height 22, so the top is at 97).
- On phones the telemetry bar ends at `y = 104` (`canvas-callouts-spec.md` §2), so the badge's top 7 px sit under the bar. Mantis already uses `mantisSafeTopY = Math.max(108, topInset + 22)` and is clear.

## Options
1. **Local** (simple): at the three sites, use `Math.max(108, (rctx.hudLayout?.topInset ?? 104) + 22)` like mantis. This is local-ok if split into one card per episode.
2. **Shared:** clamp inside `drawCuttlefishKineticBadge` to `by ≥ topInset + HUD_PILL_PAD + 11` from `usableHudLayout`. This fixes every episode at once but moves many badges, so it needs `/check-ui` on all of them.
