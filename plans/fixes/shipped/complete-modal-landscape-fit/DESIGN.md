# Micro-Spec: Expedition Complete modal fits landscape phones and covers full viewport (`complete-modal-landscape-fit`)
- **Status:** Implemented
- **Suitability:** needs bigger model — touches 4 files (HTML, TS, CSS, test) and needs a live visual check in landscape phone viewports
- **Track:** B (Visual)
- **Source:** Vijay's landscape phone check, 2026-12-25
- **Player impact:** blocked · using a feature · stays · some players

![Expedition Complete modal clipped at top and bottom on a landscape phone, with an un-dimmed strip above it](shots/complete-modal-landscape-fit-landscape.jpg)
*landscape phone · Black Smokers & Yeti Crabs completion · modal open at episode end · `86ba152` · 2026-12-25*

## Goal
Make the Expedition Complete modal cover the full viewport cleanly (dismissible via `×`, backdrop click, or `Esc`) and fit landscape phones (`844×390`, `568×320`) without clipping the Quiz or Passport buttons.

## Background & evidence
- `styles/04-story-dock-modals.css` (`.overlay.complete-overlay`, ~L822–846): sets `top: 72px; z-index: 18; padding: 0;` instead of inheriting `.overlay`'s full-viewport `inset: 0; z-index: 50;`, leaving an un-dimmed top strip and only `318 px` (`844×390`) / `248 px` (`568×320`) for `.complete-card` with no landscape override or overflow fallback. On long-summary episodes like `mantis_shrimp_strike`, the Quiz and Passport buttons clip completely off-screen.
- `index.html` (`#complete-overlay`, ~L949): `<div class="welcome-eyebrow">EXPEDITION COMPLETE</div>` duplicates the modal's purpose.
- `ts/app/completeModal.ts` (`showCompleteModal`, ~L37): sets `` `${meta.title} — Episode Complete!` ``, adding redundant words that wrap long episode titles onto two lines.

## Fix design
1. Remove `<div class="welcome-eyebrow">EXPEDITION COMPLETE</div>` from `index.html`.
2. Set `host.dom.completeTitle.textContent = meta.title;` in `ts/app/completeModal.ts` (drop `— Episode Complete!`).
3. In `styles/04-story-dock-modals.css`, let `.overlay.complete-overlay` cover the full viewport (`top: 0; z-index: 50; padding: 20px;`) so it dims the whole screen including `.top-bar`, `#chapter-circle`, and Kame (`×`, backdrop click, and `Esc` dismiss it).
4. In `styles/04-story-dock-modals.css`, add `@media (orientation: landscape) and (max-height: 500px)` rules for `.overlay.complete-overlay` (`padding: 10px 16px;`) and `.complete-card` (`max-width: min(640px, calc(100vw - 32px)); max-height: 100%; overflow-y: auto;` plus compact vertical padding/fonts/margins on `.complete-card`, `.welcome-hero`, `h2`, `.welcome-desc`, `.summary-stats`, `.sum-stat`) so even `mantis_shrimp_strike` fits without scrolling at `844×390` and scrolls cleanly without clipping at `568×320`.

## Allowed files
- `index.html`
- `ts/app/completeModal.ts`
- `styles/04-story-dock-modals.css`
- `tests/complete-modal.test.ts` (new topic test)

## Failing test first
Create `tests/complete-modal.test.ts` asserting:
- `index.html` `#complete-overlay` has no `EXPEDITION COMPLETE` eyebrow.
- `ts/app/completeModal.ts` sets `host.dom.completeTitle.textContent = meta.title` without `— Episode Complete!`.
- `styles/04-story-dock-modals.css` gives `.overlay.complete-overlay` full-viewport `top: 0` (no `top: 72px`) and a landscape `(orientation: landscape) and (max-height: 500px)` `.complete-card` rule with `max-height: 100%` and `overflow-y: auto`.

## Must-run tests
- `npm run test:one -- dist-test/tests/complete-modal.test.js`
- `npm run typecheck && npm run build && npm test`
- Live browser check at `844×390` and `568×320` on `mantis_shrimp_strike` (worst-case 5-line hook) and `whalefall`, plus `1280×800` and `390×844` on a Hero Diver dive (`whale`): verify full-viewport backdrop, all four corners and Quiz/Passport buttons visible/clickable, and `×` / backdrop / `Esc` dismiss cleanly.

## Acceptance
- `npm run test:one -- dist-test/tests/complete-modal.test.js`
- `npm run typecheck && npm test`

## Out of scope
- `styles/08-voice-landscape.css` (near its 1600-line cap), Hero Diver completion copy, and quiz/passport modal layouts.

## Stop-and-ask triggers
- If `styles/04-story-dock-modals.css` hits a file-size cap.
- If any existing UI test expects `.top-bar` to be clickable while `#complete-overlay` is open.

## Review record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-27 | 844 of 844, and the whole browser suite, 64 of 64, at `0190457` |
| `/check-code 20261227 plans/fixes/micro/complete-modal-landscape-fit` | PASS | 2026-12-27 | one check of the whole run by Claude (Opus 5.6), at `0190457`, report: `plans/code_reviews/20261227-bugs-1_bug_check/report.md`; listed: F3 (`plans/fixes/findings/20261227-bugs-1-check`) |
| `/check-ui` | PASS | 2026-12-27 | one check of the whole run by Claude (Opus 5.6), at `0190457`, report: `plans/code_reviews/20261227-bugs-1_bug_check/report.md` |

## Decision log
- 2026-12-25 · Drafted from Vijay's landscape phone bug check: drop redundant `EXPEDITION COMPLETE` eyebrow and `— Episode Complete!` title suffix, cover the entire viewport (`top: 0; z-index: 50;`, dismiss via `×`/backdrop/`Esc`), and compact `.complete-card` in landscape with `max-height: 100%; overflow-y: auto` safety net · Vijay: *"we can remove episode complete from the title"*, *"we can trake that too. it is obvious that the episode is over :)"*, *"i also think we an hide the entire panel including the top hud. Usrers can X out of it."*, *"i mean the entire viewport. sorry."*
- 2026-12-25 · Spec approved · Full-viewport backdrop avoids inconsistent partial-HUD clickability; both text removals kept permanently · Vijay: *"sure. write it out. and also we should take out those texts for good. they are both useless and obvious info that only add to the clutter. so keep those text deletes :)"*
- 2026-12-27 · Archived · bug run `20261227-bugs-1` · fixed by Antigravity, checked by Claude · Vijay: `/bug-run --merge`
