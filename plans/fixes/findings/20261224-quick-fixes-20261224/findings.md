# Findings: quick-fixes-20261224, 2026-12-24

| # | Bug | Where | What's wrong | How to see it | Likely cause |
| :-- | :--- | :--- | :--- | :--- | :--- |
| C.261224105626 | Barreleye badge jumps sides | Barreleye, chapter 3, desktop and sideways phone | "Nematocysts Deflected Off Dome!" swaps sides four times in 4 s | `1280×800` · `/?episode=barreleye_thief&chapter=3&xray=1` · 19–23 s | not looked into |
| F2 | Empty caption at the start of a dive | Tuna and sperm whale, opened by link, voice off | Only the "CC" sign shows; the opening passage never appears | `390×844` · `/?diver=bluefin_tuna&commentary=0` · from the start | not looked into |
| F3 | Gills sealed and open at once | Hammerhead, chapter 2, phone | For 0.7 s the tag says "GILLS SEALED", the label "Gills: OPEN" | `390×844` · `/?episode=hammerhead_breath_hold&chapter=2&xray=1` · 5 s | not looked into |
| F4 | Microphone sign covers a label | Cuttlefish, chapter 1, sideways phone | After the last voice question, the crossed-out microphone sits on "Coiled Tentacles" | `844×390` · `/?episode=cuttlefish_hypnosis&chapter=1&xray=1&test=true&mockVoice=1` · hold `K`, wait | not looked into |
| C.261224105627 | Labels above the voice panel hide too | X-Ray, sideways phone, voice panel open | A label level with its organ, above the panel, is left out | Not seen in a story; `layoutXrayOrganPills` with a label above the panel | `isAcrossPanel` ignores height |
| F6 | Unused "kame" mode | Story card code | One mode of the Story card text is used only by tests | Read `resolveStoryDockBodyText` | Left over from item 9 |
| F7 | Sailfish badge at a fixed height | Sailfish, chapter 3 | Badge ignores the measured height of the readout bar | `390×844` · `/?episode=sailfish_invisible_sword&chapter=3` | `topBadgeY` is 122 or 106 |
| F8 | Waiting line lost when captions go off | Any story, voice just switched on | The next chapter's line is never spoken | Voice off, wait until the next line waits, voice on, captions off | `setLiveCaptionsEnabled` drops the waiting line |
| F9 | Tuna's chapter name says "24/7" too | Tuna, first 6 s, phone | "KUROSHIO CURRENT • 24/7 RAM SWIM" repeats the gill label or the card. The sleep dive: "24/7 FLOW" | `390×844` · `/?diver=bluefin_tuna&xray=1` · from the start | The chapter name's text, `ts/divers.ts` |

- **C.261224105626:** `quick-fixes-20261224` /check-ui S1, was there before → later: part of the text badge spec, planned for 2026-12-26: "we can tag this fix to that"
- **F2:** `quick-fixes-20261224` /check-ui S2, was there before → dropped: fixed, bf1741a (seen by the re-check)
- **F3:** `quick-fixes-20261224` /check-ui N1, was there before → dropped: "Not a bug: tag and label change about 0.7 s apart while the gills close" (hammerhead-gills-tag-early)
- **F4:** `quick-fixes-20261224` /check-ui N2, was there before → dropped: "Yes, drop and write" (looks solved, the labels are far from Kame now)
- **C.261224105627:** `quick-fixes-20261224` /check-code N1, caused by this change; no picture, found in the code → later: part of the text badge spec, planned for 2026-12-26: "Yes, drop and write"
- **F6:** `quick-fixes-20261224` /check-code N2, caused by this change; no picture, not visible → unused-kame-story-text-mode
- **F7:** `quick-fixes-20261224` /check-code N3, was there before; no picture, found in the code → dropped: "Yes, drop and write" (looks solved, the badge is just below the bar)
- **F8:** `quick-fixes-20261224` /check-code N4, was there before; no picture, sound only → waiting-line-lost-captions-off
- **F9:** `quick-fixes-20261224` /check-ui N3, was there before; no picture, text only → dropped: "Yes, drop and write" (only a repeated phrase)

![C.261224105626: the same badge on the right, then on the left](C.261224105626-desktop.jpg) *1280×800 · two moments in chapter 3*

![F2: the CC sign with no words beside it](F2-phone.jpg) *390×844 · 11 s into the dive*

![F3: the tag says sealed, the label says open](F3-phone.jpg) *390×844 · 5 s into chapter 2*

![F4: the microphone sign on the label](F4-landscape.jpg) *844×390 · after the last voice question*
