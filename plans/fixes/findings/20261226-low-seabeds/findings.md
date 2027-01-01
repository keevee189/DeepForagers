# Findings: low-seabeds, 2026-12-26

| # | Bug | Where | What's wrong | How to see it | Likely cause |
| :-- | :--- | :--- | :--- | :--- | :--- |
| C.261226171006 | The sinking whale almost leaves the screen | Whale Fall, chapter 1, sideways phone | For about 6 s only its back shows at the bottom edge; its highlight circle is cut off too | `844×390` · `/?episode=whalefall&chapter=1` · while it sinks | the camera follows a fixed distance behind, too far for a low screen (`computeTargetCameraDepth`, `ts/sim/sceneCamera.ts`) |
| C.261226171007 | Two labels fade over each other | Mantis Shrimp, chapter 4, X-Ray on, every screen | "16-Ch Eyes • 3 Pseudopupils" and "Spiral Armor: Zero Fractures!" cannot be read for a moment | `1280×800` · `/?episode=mantis_shrimp_strike&chapter=4&xray=1` · 4 s | not looked into |
| C.261226171008 | The shrimp's tail is cut off at the left | Mantis Shrimp, chapter 1, upright phones | Up to about 25 px of the tail are off the screen for the first 7 s | `390×844` · `/?episode=mantis_shrimp_strike&chapter=1` · 2 s | the scene's middle is too far left for the start (`computeMantisActorScreenCoords`, `arenaCenterX`) |
| F4 | A line in the side card runs over its box | Mantis Shrimp, chapter 3, desktop and sideways phone | "REWINDING 2.7 MS STRIKE…" touches the edges of the small box in "STRIKE & STRAIN" | `844×390` · `/?episode=mantis_shrimp_strike&chapter=3` · 7 s | not looked into |

- **C.261226171006:** `low-seabeds` /check-ui S3, was there before → later: part of `story-camera`, *"we need to redo the camera on the action. lets fix this at that time"*

![C.261226171006: only the whale's back is left in the picture](C.261226171006-landscape.webp) *844×390 · chapter 1, while it sinks*

- **C.261226171007:** `low-seabeds` /check-ui N1, was there before (first answer, later: "we can leave 27 for later.") → label-swap-overlap

![C.261226171007: the two labels on the same place](C.261226171007-desktop.webp) *1280×800 · 4 s into chapter 4*

- **C.261226171008:** `low-seabeds` /check-feature M1, was there before (about 79 px then) → later: part of `story-camera`, *"our animation on mobile portrait mode is not focused on the center of the story. This will get fixed when we address that."*

![C.261226171008: the tail at the left edge](C.261226171008-phone.jpg) *390×844 · 5 s into chapter 1*

- **F4:** `low-seabeds` /check-feature, was there before → mantis-rewind-pill-fit

![F4: the line in the side card](F4-landscape.jpg) *844×390 · 7 s into chapter 3*
