# Phase 2: spec trace for `global-ui-audit-and-guards`

- **Reviewed:** `da25f64`, in the worktree on `20261208-global-ui-audit-and-guards-review`, plus agents repo `91be94b`, the `origin/main` tip.
- **How to read the evidence:**
  - `SKILL:<n>` = line `<n>` of `/home/antigravity_users/agents/skills/check-weekly/SKILL.md`.
  - `UI:<n>` = line `<n>` of `…/check-ui/SKILL.md`.
  - `D:<n>` = line `<n>` of `plans/fixed/global-ui-audit-and-guards/DESIGN.md`.
  - `shots/` are the screenshots in this report folder.
- **Statuses:** `built`, `partial`, `missing`, `changed` (built differently from the spec).

## Requirement table

| R# | Requirement (short) | Status | Evidence | Note |
| :-- | :-- | :-- | :-- | :-- |
| R1 | Skill lives only in the agents repo; project-agnostic and user-neutral | **built** | `~/.claude/skills` → `/home/antigravity_users/agents/skills` (symlink, Dec 3). `git ls-files` in this repo shows no check-weekly copy. `grep -i "vijay\|deepforagers\|episode\|diver"` on SKILL: 0 hits. | The only project hint is the example URL `127.0.0.1:8123` (`SKILL:7`), which is now your port. Cosmetic. |
| R2 | Flags: `--picks` (small-N fallback), `--minutes` (scaling), `--dry-run` (no writes), `--skip-smoke` (dry-run only; overhead 2, `M<3` warning, `phase1=max(1,M−2)`) | **built** | `SKILL:8–11`, `14–20`, `64–65`, `110`. Exercised in this review: `--picks 2 --minutes 15 --dry-run` gave the expected budget and picks, and wrote nothing (`phase1-walk.md` § Dry-run guarantee check; LEDGER sha256 unchanged). | `--skip-smoke` not exercised. Its text matches D:53 and the Decision Log (D:41). |
| R3 | Budget ≤ 45 (3/35/5/2); `pick_budget` formula + grace; outer cut order | **changed** (minor) | `SKILL:13–24`. The cut order step 2 is "last **scored pick's** mobile pass" (`SKILL:23`), while D:57 says "last **Deep Story's** mobile pass". | The SKILL wording is better (it is generic), but D:57 was never updated. **Spec correction.** |
| R4 | Clean-tree pre-flight + `-dirty` tag | **built**, design flaw | `SKILL:31`, D:71. `git status --porcelain` treats **untracked** report folders as dirty (this review: `?? plans/code_reviews/…`). The Dec 7 run is already recorded `0625fd3-dirty` (`LEDGER.md` row 1). | See critique C5. 1 of 1 recorded runs is `-dirty`. |
| R5 | Last-run anchor = last `Open`/`Override` row; Run #1 is a baseline with T = 0 | **partial** | `SKILL:33–34`. `git merge-base --is-ancestor 0625fd3 HEAD` succeeds, but `git diff --name-only 0625fd3-dirty..HEAD` fails with *"fatal: ambiguous argument '0625fd3-dirty..HEAD': unknown revision"*. Neither SKILL nor D:72 says to strip `-dirty`. | Will hit every run after a dirty one. **Should-Fix** (skill text). |
| R6 | `smoke_command` is required and fail-closed | **built** | `SKILL:36–39`. `tests/ui/smoke.ui.ts:310–331` prints `UI_SMOKE_SUMMARY` only `if (booted)`. My first run today, with no Chromium, emitted **no** summary (41 cancelled, exit 1), so the skill hard-stops as designed. | Verified live, both the failing and the passing path. |
| R7 | Weighted breaker, triage table, short-circuit row unless override | **built** (untested live) | `SKILL:41–48`, `CONFIG.md` weights and threshold. Score 0 in both real runs. | Short-circuit only "simulated" (D:218) by a script that no longer exists (see R21). |
| R8 | Global Churn banner | **built** | `SKILL:42`. This review's banner: `ts/app.ts, ts/ui/controllers.ts, ts/renderer.ts, ts/atlasMap.ts, styles.css` (`phase1-walk.md`). | |
| R9 | S / T / C formulas | **built as specified; T is ineffective** | `SKILL:52–54`. This week T = 3 for **all 32** experiences. Both group rules fired from one fix, `795ff41 fix(xray-pill-followup): implemented`, which touched `ts/divers.ts`, `ts/episodes.ts`, `ts/render/divers.ts`, `ts/render/episodes.ts`, `ts/render/episodesShared.ts` (plus sensoryReef and hudLayout). Over the last 2 weeks, **every** 7-day window (8 of 8) fired both group rules: `ts/divers.ts` group 9–20 commits per window, episodes group 32–58. | Exactly the "constant that cancels out" that D:35 claims scoped T avoids. **Should-Fix (design)**; critique C1. |
| R10 | Picks: min 1 per group + 2 pooled + 1 rotating, plus tie-breakers | **built** | `SKILL:57–70`. Dec 7 picks recomputed by hand from scratch: beaked_whale (Heroes floor, alphabetical among seven 13s), cuttlefish_hypnosis (Deep floor), dolphin_mud_ring and electric_ray_battery (pooled 14s), barreleye_thief (rotating, alphabetical). **They match** `plans/weekly_checks/20261207/report.md:31–37`. | Tie-breaks resolved alphabetically in 5 of 5 slots on Dec 7 and 2 of 2 today. Critique C2. |
| R11 | Confirm gate shows triage, churn banner and pick table | **built** | `SKILL:72–73` (columns include `Busiest Ch`). | |
| R12 | Phase 1 content: Ch1–4, X-Ray fit, collisions, replay, fact card, Gemini, physics, identity; 10 s solo smoothness + comparison; 15–20 s metered audio + pause/exit stop; phone `busiest_ch`; hubs incl. SHELL_CACHE | **built in skill; partly carried out in the Dec 7 run** | `SKILL:77–97`. **Dec 7 report** (`plans/weekly_checks/20261207/report.md`), per pick, see "Dec 7 run" below. Today: `phase1-walk.md`, `shots/*`. | The Dec 7 run took 35–60 s per pick against a 6 min box, and its report shows no per-chapter, fact-card or Gemini evidence. Today's walk did 77 / 64 s, scripted. |
| R13 | Phase 2: trace, escaped gate, smoke assertion | **built** | `SKILL:99–106`. The Dec 7 report has `file:line`, `Escaped:` and 3 guard candidates (`report.md:50, 56, 62, 68, 72, 96–99`). | None of the 3 guard candidates was added to `tests/ui/smoke.ui.ts` (its 10 `it(...)` blocks at `:334–888` are unchanged in topic). |
| R14 | Phase 3: report contents + ledger row; "findings become fix specs" | **partial**: the loop is not closed | `SKILL:108–127`. Report and ledger written Dec 7. **None of the 4 Dec 7 Must-Fix items became a fix spec.** `plans/fixes/` holds only `FIX_TEMPLATE.md`, and `git grep` finds no follow-up. Must-Fix #4 (`index.html:484–485`, legend `Foraging Heroes (5)` / `Deep-Sea Stories (12)`) is **still on screen** today (`shots/hubs-atlas-legend-still-5-12.png`; DOM shows both items visible). `const pillY = 94` is still at `ts/render/episodes/sensoryReef.ts:2987, 3006, 4386, 4405, 6128, 6147`. | **Must-Fix (process)**: the check's output goes nowhere. Critique C7. |
| R15 | CONFIG.md matches D §2.2 | **built** | `diff` of the D:117–173 code block against `plans/weekly_checks/CONFIG.md`: **identical**. | |
| R16a | Inventories return 8 / 24 | **built** | The CONFIG node commands print 8 DiverSpecies and 24 RareEpisodeId (owner report, step 9). | |
| R16b | Scoped-T renderer rules cover every episode exactly once | **built** | 5+4+4+5+6 = 24, no duplicates (CONFIG lines vs RareEpisodeId list). | |
| R16c | Busiest-chapter overrides match `ts/episodes.ts` | **built** | Replay chapters: thresher `ts/episodes.ts:370–374` (Ch3 'Sonic Whip & Slow-Mo Replay'); swordfish `:477` (Ch3 'Bullet-Time'); gannet `:508–512` + `:523` ("Chapter 2's … slow-mo replay", Ch2); cuttlefish `:544–548` (Ch3 '20-Millisecond Harpoon'); mantis `:580–584` + `:1315` (Ch3); electric ray `:652–656` (Ch3 '200-Volt Ambush & Replay'); sailfish `:724–728` (Ch3 'Blink — Slash!'); humboldt `:790` + `:1461` (Ch3); dolphin `:885` + `:917` (Ch3). **All 9 match.** | **However**, the Dec 7 run used `busiest_ch = 3` for `beaked_whale` and `barreleye_thief` (`report.md:33, 37`). Neither is in the overrides, so CONFIG says 1. The run did not follow CONFIG. |
| R16d | `spec_fallback: REQUIREMENTS.md` covers the 10 legacy experiences | **partial** | The legacy 10 (no dedicated DESIGN.md) are exactly whale, seal, weddell, narwhal, brinicle, hydrothermal, whalefall, dvm, bubble_net, brine_pool. But REQUIREMENTS.md mentions `hydrothermal` once (L138) and "Diel" twice (L139+), and **0** canonical IDs for weddell, hydrothermal, whalefall, dvm, bubble_net, brine_pool. There is no per-episode chapter or claim spec, so a walker can't check "built to spec" for those. | Critique C4. |
| R16e | `spec_paths` lookup "by canonical id or folder slug" | **changed / partial** | Of 32 IDs, **slug match**: 7 (penguin, leatherback, beaked_whale, bluefin_tuna, orca_wave_wash, coral_spawning, blue_whale_gulp; `whale` matches 2 wrong folders). **Content match** works for 22 but every ID also matches `screensaver-mode/DESIGN.md`, and `sailfish_invisible_sword` matches 3 episodes. | Needs an explicit `id → folder` map. **Should-Fix**; critique C4. |
| R17 | LEDGER format, rules, 4-walk review | **built** | `plans/weekly_checks/LEDGER.md` (rules block + row 1), D:180–188. | The row counts `4 / 1 / 1`, but the report's "Should-Fix #2" is a pass note ("identity check passed", `report.md:73`), so the real Should-Fix count is 1 and the report tiers mix passes in. Nice-to-have. |
| R18 | check-ui gets the identity check in check 7 | **built** | `UI:52` ("**Identity check (~10 s):** …"). Added in agents `91be94b` (diff `3eb3e72..91be94b`, one line in check 7). | |
| R19 | AGENTS.md weekly section + two-beat habit | **built** | `AGENTS.md:113` (smoke guard), `:114` (two-beat), `:117–120` (weekly section). | |
| R20 | Skill edits committed and pushed in the agents repo | **built**, late | `91be94b` is on `origin/main` (`git branch -r --contains 91be94b` → `origin/main`). Agents status is clean. **Committed 2026-12-07 17:58:08, after** check-code PASS (`80b3610`, 17:45:02) and the last spec edit (`ddea010`, 17:44:10). | check-code reviewed an uncommitted skill, and there's no commit for exactly what it saw. The skill also has no draft history (1 commit). Should-Fix (process); critique C8. |
| R21 | §4 verification claims hold | **partial** | Rows D:217–219 cite `dry-runs-1-to-3.mjs`, which does **not** exist anywhere (`git log --all -- '*dry-runs-1-to-3*'` → empty; `find /` → none), so those 3 PASS rows can't be reproduced. D:220 ("9 min, 4 Must-Fix") matches `report.md:7, 45–69`. D:221 says "375/375". Today it's 383/383, because later features added tests. That's expected. | Should-Fix (evidence). |
| R22 | Moved-out items exist | **built** | `plans/fixed/ui-smoke-guard/`, `plans/fixed/runtime-text-guard/`; Fix 6 at `plans/code_reviews/20261206/DESIGN.md:45` with `tests/pwa.test.ts:62–63` asserting `SHELL_CACHE`; Fix 9 at `…/DESIGN.md:53`; `Record<RareEpisodeId` used in `ts/episodes.ts`, `ts/data.ts`, `ts/routing.ts`, `ts/screensaver.ts`, `ts/ui/sceneText.ts`, `ts/render/episodes.ts`. | |
| R23 | Critique of the DESIGN across revisions | **see `design-critique.md`** | `design-history/01–16`, `INDEX.md`. | |
| R24 (extra) | Track declaration per the AGENTS.md fixes workflow | **changed** | D:18 says "Neither A nor B". `plans/fixes/FIX_TEMPLATE.md:12` allows only A / B / Both, with N/A per track. | Nice-to-have spec correction: "Both — each track N/A: process and config only". |

