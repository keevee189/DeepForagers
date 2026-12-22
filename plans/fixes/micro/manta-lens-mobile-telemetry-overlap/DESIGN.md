# Micro-Spec: Manta Ch 3 ricochet lens overlaps telemetry card on mobile (`manta-lens-mobile-telemetry-overlap`)
- **Status:** Exploring
- **Suitability:** needs bigger model — visual placement judgment on `390×844` mobile canvas
- **Track:** B (Visual) — `canvas-callouts-spec.md` §2
- **Source:** `font-floor-manta-lens-caption` `/check-ui` 2026-12-21
- **Player impact:** blocked · on opening · stays · some players

![Telemetry card covers the right end of the ricochet lens title, the "Plankton → Throat" label and the caption](shots/manta-lens-mobile-telemetry-overlap-phone.webp)
*`390×844` · `/?episode=manta_ricochet&chapter=3&xray=0&test=true` · for part of chapter 3, while the lens is shown · `cf87242` · 2026-12-22*

## Problem
On mobile (`390×844`), `/?episode=manta_ricochet&chapter=3&test=true` (X-Ray Off) renders `drawMantaRicochetLens` (`ts/render/episodes/sensoryReef/mantaRicochet.ts:364`) in the lower-left where it extends behind `drawMantaTelemetryCard` (`ts/render/episodes/sensoryReef/mantaRicochet.ts:511`) on the right.

This occludes:
- The right end of the header (`"MICRO CROSS-SECTION • RICOCHET FILTER"` overlaps `"0.0% CLOG"` and runs behind `"RAM SPEED"`).
- `"Plankton → Throat"` behind `"BUCCAL FLOW"`.
- The `"bounce"` end of the bottom caption (`"0.5 mm gaps catch 0.2 mm prey via inertia bounce"`) behind `"STOMACH FILL / 63%"`.

Desktop (`1280×800`, X-Ray Off) is clean.

## Repro
Open `http://localhost:8129/?episode=manta_ricochet&chapter=3&test=true` at `390×844` with X-Ray Off.

## Suggested fix
Hide, shrink, or reposition the Ch 3 ricochet lens inset on narrow (`< ~640 px`) viewports so it never collides with the `HANIFARU TELEMETRY` card.

## Review record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | |
| `/check-code <base-branch> plans/fixes/micro/manta-lens-mobile-telemetry-overlap` | | | |
| `/check-ui plans/fixes/micro/manta-lens-mobile-telemetry-overlap <date> <live-url>` | | | |
