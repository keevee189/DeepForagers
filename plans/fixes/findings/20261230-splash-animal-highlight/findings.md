# Findings: `splash-animal-highlight`, 2026-12-30

| # | Bug | Where | What's wrong | How to see it | Likely cause |
| :-- | :--- | :--- | :--- | :--- | :--- |
| G.261230111946 | Unused `AnimalNameHighlight.color` field | `ts/types.ts:2191`, `ts/sim/animalNames.ts` | `AnimalNameHighlight.color` is stored and passed around but unused in rendering (labels use the splash gradient) | Inspect `AnimalNameHighlight` in `ts/types.ts` and `ts/render/phoneSplash.ts` | Leftover field from initial highlight design |
| G.261230111947 | `Salt shock!` overlaps brine label at `360×640` | Brine Pool, chapter 3 (`360×640`) | At `360×640` (`brine-ch3/sheet-2.jpg`, 4 s), `Salt shock!` overlaps the `BRINE 165 PSU · 0% O₂` text label box (clear on `390×844`, `844×390`, `1280×800`) | `360×640` · Brine Pool chapter 3, 4 s | Covered by bug `3156` (`brine-pool-small-screen-labels`) |

- **G.261230111946:** `splash-animal-highlight` /check-code N1, was there before → delete-dead-code
- **G.261230111947:** `splash-animal-highlight` /check-ui S1, was there before → brine-pool-small-screen-labels (G.261227203156)
