# DeepForagers Project Addendum — `/wrap-daily`

DeepForagers-only settings for global `/wrap-daily` (`$AGENT_HOME/agents/skills/wrap-daily/SKILL.md`). Its script reads this file, so keep the form of the lines. *(Local server ports live in `AGENTS.md`.)*

## Tests by machine
`npm run typecheck && npm run build && npm test && npm run test:ui:built`. The last one is the whole browser suite on the build that is there already: about 2 minutes, never in parts picked by name.

## Limits: at most this many tests
- `fix`: `3`
- `feature`: `5` (also an episode)
- `global`: `6` scenes, one size each
- `global_from`: `6` scenes that a feature's own files belong to (`plans/weekly_checks/CONFIG.md`, *Scoped T Rules*) make it global
- `bag`: `5` once per wrap
- `whole_wrap`: `30`

## Files
- `app_files`: `ts/**`, `styles/**`, `audio/**`, `fonts/**`, `icons/**`, `media/**`, `index.html`, `manifest.webmanifest`
- `always_changed`: `ts/pwa.ts` (every change raises the cache version there, so it says nothing about where two changes meet)
- `panel_files`: `ts/ui/**`, `ts/render/sideCards.ts`, `ts/render/divePanels.ts`, `ts/render/hudLayout.ts`, `styles/**`, `index.html` (a change here gets one test on a sideways phone)

## The bag: what the browser suite does not do
| Bag test | What | Scenes |
| :--- | :--- | :--- |
| `story-end` | play the story to its end card, with sound on | `Deep Stories` |
| `sound` | measure its sound for 15 to 20 s: silence, clipping, voice against background | `any` |
| `smoothness` | measure 10 s of normal play, after a comparison sample | `any` |
| `new-breath` | a dive with a second trip: surface, breathe, dive again | `Heroes` |
| `voice` | ask a question with `?test=true&mockVoice=1` | `any` |
| `quiz` | the quiz from the first question to the result | `Deep Stories` |
| `stamp` | finish the story and find its stamp in the passport | `Deep Stories` |
