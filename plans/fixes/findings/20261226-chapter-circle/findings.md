# Findings: chapter-circle, 2026-12-26

| # | Bug | Where | What's wrong | How to see it | Likely cause |
| :-- | :--- | :--- | :--- | :--- | :--- |
| F1 | Manta close-up touches upper arrow on 568×320 | Manta Ray, chapter 3, 568×320 sideways | Close-up ends 100 px above bottom, meeting upper arrow | `568×320` · `/?episode=manta_ricochet&xray=1` · chapter 3 | Fixed 168 px height on sub-SE viewport |

- **F1:** `chapter-circle` /check-feature M4, caused by this change → never: Vijay set minimum phone size to iPhone SE (`375×667` / `667×375`), where the close-up already clears the circle by 30 px

![F1: Manta close-up touches upper arrow at 568x320](F1-landscape.jpg) *568×320 · chapter 3*
