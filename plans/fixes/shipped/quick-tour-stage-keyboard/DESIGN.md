# Micro-Spec: Quick Tour video pauses from the keyboard (`quick-tour-stage-keyboard`)
- **Status:** Implemented (2026-12-21 — `/check-fixes 20261221-micro-night-1` PASS; approved 2026-12-21: "Spec approved"). Archived 2026-12-21, Vijay: "verified, archive the batch"
- **Suitability:** local-ok — three attributes, one key listener, one test
- **Track:** A (UI / Routing / State)
- **Source:** `plans/features/shipped/quick-tour/DESIGN.md` `/check-code` 2026-12-20 (Should-Fix #3); split out of `quick-tour-a11y-focus-trap` 2026-12-21

## Goal
`#quick-tour-stage` can be focused with Tab, then paused or resumed with `Enter` or `Space`.

## Budget
| Item | Value |
| :--- | :--- |
| Goals | 1 |
| Files | `index.html`, `ts/ui/quickTourModal.ts`, `tests/quick-tour.test.ts` |
| Read | `index.html:1220-1240`; `ts/ui/quickTourModal.ts:466-495`; `tests/quick-tour.test.ts:1-20, 165-214`; `tests/helpers/repo.ts` |
| Write | ~20 lines |
| New test doubles | 0 |
| Open decisions | 0 |

## Background & evidence (checked 2026-12-21 at `2325ea7`)
- `index.html:1222`: `<div class="quick-tour-stage" id="quick-tour-stage">` has no `role`, `tabindex` or `aria-label`.
- `ts/ui/quickTourModal.ts`, `stage?.addEventListener('click', …)`: pause/resume (and replay of the last slide) works by click only.

## Allowed files
- `index.html`
- `ts/ui/quickTourModal.ts`
- `tests/quick-tour.test.ts`

## Failing test first
Append one test to `tests/quick-tour.test.ts` (add `scanSources` to the existing `./helpers/repo.js` import):
- the opening tag with `id="quick-tour-stage"` in `index.html` has `role="button"`, `tabindex="0"` and `aria-label="Pause or resume tour video"`;
- `scanSources('ts/ui', "stage?.addEventListener('keydown'").length` is `1`.

Then add the three attributes, plus a `keydown` listener right after the `click` listener: ignore keys other than `Enter` and `' '`; call `e.preventDefault()`; if `!e.repeat`, call `stage.click()`. Do not duplicate the click logic.

## Acceptance
- `npm run test:one -- dist-test/tests/quick-tour.test.js`
- `npm run typecheck && npm test` (`npm run build` is denied to the local agent; `/check-fixes` runs it on the batch tip)

## Out of scope
- Keeping Tab inside the modal (`quick-tour-a11y-focus-trap`), CSS, the click handler itself, a label that changes with state.

## Stop-and-ask triggers
- Another existing test fails because of the new attributes.
- The same test fails with the same error on 3 runs: stop, write `## Builder notes`, hand back.

## Review record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS (582 pass, 0 fail) | 2026-12-21 | Row restored from the saved patch; build run by check-fixes |
| `/check-fixes 20261221-micro-night-1` | PASS (check-fixes fixed: visible focus ring, 5 CSS lines + test) | 2026-12-21 | Reviewed 6304fa1, fix 932687c; test fails without the attributes, the listener or the ring; deferred: none |
| `/check-ui` | PASS | 2026-12-21 | Tab reaches the video; `Space`, `Enter` and click each toggle once, a held key toggles once, last slide replays; ring was 1 px and near-black, now 3 px on all sides (1280×800, 390×844). Own server :8124; reviewer had read the diff |
