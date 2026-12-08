# check-weekly dry run, used as the Phase 1 walk of the `global-ui-audit-and-guards` feature check

**Invocation followed:** `/check-weekly http://127.0.0.1:8124 --dry-run --picks 2 --minutes 15`. The smoke test was run for real; `--skip-smoke` was not used.
**Skill followed:** `/home/antigravity_users/agents/skills/check-weekly/SKILL.md` at agents commit `91be94b` (127 lines). It defers to `check-ui/SKILL.md` for the walk rules.
**Worktree:** `/home/antigravity_users/work/DeepForagers-feature-check`, on branch `20261208-global-ui-audit-and-guards-review` at `da25f64`, the same commit as `20261208`.
**Server:** `PORT=8124 node dist-server/server.js` from the worktree, after a fresh `npm run build`. There is no `.env` in the worktree, so Gemini is offline (test-rig note).
**Browser:** Playwright 1.65.2 driving headless Chromium (Chrome Headless Shell 159.0.8154.6), with `--autoplay-policy=no-user-gesture-required`.
**Date:** 2026-12-08 (UTC times below).

The walk was code-blind: I read no `ts/`, `tests/` or build source, only DESIGN.md, CONFIG.md, LEDGER.md, AGENTS.md, README.md and the skill files. I also skipped Phase 2 (the trace to `file:line`) as the review brief asked, so this dry run stops after Phase 1.

---

## Phase 0: pre-flight, smoke, triage and picks

### Budget (SKILL.md lines 13–20)
- `M = 15` (from `--minutes`), `N = 2` (from `--picks`). `M ≥ 5`, so there is no tight-budget warning.
- `overhead = min(10, max(4, round(15 × 0.22) = 3)) = 4`, so `phase1 = 11`.
- `hubs_reserve = min(4, max(1, floor(11 × 0.12) = 1)) = 1`.
- `pick_budget = max(1, floor((11 − 1) / 2)) = 5 min`. `grace = 1` because `pick_budget ≥ 3`, so the hard stop is 6 min per pick.

### Pre-flight (line 31)
- `git status --porcelain` printed `?? plans/code_reviews/20261208_global-ui-audit-and-guards_feature_check/`, which is this report folder. By the skill's text that counts as a dirty tree, so it should **stop** for confirmation. I treated it as an `Override`, and the run commit would be recorded as `da25f64-dirty` (see A1).
- HEAD is `da25f64`.

### Last-run anchor (line 33)
- There is one LEDGER row, `2026-12-07 | 0625fd3-dirty | 0 / Open`, so `<last-run-commit>` = `0625fd3`. I had to strip the `-dirty` suffix myself (see A2). `0625fd3` is an ancestor of HEAD.
- `git diff --name-only 0625fd3..HEAD` lists 50 changed files.

### Smoke (lines 36–39)
`npm run test:ui` exited 0 after 61 s (that includes its own `npm run build` and `build:tests`):
```
UI_SMOKE_SUMMARY={"passed":41,"failed":0,"counts":{"systemic":0,"crash":0,"interaction":0,"layout":0},"score":0,"threshold":5,"tripped":false}
```

### Triage Table
| Category | Failing Check | Symptom | Weight | Subtotal |
| :--- | :--- | :--- | :-: | :-: |
| systemic | none | none | 5 | 0 |
| crash | none | none | 2 | 0 |
| interaction | none | none | 2 | 0 |
| layout | none | none | 1 | 0 |
| **Total Score** | | | | **0 / 5. CIRCUIT_BREAKER: OPEN** |

### Global Churn banner
Changed since `0625fd3`: `ts/app.ts`, `ts/ui/controllers.ts`, `ts/renderer.ts`, `ts/atlasMap.ts`, `styles.css`.

