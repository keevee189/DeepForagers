# Findings: atlas-view-shortcuts, 2026-12-26

| # | Bug | Where | What's wrong | How to see it | Likely cause |
| :-- | :--- | :--- | :--- | :--- | :--- |
| F1 | Highlights start behind the open Passport | Landing page, Ocean Passport open | `V` starts Episode Highlights while the Passport stays open on top | `1280×800` · `/?test=true` · press `P`, then `V` | not looked into |
| F2 | Focus drops to `body` after closing `?` with `A`/`D`/`I` | Landing page, `?` popover focused | Pressing `A`/`D`/`I` with focus on `#btn-close-shortcuts` drops focus to `document.body` instead of `#btn-view-*` | `1280×800` · open `?`, tab to close button, press `D` | `ts/app/keyboard.ts:70,75-78` checks `.closest('.hidden')`, not native `:popover-open` |

- **F1:** `atlas-view-shortcuts` /check-code N1, was there before → passport-blocks-highlights-key
- **F2:** `atlas-view-shortcuts` /check-feature N1, caused by this change (no picture: focus target only, not visible) → shortcuts-popover-focus-return

![F1: Highlights play behind the Passport](F1-desktop.webp) *1280×800 · 2 s after `V`*
