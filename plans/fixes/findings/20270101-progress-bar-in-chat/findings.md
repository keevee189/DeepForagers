# Findings: progress-bar-in-chat, 2027-01-01

| # | Bug | Where | What's wrong | How to see it | Likely cause |
| :-- | :--- | :--- | :--- | :--- | :--- |
| K.270101123535 | `done` says "1 items" | `agents/tools/progress.mjs` `closeRun` | One unticked item prints `Not closed: 1 items without a tick` | Start a 1-item run, call `done` before ticking | Spec template uses plural `items` for every count |
| K.270101123536 | Quarter ticks 50/75/100% unasserted | `agents/tools/progress.test.mjs` | Loop ticks C4–C8 and drops return values, so later quarter blocks are not asserted | Read the chat-block test loop at C4–C8 | Test checks 25% and close, not 50/75/100% |

- **K.270101123535:** `progress-bar-in-chat` /check-code N1, caused by this change (no picture: CLI wording)
- **K.270101123536:** `progress-bar-in-chat` /check-code N2, caused by this change (no picture: test coverage)
