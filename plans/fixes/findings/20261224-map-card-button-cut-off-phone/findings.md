# Findings: map-card-button-cut-off-phone, 2026-12-24

| # | Bug | Where | What's wrong | How to see it | Likely cause |
| :-- | :--- | :--- | :--- | :--- | :--- |
| F1 | Map card's button below the screen | Atlas map, sideways phone | Depending on scroll position, the button or whole card is off screen; `Depth` scrolls it into view, the map does not | `667×375` · `/?atlas=americas_hawaii` · scroll 120 px, tap Narwhal | not looked into |
| F2 | Region card's coordinates wrap | Atlas map, phone-sized window with a mouse | "0.0°N, 128.0°E" takes two lines | `412×915`, mouse · `/` · point at Indo-Pacific | not looked into |
| F3 | Focus ring has no lower edge | Atlas map and `Depth`, phone, keyboard | The ring around the card's text fades out at the bottom | `412×915` · `/?atlas=indo_pacific` · open Coral Spawning, `Tab` | not looked into |
| F4 | Turning the phone drops the focus | Atlas map, phone, keyboard | After turning, the focus is on the page, not on the pin | `412×915` to `915×412` · `/?atlas=indo_pacific` · Coral Spawning open | not looked into |
| F5 | Whale's button cut off without touch | Atlas, `Depth`, phone-sized window, mouse or keyboard | The card runs 20 px past the screen; only a tap scrolls it into view | `412×915`, mouse · `/` · `Depth`, point at the sperm whale | not looked into |
| F6 | Second tap on the same spot misses | Atlas, `Depth`, phone | The page moved, so the second tap closes the card instead of starting the dive | `390×844` · `/` · `Depth`, tap the sperm whale twice on one spot | not looked into |
| F7 | Turning the phone hides the card's button | Atlas, `Depth`, phone | After turning, the open card's button is below the screen | `412×915` to `915×412` · `/` · `Depth`, sperm whale open | not looked into |
| F8 | Tap on three icons opens no card | Atlas, `Depth`, small window with touch | Thresher, Manta and Sailfish lie under the card's place; a tap shows nothing | `700×520`, touch · `/?test=true` · `Depth`, tap Thresher | Card opens under the finger and the same tap closes it (not proven) |
| F9 | Card stops right at the screen edge | Atlas, `Depth`, tablet | After a tap scrolls the page, the card has no 8 px gap as on phones | `1024×768`, touch · `/` · `Depth`, scroll down, tap Penguin | The margin rule covers phones only |
| F10 | Hidden chips can be clicked | Atlas map, region card, phone-sized window with a mouse | Animal names under the fade can't be seen, but a click beside `Zoom In →` starts a dive | `390×844`, mouse · `/` · point at Indo-Pacific, click left of the button | The fade only hides them; not looked into |

- **F1:** `map-card-button-cut-off-phone` /check-ui S3, was there before → atlas-card-moves-into-view
- **F2:** `map-card-button-cut-off-phone` /check-ui N1, caused by this change → dropped: "Yes, drop and write" (only with a mouse in a small window)
- **F3:** `map-card-button-cut-off-phone` /check-ui N2, caused by this change → dropped: "Yes, drop and write" (only with a keyboard in a small window)
- **F4:** `map-card-button-cut-off-phone` /check-ui N3, was there before; no picture, focus cannot be seen → dropped: "lets drop it for now"
- **F5:** `map-card-button-cut-off-phone` /check-ui N4, caused by this change → atlas-card-moves-into-view
- **F6:** `map-card-button-cut-off-phone` /check-ui N5, caused by this change; no picture, it is about the tap → atlas-card-moves-into-view
- **F7:** `map-card-button-cut-off-phone` /check-ui N6, was there before → atlas-card-moves-into-view
- **F8:** `map-card-button-cut-off-phone` /check-code S4, was there before; no picture, the card never shows → dropped: "i dont think it is a bug"
- **F9:** `map-card-button-cut-off-phone` /check-code N1, caused by this change; no picture taken → atlas-card-moves-into-view
- **F10:** `map-card-button-cut-off-phone` /check-code S1 (trial of the faster review), caused by this change; no picture, the chips can't be seen → dropped: only with a mouse in a small window; tried by Vijay on a laptop at many widths, "no issues"

![F1: the map card runs below the screen](F1-landscape.jpg) *667×375 · after the tap*
![F2: the coordinates on two lines](F2-phone.jpg) *412×915 · mouse on Indo-Pacific*
![F3: the ring around the text has no lower edge](F3-phone.jpg) *412×915 · after Tab*
![F5: the button is cut off by the screen](F5-phone.jpg) *412×915 · mouse on the sperm whale*
![F7: the button is below the screen](F7-landscape.jpg) *915×412 · after turning the phone*
