# Phase 3: drift hunt for `global-ui-audit-and-guards`

## Unrequested behaviour
| # | What | Where | Verdict |
| :-: | :-- | :-- | :-- |
| D1 | The Dec 7 run deep-linked with `&chapter=3&xray=1`. Neither param is documented in README, REQUIREMENTS or the skill (the skill offers `&chapter=` only as "e.g.", `SKILL:92`). | `plans/weekly_checks/20261207/report.md:47, 53, 59` | Harmless, but the walk depends on undocumented routes. Document them, or say "use the chapter stepper". |
| D2 | The Dec 7 run used `busiest_ch = 3` for picks that CONFIG sets to 1 (beaked_whale, barreleye_thief). | `report.md:33, 37` vs `CONFIG.md` "Busiest Mobile Chapter Overrides (default: 1)" | The walker drifted from the config. That could be the right call (Ch3 is busier for both), but then CONFIG is wrong and should list them. |
| D3 | The report puts pass notes in finding tiers ("Should-Fix 2: identity check passed", and Nice-to-haves that are praise). | `report.md:73, 76–77` | It inflates the ledger's `Should` count (`4 / 1 / 1` should read Should = 1 real). Nice-to-have. |
| D4 | The skill's example URL is `127.0.0.1:8123`. | `SKILL:7` | Cosmetic; since today, 8123 is reserved for your manual checks. |

There's no unrequested behaviour in shipped app code: the feature changed only `AGENTS.md`, `plans/weekly_checks/*` and the DESIGN (`git show --stat b634aae 589f4b6 ddea010`).

## Shared-code side effects
| Shared file | Who else uses it | Spot-check |
| :-- | :-- | :-- |
| `check-ui/SKILL.md` check 7 (identity line, `UI:52`) | Every feature's Stage-2 review, `/check-ui --merge`, `/check-feature`, `/check-weekly` | Exercised in this review on 2 experiences; both passed. No conflict with check 7's other rules. |
| `AGENTS.md:113–120` | Every agent session (Claude and Antigravity) | The two-beat habit (`:114`) adds work to every Phase 2. Fine. |
| `tests/ui/smoke.ui.ts` (from the prerequisite `ui-smoke-guard`) | Day-branch merge gate, Phase 0 | Ran 3 times today: 41/41. Prints the summary only when booted (`:310`), which fits fail-closed. |
| `package.json:23` `stop` (pre-existing) | Every session on this machine | Broke this review's server mid-walk (exit 143). Not this feature's file, but `/check-weekly` and `check-ui` tell agents to restart servers, which makes the collision more likely. |

## Later commits that touched the footprint
| Commit | What | Verdict |
| :-- | :-- | :-- |
| `795ff41` fix(xray-pill-followup): implemented | 12 files incl. `ts/divers.ts`, `ts/episodes.ts`, `ts/render/*`, `ts/render/hudLayout.ts`, `ts/renderer.ts` | Harmless to this feature's files. But it is the one commit that set **T = 3 on all 32** experiences this week, so it **exposes R9's design flaw** (T flattening). It did **not** fix the Dec 7 `pillY = 94` Must-Fixes: they are still at `sensoryReef.ts:2987, 3006, 4386, 4405, 6128, 6147`. |
| `5adec96` fix(xray-pill-followup): archive | Small cross-file updates | Harmless. |
| `375aa70` Merge 20261207 into the imple branch | 18 files | Harmless (a catch-up merge). |
| `6b91dee` fix(check-feature-skill): implemented | `AGENTS.md` +6 lines (`/check-feature` section) | Harmless: it adds a sibling section after `:120` and doesn't change the weekly text. |
| `3643d0d` fix(check-feature-skill): archive | Fixes the `AGENTS.md` link | Harmless. |
| agents `3eb3e72` (Dec 7 11:16) check-ui reads text-review | `check-ui/SKILL.md` | **Predates** this feature's skill commit, so not "later". The identity line was added on top of it. Harmless. |

**Later rot:** none of the later commits broke R1–R22. The rot is the other way: this feature's own Dec 7 findings were never acted on (R14).
