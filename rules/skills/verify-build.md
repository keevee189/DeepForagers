# DeepForagers Project Addendum — `/verify-build`

DeepForagers-only additions on top of global `/verify-build` (`$AGENT_HOME/agents/skills/verify-build/SKILL.md`). *(Local server ports and `/check-ui` browser-testing overrides live in `AGENTS.md` so they apply to every `/check-ui` caller.)*

## Which Tests Run When
`local-tests.mjs` reads the lines with a name in backticks at their start, so keep their form.
- **Local tests,** in `/build` and once for each round of fixes: `node $AGENT_HOME/agents/tools/local-tests.mjs --base <base-branch>`, and typecheck and build before it.
- **The full run,** once at the end, when every review and fix is done: `npm run typecheck && npm run build && npm test`, then all exhaustive unit tests (`npm run test:exhaustive -- --unit-only`, about 2 seconds; they stop nothing — fix or delete outdated ones, or list unclear ones on the findings list).
- **Two groups of tests:** **essential** (`tests/` and `tests/ui/`, run every build, bug run, `/check-daily`, and `/wrap-daily`) and **exhaustive** (`tests/exhaustive/` and `tests/exhaustive/ui/`, compiled with `tsconfig.exhaustive.json`, run weekly in `/check-app-health` via `npm run test:exhaustive`, or one file via `npm run test:exhaustive -- <file>`). Exhaustive unit tests also run at the end of every `/verify-build` (non-blocking). A bug fix's proof test moves to `tests/exhaustive/` in the fix's own commit; it moves to `tests/` the first time it catches a real bug again.
- **A feature or an episode: only its own browser tests with it,** those written or changed for it. The script finds them and prints the command. The whole essential browser suite runs in `/check-daily`, at coffee time and in the evening ([`check-daily.md`](check-daily.md)). The review record says what was left out, never just *passed*: *"1 of 47 browser tests; the whole essential suite runs in /check-daily"*.
- **A bug fix that changed shipped files and goes into `daily` (urgent, or no `rules/skills/check-daily.md`), or a tool that changed them or `tests/ui/`: the whole essential browser suite with it,** `npm run test:ui:built`, because neither goes through `/check-daily`. A single fix with `Branch: daily_feature` runs only its own browser tests here. Also for a feature, if the script cannot tell which tests belong to the change.
- **Never pick browser tests by hand:** on 2026-12-24, 35 of 62 tests were left out that way and nobody noticed. After the whole suite, the `ℹ tests` line must not be lower than on the day branch.
- **Only one or a few stories were changed:** the script also prints the command for their browser tests. Run it once, at the end of `/build`, and once more with the full run if the reviews changed code.

### What the script needs
- `unit_tests`: `tests/*.test.ts`, built to `dist-test/tests/*.test.js`
- `unit_command`: `npm run --silent test:one --`
- `always_tests`: `tests/file-size-budget.test.ts`, `tests/runtime-text.test.ts` (quick, and they look at the whole app)
- `all_tests`: `package.json`, `package-lock.json`, `tsconfig*.json` (a change there reaches every unit test)
- `shared_files`: `tests/ui/**` (besides every app file that belongs to no story in `plans/weekly_checks/CONFIG.md`, such as menus, navigation and styles)
- `browser_stories`: `npm run --silent build:tests && node --test --test-name-pattern "(diver|episode):(<stories>) " dist-test/tests/ui/smoke.ui.js`
- `browser_suite`: `npm run test:ui:built`
- `browser_tests`: `tests/ui/*.ui.ts`, built to `dist-test/tests/ui/*.ui.js`
- `browser_own`: `npm run --silent build:tests && node --test --test-concurrency=2 --test-name-pattern <names> <files>`

## Two-Beat UI Smoke-Test Habit — Beat 2 (during/after `/check-ui`)
1. Add regression cases to `tests/ui/smoke.ui.ts` alongside fixes for any mechanical Must-Fix bugs.
2. **Features and episodes only:** once `/check-ui` reads `PASS`, briefly ask the user whether any newly observed fragile flow should be added to `tests/ui/smoke.ui.ts` in a small test-only commit. A bug fix runs without questions: never ask there, and put a fragile flow on the findings list instead.
