# Micro-Spec: Cancelable Quick Tour auto-open (`quick-tour-overlay-guards`)
- **Status:** Abandoned — 2026-12-24, Vijay: *"Rest you can "let them go""*. It needs another panel opened within the first half second of a first visit.
- **Suitability:** needs bigger model — a controller timer test needs a DOM mock with no shared helper in `tests/helpers/` yet
- **Track:** A (UI / Routing / State)
- **Source:** `plans/features/shipped/quick-tour/DESIGN.md` `/check-code` 2026-12-20 (Should-Fix #2). The `Q` half (#1) moved to `quick-tour-q-over-passport` on 2026-12-21; an open Quiz already swallows `Q`
- **Player impact:** looks wrong · unusual steps · stays · everyone

## Goal
Prevent Quick Tour from auto-opening over a landing overlay that was opened during the 450 ms first-load delay.

## Background & evidence
- `ts/ui/quickTourModal.ts:536-550` — `scheduleAutoOpen` does not store/cancel its `setTimeout` ID on `open()` / `close()`, and the `canAutoOpen` callback in `ts/app.ts:626` does not guard against Field Guide, Passport, or Shortcuts opened within the first `450 ms`.

## Allowed files
- `ts/ui/quickTourModal.ts`
- `ts/app.ts`
- `tests/quick-tour.test.ts`

## Failing test first
Add assertions verifying `scheduleAutoOpen` cancels cleanly when `open()` or `close()` runs before the delay fires.
