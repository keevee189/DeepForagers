# Findings: `splash-one-at-a-time`, 2026-12-29

| # | Bug | Where | What's wrong | How to see it | Likely cause |
| :-- | :--- | :--- | :--- | :--- | :--- |
| G.261230111945 | Stale splash state after quick resize off phone and back | `ts/render/phoneSplash.ts:159` | Returns `false` on `!isPhoneViewport(w, h)` without clearing `_active`/`_pending`/`_retired` or updating `_lastW`/`_lastH`; resizing phone → desktop → same phone size within `0.6 s` keeps stale splash state | Resize phone → desktop → same phone size within `0.6 s` during a splash | Clearing state happens after the early `return false` |

- **G.261230111945:** `splash-one-at-a-time` /check-code N1, was there before → later: drop — super edge case
