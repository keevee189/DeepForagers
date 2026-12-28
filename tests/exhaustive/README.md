# Exhaustive Tests (`tests/exhaustive/`)

Tests written for single bug fixes live here (`tests/exhaustive/*.test.ts` for unit tests, `tests/exhaustive/ui/*.ui.ts` for browser tests).

- **Compiled separately** via `tsconfig.exhaustive.json` → `dist-exhaustive/`, so an outdated test cannot break `npm run build` or `npm test`.
- **Run with `npm run test:exhaustive`:**
  - With no argument: runs the essential suite (`npm test`), then compiles and runs all tests in `tests/exhaustive/`.
  - With a file name (e.g. `npm run test:exhaustive -- tests/exhaustive/my-fix.test.ts` or `my-fix.test.ts`): compiles `tsconfig.exhaustive.json` and runs just that test.
- **When it runs:** each new test runs once when its bug is fixed and once more in `/check-daily` (with the day's fixes together). All exhaustive tests run once a week in `/check-app-health`.
- **Promotion:** the first time an exhaustive test catches a real bug again, move it into the essential group (`tests/` or `tests/ui/`) with the fix of that bug.
