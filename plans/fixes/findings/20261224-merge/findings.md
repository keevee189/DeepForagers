# Findings: merge, 2026-12-24

| # | Bug | Where | What's wrong | How to see it | Likely cause |
| :-- | :--- | :--- | :--- | :--- | :--- |
| F1 | End card cut off at the top | "Expedition Complete" card, sideways phone | The card's top edge and part of the round close button are cut off; the button still works | `844×390` · `/?diver=bluefin_tuna` · let the dive finish | not looked into |
| F2 | Open card makes `Depth` a little slower | `Depth` view, desktop | About 45 instead of 49 frames a second without a graphics card; a real one may not show it | `1280×800` · `Depth` · compare with the card hidden | the card that opens by itself; perhaps its blurred background, not checked |

- **F1:** `merge` /check-ui N1, was there before → dropped: "yes. can we close bug 5 as duplicate" (end-card-top-cut-off-landscape)

![F1: the end card's top is cut off](F1-landscape.jpg) *844×390 · end of the Tuna dive*

- **F2:** `merge` /check-ui N2, caused by this change. No picture: it is speed → dropped: "Yes, drop and write" (speed, measured without a graphics card)
