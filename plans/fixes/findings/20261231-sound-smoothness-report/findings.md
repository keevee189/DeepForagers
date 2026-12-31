# Findings: sound-smoothness-report, 2026-12-31

| # | Bug | Where | What's wrong | How to see it | Likely cause |
| :-- | :--- | :--- | :--- | :--- | :--- |
| G.261231121135 | `not measured` omits `modesRun` and stale hush wording | `agents/tools/measure.mjs:858,863,893`; `skills/check-ui/references/sound-and-smoothness.md:15` | Three `not measured` calls omit `modesRun`, so `--smooth-only` says "Sound and smoothness". Reference still says "outside declared hush windows". | Run `measure.mjs --smooth-only --no-gpu --dry-run` | `modesRun` not passed to early `formatReport` returns; doc line missed in M4 cleanup |
| G.261231121136 | Brinicle duration 82 s cuts off 124.7 s narration | `rules/skills/check-daily.md` (`measure_duration_cmd`), `brinicle` | Brinicle is graded Bad ("narration goes on after the end"); stops listening at ~88 s while narration ends at 124.7 s. | Run `measure.mjs --stories brinicle --audio-only --dry-run` | `measure_duration_cmd` reads `duration: 82`, ignoring narration length; check other stories too |
| G.261231121137 | Full dry run of 2 stories exceeded 580 s | `agents/tools/measure.mjs` (`needsBaselineComparison`) | `mantis_shrimp_strike` + `thresher_whip` did not finish in 580 s (limit: 5 stories in 8 min). | Run `measure.mjs --stories mantis_shrimp_strike,thresher_whip --dry-run` | Likely 48–53 dB loudness jumps trigger before-comparison (not timed); Claude suggests dropping jump line, ask user first |

- **G.261231121135:** `sound-smoothness-report` /check-code M8, caused by this change (no picture: CLI/doc output)
- **G.261231121136:** `sound-smoothness-report` /check-code M12, caused by this change (no picture: CLI audio output)
- **G.261231121137:** `sound-smoothness-report` /check-code M13, caused by this change (no picture: CLI timing)
