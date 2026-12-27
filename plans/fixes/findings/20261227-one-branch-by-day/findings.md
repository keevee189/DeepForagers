# Findings: one-branch-by-day, 2026-12-27

| # | Bug | Where | What's wrong | How to see it | Likely cause |
| :-- | :--- | :--- | :--- | :--- | :--- |
| F1 | Heavily rewritten card loses current text when reverted | `agents/tools/night.mjs` (`revertFix`) | If a card was rewritten very heavily while archiving (e.g. 70 lines added), reopening it on revert loses its current text | `r4` in Claude's round 2 review (add ~70 lines to the card during archiving, then run `revertFix`) | Git conflict resolution on own-card conflicts keeps the older base when git treats the rewrite as a non-conflicting change or delete/add |

- **F1:** `one-branch-by-day` /check-code N4 (re-check 2 & re-check 3, deferred on 2026-12-27), caused by this change. No picture: a script, nothing to see → taken-out-card-loses-notes