## Adversarial checks (as requested)

### a. Dec 7 run: was R12 actually done in the time?
The per-pick times were 36.8 / 60.4 / 58.3 / 46.5 / 35.0 s (`report.md:33–37`). The 6 min box was used at about 10–17 %.

| R12 item | Evidence in the Dec 7 report |
| :-- | :-- |
| Ch 1–4 walked | **Not shown.** Repros cite Ch3 only (`?…&chapter=3&xray=1`). |
| X-Ray fit/proportions | Partly, Ch3 X-Ray pills on 4 picks (findings #1–#3, Nice-to-have beaked_whale). |
| Collisions | Yes, Ch3 only. |
| Replay beats | Yes, cuttlefish and electric ray Ch3 replay pills. |
| Fact card | **Not shown** for any pick (only the generic line at `:73`). |
| Gemini relevance | **Not shown** per pick (generic line at `:73`). |
| Physics vs claims | **Not shown.** |
| Identity check | One summary line for all 5 (`:73`). |
| Solo smoothness 10 s + comparison | Yes, table `:83–92`, all "not measurable" (SwiftShader). |
| Metered audio 15–20 s | Peak and clipping only (`:85–89`). No silence-gap or bed-vs-voice numbers. One "pause check OK" on beaked_whale. **No exit-stop check.** |
| Phone pass on busiest_ch | Yes for cuttlefish, electric ray, barreleye and dolphin. beaked_whale is mentioned. **Wrong chapter** for beaked_whale and barreleye (3 vs CONFIG 1). |
| Shared hubs | Atlas (found #4) and SHELL_CACHE. **No reel, no Story Archive evidence.** |

Doing all of R12 in 35–60 s is only possible when scripted. The report shows it was mostly a Ch3 deep-link sweep. The DESIGN §4 row "PASS, 9 min" counts this as meeting the spec without checking what was skipped.

### b. Anchor commit
`0625fd3` **is** an ancestor of HEAD. `git diff --name-only 0625fd3-dirty..HEAD` → `fatal: ambiguous argument '0625fd3-dirty..HEAD': unknown revision or path not in the working tree.`

### c. Order of check-code vs the skill commit
- `ddea010` 17:44:10 (last skill-flag spec change) → `80b3610` 17:45:02 (check-code re-check PASS recorded) → agents `91be94b` 17:58:08 (skill first committed).
- The skill file's mtime is 17:43, so the committed text is probably what check-code read. There's no committed copy to diff against, so that can't be proven.

### d. A3 / T flattening
- **This week:** the files that fired the rules were `ts/divers.ts`, `ts/render/divers.ts` (Heroes) and `ts/episodes.ts`, `ts/render/episodes.ts`, `ts/render/episodesShared.ts` (Deep Stories), all from `795ff41` / `5adec96` (xray-pill-followup).
- **Last 2 weeks:** 15 active days. The Heroes rule fired on 11 days, the Deep Stories rule on 14. In every 7-day window ending 2026-12-01 … 12-08, both rules fired (Heroes 9–20 commits, Deep 32–58).

### e. R16
See R16c–e above.

| ID | Spec that lookup finds |
| :-- | :-- |
| penguin | slug → diver-b-emperor-penguin |
| leatherback | slug → diver-a-leatherback-turtle |
| beaked_whale | slug → **FUTURE_EPISODES**/diver-c-cuviers-beaked-whale (shipped, not archived) |
| bluefin_tuna | slug → diver-d-pacific-bluefin-tuna |
| orca_wave_wash, blue_whale_gulp, coral_spawning | slug |
| barreleye_thief … dolphin_mud_ring (15 episodes) | content grep only, plus a false hit on screensaver-mode |
| whale | slug matches **wrong** folders (diver-c-cuviers-beaked-whale, episode-11-blue-whale-gulp) |
| seal, weddell, narwhal, brinicle, hydrothermal, whalefall, dvm, bubble_net, brine_pool | none, so REQUIREMENTS fallback, which is thin for 6 of them |

### f. Bluefin Ch2 "badge over dock" (from phase1-walk)
**Retracted as a finding.** The gold chip is not a Tier-3 spotlight badge.
- It is the Story Archive fly-out animation: `ts/ui/controllers.ts:381` calls `_animateStoryToArchive(outgoing.title, outgoing.icon)`, defined at `ts/ui/controllers.ts:428` and added in `d65a90e` on 2026-11-27, before this feature. It moves the outgoing beat's title from the dock to the archive button.
- It looks like an overlap because two consecutive bluefin beats share the same title: `ts/divers.ts:2179` (`diveStart`, 🌡️) and `ts/divers.ts:2137` (80 m milestone, ⚙️). Both are `'1st Dorsal & Pectorals Folded Flush'`, from `8b2f3f1` on 2026-12-05. So the outgoing chip flies over an identical incoming headline.
- Verdict: pre-existing, not this feature. **Nice-to-have (copy):** give the 80 m milestone its own title. It escaped text-review because duplicates across beats are not flagged.

### g. A9: `npm run stop`
`package.json:23` is `"stop": "pkill -f '[d]ist-server/server.js' || pkill -f '[h]ttp.server 8123' || true"`. It matches by process name, not port, so it kills every worktree's server. README `:116` recommends it, and `:122` gives the port-specific alternative `fuser -k 8123/tcp`. Pre-existing, not this feature. **Should-Fix (dev tooling):** make `stop` port-aware, e.g. `fuser -k ${PORT:-8123}/tcp`.

### Retractions and corrections to phase1-walk.md
- **A6 (audio unmeasurable):** the Dec 7 run *did* measure non-zero peaks in the same container (`report.md:85–89`, peaks 0.0017–0.0824). So my zero reading is most likely **my instrumentation** (a wrapper on `AudioNode.connect`), not the headless rig. The skill still has no rule to tell an instrument failure from real silence, so A6 stands as a skill gap. The claim "audio is unmeasurable here" is withdrawn.
- **Bluefin badge Should-Fix:** retracted; see f.
- **Missed in my hubs pass:** the Dec 7 Must-Fix #4 legend `(5)/(12)` is still live (`shots/hubs-atlas-legend-still-5-12.png`). I didn't catch it in Phase 1, which is a lesson about how shallow a scripted hubs pass is.
