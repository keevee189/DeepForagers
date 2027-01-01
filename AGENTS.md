# DeepForagers — Project Standards & Permanent Agent Rules

> Global guardrails (Default to Ideation, Confirm Before Modifying Files, Explicit Overrides, standard `rules/` + `plans/` layout, Daily Branch Rhythm, Commit Attribution) and the four lifecycle skills (`/ideate`, `/build`, `/verify-build`, `/ship-build`) live in `$AGENT_HOME/agents/AGENTS.md` and `$AGENT_HOME/agents/skills/`. This file holds **DeepForagers-only always-on rules**.

## Workflow & Project Skill Addenda (`rules/skills/`)
Every global lifecycle skill automatically loads its matching DeepForagers addendum when it runs:
- **`/ideate`** → [`rules/skills/ideate.md`](rules/skills/ideate.md) (Hero Divers & Rare Ocean Episodes `1a/1b/1c`, `preview-base.html`, narration timing, Copy Deck §10b, pinned exemplars; templates: [`plans/episodes/DESIGN_TEMPLATE.md`](plans/episodes/DESIGN_TEMPLATE.md) & [`plans/fixes/FIX_TEMPLATE.md`](plans/fixes/FIX_TEMPLATE.md))
- **`/build`** → [`rules/skills/build.md`](rules/skills/build.md) (`audio/narration/`, `npm run text-review`, Beat 1 `smoke.ui.ts` contract cases, DeepForagers test suites)
- **`/verify-build`** → [`rules/skills/verify-build.md`](rules/skills/verify-build.md) (orchestrates `/check-code` & `/check-ui`; Beat 2 smoke-test habit)
- **`/check-daily`** → [`rules/skills/check-daily.md`](rules/skills/check-daily.md) (switches the collecting branch for features on; run before `/wrap-daily`)
- **`/wrap-daily`** → [`rules/skills/wrap-daily.md`](rules/skills/wrap-daily.md) (the five minutes for the browser tests, the bag, the commands for all tests). It ends the day and brings it into `main`; after a good wrap the next day's branches are there, else `/prepare-daily` makes them

**Micro-card gate:** Specs in `plans/fixes/micro/<id>/` (`plans/fixes/micro/README.md`) run in batches via `/build-micro-batch` → Gate 1 (*"Spec approved"*) → Gate 2 (*"Run the batch"* / `/run-micro-batch`) → `/check-micro-fixes`, which archives and merges what passed into the day branch (status via `/check-micro-batch`; batch records in `plans/fixes/micro/batches/`); a final-`PASS` `` `/check-micro-fixes <batch>` `` row replaces per-card `/check-code`.

## Technical Standards (`rules/standards/`)
Before designing, implementing, or modifying any **Hero Diver**, **Rare Ocean Episode**, **Radiographic X-Ray**, **on-canvas callout/telemetry**, or **narration/animation timeline**, read and follow every standard below:

