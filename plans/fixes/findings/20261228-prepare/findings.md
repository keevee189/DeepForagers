# Findings: prepare, 2026-12-28

| # | Bug | Where | What's wrong | How to see it | Likely cause |
| :-- | :--- | :--- | :--- | :--- | :--- |
| C.261228161726 | `/` and up/down arrows work on the Atlas behind the open Passport | Landing page, Ocean Passport open | `/` moves typing into the hidden search; the up and down arrows move the focus to pins behind the Passport | `1280×800` · `/?test=true` · press `P`, `/`, type `shark`, then `Esc`: the search is filled in | `ts/app/keyboard.ts`: these keys do not ask whether the Passport is open |

- **C.261228161726:** `passport-blocks-highlights-key` bug-run --prepare, was there before → modals-block-shortcuts

![C.261228161726: the Atlas search was filled in behind the Passport](C.261228161726-desktop.webp) *1280×800 · after `P`, `/`, `shark`, `Esc`*
