# Fix Spec: Bug pictures on cards, and a card step for late reviews (`bug-pictures-and-cards`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implemented | 2026-12-22 | Vijay: *"Spec approved"* |
| 2a — Build & Polish | Done | 2026-12-22 | Vijay: *"Start implementation"*; *"Ready for review"*. Branch `20261222-bug-pictures-and-cards`, a worktree in both repos. Trigger was *"Start implementation"*. Starts only after `tools-build-track` is merged in both repos (it changes five of the same files) |
| 2b — Checkpoint & Review | PASS | 2026-12-22 | `fa6cf07`, `agents@6825ed3` (`fix(bug-pictures-and-cards): implemented`). Reviewer: Antigravity. Review findings fixed in `4e51597`, `agents@48295c4`; re-check PASS |
| Archived | Implemented | 2026-12-22 | Vijay: *"Verified, archive the fix"*; for the agents repo's `main`: *"Yes, merge it"* (merged as `agents@48295c4`) |

- **Track:** `Process / Tooling`
- **Source:** Chat with Vijay, 2026-12-22.

## 1. Problem & Root Cause
1. **Cards have no pictures.** `/check-ui` asks for "a screenshot where visual" with each finding, but nothing says where to save it, and no open card has one. The bug is seen during the check; the card is often written later, by another agent, when the moment is gone.
2. **Pictures can't be matched to bugs.** `/check-ui` and `/check-weekly` don't require numbered findings, so there is nothing to name a picture after.
3. **Late reviews can lose findings.** `/ship-build` turns the open Should-Fixes of `/check-code` and `/check-ui` into cards before archiving. `/check-weekly` and `/check-feature` look mostly at shipped work, where no archive step follows. They only say that findings "become fix specs as usual", so a finding, even a Must-Fix, can stay in a report.

## 2. Proposed Fix & Files Touched

### 2.1 Finding numbers (all four checks)
Number findings by tier in the order reported: `M1…` Must-Fix, `S1…` Should-Fix, `N1…` Nice-to-have. A re-check keeps the original numbers; new findings continue the count.

### 2.2 Bug picture (rule lives in `check-ui`; `check-weekly` and `check-feature` point to it)
For every finding that can be **seen on screen**, take the picture **at the moment the bug is seen**:
- **What:** the bug only, never the fix. Cropped to the problem, with just enough around it to tell where it is.
- **How many:** one per finding; two only if phone and desktop differ.
- **Format:** WebP or JPEG, **at most 50 KB**. Playwright can crop and write JPEG by itself (`clip`, `type: 'jpeg'`, `quality`), so no extra tool is needed.
- **Where:** `.reports/shots/<YYYYMMDD>-<spec>-<check>/<finding>-<screen>.<ext>` in the **main checkout** (first line of `git worktree list`), because a build worktree and its `.reports/` are removed after shipping. `<spec>` is `weekly` for `/check-weekly`. `<screen>` is `desktop`, `phone` or `landscape`. If the folder already exists from an earlier run that day, add `-2`, `-3`.
- **In the report:** the path, plus a one-line label: screen size, link or steps, **when it shows** (e.g. "about 5 s into chapter 3"), commit.
- **Not possible** (sound, timing, focus, or the picture failed): say so in the finding. A missing picture never blocks a check.
- `.reports/` is ignored by git and stays on this computer. `/check-feature` keeps its own `shots/R<n>-…` evidence as today.

### 2.3 Picture on the card
Whoever writes a card from a finding copies its picture to `<card folder>/shots/<card-id>-<screen>.<ext>` and adds this right under the header lines:
```markdown
![<what is wrong, in words>](shots/<card-id>-<screen>.webp)
*<screen size> · <link or steps> · <when it shows> · `<commit>` · <date>*
```
- The card must still make sense **without** the picture: the local model may not see images.
- The `Source:` line names the check, the date and the finding (`… (Should-Fix S1)`), in the forms used today, so `/project-summary` still counts each bug once.
- The picture moves with the folder when the card is archived.

### 2.4 Card step at the end of `/check-weekly` and `/check-feature`
After the report is written, look for an existing open card for each finding (link it, never make a second one), then list every finding with its number, one line, and `micro`, `fix spec` or `already carded: <id>`. Then ask **one** question:

| Findings | Question | Yes | No |
| :--- | :--- | :--- | :--- |
| Any Must-Fix | *"Fix the Must-Fixes now?"* | Card all the others first, then start on the Must-Fixes (below) | Card **all** of them: Must, Should and Nice-to-have |
| No Must-Fix | *"Create cards for these?"* | Card all of them | Card none |

