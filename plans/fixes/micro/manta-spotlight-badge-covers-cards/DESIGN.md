# Micro-Spec: Manta spotlight badges cover the close-up and the telemetry card (`manta-spotlight-badge-covers-cards`)
- **Status:** Exploring
- **Suitability:** needs bigger model — where the badge goes on small phones needs a look on screen
- **Track:** B (Visual) — `canvas-callouts-spec.md` §2
- **Source:** `manta-lens-mobile-telemetry-overlap /check-ui 2026-12-22 (Should-Fix S1)`; the part over the telemetry card was there before, the part over the close-up is caused by that fix
- **Player impact:** blocked · on opening · clears itself · some players

![The "Ricochet Filter • Press X" badge covers the end of the "Plankton → Throat" label in the close-up](shots/manta-spotlight-badge-covers-cards-landscape.webp)
*`667×331` · `/?episode=manta_ricochet&chapter=3&xray=0&test=true` · about 7 s in, while the spotlight shows · `e0e5fa5` · 2026-12-22*

## Goal
On phones, a chapter spotlight's badge covers neither the manta's telemetry card nor the chapter 3 close-up.

## Background & evidence
- `placeSpotlightBadge` keeps badges clear of the boxes that `getEpisodeCanvasExclusions` (`ts/episodes/canvasExclusions.ts`) returns. That function has no entry for `manta_ricochet`, so the badge does not know about either box.
- **Close-up:** covered in part at `667×331` and `568×320`, chapter 3.
- **Telemetry card:** "Pinball Ricochet Filtration!" covers its title and first row at `390×844`, and other rows at `844×390`, chapter 3, X-Ray on.
- **Turning the phone while paused:** the spotlight ring stays at the manta's old place, with its badge on the close-up, until play goes on. This may need its own fix.

## Likely fix
Return `mantaXrayLabelExclusions(w, h, ep.ricochetLensAlpha)` (`ts/render/episodesShared.ts`) for the manta, or both boxes always. To check first: whether a badge still finds a free place on small phones, and whether `ts/episodes/` may import from `ts/render/`. `gannet_plunge_dive`, `cuttlefish_hypnosis` and `electric_ray_battery` also draw cards and have no entry: look whether they show the same problem.

## Review record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | |
| `/check-code <base-branch> plans/fixes/micro/manta-spotlight-badge-covers-cards` | | | |
| `/check-ui` | | | |
