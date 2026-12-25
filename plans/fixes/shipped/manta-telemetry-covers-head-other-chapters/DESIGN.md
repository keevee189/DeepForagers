# Micro-Spec: The telemetry card also hides the manta's head in chapters 1, 2 and 4 on upright phones (`manta-telemetry-covers-head-other-chapters`)
- **Status:** Implemented (2026-12-24, solved by `phone-view`; Vijay: "Yes, archive it")
- **Suitability:** needs bigger model — the manta's path through three chapters is a visual choice
- **Track:** B (Visual) — `canvas-callouts-spec.md` §1 (Tier 4 cards never lie over the hero)
- **Source:** found while preparing `manta-telemetry-covers-head-phone` with `bug-run --prepare`, 2026-12-23; was there before
- **Player impact:** blocked · on opening · stays · some players
- **Attached to:** `phone-view`

![At the end of chapter 1 the telemetry card covers the manta's head and unfurled horns](shots/manta-telemetry-covers-head-other-chapters-phone.webp)
*`390×844` · `/?episode=manta_ricochet&chapter=1&xray=0&test=true` · from about 18 s to the end of chapter 1 · `005756e` · 2026-12-23*

## Goal
On upright phones, the manta's head is not under the telemetry card for long in chapters 1, 2 and 4.

## Background & evidence
Share of each chapter in which the mouth is under the card (`computeMantaActorScreenCoords` against `mantaTelemetryCardRect`):

| Screen | Chapter 1 | Chapter 2 | Chapter 4 |
| :--- | :--- | :--- | :--- |
| `390×844` | 41%, from 18 s to the end | 28%, in short stretches | 30% |
| `360×640` | 48%, from 16 s to the end | 23%, in short stretches | 29% |
| `430×932` | 0% | 11% | 25% |

- Chapter 1 is the worst: the horns unfurl, which is what it tells about, and are then covered until it ends.
- **Cause:** the manta rests at 48% of the width (`computeMantaRicochetKinematics`, `ts/episodes/mantaRicochet.ts`), and on phones the card starts at 54 to 57%.

## Options
Not settled. Chapter 2's loops and chapter 4's circle swing around that place, so a simple limit on the right would flatten them. Best looked at after `manta-telemetry-covers-head-phone`, which moves the manta left in chapter 3 only.

## Review record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-24 | 762 of 762, browser suite 62 of 62, with `phone-view` |
| `/check-code 20261223 plans/features/phone-view` | PASS | 2026-12-24 | Reviewed 94de14a, fixes verified at 8f4b8de; solved by phone-view |
| `/check-ui plans/features/phone-view 20261223 http://localhost:8124` | PASS | 2026-12-24 | Reviewed 09f166a, fixes verified at 8f4b8de; solved by phone-view; compared with the old picture in the finished app |
