# Micro-Spec: The telemetry card hides the manta's head on upright phones (`manta-telemetry-covers-head-phone`)
- **Status:** Implemented (approved by Vijay, 2026-12-23: "Approve both"; archived 2026-12-23 in the bug run `20261223-bugs-1`)
- **Suitability:** needs bigger model — the result needs a look on screen
- **Track:** B (Visual) — `canvas-callouts-spec.md` §1 (Tier 4 cards never lie over the hero), `episode-pacing-and-continuity-spec.md` (no jumps between chapters)
- **Source:** found while preparing `manta-lens-mobile-telemetry-overlap` with `fix-bugs`, 2026-12-22; was there before, not caused by that fix
- **Player impact:** blocked · on opening · stays · some players
- **Prepared:** 2026-12-23, claude, at 005756e
- **Suggestion:** approve, one small change in one function moves the manta, its labels and its tap areas together; tried out and it looks right on five phone sizes

![The telemetry card covers the front half of the manta, including its mouth](shots/manta-telemetry-covers-head-phone-phone.webp)
*`390×844` · `/?episode=manta_ricochet&chapter=3&xray=0&test=true` · all through chapter 3; here in its first seconds · `1e84513` · 2026-12-22*

## Goal
In chapter 3 on upright phones, the manta's mouth and gill filter, which the chapter is about, can be seen.

## Background & evidence
**Still happens** at `005756e`, seen in the app at `390×844` (X-Ray on and off) and `360×640`. The mouth is under the card for 100% of chapter 3 at both sizes, and 95% at `430×932`.
- **Cause:** `computeMantaRicochetKinematics` (`ts/episodes/mantaRicochet.ts:38`) moves the manta to 58% of the width in chapter 3 (`mantaX = gnLerp(mantaX, 0.58, ch3Env)`), to make room for the close-up picture on wide screens. On upright phones the close-up is now at the top, but the manta still goes right, under the telemetry card (`mantaTelemetryCardRect`, `ts/render/episodesShared.ts:609`: 152 px wide, 14 px from the right edge).
- `computeMantaActorScreenCoords` (`ts/episodes/mantaRicochet.ts:265`) turns that into pixels. The drawing, the X-Ray labels, the spotlight ring (`ts/episodes/featureWorldPos.ts`) and the tap areas (`ts/render/hitTest.ts`) all use it, so a change there moves them all.

## Fix
On upright phones, move the manta left in chapter 3, just far enough that its horns end 8 px before the card.
1. `ts/types.ts`, `MantaRicochetState`, and `MantaRicochetKinematics`: add `closeUpBlend: number`, 0..1, how far the chapter 3 move is in. It is today's `ch3Env`. Set it in `computeMantaRicochetKinematics`, `createMantaRicochetState` and `stepMantaRicochetEpisode`, like `ricochetLensAlpha`.
2. `computeMantaActorScreenCoords`: add `closeUpBlend` to its `Pick`, and on upright phones (`isCompactCanvas(safeW, safeH) && !isLandscapePhone(safeW, safeH)`, imported from `../render/hudLayout.js` as other episodes do) subtract from `cx`:
   `Math.max(0, safeW * 0.58 - clearCx) * ep.closeUpBlend`, with `clearCx = safeW - 166 - 8 - 114 * scale`.
   Name the numbers: 166 = card width 152 + its 14 px margin; 114 = tip of the unfurled horns in the manta's own units (`72 + lobeLen`, `drawReefMantaActor`); 0.58 = the same constant the kinematics use.
   Do not import `mantaTelemetryCardRect` from `ts/render/episodesShared.ts` (sim code imports only `hudLayout` from the renderer). The test below compares with the real card, so the numbers cannot drift apart unnoticed.
3. `REQUIREMENTS.md`, Episode 17 line: after *"Tier 4 **Hanifaru Telemetry** card"* add *"(on upright phones the manta moves left of it in Chapter 3)"*.

`mantaX`, all other screens and the other chapters stay as they are.

**Not chosen:** moving or shrinking the card. The manta's mouth is at 56% of the height; a card below it does not fit above the Story card at `360×640`, where its last row already touches it, and above it the close-up is in the way.

## Allowed files
- `ts/episodes/mantaRicochet.ts`
- `ts/types.ts` (the one field)
- `tests/sim-hud-xray.test.ts`
- `REQUIREMENTS.md` (the one phrase)

