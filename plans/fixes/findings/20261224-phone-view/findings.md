# Findings: phone-view, 2026-12-24

| # | Bug | Where | What's wrong | How to see it | Likely cause |
| :-- | :--- | :--- | :--- | :--- | :--- |
| C.261224200710 | Card label changes all the time for screen readers | Side cards, upright phone | The button's name holds the live numbers, so a screen reader may read them again and again | `390×844` · `/?episode=gannet_plunge_dive` · focus the small card with a screen reader on | `ts/ui/scenePanels.ts`, `syncSideCard()`: new label with every new value |
| C.261224200711 | Close-up leaves room for readouts that are gone | Manta, chapter 3, sideways phone | The filter close-up still moves up for the dive readouts, which are hidden there now | `568×320` · `/?episode=manta_ricochet&chapter=3` · 15 s | `ts/render/mantaPanels.ts`, `mantaRicochetLensRect()` |
| C.261224200712 | Two copies of the small card's drawing code | Manta | Nothing to see: `drawMantaNumbers()` repeats `drawSmallCard()` | code only | built one step earlier |
| C.261224200713 | Sign over an X-Ray label | Swordfish, chapter 3, sideways phone | The "COLD-EYE VIEW" sign runs under "Warm Eye & Brain" and "LOCKED" | `844×390` · `/?episode=swordfish_bullet_time&chapter=3&xray=1` · 9 s | not looked into |
| F5 | Corals stick out of the water | Coral Spawning, sideways phone | The scene is squeezed into the top, so the polyps stand above the surface | `844×390` · `/?episode=coral_spawning&chapter=3&xray=1` · 5 s | `computeCoralSpawningActorScreenCoords()`: `190` / `380` px kept free below |
| F6 | Two lines over each other in the side card | Coral Spawning, chapter 3, sideways phone, X-Ray on | "Upward Snow" is printed over "Nights 1–6" | same as F5, right-hand card | the sideways card is lower than its rows need |
| C.261224200714 | Thick, empty seabeds | Electric Ray, Mantis Shrimp, Whale Fall, Hydrothermal Vents, Brinicle | Up to about 30 % of the screen is bare ground; Electric Ray and Mantis Shrimp also sideways | `390×844` · `/?episode=electric_ray_battery` | fixed room kept free below, as in the Dolphin story before |
| F8 | Browser test can fail on a busy machine | `tests/ui/phoneViewContract.ts`, `texts()` | It records drawn text for half a second; if no frame is drawn then, every word counts as missing | Full browser suite while other browser jobs run; seen once | likely: it should wait for a drawn frame |

- **C.261224200710:** `phone-view` /check-code N1, caused by this change. No picture: nothing to see. Not tried with a real screen reader → later: "Yes, 1 to 4 now", the rest later
- **C.261224200711:** `phone-view` /check-code N2, caused by this change. No picture: read in the code → later: "Yes, 1 to 4 now", the rest later
- **C.261224200712:** `phone-view` /check-code N3, caused by this change. No picture: code only → later: "Yes, 1 to 4 now", the rest later
- **C.261224200713:** `phone-view` /check-ui consultation, was there before → later: "Yes, 1 to 4 now", the rest later
- **F5:** `phone-view` /check-ui re-check, was there before → coral-reef-low-on-phones
- **F6:** `phone-view` /check-ui re-check, was there before → coral-reef-low-on-phones
- **C.261224200714:** `phone-view` /check-ui consultation, was there before → later: one piece of work right after Phone view → feature spec `plans/features/low-seabeds` (approved): "seabeds should be a feature enhancement"
- **F8:** `phone-view` /check-feature sign-off, caused by this change. No picture: test only. The next run passed 62 of 62 → dropped: "we can safely drop it. since it was not reproducible"

![C.261224200713: the sign under the labels](C.261224200713-landscape.webp) *844×390 · Swordfish, chapter 3*

![F5 and F6: corals above the surface, two lines over each other in the card](F5-landscape.webp) *844×390 · Coral Spawning, chapter 3, X-Ray on*

![C.261224200714: bare sand below the Electric Ray](C.261224200714-phone.webp) *390×844 · Electric Ray, chapter 1*
