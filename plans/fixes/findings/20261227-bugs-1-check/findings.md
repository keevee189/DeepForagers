# Findings: 20261227-bugs-1, check of the run, 2026-12-27

Continues the numbers of [`20261227-bugs-1`](../20261227-bugs-1/findings.md).

| # | Bug | Where | What's wrong | How to see it | Likely cause |
| :-- | :--- | :--- | :--- | :--- | :--- |
| F2 | Bluefin Tuna's pin lies half under the Thresher's | Map, Indo-Pacific, sideways phone | The Thresher covers part of the tuna's pin and name; a tap there opens the Thresher | `861×384` · `/?atlas=indo_pacific`, scroll 130 px | not looked into |
| C.261227155338 | No browser test for the end card on sideways phones | `tests/complete-modal.test.ts` | It only reads the source text; a later style could clip the buttons unnoticed | Read the test | not looked into |

- **F2:** `atlas-card-moves-into-view` bug-run --merge check, was there before → atlas-indo-pacific-pin-overlap
- **C.261227155338:** `complete-modal-landscape-fit` bug-run --merge check, caused by this change (no picture: a missing test)

![F2: the Thresher's pin covers part of the Bluefin Tuna's pin and name](F2-landscape.webp) *861×384 · Indo-Pacific map, scrolled 130 px*
