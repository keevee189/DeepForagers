# Findings — `splash-one-at-a-time` (2026-12-29)

| ID | File / Area | Tier | Status | Description |
| :--- | :--- | :--- | :--- | :--- |
| `F1` (`N1`) | `ts/render/phoneSplash.ts:144` | Nice-to-have | open | Returns `false` on `!isPhoneViewport(w, h)` without clearing `_active`/`_pending`/`_retired` or updating `_lastW`/`_lastH`; resizing phone → desktop → same phone size within `0.6 s` keeps stale splash state. Clearing state before returning `false` makes resize reset unconditional. |
