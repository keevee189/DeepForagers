# Micro-Spec: Sync Episode Preview & Template for Shrinking HUD Panels (`hud-panels-preview-template-sync`)
- **Status:** Implemented (2026-12-24), built and reviewed in [`quick-fixes-20261224`](../quick-fixes-20261224/DESIGN.md)
- **Suitability:** local-ok — doc/template notes only
- **Track:** Test-only
- **Source:** `plans/features/shipped/hud-shrink-panels/DESIGN.md` `/check-code 2026-12-21`
- **Player impact:** not a bug
- **Attached to:** `quick-fixes-20261224`

## Goal
Add brief big/shrunk HUD panel notes to `plans/episodes/preview-base.html`, `plans/episodes/DESIGN_TEMPLATE.md`, and `AGENTS.md` (keeping `AGENTS.md ≤ 12,000 B`).

## Budget (required for local-ok)
| Item | Value |
| :--- | :--- |
| Goals | 1 |
| Files | `plans/episodes/preview-base.html`, `plans/episodes/DESIGN_TEMPLATE.md`, `AGENTS.md` |
| Read | `AGENTS.md:1-60`; `plans/episodes/DESIGN_TEMPLATE.md` §11; `plans/episodes/preview-base.html` HUD section |
| Write | ~15 lines |
| New test doubles | 0 |
| Open decisions | 0 |

## Background & evidence
`plans/features/shipped/hud-shrink-panels/DESIGN.md` §2.8 listed `AGENTS.md`, `plans/episodes/DESIGN_TEMPLATE.md`, and `plans/episodes/preview-base.html` under the Living Directory Rule / files touched, but only `rules/standards/canvas-callouts-spec.md`, `rules/standards/episode-platform-and-ux-spec.md`, `REQUIREMENTS.md`, and `README.md` were updated in `35a41a3`.

## Allowed files
- `plans/episodes/preview-base.html`
- `plans/episodes/DESIGN_TEMPLATE.md`
- `AGENTS.md`

## Failing test first
Docs-only update; verify `tests/standards-sync.test.ts` stays green and `AGENTS.md` remains `≤ 12,000` bytes.

## Acceptance
- `npm run test:one -- dist-test/tests/standards-sync.test.js`
- `npm run typecheck && npm test`

## Out of scope
Do not modify `rules/standards/*.md` or production code.

## Stop-and-ask triggers
If adding the note pushes `AGENTS.md` past `12,000` bytes, stop and report in `## Builder notes`.

## Review record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-24 | 680 of 680, as part of [`quick-fixes-20261224`](../quick-fixes-20261224/DESIGN.md) |
| `/check-code 20261223` | PASS | 2026-12-24 | As part of [`quick-fixes-20261224`](../quick-fixes-20261224/DESIGN.md): reviewed 46c1fd8, fixes verified at 54fe401 |
| `/check-ui plans/fixes/quick-fixes-20261224 20261223 http://localhost:8124` | PASS | 2026-12-24 | As part of [`quick-fixes-20261224`](../quick-fixes-20261224/DESIGN.md): reviewed 46c1fd8, fixes verified at 0cd5a8c |
