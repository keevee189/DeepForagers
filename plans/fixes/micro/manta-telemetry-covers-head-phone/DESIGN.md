# Micro-Spec: The telemetry card hides the manta's head on upright phones (`manta-telemetry-covers-head-phone`)
- **Status:** Exploring
- **Suitability:** needs bigger model — where the card or the manta should go is a visual choice
- **Track:** B (Visual) — `canvas-callouts-spec.md` §2
- **Source:** found while preparing `manta-lens-mobile-telemetry-overlap` with `fix-bugs`, 2026-12-22; was there before, not caused by that fix
- **Player impact:** blocked · on opening · stays · some players

![The telemetry card covers the front half of the manta, including its mouth](shots/manta-telemetry-covers-head-phone-phone.webp)
*`390×844` · `/?episode=manta_ricochet&chapter=3&xray=0&test=true` · all through chapter 3; here in its first seconds · `1e84513` · 2026-12-22*

## Goal
In chapter 3 on upright phones, the manta's mouth and gill filter, which the chapter is about, can be seen.

## Background & evidence
- At `390×844`, `mantaTelemetryCardRect` (`ts/render/episodesShared.ts:609`) is `x = 224–376`, `y = 388–612`. In chapter 3 the manta's centre is at 58% of the width and 56% of the height (`ts/episodes/mantaRicochet.ts`, *"Ch 3 shifts hero slightly right"*), so about `226, 473`: everything in front of its middle is under the card. The same at `360×640`.
- The spotlight ring on the filter then lies on the card, over its numbers.
- The shift to the right was made to give the close-up picture room on wide screens.

## Options
To decide with the user:
- **Keep the manta further left** in chapter 3 on upright phones (likely best once `manta-lens-mobile-telemetry-overlap` has moved the close-up to the top).
- **Make the card shorter or lower** on upright phones.

Clicks and hover use the manta's position too (`computeMantaActorScreenCoords`), so they must move with it.

## Review record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | |
| `/check-code <base-branch> plans/fixes/micro/manta-telemetry-covers-head-phone` | | | |
| `/check-ui` | | | |
