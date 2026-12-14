# Micro-Spec: Cuttlefish replay pill runs under the Tier 4 card on phones (`cuttlefish-pill-vs-tier4-card`)
- **Status:** Exploring
- **Suitability:** needs bigger model — choosing where the pill goes (shorter label, wrap, or below the card) is a layout judgement, and the same pattern may hit other episodes with top-right cards.
- **Track:** B (Visual) — `high-speed-replay-spec.md` §3 Beat C: pill "clear of any Tier 4 card rect"; `canvas-callouts-spec.md` §2.
- **Source:** `/check-ui` on `replay-pill-top-clamp` (2026-12-14, Should-Fix).

## Evidence (checked at `0d3cf52`)
- At 390×844, `cuttlefishTelemetryCardRect` (`ts/render/episodesShared.ts:545`) puts the compact card at `y = HUD_FALLBACK_TOP_INSET + HUD_PILL_PAD = 112`, at the right edge.
- `drawCuttlefishHypnosisEpisode` centres the replay pill at `replayCenterX = Math.min(w * 0.48, w − 174 − 140)`, which is 76 at 390 px. So `pillX` clamps to 12, and the ~270 px "SLOW-MO REPLAY • 50× SLOWER (…ms)" pill reaches about x = 290, into the card.
- **Older than today's branch:** before `replay-pill-top-clamp` the pill sat at 94–122, which already overlapped the card's top 10 px. Today it is 112–140, a full overlap.

## Options (decide before building)
1. On compact viewports, shorten the label (drop "• 50× SLOWER"), so the pill ends before `card.x − 8`.
2. Place the pill below the card (`card.y + card.h + 8`) on compact viewports.
3. Generic: give the replay pill the Tier 4 rect and clamp its right edge to `card.x − 8`, letting the label shrink.

Check mantis and electric ray at 390×844 with the chosen fix (both have Tier 4 cards).
