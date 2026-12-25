# Micro-Spec: `Airbags: Compressed` is wider than its badge on phones (`gannet-airbags-badge-fit`)
- **Status:** Implemented (2026-12-24, solved by `phone-view`; Vijay: "Yes, archive it")
- **Suitability:** needs bigger model — a unit test cannot measure canvas text, so it needs a look in the browser
- **Track:** B (Visual / Simulation)
- **Source:** `gannet-landscape-telemetry-overlap` `/check-ui` 2026-12-22 (Should-Fix S3)
- **Player impact:** looks wrong · on opening · stays · some players
- **Attached to:** `phone-view`

![The text Airbags: Compressed sticks out on both sides of its badge](shots/gannet-airbags-badge-fit-landscape.jpg)
*`844×390` · `/?episode=gannet_plunge_dive&chapter=3&test=true` · from chapter 3, while the bird is under water · `e2fc618` · 2026-12-22*

## Goal
Every airbag message fits inside its badge on the compact telemetry card.

## Background & evidence
- `ts/render/episodes/cetaceanPack/gannetPlungeDive.ts:1108-1125`, `gnDrawBallisticTelemetryCard`: the badge is `boxW - 20` wide, so 92 px on the 112 px compact card. `Airbags: Compressed` measures 98 px in `800 9.5px Nunito`.
- Also at `390×844`. The desktop card (140 px) is fine. It was there before the Gannet landscape fix.
- Suggested fix: on the compact card, use a 3 px margin instead of 10 px, which gives a 106 px badge. Do not make the type smaller (`canvas-callouts-spec.md` §2 rule 2).

## Allowed files
- `ts/render/episodes/cetaceanPack/gannetPlungeDive.ts`

## Failing test first
None in Node: canvas text has no real width there. Check it in the browser instead: log `measureText(badgeText).width` against the badge width for all four messages.

## Acceptance
`npm run typecheck && npm run build && npm test`. Look at chapter 3 at `844×390`, `390×844` and `1280×800`.

## Out of scope
The message wording; the other rows on the card.

## Stop-and-ask triggers
`Airbags: CUSHIONING` or `Airbags: INFLATED` still does not fit.

## Review record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-24 | 762 of 762, browser suite 62 of 62, with `phone-view` |
| `/check-code 20261223 plans/features/phone-view` | PASS | 2026-12-24 | Reviewed 94de14a, fixes verified at 8f4b8de; solved by phone-view |
| `/check-ui plans/features/phone-view 20261223 http://localhost:8124` | PASS | 2026-12-24 | Reviewed 09f166a, fixes verified at 8f4b8de; solved by phone-view; compared with the old picture in the finished app |
