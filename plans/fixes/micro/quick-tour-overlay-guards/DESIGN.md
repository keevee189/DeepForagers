# Micro-Spec: Quick Tour Overlay Guards & Cancelable Auto-Open (`quick-tour-overlay-guards`)
- **Status:** Exploring
- **Suitability:** local-ok — small localized guard changes in keyboard and auto-open scheduling
- **Track:** A (UI / Routing / State)
- **Source:** `plans/features/shipped/quick-tour/DESIGN.md` `/check-code` 2026-12-20 (Should-Fix #1 & #2)

## Goal
Prevent Quick Tour from opening on top of open Passport/Quiz modals via `Q` or over landing overlays opened during the 450 ms first-load auto-open delay.

## Background & evidence
- `ts/app/keyboard.ts:331-338` — live-expedition `Q` shortcut checks Guide/Gemini/Complete modals but does not check open Passport/Quiz overlays (`#passport-modal` / `#quiz-modal`).
- `ts/ui/quickTourModal.ts:510-523` — `scheduleAutoOpen` does not store/cancel its `setTimeout` ID on `open()` / `close()`, and `canAutoOpen()` in `ts/app.ts:633` does not guard against Field Guide, Passport, or Shortcuts opened within the first `450 ms`.

## Allowed files
- `ts/app/keyboard.ts`
- `ts/ui/quickTourModal.ts`
- `ts/app.ts`
- `tests/quick-tour.test.ts`

## Failing test first
Add assertions verifying `Q` does not open Quick Tour when Passport/Quiz is open, and `scheduleAutoOpen` cancels cleanly when `open()` or `close()` runs before the delay fires.
