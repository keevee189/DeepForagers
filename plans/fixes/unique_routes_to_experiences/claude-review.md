# Review: Unique Routes to Experiences

- **Reviewed:** 2026-12-02, branch `20261202_unique_routes_to_experiences` (uncommitted working tree)
- **Against:** [DESIGN.md](DESIGN.md), `git diff`, live site at `http://localhost:8123/`
- **Checks:** `npm run typecheck && npm run build && npm test` — all pass (188 tests). Deep links load the right view.

**Verdict:** Not ready to archive. Back/Forward around the Field Guide restarts the running dive, and deep links override the user's saved X‑Ray setting. Both were reproduced in the browser.

---

## 1. Correctness & edge cases

**Confirmed in the browser**

- **Back/Forward on the Field Guide restarts the dive.** Loaded `?episode=thresher_whip`, jumped to Ch 3, opened the guide (F), pressed Back. The guide closed and the episode restarted at Ch 1. Forward does the same. DESIGN.md §4.3 says this transition should only close the guide. Cause: the `popstate` handler (`ts/app.ts:881`) calls `_applyRoute`, which always calls `startNewTrip` for diver/episode routes (`ts/app.ts:3560`, `ts/app.ts:3572`) without checking whether that experience is already running.
- **A deep link turns off a saved X‑Ray setting.** With X‑Ray saved as on, refreshing `?episode=thresher_whip` turns it off; `/` keeps it on. Cause: `route.xray !== this.state.xrayMode` (`ts/app.ts:3561`, `ts/app.ts:3573`) — with no `xray` param, `route.xray` is `false` and overrides the saved value. DESIGN.md calls the flag "non-destructive". Also happens on every Back/Forward between experiences.
- **Every guide toggle adds a history entry.** Open and close both `pushState` (`ts/app.ts:862`, `ts/app.ts:868`). Six F presses plus one Esc added 7 entries. Combined with the first bug, each Back toggles the guide and restarts the dive.
- **`mode=random` shows the wrong mode.** At `?diver=seal&mode=random` the profile strip highlights "Typical" while the URL says random, and each refresh rolls a different dive (link is not deterministic). Launching from the atlas coerces mode to typical but leaves `selectedMode = 'random'` (`ts/app.ts:308`), so the URL can claim `mode=random` for a typical dive.

**Working as specified**

- Invalid values (e.g. `?episode=constructor`) fall back to `/`.
- Esc from a zoomed atlas region and from the guide syncs the URL.
- `?episode=mantis_shrimp_strike&chapter=3&xray=1` applies Ch 3 and X‑Ray on load.

**From reading the code (not tested)**

- `xray`/`chapter` are stripped from the URL immediately after load because `_buildCurrentRoute` hardcodes `xray: false, chapter: null` (~`ts/app.ts:3500`). A refresh loses them. Fine for one-shot test flags, but DESIGN.md should say so.
- The startup `replaceState` (`ts/app.ts:342`) drops every unknown query param, including `utm_*`. Document if intended.

## 2. Flow & intuitiveness

- Back is unpredictable mid-dive: it restarts the experience or reopens a guide the user closed long ago.
- On Landing, F does nothing (keydown returns early outside Escape), though `?view=guide` works there — keyboard and URL disagree.
- Profile strip and URL disagree in random mode.

## 3. Performance

- Nothing heavy in the happy path; `_syncUrl` is cheap.
- The restart-on-popstate bug rebuilds the simulation and re-spawns wildlife needlessly.
- `startNewTrip` calls `_syncUrl('push')` twice (`ts/app.ts:1521`, `ts/app.ts:1540`); the second is a no-op.

## 4. Readability & maintainability

- `_applyRoute`'s diver and episode branches repeat the same init / X‑Ray / chapter block (`ts/app.ts:3553-3579`) and duplicate `onLaunchDiver`/`onLaunchEpisode`. Extract a `_launchExperience(target)` helper.
- The "coerce to typical/deep/sleep" check appears 4–5 times (`ts/app.ts:308`, `1132`, `1259`, `3509`). Use one helper.
- `VALID_EPISODES` / `VALID_ATLAS_CLUSTERS` (`ts/routing.ts:51-77`) restate keys of `EPISODE_CATALOG` / `ATLAS_CLUSTERS`. The `Record<…, true>` typing keeps them complete, so acceptable.
- **Out-of-scope change:** `ts/episodes.ts:536` renames "DeepForagers’" to "Living Ocean Atlas’" in cuttlefish copy. Unrelated to routing; separate commit.
- `_syncUrl` always writes an absolute `/?…`, so sub-path hosting would break. PWA already assumes root hosting; low priority.

## 5. Test coverage & integrity

- `tests/routing.test.ts` covers only the pure parser. Both confirmed bugs live in `_applyRoute` / `_syncUrl` / popstate, which have no tests.
- Untested parser edges:
  - `sleep` and `random` modes don't round-trip (only `typical`, `deep`).
  - `xray=true` alias.
  - Precedence when both `episode` and `diver` are present.
  - `atlas` ignored when `diver` is present.
  - Prototype keys (`__proto__`, `constructor`).
  - `view=other`, `view=guide` without `tab`, chapter values `0`, `5`, `03`.
- `ALL_EPISODES` in the test is hand-copied and will go stale silently; derive from `Object.keys(EPISODE_CATALOG)`.
- DESIGN.md §6 verification (direct loads, Esc chain, Back/Forward) has no automated coverage; needs at least a scripted browser check.

---

## Punch list

### Must-fix

1. Popstate restarts the running dive — make `_applyRoute` compare the target with the current experience and only toggle the guide when they match. `ts/app.ts:881`, `ts/app.ts:3553-3579`
2. Deep link overrides saved X‑Ray — only set it when `xray=1` is present. `ts/app.ts:3561`, `ts/app.ts:3573`
3. Guide open/close floods history — on close, `history.back()` if the previous entry is the parent, else `replaceState`. `ts/app.ts:862`, `ts/app.ts:868`
4. Add tests for route application / popstate: at minimum "guide Back keeps the chapter" and "no xray param keeps the saved setting".

### Nice-to-have

5. Make random mode consistent between URL and profile strip; reset `selectedMode` on atlas launch. `ts/app.ts:308`, `ts/app.ts:3509`
6. Remove duplicate `_syncUrl('push')`. `ts/app.ts:1540`
7. Extract shared launch and mode-coercion helpers.
8. Move the `ts/episodes.ts:536` copy change off this branch.
9. Add missing parser edge-case tests; derive episode list from the catalog.
10. Document in DESIGN.md that `xray`/`chapter` are one-shot and unknown params are stripped.

---

**Environment note:** the in-app browser logs "An unknown error occurred when fetching the script" when registering the service worker, though `/sw.js` returns 200 via curl. Likely a browser-pane limitation, not this change; verify once in a normal browser.
