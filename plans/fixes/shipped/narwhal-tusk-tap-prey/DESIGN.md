# Micro-Spec: Narwhal tusk-tap copy only for Arctic cod (`narwhal-tusk-tap-prey`)
- **Status:** Implemented (2026-12-20 — `/check-fixes 20261220-micro-calib` PASS); approved *(2026-12-20 — Vijay: "spec approved")*
- **Archived:** 2026-12-20 to `plans/fixes/shipped/` on `20261219` (Vijay: "lets archive and release")
- **Suitability:** local-ok — one pure predicate, one gate in the hunt step, three copy branches, one test update, catalog refresh.
- **Track:** C (Copy / science)
- **Source:** [`plans/fixes/ui-issues/20261215/report.md`](../../ui-issues/20261215/report.md) #1 (narwhal hunt spotlight names the wrong prey). Redrafted 2026-12-19 from the uncommitted 2026-12-15 draft.

## Goal
The narwhal's tusk-tap stun (spotlight, popup, sparkles, sound, hunt banner, catch line) only ever claims a tusk tap when the prey is **Arctic cod**. For its other prey (Greenland halibut, glass squid, armhook squid) the hunt still plays, but the copy says it closes in and suction-feeds, with no tusk tap.

**Why Arctic cod only:** the tusk tap is documented from drone footage of narwhals tapping Arctic cod (already the app's claim in `ts/content.ts:107` and `:113`). It has not been filmed on squid or halibut.

## Background & evidence (checked at `8374bfb`, 2026-12-19 — read each site once)
- Narwhal prey: `ts/data.ts:685` `new Set(['halibut', 'arctic_cod', 'glass_squid', 'armhook_squid'])`. The current target is `s.targetPreyData` (a `PreyItem` from `PREY_CATALOG`, `ts/content.ts:66`); its id is `s.targetPreyData.id`.
- **Site 1, hunt step:** `updateHunting` in `ts/sim/heroForaging.ts:540`. The narwhal branch starts at `:567`. The tusk tap is `:579-602`: when `p > 0.56 && p < 0.70 && !prey.inked` it sets `prey.inked`, `w.tuskPulse = 1.0`, pushes the `tusk_tap` sound, emits sparkles, then shows either the popup `Tusk-Tap Stun! ⚡` or, the first time, the `species_skill` spotlight whose `storyText` (`:598-599`) says it stuns "Arctic cod" whatever the prey is.
- **Site 2, hunt banner:** `ts/divers.ts:1169-1174`, narwhal `huntStart`: title `Tusk-Tap Ambush #${stepNum}: ${prey.name}!` and text "…deliver a quick lateral Tusk-Tap Stun before vacuum-suctioning the ${prey.name} whole!" for every prey.
- **Site 3, catch line:** `ts/divers.ts:1175-1178`, narwhal `catchComplete(hasMoreStops)`: the `hasMoreStops` line starts "Stunned with a tusk tap and vacuum-gulped!". It has no prey argument (the interface is `ts/divers.ts:161`).
- None of these strings has a narration clip in `audio/narration/` (grep returns nothing), so no audio work.
- Test: `tests/sim-spotlights.test.ts:445-459` builds a `'narwhal', 'typical'` trip, steps the hunt at `p = 0.60` and asserts the `species_skill` spotlight says `Tusk-Tap`. It never sets the prey, so it relies on whatever `createDiveTripState` picks.
- Text catalog: `tests/runtime-text.test.ts` compares against `tests/fixtures/runtime-text.catalog.txt` (narwhal lines around `:1128-1142`); accept changes with `npm run update:text-catalog`.

## Allowed files
1. `ts/divers.ts`:
   - add, next to the narwhal spec, `export function narwhalTuskTapsPrey(preyId: string): boolean { return preyId === 'arctic_cod'; }` with a one-line doc comment giving the reason above;
   - `huntStart` (`:1169-1174`): when `narwhalTuskTapsPrey(prey.id)` keep today's title and text; otherwise title `Sonar Ambush #${stepNum}: ${prey.name}!` and text `Locking on with his 5° laser-beam sonar, our Narwhal closes in and vacuum-suctions the ${prey.name} whole!`;
   - `catchComplete` (`:1177`): replace "Stunned with a tusk tap and vacuum-gulped!" with "Vacuum-gulped whole!" (it can't know the prey). Leave the rest of the line and the final line unchanged.
2. `ts/sim/heroForaging.ts:579-602`: keep `prey.inked = true` for every prey, but run the tusk pulse, sound, sparkles, popup and spotlight only when `narwhalTuskTapsPrey(s.targetPreyData.id)`. Import it from `../divers.js` (the file already imports `getDiverSpec` from there at `:24`).
3. `tests/sim-spotlights.test.ts`: in the narwhal hunt case, pin the prey: `narHunt.targetPreyData = PREY_CATALOG.find((p) => p.id === 'arctic_cod')!` (import `PREY_CATALOG` from `../ts/content.js`). Add a second case with `armhook_squid` asserting no `species_skill` spotlight, no `Tusk-Tap` popup, and `whale.tuskPulse` not raised to `1` after the same step (it starts at `0` or `0.35`, `ts/sim/tripState.ts:136,254`). Add a small `describe` for `narwhalTuskTapsPrey` and the two `huntStart` branches (title contains `Tusk-Tap` for `arctic_cod`, does not for `armhook_squid`).
4. `tests/fixtures/runtime-text.catalog.txt`: regenerate only via `npm run update:text-catalog`.

## Failing test first
Write the armhook squid case and the `narwhalTuskTapsPrey` / `huntStart` tests first. On unfixed code the squid case fails (the spotlight fires) and the import of `narwhalTuskTapsPrey` fails to compile. Record that run (`npm run build:tests 2>&1 | tail -30`) in your summary.

## Acceptance
```bash
npm run build:tests 2>&1 | tail -30 && node --test dist-test/tests/sim-spotlights.test.js 2>&1 | tail -30
npm run update:text-catalog 2>&1 | tail -10
npm run typecheck 2>&1 | tail -30 && npm test 2>&1 | tail -30
```
(`npm run build` is denied to the local agent; check-fixes runs it on the batch tip.)

## Out of scope
- `ts/content.ts:1303`, which says the tusk taps "Arctic cod and halibut" (the halibut half is not documented either): note it in your summary for a follow-up card; do not edit it.
- Sleep-dive laser copy, the 5° sonar numbers, prey selection, the hunt timing, any quiz file.

## Stop-and-ask triggers
- `s.targetPreyData` is not the prey being drawn at that moment (e.g. the first narwhal hunt test still shows Tusk-Tap for a non-cod prey after the fix).
- `npm run update:text-catalog` changes lines for any experience other than `narwhal`.
- Any other file needs editing.

## Review record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-20 | check-fixes on the batch tip: build OK, 566 pass, 0 fail |
| `/check-fixes 20261220-micro-calib` | PASS (check-fixes fixed: committed the regenerated `runtime-text.catalog.txt` the builder left out, 653629d) | 2026-12-20 | Reviewed c3213c9 + 2dbe3ae; scope OK; round-1 C5 flag was false (existing literals re-indented into the new `if`), fix-flags then named them as constants (harmless churn); squid case fails on base |
| `/check-ui --merge 20261219-micro-refresh-spec http://localhost:8124/?test=true` | PASS | 2026-12-20 | Claude :8124, built from b4197de; Playwright Chromium, 0 console/network errors; live narwhal dive: hunt 1 `Tusk-Tap Ambush #1: Arctic Cod!`, hunts 2–4 `Sonar Ambush #n` (halibut, glass squid, armhook squid) with the new text; Must-Fix: 0 |
