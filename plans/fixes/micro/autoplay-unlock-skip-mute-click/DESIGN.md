# Micro-Spec: Skip autoplay unlock on first-click mute (`autoplay-unlock-skip-mute-click`)
- **Status:** Needs decision — re-checked 2026-12-21: cannot be reproduced as written (see below); recommend abandoning.
- **Suitability:** needs bigger model until the decision is made
- **Track:** A (UI / Routing / State)
- **Source:** `plans/features/expressive-routes/DESIGN.md` `/check-code 2026-12-20`
- **Player impact:** no visible effect · using a feature · clears itself · everyone

## Goal
Prevent the global `pointerdown` autoplay-unlock listener from briefly unlocking audio/resuming narration when the user's very first interaction is clicking `#btn-sound` or `#btn-narrator` to mute.

## Background & evidence
- `ts/app/bindings.ts:582-584` (`bindAppEvents`): the `window` `pointerdown` listener calls `host.unlockAutoplayIfArmed()` unconditionally before the subsequent `click` event disables audio or narration.
- Repro: open a fresh link with `?audio=1&commentary=1` in an autoplay-blocked browser, then click `#btn-sound` or `#btn-narrator` as the first action; `pointerdown` unlocks audio and calls `narrator.resumeInterrupted()` immediately before `click` mutes it.

## Re-check 2026-12-21 (at `2325ea7`, by reading the code)
- `#btn-sound` and `#btn-narrator` exist only inside `#settings-popover` (`index.html:203-236`), so neither can be the first interaction.
- Settings opens by a tap on `#btn-settings` (`popovertarget`) or the `,` key (`ts/app/keyboard.ts:346`). The `pointerdown` and `keydown` listeners (`ts/app/bindings.ts:536-543`) already unlock audio on that step, so guarding the mute buttons would change nothing.
- A real fix would have to keep audio locked while Settings is being opened. That is a product choice, not a micro fix.

## Allowed files
- `ts/app/bindings.ts`
- `tests/routing.test.ts` (or a small targeted helper test if extracted)

## Failing test first
Add a guard test verifying that a `pointerdown` whose target is inside `#btn-sound` or `#btn-narrator` does not trigger `unlockAutoplayIfArmed()`.

## Acceptance
- Run the targeted test with `npm run build:tests && node --test dist-test/tests/<file>.test.js`.
- Run `npm run typecheck && npm test` (all green).

## Out of scope
- Do not alter `unlockAutoplayIfArmed` behavior for clicks on the canvas, pill, or other controls.

## Stop-and-ask triggers
- Guarding `pointerdown` breaks clicking `#autoplay-unlock-pill` or resuming narration after a normal tap.

## Review record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | |
| `/check-fixes <batch>` | | | Reviewed sha; verdict; deferred |
| `/check-ui` | | | Batch run if visible |
