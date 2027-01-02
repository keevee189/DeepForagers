# Fix Spec: `bug-run --prepare` starts with a quick talk about bugs you can see (`prepare-quick-talk`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2027-01-01 | Vijay: *"Approve the spec"* |
| 2a — Build & Polish | Done | 2027-01-01 | Antigravity (`Gemini Helium (Medium)`): `skills/bug-run/references/prepare.md`, `skills/bug-run/agents/bug-builder.md` |
| 2b — Checkpoint & Review | PASS | 2027-01-01 | built by Gemini Helium (Medium); DeepForagers `a54aa046`, `agents@cb7f5ef`; full run `npm test` 801/801 at `a54aa046`, `agents` `tools/*.test.mjs` 639/639 at `cb7f5ef` |
| Archived | Pending | | |

- **Track:** `Process / Tooling`
- **Source:** Vijay, 2027-01-01, in a talk about where the usage goes
- **Size:** S · wording in two files of the `bug-run` skill, no script

## 1. Problem & Root Cause
`--prepare` works alone and asks Vijay only at the end, in its summary. For a bug that can be seen on screen, the code says where things are drawn, but not whether it looks right or needs to be there. So the agent replaces a look of two seconds with measuring.

| Bug | How | Time |
| :--- | :--- | --: |
| 4630 (`atlas-focus-ring-pad-scale`), 2027-01-01 | alone, 24 map views, several rounds of trying | about 19 minutes, half of it in three long measuring and trial steps |
| 1007 (`label-swap-overlap`), 2027-01-01 | by hand as described below | about 11 minutes to the first full card, with the talk |

One bug each, so this is a sign and no proof.

**What the trial on 1007 showed:**
- One picture and a look at the code were enough to start.
- *"Only Mantis Shrimp"* was right about where it is **seen**. The place to **fix** was shared code. These are two questions.
- Trying the fix once paid off: leaving a label out hid the badge on desktop.
- Vijay's general rule made the fix one line, and it covered two more cases that nobody had seen.
- The agent suggested a fix in its first message. That was too early.
- The agent missed that Vijay had answered *"later"* for this bug before.

## 2. Proposed Fix & Files Touched
### The dividing line
- **The bug can be seen on screen:** the talk comes first.
- **It cannot be seen** (saved data, timing, logic, screen reader, tools): prepared alone, as today.
- **No talk either** if the card already names the exact fix in Vijay's words (*"Fix properly"* is not one), or if he says *"without the talk"*, for example for a run at night.

### How it runs
1. **Check,** as today. Also look on the findings list and the card for an earlier *later* or *never* from Vijay. If there is one, say so with his words and ask whether to go on.
2. **One picture for each visible bug,** all in one go before the first talk, so that Vijay never waits between two bugs: the place where it was found, at its worst moment, cropped. Plus a look at the code for the likely cause, a few minutes at most. No measuring, no other stories, no trying out.
3. **The opening block,** once per run, before the first bug, word for word:

   > **Let's look at these bugs together. For each one we find out:**
   > 1. Is this what you see, and is it really a problem?
   > 2. Is it everywhere, or only here?
   > 3. Is it this one thing, or is the whole spot too crowded?
   > 4. Can we take it out, or make it simpler?
   > 5. What is the general rule?
   >
   > Then you make the calls. *"Leave it"* is a good answer too.

4. **The exploration, one bug at a time.** Show the picture itself, where it is, and the likely cause in one sentence. Then go through the questions, in a conversation and not as a form:
   - The agent answers with a fact from the code or one more picture, and says when it is only guessing.
   - **No fix is suggested before question 4.** There, taking it out comes first, then hide, move or shrink, and a proper fix last. For everything taken out, one line says what the player loses.
   - **Question 2 has two halves:** where is it seen (Vijay), and is the code shared (the agent)? If it is everywhere: about three samples of the hardest cases, such as the longest text, the fullest screen and iPhone SE (`375x667t`), never all stories.
   - An idea may be tried once in a scratch copy, if that takes a minute or two.
   - **About five questions.** Stop earlier when the answer is clear. Still open after that: it is bigger than a quirk, so suggest parking it or `/ideate`, and go to the next bug.
5. **Vijay makes the calls:** the fix, the rule, *later*, *never* or *leave it*. The agent repeats them in one or two lines, and the next bug begins. For a fix, the first line of the card's section 2 records them at once: `**Decided** (<YYYY-MM-DD>, --prepare): <what>`, with his words, then the screens that matter. *Later* and *leave it* go on the card (dated, with his words; the findings row keeps `→ <card id>` so `tests/standards-sync.test.ts` stays green); *never* closes the card by `abandon.md`. None of those three gets a sub-agent.
6. **Then the work, without him:** one sub-agent for each bug, as today, but bound to the decision:
   - only the decided fix, and only the named screens;
   - one failing test, and one for each further case that the rule covers in the same story (other stories become findings rows);
   - **the fix is tried once in a scratch copy on those screens,** and the unit tests run with it, so that the card names every old test that has to change;
   - **if it does not work, or the cause is another one, it stops there,** tries no other fix, and writes down what it saw. The bug comes back to Vijay in the summary, with a picture and one question.
7. **The summary and the approval,** as today. The decision in the talk does not approve the bug: the card and its test are approved here. Each block gets one more line, `**Time:** talk <n> min, prepared in <n> min`, which also goes into the bug's report file.