- **`rules/standards/x-ray-spec.md`** — 5-layer Radiographic Glass X-Ray visual & anatomical language (never opaque FLIR; translucent cyan glass shell + articulated skeleton/internal structure + canonical organ colors + upright museum pills).
- **`rules/standards/canvas-callouts-spec.md`** — 4-tier on-canvas messaging hierarchy, bundled fonts (`Nunito`/`Outfit`/`Chewy`), centralized 4-slot `SceneLabelManager` (`ts/render/sceneLabels.ts`), unified 3 s `Chewy` splash messages, live numbers only in panels at `≤ 2 Hz` (`ts/ui/panelCadence.ts`), and live-HUD exclusion (`layoutXrayOrganPills()`).
- **`rules/standards/episode-pacing-and-continuity-spec.md`** — Universal narration headroom (`≥ 1.5 s` hard floor; `≥ 3.0 s` target for new/widened episodes via `EPISODE_STORY_CLOCKS`), `state.time`-driven continuous living/ambient motion, fluid completion with and without voice, and $C^0$ continuity across all chapter boundaries.
- **`rules/standards/episode-platform-and-ux-spec.md`** — Mandatory platform & UX for every episode: progress rail and Chapter Circle (`1–4`), HUD panels that open big and shrink after 5 s (desktop and tablet), mobile panel parity for every desktop panel (`sideCards.ts` / `divePanels.ts`), once-only completion with triple chime and summary modal, Atlas geo-pin, Story Dock (Story Panel setting) → Story Archive → Gemini Dive Story Log, Gemini context & 3 starter chips, keyboard/controls parity, 12 chapter-synced spotlights, 3–4 clickable targets with fact cards, and an Ocean Reel screensaver clip (`SCREENSAVER_CLIPS`).
- **`rules/standards/high-speed-replay-spec.md`** — Forensic two-pass replay for ballistic/sub-half-second skills (`< ~0.5 s`): unfiltered `1.0×` Real-Speed action first (motion-blur + aftermath beat), then `↺ Rewind` (`u: 1 → 0` + cyan flash), then `↺ Slow-Mo Replay` via one shared zero-buffer pure `evaluate<Action>(strikeU)` evaluator.
- **`rules/standards/dimensional-rendering-spec.md`** — Depth & form for natural rendering: Tier A hero, Tier B supporting actors, Tier C background with depth haze; water column gradient/light shafts/waterline band; one consistent light source; X-Ray-compatible fading; cached crowd sprites. §3.5 makes **2.5D world depth & ecosystem parity mandatory for all new episodes and Hero Divers** (`ts/render/depth25d.ts`, once-cached bokeh/bloom sprites, synced `projectCreatureScreenX` / `computeCreatureDepth` hit-testing).
- **`rules/standards/episode-soundscape-spec.md`** — Living, truthful episode sound: declared in `EPISODE_SOUNDSCAPE` (`ts/soundscape.ts`), 4-layer depth-gliding habitat bed, quiet `state.time`-timed incidental cues (`≤ 6 s` sunlit / `≤ 8 s` twilight & abyssal gaps, declared hush windows only), species-correct synths, no made-up vocalizations (animal calls need Science Claims rows), mix budget (incidental `≤ 0.06`, bed `≤ 0.07`, 4 voices), replay Beat A+B hushed / Beat C soft, quiet until chime + 3 s at completion. Enforced by `tests/soundscape.test.ts`.

> **Living Directory Rule:** Any new `rules/standards/*.md` — or breaking API change to an existing standard — is automatically binding and must update `AGENTS.md`, `plans/episodes/DESIGN_TEMPLATE.md`, and any active template-era `plans/episodes/*/DESIGN.md` in the same change (enforced by `tests/standards-sync.test.ts`).

## Local Servers
| Port | What | Who starts and stops it |
| :--- | :--- | :--- |
| `8123` | Vijay's own, for his manual checks | only Vijay. Agents **never** start, stop or test against it |
| `8124` | the newest `<YYYYMMDD>-feature`, always: every finished feature | Claude, only with `live.mjs` |
| `8129` | the same | Antigravity, only with `live.mjs` |
| `8130` | the same | Codex, only with `live.mjs` |
| `8131` | the same | Grok, only with `live.mjs` |
| `8125` | opencode | opencode |
| a free random port | every other run of Claude, Antigravity, Codex or Grok: builds, reviews, bug runs, `/wrap-daily` | the run that started it, by its process id |

- **The always-on servers:** `node $AGENT_HOME/agents/tools/live.mjs up --agent <claude|antigravity|codex|grok>`, after everything that moves `<YYYYMMDD>-feature` (the skills say when). Each agent looks after its own port and never touches another's. After a merge by the other agent, yours is behind until your next run. The ports and commands for the script are in [`rules/skills/check-daily.md`](rules/skills/check-daily.md): another agent joins with one more entry there and in this table.
- **"Your own port"** in any skill means a free random port: `node $AGENT_HOME/agents/tools/check-features.mjs desk` names one. Never one of the fixed ports above, also while nothing runs there. Start the server from the folder under test, `PORT=<port> node --env-file-if-exists=.env dist-server/server.js`, and stop it at the end.
- **Review rows** record whose server was used; `tests/review-rows.test.ts` enforces this for active specs (`per Vijay` is the only exception).
- **To try out a build before the merge,** agents run `node $AGENT_HOME/agents/tools/live.mjs show --repo <worktree>` (free random port, same link until archived) and print **Try it here: `http://localhost:<port>`**; `hide` stops it when archiving.

