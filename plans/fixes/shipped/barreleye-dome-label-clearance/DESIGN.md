# Micro-Spec: Badges and pop-ups cover the barreleye's "Fluid Shield Dome" label (`barreleye-dome-label-clearance`)
- **Status:** Implemented (approved by Vijay, 2026-12-23: "Approve both"; archived 2026-12-23 in the bug run `20261223-bugs-2`)
- **Suitability:** needs bigger model — three source files, one shared by every episode, and the result needs a look on screen
- **Track:** B (Visual) — `canvas-callouts-spec.md` §1 and §2 (badges and pop-ups never lie on X-Ray labels or side pictures)
- **Source:** [`plans/weekly_checks/20261207/report.md`](../../../weekly_checks/20261207/report.md) Must-Fix 3 (first half)
- **Player impact:** blocked · on opening · clears itself · everyone
- **Depends on:** `barreleye-lens-compact` (it adds `barreleyeLensGeometry`, and moves the picture that hides this label on phones)
- **Prepared:** 2026-12-23, claude, at f34ba14
- **Suggestion:** approve after or together with `barreleye-lens-compact`; tried in a scratch copy with that fix in: on nine screen sizes no badge or pop-up touched a label in chapter 3, except one two-second pop-up on the smallest landscape phone (`568×320`)

![The pop-up "NEMATOCYST STINGS DEFLECTED!" lies across the "FLUID SHIELD DOME" label, and a badge touches it](shots/barreleye-dome-label-clearance-desktop.webp)
*`1280×800` · `/?episode=barreleye_thief&chapter=3&xray=1&test=true` · 22 s after loading, part of the screen · `f34ba14` · 2026-12-23*

## Goal
With X-Ray on, no spotlight badge and no pop-up covers the barreleye's two labels (`FLUID SHIELD DOME`, `EYE PITCH …`) or the round Emerald Lens picture.

## Background & evidence
**Still happens** at `f34ba14`, on every screen size tried, phones and desktop. Chapter 3, in frames sampled five times a second: how many of the frames that show a callout have it on `FLUID SHIELD DOME`:

| Callout | `390×844` | `1280×800` | `844×390` |
| :--- | :--- | :--- | :--- |
| pop-up *"GIMBAL LOCK 90° → 0°!"* (about 2 s) | about half | about a third | about half |
| badge *"Gimbal Eye-Lock: 90° → 0°"* | all | about half | about half |
| badge *"Heist Between Stinging Tentacles"* | all | none | none |
| pop-up *"STOLEN COPEPOD!"* | all | all | all |
| badge *"Nematocysts Deflected Off Dome!"* | all | none | none |
| pop-up *"NEMATOCYST STINGS DEFLECTED!"* | all | all | all |

The same happens in chapters 1, 2 and 4 on some sizes, for example *"Eyes Reset to 90° Upward Scan"* in chapter 4, all the time at `390×844`, `844×390` and `1280×800`. At `768×1024` badges also lie on the Emerald Lens picture in all four chapters.
- **Cause 1:** `ts/renderer.ts` keeps badges and pop-ups clear of every box reported through `rctx.recordXrayPillRect`. `drawBarreleyeEpisode` (`ts/render/episodes/sensoryReef/barreleyeThief.ts:440-466`) draws its two labels itself, tilted with the fish, and never reports them. After `barreleye-lens-compact` it reports the picture only on upright phones.
- **Cause 2, hidden behind the first:** `placePopupCallouts` (`ts/render/hudLayout.ts:599`) pushes a pop-up off one box at a time, at most four times, and can end on another box although there is a free spot. `placeSpotlightBadge` had the same fault; there `manta-spotlight-badge-covers-cards` added a search for the nearest free spot. With only cause 1 fixed, *"STOLEN COPEPOD!"* still lies on the label at `390×844`, `360×640` and `844×390`.

## Fix
1. `ts/render/episodesShared.ts`, after `barreleyeLensGeometry`: add and export a pure `tiltedLabelRects(cx, cy, textW, textH, angleRad): HudRect[]`, the boxes along a line of text centred on `cx, cy`. In the chain the boxes hug the letters; one box around a tilted label would also block the empty corners.
   - `n = 1` when `|sin| < 0.02`, else `max(1, ceil(textW / 24))`; `pieceW = textW / n`.
   - Each box: `w = pieceW·|cos| + textH·|sin|`, `h = pieceW·|sin| + textH·|cos|`, centred at `cx + d·cos, cy + d·sin` with `d = (i + 0.5)·pieceW − textW / 2`.
