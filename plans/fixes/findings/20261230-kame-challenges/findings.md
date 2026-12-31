# Findings: kame-challenges, 2026-12-30

| # | Bug | Where | What's wrong | How to see it | Likely cause |
| :-- | :--- | :--- | :--- | :--- | :--- |
| X.261230212616 | Challenge dialog touches the viewport edges | Kame Challenges, phone | The invitation and status cards sit flush to the top and left. | Replay a dive and open Kame’s coin at 390×844. | Dialog positioning has no inset. |
| X.261230212617 | Invitation coin shows square image corners | Kame Challenges, phone | The backing of the artwork shows around the round coin as it dances. | Replay a dive and watch the unopened invitation at 390×844. | The image is not clipped to the coin shape. |

- **X.261230212616:** `kame-challenges` /check-ui S1, caused by this change → later: “Defer both and verify only the overlap fix”
- **X.261230212617:** `kame-challenges` /check-ui N1, caused by this change → later: “Defer both and verify only the overlap fix”

![X.261230212616: dialog flush to the viewport](X.261230212616-phone.jpg) *390×844 · invitation card*

![X.261230212617: square backing around the coin](X.261230212617-phone.jpg) *390×844 · unopened invitation*
