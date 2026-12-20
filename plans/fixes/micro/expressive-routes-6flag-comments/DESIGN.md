# Micro-Spec: Update stale 5-flag route comments to 6 flags (`expressive-routes-6flag-comments`)
- **Status:** Exploring
- **Suitability:** local-ok
- **Track:** A (UI / Routing / State)
- **Source:** `plans/features/expressive-routes/DESIGN.md` `/check-code 2026-12-20`

## Goal
Update stale JSDoc comments that still say `"all 5 flags"` or omit `speed` to reflect all 6 expressive route flags (`chapter`, `xray`, `hud`, `commentary`, `audio`, `speed`).

## Background & evidence
- `ts/routing.ts:235` (`serializeAppRoute` JSDoc): says `"all 5 flags are emitted explicitly"`.
- `ts/routing.ts:268` (`isSameRouteExperience` JSDoc): lists `guideTab`, `xray`, `chapter`, `hud`, `commentary`, and `audio`, omitting `speed`.
- `ts/app/routing.ts:297` (`buildShareEpisodeUrl` JSDoc): says `"with all 5 live flags explicit"`.

## Allowed files
- `ts/routing.ts`
- `ts/app/routing.ts`

## Failing test first
No runtime behavior changes; verify via source scan or comment inspection plus `npm run typecheck && npm test`.

## Acceptance
- `npm run typecheck && npm test` (no `npm run build`).
- Zero remaining `"all 5"` flag references in `ts/routing.ts` or `ts/app/routing.ts`.

## Out of scope
- Do not change route parsing, serialization, or tests.

## Stop-and-ask triggers
- Any logic change appears necessary.

## Review record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | |
| `/check-fixes <batch>` | | | Reviewed sha; verdict; deferred |
| `/check-ui` | | | `N/A — nothing shipped changed` (comments only) |
