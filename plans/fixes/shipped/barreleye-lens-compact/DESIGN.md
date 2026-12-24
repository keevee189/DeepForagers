# Micro-Spec: The "Emerald Lens" picture covers the barreleye on upright phones (`barreleye-lens-compact`)
- **Status:** Implemented (approved by Vijay, 2026-12-23: "Approve both"; archived 2026-12-23 in the bug run `20261223-bugs-2`)
- **Suitability:** needs bigger model — the result needs a look on screen
- **Track:** B (Visual) — `canvas-callouts-spec.md` §1 and §2 (side pictures never lie on the animal; on phones they may shrink, but their text may not)
- **Source:** [`plans/weekly_checks/20261207/report.md`](../../../weekly_checks/20261207/report.md) Must-Fix 3 (second half)
- **Player impact:** blocked · on opening · stays · some players
- **Prepared:** 2026-12-23, claude, at f34ba14
- **Suggestion:** approve, tried in a scratch copy: the picture goes top left, like the manta's close-up, and lies on no part of the fish on six phone sizes

![The round Emerald Lens picture covers the fish's glass dome and part of its labels](shots/barreleye-lens-compact-phone.webp)
*`390×844` · `/?episode=barreleye_thief&chapter=3&xray=1&test=true` · 14 s after loading; the label is covered in every chapter · `f34ba14` · 2026-12-23*

## Goal
On upright phones, the barreleye, its catch and its `FLUID SHIELD DOME` label can be seen with X-Ray on.

## Background & evidence
**Still happens** at `f34ba14`. With X-Ray on (the default), the disc or its caption lies on `FLUID SHIELD DOME` in every sampled frame of all four chapters at `390×844`, and in most to all of them in the chapters sampled at `320×568`, `360×640` and `430×932`. In chapter 3 it also covers the glass dome and the moment the copepod is caught.
- **Cause:** `drawBarreleyeEpisode` (`ts/render/episodes/sensoryReef/barreleyeThief.ts:471`, section 5) always draws a 148 px disc near the right edge at mid-height. The fish keeps the same place from the left edge on every phone (its label starts at x = 155), so on narrow screens it is under the disc.
- Landscape phones, tablets and desktop have the room: no label is under the disc there.

## Fix
On upright phones, put the picture top left (disc radius 60, box `x 14, y 112`), where the manta's close-up already goes (`mantaRicochetLensRect`). Everywhere else nothing changes.
1. `ts/render/episodesShared.ts`, after `mantaSpotlightExclusions`: add a pure `barreleyeLensGeometry(w, h): { cx, cy, r, upright, rect: HudRect }`, with `upright = isCompactCanvas(w, h) && !isLandscapePhone(w, h)`.
   - Upright: `r = 60`, `cx = 74`, `cy = 172`, `rect = { x: 14, y: 112, w: 120, h: 156 }` (disc and caption).
   - Otherwise: `r = 74` and today's `cx` / `globeClearCy` / `cy` lines, unchanged; `rect = { x: cx - 90, y: cy - r, w: 180, h: r * 2 + 22 }`.
   Export it from `ts/render/episodes.ts`, beside `mantaSpotlightExclusions`.
2. `drawBarreleyeEpisode`, section 5: take `cx, cy, r, upright, rect` from it.
   - **Picture:** everything from *"Left half"* to just before *"Split divider & labels"* is drawn for `r = 74`. Wrap it in `save` / `translate(cx, cy)` / `scale(r / 74, r / 74)` / `translate(-cx, -cy)` / `restore`, and use 74 instead of `r` in its two `fillRect` calls.
   - **Labels, same font size as today:** upright, `475nm` at `(cx - 41, cy + 37)` and `FILTER` at `(cx + 4, cy + 37)`; otherwise as today.
   - **Caption, same font as today:** upright, two lines, `THROUGH THE` at `cy + r + 17` and `EMERALD LENS` at `cy + r + 31`; otherwise as today.
   - **Badges and pop-ups:** they pass through that corner on phones. When `upright` and the picture's opacity (`xrayAlpha * (1 - (rctx.heroInspect?.t ?? 0))`) is over 0.1, call `rctx.recordXrayPillRect?.(rect)`. The renderer already keeps both clear of such boxes; `ts/renderer.ts` does not change.
3. `REQUIREMENTS.md`, Episode 8 line: after *"split-contrast PiP inset"* add *"(top left on upright phones)"*.

**Not chosen** (the options of 2026-12-19): bottom right does not fit, with about 44 px free between the lower label and the Story card at `360×640`. Shrinking the text breaks `canvas-callouts-spec.md` §2 rule 2. Hiding the picture drops something `REQUIREMENTS.md` promises. The change approved on 2026-12-14 (radius 56, same place) would still cover the label.

## Allowed files
- `ts/render/episodesShared.ts`
- `ts/render/episodes.ts` (only the export)
- `ts/render/episodes/sensoryReef/barreleyeThief.ts` (section 5 and the import)
- `tests/sim-hud-xray.test.ts`
- `REQUIREMENTS.md` (the one phrase)

## Must-run tests
**First, fails before the fix** (the helper does not exist) — `tests/sim-hud-xray.test.ts`, after *"Manta X-Ray labels make room for the close-up…"*: *"keeps the Emerald Lens inset off the barreleye on upright phones (barreleye-lens-compact)"*. Draw `drawBarreleyeEpisode` with `createBarreleyeState(0)` and X-Ray 1 on a recording context, as the manta test above it does (`drawnTexts`; add `globalAlpha: 1` to the context and `recordXrayPillRect` to the render context).
- `320×568`, `360×640`, `390×844`, `430×932`, `600×960`: disc `74, 172, 60`; caption lines at `(74, 249)` and `(74, 263)`; `475nm` at `(33, 209)`, `FILTER` at `(78, 209)`; the one recorded box is `{ x: 14, y: 112, w: 120, h: 156 }`.
- Unchanged, disc centre with radius 74: `568×320` → `466, 145`; `667×375` → `565, 200`; `844×390` → `742, 215`; `768×1024` → `666, 336`; `1280×800` → `1178, 336`. The caption is one line at `(cx, cy + 92)`, the labels are at `(cx - 54, cy + 52)` and `(cx + 10, cy + 52)`, and no box is recorded.

**Then on screen.** Open `/?episode=barreleye_thief&chapter=3&xray=1&test=true` fresh for each size.
- `390×844` and `360×640`, at 4, 8, 14 and 20 s: the picture is whole, top left, below the dive readouts. It lies on no part of the fish, its two labels or the catch, and no badge or pop-up lies on the picture.
- The same two sizes with `chapter=1`, `2` and `4`, at 8 and 14 s: the same.
- `320×568`, at 8 and 14 s: the picture is whole and the fish is clear of it.
- `390×844`: `475nm`, `FILTER` and both caption lines can be read whole.
- `390×844`: press `X`: the picture goes, press again: it is back in the same place.
- `390×844`, `chapter=1`: tap the green eye (about `238, 440`), close the card with `Esc`: the fish stays magnified and the picture is hidden.
- `390×844`, Story Panel off in Settings: the picture is in the same place, clear of the chapter message and Kame.
- `844×390`, `768×1024` and `1280×800`, at 8 s: the picture is on the right, as today.
- No console errors on any of these.

## Acceptance
`npm run test:one -- dist-test/tests/sim-hud-xray.test.js`, then `npm run typecheck && npm run build && npm test`, then the screen checks above. In the trial all 652 tests passed, the new one included.

## What could go wrong
- The picture hides a few bells at the left end of the siphonophore from the end of chapter 1. Today it hides bells on the right, nearer the snared copepod.
- At `360×640` and smaller, some badges and pop-ups move down onto the fish's body for the few seconds they show, for example *"NEMATOCYST STINGS DEFLECTED!"* in chapter 3.
- On screens under about 570 px high, one end of the tilted `FLUID SHIELD DOME` label just touches the edge of the caption for a moment in chapter 3. Both can be read.

## Out of scope
- Badges and pop-ups that lie on the `FLUID SHIELD DOME` label itself: `barreleye-dome-label-clearance`, which waits for this card and uses `barreleyeLensGeometry`.
- The fish off-centre after turning the phone: `barreleye-off-centre-after-turning`.
- **Found:** at `768×1024` spotlight badges touch or cover the picture in chapters 1 and 3 (`drawBarreleyeEpisode`); was there before
- **Found:** in the full-size picture the left tip of the "4" in `475nm` is cut off by the edge of the disc, on every screen (`drawBarreleyeEpisode`, label at `cx - 54`); was there before, and goes away on upright phones with this fix

## Stop-and-ask triggers
The picture lies on the fish or a label at `390×844` or `360×640` with the numbers above.

## Review record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-23 | 652/652 at c68e300 |
| `/check-code 20261223-bugs-2 plans/fixes/micro/barreleye-lens-compact` | PASS | 2026-12-23 | Reviewed c68e300; Must-Fix: 0; deferred: S1 (no test of the opacity condition), N1 (nice-to-have: a comment); Should-Fix → `barreleye-lens-opacity-test`. Built by Sonnet, reviewed by Opus |
| `/check-ui plans/fixes/micro/barreleye-lens-compact 20261223-bugs-2 http://localhost:8124` | PASS | 2026-12-23 | Reviewed c68e300 (built from c68e300), Claude's server `:8124`; Must-Fix: 0; deferred: none; `Found` → `barreleye-dome-label-clearance` (badges on the picture), `barreleye-475nm-label-clipped`; blocked: T16 (real phone, manual check) |