### Scoped-T matches
Changed files that match a rule:
- `ts/divers.ts` and `ts/render/divers.ts`: `group:Heroes`
- `ts/episodes.ts`, `ts/render/episodes.ts` and `ts/render/episodesShared.ts`: `group:Deep Stories`
- `ts/render/episodes/sensoryReef.ts`: 6 IDs
- `ts/render/hudLayout.ts`: `tag:dense_xray_hud`

So **every one of the 32 experiences gets `T = 3`**, and T adds nothing to the ranking this week (see A3).

### Scores (`S + T + C`)
- `S` for the 5 experiences checked on 2026-12-07: `round(1/7, 1) = 0.1`. `maxExistingS = 0.1`, so never-checked experiences get `S = max(12, 4.1) = 12`.
- Heroes:
  - whale, seal, weddell, narwhal, leatherback and bluefin_tuna: `12 + 3 + 1 = 16`
  - penguin: `12 + 3 + 0 = 15`
  - beaked_whale: `0.1 + 3 + 1 = 4.1`
- Deep Stories:
  - mantis_shrimp_strike, sailfish_invisible_sword and humboldt_squid_double_life (C = 2): **17**
  - thresher_whip, swordfish_bullet_time, gannet_plunge_dive, hammerhead_breath_hold, octopus_long_watch and larvacean_mucus_palace (C = 1): 16
  - the other never-checked episodes (C = 0): 15
  - cuttlefish_hypnosis, electric_ray_battery and dolphin_mud_ring (checked, C = 2): 5.1
  - barreleye_thief (checked, C = 0): 3.1

### Pick selection (lines 63–66)
- `G = 2`, `F = 2`, `R = 1`, so `F + R = 3`. Since `1 < N = 2 < 3`, the compact branch applies: one top pick per group, ordered by each group's top score.
- Deep Stories (top 17) beats Heroes (top 16).
  - Deep Stories have a three-way tie at 17. Staleness (all never checked) and check count (all 0) don't break it, so it goes alphabetical: **humboldt_squid_double_life**.
  - Heroes have a six-way tie at 16, also broken alphabetically: **bluefin_tuna**.

### Pick Table (confirm gate; I proceeded as if confirmed)
| # | ID | Group | Slot | S | T | C | Score | Busiest Ch | Reason |
| :-: | :--- | :--- | :--- | :-: | :-: | :-: | :-: | :-: | :--- |
| 1 | `humboldt_squid_double_life` | Deep Stories | compact top (Deep Stories) | 12 | 3 | 2 | 17 | 3 | never checked; replay_or_zoom + dense_xray_hud; won the 3-way tie at 17 alphabetically |
| 2 | `bluefin_tuna` | Heroes | compact top (Heroes) | 12 | 3 | 1 | 16 | 1 | never checked; dense_xray_hud; won the 6-way tie at 16 alphabetically |

### Phase 0 timing
- Started 16:45:35 UTC. Smoke finished at about 16:46:40. Scoring was done by hand.
- The walk started at 16:50:52, so Phase 0 took about **5.3 min against a 4 min overhead budget**.
- The overrun is mostly a test-rig incident: the 8124 server was killed by an outside `pkill` (see A9) and had to be restarted.

---

## Phase 1: walk (code-blind)

Timing: walk 16:50:52–16:54:01 UTC (3.2 min of the 11 min `phase1` budget).

| Pick | Time used | Budget / hard stop | Overrun |
| :--- | :-: | :-: | :-: |
| humboldt_squid_double_life | 77 s | 5 / 6 min | no |
| bluefin_tuna | 64 s | 5 / 6 min | no |
| comparison sample + shared hubs | 46 s | 1 min reserve | no |

The walk was scripted, which is why it ran far under the time box. A human-paced or agent-paced walk would use more of it.

