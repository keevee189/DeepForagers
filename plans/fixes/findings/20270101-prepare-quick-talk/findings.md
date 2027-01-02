# Findings: `prepare-quick-talk` (2027-01-01)

| # | Bug | Where | What's wrong | How to see it | Likely cause |
| :-- | :--- | :--- | :--- | :--- | :--- |
| G.270101213839 | Summary Fix line omits further same-story cases | `agents/skills/bug-run/references/prepare.md` §4 | When a rule grows a fix beyond the original bug (e.g. 1 badge to 7 of 12), section 4 does not ask the summary `Fix` line to name the further cases and their number | Read `prepare.md` §4 summary block template | Wording omits the extra-cases count |
| G.270101213840 | `later` / `leave it` card write has no named commit | `agents/skills/bug-run/references/prepare.md:46` | Step 4 records *later* / *leave it* on the card, but no step commits it, so `git worktree remove` refuses | Follow `prepare.md` §2 step 4 in a trial clone | Commit step not named |
| G.270101213841 | Missing verb in `prepare.md:49` sub-agent sentence | `agents/skills/bug-run/references/prepare.md:49` | `"A \`thinker\` from …, named in the call …"` has no verb since the time note was inserted | Read `prepare.md` line 49 | Sentence split when `date +%T` note was added |

- **G.270101213839:** `prepare-quick-talk` /check-code round 2 (Claude Opus 5.6, 2027-01-01, N3 leftover), Nice-to-have, caused by this change
- **G.270101213840:** `prepare-quick-talk` /check-code round 2 (Claude Opus 5.6, 2027-01-01, N4 leftover), Nice-to-have, caused by this change
- **G.270101213841:** `prepare-quick-talk` /check-code round 2 (Claude Opus 5.6, 2027-01-01, N5 leftover), Nice-to-have, caused by this change
