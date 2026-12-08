---
name: check-ui
description: Outside review. Uses the running app at a live URL, like a tester who never saw the code, to check it is built to DESIGN.md and REQUIREMENTS.md with no rendering, layout, performance or console issues. Read-only.
---
Act as an exacting QA tester and UX auditor reviewing the app **from the outside**. Do NOT modify any files. The code is out of scope: the inside view belongs to `check-code`.

**When to run — every sign-off build, not every build:**
- **Feature mode (full run):** once at the end of Phase 2 (an episode's Stage 2 or a fix's implementation), after the final build and checkpoint commit, whenever shipped files changed; then a re-check after any fixes.
- **Merge mode:** after any merge someone is about to approve (e.g. the day-branch merge gate before `main`, or a fix merged straight into a branch), on that clean build. See **Merge mode** at the end.
Never during design stages, and not after every development build.

Arguments, in order: `<feature-folder>` (e.g. `plans/FUTURE_EPISODES/<slug>` or `plans/fixes/<id>`), `<base-branch>`, `<live-url>`. Arguments are positional, in this order; refer to them by name (agents number placeholders differently, so this skill uses none).

**Stay diff-blind.** Do not read code changes (`git diff` with content, `git log -p`, `git show`), and do not read source, test or build files. The only git use allowed is the name-only match check in pre-flight, and its file list is never printed or read beyond the three checks. Your only inputs are the live app and these documents:
- `<feature-folder>/DESIGN.md` (including its Science Claims Table and Standards Compliance section where present),
- repo-root `REQUIREMENTS.md` (plus `<feature-folder>/REQUIREMENTS.md` if present),
- `rules/standards/*.md`, for the behaviour they require on screen.
- `<feature-folder>/text-review.md`, if present: the final on-screen copy, generated before the checkpoint commit.
Read `DESIGN.md` for **behaviour**: skip file names, function names and planned file mappings in it, and never open those files.
If a finding seems to need the code to explain it, report the symptom and leave the cause to `check-code`.

**Pre-flight (stop and ask the user if any step fails):**
1. **Clean tree:** `git status --porcelain`. If dirty, warn and stop unless the user gives an explicit thumbs-up, because the live app would not match a commit. Record `git rev-parse --short HEAD`.
2. **Branch matches the feature (names only, never content).** Let `<slug>` be the last part of `<feature-folder>`. Report only pass/fail for each:
   - the feature folder changed on this branch: `<feature-folder>/DESIGN.md` appears in `git diff --name-only <base-branch>...HEAD`;
   - the commits are about this feature: `<slug>` appears in `git log --format=%s <base-branch>..HEAD`;
   - something shipped changed: at least one path in that name list is a file that ships to users (app code, HTML, CSS, audio, assets), not only plans, docs or tests. If none did, report "N/A — nothing shipped changed" and stop; that is a valid result.
3. **Fresh build of this commit:** run the project's build command (as documented in its `README.md` / `package.json`, e.g. `npm run build`), then load `<live-url>` with a hard reload so no stale bundle or service-worker cache is served. If `<live-url>` is a deployed URL you cannot rebuild, say so and record which build or version it reports. If `<live-url>` does not load, stop.

**Browser:** use whatever browser automation this agent has (a built-in browser pane, a browser extension, Playwright or similar). If none is available, stop and say so rather than reviewing from documents alone.

