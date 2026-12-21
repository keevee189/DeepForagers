# Micro-Spec: Route comments say 6 flags, not 5 (`expressive-routes-6flag-comments`)
- **Status:** Implemented (2026-12-21 — `/check-fixes 20261221-micro-night-1` PASS; approved 2026-12-21: "Spec approved"). Archived 2026-12-21, Vijay: "verified, archive the batch"
- **Suitability:** local-ok — three comment edits plus one scan test
- **Track:** A (UI / Routing / State)
- **Source:** `plans/features/shipped/expressive-routes/DESIGN.md` `/check-code 2026-12-20`

## Goal
Make the three stale route comments name all 6 live flags (`chapter`, `xray`, `hud`, `commentary`, `audio`, `speed`).

## Budget
| Item | Value |
| :--- | :--- |
| Goals | 1 |
| Files | `ts/routing.ts`, `ts/app/routing.ts`, `tests/routing.test.ts` |
| Read | `ts/routing.ts:230-272`; `ts/app/routing.ts:294-300`; `tests/routing.test.ts:1-20, 300-316`; `tests/helpers/repo.ts` |
| Write | ~12 lines |
| New test doubles | 0 |
| Open decisions | 0 |

## Background & evidence (line numbers checked 2026-12-21 at `2325ea7`)
- `ts/routing.ts:235` (`serializeAppRoute` comment): `all 5 flags are emitted` → `all 6 flags are emitted`.
- `ts/routing.ts:268` (`isSameRouteExperience` comment): the list `` `commentary`, and `audio` flags `` omits speed → `` `commentary`, `audio`, and `speed` flags ``.
- `ts/app/routing.ts:297` (`buildShareEpisodeUrl` comment): `with all 5 live flags explicit` → `with all 6 live flags explicit`.

## Allowed files
- `ts/routing.ts`
- `ts/app/routing.ts`
- `tests/routing.test.ts`

## Failing test first
Append one test to `tests/routing.test.ts`, importing `scanSources` from `./helpers/repo.js`:
- `scanSources('ts', /all 5 (live )?flags/)` deep-equals `[]` (today: 2 hits);
- ``scanSources('ts', '`audio`, and `speed` flags').length`` is `1` (today: 0).

## Acceptance
- `npm run test:one -- dist-test/tests/routing.test.js`
- `npm run typecheck && npm test` (`npm run build` is denied to the local agent; `/check-fixes` runs it on the batch tip)

## Out of scope
- Any code change: only comment text changes under `ts/`.
- "all 5" elsewhere (gill slits in quizzes and fact cards).

## Stop-and-ask triggers
- A logic change looks necessary.
- The same test fails with the same error on 3 runs: stop, write `## Builder notes`, hand back.

## Review record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS (579 pass, 0 fail) | 2026-12-21 | |
| `/check-fixes 20261221-micro-night-1` | PASS | 2026-12-21 | Reviewed 1a29525; both scan tests fail with the old comments; deferred: none |
| `/check-ui` | N/A — nothing shipped changed | 2026-12-21 | |
