# DeepForagers Project Addendum — `/verify-build`

DeepForagers-only additions on top of global `/verify-build` (`$AGENT_HOME/agents/skills/verify-build/SKILL.md`). *(Local server ports and `/check-ui` browser-testing overrides live in `AGENTS.md` so they apply to every `/check-ui` caller.)*

## Full Test Run (bug fixes)
- **Once before the reviews, and once after the repairs:** `npm run typecheck && npm run build && npm test`, then `npm run test:ui` if shipped files changed (about 2 minutes, three tests at once).
- **Always the whole browser suite.** Never split it into parts by test name: on 2026-12-24, 35 of 62 tests were left out that way and nobody noticed. The `ℹ tests` line must not be lower than on the day branch.

## Two-Beat UI Smoke-Test Habit — Beat 2 (during/after `/check-ui`)
1. Add regression cases to `tests/ui/smoke.ui.ts` alongside fixes for any mechanical Must-Fix bugs.
2. **Features and episodes only:** once `/check-ui` reads `PASS`, briefly ask the user whether any newly observed fragile flow should be added to `tests/ui/smoke.ui.ts` in a small test-only commit. A bug fix runs without questions: never ask there, and put a fragile flow on the findings list instead.
