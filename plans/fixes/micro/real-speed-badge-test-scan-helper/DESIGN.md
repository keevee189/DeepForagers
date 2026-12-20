# Micro-Spec: Real-speed badge source scan uses the shared scan helper (`real-speed-badge-test-scan-helper`)
- **Status:** Exploring
- **Suitability:** local-ok — one test file, no production change
- **Track:** Test-only
- **Source:** `real-speed-badge-clear-telemetry` `/check-fixes 20261220-micro-calib` 2026-12-20, Should-Fix (carded at archive)

## Goal
The source scan in `tests/real-speed-badge.test.ts` uses the shared `scanSources` helper instead of `fs` + `repoRoot()`.

## Background & evidence
`tests/real-speed-badge.test.ts`, `describe('source scan: no remaining literal 108 on real-speed badge calls')` reads three named files with `fs.readFileSync` and `repoRoot()`. Project rule (precheck C4, `tests/helpers/repo.ts`): source scans use `listSources` / `scanSources`, which throw when no files were scanned, so a moved file can never make the scan pass by finding nothing.

## Allowed files
- `tests/real-speed-badge.test.ts`

## Failing test first
Not a behaviour change. Instead, record a mutation check: temporarily change one call in `ts/render/episodes/sensoryReef/electricRayBattery.ts` back from `realSpeedBadgeY(rctx.hudLayout)` to `108`, confirm the rewritten test fails, then restore the line exactly (`git diff ts/` must be empty before you commit).

## Acceptance
- `npm run build:tests && node --test dist-test/tests/real-speed-badge.test.js`
- `npm run typecheck && npm test` (`npm run build` is denied to the local agent; `/check-fixes` runs it on the batch tip)

## Out of scope
- `ts/render/episodesShared.ts` and the episode files (no production change).
- The `realSpeedBadgeY` unit tests in the same file.

## Stop-and-ask triggers
- `scanSources` cannot express the positive check (each file calls `realSpeedBadgeY(rctx.hudLayout)`): stop and report; do not hand-build a repo root.

## Review record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | |
| `/check-fixes <batch>` (or `/check-code <base-branch> plans/fixes/micro/real-speed-badge-test-scan-helper` if built by a big model) | | | Reviewed sha; verdict; deferred |
| `/check-ui` | | | `N/A — nothing shipped changed` |
