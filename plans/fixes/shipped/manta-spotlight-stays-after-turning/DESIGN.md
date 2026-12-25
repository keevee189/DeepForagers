# Micro-Spec: The spotlight ring stays at the manta's old place after turning the phone (`manta-spotlight-stays-after-turning`)
- **Status:** Implemented (2026-12-24, solved by `phone-view`; Vijay: "Yes, archive it")
- **Suitability:** needs bigger model — the cause is not confirmed
- **Track:** B (Visual)
- **Source:** `manta-lens-mobile-telemetry-overlap /check-ui 2026-12-22`, split from `manta-spotlight-badge-covers-cards` on 2026-12-23
- **Player impact:** looks wrong · unusual steps · clears itself · some players
- **Attached to:** `phone-view`

![After turning the phone while paused, the spotlight ring is on the manta's tail and empty water, not on its mouth](shots/manta-spotlight-stays-after-turning-landscape.webp)
*`844×390` · `/?episode=manta_ricochet&chapter=3&xray=0&test=true` at `390×844`, pause after 6 s, turn the phone · until the spotlight ends · `005756e` · 2026-12-23*

## Goal
After turning the phone, the spotlight ring is on the part of the manta it points at.

## Background & evidence
- Seen at `005756e`: the ring lies about 160 px left of the mouth while paused, and was still there 0.7 s after playing on, while it faded.
- **Likely cause, not confirmed:** the ring's place goes through world coordinates (`resolveEpisodeFeatureWorldPos`, `ts/episodes/featureWorldPos.ts`, then `resolveSpotlightScreenPos`, `ts/render/sceneMath.ts`, which subtracts `state.cameraX`). The manta itself is drawn straight from the screen size. `cameraX` seems to keep its value for the old width.
- Other episodes that place their spotlights this way may do the same; not checked.

## Review record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-24 | 762 of 762, browser suite 62 of 62, with `phone-view` |
| `/check-code 20261223 plans/features/phone-view` | PASS | 2026-12-24 | Reviewed 94de14a, fixes verified at 8f4b8de; solved by phone-view |
| `/check-ui plans/features/phone-view 20261223 http://localhost:8124` | PASS | 2026-12-24 | Reviewed 09f166a, fixes verified at 8f4b8de; solved by phone-view; compared with the old picture in the finished app |
