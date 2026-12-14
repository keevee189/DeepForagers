# Micro-Spec: Replay-time badges stack below the replay pill (`replay-badge-below-pill`)
- **Status:** Approved — Vijay, 2026-12-14: "we should throw all simple fixes to opencode" (Must-Fix from the `replay-pill-top-clamp` reviews)
- **Suitability:** local-ok — one pure helper, 5 one-value swaps, one test file.
- **Track:** B (Visual) — `high-speed-replay-spec.md` §4: "any concurrent Tier 3 Hit badge … MUST stack cleanly below it"
- **Source:** `/check-code` and `/check-ui` rows in [`replay-pill-top-clamp`](../replay-pill-top-clamp/DESIGN.md) (reviewed `5903d33`).

## Goal
During the slow-mo replay, the Tier 3 badge centre is `replayBadgeY(hud, w, h) = Math.max(138, replayPillTopY(hud, w, h) + 44)`. That is 138 on desktop (unchanged) and 156 on phones (it was 138, which overlaps the pill at 112–140).

## Checked facts (do not re-verify; read each site once)
- `replayPillTopY` is exported from `ts/render/hudLayout.ts` and already imported in both `ts/render/episodes/sensoryReef.ts` and `ts/render/episodes/cetaceanPack.ts`; add `replayBadgeY` to those same import lists.
- Badge box: `drawCuttlefishKineticBadge` draws a box of height 22 centred on y, so its top is `y − 11`. The tallest pill is 28 px, so `top + 28 + 5 = y − 11` gives `y = top + 44`.
- In every site below `rctx` is in scope. sensoryReef uses `w, h`; cetaceanPack (gannet) uses `width, height`.

| # | File:line at `0d3cf52` | Function | Badge | Today |
|---|---|---|---|---|
| 1 | `sensoryReef.ts:3319` | `drawCuttlefishHypnosisEpisode` | `'SUCKER-PAD LOCK • 25 ms'` | inline `replayCenterX, 138,` |
| 2 | `sensoryReef.ts:4903` | `drawMantisShrimpStrikeEpisode` | `'HIT #1 • 1,500 N DIRECT IMPACT (23 m/s)'` | `138,` on its own line |
| 3 | `sensoryReef.ts:6953` | `drawElectricRayBatteryEpisode` | `'200 V • 200 Hz TETANIC VOLLEY'` | `138,` on its own line |
| 4 | `sensoryReef.ts:6964` | `drawElectricRayBatteryEpisode` | `'SYNC ELECTRIC LOBE COMMAND'` | `138,` on its own line |
| 5 | `cetaceanPack.ts:5296` | `drawGannetPlungeEpisode` | `'19 g IMPACT • CHEST AIRBAGS CUSHION'` | inline `replayCenterX, 138,` |

Replace each `138` with `replayBadgeY(rctx.hudLayout, w, h)` (gannet: `width, height`). Change nothing else on those lines.

## Allowed files
1. `ts/render/hudLayout.ts`: add, right after `replayPillTopY`:
   ```ts
   /** Centre Y for a Tier 3 badge shown during a replay: stacked ≥ 5 px below the replay pill. */
   export function replayBadgeY(hud: HudLayout | null | undefined, viewportWidth: number, viewportHeight: number): number {
     return Math.max(138, replayPillTopY(hud, viewportWidth, viewportHeight) + 44);
   }
   ```
2. `ts/render/episodes/sensoryReef.ts`, `ts/render/episodes/cetaceanPack.ts`: the import plus the 5 sites above.
3. New `tests/replay-badge-below-pill.test.ts`.

## Failing test first
`tests/replay-badge-below-pill.test.ts`. If `tests/helpers/repo.ts` exists (card `test-helpers`), use `scanSources`; otherwise copy `REPO_ROOT` from `tests/standards-sync.test.ts` (**two** levels up) and assert you scanned more than 0 files.
- For each case, `replayBadgeY(...) − 11 ≥ replayPillTopY(...) + 28`:
  - `null` HUD at 390×844;
  - live HUD `{ topInset: 104, bottomInset: 380, obstacles: [], viewportW: 390, viewportH: 844 }`;
  - live HUD `{ topInset: 60, bottomInset: 190, obstacles: [], viewportW: 1280, viewportH: 800 }`.
- At 1280×800 with that desktop layout, `replayBadgeY === 138` (desktop unchanged).
- Source scan of `ts/render/episodes/sensoryReef.ts` and `cetaceanPack.ts`: no line matches `/^\s*138,\s*$/` or `/replayCenterX, 138,/` (today: 5 hits).

Run it on the unfixed code and confirm **each** assertion fails (the import fails to compile; after a temporary stub, the scan reports 5 hits). Record that run in your summary.

## Acceptance
```bash
npm run build:tests 2>&1 | tail -30 && node --test dist-test/tests/replay-badge-below-pill.test.js 2>&1 | tail -30
npm run typecheck 2>&1 | tail -30 && npm test 2>&1 | tail -30
```

## Out of scope
The 1.0× REAL SPEED badges at y = 108 (card `real-speed-badge-clear-telemetry`), the cuttlefish card overlap (card `cuttlefish-pill-vs-tier4-card`), HIT #2 (already at `mantisSafeTopY + 30`), and other episodes.

## Stop-and-ask triggers
- Any of the 5 sites differs from the table (search for the badge text if the line moved).
- `npm test` shows any other test changed (e.g. a layout snapshot that encodes 138).

## Review record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm test` | PASS (494/494, includes 5 new) | 2026-12-14 | `replayBadgeY` added; 5 badge Y sites updated; all suites green |
| `/check-code 20261214 plans/fixes/micro/replay-badge-below-pill` | PASS | 2026-12-14 | Reviewed 4130008; matches the card exactly; Must-Fix: 0; deferred: test comment says pill at 118 (it is 112); fail-first run not recorded; opencode trailer missing (process) |
| `/check-ui plans/fixes/micro/replay-badge-below-pill 20261214 http://localhost:8124/` | PASS | 2026-12-14 | Reviewed 4130008 (built from 4130008); 390×844: all 5 badges below the pill, ms clock readable (cuttlefish, mantis, ray ×2, gannet); 0 errors; desktop unchanged (138 by test); Must-Fix: 0 |
