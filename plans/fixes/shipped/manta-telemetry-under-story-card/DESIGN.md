# Micro-Spec: The Story card covers the bottom of the manta's telemetry card on small upright phones (`manta-telemetry-under-story-card`)
- **Status:** Implemented (2026-12-24, solved by `phone-view`; Vijay: "Yes, archive it")
- **Suitability:** needs bigger model — where the card goes, or what it leaves out, needs a look on screen
- **Track:** B (Visual) — `canvas-callouts-spec.md` §2
- **Source:** found while fixing `manta-telemetry-covers-head-phone` in the bug run `20261223-bugs-1`, 2026-12-23; was there before, not caused by that fix
- **Player impact:** blocked · on opening · stays · some players
- **Attached to:** `phone-view`

![The chapter dots of the Story card lie on the last row of the telemetry card, and its bottom edge is hidden](shots/manta-telemetry-under-story-card-phone.jpg)
*`360×640`, cut off at the Story card · `/?episode=manta_ricochet&chapter=3&xray=0&test=true` · 8 s after loading · `8507eac` · 2026-12-23*

## Goal
On small upright phones, every row of the manta's telemetry card can be read.

## Background & evidence
- `mantaTelemetryCardRect` (`ts/render/episodesShared.ts`) is 224 px high and never starts above `y = 324` on upright phones, so it ends at `y = 548`. The Story card starts about 106 px above the bottom of the screen.
- **`360×640`:** the Story card starts at about `y = 534`, so it covers the end of *Stomach Fill*.
- **`320×568`:** it starts at about `y = 462`, so the last rows are covered. Worked out from the numbers and named in the build report; no picture.
- The limit of 324 keeps the card below the close-up of chapter 3 (`mantaRicochetLensRect`, which ends at `y = 280`). Only chapter 3 was looked at, but the card has the same place in every chapter.

## Options
Not settled: a shorter card on small phones, or a start closer to the close-up. `manta-telemetry-covers-head-phone` places the manta by the card's left edge only, so moving the card up or down does not undo it.

## Review record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-24 | 762 of 762, browser suite 62 of 62, with `phone-view` |
| `/check-code 20261223 plans/features/phone-view` | PASS | 2026-12-24 | Reviewed 94de14a, fixes verified at 8f4b8de; solved by phone-view |
| `/check-ui plans/features/phone-view 20261223 http://localhost:8124` | PASS | 2026-12-24 | Reviewed 09f166a, fixes verified at 8f4b8de; solved by phone-view; compared with the old picture in the finished app |
