# Micro-Spec: Skip autoplay unlock on first-click mute (`autoplay-unlock-skip-mute-click`)
- **Status:** Exploring
- **Suitability:** local-ok
- **Track:** A (UI / Routing / State)
- **Source:** `plans/features/expressive-routes/DESIGN.md` `/check-code 2026-12-20`

## Goal
Prevent the global `pointerdown` autoplay-unlock listener from briefly unlocking audio/resuming narration when the user's very first interaction is clicking `#btn-sound` or `#btn-narrator` to mute.

## Background & evidence
- `ts/app/bindings.ts:582-584` (`bindAppEvents`): the `window` `pointerdown` listener calls `host.unlockAutoplayIfArmed()` unconditionally before the subsequent `click` event disables audio or narration.
- Repro: open a fresh link with `?audio=1&commentary=1` in an autoplay-blocked browser, then click `#btn-sound` or `#btn-narrator` as the first action; `pointerdown` unlocks audio and calls `narrator.resumeInterrupted()` immediately before `click` mutes it.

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
