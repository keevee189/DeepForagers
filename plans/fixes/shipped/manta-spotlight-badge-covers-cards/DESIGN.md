# Micro-Spec: Manta spotlight badges cover the close-up and the telemetry card (`manta-spotlight-badge-covers-cards`)
- **Status:** Implemented (approved by Vijay, 2026-12-23: "Approve both"; archived 2026-12-23 in the bug run `20261223-bugs-1`)
- **Suitability:** needs bigger model — four source files, and the result needs a look on screen
- **Track:** B (Visual) — `canvas-callouts-spec.md` §1 (Tier 3 badges never lie on X-Ray labels) and §2 (badges stay clear of cards)
- **Source:** `manta-lens-mobile-telemetry-overlap /check-ui 2026-12-22 (Should-Fix S1)`; the part over the telemetry card was there before, the part over the close-up is caused by that fix
- **Player impact:** blocked · on opening · clears itself · some players
- **Prepared:** 2026-12-23, claude, at 005756e
- **Suggestion:** approve, tried in a scratch copy: no badge lies on either box any more, measured on eleven screen sizes and looked at on eight

![The "Ricochet Filter • Press X" badge covers the end of the "Plankton → Throat" label in the close-up](shots/manta-spotlight-badge-covers-cards-landscape.webp)
*`667×331` · `/?episode=manta_ricochet&chapter=3&xray=0&test=true` · about 7 s in, while the spotlight shows · `e0e5fa5` · 2026-12-22*

## Goal
A chapter spotlight's badge covers neither the manta's telemetry card nor the chapter 3 close-up.

## Background & evidence
**Still happens** at `005756e`, seen in the app at `390×844`, `844×390` (X-Ray on) and `667×331` (X-Ray off). It is not only phones: at `1280×800` with X-Ray on, all three chapter 3 badges touch the telemetry card. Share of the time a badge shows, over all four chapters, that it lies on a box:

| Screen | X-Ray off | X-Ray on |
| :--- | :--- | :--- |
| `390×844` | 38% | 61% |
| `360×640` | 4% | 62% |
| `667×331` | 32% | 84% |
| `844×390` | 0% | 44% |
| `1280×800` | 0% | 25% |

- **Cause 1:** `_drawPhenomenonSpotlight` (`ts/renderer.ts:1582`) hands `placeSpotlightBadge` the boxes to avoid. For the manta that list has only the X-Ray labels: `getEpisodeCanvasExclusions` (`ts/episodes/canvasExclusions.ts`) has no entry for it.
- **Cause 2, hidden behind the first:** `placeSpotlightBadge` (`ts/render/hudLayout.ts:439`) pushes a badge off one box at a time, at most four times. With X-Ray on, small phones have so many boxes that it ends on one of them, even when there is a free spot. With only cause 1 fixed, the badge is still on a box 25% of the time at `360×640`, and on a label 10% of the time.

## Fix
1. `ts/render/episodesShared.ts`, after `mantaXrayLabelExclusions`: add a pure `mantaSpotlightExclusions(w, h, lensAlpha): HudRect[]`. It returns `[mantaTelemetryCardRect(w, h)]`, plus `mantaRicochetLensRect(w, h)` while `lensAlpha > 0.02`, on every screen size. Do not use `mantaXrayLabelExclusions`: it leaves the close-up out at `568×320` and on wide screens. Export the new helper from `ts/render/episodes.ts`, beside the others.
2. `ts/renderer.ts`, `spotlightExclusions` in `_drawPhenomenonSpotlight`: when `state.episode?.kind === 'manta_ricochet'`, add `mantaSpotlightExclusions(width, height, state.episode.ricochetLensAlpha)`.
   Not in `getEpisodeCanvasExclusions`: the server build compiles that file, and importing `episodesShared.ts` there fails its typecheck (tried).
3. `placeSpotlightBadge`, after the four pushes: if the badge still lies on an obstacle, take the free spot nearest to the place it wanted first (`clampCx(elbowX + …)`, `clampCy(elbowY)`). Candidates: that x, `minCx`, `maxCx` and both sides of every obstacle (`± (badgeW / 2 + pad)`), combined with the same for y; keep those inside the limits and clear of all obstacles. Test "clear" with `pad - 0.01`, or rounding makes a badge that only touches the gap count as a hit.
4. If there is no free spot at all, `placeSpotlightBadge` returns `fits: false` (new field in `SpotlightBadgePlaced`, otherwise `true`). The renderer then draws the ring but leaves out the badge and its line: `ctx.restore()` and return, with `_lastSpotlightRect` still `null`.
5. `rules/standards/canvas-callouts-spec.md` §2, rule 4 (*Never Under HUD*): add *"A spotlight badge with no free spot is left out too; its ring stays."*

**Why leave it out, and not cover a label:** §1 says a badge never overlaps an X-Ray label, and §2 rule 4 already leaves labels out when there is no room. It happens only with X-Ray on: all of chapter 3 at `320×568` and `568×320`, and the third chapter 3 badge at `360×640`.

## Allowed files
- `ts/render/episodesShared.ts`
- `ts/render/episodes.ts` (only the export)
- `ts/render/hudLayout.ts` (`placeSpotlightBadge` and its result type)
- `ts/renderer.ts` (`_drawPhenomenonSpotlight` and the import; the file may have at most 2020 lines, the trial had 1998)
- `rules/standards/canvas-callouts-spec.md` (the one sentence)
- `tests/sim-hud-xray.test.ts`

