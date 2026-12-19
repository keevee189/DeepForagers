# DeepForagers Project Addendum — `/ship-build`

DeepForagers-only additions on top of global `/ship-build` (`$AGENT_HOME/agents/skills/ship-build/SKILL.md`). *(Local server ports live in `AGENTS.md`.)*

## Mode B — DeepForagers Day-Branch Merge Gate
- Alongside `npm run typecheck && npm run build && npm test`, run **`npm run test:ui`** (weighted Playwright smoke guard across all experiences and shared UI) on the clean build before `/check-ui --merge main <live-url>`.
