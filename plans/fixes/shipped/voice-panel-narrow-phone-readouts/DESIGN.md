# Micro-Spec: Voice panel overlaps the dive readouts on very small landscape phones (`voice-panel-narrow-phone-readouts`)
- **Status:** Implemented (2026-12-24, solved by `phone-view`; Vijay: "Yes, archive it")
- **Suitability:** needs bigger model — the cached file version may need raising, which takes it past 3 files
- **Track:** A (UI / Routing / State)
- **Source:** `gannet-landscape-telemetry-overlap` `/check-code` 2026-12-22 (Should-Fix S2)
- **Player impact:** looks wrong · unusual steps · stays · some players
- **Attached to:** `phone-view`

![The left edge of the voice panel covers the right edge of the dive readouts](shots/voice-panel-narrow-phone-readouts-landscape.jpg)
*`568×320` · `/?episode=gannet_plunge_dive&test=true&mockVoice=1`, hold `K` · while Kame is listening · `6f8096c` · 2026-12-22*

## Goal
On landscape phones down to 568 px wide, the voice panel leaves the dive readouts clear.

## Background & evidence
- `styles/08-voice-landscape.css:1245`, `.story-card.is-voice-active .voice-qa-panel`: `width: clamp(240px, calc(100vw - 346px), 360px)` with `right: 176px`.
- At `568×320` the panel is `x = 152–392` and the readouts (`#mobile-telemetry-bar`) end at `x = 162`: 10 px of overlap. It starts below about 578 px wide, in every story and dive.
- Suggested fix: lower the minimum from `240px` to `220px`. The panel then starts at `x = 170`.

## Allowed files
- `styles/08-voice-landscape.css`
- `tests/sim-hud-xray.test.ts` (next to *"landscape phone voice panel opens left of every right-side Tier 4 card"*)
- `index.html` and `ts/pwa.ts`, only to raise the `?v=` number and `SHELL_CACHE`, and only if `v=65` has already reached `main`

## Failing test first
Read the rule's `right` and `width` from the stylesheet, as the neighbouring test does, and assert that at `568×320` the panel's left edge is at least 8 px right of the readouts (`14 + 148`). It fails today (152).

## Acceptance
`npm run test:one -- dist-test/tests/sim-hud-xray.test.js`, then `npm run typecheck && npm run build && npm test`. Look at `568×320` and `667×375` with the panel open.

## Out of scope
The panel's place on wider phones; X-Ray labels (`xray-labels-tight-landscape`).

## Stop-and-ask triggers
The panel's text no longer fits between the top bar and Kame at `568×320`.

## Review record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-24 | 762 of 762, browser suite 62 of 62, with `phone-view` |
| `/check-code 20261223 plans/features/phone-view` | PASS | 2026-12-24 | Reviewed 94de14a, fixes verified at 8f4b8de; solved by phone-view |
| `/check-ui plans/features/phone-view 20261223 http://localhost:8124` | PASS | 2026-12-24 | Reviewed 09f166a, fixes verified at 8f4b8de; solved by phone-view; compared with the old picture in the finished app |
