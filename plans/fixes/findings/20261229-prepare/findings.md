# Findings: prepare, 2026-12-29

| # | Bug | Where | What's wrong | How to see it | Likely cause |
| :-- | :--- | :--- | :--- | :--- | :--- |
| C.261228223258 | "Ring Size" touches its value | Mud-Ring Dolphin, chapter 2, upright phone | The small card reads "Ring SizeWhipped (~3.5 m)" | `390×844` · `/?episode=dolphin_mud_ring&chapter=2&xray=1` · 17 s | `ts/render/sideCards.ts`: the card is 178 px wide, which leaves 2 px |
| C.261228223259 | Labels cover the mud bank sign | Mud-Ring Dolphin, chapters 1 and 2, sideways phone | "Melon" and "Lungs" lie over the corners of "CARBONATE MUD BANK · 0.6 M", for about 80 s | `844×390` · `/?episode=dolphin_mud_ring&chapter=2&xray=1` · 17 s | `dolphinMudRing.ts` draws the sign before the labels, which do not know about it |
| C.261228223300 | Two signs for the 8 m ring, one over the other | Mud-Ring Dolphin, chapter 2, every screen | "~8 m Carbonate Silt Ring" and the fainter "~8 M SILT RING" show together for about 4 s; on a computer the first covers the second. Then "Melon" covers its corner for about 18 s | `1280×800` · `/?episode=dolphin_mud_ring&chapter=2&xray=1` · 17 s | `dolphinMudRing.ts` draws the small sign, `episodeSpotlights.ts` has the other. Suggested: remove the small one |
| C.261228223757 | Passing animals cover the small panel in other stories | Whale Fall and Hydrothermal Vents, sideways phone | A red anemone covers "Scavengers" for some seconds; at the vents, a small fish covers "Vent" for a moment | `844×390` · `/?episode=whalefall&chapter=2&xray=1` · 5 to 8 s; `/?episode=hydrothermal&chapter=2&xray=1` · 16 s | `ts/renderer.ts` draws the small panel before the animals in every story but the Brinicle |
| C.261228224221 | Badge covers the start of "Beaked Whale" | Atlas, Americas & Hawaii, wide maps | The "4" badge of Gulf & Florida lies over the "B" of the name | `1280×800` · `/?atlas=americas_hawaii&test=true` · all the time. On a phone: open the region upright, then turn | `computeAtlasClusterLayout`, wide maps: the spacing does not know how wide the group's circle and badge are |
| C.261229010740 | Splash words jump in dives | Sperm Whale and Narwhal dives, phones | "WHOOSH!" stands above "SPLASH!"; when "SPLASH!" goes, it drops 31 px (43 px sideways). Right after that "Ready!" shows above "WHOOSH!" for only about 0.2 s and drops too, which looks as if it went away and came back lower | `390×844` · `/?diver=whale&xray=1&test=true` · 6 to 7 s. Only on `20261229-feature` so far | `ts/render/phoneSplash.ts`: in a dive, the place of the second word is not stored. Words live 3 s and the breaths come every 1.4 s, so they overlap. Card point: a word must not jump |
| C.261229010741 | "Press X" on phones, which have no X key | Labels in 20 stories, also some story and fact card texts | "Eye Heater • Press X" and 62 more labels ask for a key that a phone does not have | `390×844` · `/?episode=swordfish_bullet_time&chapter=2&xray=0` · 4 s | Fixed texts: `xrayOffBadgeText` in `ts/sim/episodeSpotlights.ts` (63), "Clear Blood • Press X" in `ts/sim/wildlife.ts`, 8 in `ts/ui/episodeChapterStory.ts`, 4 in `ts/episodeFeatureFacts.ts` |

- **C.261228223258:** seen by Claude in the pictures for `bug-run --qualify`, 2026-12-28, was there before. Picture on the card → dolphin-ring-size-touches
- **C.261228223259:** seen by Claude in the pictures for `bug-run --qualify`, 2026-12-28, was there before. Picture on the card → dolphin-mud-bank-sign-covered
- **C.261228223300:** seen by Claude in the pictures for `bug-run --qualify`, 2026-12-28, was there before → later: "Only A and B"
- **C.261228223757:** `brinicle-panel-above-animals` seen by Claude while preparing it, 2026-12-28, was there before → small-panel-above-animals
- **C.261228224221:** `atlas-indo-pacific-pin-overlap` seen by Claude while preparing it, 2026-12-28, was there before → later: part of atlas-clear-initial-focus ("drop it.")
- **C.261229010740:** `splash-word-free-corner` seen by Claude after the bug run, 2026-12-29, caused by the fix. Vijay, 2026-12-29, on listing it: "yes..". After his video: "the splash messages are all over. ready comes goes, away , comes back down a bit later" → splash-one-at-a-time
- **C.261229010741:** seen by Vijay, 2026-12-29, was there before. Vijay: "we should change that to press X if we detect keyboard or x-ray icon if there is no keyboard". Note by Claude: a browser cannot say for certain whether a keyboard is there; the app already asks `(hover: none)` to tell touch screens apart → press-x-on-phones

![C.261228223300: one sign covers the other](C.261228223300-desktop.webp) *1280×800 · 17 s*

![C.261228223757: an anemone over the panel in Whale Fall, a fish over the panel at the vents](C.261228223757-landscape.webp) *844×390 · Whale Fall at 8 s, Hydrothermal Vents at 16 s*

![C.261228224221: the badge of Gulf & Florida lies over the B of Beaked Whale](C.261228224221-desktop.webp) *1280×800 · all the time*

![C.261229010740: WHOOSH above SPLASH, then lower; Ready above WHOOSH, then lower](C.261229010740-landscape.webp) *From his video, sideways · Sperm Whale dive, about 1.8 s from the first to the last picture*

![C.261229010741: Eye Heater, Press X, on a phone](C.261229010741-phone.webp) *390×844 · Swordfish, chapter 2, X-Ray off, at 5 s*
