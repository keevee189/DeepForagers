# Micro-Spec: Spotlight badges cover the side card in five other episodes (`spotlight-badge-covers-cards-other-episodes`)
- **Status:** Implemented (2026-12-24, solved by `phone-view`; Vijay: "Yes, archive it")
- **Suitability:** needs bigger model — five episodes, each needs a look on screen
- **Track:** B (Visual) — `canvas-callouts-spec.md` §2
- **Source:** found while preparing `manta-spotlight-badge-covers-cards` with `bug-run --prepare`, 2026-12-23; was there before
- **Player impact:** blocked · on opening · clears itself · some players
- **Attached to:** `phone-view`

![The badge "Replay: Synchronous Nerve Firing" covers the last value of the electric ray's Bioelectric Scope card](shots/spotlight-badge-covers-cards-other-episodes-landscape.webp)
*`667×375` · `/?episode=electric_ray_battery&chapter=3&xray=1&test=true` · about 5 s in, while the spotlight shows · `005756e` · 2026-12-23*

## Goal
On phones, a chapter spotlight's badge does not cover the episode's own side card.

## Background & evidence
Share of the time a badge shows that it lies on the card, X-Ray on, about the first 30 s of each chapter:

| Episode | `390×844` | `667×375` | Card |
| :--- | :--- | :--- | :--- |
| `cuttlefish_hypnosis` | 22% | 62% | `cuttlefishTelemetryCardRect` |
| `electric_ray_battery` | 16% | 48% | `electricRayTelemetryCardRect` |
| `iguana_cold_dive` | 33% | 26% | `iguanaThermometerRect` |
| `gannet_plunge_dive` | 24% | 18% | `gannetTelemetryCardRect` |
| `swordfish_bullet_time` | 0% | 22% | `swordfishTempPanelRect` |

- **Cause:** as for the manta: `getEpisodeCanvasExclusions` (`ts/episodes/canvasExclusions.ts`) has no entry for them. X-Ray off and wide screens were not measured, nor the two hammerhead cards, which have no entry either.
- `mantis_shrimp_strike` has an entry, but with its own copy of the box: at `667×375` it starts at `y = 96`, the real card (`mantisTelemetryCardRect`) at 71.

## Likely fix
After `manta-spotlight-badge-covers-cards`, which adds the search for a free spot: hand these cards to the badge in the same place in `ts/renderer.ts`. `canvasExclusions.ts` cannot import the card helpers from `ts/render/episodesShared.ts` (the server build compiles it).

## Review record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-24 | 762 of 762, browser suite 62 of 62, with `phone-view` |
| `/check-code 20261223 plans/features/phone-view` | PASS | 2026-12-24 | Reviewed 94de14a, fixes verified at 8f4b8de; solved by phone-view |
| `/check-ui plans/features/phone-view 20261223 http://localhost:8124` | PASS | 2026-12-24 | Reviewed 09f166a, fixes verified at 8f4b8de; solved by phone-view; compared with the old picture in the finished app |
