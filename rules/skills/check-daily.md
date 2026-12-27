# DeepForagers Project Addendum — `/check-daily`

**This file switches the collecting branch on** (Vijay, 2026-12-26: *"Yes, switch it on"*). Finished features and episodes go into `<YYYYMMDD>-feature`, and only `/check-daily` (`$AGENT_HOME/agents/skills/check-daily/SKILL.md`) brings them into the day branch. Specs, tools, bug runs and single fixes go into the day branch as before. Without this file everything goes there.

- **The usual evening:** `/check-daily` by hand, about 4 pm, in the agent that did **not** build the features; then `/wrap-daily`. The nightly timer is off.
- **All tests:** `npm run typecheck && npm run build && npm test`, then the whole browser suite, `npm run test:ui:built`, about 2 minutes, never in parts picked by name.
- **Ports and browsers of the reviewers:** the exceptions in `AGENTS.md`, *Local Servers* and *Browser Testing Rules*.
- **To try out everything finished today:** `http://localhost:8124` (Claude's) or `http://localhost:8129` (Antigravity's). The last report of a merge names the one that is up to date.

## The always-on servers
`$AGENT_HOME/agents/tools/live.mjs` reads these lines, so keep their form. Without them there are no such servers.
- `live_ports`: `claude 8124`, `antigravity 8129`
- `live_build`: `npm run build`
- `live_serve`: `node --env-file-if-exists=.env dist-server/server.js` (it must not build: the port is away until it answers)