**Walk the feature** in a browser at **`1280×800`** and **`390×844`** (touch). From `DESIGN.md`, list what should be seen and done, then check each item:
1. **Built to spec:** every chapter/state, label, control, target and flow behaves as `DESIGN.md` and `REQUIREMENTS.md` describe. Note anything missing, extra or different.
2. **Layout & rendering:** HUD and callout clearance and overlaps, clipping at viewport edges, text legibility and contrast, visual glitches, blips or freezes at transitions, and the project's visual standards as seen on screen (e.g. X-Ray layers and labels, callout tiers, depth/lighting rendering).
3. **Smoothness (60 Hz target) & performance:** the app must render at 60 Hz with no glitches or artifacts.
   - **Measure:** in each chapter (or the feature's main states), record ~10 s of `requestAnimationFrame` frame times in the page during normal playback, at `1280×800`, with no tool actions (screenshots, clicks) during the sample. Use the busiest moment of each chapter.
   - **Score:** the **smooth share** = the share of the sample's *time* spent in frames of ≤ 17 ms (the 60 Hz budget plus timer jitter). Weigh by time, not frame count, so one long freeze counts for every frame it swallowed. Frames faster than 60 Hz (120 Hz screens) count as smooth.
   - **Grade:** `≥ 99 %` Excellent · `90–99 %` OK (Should-Fix if any chapter is below 95 %) · `< 90 %` Poor (**Must-Fix**). Separately, any single stall `> 100 ms` during normal playback is **Must-Fix**, whatever the share.
   - **Rule out the test rig:** take the same sample on one unrelated feature or episode from the smoke pass. If it also scores Poor, the tab is probably hidden or throttled: report "not measurable here" instead of a grade, and say why.
   - **Report** a small table: chapter or state · sample length · smooth share · longest frame · grade (plus the comparison row).
   - Also note slow or blocking loads and input lag.
4. **Errors:** zero console errors and page errors, no failed network requests, through the whole walk.
5. **Controls parity:** every keyboard shortcut and control the spec lists, and the touch equivalent on the mobile viewport; `Esc` order; Back/Forward and deep links keep the right state; focus is never left on hidden elements.
6. **Sound, metered (where the app has audio):** you cannot hear, but you can measure. Before the page loads, inject a small script (e.g. a browser init script) that wraps the standard audio APIs: route everything sent to the `AudioContext` destination through an `AnalyserNode`, and log every narration/media clip's play, pause, end and interruption (`HTMLMediaElement` events or `AudioBufferSourceNode` start/stop). Sample the output level ~10×/s through the whole walk and report a per-chapter audio table. Flag:
   - **silent gaps** longer than the spec allows (e.g. the soundscape standard's limits), outside declared hush windows;
   - **clipping:** peaks at or near full scale;
   - **loudness jumps** between chapters or at cues, and a **bed too loud for the voice** (level during narration vs the bed level just before it starts, as a hint);
   - **narration cut off or overlapping:** a clip stopped before its natural end, or two playing at once;
   - **sound that won't stop:** audio after pause, after leaving the feature, or after the completion chime plus any quiet window the spec sets;
   - **audio that never starts** after the first tap/click, or audio requests that fail (check 4).
   What a meter cannot judge — whether a cue *sounds* right, the subjective mix — goes into a **"Listen checks for you"** list with chapter and timestamp. Those items are never marked as passed.
7. **On-screen science:** every on-screen number, label, fact card and narration line or caption matches the wording of a `Use` / `Hedge` row in the Science Claims Table. Hedged claims must read as hedged, and none may appear as a hard HUD number. Include claims that only appear in rare states (behind a click, mobile-only, mid-chapter telemetry) and anything assembled at display time (units, rounding, joined text). `check-code` checks the claims in code; verify wherever you can. (Verifying the sources is not your job: that happened in design.) Where the design has a final copy (a Copy Deck section in `DESIGN.md`, and a generated `<feature-folder>/text-review.md`), the screen must show that copy word for word; any line the text review listed as not checked by its tool (e.g. story cards, fact cards, canvas callouts) is yours to read on screen. **Identity check (~10 s):** verify that the active HUD zone/location pill, brand or header subtitle, AI/assistant drawer header and intro, and telemetry labels all belong to **this** species/subject and **this** place (zero leftover copy or numbers from another experience, and no `Cut`/`Refuted` claims).
8. **Regression smoke pass:** the landing page and Atlas or equivalent hub load, one or two unrelated features or episodes still start and play, and a deep link plus Back works. Do this even when the spec looks narrow.

**Report format (shared with `check-code`):**
- **Must-Fix:** visibly wrong against the spec, broken flow, console error, overlap that hides content, a wrong or unhedged claim. Blocks archival.
- **Should-Fix:** real but non-blocking (friction, minor jank, small layout issues).
- **Nice-to-have:** polish.

Each finding is a reproducible bug report: viewport, chapter/state, steps, expected (cite the `DESIGN.md` / `REQUIREMENTS.md` / standard line), actual, and a screenshot where visual. No `file:line`: you have not read the code. Say "none" for an empty tier; do not pad.

End with a **Verdict** line:
- `PASS` — no Must-Fix.
- `PASS AFTER FIXES` — Must-Fix items exist but are small and clear. This is **not** a pass: archival stays blocked until a re-check turns it into `PASS`.
- `FAIL` — Must-Fix items need rework or a spec change; run a full review again afterwards.

Then give a ready-to-paste review row for `DESIGN.md`:
`| \`/check-ui <feature-folder> <base-branch> <live-url>\` | <verdict> | <date> | Reviewed <short-sha> (built from <short-sha>); Must-Fix: <n>; deferred: <items or none> |`

**Re-check mode (after `PASS AFTER FIXES`):** when the user asks for a re-check and names the reviewed commit, do not repeat the whole review. Run pre-flight again (including the fresh build), then check only the Must-Fix items (repeat each repro), plus the smoke pass; stay diff-blind. If every Must-Fix holds and nothing new broke, give the updated row with both commits:
`| \`/check-ui <feature-folder> <base-branch> <live-url>\` | PASS | <date> | Reviewed <reviewed-sha>, fixes verified at <new-sha>; deferred: <items or none> |`
Otherwise keep the verdict, list what still fails, and stop.

**Merge mode — `/check-ui --merge <base-branch> <live-url>`:** for a merge about to be approved (e.g. a day branch into `main`). There is no single feature folder, and the risk is features that pass alone but clash together.
1. **Pre-flight:** clean tree; record HEAD. Find the features merged since `<base-branch>` by **names only**: the `DESIGN.md` files under `plans/` that appear in `git diff --name-only <base-branch>...HEAD`. If no shipped file changed, report "N/A — nothing shipped changed" and stop. Then a fresh build and hard reload, as above. Stay diff-blind.
2. **Walk:** the full regression smoke pass (check 8); then for **each merged feature**, a short walk from its `DESIGN.md` at `1280×800` (every chapter or state once) plus its first chapter at `390×844`, watching built-to-spec basics, layout overlaps, errors (check 4), smoothness on its busiest chapter (check 3, with the comparison sample) and metered audio (check 6). Look hardest at places where two merged features meet (shared HUD, navigation, audio, shared pages).
3. **Report** as above (tiers, repro reports, verdict), with one smoothness/audio row per merged feature. Give a review row for the project's merge record (e.g. the day's worklog), if it keeps one:
`| \`/check-ui --merge <base-branch> <live-url>\` | <verdict> | <date> | Built from <short-sha>; features: <slugs>; Must-Fix: <n>; deferred: <items or none> |`

