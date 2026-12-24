# Micro-Spec: Live Captions edge-case unit tests (`live-captions-edge-unit-tests`)
- **Status:** Abandoned — 2026-12-24, Vijay: *"Rest you can "let them go""*. Extra tests only; `quick-fixes-20261224` rewrites the captions and brings its own.
- **Suitability:** local-ok — test-only, 1 file, ~45 lines
- **Track:** Test-only
- **Source:** `plans/features/shipped/live-captions/DESIGN.md` `/check-code 2026-12-22` (Should-Fix #3)
- **Player impact:** not a bug

## Goal
Cover the 3 remaining untested edge-case branches in `tests/liveCaptions.test.ts`.

## Budget (required for local-ok)
| Item | Value |
| :--- | :--- |
| Goals | 1 |
| Files | `tests/liveCaptions.test.ts` |
| Read | `tests/liveCaptions.test.ts:150-330`; `ts/narrator.ts:375-425, 495-545` |
| Write | ~45 lines |
| New test doubles | 0 |
| Open decisions | 0 |

## Background & evidence
`/check-code 2026-12-22` noted 3 minor untested branches in `tests/liveCaptions.test.ts`:
1. `DocumentaryNarrator.suspend('pause')` when remaining silent caption time is `<= 0.15 s` saves no `pendingResume`.
2. `DocumentaryNarrator.speak(..., { deferIfBusy: true })` while a silent caption is active queues the deferred major cue and flushes it when the silent timer expires.
3. `HudController` leaves `#story-text` untouched when `is-voice-active` (`kameTalkActive`) is set (or pair with `live-captions-voice-exit-sync` if already merged).

## Allowed files
- `tests/liveCaptions.test.ts`

## Failing test first
Add the 3 unit tests directly in `tests/liveCaptions.test.ts` (characterization tests — no production code changes required).

## Acceptance
- `npm run typecheck && npm test` passes.

## Out of scope
- Do not modify production files.

## Stop-and-ask triggers
- If any of the 3 branches behaves differently than documented in `plans/features/shipped/live-captions/DESIGN.md`.

## Review record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | |
| `/check-fixes <batch>` (or `/check-code <base-branch> plans/fixes/micro/live-captions-edge-unit-tests` if built by a big model) | | | Reviewed sha; verdict; deferred |
| `/check-ui` | | | `N/A — nothing shipped changed` |
