# Micro-Spec: Manta Ch 3 ricochet lens overlaps telemetry card on mobile (`manta-lens-mobile-telemetry-overlap`)
- **Status:** Implemented (approved by Vijay, 2026-12-22: "Approve all"; archived 2026-12-22: "Archive and merge")
- **Suitability:** needs bigger model — visual placement judgment on `390×844` mobile canvas
- **Track:** B (Visual) — `canvas-callouts-spec.md` §2
- **Source:** `font-floor-manta-lens-caption` `/check-ui` 2026-12-21
- **Player impact:** blocked · on opening · stays · some players
- **Prepared:** 2026-12-22, claude, at 1e84513
- **Suggestion:** approve, the same placement line is wrong on both kinds of phone screen

![Telemetry card covers the right end of the ricochet lens title, the "Plankton → Throat" label and the caption](shots/manta-lens-mobile-telemetry-overlap-phone.webp)
*`390×844` · `/?episode=manta_ricochet&chapter=3&xray=0&test=true` · for part of chapter 3, while the lens is shown · `cf87242` · 2026-12-22*

![On a landscape phone only the top edge of the close-up picture shows, under the dive readouts](shots/manta-lens-mobile-telemetry-overlap-landscape.webp)
*`844×390` · `/?episode=manta_ricochet&chapter=3&xray=0&test=true` · while the close-up is shown · `1e84513` · 2026-12-22*

## Goal
On phones, the whole Chapter 3 close-up picture can be seen and read.

## Background & evidence
**Still happens**, checked in the browser at `1e84513`, X-Ray on and off. The picture is on screen for about 20 s of chapter 3 (`ricochetLensAlpha`, story time 49.5–71.8 s).
- **Upright phones:** the picture spans `x = 18–266`, the telemetry card starts at `x = 224` (`390×844`) or `194` (`360×640`), and their heights overlap. At `430×932` they overlap by only 2 px.
- **Landscape phones:** the picture starts at `y = 356` and is 186 px tall, so on a 390 px screen almost all of it is below the edge, and the dive readouts cover the rest.
- **Title:** up to about 1000 px wide, the picture is under 320 px wide and `0.0% CLOG` prints over the end of the title (also at `768×1024`).
- **Cause:** `drawMantaRicochetLens` (`ts/render/episodes/sensoryReef/mantaRicochet.ts:364`) uses one position for every screen: `ly = Math.max(356, Math.min(h - boxH - 144, h * 0.48))`.

## Decision
2026-12-22: fix upright and landscape phones together, since it is the same line of code (Vijay: "Approve all", which takes the recommended option). Not chosen: only upright, with a separate card for landscape.

## Fix
1. Add a pure `mantaRicochetLensRect(w, h)` beside `mantaTelemetryCardRect` (`ts/render/episodesShared.ts:609`), and draw the picture from it:
   - wide screens: unchanged;
   - upright phones (`isCompactCanvas` and not `isLandscapePhone`): `y = 112`, `h = 168`, just under the dive readouts (they end at 104);
   - landscape phones: `y = 72`, `h = 168`, top left.
   - `x = 18` and the width formula stay the same everywhere.
2. Dotted line to the manta's mouth: from the bottom edge (`x + 0.8 × width`) on upright phones, from the right edge elsewhere, as now.
3. Draw `0.0% CLOG` only when the picture is at least 320 px wide. The telemetry card shows the same value.
4. On phones, while `ricochetLensAlpha > 0.02`, add the rect to the `exclusions` of `drawXrayOrganPills` in `drawMantaRicochetEpisode`.

**Added while building (2026-12-22):** step 4 is a pure `mantaXrayLabelExclusions(w, h, lensAlpha)`, also exported and tested. It leaves the picture out on landscape phones with less than 190 px between the picture and the telemetry card (`568×320`): no label fits there, and all five piled up below. Those labels lie partly on the picture instead.

**Changed after the first code review (2026-12-22, Must-Fix M1):** on landscape phones the browser's own bars leave only about 330–340 px of height, and the dive readouts then covered the caption. The picture now moves up there, to `y = 52` at the least: `y = max(52, min(72, h − 285))`. That also uncovers more of it at `568×320`.

- **Found** (carded as `manta-spotlight-badge-covers-cards`): chapter spotlight badges (such as "Pinball Ricochet Filtration!") can lie on the telemetry card on phones, and now also the close-up on small landscape phones (at `667×331` one covers the end of "Plankton → Throat" while it shows), because `getEpisodeCanvasExclusions` (`ts/episodes/canvasExclusions.ts`) has no entry for the manta; the telemetry part was there before, the close-up part is caused by the fix, minor. Turning the phone while paused also leaves the spotlight ring at the manta's old place, with its badge on the close-up, until play goes on. The picture is on that card

Tried in scratch: whole and readable at `390×844`, `360×640`, `844×390` and `667×375`.

## Allowed files
- `ts/render/episodes/sensoryReef/mantaRicochet.ts`
- `ts/render/episodesShared.ts`
- `ts/render/episodes.ts` (only to export the new helpers)
- `tests/sim-hud-xray.test.ts`

## Failing test first
`tests/sim-hud-xray.test.ts`, next to the Tier 4 card tests: *"keeps the Manta close-up on screen and clear of the telemetry card"*. For `390×844`, `360×640`, `430×932`, `844×390`, `915×412` and `667×375`, `mantaRicochetLensRect` does not overlap `mantaTelemetryCardRect`. Upright, `y ≥ 104 + 8`. Landscape, `y ≥ 52` and `y + h ≤ h_screen − 109 − 8` (the dive readouts). It fails today because the rect does not exist; with today's position in it, the overlap and off-screen checks fail.

## Acceptance
`npm run test:one -- dist-test/tests/sim-hud-xray.test.js`, then `npm run typecheck && npm run build && npm test`. Look at the four sizes above, `768×1024` and `1280×800`, X-Ray on and off.

## What could go wrong
- At `360×640` with X-Ray on, the labels make room for the picture and `Pectoral Radials` then covers the start of `Gill Lobes`. Today those labels are clear of each other but lie on the picture.
- Labels may jump once when the picture appears and once when it goes.
- At `568×320` the dive readouts still cover the picture's lower left corner.

## Out of scope
The telemetry card over the manta's head (`manta-telemetry-covers-head-phone`); label placement in general (`xray-labels-tight-landscape`); wide screens, except the title.

## Stop-and-ask triggers
The picture covers the manta itself at `390×844` or `844×390`.

## Review record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-22 | 648/648 |
| `/check-code 20261222 plans/fixes/micro/manta-lens-mobile-telemetry-overlap` | PASS | 2026-12-22 | Reviewed 699f5ba, fixes verified at e0e5fa5; Must-Fix: M1 (dive readouts covered the caption on short landscape screens), fixed; S1 (drawing had no test), fixed; deferred: S2 (spotlight badge can cover the close-up on small landscape phones). Built and reviewed by the same agent (Claude) |
| `/check-ui plans/fixes/micro/manta-lens-mobile-telemetry-overlap 20261222 http://localhost:8124` | PASS | 2026-12-22 | Reviewed d4b0ddc (built from d4b0ddc), Claude's server `:8124`; Must-Fix: 0; deferred: S1 (same as S2 above: spotlight badge can cover the close-up on small landscape phones); Should-Fix → `manta-spotlight-badge-covers-cards`; blocked: T9 (rig-throttled rAF) |
