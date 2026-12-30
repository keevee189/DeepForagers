# DeepForagers Project Addendum — `/build`

DeepForagers-only additions on top of global `/build` (`$AGENT_HOME/agents/skills/build/SKILL.md`).

## Episode Stage 2 Additions
- **Narration WAVs & timing:** Generate narration assets under `audio/narration/` and replace on-paper estimates in `DESIGN.md` with measured WAV durations.
- **Exact Copy Deck fidelity:** Implement `DESIGN.md` §10b copy verbatim; any wording refinement updates §10b first.
- **Banned claims guard:** Add any `Cut` or `Refuted` phrases recorded in `DESIGN.md` §4 to `BANNED_CLAIMS` in `tests/fixtures/text-guard.ts`.
- **Text Review (before Phase 2b checkpoint):** Run `npm run text-review -- <episode-id> plans/episodes/<slug>` (writes `text-review.md` marking every on-screen line `✓`, `NEW`, or `MISSING`). Refine §10b and code until the user is happy before handing off to `/verify-build`, so `/check-code` and `/check-ui` both review final copy.

## DeepForagers Test Suites & Beat 1 Smoke Habit
- **Local tests while building:** `npm run typecheck && npm run build`, then `node $AGENT_HOME/agents/tools/local-tests.mjs --base <base-branch>`. `npm test` (plus non-blocking `npm run test:exhaustive -- --unit-only`) runs once at the end of `/verify-build`.
- Key DeepForagers test suites covered by `npm test`: `tests/narration.test.ts` (headroom & voice-fluidity), `tests/sim-*.test.ts` (continuity & pill-layout invariants), `tests/soundscape.test.ts` (soundscape declaration, gap & mix invariants), and `tests/standards-sync.test.ts` (spec/template/`AGENTS.md` alignment).
- **Automated UI Smoke Guard (`npm run test:ui`):** Requires one-time `npx playwright install chromium` per machine. Runs the **essential** headless Chromium browser suite (`tests/ui/smoke.ui.ts`, `tests/ui/update.ui.ts`) with 4 weighted categories (`systemic: 5`, `crash: 2`, `interaction: 2`, `layout: 1`) + `UI_SMOKE_SUMMARY` JSON. Exhaustive browser checks live in `tests/exhaustive/ui/` and run via `npm run test:exhaustive` (weekly in `/check-app-health`).
- **Two-Beat UI Smoke-Test Habit — Beat 1 (before Phase 2b):** Add contract cases to `tests/ui/smoke.ui.ts` (essential) or `tests/exhaustive/ui/` (exhaustive) for any new UI controls, routes, or overlays (normal new episodes are already covered by the dynamic sweep). In `/build`, run only the new cases (`--test-name-pattern`) and the browser tests that `local-tests.mjs` names for the changed stories. The whole essential suite, `npm run test:ui:built`, comes in `/check-daily`, and for a bug fix at the end of `/verify-build` ([`verify-build.md`](verify-build.md), *Which Tests Run When*).
