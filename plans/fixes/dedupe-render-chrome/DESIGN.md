# Fix Spec: Dedupe copy-pasted render chrome (`dedupe-render-chrome`)
- **Status:** Approved (step 1) — Vijay, 2026-12-14: "fix spec approved for specs-2"
- **Track:** B — Visual / Standards Retrofit (zero visual change intended)
- **Bug ID:** C.261214143017
- **Player impact:** not a bug
- **Builder:** Claude or Gemini Neon only. Not a micro card: it spans 4 episode chunks and must stay pixel-identical.
- **Created:** 2026-12-14, from the replay-pill-top-clamp run analysis (9 of 43 local-agent turns went on re-checking 8 copies of the same block).
- **Related:** lands before the file split ([`split-giant-files`](../shipped/split-giant-files/DESIGN.md), on branch `20261214-split-giant-files`); after the [`font-floor-*`](../micro/README.md) batch (see Order).

## Problem
The same drawing code is pasted per episode, so one fix becomes N edits plus N checks. That's slow for any agent, and for the local agent it's the main cost: each copy is several think-then-read turns.

## Step 1 — Shared replay pill (10 copies → 1 helper)
Top-centre "↺ REWINDING …" and "↺ SLOW-MO REPLAY …" pills (`high-speed-replay-spec.md`, `canvas-callouts-spec.md` Tier 3). Each copy does: `save` → font `800 11.5px Outfit, Nunito, sans-serif` → `pillW = max(minW, measure + pad)` → `pillX = max(12, centerX − pillW/2)` → dark fill + coloured 1.4 px stroke round-rect → (slow-mo only) pulsing dot at `pillX + 16` → centred label (slow-mo text offset `+7`) → `restore`.

| File | Function | Rewind line | Slow-mo line | Y today |
| :--- | :--- | :--- | :--- | :--- |
| `ts/render/episodes/sensoryReef.ts` | `drawCuttlefishHypnosisEpisode` | 3271 | 3290 | `replayPillTopY(rctx.hudLayout, w, h)` |
| same | `drawMantisShrimpStrikeEpisode` | 4830 | 4849 | same |
| same | `drawElectricRayBatteryEpisode` | 6892 | 6911 | same |
| `ts/render/episodes/cetaceanPack.ts` | `drawGannetPlungeEpisode` | 5248 | 5267 | `replayPillTopY(rctx.hudLayout, width, height)` |
| `ts/render/episodes/pelagicHunters.ts` | `drawThresherWhipEpisode` | 594 | 627 | own copy: `Math.max(94, hudTop + 8)`, `hudTop = 0` when no usable layout |

Line numbers are at `19cb474`; search for the label text if they moved.

**Helper** (in `ts/render/episodesShared.ts`, which all 5 chunks already import, so no new module and no `SHELL_PRECACHE_URLS` change):
```ts
export interface ReplayPillStyle { minW: number; pad: number; h: number; radius: number; fill: string; stroke: string; text: string; pulseDot?: { color: string; phase: number } }
export const REWIND_PILL_STYLE: Omit<ReplayPillStyle, 'minW'> = { pad: 28, h: 26, radius: 13, fill: 'rgba(6, 20, 38, 0.88)', stroke: 'rgba(56, 232, 255, 0.85)', text: '#cffafe' };
export const SLOW_MO_PILL_STYLE: Omit<ReplayPillStyle, 'minW' | 'pulseDot'> = { pad: 38, h: 28, radius: 14, fill: 'rgba(6, 20, 38, 0.88)', stroke: 'rgba(245, 185, 66, 0.85)', text: '#fef3c7' };
export function drawReplayPill(ctx: CanvasRenderingContext2D, rctx: EpisodeRenderContext, label: string, centerX: number, w: number, h: number, style: ReplayPillStyle): HudRect
```
Y comes from `replayPillTopY(rctx.hudLayout, w, h)`. The helper returns the pill rect, so a later change can add it to exclusions. Per-site values (min width, padding, colours, fill `rgba(6,20,38,.88)` vs thresher `rgba(8,28,56,.88)`) are passed in unchanged.

**One known behaviour difference, decide before building:** thresher uses `hudTop = 0` when the HUD layout is missing or stale, which gives **94**. `replayPillTopY` gives **112** in that case. Live layout is the same in both. Proposed: accept 112. It's the safer fallback, and it's what the other 8 pills already do since `replay-pill-top-clamp`. Record it in the Decision Log, since it's the only intended pixel change.

## Step 2 — Shared telemetry-card rows (4 near-copies)
"Label above value" rows on episode telemetry cards:

| File | Function | Label font today | Value font | Value Δy | Extras |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `sensoryReef.ts:5467` | `drawMantaTelemetryCard` | `700 8.8px Outfit` | `800 11px Nunito` | 13 | progress bar |
| `sensoryReef.ts:5989` | `drawElectricRayTelemetryCard` | `700 8.6px Outfit` | `800 11px Nunito` | 12.5 | progress bar |
| `cetaceanPack.ts:6239` | `drawDolphinMudRingEpisode` | `700 9px Nunito` | `800 9px` (mobile) / `10px` Nunito | 12 | — |
| `deepTinyLife.ts:3339` | `drawCoralSpawningCard` (`row` closure) | `600 ${mob ? 9 : 10}px Nunito` | `700 ${mob ? 11 : 12.5}px Nunito` | 13 / 15 | — |

