# Findings: wrap, 2026-12-26

| # | Bug | Where | What's wrong | How to see it | Likely cause |
| :-- | :--- | :--- | :--- | :--- | :--- |
| F1 | "Air coat: sealed" on animals that have none | Big vitals panel on desktop, every dive except the penguin (seen on the turtle) | The penguin's row shows for the other animals too | `1280×800` · `/?diver=leatherback` · first 5 s, or open the panel | `.vital-row` has `display: flex` and no `.hidden` rule (`styles/03-hud-globe.css:215`) |
| F2 | Two info boxes cut off at the right edge | Brine pool, sideways phone | "OCEAN SEAWATER…" and "ANOXIC BRINE LAKE…" run off the screen; the end cannot be read | `844×390` · `/?episode=brine_pool&chapter=2` · 1 to 14 s | not looked into |
| C.261226140334 | Labels lie on top of the big splash word | Hammerhead sideways; coral upright | "GILLS SHUT!" and "UPWARD SNOW!" are half hidden for up to 3 s | `844×390` · `/?episode=hammerhead_breath_hold&chapter=2&xray=1` · 7 s | not looked into |
| F4 | A passing animal swims over the small panel | Brinicle, sideways phone | A penguin covers part of the "Brine" row for a moment | `844×390` · `/?episode=brinicle&chapter=2&xray=1` · 3 s | the panel is drawn before the animals; not checked |
| C.261226140335 | Unreliable browser test: *Top bar* | `tests/ui/topBarContract.ts`, "Esc closes only the card" | Fails when the computer is fast; the app is right | run the test alone three times | looks while the start screen still fades out (280 ms) |

- **F1:** `wrap` /wrap-daily test 13, caused by this change (`mobile-panels`, `299fbf0`) → air-coat-on-other-divers

![F1: the turtle has an air coat](F1-desktop.webp) *1280×800 · 2 s into the turtle's dive*

- **F2:** `wrap` /wrap-daily test 15, was there before → brine-boxes-cut-off-phone

![F2: both boxes are cut off](F2-landscape.webp) *844×390 · 4 s into chapter 2*

- **C.261226140334:** `wrap` /wrap-daily tests 6 and 23, was there before (`main` has it with the older, smaller banner) → splash-word-free-corner

![C.261226140334: a label covers the splash](C.261226140334-landscape.webp) *844×390 · 7 s into chapter 2*

- **F4:** `wrap` /wrap-daily test 9, caused by this change (`mobile-panels`: the panel is new) → dropped: "ok. both are approved", already fixed (brinicle-panel-above-animals)

![F4: a penguin over the panel](F4-landscape.webp) *844×390 · 3 s into chapter 2*

- **C.261226140335:** `wrap` /wrap-daily, tests by machine, was there before. No picture: it is a test. Red, only reported: *"for now, lets just report on them"*
