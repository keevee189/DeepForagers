# Micro-Spec: Orca scale-bar label clears the Story Dock (`orca-scale-bar-dock`)
- **Status:** Implemented (2026-12-24, solved by `phone-view`; Vijay: "Yes, archive it")
- **Suitability:** local-ok — one pure helper, one call site, one small test file
- **Track:** B (Visual / Simulation)
- **Source:** live check of `hud-shrink-panels` on `:8129`, 2026-12-21 (already in the app before that feature). Vijay, 2026-12-21: "lets add that as a micro issue."
- **Player impact:** blocked · on opening · stays · some players
- **Attached to:** `phone-view`

## Goal
The Antarctic Orca episode's "10 m • ~75° Aerial Drone" scale bar always sits fully above the Story Dock.

## Budget (required for local-ok)
| Item | Value |
| :--- | :--- |
| Goals | 1 |
| Files | `ts/render/hudLayout.ts`, `ts/render/episodes/cetaceanPack/orcaWaveWash.ts`, `tests/orca-scale-bar-dock.test.ts` |
| Read | `ts/render/hudLayout.ts:138-170`; `ts/render/episodes/cetaceanPack/orcaWaveWash.ts:1-45, 1282-1304`; `tests/replay-pill-top.test.ts:1-33` |
| Write | ~45 lines (new or changed, copied code included) |
| New test doubles | 0 |
| Open decisions | 0 |

## Background & evidence
- `ts/render/episodes/cetaceanPack/orcaWaveWash.ts:1287` (`scaleBarY`, under the comment "12. Aerial 10 m Drone Scale Bar") fixes the bar at `viewportHeight - 144`. The label is drawn 9 px above that and is about 131 px wide from `x = 20`.
- The Story Dock's card (`.story-card`) is taller than that on desktop and starts at 10 % of the width, so it covers the end of the label. Measured on the live app:

| Window | Dock top edge | Bar now | Dock covers the label | Bar after the fix |
| :--- | --: | --: | :--- | --: |
| 1280×800, ch 1–4 | 641 | 656 | yes | 629 |
| 1440×900, ch 1–4 | 741 | 756 | yes | 729 |
| 1024×768, ch 1–3 / ch 4 | 609 / 586 | 624 | yes | 597 / 574 |
| 834×1194, ch 1–3 / ch 4 | 1052 / 1032 | 1050 | nearly touching / yes | 1040 / 1020 |
| 1920×1080, ch 1–4 | 921 | 936 | no (dock starts at x = 340) | 909 |
| 390×844 and 844×390 | 738 / none | 700 / 246 | no | unchanged |

- The renderer already gets the dock's height as `rctx.hudLayout.bottomInset` (`HudLayout`, `ts/render/hudLayout.ts`), so no DOM read is needed.

## Allowed files
- `ts/render/hudLayout.ts`: add an exported pure function `aerialScaleBarY(hud, viewportWidth, viewportHeight)` after `replayBadgeY`, with the same parameter types as `replayBadgeY`. Get the live layout from `usableHudLayout(...)`. Return `viewportHeight - Math.max(144, bottomInset + 12)`, using `0` for `bottomInset` when there is no live layout.
- `ts/render/episodes/cetaceanPack/orcaWaveWash.ts`: import it from `"../../hudLayout.js"`; set `scaleBarY` to `aerialScaleBarY(rctx.hudLayout, viewportWidth, viewportHeight)`.
- `tests/orca-scale-bar-dock.test.ts` (new).

## Failing test first
`tests/orca-scale-bar-dock.test.ts`, in the style of `tests/replay-pill-top.test.ts`. On today's code it must fail to compile (`aerialScaleBarY` is not exported).
1. **Tall dock:** `bottomInset` 159 at 1280×800 → `629`; `bottomInset` 162 at 834×1194 → `1020`.
2. **Default height kept:** `bottomInset` 106 at 390×844 → `700`; `bottomInset` 24 at 844×390 → `246`; `null` at 1280×800 → `656`; a layout measured at 1024×768 but asked for 1280×800 → `656`.
3. **Renderer uses it:** `scanSources('ts/render/episodes/cetaceanPack', 'viewportHeight - 144')` is empty, and `scanSources('ts/render/episodes/cetaceanPack', 'aerialScaleBarY(rctx.hudLayout')` has exactly 1 hit.

Do not change expected values to match what you see. If the same test fails with the same error on 3 runs, stop, write `## Builder notes` and hand back.

## Acceptance
- `npm run test:one -- dist-test/tests/orca-scale-bar-dock.test.js`
- `npm run typecheck && npm test`

## Out of scope
- The label's words, font, colour, `x` position and bar length.
- The orca Side View card: it stays where it is (Vijay, 2026-12-21: "i do not think a fix is needed").
- Story Dock styles and other episodes' labels.

## Stop-and-ask triggers
- Any other test fails after the change.
- `rctx.hudLayout` is missing from the render context type at the call site.

## Review record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-24 | 762 of 762, browser suite 62 of 62, with `phone-view` |
| `/check-code 20261223 plans/features/phone-view` | PASS | 2026-12-24 | Reviewed 94de14a, fixes verified at 8f4b8de; solved by phone-view |
| `/check-ui plans/features/phone-view 20261223 http://localhost:8124` | PASS | 2026-12-24 | Reviewed 09f166a, fixes verified at 8f4b8de; solved by phone-view; compared with the old picture in the finished app |
