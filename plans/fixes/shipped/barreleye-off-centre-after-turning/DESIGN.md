# Micro-Spec: The barreleye is off to the left after turning the phone (`barreleye-off-centre-after-turning`)
- **Status:** Implemented (2026-12-24, solved by `phone-view`; Vijay: "Yes, archive it")
- **Suitability:** needs bigger model — the cause is not confirmed
- **Track:** B (Visual)
- **Source:** found while preparing `barreleye-lens-compact` with `bug-run --prepare`, 2026-12-23; was there before
- **Player impact:** blocked · unusual steps · stays · some players
- **Attached to:** `phone-view`

![After turning the phone, the dive readouts cover the start of the "EYE PITCH" label and part of the fish](shots/barreleye-off-centre-after-turning-landscape.webp)
*`844×390` · `/?episode=barreleye_thief&chapter=1&xray=1&test=true` at `390×844`, turn the phone after 3 s · still there 9 s later · `f34ba14` · 2026-12-23*

## Goal
After turning the phone, the barreleye is where it would be if the episode had been opened that way.

## Background & evidence
- Seen at `f34ba14`: after turning from `390×844` to `844×390`, the fish is about 210 px further left than when the episode is opened at `844×390`. The dive readouts cover the start of its `EYE PITCH` label.
- **Likely cause, not confirmed:** `cameraX` keeps its value for the old width. `manta-spotlight-stays-after-turning` suspects the same.
- In the Electric Ray story the spotlight ring is also too far left after turning, while the ray itself is in place. The Mantis Shrimp story looked right. Other episodes were not checked.

## Review record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-24 | 762 of 762, browser suite 62 of 62, with `phone-view` |
| `/check-code 20261223 plans/features/phone-view` | PASS | 2026-12-24 | Reviewed 94de14a, fixes verified at 8f4b8de; solved by phone-view |
| `/check-ui plans/features/phone-view 20261223 http://localhost:8124` | PASS | 2026-12-24 | Reviewed 09f166a, fixes verified at 8f4b8de; solved by phone-view; compared with the old picture in the finished app |