### Files
In the `agents` repo (merging there needs a separate OK that names it):
- `skills/bug-run/references/prepare.md`: the talk as a new section between *Check* and *Prepare each bug*; the steps 2, 4 and 5 (reproduce, one fix, proof) bound to the decision; the `Time` line in the summary
- `skills/bug-run/agents/bug-builder.md`, *Stage `prepare`*: if the card has a `**Decided**` line from `--prepare`, do exactly that; stop instead of trying a second fix

**No script changes.** The progress bar counts the talk to its `check` stage.

### Settled
| Date | Decision | Rejected | Why |
| :--- | :--- | :--- | :--- |
| 2027-01-01 | Start from one picture where it was found: *"start with just present it in one episode where it happened and we can easily infer if it is an everywhere bug"* | a sheet with all sizes and stories | less time and tokens |
| 2027-01-01 | Explore first: *"I will start it as an exploration exercise with you and then after 4/5 questions, make some calls"* | a fix in the first message | the first idea is often too narrow |
| 2027-01-01 | The questions open every prepare: *"you can even present this blob as we start the prepare. So i am contextualized"* | questions only one after another | Vijay knows what is coming |
| 2027-01-01 | One bug at a time, pictures taken beforehand | all bugs in one message | five questions for five bugs are too many at once |
| 2027-01-01 | Round-1 review M1: *later*/*leave it* go on the card (findings row keeps `→ <card id>`), *never* closes by `abandon.md`, no sub-agent for any of the three | recording them on the findings row "as in `--qualify`" | Vijay: *"Card for later/leave it, abandon.md for never, no sub-agent for any of the three"* — `tests/standards-sync.test.ts` requires carded rows to end in `→ <card id>` |
| 2027-01-01 | Round-1 review S2: same-story cases covered by the rule get tests & fix; other stories become findings rows | leaving scope vs. rule ambiguous | Vijay: *"Same-story cases covered by the rule get tests & fix; other stories become findings rows"* |

### Out of scope
- **A lower model for small bugs** (Sonnet, Hydrogen): after about five visible bugs, when their `Time` lines show what the talk saves by itself.
- `prepare-warns-about-size` (the size in the table, a stop at L) stays its own card. It changes the same file, `prepare.md`: whoever builds second merges the two. Its three open ideas for saving time are partly answered here, so look at them again before it is approved.
- `--qualify`, `--fix` and the talk after `/check-ui` stay as they are.

### Could go wrong
- **Vijay has to be there at the beginning.** Without him, the run waits at the first visible bug. So bugs that cannot be seen are prepared while he is away only if he says so.
- **Five questions become a form.** That is why it stops as soon as the answer is clear.
- **His quick look misses a case.** The samples, the one try and the agent's half of question 2 are there for that.

## 3. Track Checklists
### Track A — UI, Routing & State Edge Cases
N/A — tool only

### Track B — Visual, Simulation & Standards Retrofit
N/A — tool only

### Track C — Process / Tooling (replaces A and B)
- [ ] **Where it lives:** `$AGENT_HOME/agents`, two files of `skills/bug-run/`, merged into its `main` on a separate OK. This card: day branch of DeepForagers.
- [ ] **Who runs it:** every agent that runs `bug-run --prepare` (Claude, Antigravity, Codex, Grok). Only Vijay starts it.
- [ ] **What it can change:** nothing new: the cards of the chosen bugs and the findings list, in the worktree of the run. App code only in scratch.
- [ ] **Trial,** in a throwaway clone of DeepForagers, with short `Exploring` cards made there from two findings: `C.261224105626` (Barreleye badge jumps sides, can be seen) and `C.261224200710` (card label for screen readers, cannot be seen). Command: `bug-run --prepare 5626,0710`. The tester answers as Vijay. Expected:
  1. The opening block comes once, before the first bug, with a picture of the Barreleye badge. No fix is suggested before question 4.
  2. No talk about 0710.
  3. After *"take it out"*: a `**Decided**` line on the card before the sub-agent starts, one try on the named screens, a failing test, a `Time` line in the summary.
  4. Again, with a decision that cannot work: the sub-agent stops after one try, and the bug comes back with one question.
  5. Again, with *"without the talk"*: runs as today.
  6. A finding with an earlier *later*: the agent says so before it goes on.
  7. At the end `npm test` passes in the clone.
- [ ] **Undo:** revert the commit in the `agents` repo.

**After it is live:** look at the `Time` lines of the next five or so visible bugs with Vijay, and then decide about the lower model.

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| Trial (`Process / Tooling`; replaces the browser check and `/check-ui`) | Held: 3 (talk not repeated), 5 (literal run), 7 | 2027-01-01 | By Claude (Claude Opus 5.6), throwaway clone, `agents@cb7f5ef`, two `bug-builder` sub-agents |
| Local checkpoint commit (`fix(prepare-quick-talk): implemented`) | Done | 2027-01-01 | DeepForagers `d20b15d9`, `agents@46938e4`; round-1 fixes at `a54aa046`, `agents@cb7f5ef` |
| `/check-code 20270101 plans/fixes/prepare-quick-talk` | PASS | 2027-01-01 | By Claude (Claude Opus 5.6). Reviewed `d20b15d9`, `agents@46938e4`, fixes verified at `a54aa046`, `agents@cb7f5ef`; fixed: M1, S1, S2, N1, N2; open (listed): N3 (summary Fix line names further same-story cases & count), N4 (name the commit for *later*/*leave it* card writes), N5 (`prepare.md:49` verb after time note). Full run: `npm test` 801/801 at `a54aa046`; `tools/*.test.mjs` 639/639 at `cb7f5ef`. |
| `/check-ui` | N/A — nothing shipped changed | | |
