# DeepForagers Project Addendum — `/check-daily`

**This file switches the collecting branch on** (Vijay, 2026-12-26: *"Yes, switch it on"*). Finished features, episodes, bug runs and single fixes that can wait go into `<YYYYMMDD>-feature`, and only `/check-daily` (`$AGENT_HOME/agents/skills/check-daily/SKILL.md`) brings them into the day branch. Urgent fixes for bugs in the day branch go into the day branch (and from there into `<YYYYMMDD>-feature`); specs, tools and micro batches go into the day branch as before. Without this file everything goes there.

- **The usual evening:** `/check-daily` by hand, about 20:00, in either agent (better in the one that `night checker` names); then `/wrap-daily` about 22:00. The nightly timer is off.
- **A quick bug run after the wrap** belongs to the next day: its fixes go into the new `<YYYYMMDD>-feature` and are checked the next evening.
- **A fix that must go into `main` the same evening** is made before the wrap, and then `/check-daily` runs once more.
- **At coffee time:** `/check-daily --tests`, only when Vijay types it or says that he is getting coffee and the tests can run. It runs *All tests* below on the day's `<YYYYMMDD>-feature`, about 2 minutes, and changes nothing. The reviews of the features leave the whole essential browser suite out, so this is where a broken test shows up before the evening.
- **All tests:** `npm run typecheck && npm run build && npm test`, then the essential browser suite, `npm run test:ui:built`, never in parts picked by name, plus any new `tests/exhaustive/` unit or browser tests added by the day's fixes. In the evening always, also if it has passed at coffee time. A red essential test stops `/check-daily` (after running a failed browser test alone three times to rule out *unreliable*).
- **Nothing is taken out by itself:** a critical problem holds `<YYYYMMDD>-feature` (features included) with a new card on the day branch; a leftover goes in with its own new card. Only Vijay decides `night accept` or `night revert-fix`.
- **One browser test alone,** after it has failed: the line `browser_own` in [`verify-build.md`](verify-build.md), with its name.
- **Ports and browsers of the reviewers:** the exceptions in `AGENTS.md`, *Local Servers* and *Browser Testing Rules*.
- **To try out everything finished today:** `http://localhost:8124` (Claude's) or `http://localhost:8129` (Antigravity's) or `http://localhost:8130` (Codex's) or `http://localhost:8131` (Grok's). The last report of a merge names the one that is up to date.

## The always-on servers
`$AGENT_HOME/agents/tools/live.mjs` reads these lines, so keep their form. Without them there are no such servers.
- `live_ports`: `claude 8124`, `antigravity 8129`, `codex 8130`, `grok 8131`
- `live_build`: `npm run build`
- `live_serve`: `node --env-file-if-exists=.env dist-server/server.js` (it must not build: the port is away until it answers)
- `night_timer`: `off`
- `remind_check`: `20:00`
- `remind_wrap`: `22:00`

## Sound and smoothness (`tools/measure.mjs`)
`$AGENT_HOME/agents/tools/measure.mjs` reads these lines, so keep their form.
- `measure_url`: `/?episode=<id>`
- `measure_chapter_url`: `/?episode=<id>&chapter=<ch>`
- `measure_chapters`: `4`
- `measure_baseline_url`: `/`
- `measure_default_duration`: `135`
- `measure_duration_cmd`: `node -e "const fs=require('fs'),p=require('path'),m={};for(const f of fs.readdirSync('ts/episodes')){if(!f.endsWith('.ts'))continue;const s=fs.readFileSync(p.join('ts/episodes',f),'utf8');for(const x of s.matchAll(/kind:\s*'([^']+)'[\s\S]{0,120}?duration:\s*(?:storyClockDuration\([^,]+,\s*(\w+)\)|(\w+))/g)){const c={};for(const k of s.matchAll(/const\s+(\w+_DURATION_SEC)\s*=\s*(\d+)/g))c[k[1]]=Number(k[2]);const d=x[2]||x[3];if(d&&(c[d]||/^\d+$/.test(d)))m[x[1]]=c[d]||Number(d);}}const sc=fs.readFileSync('ts/episodes/storyClock.ts','utf8');for(const x of sc.matchAll(/(\w+):\s*\{\s*elapsedKnots:\s*\[([^\]]+)\]/g)){const k=x[2].split(',').map(Number).filter(Number.isFinite);if(k.length)m[x[1]]=k[k.length-1];}console.log(JSON.stringify(m));"`
- `measure_min_clip_sec`: `1.0`
- `measure_jump_worse_db`: `6`
- `measure_busy_stories`: `mantis_shrimp_strike`, `cuttlefish_hypnosis`, `electric_ray_battery`, `thresher_whip`
- `measure_smooth_sec`: `8`
- `measure_max_stories`: `8`
- `measure_sound_concurrency`: `5`
- `measure_smooth_bad`: `90`
- `measure_smooth_noticeable`: `95`
- `measure_smooth_small`: `99`
- `measure_smooth_drop`: `5`
- `measure_stall_ms`: `100`
- `measure_silence_sec`: `8`
- `measure_silence_worse_sec`: `1`
- `measure_jump_db`: `12`
- `measure_clip_peak`: `0.99`
- `measure_end_quiet_sec`: `4`