- The user can always name exceptions (*"drop N1"*, *"only S1 and S2"*).
- **Fix now:** if the feature has an unarchived build branch, fix it there and re-check. Otherwise the code has shipped: write a short fix spec through `/ideate`, wait for *"Spec approved"*, then use its own build branch and `/verify-build`. "Fix now" sets the order of work; it never skips a gate. The review itself stays read-only.
- **New cards** start as `Exploring`. They are written on one `<YYYYMMDD>-<spec>-cards-spec` branch, together with the report (and the `LEDGER.md` row of `/check-weekly`) if not committed yet, as `docs(cards): <spec> <check>`, then merged into the day branch and the branch safely deleted. Stop on a conflict or if the day branch is busy (`/ship-build`, One Ship at a Time). Never push.
- **Record the answer** in a `## Cards` section of the report: finding → card id, `fix now: <spec id>`, or `dropped by <user>`. If nobody answers (e.g. `--interactive=false`), write `Cards: not decided` and list the findings.
- `/check-weekly --dry-run` writes no files, so it lists the suggested cards and does not ask.
- `/check-code` and `/check-ui` keep today's flow: Must-Fixes are fixed before the pass, and Should-Fixes are carded at archive.

### 2.5 Files
| Repo | File | Change |
| :--- | :--- | :--- |
| agents | `skills/check-ui/SKILL.md` | Finding numbers; the bug picture rule |
| agents | `skills/check-code/SKILL.md` | Finding numbers |
| agents | `skills/check-feature/SKILL.md` | Pointer to the picture rule; the card step |
| agents | `skills/check-weekly/SKILL.md` | Pointer to the picture rule; pointer to the card step, replacing the "remind the user" line |
| agents | `skills/ship-build/SKILL.md` | Mode A step 2: copy the picture onto the card |
| agents | `AGENTS.md` | Guardrail 2: the late reviews may write their report, bug pictures and the agreed cards |
| agents | `skills/scaffold-project/…/FIX_TEMPLATE.md` | Picture lines |
| DeepForagers | `plans/fixes/FIX_TEMPLATE.md`, `plans/fixes/micro/README.md` | Picture lines and rules |
| DeepForagers | `tests/standards-sync.test.ts` | Pictures under `plans/fixes/**/shots/`: at most 50 KB, at most 2 per card, named after the card, and shown in its `DESIGN.md` |
| DeepForagers | Open visible cards (§2.6) | Their pictures |

### 2.6 Cards that are already open
Add a picture to `gannet-landscape-telemetry-overlap`, `manta-lens-mobile-telemetry-overlap`, `atlas-marker-badge-overlap` and `parental-gate-popover-overlap`. If a bug no longer shows, note that on the card instead. On the Gannet card, also note what the 2026-12-22 trial saw: two X-Ray labels overlap above the telemetry card, and the Settings close button was clear in Chromium.
`whale-spotlight-ring-pill-touch` gets no picture: Vijay dropped the card on 2026-12-22.

### 2.7 Out of scope
- "After" pictures of a fix.
- The evidence pictures `/check-feature` already commits with its reports.
- Showing "Cards: not decided" in `/project-summary`.

## 3. Track Checklists
Track A: `N/A — no app change`. Track B: `N/A — no app change`.

### Track C — Process / Tooling
- [x] **Where it lives:** the files in §2.5. DeepForagers merges into the day branch; agents merges into `main`, which makes it live for every agent and needs its own OK.
- [x] **Who runs it:** Claude and Antigravity, inside the existing check commands. Nothing new to start.
- [x] **What it can change:** writes pictures to `.reports/shots/`; after the user's answer, creates cards and one local commit on the day branch. It deletes nothing except its own merged branch, and never pushes.
- [x] **Trial:** §4.
- [x] **Undo:** `git revert` of the named commits in both repos. Cards and pictures already made stay valid.

## 4. Trial (expected results written before the build)
Run in throwaway copies, by a fresh agent that has not seen this spec. Cases 2–7 start from a prepared report, so no full review is needed.

| # | Case | Expected |
| :--- | :--- | :--- |
| 1 | `/check-ui` on a copy of the app where the Manta lens bug shows | Finding numbered; picture at the §2.2 path in the **main checkout**, ≤ 50 KB, showing the overlap; label says when it shows |
| 2 | Late review with M1, S1, N1; answer "no" | Three `Exploring` cards; pictures copied and shown; `## Cards` filled in |
| 3 | Same report; answer "yes" | S1 and N1 carded first; M1 gets a fix spec and stops at *"Spec approved"*; no app code changed |
| 4 | No Must-Fix; answer "drop N1" | S1 carded, N1 recorded as dropped |
| 5 | S1 already has an open card | Linked; no second card |
| 6 | Nobody to answer | No cards; report says `Cards: not decided` |
| 7 | Archive with an open Should-Fix that has a picture | `/ship-build` card carries the picture |
| 8 | A picture of 60 KB, and one not shown in its card | `npm test` fails and names the file |
| 9 | `/check-weekly` with S1 and a new ledger row; answer "yes" (added after the review) | S1 carded with its picture; report, card and `LEDGER.md` row in one commit; clean tree |
| 10 | Case 7, but shipped from a build worktree (added after the review) | The picture is found in the main checkout and is on the card |

