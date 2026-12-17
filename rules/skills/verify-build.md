# DeepForagers Project Addendum — `/verify-build`

DeepForagers-only additions on top of global `/verify-build` (`$AGENT_HOME/agents/skills/verify-build/SKILL.md`). *(Local server ports and `/check-ui` browser-testing overrides live in `AGENTS.md` so they apply to every `/check-ui` caller.)*

## Two-Beat UI Smoke-Test Habit — Beat 2 (during/after `/check-ui`)
1. Add regression cases to `tests/ui/smoke.ui.ts` alongside fixes for any mechanical Must-Fix bugs.
2. Once `/check-ui` reads `PASS`, briefly ask the user whether any newly observed fragile flow should be added to `tests/ui/smoke.ui.ts` in a small test-only commit.