## Must-run tests
**First, fails before the fix** — `tests/sim-hud-xray.test.ts`, after *"placeSpotlightBadge routes spotlight corner badges clear of placed Tier 1 X-Ray pill rects"*: *"manta spotlight badges clear the telemetry card and the close-up (manta-spotlight-badge-covers-cards)"*. HUD as measured: upright `topInset 104, bottomInset 106`, obstacle `{ x: 10, y: h − 106, w: w − 20, h: 96 }`; landscape `topInset 42, bottomInset 24`, obstacles `{ x: 14, y: h − 109, w: 148, h: 93 }` and `{ x: w − 72, y: h − 72, w: 56, h: 56 }`.
- `mantaSpotlightExclusions(w, h, 0)` is the card, `(w, h, 1)` the card and the close-up, at every size below.
- `320×568`, `360×640`, `390×844`, `430×932`, `568×320`, `667×331`, `667×375`, `844×390`, `915×412`, no labels: anchor `x = w × c + 62 × min(w, h) / 480` for `c` from 0.30 to 0.60 in steps of 0.02, `y = 0.56 × h`, radius 66, badge widths 145, 158 and 196: `fits` is true and the badge lies on neither box. Without the exclusions this fails at every size but `360×640` (45 of 45 places at `667×331`, 12 of 45 at `390×844`).
- `360×640` with the measured X-Ray labels (`x, y, w`, each 20 high) `26, 422, 160` · `168, 288, 182` · `13, 312, 149` · `39, 288, 161` · `10, 376, 147`: anchor `324, 350`, radius 57, width 164 fits and clears both boxes and all labels (the pushes alone end on the telemetry card). Anchor `335, 358`, radius 52, width 196: `fits` is false.

**Then on screen.** Open `/?episode=manta_ricochet&chapter=3&xray=1&test=true` (or `xray=0`) fresh for each size. The three badges show for 4 s each, about 4, 13 and 22 s after loading; look at 7, 16 and 25 s.
- `390×844`, `844×390`, `667×331`, `768×1024` and `1280×800`, X-Ray on, and `390×844` and `667×331`, X-Ray off: every badge can be read whole, and lies on neither box, nor on an X-Ray label or the Story card.
- `360×640`, X-Ray on: the first two badges as above; at 25 s the green ring shows without a badge.
- `320×568` and `568×320`, X-Ray on: rings without badges; both boxes are free of badges.
- `390×844`, X-Ray on, `chapter=2`, at 7 and 16 s: no badge on the telemetry card.
- **Elsewhere:** `/?episode=mantis_shrimp_strike&chapter=2&xray=1&test=true` at `667×375`, 7 to 17 s: the badge can be read and lies on no label or card. `/?diver=bluefin_tuna&xray=1&test=true` at `390×844` and `1280×800`, the first 40 s: when a badge shows, it clears the Thermal Engine card.
- No console errors on any of these.

## Acceptance
`npm run test:one -- dist-test/tests/sim-hud-xray.test.js`, then `npm run typecheck && npm run build && npm test`, then the screen checks above.

## What could go wrong
- Steps 3 and 4 are shared by every episode and dive. They only act when a badge would lie on something. Checked with X-Ray on in all 23 other episodes at `390×844` and `667×375` (about the first 30 s of each chapter): no badge was left out, and only gannet, mantis and larvacean badges moved, off things they covered. Other sizes were not checked there.
- The badge can be further from its ring: up to about 200 px at `390×844` with X-Ray on, about 70 today. Its line can then cross the telemetry card (first badge at `360×640`).
- A badge can still change place while the manta moves, about as often as today. At `320×568` with X-Ray on it can blink out for a moment in chapters 2 and 4.

## Out of scope
- The spotlight **ring** still lies on the telemetry card; it is see-through. `manta-telemetry-covers-head-phone` moves the manta away from the card. Either can go first: they share only the test file, in different places. This fix was also checked with the manta moved.
- The same problem in five other episodes: `spotlight-badge-covers-cards-other-episodes`.
- The ring in the wrong place after turning the phone: `manta-spotlight-stays-after-turning`.
- X-Ray labels that lie on each other or on the close-up on the smallest phones.
- **Found:** the Story card's caption runs out past the card's bottom edge at `320×568` and `360×640`, and reaches it at `390×844` (manta chapter 3); was there before
- **Found:** at `768×1024` the Story card's chapter stepper lies on the card's heading text (manta chapter 3); was there before

## Stop-and-ask triggers
A badge is left out on a screen where this card says it can be read.

## Review record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-23 | 651/651 at 3b5eec0 |
| `/check-code 20261223-bugs-1 plans/fixes/micro/manta-spotlight-badge-covers-cards` | PASS | 2026-12-23 | Reviewed 3b5eec0; Must-Fix: 0; deferred: S1 (no automated test of the renderer wiring), N1 (nice-to-have: the badge line can run behind the badge), N2 (nice-to-have: place of the test in its file); Should-Fix → `manta-spotlight-badge-smoke-test`. Built by Sonnet, reviewed by Opus |
| `/check-ui plans/fixes/micro/manta-spotlight-badge-covers-cards 20261223-bugs-1 http://localhost:8124/` | PASS | 2026-12-23 | Reviewed 3b5eec0 (built from 3b5eec0), Claude's server `:8124`; Must-Fix: 0; deferred: none; `Found` → `story-card-caption-overflow-phone`, `story-stepper-over-heading-tablet`; seen, there before → `tuna-spotlight-badge-jumps`; blocked: T9 (rig-throttled rAF) |
