# DeepForagers Project Addendum — `/verify-build`

DeepForagers-only additions on top of global `/verify-build` (`$AGENT_HOME/agents/skills/verify-build/SKILL.md`). *(Local server ports and `/check-ui` browser-testing overrides live in `AGENTS.md` so they apply to every `/check-ui` caller.)*

## Which Tests Run When
`local-tests.mjs` reads the lines with a name in backticks at their start, so keep their form.
- **Local tests,** in `/build` and once for each round of fixes: `node $AGENT_HOME/agents/tools/local-tests.mjs --base <base-branch>`, and typecheck and build before it.
- **The full run,** once at the end, when every review and fix is done: `npm run typecheck && npm run build && npm test`.
- **The whole browser suite with it,** `npm run test:ui:built` (about 2 minutes, three tests at once), if the script says that shared code was changed, or if it is a bug fix that changed shipped files. **Always whole,** never in parts picked by name: on 2026-12-24, 35 of 62 tests were left out that way and nobody noticed. The `ℹ tests` line must not be lower than on the day branch.
- **Only one or a few stories were changed:** the script prints the command for their browser tests. Run it once, at the end of `/build`, and once more with the full run if the reviews changed code.

### What the script needs
- `unit_tests`: `tests/*.test.ts`, built to `dist-test/tests/*.test.js`
- `unit_command`: `npm run --silent test:one --`
- `always_tests`: `tests/file-size-budget.test.ts`, `tests/runtime-text.test.ts` (quick, and they look at the whole app)
- `all_tests`: `package.json`, `package-lock.json`, `tsconfig*.json` (a change there reaches every unit test)
- `shared_files`: `tests/ui/**` (besides every app file that belongs to no story in `plans/weekly_checks/CONFIG.md`, such as menus, navigation and styles)
- `browser_stories`: `npm run --silent build:tests && node --test --test-name-pattern "(diver|episode):(<stories>) " dist-test/tests/ui/smoke.ui.js`
- `browser_suite`: `npm run test:ui:built`

## Two-Beat UI Smoke-Test Habit — Beat 2 (during/after `/check-ui`)
1. Add regression cases to `tests/ui/smoke.ui.ts` alongside fixes for any mechanical Must-Fix bugs.
2. **Features and episodes only:** once `/check-ui` reads `PASS`, briefly ask the user whether any newly observed fragile flow should be added to `tests/ui/smoke.ui.ts` in a small test-only commit. A bug fix runs without questions: never ask there, and put a fragile flow on the findings list instead.
