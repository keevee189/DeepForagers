# Micro-Spec: "1.0× REAL SPEED" badges clear the phone telemetry bar (`real-speed-badge-clear-telemetry`)
- **Status:** Implemented (2026-12-20 — `/check-fixes 20261220-micro-calib` PASS); approved *(2026-12-20 — Vijay: "spec approved")*
- **Archived:** 2026-12-20 to `plans/fixes/shipped/` on `20261219` (Vijay: "lets archive and release")
- **Suitability:** local-ok — one shared pure helper, three one-argument swaps plus one refactor to the helper, one table-driven test. *(Redrafted 2026-12-19 from the uncommitted 2026-12-15 draft; the earlier "needs bigger model" version changed the shared badge clamp, which this version leaves alone.)*
- **Track:** B (Visual) — `canvas-callouts-spec.md` §2 rule 1: "Tier 2–3 callouts, badges … MUST also stay clear of the same live HUD".
- **Source:** `/check-ui` on `replay-pill-top-clamp` (2026-12-14, Should-Fix).

## Goal
The Beat A `1.0× REAL SPEED …` badges in cuttlefish, electric ray and gannet sit below the measured top HUD on phones, the way mantis already does. Desktop positions do not move.

## Background & evidence (checked at `8374bfb`, 2026-12-19 — read each site once)
- `drawCuttlefishKineticBadge` (`ts/render/episodesShared.ts:560-587`, 33 call sites) clamps the centre to `by ≥ 96` (`:576`); the box is 22 px tall, so its top can be at 85–97.
- On phones the top HUD ends at `HUD_FALLBACK_TOP_INSET = 104` (`ts/render/hudLayout.ts:30`) or the measured `rctx.hudLayout.topInset` (`EpisodeRenderContext.hudLayout`, `ts/render/episodesShared.ts:54`). A badge centred at `y = 108` has its top at 97, under the bar.
- Measured live on `8374bfb` (cuttlefish ch 3, top-chrome selectors `.top-bar`, `#mobile-telemetry-bar`, `.zone-pill`): `topInset` is 62 at 1280×800 (helper returns 108, no move) and 104 at 390×844 (helper returns 126).
- Mantis is already clear: `ts/render/episodes/sensoryReef/mantisShrimpStrike.ts:1391` `const mantisSafeTopY = Math.max(108, (rctx.hudLayout?.topInset ?? 108) + 22);`, used at `:1397` and `:1408`.
- The three unclear sites pass a literal `108`:
  1. `ts/render/episodes/sensoryReef/cuttlefishHypnosis.ts:1433`
  2. `ts/render/episodes/sensoryReef/electricRayBattery.ts:1068-1076` (the `108` argument is on `:1071`)
  3. `ts/render/episodes/cetaceanPack/gannetPlungeDive.ts:995`

## Allowed files
1. `ts/render/episodesShared.ts`: add, just above `drawCuttlefishKineticBadge`:
   ```ts
   /** Centre y for a top Beat A "1.0× REAL SPEED" badge: 108 on desktop, below the measured top HUD on phones. */
   export function realSpeedBadgeY(hud: HudLayout | null | undefined): number {
     return Math.max(108, (hud?.topInset ?? HUD_FALLBACK_TOP_INSET) + 22);
   }
   ```
   (`HudLayout` and `HUD_FALLBACK_TOP_INSET` come from `./hudLayout.js`; add them to the existing import at `:21` if missing.)
2. The three files above: replace the literal `108` with `realSpeedBadgeY(rctx.hudLayout)`, importing it from the shared module the file already imports `drawCuttlefishKineticBadge` from.
3. `mantisShrimpStrike.ts:1391`: `const mantisSafeTopY = realSpeedBadgeY(rctx.hudLayout);` (the fallback becomes 104 + 22 = 126 instead of 130; both clear the bar).
4. New `tests/real-speed-badge.test.ts`.

## Failing test first
`tests/real-speed-badge.test.ts` imports `realSpeedBadgeY` from `../ts/render/episodesShared.js` and asserts:
- `realSpeedBadgeY(null) - 11 >= 104` and `realSpeedBadgeY(undefined) - 11 >= 104` (badge top below the fallback bar);
- for a measured phone HUD `{ topInset: 118 }` (cast as needed) the top `y - 11 >= 118`;
- for a desktop-like `{ topInset: 60 }` it returns exactly `108` (no desktop move);
- a source scan (`scanSources` from `./helpers/repo.js`) finds no `drawCuttlefishKineticBadge(` call whose arguments include the string `'1.0× REAL SPEED` together with a literal `108` on the same call (scan the three files above for `, 108, '1.0×`).
Fails today: the export does not exist. Record the failing run.

## Acceptance
```bash
npm run build:tests 2>&1 | tail -30 && node --test dist-test/tests/real-speed-badge.test.js 2>&1 | tail -30
npm run typecheck 2>&1 | tail -30 && npm test 2>&1 | tail -30
```
(`npm run build` is denied to the local agent; check-fixes runs it on the batch tip.)

## Out of scope
- The clamp inside `drawCuttlefishKineticBadge` (moves 33 badges).
- Sailfish (`sailfishInvisibleSword.ts:1213`, uses `topBadgeY`) and dolphin (`dolphinMudRing.ts:799`, uses `replayHeaderY`): different anchors; note any overlap you see for a follow-up.
- The cuttlefish replay pill vs its Tier 4 card (card `cuttlefish-pill-vs-tier4-card`).

## Stop-and-ask triggers
- Any of the three call sites no longer passes a literal `108`.
- `HudLayout` has no `topInset` field.

## Review record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-20 | check-fixes on the batch tip: build OK, 566 pass, 0 fail |
| `/check-fixes 20261220-micro-calib` | PASS (check-fixes fixed: source scan now also asserts each file calls `realSpeedBadgeY`, catching electric ray's multi-line call) | 2026-12-20 | Reviewed db3e7db, fix b4197de; scope OK; 0 flags / 0 false; tests fail on base (export missing). Should-Fix: scan uses `fs` + `repoRoot()` instead of `scanSources` → carded `real-speed-badge-test-scan-helper` |
| `/check-ui --merge 20261219-micro-refresh-spec http://localhost:8124/?test=true` | PASS | 2026-12-20 | Claude :8124, built from b4197de; Playwright Chromium, 0 console/network errors; at 390×844 the cuttlefish ch 3, electric ray ch 3 and gannet ch 2 `1.0× REAL SPEED` badges sit below the telemetry bar; desktop cuttlefish badge unchanged at the top; Must-Fix: 0 |
