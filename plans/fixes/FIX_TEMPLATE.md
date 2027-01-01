# Fix Spec: <Title> (`<id>`)

> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` (or `plans/features/<id>/DESIGN.md`) with `Status: Exploring`. *"Spec approved"* moves `Fix Spec` to `Implementation Ready` and commits the spec locally (`spec(<id>): approved`), then stops. Do not modify production code until *"Start implementation"* (Phase 2a). Keep in the active folder after implementation until it is archived: a fix once its reviews pass (*"Start implementation"* covers that), a feature or tool on *"Verified, archive it"* (move to `plans/fixes/shipped/<id>/` or `plans/features/shipped/<id>/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Exploring | | *"Spec approved"* → `Implementation Ready` + commit `spec(<id>): approved` |
| 2a — Build & Polish | Pending | | Trigger: *"Start implementation"* |
| 2b — Checkpoint & Review | Pending | | Commit (`fix(<id>): implemented`): |
| Archived | Pending | | |

- **Track:** `Track A — UI / Routing / State` · `Track B — Visual / Simulation / Retrofit` · `Both` · `Process / Tooling` *(keep applicable; a tooling spec keeps only `Process / Tooling`)*
- **Governing standards (if Track B):** e.g., [`dimensional-rendering-spec.md`](../../rules/standards/dimensional-rendering-spec.md), [`x-ray-spec.md`](../../rules/standards/x-ray-spec.md), [`canvas-callouts-spec.md`](../../rules/standards/canvas-callouts-spec.md)
- **Source:** where it came from: `<spec> /check-ui <date> (Should-Fix S1)`, or who asked for it
- **Bug ID:** `<L>.<YYMMDDHHMMSS>` *(bugs only, from `node $AGENT_HOME/agents/tools/bug-id.mjs new --agent <claude|antigravity|codex|grok|opencode>`; a card made from a finding takes over the finding's ID. Features and tools: delete this line)*
- **Player impact:** `blocked | looks wrong | no visible effect` · `on opening | using a feature | unusual steps` · `stays | clears itself` · `everyone | some players` *(pick one of each and keep the order; same screen and moment as another card: add ` · with <card-id>`; only tests, docs or code structure: `not a bug`; features and tools: delete this line. Meanings: `$AGENT_HOME/agents/skills/bug-run/references/player-impact.md`)*
- **Size:** `S | M | L | XL` · `<few-word reason>` *(every fix, feature and tool; a feature may be `XL`. Rules: `$AGENT_HOME/agents/skills/bug-run/references/size.md`)*
- **Branch:** `daily_feature | daily` *(single fixes in a repo with `rules/skills/check-daily.md`: where this fix goes. `daily_feature` waits for `/check-daily`; `daily` is urgent and gets both reviewers. Bug runs always use `daily_feature`. Features and tools: delete this line)*
- **Proof:** `<unit | browser | picture>, fails at <commit>: <what it says>` *(bugs only, written in `--qualify` or `--prepare` with `proof.txt` beside this card; `proof.txt` moves into `tests/exhaustive/` in the fix's own commit. Features and tools: delete this line)*
- **Attached to:** `<spec id>` *(only if a bigger open spec will solve this bug; otherwise delete this line. Nobody is asked about the card, and no batch or bug run takes it, until that spec is archived)*

*(Visible bug only; otherwise delete these three lines. Bug only, cropped, WebP or JPEG, ≤ 50 KB; a second one only if phone and desktop differ. `<screen>`: `desktop`, `phone` or `landscape`.)*
![<what is wrong, in words>](shots/<id>-<screen>.webp)
*<screen size> · <link or steps> · <when it shows> · `<commit>` · <date>*

## 1. Problem & Root Cause
What is broken or out of spec, where (file:line / measured behavior), and why.

## 2. Proposed Fix & Files Touched
Concise plan and exact files to modify.

## What this change can break
*(`/check-ui` looks only here. Drafted with the spec, brought up to date at the end of the build. Tools and new episodes delete this section.)*
- **Stories:** <ids in backticks, or none>
- **Elsewhere:** <menus, pages, labels in all stories (shared code), or no>
- **Sound and smoothness:** <no, and why; or yes: sound, narration, timing, episode content, something new drawn all the time>

## Essential tests
*(Features only; bugs and tools delete this section. Approved with "Spec approved"; adding another essential test later is a plan change and goes into the spec first with the user's OK. One line per promise of the feature, in plain words, usually three to seven; each line says `unit` or `browser`. The builder writes exactly these as essential, and all other tests go into `tests/exhaustive/`. `/verify-build` checks that every line has a passing test and stops if any is missing.)*
- <what must hold, in plain words> (`unit` | `browser`)

## Must-run tests
*(Bugs only; features and tools delete this section. Approved with the spec. The first one fails before the fix.)*
- `<test file>`: <what it asserts>
- <screen, and its size>: <what must be seen>

## 3. Track Checklists
Complete the active track(s) before coding; mark an unused track `N/A — <reason>`.

### Track A — UI, Routing & State Edge Cases
- [ ] **Omitted vs. Explicit Inputs (Tri-State):** Omitted optional flags (`null`/`undefined`) preserve existing user state (`localStorage`, active toggles) rather than resetting to `false`.
- [ ] **Idempotency & Re-Entry:** Firing a route, action, or `popstate` for the *already active* experience preserves in-flight state (chapter, elapsed progress).
- [ ] **History & Focus Hygiene:** Subsidiary/overlay transitions avoid flooding browser history and move focus out of newly hidden elements.
- [ ] **Panel-Swap Consistency:** When an action swaps one floating panel for another, align anchor offsets (`bottom`/`right`), surface tone, and width transitions.

### Track B — Visual, Simulation & Standards Retrofit
- [ ] **Applicable `rules/standards/*.md` invariants:** Every touched standard's checklist items verified ($C^0$ seam continuity, narration headroom (`≥ 1.5 s` floor, `≥ 3.0 s` for new or widened episodes), `state.time` ambient motion, live-HUD pill clearance via `exclusions`, Tier A/B/C 3D shading + crowd sprite caching, `1 - 0.74 * xa` X-Ray fade).
- [ ] **Factual claims & telemetry:** Any new/changed copy or numbers are backed by verified sources (matching the episode's Science Claims Table if present).

### Track C — Process / Tooling (replaces A and B)
- [ ] **Where it lives:** each repo and file, and the branch it merges into there.
- [ ] **Who runs it:** which agents and system users, and how it is started.
- [ ] **What it can change:** files, branches, processes, settings, or "read-only"; anything it can delete or overwrite.
- [ ] **Trial:** the exact command, the real data it runs on, and the expected result, written before the build (or `N/A — wording only`).
- [ ] **Undo:** how to go back once it is live.

## Also fixed
*(Leave empty. The reviews add what they fixed beyond this spec, and the next reviewer checks every row.)*
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | | | |
| Live browser check (`1280×800` & `390×844`; routing/`Esc`/Back if Track A) | | | |
| Trial (`Process / Tooling` only; replaces the browser check and `/check-ui`) | | | Command, commit, expected vs. actual; repeated by the reviewer |
| Local checkpoint commit (`fix(<id>): implemented`) | | | Clean git tree before review |
| `/check-code <base-branch> plans/fixes/<id>` | | | Reviewed sha; Must-Fix resolved and re-checked to `PASS`; deferred items |
| `/check-ui plans/fixes/<id> <base-branch> <url>` (whenever shipped files changed; else `N/A — nothing shipped changed`) | | | Fresh build; Must-Fix resolved and re-checked to `PASS` |