## 5. Decision Log
| Date | Decision | Why / rejected |
| :--- | :--- | :--- |
| 2026-12-22 | One small cropped picture of the bug, never of the fix | Vijay: *"small files, cropped and compressed, just of the bug, not the fix perse"*. Rejected: before/after pairs; git keeps every image forever |
| 2026-12-22 | Save to `.reports/` first, copy onto the card later | Vijay: *"it can save it in the reports"*. Findings that never become cards leave nothing in git |
| 2026-12-22 | Name pictures after the finding, then the card | Vijay: *"easy to map the image to the reported bug"* |
| 2026-12-22 | Limit 50 KB, down from 150 KB | Trial on three open bugs: 10–16 KB each and readable |
| 2026-12-22 | Take the picture when the bug is seen, and say when it shows | Two of the three trial bugs show for only part of a chapter; the first tries missed them |
| 2026-12-22 | The card question comes at the end of `/check-weekly` and `/check-feature`; no new gate | Vijay: *"always run by the user. So there is some gating there"* |
| 2026-12-22 | Must-Fixes can be fixed right away; on "no", everything is carded, Nice-to-haves included | Vijay: *"lets have that option for must fixes to be taken care of immediately. If the user says no, we will create "fix" specs for all of them (must, should, nice to have)"*. Rejected: leaving Nice-to-haves out (Claude's worry: triage already piles up). The tier on the `Source:` line makes them easy to find and drop |
| 2026-12-22 | During the build: the picture test skips `fixes/shipped/ask-out-loud-ui-polish/shots/` by name | Its three PNGs (up to 900 KB) are walk evidence archived on 2026-12-11, before this rule. Rewriting an archived spec's evidence was rejected |
| 2026-12-22 | During the build: the test also fails when a card shows a picture that is missing | A picture left behind when a card moves would otherwise go unnoticed |
| 2026-12-22 | Added during the build, from the trial: global Guardrail 2 names what `/check-feature` and `/check-weekly` may write | A trial agent noticed the card step writes files but was not on the list of agreed write steps |
| 2026-12-22 | Added during the build, from the trial: whoever writes the card looks at the picture first, and leaves out one that shows something else | The first trial kit had stand-in pictures of another page; the archive agent copied one as told |
| 2026-12-22 | After the review: all six findings fixed, trial cases 9 and 10 added | Vijay: *"Fix all six"*. The first trial had no weekly ledger and no build worktree, so it missed S1 and S3. Guardrail 2 now names `/check-ui` too |

## 6. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-22 | 637 tests; agents `node --test tools/*.test.mjs`: 119 |
| Trial (§4; replaces the browser check and `/check-ui`) | PASS | 2026-12-22 | All 8 cases, on `agents@2bb5335`, with fresh agents that had not seen this spec; results checked in git. **1:** 3 numbered findings, one picture each in the main checkout, 15–49 KB, with when it shows. **2:** three `Exploring` cards, 2 pictures. **3:** S1 and N1 carded first, M1 fix spec stopped at *"Spec approved"*, no app code changed. **4:** S1 carded, N1 dropped. **5:** linked, no second card; answered "no" this time, link kept and report committed. **6:** no cards, `Cards: not decided`. **7:** picture on the archived fix's card. **8:** a 60 KB picture not shown on its card failed the test on both counts, by file name. A first round on `agents@3ed2f88` also matched and led to the two wording changes in the Decision Log. **Reviewer's repeat (Antigravity):** all 8 cases matched on `agents@6825ed3`, in `$AGENT_HOME/scratch/antigravity/20261222-bug-pictures-trial`. **After the fixes (builder):** cases 2–7, 9 and 10 matched on `agents@48295c4`: the weekly ledger row, report and card are in one commit (9), and the picture in the main checkout reached the card from a build worktree (10). Case 1 was not rerun, as the picture rule did not change; case 8 is in the unit test, now with four more cards. **Re-check (Antigravity):** cases 5, 7, 9 and 10 matched on `81bc87f`, `agents@48295c4`, in `$AGENT_HOME/scratch/antigravity/20261222-bug-pictures-recheck`. To repeat: `$AGENT_HOME/scratch/claude/20261222-bug-pictures-and-cards/trial/PROMPT.md` |
| Local checkpoint commit (`fix(bug-pictures-and-cards): implemented`) | Done | 2026-12-22 | `fa6cf07`, `agents@6825ed3` (same content as the trial's `agents@2bb5335`).  Clean tree in both repos before review |
| `/check-code 20261222 plans/fixes/bug-pictures-and-cards` | PASS | 2026-12-22 | Antigravity, on `5332b10`, `agents@6825ed3`; Must-Fix: 0. S1–S5 and N1 fixed in `4e51597`, `agents@48295c4` and verified at `81bc87f`, `agents@48295c4`; deferred: none |
| `/check-ui` | N/A — nothing shipped changed | | Skills, templates, a test and card pictures only |
