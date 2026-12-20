# Micro-Spec: Cuttlefish slow-mo pill clears its Tier 4 card on phones (`cuttlefish-pill-vs-tier4-card`)
- **Status:** Implemented (2026-12-20 — `/check-fixes 20261220-micro-calib` PASS); approved *(2026-12-20 — Vijay: "spec approved")* — option 1 (card default: shorter phone label)
- **Archived:** 2026-12-20 to `plans/fixes/shipped/` on `20261219` (Vijay: "lets archive and release")
- **Suitability:** local-ok with option 1 — one pure helper for the label and minimum width, one call-site swap, one test. *(Redrafted 2026-12-19 from the uncommitted 2026-12-15 draft.)*
- **Track:** B (Visual) — `high-speed-replay-spec.md` §3 Beat C: pill "clear of any Tier 4 card rect"; `canvas-callouts-spec.md` §2.
- **Source:** `/check-ui` on `replay-pill-top-clamp` (2026-12-14, Should-Fix).

## Goal
At 390×844 the Beat C pill `↺  SLOW-MO REPLAY …` in `cuttlefish_hypnosis` chapter 3 ends at least 8 px left of the Skin & Buoyancy card. Desktop keeps today's label.

## Background & evidence (checked at `8374bfb`, 2026-12-19 — read each site once)
- Pill call: `ts/render/episodes/sensoryReef/cuttlefishHypnosis.ts:1417-1429`. `replayCenterX = Math.min(w * 0.48, w - 174 - 140)` is 76 at 390 px. The slow-mo pill uses label `` `↺  SLOW-MO REPLAY • 50× SLOWER  (${ep.strikeMs.toFixed(1)} ms)` `` with `{ ...SLOW_MO_PILL_STYLE, minW: 270 }`.
- `drawReplayPill` (`ts/render/episodesShared.ts`, width at `:687-688`): `pillW = Math.max(style.minW, measureText(label) + style.pad)`, `pillX = Math.max(12, centerX - pillW / 2)`. `SLOW_MO_PILL_STYLE.pad = 38` (`:666-668`).
- Card: `cuttlefishTelemetryCardRect` (`ts/render/episodesShared.ts:545-556`) is 148 px wide at `x = w - 148 - 10 = 232` on phones, `y = 112`, the same band as the pill. So the pill must end by `x = 224`, i.e. `pillW ≤ 212`.
- Measured text widths at `800 11.5px Outfit` (live, 390×844): full label **244 px** (pill 282 px → ends at x 294, 70 px into the card); `↺  SLOW-MO REPLAY  (25.0 ms)` **165 px** (pill 203 px → ends at x 215, clear). The rewind pill (`minW: 210`) ends at x 222 and is already clear.
- The "50×" fact stays on screen in the chapter header `GIANT CUTTLEFISH CH 3/4 • REAL SPEED → 50× REPLAY` (`ts/ui/episodeChapterStory.ts:438`).
- `isCompactCanvas` is already imported in this file (`:26`).

## Allowed files (option 1)
1. `cuttlefishHypnosis.ts`: add an exported pure helper above the drawer:
   ```ts
   /** Beat C slow-mo pill label and minimum width; phones drop "• 50× SLOWER" so the pill clears the Tier 4 card. */
   export function cuttlefishSlowMoPill(w: number, h: number, strikeMs: number): { label: string; minW: number }
   ```
   Compact (`isCompactCanvas(w, h)`): `` { label: `↺  SLOW-MO REPLAY  (${strikeMs.toFixed(1)} ms)`, minW: 190 } ``. Otherwise today's label and `minW: 270`. Use it at `:1424-1428`.
2. New `tests/cuttlefish-slowmo-pill.test.ts`.

## Failing test first
Import `cuttlefishSlowMoPill` from `../ts/render/episodes/sensoryReef/cuttlefishHypnosis.js` and `cuttlefishTelemetryCardRect` from `../ts/render/episodesShared.js`. Assert:
- at 1280×800 the label equals today's string for `strikeMs = 25` and `minW === 270`;
- at 390×844 the label has no `50×`, keeps `SLOW-MO REPLAY` and `25.0 ms`, and `12 + Math.max(minW, 165 + 38) <= cuttlefishTelemetryCardRect(390, 844).x - 8` (165 is the measured width above; say so in a comment).
Fails today: the export does not exist. Record the failing run.

## Acceptance
```bash
npm run build:tests 2>&1 | tail -30 && node --test dist-test/tests/cuttlefish-slowmo-pill.test.js 2>&1 | tail -30
npm run typecheck 2>&1 | tail -30 && npm test 2>&1 | tail -30
```
(`npm run build` is denied to the local agent; check-fixes runs it on the batch tip.)

## Out of scope
`drawReplayPill`, the rewind pill, the REAL SPEED badge (card `real-speed-badge-clear-telemetry`), mantis and electric ray pills (check them at 390×844 in the batch `/check-ui`, card follow-ups if they clash).

## Stop-and-ask triggers
- The pill call no longer uses `minW: 270` or the label quoted above.
- The card rect is not at `x = 232` for 390×844.

## Review record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-20 | check-fixes on the batch tip: build OK, 566 pass, 0 fail |
| `/check-fixes 20261220-micro-calib` | PASS (check-fixes fixed: committed the stopped local work 885fd27; replay-pill source guard in `tests/dedupe-render-chrome.test.ts` accepts a pure label helper's `return { label:` line, 1dee6ab) | 2026-12-20 | Local agent built it correctly but stopped when the existing guard flagged the moved label (card did not mention the guard: spec gap). No precheck ran |
| `/check-ui --merge 20261219-micro-refresh-spec http://localhost:8124/?test=true` | PASS | 2026-12-20 | Claude :8124, built from b4197de; Playwright Chromium, 0 console/network errors; 390×844 ch 3 slow-mo pill reads `SLOW-MO REPLAY (… ms)` with no `50×` and ends left of the Skin & Buoyancy card; 1280×800 keeps `• 50× SLOWER`; Must-Fix: 0 |
