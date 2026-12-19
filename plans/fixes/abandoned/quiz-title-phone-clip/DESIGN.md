# Micro-Spec: Quiz Header Title Never Hidden Under the Pills (`quiz-title-phone-clip`)
- **Status:** Abandoned (2026-12-18). Duplicate of `quiz-shuffle-voice-hygiene` F5, which was already approved. Its root cause and measurements were folded into F5, and F5's design (wrap, no ellipsis) stands. Approved earlier the same day (Vijay: *"spec approved."*) before the overlap was noticed. Abandon agreed with Vijay: *"do you want to take care of item 2"*.
- **Suitability:** local-ok — two CSS rules in `styles.css` plus a CSS source-assertion test; no TypeScript.
- **Track:** A (UI / Routing / State)
- **Source:** Claude re-check of `passport-full-rollout` at `ebe1e9e` (2026-12-18), left open as Should-Fix: the phone quiz title is clipped by the `1 / 10` pill. Vijay: *"lets record that as a micro issue if it qualifies as so"*.

## Goal
The quiz modal title never slides under the `1 / 10` · `Score` · `×` pills. On phones (≤ 560 px) it wraps to at most 2 lines, then ends in an ellipsis. On wider screens it stays on one line with an ellipsis.

## Background & evidence
- `ts/ui/quizModal.ts` (`render()` and the finish view; search `quiz-header-title`): the title is `<div class="quiz-header-title"><span class="quiz-header-emoji"> <div> .quiz-eyebrow + <h2 id="quiz-title"> </div></div>`, followed by `.quiz-header-meta`.
- `styles.css` `.quiz-header-title` (around line 9480) has `min-width: 0`, and `.quiz-header h2` (around line 9498) has `white-space: nowrap; overflow: hidden; text-overflow: ellipsis`. But the unnamed inner `<div>` is a flex item with the default `min-width: auto`, so it never shrinks. The `h2` never gets narrower than its text, its ellipsis never fires, and the text runs under `.quiz-header-meta`.
- Measured at `ebe1e9e` (Playwright, title right edge vs `.quiz-header-meta` left edge):
  - 390 px, "Bull Sperm Whale": title ends at 208, pills start at 184, so 24 px is hidden ("Bull Sperm Wha…").
  - 320 px: pills start at 114, so most of the name is hidden.
  - 1280 px: short names fit, but long fact-card titles also overlap (e.g. "Abyssal Frontier Patrollers (Sixgill Shark & Deep-Sea Squid)" ends at 898, pills start at 710).
- The proposed CSS below was injected and measured: no overlap at 390, 320 or 1280. "Bull Sperm Whale" shows in full on 2 lines at 390. Long titles clamp to 2 lines with an ellipsis on phones and 1 line on desktop. The phone header grows from 63 px to 92 px tall.

## Allowed files
1. `styles.css`:
   - Right after the `.quiz-header-title` rule, add:
     ```css
     .quiz-header-title > div {
       min-width: 0;
       flex: 1 1 auto;
     }
     ```
   - Inside a `@media (max-width: 560px)` block placed after the base `.quiz-header h2` rule, add:
     ```css
     .quiz-header h2 {
       white-space: normal;
       display: -webkit-box;
       -webkit-line-clamp: 2;
       -webkit-box-orient: vertical;
       line-height: 1.15;
     }
     ```
2. New test file `tests/quiz-title-phone-clip.test.ts`.

## Failing test first
`tests/quiz-title-phone-clip.test.ts` (`node:test` + `node:assert/strict`, `repoRoot()` from `tests/helpers/repo.ts`), reading `styles.css`:
- A `.quiz-header-title > div { … }` rule exists and contains `min-width: 0`.
- A `@media (max-width: 560px)` block contains a `.quiz-header h2 { … }` rule with `-webkit-line-clamp: 2` and `white-space: normal`.
- The base `.quiz-header h2` rule still contains `text-overflow: ellipsis`.

This fails today because neither new rule exists.

## Acceptance
```bash
npm run build:tests && node --test dist-test/tests/quiz-title-phone-clip.test.js
npm run typecheck && npm run build && npm test
```
Visible change: `/check-ui` at 390×844 and 1280×800. Open any Passport stamp, then Take/Redo Quiz. The title's right edge is left of `.quiz-header-meta`, and "Bull Sperm Whale" reads in full on phone.

## Out of scope
- `ts/ui/quizModal.ts` markup, pill sizes, the `Score` pill, and the close button.
- Shortening quiz or fact-card titles.
- Other modals that share `.gemini-style-panel`.

## Stop-and-ask triggers
- The fix seems to need a markup change, such as a class on the inner `<div>`.
- Any existing test, or `npm run test:ui`, fails after the change.
- The 560 px media query clashes with an existing `.quiz-header` phone rule.

## Review record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | |
| `/check-fixes <batch>` (or `/check-code <base-branch> plans/fixes/micro/quiz-title-phone-clip` if built by a big model) | | | Reviewed sha; verdict; deferred |
| `/check-ui` | | | Batch run if visible |
