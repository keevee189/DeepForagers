# Findings: low-seabeds, 2026-12-26

| # | Bug | Where | What's wrong | How to see it | Likely cause |
| :-- | :--- | :--- | :--- | :--- | :--- |
| F1 | The sinking whale almost leaves the screen | Whale Fall, chapter 1, sideways phone | For about 6 s only its back shows at the bottom edge; its highlight circle is cut off too | `844×390` · `/?episode=whalefall&chapter=1` · while it sinks | the camera follows a fixed distance behind, too far for a low screen (`computeTargetCameraDepth`, `ts/sim/sceneCamera.ts`) |
| F2 | Two labels fade over each other | Mantis Shrimp, chapter 4, X-Ray on, every screen | "16-Ch Eyes • 3 Pseudopupils" and "Spiral Armor: Zero Fractures!" cannot be read for a moment | `1280×800` · `/?episode=mantis_shrimp_strike&chapter=4&xray=1` · 4 s | not looked into |

- **F1:** `low-seabeds` /check-ui S3, was there before → later: with the story camera, *"we need to redo the camera on the action. lets fix this at that time"*

![F1: only the whale's back is left in the picture](F1-landscape.webp) *844×390 · chapter 1, while it sinks*

- **F2:** `low-seabeds` /check-ui N1, was there before

![F2: the two labels on the same place](F2-desktop.webp) *1280×800 · 4 s into chapter 4*
