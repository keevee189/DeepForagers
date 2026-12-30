# Findings — `splash-animal-highlight` (2026-12-30)

| ID | File / Area | Tier | Status | Description |
| :--- | :--- | :--- | :--- | :--- |
| `F1` (`N1`) | `ts/types.ts:2188`, `ts/sim/animalNames.ts` | Nice-to-have | open | `AnimalNameHighlight.color` is stored and passed around but unused in rendering (labels use the splash gradient). Remove or use it when tidying. |
| `F2` (`S1`) | `brine_pool` ch 3 (`360×640`) | Should-Fix | open | `was there before`: at `360×640` (`brine-ch3/sheet-2.jpg`, 4 s), `Salt shock!` overlaps the `BRINE 165 PSU · 0% O₂` text label box (clear on `390×844`, `844×390`, and `1280×800`). |
