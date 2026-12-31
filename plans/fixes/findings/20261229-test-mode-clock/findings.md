# Findings: test-mode-clock, 2026-12-29

| # | Bug | Where | What's wrong | How to see it | Likely cause |
| :-- | :--- | :--- | :--- | :--- | :--- |
| G.261229112144 | Test clock touches corner of scene card button on upright phone with Story Panel ON | `styles/01-base-shell.css:145-150` | On `390×844` portrait with Story Panel ON, `#test-mode-clock` at `top: 112px` touches the top-left `28×10 px` corner of `#btn-scene-card` (`y=120..167.5`) | Open `/?episode=hammerhead_breath_hold&chapter=2&xray=1&test=true&t=7.0` at `390×844` and toggle Story Panel ON (`B`) | `top: 112px` sits ~8 px above `#btn-scene-card` while the pill is 18 px tall |

- **G.261229112144:** `test-mode-clock` round 2 `/check-code` re-check (`Gemini Neon (High)`) N2 (Nice-to-have), caused by this change (no picture: `?test=true` tooling pill corner touch). Suggested fix: nudge the portrait Story-Panel-ON `top` or horizontal offset by a few px so it stays clear of `#btn-scene-card`. → later: drop — test view is only for internal use
