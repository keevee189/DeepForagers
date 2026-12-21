# Micro-Spec: Fix Rare Episode Compact Globe `268×44` Width (`hud-panels-episode-globe-width`)
- **Status:** Exploring
- **Suitability:** local-ok — one CSS property + contract assertion
- **Track:** A (UI / Routing / State)
- **Source:** `plans/features/shipped/hud-shrink-panels/DESIGN.md` `/check-ui 2026-12-21`

## Goal
Ensure `#app.is-rare-episode.globe-compact .expedition-globe-card` collapses to `44 × 44 px` (not `268 × 44 px`) even when `.mission-card` remains open.

## Budget (required for local-ok)
| Item | Value |
| :--- | :--- |
| Goals | 1 |
| Files | `styles/03-hud-globe.css`, `tests/ui/hudPanelsContract.ts` |
| Read | `styles/03-hud-globe.css:1025-1065`; `tests/ui/hudPanelsContract.ts:95-145` |
| Write | ~10 lines |
| New test doubles | 0 |
| Open decisions | 0 |

## Background & evidence
During `/check-ui` on `35a41a3` (`1280×800`), when `#app` had `is-rare-episode globe-compact` while Mission remained open (no `mission-compact`), `#expedition-globe-card` stayed `268 × 44 px` with `#btn-expand-globe` stretched around the centered `📍` pin on `sailfish_invisible_sword`, `iguana_cold_dive`, `gannet_plunge_dive`, and `octopus_long_watch` instead of collapsing to `44 × 44 px`.

## Allowed files
- `styles/03-hud-globe.css`
- `tests/ui/hudPanelsContract.ts`

## Failing test first
In `tests/ui/hudPanelsContract.ts`, assert that `#expedition-globe-card`'s `boundingBox().width` is `<= 46` (after transition settle) when `mission` is open and `globe` is shrunk.

## Acceptance
- `npm run test:ui` (or note if Playwright requires host)
- `npm run typecheck && npm test`

## Out of scope
Do not alter `#app.is-rare-episode .expedition-globe-card` when open or touch non-episode layouts.

## Stop-and-ask triggers
If `width: 44px;` on `#app.is-rare-episode.globe-compact .expedition-globe-card` is overridden by another rule or breaks open transitions, stop and record in `## Builder notes`.

## Review record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | |
| `/check-fixes <batch>` | | | |
| `/check-ui` | | | |
