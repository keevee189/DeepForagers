# Micro-Spec: Replay pills clear the mobile telemetry bar (`replay-pill-top-clamp`)
- **Status:** Approved — Vijay, 2026-12-14: "approve replay-pill"
- **Suitability:** local-ok — one new pure helper plus 8 identical one-line swaps; the test pins the exact behavior.
- **Track:** B (Visual) — `canvas-callouts-spec.md` §2 (Tier 3 badges stay clear of the live HUD)
- **Source:** [`plans/weekly_checks/20261207/report.md`](../../../weekly_checks/20261207/report.md) Must-Fix 1 and 2 (filed there as a "hardcoded pill height"; it is the pill's **Y**).

## Goal
The top-center Rewind / Slow-Mo Replay pills sit below the live top HUD (`topInset + 8`) instead of at a fixed `y = 94`.

## Background & evidence
On a 390×844 phone `#mobile-telemetry-bar` ends at `y = 104`, so a pill drawn at `y = 94` is clipped by ~10 px. Search for `const pillY = 94;`; on `20261214` it appears 8 times:
- `ts/render/episodes/sensoryReef.ts:3274, 3293` in `drawCuttlefishHypnosisEpisode`
- `ts/render/episodes/sensoryReef.ts:4833, 4852` in `drawMantisShrimpStrikeEpisode`
- `ts/render/episodes/sensoryReef.ts:6895, 6914` in `drawElectricRayBatteryEpisode`
- `ts/render/episodes/cetaceanPack.ts:5252, 5271` in `drawGannetPlungeEpisode`

Each drawer has `rctx.hudLayout` (type `HudLayout`, field `topInset`). Viewport names differ: `w` / `h` in `sensoryReef.ts`, `width` / `height` in `cetaceanPack.ts`. The shared constants live in `ts/render/hudLayout.ts`: `HUD_FALLBACK_TOP_INSET = 104`, `HUD_PILL_PAD = 8`, and `usableHudLayout(hud, w, h)`.

## Allowed files
1. `ts/render/hudLayout.ts`: add, right after `usableHudLayout`:
   ```ts
   /** Top Y for a top-center Tier 3 replay pill: never above 94, always ≥ HUD_PILL_PAD below the live top chrome. */
   export function replayPillTopY(hud: HudLayout | null | undefined, viewportWidth: number, viewportHeight: number): number {
     const live = usableHudLayout(hud, viewportWidth, viewportHeight);
     return Math.max(94, (live ? live.topInset : HUD_FALLBACK_TOP_INSET) + HUD_PILL_PAD);
   }
   ```
2. `ts/render/episodes/sensoryReef.ts` and `ts/render/episodes/cetaceanPack.ts`: replace each `const pillY = 94;` with `const pillY = replayPillTopY(rctx.hudLayout, w, h);` (`width, height` in `cetaceanPack.ts`), and add `replayPillTopY` to the existing `hudLayout.js` import (add one if the file has none).
3. New test file `tests/replay-pill-top.test.ts`.

## Failing test first
`tests/replay-pill-top.test.ts` (`node:test` + `node:assert/strict`, like `tests/atlasMap.test.ts`):
- `replayPillTopY(null, 390, 844) === 112` (fallback 104 + 8).
- With a `HudLayout` `{ topInset: 104, bottomInset: 0, obstacles: [], viewportW: 390, viewportH: 844 }` at 390×844 → `112`.
- With `topInset: 60` at 1280×800 → `94` (desktop unchanged).
- With a size-mismatched layout (`viewportW: 1280`) at 390×844 → `112`.
- Source scan: read `ts/render/episodes/*.ts` with `readFileSync` (see `tests/standards-sync.test.ts` for the pattern) and assert none contains `const pillY = 94;`.

Fails today: `replayPillTopY` is not exported, and the scan finds 8 hits.

## Acceptance
```bash
npm run build:tests && node --test dist-test/tests/replay-pill-top.test.js
npm run typecheck && npm run build && npm test
```

## Out of scope
The spotlight badge overlaps from the same report (`placeSpotlightBadge` in `ts/render/hudLayout.ts`), the `0 m` zone-pill text (`ts/ui/hudText.ts`), barreleye `FLUID SHIELD DOME`, pill X position, pill sizes and fonts, any other `pillY` value.

## Stop-and-ask triggers
- The count of `const pillY = 94;` is not 8, or one sits in a drawer with no `rctx.hudLayout`.
- `npm test` fails anywhere outside the new test (for example a snapshot or layout test that pinned `y = 94`).
- Any change seems to need a file not listed above.

## Review record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm test` | PASS (487/487) | 2026-12-14 | Build not run (shared dist/). Source scan fixed after review: it read dist-test/ and checked nothing |
| `/check-code 20261214 plans/fixes/micro/replay-pill-top-clamp` | PASS AFTER FIXES | 2026-12-14 | Reviewed 5903d33 (fix 0ff33e6 + 19cb474); Must-Fix: 1 — replay-time Tier 3 badges at fixed y=138 (cuttlefish, mantis, electric ray ×2, gannet) overlap the moved pill on phones (high-speed-replay-spec §4); fix: `max(138, replayPillTopY + 44)` + overlap test; deferred: none |
| `/check-ui plans/fixes/micro/replay-pill-top-clamp 20261214 http://localhost:8124/` | PASS AFTER FIXES | 2026-12-14 | Reviewed 5903d33 (built from 5903d33); Must-Fix: 1 (same badge overlap, seen in all 4 episodes at 390×844; desktop clean); Should-Fix: cuttlefish phone pill runs under the Skin & Buoyancy card; 1.0× REAL SPEED badges touch the phone telemetry bar (pre-existing) |
| `/check-code 20261214 plans/fixes/micro/replay-pill-top-clamp` (re-check) | PASS | 2026-12-14 | Reviewed 5903d33, fixes verified at 4130008 (`replay-badge-below-pill`); deferred: none |
| `/check-ui plans/fixes/micro/replay-pill-top-clamp 20261214 http://localhost:8124/` (re-check) | PASS | 2026-12-14 | Reviewed 5903d33, fixes verified at 4130008; deferred: cuttlefish pill vs Tier 4 card, REAL SPEED badge vs telemetry bar (own cards) |
