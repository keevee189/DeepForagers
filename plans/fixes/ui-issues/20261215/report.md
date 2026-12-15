# UI issues — 2026-12-15

Open issues found on 2026-12-15 that aren't fixed yet, kept here so they can be fixed later through the normal fix workflow (`plans/fixes/<id>/` or a micro card in `plans/fixes/micro/`).

**Source:** Claude's final-gate check-ui for phase 6 of [`split-giant-files`](../../shipped/split-giant-files/DESIGN.md) (light walk on port 8124, branch `20261215-refactor-plan-phase-6` at `fbb71a1`). The issue existed before the split. It is not a regression.

**Repro setup:** `npm run build`, then `PORT=8124 node --env-file-if-exists=.env dist-server/server.js` (use your own agent port). Stop it with `fuser -k 8124/tcp`.

| # | Experience | Viewport | Tier | Status | Escape gate |
| :-: | :--- | :--- | :--- | :--- | :--- |
| 1 | `narwhal` | desktop 1280×800, hunt phase | Should-Fix (copy) | Open | text review (missed) |

## 1. `narwhal`: the hunt spotlight names the wrong prey

- **Repro:** open `http://127.0.0.1:8124/?diver=narwhal` at 1280×800 and play to the hunt phase, until the tusk-tap spotlight card appears.
- **Expected:** the spotlight text matches the prey being caught on screen.
- **Actual:** the card says the tusk tap stuns "Arctic cod", but the target being caught at that moment is an Armhook Squid.
- **Root cause:** not traced yet. Likely the spotlight copy is fixed at "Arctic cod" while the hunt target is picked from the narwhal's prey list. Search for the "Arctic cod" spotlight string in `ts/sim/` and `ts/data.ts` / `ts/content.ts`.
- **Fix direction:** make the copy follow the current target (or name prey generically), or make the tusk-tap beat always target Arctic cod. Check the science claim either way (narwhals are documented tusk-tapping Arctic cod).
- **Card size:** micro card, local-ok once Qwen restarts.
