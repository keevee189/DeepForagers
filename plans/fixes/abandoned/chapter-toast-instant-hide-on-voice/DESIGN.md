# Micro-Spec: Hide `#chapter-toast` immediately when voice starts (`chapter-toast-instant-hide-on-voice`)
- **Status:** Abandoned — 2026-12-24, Vijay: *"Rest you can "let them go""*. It shows for a quarter of a second only.
- **Suitability:** local-ok — one-line CSS rule plus one static CSS assertion
- **Track:** A (UI / Routing / State)
- **Source:** `/check-feature plans/features/shipped/story-panel-toggle` (2026-12-21, Should-Fix #2)
- **Player impact:** looks wrong · unusual steps · clears itself · some players

## Goal
Hide `#chapter-toast` immediately (no 240 ms fade) when Kame voice activates with Story Panel off.

## Budget
| Item | Value |
| :--- | :--- |
| Goals | 1 |
| Files | `styles/08-voice-landscape.css`, `tests/story-panel-toggle.test.ts` |
| Read | `styles/08-voice-landscape.css:952-995, 1325-1361`; `tests/story-panel-toggle.test.ts:1-20, 112-139` |
| Write | ~15 lines |
| New test doubles | 0 |
| Open decisions | 0 |

## Background & evidence
`.chapter-toast` (`styles/08-voice-landscape.css:975`) defines `transition: opacity 0.24s ease, transform 0.24s ease, visibility 0.24s ease;`. When voice starts with Story Panel off, `#app.story-panel-off:has(.story-card.is-voice-active) .chapter-toast` (`styles/08-voice-landscape.css:1338-1342`) sets `opacity: 0; visibility: hidden; pointer-events: none;`, leaving a 240 ms fade during which gold toast text peeks behind the white `"Tap Kame or press Esc to stop"` bubble on portrait phones (`390×844`).

Add `transition: none;` inside `#app.story-panel-off:has(.story-card.is-voice-active) .chapter-toast`.

## Allowed files
- `styles/08-voice-landscape.css`
- `tests/story-panel-toggle.test.ts`

## Failing test first
In `tests/story-panel-toggle.test.ts`, add an `it(...)` that reads `styles/08-voice-landscape.css` via `fs.readFileSync` and asserts the `#app.story-panel-off:has(.story-card.is-voice-active) .chapter-toast` rule block includes `transition: none;`. Run it on the current CSS and confirm it fails.

## Acceptance
- `npm run test:one -- dist-test/tests/story-panel-toggle.test.js`
- `npm run typecheck && npm test` (`npm run build` is denied to the local agent; `/check-fixes` runs it on the batch tip)

## Out of scope
- `ts/ui/controllers/hud.ts`, `ts/voiceDock.ts`, and landscape-phone `.chapter-toast` rules.

## Stop-and-ask triggers
- Selector `#app.story-panel-off:has(.story-card.is-voice-active) .chapter-toast` is not found in `styles/08-voice-landscape.css`.
- The same test fails with the same error on 3 runs: stop, write `## Builder notes`, hand back.

## Review record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | |
| `/check-fixes <batch>` | | | |
| `/check-ui` | | | Batch run (`390×844`, jump chapter then `Shift+K`) |