> **Overrides global §1/§3 stop command:** Agents never run `npm run stop` in DeepForagers because it kills every `dist-server` on the machine (Vijay's `:8123` and the always-on servers too). Stop only a server that you started, by its process id, never by its port. (opencode: only what runs on `8125`.)

**Reviewers started by `/check-features` or `/check-daily`:** each gets a port of its own for as long as its review takes, so that it disturbs neither a build nor another reviewer, and starts its server from its own worktree.

**Every `/check-ui` run** starts the version it is testing on a free random port. To compare with the version before the change, it uses its own agent's always-on server, but only if exactly the right version runs there, and never stops or changes it for that. Otherwise it starts the old version itself on another random port.

**`tools/measure.mjs` (sound and smoothness)** may use temporary random ports for the version now and the version before, and stops both by their process ids. Never `:8123`.

## Browser Testing Rules (All `/check-ui` Runs)
Applies whenever `/check-ui` runs (via `/verify-build`, `/wrap-daily`'s browser tests, `/check-micro-fixes`, `/check-app-health`, `/check-feature`, or standalone):
- Regular browser checks use the built-in browser. **Exception, reviewers started by `/check-features` or `/check-daily`:** each uses its own headless Playwright browser, with the graphics chip where there is one, because several reviewers cannot share the built-in one.
- Never record from a real microphone in a headless or webview browser.
- For voice questions, choose by what you are checking. The on-screen states of a turn and the `0` / `1` voice-limit options: `?test=true` and `?test=true&mockVoice=1` (no microphone, Playwright, or live Gemini connection needed). The microphone path itself, and touch long-press: `check-ui/SKILL.md`'s Playwright + Chrome fake-media recipe. Both count as `PASS (simulated input)`; one real-phone row always stays with Vijay.
- Test long-press gestures with explicit `pointerdown` → `wait` → `pointerup` (or `K` key `keydown` → `wait` → `keyup`), never `click()`.
- When `page.evaluate` is unavailable (e.g. `webview_browser`), read `#app`'s `?test=true` telemetry attributes (`data-raf-smooth-pct`, `data-raf-max-ms`, `data-raf-samples`) for `T5` 60 Hz smoothness.
- Agent rigs throttle rAF: headless Chromium draws with SwiftShader (no real GPU), and a hidden built-in browser pane runs as a background page. **Only in a run that measures smoothness** (`check-ui`: only if the change touches it or Vijay asks; `/check-app-health`: always): take the Atlas baseline comparison sample first. If it is throttled, sample one other screen, as `check-ui` says, because the Atlas may be slow itself (if the Atlas is what you test, compare it with the build before the change). Only if both are bad, do no feature smoothness testing, mark the smoothness row `BLOCKED (rig-throttled rAF)`, not a finding, and hand Vijay the manual check (`:8123/?test=true`, read `#app` `data-raf-smooth-pct` on the screen under test vs. the Atlas). His real-GPU result decides the row (`PASS (Vijay accepted: T<n>)`).

## Periodic Audits (Global Skills)
- **Weekly Whole-App Check (`/check-app-health`):** Run by hand once a week on the active day branch after merges. Config: [`plans/weekly_checks/CONFIG.md`](plans/weekly_checks/CONFIG.md); ledger: [`plans/weekly_checks/LEDGER.md`](plans/weekly_checks/LEDGER.md); reports: `plans/weekly_checks/<YYYYMMDD>/report.md`.
- **Second Review (`/check-feature`):** Run right after a build has passed, or weeks after a feature shipped, in a fresh session by a thinker (or, if the builder ran on that same model, the other agent's thinker). It only reports; the builder fixes (`/verify-build --answer <report>`), and the reviewer signs off. Spec: [`plans/fixes/shipped/check-feature-skill/DESIGN.md`](plans/fixes/shipped/check-feature-skill/DESIGN.md).
