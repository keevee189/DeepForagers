# Findings: prepare, 2026-12-29

| # | Bug | Where | What's wrong | How to see it | Likely cause |
| :-- | :--- | :--- | :--- | :--- | :--- |
| C.261228223258 | "Ring Size" touches its value | Mud-Ring Dolphin, chapter 2, upright phone | The small card reads "Ring SizeWhipped (~3.5 m)" | `390×844` · `/?episode=dolphin_mud_ring&chapter=2&xray=1` · 17 s | `ts/render/sideCards.ts`: the card is 178 px wide, which leaves 2 px |
| C.261228223259 | Labels cover the mud bank sign | Mud-Ring Dolphin, chapters 1 and 2, sideways phone | "Melon" and "Lungs" lie over the corners of "CARBONATE MUD BANK · 0.6 M", for about 80 s | `844×390` · `/?episode=dolphin_mud_ring&chapter=2&xray=1` · 17 s | `dolphinMudRing.ts` draws the sign before the labels, which do not know about it |
| C.261228223300 | Two signs for the 8 m ring, one over the other | Mud-Ring Dolphin, chapter 2, every screen | "~8 m Carbonate Silt Ring" and the fainter "~8 M SILT RING" show together for about 4 s; on a computer the first covers the second. Then "Melon" covers its corner for about 18 s | `1280×800` · `/?episode=dolphin_mud_ring&chapter=2&xray=1` · 17 s | `dolphinMudRing.ts` draws the small sign, `episodeSpotlights.ts` has the other. Suggested: remove the small one |

- **C.261228223258:** seen by Claude in the pictures for `bug-run --qualify`, 2026-12-28, was there before. Picture on the card → dolphin-ring-size-touches
- **C.261228223259:** seen by Claude in the pictures for `bug-run --qualify`, 2026-12-28, was there before. Picture on the card → dolphin-mud-bank-sign-covered
- **C.261228223300:** seen by Claude in the pictures for `bug-run --qualify`, 2026-12-28, was there before → later: "Only A and B"

![C.261228223300: one sign covers the other](C.261228223300-desktop.webp) *1280×800 · 17 s*
