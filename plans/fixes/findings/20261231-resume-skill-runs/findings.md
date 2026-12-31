# Findings: resume-skill-runs, 2026-12-31

| # | Bug | Where | What's wrong | How to see it | Likely cause |
| :-- | :--- | :--- | :--- | :--- | :--- |
| G.261231110449 | Lock file mode masked to 0640 | `agents/tools/progress.mjs` (`withLock`) | Opens `progress.lock` with `0660`, masked to `0640` under umask `022` without default ACL | Inspect `.reports/progress/progress.lock` mode after first run | No post-open `fchmod` ignoring non-owner errors |
| G.261231110450 | Decision Log missing user quote | `plans/fixes/resume-skill-runs/DESIGN.md` | Round 5 `flock(1)` Decision Log entry cites pasted review block without direct user words | Read Decision Log line dated 2026-12-31 (round 5, S2) | Builder logged review trigger rather than quoting user |

- **G.261231110449:** `resume-skill-runs` /check-code N1, caused by this change (no picture: tooling file mode)
- **G.261231110450:** `resume-skill-runs` /check-code N2, caused by this change (no picture: doc line)