## Must-run tests
**First, fails before the fix** — `tests/sim-hud-xray.test.ts`, after the *"keeps the Manta close-up on screen…"* test: *"keeps the manta's head clear of the telemetry card in chapter 3 on upright phones (manta-telemetry-covers-head-phone)"*. Make a state with `createMantaRicochetState(0, w, h)`, set `ep.elapsed = 62 + (storyT - 48) * 33 / 24`, call `stepMantaRicochetEpisode(ep, 0)`, then `computeMantaActorScreenCoords(ep, w, h)`:
- `320×568`, `360×640`, `390×844`, `430×932`, `600×960`, story time 52 to 68 in steps of 0.5: `cx + 114 * scale <= mantaTelemetryCardRect(w, h).x - 7.9`. Today the horns reach 56 to 108 px past the card's left edge.
- same sizes, at 48 and 72: `cx` 0.02 s before and after differ by less than 0.5 px (no jump).
- `844×390`, `667×375`, `768×1024`, `1280×800` at story time 60: `cx` is `0.58 * w` to within 0.01 px (unchanged).

**Then on screen.** Open `/?episode=manta_ricochet&chapter=3&xray=0&test=true` fresh for each size and look 8 s after loading; for X-Ray use `xray=1`.
- `390×844` and `360×640`: the head, eye, mouth and both horns are left of the telemetry card, and the close-up picture is whole, with its dotted line ending at the mouth.
- `390×844`, watch the first 5 s: the manta glides left without a jump.
- `390×844` and `360×640`, X-Ray on: no label lies on the mouth, on another label or on the telemetry card.
- `390×844`: tap the mouth (about `173, 473`): *"Unfurling Cephalic Lobes"* opens and the horns light up. Close it with `Esc`, tap the body (about `123, 473`): *"4.2 m Cartilaginous Pectoral Wings"* opens.
- `390×844`, `chapter=2` and `chapter=4`: the manta moves as before.
- `844×390`, `768×1024` and `1280×800`: the manta is where it is today, at 58% of the width, with the close-up where it is today.
- No console errors on any of these.

## Acceptance
`npm run test:one -- dist-test/tests/sim-hud-xray.test.js`, then `npm run typecheck && npm run build && npm test`, then the screen checks above.

## What could go wrong
- The tail touches the left screen edge at `390×844`, and up to about 30 px of its thin end is cut off on narrower phones.
- The head is still partly under the card for the first 2 to 3 s and the last 2 s of the chapter, while the manta glides to its place and back: it comes from, and returns to, its place in the other chapters.
- The spotlight ring around the mouth is wider than the gap, so its right half still lies on the card. No worse than today.
- At `320×568` the top wing tip goes under the close-up picture.

## Out of scope
- **Found:** at `360×640` and `320×568` the Story card covers the bottom rows of the Hanifaru telemetry card in chapter 3 (`mantaTelemetryCardRect`, `ts/render/episodesShared.ts`); was there before
- The same problem in chapters 1, 2 and 4: `manta-telemetry-covers-head-other-chapters`.
- Spotlight badges: `manta-spotlight-badge-covers-cards`. It changes other source files; either can go first.
- Upright tablets: at `768×1024` the card covers only the tips of the horns, not the mouth.

## Stop-and-ask triggers
The manta's mouth cannot be kept clear without moving the card or the close-up.

## Review record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-23 | 650/650 at 8507eac |
| `/check-code 20261223-bugs-1 plans/fixes/micro/manta-telemetry-covers-head-phone` | PASS | 2026-12-23 | Reviewed 8507eac; Must-Fix: 0; deferred: N1 (nice-to-have: the test does not cover the landscape guard at `568×320`). Built by Sonnet, reviewed by Opus |
| `/check-ui plans/fixes/micro/manta-telemetry-covers-head-phone 20261223-bugs-1 http://localhost:8124/` | PASS | 2026-12-23 | Reviewed 8507eac (built from 8507eac), Claude's server `:8124`; Must-Fix: 0; deferred: N1 (nice-to-have: at `360×640` the wing tip touches the close-up); `Found` → `manta-telemetry-under-story-card`; simulated input; blocked: T10 (rig-throttled rAF) |
