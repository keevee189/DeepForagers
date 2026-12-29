# Findings: fix-findings-now, 2026-12-24

| # | Bug | Where | What's wrong | How to see it | Likely cause |
| :-- | :--- | :--- | :--- | :--- | :--- |
| C.261224021249 | Long skill texts | `check-weekly`, `verify-build`, `bug-run` | They grew with this build, and each run reads them in full | Read them | New steps added, little taken out |
| F2 | Two rare answers misread | `tools/project-summary.mjs` | `→ bottom-right` counts as answered; `→ a-card, with its picture` as unanswered | Write such a source line, run `/project-summary` | A card id is recognised by its shape only |
| F3 | Weekly report is out of date after the merge | `check-weekly`, `--review-only` | It still says the fixes are "not here yet", and lists a fix the user left out | Trial case 9: merge all but one fix | No step updates the report; leaving out a fix that passed isn't described |
| F4 | Second sign-off round isn't described | `verify-build` step 6, `check-feature --sign-off` | No answer for "waiting for the user", no rule for a second round or for a new bug found while answering | Trial case 5, rounds 1 and 2 | Only one round was thought of |
| F5 | `npm test` fails in a fresh worktree | `check-weekly` | Four tests fail until `npm run build` has run; the skill doesn't say so | New worktree, `npm test` | Those tests read `dist/` |
| F6 | A bug fix asks the smoke-test question | `rules/skills/verify-build.md`, Beat 2 | After a `/check-ui` `PASS` it asks the user, though a bug fix should run without questions | Trial case 4 | Beat 2 makes no exception for bug fixes |

- **C.261224021249:** `fix-findings-now` /check-code N5, caused by this change; no picture, text only → later
- **F2:** `fix-findings-now` /check-code N7, caused by this change; no picture, script only → dropped
- **F3:** `fix-findings-now` trial case 9, caused by this change; no picture, text only → dropped: fixed, agents@beae86f
- **F4:** `fix-findings-now` trial case 5, caused by this change; no picture, text only → dropped: fixed, agents@beae86f
- **F5:** `fix-findings-now` trial case 9, was there before; no picture, tests only → dropped: fixed, agents@beae86f
- **F6:** `fix-findings-now` trial case 4, was there before; no picture, text only → dropped: fixed, 9d612dd