**Helper:** `drawTelemetryRow(ctx, x, y, label, value, { labelFont, labelColor, valueFont, valueColor, valueDy })` in `episodesShared.ts`. The progress bar stays at the call site, since only 2 of 4 have it.

**Relation to the font-floor cards:** step 2 does **not** obsolete them. It's a no-change refactor, so it would carry today's 8.6 / 8.8 / 9 px through unchanged. The font-floor cards are the fix. Doing them **first** makes the 3 label fonts identical (9.5 px), which leaves step 2 with fewer per-site parameters. The deepTinyLife coral row (mobile 9 px, written as a template) is outside the guard's view. Raise it to 9.5 in step 2, recorded as an intended change, or open a separate card for it.

## Step 3 — Waterline labels: dropped
A search at `19cb474` found no copied waterline-label drawing code (the bluefin waterline fix added one shared `waterlineBandRect`). Nothing to dedupe.

## Tests
- **Unit:** `drawReplayPill` with a stub context: it returns the rect at `replayPillTopY`, `pillX ≥ 12`, and the width is the larger of `minW` and measure + pad.
- **Source scan** (using `scanSources` from the [`test-helpers`](../micro/test-helpers/DESIGN.md) card): no file under `ts/render/episodes/` contains `'↺  REWINDING'` or `SLOW-MO REPLAY •` outside a `drawReplayPill(` call, and none sets `pillY =`. The scan must assert it found more than 0 files.
- **Pixel identity:** for each of the 5 episodes, seek to chapter 3 rewind and slow-mo at 1280×800 and 390×844, take canvas screenshots before and after on the builder's own port, and diff them. They must be identical, except thresher in the no-layout fallback case (above).
- `npm run typecheck && npm run build && npm test` green.

## Done
- 10 pill copies → 10 `drawReplayPill(...)` calls. 4 row copies → `drawTelemetryRow`.
- Net line count goes down (expect about −250).
- The pixel diffs pass, with only the decided thresher fallback differing.
- `/check-code` PASS. `/check-ui` PASS on the 5 episodes.

## Order (2026-12-14 afternoon)
1. `test-helpers` (micro, local-ok): gives step 1 its scan helper (landed at `8891f2b`, after `replay-badge-below-pill`). **Build order (approved):** step 1 now; step 2 after the font-floor cards.
2. `canvas-type-scale-guard` (in progress), then the 6 `font-floor-*` cards (local, KV-cache experiment).
3. This spec, step 1 (replay pill), once approved, by Claude or Gemini Neon.
4. This spec, step 2 (rows).
5. `split-giant-files`, later, once portrait animation work is done.

## Builder brief (Gemini Neon, step 1 only)
1. Start after `test-helpers` lands. `git worktree add /data/agent-home/DeepForagers-neon 20261214-micro-specs-2`, symlink or install `node_modules`, and build there (its own `dist/`).
2. Serve only on port 8129 (`PORT=8129 node dist-server/server.js`); stop with `fuser -k 8129/tcp`. Never use 8123 or 8124.
3. Implement **step 1** exactly as above. Line numbers were taken before `replay-badge-below-pill` (`4130008`) and may be off by a line or two: find each site by its function name. Leave the `replayBadgeY` badge calls as they are.
4. Tests and Done above, including the pixel diffs. Pipe test output through `| tail -30`.
5. Local checkpoint commit `fix(dedupe-render-chrome): step 1 implemented` with the Antigravity trailer; no push. Then `/check-code` and `/check-ui` (on 8129), rows in the Review record, and remove the worktree.

## Decision Log
| Date | Decision | Rejected | Why |
| :--- | :--- | :--- | :--- |
| 2026-12-14 | Dedupe before splitting files | Split first | Splitting spreads copies over more files, which means more agent turns; deduping shrinks every later fix to one site. |
| 2026-12-14 | Thresher fallback pill Y becomes 112 (shared `replayPillTopY`) | Keep its own 94 fallback | Same safe fallback as the other 8 pills; only intended pixel change. Approved with the spec. |
| 2026-12-14 | Font-floor cards stay and go first | Fold them into step 2 | The fonts are behaviour fixes; step 2 must not change behaviour. Making them uniform first makes step 2 simpler. |
| 2026-12-14 | Export `REWIND_PILL_STYLE` and `SLOW_MO_PILL_STYLE` base presets alongside `drawReplayPill` | Pass full 8-field `ReplayPillStyle` literals at all 10 call sites | Call sites only vary on `minW`, `pulseDot.phase`, and thresher's `fill`/slow-mo `stroke`; presets keep pixel identity while shrinking each call site to 1–2 lines for local-agent readability. |

## Sign-Off Log
| Date | Gate | Words |
| :--- | :--- | :--- |
| 2026-12-14 | Fix spec approved (step 1) | "fix spec approved for specs-2" — includes the thresher no-layout fallback 94 → 112. Step 2 waits for the font-floor cards. |

## Review record
| Check | Commit | Verdict | Deferred |
| :--- | :--- | :--- | :--- |
| `/check-code 20261214` | `f8f6bd9` | `PASS` (2026-12-14; Must-Fix: 0) | none |
| `/check-ui plans/fixes/dedupe-render-chrome 20261214 http://localhost:8129/` | `f8f6bd9` | `PASS` (2026-12-14; Must-Fix: 0; 1 pre-existing Should-Fix: mobile cuttlefish slow-mo pill vs SKIN & BUOYANCY card) | none |
