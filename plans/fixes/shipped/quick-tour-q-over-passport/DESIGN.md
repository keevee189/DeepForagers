# Micro-Spec: `Q` does not open Quick Tour over an open Passport (`quick-tour-q-over-passport`)
- **Status:** Implemented (2026-12-21 — `/check-fixes 20261221-micro-night-1` PASS; approved 2026-12-21: "Spec approved"). Archived 2026-12-21, Vijay: "verified, archive the batch"
- **Suitability:** local-ok — one guard line plus one test
- **Track:** A (UI / Routing / State)
- **Source:** `plans/features/shipped/quick-tour/DESIGN.md` `/check-code` 2026-12-20 (Should-Fix #1); split out of `quick-tour-overlay-guards` 2026-12-21

## Goal
Pressing `Q` while the Passport is open does nothing.

## Budget
| Item | Value |
| :--- | :--- |
| Goals | 1 |
| Files | `ts/ui/passportModal.ts`, `tests/passportStore.test.ts` |
| Read | `ts/ui/passportModal.ts:128-157`; `tests/passportStore.test.ts:1-15, 100-125`; `ts/ui/passportWiring.ts:316-340` |
| Write | ~18 lines |
| New test doubles | 0 |
| Open decisions | 0 |

## Background & evidence (checked 2026-12-21 at `2325ea7`)
- `PassportModalController.handleKeyDown` (`ts/ui/passportModal.ts:132`) returns `false` for `q`, so `ts/app/keyboard.ts` goes on to open Quick Tour on top, both on the Atlas (`:100`) and in a live expedition (`:187`).
- Returning `true` there stops both paths, because `passportWiring.handleGlobalKey` passes it on and `keyboard.ts` returns early. No change to `keyboard.ts` is needed.
- An open Quiz already swallows every key (`ts/ui/passportWiring.ts:319`).

## Allowed files
- `ts/ui/passportModal.ts`
- `tests/passportStore.test.ts`

## Failing test first
Append one test to `tests/passportStore.test.ts`, adding `PassportModalController` to the existing `passportModal.js` import. Build the object without the constructor (it needs a browser):
`const modal = Object.create(PassportModalController.prototype) as PassportModalController;`
`Object.assign(modal, { root: { classList: { contains: () => !open } }, activeTab: 'stickers' });`
Assert `handleKeyDown` returns:
- open, `q` → `true`; open, `Q` → `true` (both fail today);
- open, `q` with `ctrlKey: true` → `false`; closed, `q` → `false`.

Then, in `handleKeyDown` after the `Escape` block, return `true` for `q` (any case) with no Ctrl, Meta or Alt.

## Acceptance
- `npm run test:one -- dist-test/tests/passportStore.test.js`
- `npm run typecheck && npm test` (`npm run build` is denied to the local agent; `/check-fixes` runs it on the batch tip)

## Out of scope
- Other hotkeys pressed over the Passport; `ts/app/keyboard.ts`; the first-load auto-open timer (`quick-tour-overlay-guards`).

## Stop-and-ask triggers
- The fix seems to need `ts/app/keyboard.ts` or `ts/ui/passportWiring.ts`.
- The same test fails with the same error on 3 runs: stop, write `## Builder notes`, hand back.

## Review record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS (581 pass, 0 fail) | 2026-12-21 | Row restored from the saved patch; build run by check-fixes |
| `/check-fixes 20261221-micro-night-1` | PASS | 2026-12-21 | Reviewed 288035c; test fails without the guard; deferred: none |
| `/check-ui` | PASS | 2026-12-21 | Passport open: `q` and `Q` open no tour on the Atlas (1280×800, 390×844), `q` none in brinicle (1280×800); Passport closed: `q` opens it. Own server :8124; reviewer had read the diff |
