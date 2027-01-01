# Exploration: Resume and progress bar for more skills (`resume-skill-runs-phase2`)

Parked 2027-01-01. Phase 2 of [`resume-skill-runs`](../shipped/resume-skill-runs/DESIGN.md), a `Process / Tooling` spec still to be written. Nothing here is approved.

## Idea Summary
Give more long skills what `check-code` and `check-ui` have: saved items and ticks, a resume after a stop, and a progress bar the user sees.

## Settled Decisions
- **Order,** from the outline in the shipped spec. The first three are the user's priority (2026-12-31: *"priority there : build, verify-build, check-daily,..."*).

  | Order | Skill | Items would be |
  | :--- | :--- | :--- |
  | 1 | `build` | The spec's checklist lines, tests and files |
  | 2 | `verify-build` | Its stages, holding the runs of the two checks |
  | 3 | `check-daily` | The waiting fixes and features (first see what `night.mjs` already keeps) |
  | 4 | `check-feature` | Its test plan and report parts |
  | 5 | `check-app-health` | The chosen scenes and their causes |

- **The bar shows in the chat during normal runs,** not only on resume, and a run closes only with every item ticked. Both as in [`progress-bar-in-chat`](../progress-bar-in-chat/DESIGN.md), which does this for phase 1.
- **When to write the spec:** after phase 1 has passed its trial and been used in a few real runs. Look first: did the ticks match what was done, did a resumed run repeat nothing, did ticking add less than about 5 % to a run.

## Rejected Paths
- An estimate of the time left: items differ too much in size (`resume-skill-runs`, 2026-12-31).

## Open Questions
- Do `check-features` and `bug-run` belong in the list? Neither is in the outline.