### Pick 1: `humboldt_squid_double_life` (spec `plans/IMPLEMENTED_EPISODES/episode-22-humboldt-squid/DESIGN.md`)
- **Desktop 1280×800:**
  - Chapters 1–4 all reached with keys `1`–`4`. The dock read `CH 1/4 • THE BREATHLESS BASEMENT`, `CH 2/4 • THE RISE`, `CH 3/4 • FLASH & STRIKE` and `CH 4/4 • DAWN DIVE — THE ESCAPE`, matching the spec's chapter table.
  - Shots: `shots/humboldt_squid_double_life-desktop-ch{1..4}.png`.
- **X-Ray:** the X-Ray is **on by default** (the button reads `X-Ray Physiology: On`, `aria-pressed=true`). Pressing `X` turns it off. So `…-ch2-xray.png` shows the *exterior* view, and ch3 and the busiest-chapter shots show the X-Ray.
  - Organ pills: `Beak • hard tip, soft base`, `3 hearts • copper blood`, `Giant nerve • jet trigger`, `Light organs • glowing skin`. These are the 4 the spec plans. They are upright with leaders and do not overlap.
- **Fact card:** a click at the canvas centre, `shots/…-desktop-factcard-attempt.png`. No card opened. That counts as **not verified**, not as a finding (the hero was not under the click point).
- **Gemini (`G`):** not exercised, because Gemini is offline here. The Story Archive opened the Story Log drawer, headed `Humboldt Squid — The Red Devil's Double Life — Story Log`, with the line *"Gemini chat is currently offline (set GEMINI_API_KEY…)"* (`shots/hubs-story-archive.png`).
- **Identity check:** passes.
  - Header `Humboldt Squid • Gulf of California, Mexico`.
  - Atlas card `Off Santa Rosalía, 27.3°N, 112.2°W`.
  - Zone pill: `Twilight Zone 200–1,000 m` in Ch1–2, `Sunlight Zone 0–200 m` at night in Ch3.
  - Mission card `Humboldt Squid — The Red Devil's Double Life`.
  - No other species' or place's copy seen. No Cut or Refuted wording seen (the spec's Cut rows concern unqualified numbers, and none appeared).
- **Busiest chapter (3):** the smoothness sample read **not measurable here** (see the table below). The replay badges (`REAL SPEED` / `REWIND` / `SLOW-MO`) were not caught in the sampled frames.
- **Phone 390×844:**
  - `&chapter=3` deep link works: it opened `CH 3/4 • FLASH & STRIKE` directly.
  - X-Ray pills are readable and nothing clips at the edges (0 elements overflow the viewport).
  - The zoom ring slightly underlaps the Oxygen (trend) card at top right (`shots/…-phone-ch3.png`). Nice-to-have.
  - The dock text wraps in a narrow ~160 px column, with empty space to its right. Possible Should-Fix for legibility; it needs a human eye.

### Pick 2: `bluefin_tuna` (spec `plans/IMPLEMENTED_EPISODES/diver-d-pacific-bluefin-tuna/DESIGN.md`)
- **Desktop:** phases Surface, Descent, Hunt and Ascent were reached with `1`–`4`. Mode pills `Typical / Deep / Sleep` are present.
  - X-Ray is on by default too, with pills `Hydraulic 2nd Dorsal`, `Rete (+10–20°C)`, `Ram Gills (24/7 swim)`, `Stomach` and `Heart (ambient)`, matching spec §8.
  - The Thermal Engine card (`Muscle +10–20°C / Heart: steady / 2nd Dorsal: CRUISE / Swim: 24/7 Ram`) matches the spec's Tier 4.
- **Identity check:** passes.
  - Header `Pacific Bluefin Tuna • Kuroshio Current`.
  - Atlas card `Kuroshio Current, Off Japan, 34.0°N, 140.0°E`.
  - Mission `Japanese Anchovy` target.
  - The dock reads Kuroshio throughout.
  - No stray sperm-whale or seal copy.
- **⚠ Observation, candidate Should-Fix:** in `shots/bluefin_tuna-desktop-ch2-xray.png`, a story-beat badge `1st Dorsal & Pectorals Folded Flush` is drawn **on top of the Story Dock headline**, at y ≈ 710, so it hides the dock's own title.
  - The spec's Tier 3 placement is *"top-center HUD-safe (y ≥ 100 px)"*.
  - It is transient: it is absent from `…-desktop-ch2.png` taken 2.5 s earlier.
  - It escaped `test:ui`. Phase 2 trace not done, per the brief.
- **Phone, busiest chapter 1:** pills readable. The `24/7 Ram Ventilation` badge and the `Hydraulic 2nd Dorsal` pill sit close together near the waterline but don't overlap. Same narrow dock-text column as Humboldt.

### Smoothness (`check-ui` check 3, solo 10 s samples)
| Sample | Length | Smooth share | Longest frame | Grade |
| :--- | :-: | :-: | :-: | :--- |
| humboldt ch3 | 10 s | 0.1 % | 116.8 ms | not measurable here |
| bluefin ch1 | 10 s | 0.0 % | 116.7 ms | not measurable here |
| comparison: `whale` | 10 s | 5.8 % | 66.7 ms | Poor, so the rig is the cause |

Headless Chromium uses software GL and runs at about 18–30 fps. Because the comparison sample is also Poor, the skill's rule says to report "not measurable here".

### Metered audio (`check-ui` check 6)
| Sample | Peak | Mean RMS | Clipping | Longest silence | Clips started |
| :--- | :-: | :-: | :-: | :-: | :--- |
| humboldt ch3, 18 s | 0.000 | 0.0000 | 0 | 16.8 s | yes (narration buffers 22.0 s, 14.0 s, 22.2 s) |
| bluefin ch1, 18 s | 0.000 | 0.0000 | 0 | 16.9 s | yes (13.6 s, 10.9 s) |
| pause (Space), 3 s | 0 | 0 | 0 | full | |
| exit (Esc to Atlas), 4 s | 0 | 0 | 0 | full | |

Narration and SFX buffer sources *start* (logged), but the analyser at the destination reads exact zero. That means the audio is **not measurable in this rig**, not silence in the app (see A6). Every audio row therefore goes to "Listen checks for you".

### Shared hubs (desktop, plus the Atlas on phone)
- **Atlas:** world view loads (`shots/hubs-atlas-world.png`, `shots/hubs-atlas-phone.png`). Cluster clarity looked fine; not a deep check.
- **Ocean Reel (`V`):** opens full screen. At 14 s it showed the barreleye clip, with its `FLUID SHIELD DOME` and `THROUGH THE EMERALD LENS` labels (`shots/hubs-reel-14s.png`). `Esc` returned to `/`.
- **Story Archive:** opens the Gemini Story Log with the current beat (`shots/hubs-story-archive.png`).
- **Service worker:** registered, scope `/`, active. Cache keys `deepforagers-shell-v102` and `deepforagers-audio-v2`, the same after a reload.
- **Console, page errors and failed requests:** **0** across the whole walk.

### Findings (dry run; Phase 2 trace not done)
- **Must-Fix:** none.
- **Should-Fix:** the Bluefin Descent story-beat badge covers the Story Dock headline (desktop, Ch2, transient; spec Tier 3 says `y ≥ 100`). Escaped `test:ui`.
- **Nice-to-have:**
  - The Humboldt phone zoom ring underlaps the Oxygen card.
  - On phone, the dock text column is narrow on both picks.

### Listen checks for you
- Humboldt ch3: replay beats, whether the A/B/C hush is audible, and whether the narration clip (22 s) is cut by the replay.
- Bluefin ch1: the hydraulic surge and burst cues. No fish vocalisation should be heard (soundscape standard).
- Pause and exit: does all sound stop on `Space` and on `Esc` to the Atlas?

### Dry-run guarantee check
- Before and after: `git status --porcelain -- plans/weekly_checks` is empty both times.
- `plans/weekly_checks/` holds only `20261207/`, `CONFIG.md` and `LEDGER.md`.
- `LEDGER.md` sha256 `7b51935f…5708e` is unchanged.
- **No** `plans/weekly_checks/20261208/report.md` was written. ✔

---

## Where the skill text was ambiguous or could not be followed

| # | SKILL.md line | Issue |
| :-: | :-: | :--- |
| A1 | 31 | **Any** untracked file counts as a dirty tree, including the report folder of the review running the check, or `plans/code_reviews/*` from another tool. The 2026-12-07 run is already recorded `-dirty`. There is no carve-out for untracked report folders, so the "dirty" state is likely to become routine and the `-dirty` tag will stop meaning much. |
| A2 | 33 | The anchor is "the most recent `Open`/`Override` row", but the skill never says to strip the `-dirty` suffix from `Commit` before running `git diff`. Row 1 is `0625fd3-dirty`, so a literal `git diff 0625fd3-dirty..HEAD` fails. On a dirty run, the diff also misses the uncommitted changes that were walked. |
| A3 | 53 + CONFIG | `group:Heroes` and `group:Deep Stories` fire on **any** edit to `ts/divers.ts` or `ts/episodes.ts`, and those change in almost every feature. This week every experience got `T = 3`, which is the "constant that cancels out" the Decision Log said scoped T would avoid. |
| A4 | 52 | `S = round(days/7, 1)` gives `0.1` one day after a run, while never-checked experiences get `12`. Combined with A3, the picks are decided only by C and then **alphabetical order**: humboldt over mantis and sailfish, bluefin over five other heroes. "Purely data-driven" fairness is in practice alphabetical until the never-checked pool is exhausted, which takes about 6 weeks at 5 picks per week. |
| A5 | 85 | "match canonical `<id>` or folder slug": the folder slugs (`episode-22-humboldt-squid`, `diver-d-pacific-bluefin-tuna`) never equal the canonical ID, so this needs fuzzy matching. A content grep for the ID also hits `screensaver-mode/DESIGN.md`. CONFIG should carry an explicit `id → folder` map, or say "grep DESIGN.md titles". |
| A6 | 89–91 | Audio metering has no rig-sanity rule like smoothness's comparison sample. In headless Chromium the analyser reads 0 while clips are playing, so a literal reading would report "silent gap 16.8 s" as a Must-Fix. Add: "if the analyser reads exact 0 while clip-start events fire, report audio not measurable". |
| A7 | 89 | Smoothness: on headless software GL every sample is Poor, so the check returns "not measurable" on every automated run. The skill doesn't say which browser or GPU mode is expected. |
| A8 | 92 | `&chapter=<busiest_ch>` is offered as "e.g.", but it isn't documented in README or REQUIREMENTS. It worked for Rare Episodes (opened CH 3/4). For heroes I couldn't confirm whether it is honoured, because busiest = 1 = the default. |
| A9 | 76 (`check-ui` pre-flight, "restart the local server") | Not a skill-text issue but a process trap. `npm run stop` is `pkill -f '[d]ist-server/server.js'`, which kills **every** DeepForagers server on the machine, including other worktrees' servers on other ports. Another session's restart of the main checkout's server killed this walk's 8124 server mid-run (it exited with 143). |
| A10 | 64–66 | The compact branch (`1 < N < F + R`) does not say whether `min_per_group` still applies, or what happens when N > G while still below F + R. Only harmless at N = 2. |
| A11 | 82–83 | The skill's Phase 1 is "code-blind", but with `--dry-run` "runs Phases 0–2 live". This brief skipped Phase 2, which is fine. The skill does not say whether a dry run's Phase 2 may be skipped to save budget. |
| A12 | 88 (X-Ray) | "Check X-Ray layers (`X`)" assumes `X` turns the X-Ray *on*. In this app the X-Ray is **on by default**, so pressing `X` once shows the exterior view. Minor, but it cost one mislabelled screenshot. |
