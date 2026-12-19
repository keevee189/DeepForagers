# Micro-Spec: Consistent Story Card Title-to-Body Spacing (`story-title-gap`)
- **Status:** Approved (2026-12-16 — spec approved)
- **Suitability:** local-ok — one-line CSS removal in `styles.css` plus a CSS source-assertion test.
- **Track:** A (UI / Routing / State)
- **Source:** User visual inspection of `.story-card` during Bull Sperm Whale dive (`2026-12-16`).

## Goal
Make the vertical gap between `.story-title` (line 2) and `.story-text` (line 3) match the `6px` gap between `.story-meta-row` (line 1) and `.story-title` (line 2).

## Background & evidence (re-checked at `8374bfb` on 2026-12-19)
- `styles.css` (`.story-meta-row`, line 2772): `margin-bottom: 6px;` produces a crisp `6px` gap between line 1 (`SHALLOW EXCURSION · NEXT CATCH 4/4`) and line 2 (`Swimming Up Closer to the Sunlit Surface!`).
- `styles.css` (`.story-title`, lines 2923–2932; the `min-height` is line 2928):
  ```css
  .story-title {
    font-family: var(--font-display);
    font-size: 1.02rem;
    font-weight: 700;
    line-height: 1.3;
    min-height: calc(1.3em * 2);
    color: var(--text);
    margin: 0 0 6px;
    letter-spacing: -0.01em;
  }
  ```
  `min-height: calc(1.3em * 2)` reserves two full lines even when the title fits on one line, leaving an empty second line (~`21px`) plus `6px` margin (~`27px` total) before `.story-text`.

## Allowed files
1. `styles.css`: in the base `.story-title` rule (not the landscape-phone `@media` rule), remove `min-height: calc(1.3em * 2);` (keep `margin: 0 0 6px;`).
2. New test file `tests/story-title-gap.test.ts`.

## Failing test first
`tests/story-title-gap.test.ts` (`node:test` + `node:assert/strict`):
- Read `styles.css` with `readFileSync` (using `repoRoot()` imported from `./helpers/repo.js`, defined in `tests/helpers/repo.ts`; do not use `process.cwd()`).
- Extract the base `.story-title { ... }` block (before any `@media` rules) and assert:
  - It does **not** contain `min-height: calc(1.3em * 2)`.
  - It retains `margin: 0 0 6px`.

Fails today: the base `.story-title` rule contains `min-height: calc(1.3em * 2);`.

## Acceptance
```bash
npm run build:tests && node --test dist-test/tests/story-title-gap.test.js
npm run typecheck && npm run build && npm test
```

## Out of scope
- The landscape-phone `.story-title` rule (`styles.css` line 8242, where `.story-text` is `display: none`) and the compact `.story-title` font-size rule at line 5709.
- `.story-text` `min-height`, `.story-meta-row`, `.story-card` padding/width, or any TypeScript files.

## Stop-and-ask triggers
- Any existing test in `npm test` (such as `tests/storyGhostPath.test.ts` or `tests/ui/smoke.ui.ts`) fails after removing `min-height: calc(1.3em * 2)`.
- Any change seems to require touching a file other than `styles.css` and `tests/story-title-gap.test.ts`.

## Review record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-19 | 550 pass, 0 fail |
| `/check-code <base-branch> plans/fixes/micro/story-title-gap` | | | Reviewed sha; verdict; deferred |
| `/check-ui plans/fixes/micro/story-title-gap <base-branch> <url>` | | | |