2. `drawBarreleyeEpisode`, in the label block, right after the last `fillText(pitchLabel, …)` and before its `ctx.restore()` (the label font must still be set), for each of the two labels (`baseY` = `domeLabelY` / `pitchLabelY`):
   - `lx = 18 · fishScale`, `ly = (baseY − 4·inv) · fishScale`; turn by `ep.bodyPitchRad`: `(fishSx + lx·cos − ly·sin, fishSy + lx·sin + ly·cos)`.
   - Put that point through `applyHeroInspect(heroInspectFor(rctx), …)` (`ts/data.ts` / `episodesShared.ts`), for the 2× zoom.
   - `textW = ctx.measureText(text).width / inv · fishScale`, `textH = 13 · fishScale`.
   - Call `rctx.recordXrayPillRect?.(rect)` for every box of `tiltedLabelRects(…, ep.bodyPitchRad)`.
3. Same file, section 5: report the picture on every screen: `if (upright && insetAlpha > 0.1)` becomes `if (insetAlpha > 0.1)` (the opacity `xrayAlpha * (1 - (rctx.heroInspect?.t ?? 0))` of `barreleye-lens-compact`, whatever that fix named it).
4. `ts/render/hudLayout.ts`: move the search for a free spot at the end of `placeSpotlightBadge` into a private `nearestFreeSpot(wantX, wantY, w, h, obstacles, { minX, maxX, minY, maxY })` that returns `{ x, y }` or `null`. Same candidates, same `HUD_PILL_PAD - 0.01`; badges behave as today.
5. `placePopupCallouts`, after the four pushes: if the pop-up still hits one of `allAvoid` (with `pad - 0.01`), take `nearestFreeSpot` from the place it wanted first (`rawX` / `rawY` clamped to `minPx…maxPx`, `minPy…maxPy`). With no free spot it stays where the pushes left it, as today.

`ts/renderer.ts` does not change: it already passes these boxes to both.

**Not chosen:** `getEpisodeCanvasExclusions` (the first idea of this card): the server build compiles that file, and it may not import `episodesShared.ts`; it would also not reach the pop-ups. One box per label: tried, moves badges and pop-ups further, and at `320×568` two badges are left out for part of the time.

## Allowed files
- `ts/render/episodesShared.ts`
- `ts/render/episodes/sensoryReef/barreleyeThief.ts` (the label block, the one condition in section 5, the imports)
- `ts/render/hudLayout.ts` (`placeSpotlightBadge`, `placePopupCallouts`, the new private helper)
- `tests/sim-hud-xray.test.ts`

## Must-run tests
**First, fails before the fix** (nothing reports the labels) — `tests/sim-hud-xray.test.ts`, after *"keeps the Emerald Lens inset off the barreleye on upright phones…"*: *"keeps badges and pop-ups off the barreleye labels and the Emerald Lens (barreleye-dome-label-clearance)"*. Draw `drawBarreleyeEpisode` with X-Ray 1 on a recording context as that test does, but with `measureText` returning `characters × 7.4 × font px / 12`, `getTransform` returning `{}`, and `globalThis.DOMMatrix` replaced for this test by a class whose `multiply()` returns itself. State: `{ ...createBarreleyeState(0), fishX, bodyPitchRad }`, camera 0, `depthToY: () => fishY`.
- Sizes `360×640`, `390×844`, `667×375`, `844×390`, `768×1024`, `1280×800`; `fishX` = 226 when `w < 640`, else `0.55 × w`; `fishY = 0.45 × h`; pitch 0, −0.25 and −0.73; without zoom and with `heroInspect = { s: 2, t: 1, px: 200, py: 400, dx: 195, dy: 380 }`.
- HUD: `w < 640`: `topInset 104, bottomInset 106`, obstacle `{ x: 10, y: h − 106, w: w − 20, h: 96 }`; `h < 480`: `topInset 42, bottomInset 24`, obstacles `{ x: 14, y: h − 109, w: 148, h: 93 }` and `{ x: w − 72, y: h − 72, w: 56, h: 56 }`; else `topInset 60, bottomInset 150`, none.
- Always: 41 points along the middle of each label, from its first to its last letter, each lie in a recorded box.
- Without zoom: the last recorded box is `barreleyeLensGeometry(w, h).rect`. For the anchors fish + `(32, −31)`, `(42, −45)`, `(26, −31)` with badge widths 170, 196, 198 (radius 64 when `w < 640`, else 84), avoiding the recorded boxes: `placeSpotlightBadge` gives `fits: true` and a badge at least `HUD_PILL_PAD − 0.02` from every recorded box; `placePopupCallouts` for one pop-up (raw place: anchor, 40 px higher; width badge + 50), avoiding the badge too, gives a pop-up as clear.

