# Micro-Spec: Real-speed badge source scan uses the shared scan helper (`real-speed-badge-test-scan-helper`)
- **Status:** Approved — Vijay, 2026-12-21: "Spec approved"
- **Suitability:** local-ok — one test file, no production change
- **Track:** Test-only
- **Source:** `real-speed-badge-clear-telemetry` `/check-fixes 20261220-micro-calib` 2026-12-20, Should-Fix (carded at archive)

## Goal
The source scan in `tests/real-speed-badge.test.ts` uses the shared `scanSources` helper instead of `fs` + `repoRoot()`.

## Budget
| Item | Value |
| :--- | :--- |
| Goals | 1 |
| Files | `tests/real-speed-badge.test.ts` |
| Read | `tests/real-speed-badge.test.ts`; `tests/helpers/repo.ts`; `ts/render/episodes/sensoryReef/electricRayBattery.ts:1064-1080` |
| Write | ~30 lines |
| New test doubles | 0 |
| Open decisions | 0 |

## Background & evidence
The last `describe` in the test file (`source scan: no remaining literal 108 on real-speed badge calls`) reads three named files with `fs.readFileSync` and `repoRoot()`. Project rule (precheck C4): source scans use `scanSources` from `tests/helpers/repo.ts`, which throws when it scanned no files. It returns `<absolute path>:<line>` strings.

## Allowed files
- `tests/real-speed-badge.test.ts`

## Failing test first
Not a behaviour change, so the mutation check below replaces the failing run. Rewrite only the last `describe`, as two tests:
1. `scanSources('ts/render/episodes', /, 108,.*1\.0× REAL SPEED/)` deep-equals `[]`.
2. `scanSources('ts/render/episodes', 'realSpeedBadgeY(rctx.hudLayout)')`: for each of the same three files, at least one hit includes that file's path.

Remove the `fs`, `path` and `repoRoot` imports once they are unused.

**Mutation check (required, record it in your summary):** in `ts/render/episodes/sensoryReef/electricRayBattery.ts:1072` change `realSpeedBadgeY(rctx.hudLayout),` to `108,`, run the test, confirm test 2 **fails** naming that file. Restore the line; `git diff ts/` must be empty before you commit.

## Acceptance
- `npm run test:one -- dist-test/tests/real-speed-badge.test.js`
- `npm run typecheck && npm test` (`npm run build` is denied to the local agent; `/check-fixes` runs it on the batch tip)

## Out of scope
- Any lasting change under `ts/`; the `realSpeedBadgeY` unit tests in the same file.

## Stop-and-ask triggers
- Test 1 or test 2 fails on the unchanged code.
- The same test fails with the same error on 3 runs: stop, write `## Builder notes`, hand back.

## Review record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | |
| `/check-fixes <batch>` (or `/check-code <base-branch> plans/fixes/micro/real-speed-badge-test-scan-helper` if built by a big model) | | | Reviewed sha; verdict; deferred |
| `/check-ui` | | | `N/A — nothing shipped changed` |
