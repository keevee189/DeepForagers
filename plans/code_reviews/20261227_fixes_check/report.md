# 20261227-bugs-2: wrong: app-above-phone-bar

Checked by the agent that built it

- **Built by:** Antigravity (all 5 fixes)
- **Checked by:** Antigravity (Gemini Helium (Medium))
- **Commit:** `0d90f0f` on `20261227-feature` (base `20261227`)
- **Tests at `0d90f0f`:** 853 unit passed (142 suites, 0 failed), 64 browser passed (0 failed)
- **Server used:** worktree `/home/agent-home/DeepForagers/.claude/worktrees/20261227-feature`, own free port `42299` (stopped by PID at end)

## Results

| Bug | What | Result | Evidence |
| :--- | :--- | :--- | :--- |
| `air-coat-on-other-divers` | `.vital-row.hidden { display: none; }` in `styles/03-hud-globe.css` | PASS | At `1280×800`, `/?diver=leatherback&test=true` (2 s): `Air coat` row is `display: none` with no gap. `/?diver=penguin&test=true` (2 s): `Air coat sealed` is visible (`display: flex`). Switching from penguin to leatherback without reload hides it (`display: none`, no gap). `tests/vitals-air-coat.test.ts` checks every `.vital-row.hidden` class has a `display: none` rule after `.vital-row`. |
| `app-above-phone-bar` | `#app` ends above `--sys-bar`, strip painted light/dark | **Wrong** | `#app`, canvas, timeline, chapter circle, toast, Kame, and Story Panel (`702–798` above rail `803–808` at `390×844` bar 36 px) all end above the strip cleanly; Atlas, Gannet, and Settings strips are 1 plain color (`255,255,255` light / `0,0,0` dark) and switch live with color scheme and `36 → 0 → 36` bar changes without restarting. **However**, top-layer `<dialog class="overlay complete-overlay">` and `.shortcuts-popover` do not keep `--sys-bar` free (point 4 of `DESIGN.md`): on `844×390` bar 36 px in light mode, the end card's `<dialog>` covers the entire `390 px` viewport height (`dlg: 0–390`), painting its dark backdrop over the white strip, and `.shortcuts-popover`'s drop shadow bleeds faintly into the white strip (82 unique colors instead of 1). |
| `brine-boxes-cut-off-phone` | Short OCEAN / BRINE X-Ray cards when long ones don't fit | PASS | Verified `568×320`, `667×375`, `844×390`, `375×667`, `390×844` at chapter 2 (`t = 2, 6, 12, 20 s`): short cards (`OCEAN` / `35 PSU · O₂ OK`, `BRINE` / `165 PSU · 0% O₂`) fit fully inside screen, clear Salt card and Kame, dotted leaders connect cleanly. At `932×430` and `1280×800`, full long cards stay as before; X-Ray off hides both boxes. `tests/side-cards-phone.test.ts` covers all sizes. |
| `migration-water-over-card` | Draw DVM `Time` / `Belly glow` card after `_drawSurfaceWaves` | PASS | Verified `390×844` and `412×915` (`/?episode=dvm&xray=1`, 65 and 90 s): no waterline crosses the card text. `844×390` and `1280×800` match previous appearance. `brinicle` at `390×844` (10 s) unchanged. `tests/sim-hud-xray.test.ts` asserts draw order directly. |
| `waiting-line-lost-captions-off` | Keep and flush `deferredMajorCue` when captions go off with voice on | PASS | `ts/narrator.ts:389-398` saves `deferredMajorCue` before `stop()`, restores it, and calls `_flushDeferredMajorCue()` only when `enabled && isSilentCaptionActive`. `tests/liveCaptions.test.ts` verifies spoken once with voice on (including toggling captions on/off + 60 s advance), and dropped with voice off or after `resetTrip()`/`stop()`. Live smoke on `brinicle` (`1280×800`) had 0 console/page errors. |

## Wrong

### `app-above-phone-bar` — End card `<dialog>` covers the bottom bar strip (and shortcuts popover shadow bleeds into it)

- **What a player sees:** On a sideways phone (`844×390`) in light mode with a 36 px bottom system bar, opening the end card (`<dialog class="overlay complete-overlay">`) turns the white bottom system bar strip dark because the top-layer `<dialog>` backdrop covers the full `390 px` height instead of stopping above `--sys-bar`. Opening the Expedition Shortcuts popover (`popover`) casts a faint gray `box-shadow` into the white strip (82 colors counted in the strip instead of 1 plain color).
- **Pictures:**
  - `app-bar-end-card-landscape-light.jpg` (`844×390`, light mode, bar 36 px, end card open: strip is dark instead of white)
  - `app-bar-shortcuts-landscape-light.jpg` (`844×390`, light mode, bar 36 px, shortcuts popover open: drop shadow bleeds into white strip)
- **Comes from:** `app-above-phone-bar` (`72d6116`)
- **How to see it:** Set light mode and CDP `Emulation.setSafeAreaInsetsOverride({ insets: { top: 0, left: 0, bottom: 36, right: 0 } })` at `844×390`, open `/?episode=gannet_plunge_dive&test=true`, then open `dialog.complete-overlay` (via `showModal()`) or press `?` for Shortcuts.
- **Likely cause:** Requirement #4 of `plans/fixes/shipped/app-above-phone-bar/DESIGN.md` (*"Windows that lie above the page (`<dialog>` and `popover`: end card, settings, shortcuts) do not follow `#app`. They keep `--sys-bar` free themselves."*) was not applied in `72d6116`. Top-layer elements paint above `body::after` regardless of `z-index`: `dialog.overlay.complete-overlay` inherits `bottom: 0` (`inset: 0`) from `.overlay`, and `.shortcuts-popover` has no bottom clipping / strip margin for its `box-shadow` (or `box-shadow` reaches into `--sys-bar`).

## For the findings list

- `brine-boxes-cut-off-phone`: At `375×667` (ch 2, 2 s) and `568×320` (ch 2, 12 s), transient spotlight pills (`"Carcass Bounces on Brine!"`, `"165 PSU Density Wall"`) briefly overlap the short `OCEAN`/`BRINE` X-Ray cards because spotlight placement does not exclude brine pool X-Ray cards (pre-existing).
- `migration-water-over-card`: At `390×844` and `412×915` (90 s), the `"Phantom Seafloor Echo"` scene label overlaps the `Time` / `Belly glow` card (pre-existing).

## Only you can check

- Real Android phone in Chrome and from home screen: `/?episode=gannet_plunge_dive&test=true`, Story Panel on — note the reported `bar <N>px` height, confirm Story Panel is whole above the timeline, and verify the strip color matches light and dark system themes.
- Real voice playback audio timing for `waiting-line-lost-captions-off` (checked via unit test fake clock and headless smoke only).

Night: all good, air-coat-on-other-divers
Night: wrong, app-above-phone-bar, end card dialog covers the light-mode system bar strip and shortcuts popover shadow bleeds into it
Night: all good, brine-boxes-cut-off-phone
Night: all good, migration-water-over-card
Night: all good, waiting-line-lost-captions-off
