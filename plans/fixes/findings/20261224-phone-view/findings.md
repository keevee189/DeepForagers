# Findings: phone-view, 2026-12-24

| # | Bug | Where | What's wrong | How to see it | Likely cause |
| :-- | :--- | :--- | :--- | :--- | :--- |
| F1 | Card label changes all the time for screen readers | Side cards, upright phone | The button's name holds the live numbers, so a screen reader may read them again and again | `390×844` · `/?episode=gannet_plunge_dive` · focus the small card with a screen reader on | `ts/ui/scenePanels.ts`, `syncSideCard()`: new label with every new value |
| F2 | Close-up leaves room for readouts that are gone | Manta, chapter 3, sideways phone | The filter close-up still moves up for the dive readouts, which are hidden there now | `568×320` · `/?episode=manta_ricochet&chapter=3` · 15 s | `ts/render/mantaPanels.ts`, `mantaRicochetLensRect()` |
| F3 | Two copies of the small card's drawing code | Manta | Nothing to see: `drawMantaNumbers()` repeats `drawSmallCard()` | code only | built one step earlier |

- **F1:** `phone-view` /check-code N1, caused by this change. No picture: nothing to see. Not tried with a real screen reader
- **F2:** `phone-view` /check-code N2, caused by this change. No picture: read in the code
- **F3:** `phone-view` /check-code N3, caused by this change. No picture: code only
