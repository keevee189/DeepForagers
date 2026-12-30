# DeepForagers Project Addendum — `/wrap-daily`

DeepForagers-only settings for global `/wrap-daily` (`$AGENT_HOME/agents/skills/wrap-daily/SKILL.md`). Its script reads this file, so keep the form of the lines. *(Local server ports live in `AGENTS.md`.)*

## Tests by machine
- **Build and unit tests:** `npm run typecheck && npm run build && npm test`
- **The essential browser suite,** on the build that is there already: `npm run test:ui:built`, never in parts picked by name, plus any new `tests/exhaustive/` tests added by the day's changes. It runs on the clock: `daily timed -- npm run test:ui:built`. A red essential test stops `/wrap-daily` (after running a failed browser test alone three times to rule out *unreliable*).

## Time
- `browser_minutes`: `5` for all browser tests of a wrap together, the suite included

## Files
- `app_files`: `ts/**`, `styles/**`, `audio/**`, `fonts/**`, `icons/**`, `media/**`, `index.html`, `manifest.webmanifest`
- `always_changed`: `ts/pwa.ts` (every change raises the cache version there, so it says nothing about where two changes meet)

## The bag: main paths that the browser suite does not take
Only whether they work. How they look, and how smooth they are, is checked elsewhere.

| Bag test | What | Scenes |
| :--- | :--- | :--- |
| `story-end` | play the story to its end card, sped up if there is a way | `Deep Stories` |
| `sound` | there is sound: background and narration are not silent, and pause stops them | `any` |
| `new-breath` | a dive with a second trip: surface, breathe, dive again | `Heroes` |
| `voice` | ask a question with `?test=true&mockVoice=1` | `any` |
| `quiz` | the quiz from the first question to the result | `Deep Stories` |
| `stamp` | finish the story and find its stamp in the passport | `Deep Stories` |
