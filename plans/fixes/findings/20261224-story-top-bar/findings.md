# Findings: story-top-bar, 2026-12-24

| # | Bug | Where | What's wrong | How to see it | Likely cause |
| :-- | :--- | :--- | :--- | :--- | :--- |
| F1 | Empty caption at 2× | Any story, captions on, speed 2× | Only the "CC" sign shows; no words, though the voice is off too | `390×844` · `/?episode=hammerhead_breath_hold&chapter=4&speed=2` · from the start | `REQUIREMENTS.md` asks for it: captions are cleared at 2× |

- **F1:** `story-top-bar` /check-ui N1, was there before → dropped: fixed, b32010c

![F1: the CC sign with no words beside it](F1-phone.jpg) *390×844 · chapter 4 at 2×*
