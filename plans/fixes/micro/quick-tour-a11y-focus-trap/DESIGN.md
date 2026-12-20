# Micro-Spec: Quick Tour Stage Keyboard Pause & Modal Focus Trap (`quick-tour-a11y-focus-trap`)
- **Status:** Exploring
- **Suitability:** local-ok — localized accessibility attributes and Tab trap inside Quick Tour modal
- **Track:** A (UI / Routing / State)
- **Source:** `plans/features/shipped/quick-tour/DESIGN.md` `/check-code` 2026-12-20 (Should-Fix #3 & #4)

## Goal
Add keyboard activation for click-to-pause on `#quick-tour-stage` and trap `Tab` / `Shift+Tab` focus inside `#quick-tour-modal` while open.

## Background & evidence
- `ts/ui/quickTourModal.ts:458-470` / `index.html:1215` — `#quick-tour-stage` toggles pause/resume (and replays Slide 6 after end) on click, but lacks `role="button"`, `tabindex="0"`, dynamic `aria-label`, and `Space`/`Enter` key handling.
- `ts/ui/quickTourModal.ts:412-446` — tabbing past the final footer button moves focus behind the modal backdrop onto hidden Atlas/app controls (unlike `cycleReelPromptFocus`).

## Allowed files
- `index.html`
- `ts/ui/quickTourModal.ts`
- `tests/quick-tour.test.ts`

## Failing test first
Assert `#quick-tour-stage` exposes `role="button"` and `tabindex="0"` in `index.html`, and verify keyboard activation / focus cycling stays inside `#quick-tour-modal`.