This also fails with steps 1 to 3 done and steps 4 and 5 missing.

**Changed on purpose** — the test of `barreleye-lens-compact` in the same file: the labels are now recorded too, and the picture on every screen. Its two checks on the whole `recorded` list become checks on the last entry: the box `{ x: 14, y: 112, w: 120, h: 156 }` on upright phones, `barreleyeLensGeometry(w, h).rect` on the others (was: nothing recorded). Nothing else in it changes.

**Then on screen.** Open `/?episode=barreleye_thief&chapter=3&xray=1&test=true` fresh for each size.
- `390×844`, `360×640`, `844×390`, `768×1024` and `1280×800`, at 3, 6, 13, 16, 20 and 22 s: no badge or pop-up lies on either label or on the picture, and each can be read whole. A badge's line may cross a label.
- `390×844` and `1280×800`, `chapter=4`, at 3 and 9 s, and `390×844`, `chapter=1`, at 13 s: the same.
- `320×568`, at 13 and 20 s: a badge is shown and the same holds.
- `390×844`, press `X` at 3 s: labels and picture go and the badge may move; press again: labels and picture are back and the badge is clear of them.
- `390×844`, `chapter=1`: after about 3.5 s tap the green eye (about `238, 440`), close the card with `Esc`: the fish is magnified, and no badge or pop-up lies on its labels.
- `390×844`, Story Panel off in Settings, at 3 and 20 s: as in the first line, and nothing lies on Kame.
- **Elsewhere:** `/?episode=manta_ricochet&chapter=3&xray=1&test=true` at `390×844`, 7 and 16 s: the badge is clear of the close-up and the telemetry card, as today.
- No console errors on any of these.

## Acceptance
`npm run test:one -- dist-test/tests/sim-hud-xray.test.js`, then `npm run typecheck && npm run build && npm test`, then the screen checks above. In the trial all 653 tests passed, the two barreleye tests included.

## What could go wrong
- The callouts have to go somewhere: on upright phones *"NEMATOCYST STINGS DEFLECTED!"* now lies on the fish's body, just under the glass dome, and *"STOLEN COPEPOD!"* does at `360×640`, for the two seconds they show. The labels and the eye stay visible.
- A badge or pop-up can jump to another spot while the fish tilts, about as often as today (up to four times in one badge's life).
- Steps 4 and 5 are shared by every episode. They act only when a pop-up would lie on something. Checked with X-Ray on in all 23 other episodes, every chapter, first 18 s, at `390×844` and `667×375`: in 7855 drawn pop-ups it never had to act. Hero dives, other sizes and X-Ray off were not checked.

## Out of scope
- At `568×320` the pop-up *"NEMATOCYST STINGS DEFLECTED!"* has no free spot and still lies on the labels and the picture for two seconds, as today.
- The labels' tilt and place, and the see-through spotlight ring that lies on them.
- The other episodes' cards: `spotlight-badge-covers-cards-other-episodes`.

- **Found:** at `768×1024`, barreleye chapter 3, the story card is overfull: the four chapter names stick out above it and the caption's second line below it (DOM, not the canvas); was there before.

## Stop-and-ask triggers
`barreleyeLensGeometry` does not exist (then `barreleye-lens-compact` is not in yet), or a badge is left out at one of the sizes above.

## Review record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-23 | 653/653 at 9289592 |
| `/check-code 20261223-bugs-2 plans/fixes/micro/barreleye-dome-label-clearance` | PASS | 2026-12-23 | Reviewed 9289592; Must-Fix: 0; deferred: S1 (no direct test of the label boxes), N1 (nice-to-have: the test does not compare pop-up and badge); Should-Fix → `barreleye-label-boxes-test`. Built by Sonnet, reviewed by Opus |
| `/check-ui plans/fixes/micro/barreleye-dome-label-clearance 20261223-bugs-2 http://localhost:8124` | PASS | 2026-12-23 | Reviewed 9289592 (built from 9289592), Claude's server `:8124`; Must-Fix: 0; deferred: none; `Found` → `story-stepper-over-heading-tablet` (open already, evidence added); seen, there before → `hammerhead-tag-touches-readouts-phone`; blocked: T15 (real phone, manual check) |
