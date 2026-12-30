# Fix Spec: No app shortcuts while a modal is open (`modals-block-shortcuts`)

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Implementation Ready | 2026-12-28 | Vijay (`bug-run --qualify S`): *"no key support when the modal is on"*, *"or all modals. episode complete too should have the same behavior"*, *"Yes, write the card"*, *"lets make it universal. when these modals are on , no keyboard support, except for settings, where ESC dismisses the modal"*, *"yes no ESC support for those full screen modals"*; asked whether `Esc` closes Shortcuts, the fact card and the Kame chat like Settings: *"yes. thank you"* |
| 2a — Build & Polish | Implemented | 2026-12-28 | `bug-run --fix` (`20261229-bugs-1`) |
| 2b — Checkpoint & Review | PASS (2026-12-29, plans/code_reviews/20261229_fixes_check/report.md) | 2026-12-28 | Commit (`fix(modals-block-shortcuts): implemented`): `d8b29053` |
| Archived | Archived (PASS (2026-12-29, plans/code_reviews/20261229_fixes_check/report.md)) | 2026-12-28 | Merged directly into `20261229-feature` by `bug-run --fix` |

- **Track:** `Track A — UI / Routing / State`
- **Source:** `20261228-prepare` C.261228161726
- **Bug ID:** C.261228161726
- **Player impact:** `looks wrong · using a feature · stays · some players`
- **Size:** `M · one file of code, but every modal and several old tests`
- **Branch:** `daily_feature`
- **Prepared:** 2026-12-28, claude, at `3cc7fdd2`
- **Proof:** unit test (`tests/exhaustive/modals-block-shortcuts.test.ts`), fails at `3cc7fdd2`: 17 of 19 checks. With the Passport open in an episode, 19 shortcuts such as `Space`, `x`, `r` and `3` still reach it. With a trial fix in a scratch copy all 19 passed. The two that pass today (every shortcut works while nothing is open; `Esc` closes the small windows) must stay green

![The Passport is open; after X, 3 and Esc the episode behind it is in chapter 3 with X-Ray off](shots/modals-block-shortcuts-desktop.webp)
*1280×800 · `/?episode=hammerhead_breath_hold&chapter=1&xray=1&test=true` · press `P`, `X`, `3`, `Esc` · app code as at `3cc7fdd2` · 2026-12-28*

## 1. Problem & Root Cause
While a modal is open, most app shortcuts still reach the episode or the Atlas behind it. Seen: with the Passport open, `3` and `X` change the episode, `/` types into the hidden Atlas search, the arrows and `Enter` move and open hidden pins, `?` opens Shortcuts on top. With the Field Guide open, `3`, `X` and `,` get through.

`handleGlobalKeyDown()` in `ts/app/keyboard.ts` has no common check. Each key asks for itself which windows are open, and most ask for none or only some.

## 2. Proposed Fix & Files Touched
**Decided** (2026-12-28, --qualify): one rule for all, *"when these modals are on , no keyboard support"*. The approval covers only this.

| Open | App shortcuts, the window's own letters and arrows included | `Esc` |
| :--- | :--- | :--- |
| **Full screen:** Passport, Field Guide, Episode Complete, quiz, Quick Tour | do nothing | does nothing: closed only with the X or a button of its own |
| **Small:** Settings, Shortcuts, fact card, Kame chat (with Meet Kame and "Start over?") | do nothing | closes it, step by step as today |

What stays: `Tab`, also its handling in the Kame chat and the Quick Tour; what the browser does by itself (`Enter` and `Space` on the focused button, typing in the chat, scrolling, `F5`, `Ctrl` combinations). So never call `preventDefault()` on a blocked key.

- **`ts/app/keyboard.ts`:**
  - One small helper that says whether an open modal blocks this key, asked **before** `passportWiring.handleGlobalKey()` in both branches (landing page and episode). It must come first: that function lets `P` through and gives the Passport `Esc` and the page arrows.
  - On the landing page only the Passport, the Field Guide, Settings and Shortcuts count. `isCompleteOpen()`, `isFactOpen()` and `isGeminiOpen()` belong to an episode.
  - If Settings or Shortcuts is open, `Esc` closes it, also over Episode Complete.
  - Quick Tour branch: `Esc` and the left and right arrows do nothing any more.
  - Remove the code that can no longer be reached, such as `F` closing the Field Guide, `T`, the arrows in Settings, and `A`/`D`/`I` closing Shortcuts. Also the key handling in `ts/ui/passportModal.ts` and helpers nobody calls any more, but nothing wider.
- **`index.html`:** remove the letters (`<kbd>`) on the rows of Settings (`S`, `M`, `N`, `H`, `Q`, `?`), and the `T` row in Shortcuts: `T` only ever worked in the fact card and the chat. In Shortcuts, `,` and `?` only open, and *(↑/↓ to navigate)* goes.
- **`README.md`** (*Keyboard Shortcuts*) and **`REQUIREMENTS.md`** (Atlas search with `Esc` and `A`/`D`/`I`, Quick Tour, Settings, Passport, Kame chat): bring in line with the table.

**Out of scope:** the small menus, the Atlas preview card and the episode's own info card (a shortcut closes that one on purpose); Episode Highlights and its "Leave the Ocean Reel?" question, which already block the keys and keep `Esc`; holding `K` outside the chat.

**Tests that expect the old behavior.** Change exactly these places, and weaken nothing else:
- `tests/view-shortcuts.test.ts`: `D` with Shortcuts open now does nothing, and the case where focus returns from the closed Shortcuts goes.
- `tests/story-panel-toggle.test.ts`: its fake app needs the new questions (`passportModal.isOpen` and the like).
- `tests/ui/viewShortcutsContract.ts`: `A`/`D`/`I` with Shortcuts open; close the Passport and Quick Tour with their X.
- `tests/ui/liveCaptionsContract.ts`: `B` with Settings open: close Settings, press `B`, open it again.
- `tests/ui/smoke.ui.ts`: `T` in the chat (about lines 424–435); `?` and `F` over the open chat (560–605); `Esc` on the Field Guide (553), Passport (1405–1445 and after) and Quick Tour (1709).
- `tests/ui/phoneViewContract.ts`: `Esc` on the Field Guide and the Passport (390, 403).

## What this change can break
- **Stories:** none
- **Elsewhere:** all keyboard shortcuts, on the landing page and in every episode. Most likely: a window that counts as open after it was closed or left with the browser's Back, so that all shortcuts seem dead. Also closing a full-screen modal with the keyboard alone: `Tab` to the X and `Enter` must work in all five.
- **Sound and smoothness:** no

## Must-run tests
- `npm run test:exhaustive -- tests/exhaustive/modals-block-shortcuts.test.ts` (from `proof.txt`): the table above, for all modals except the quiz, which blocks every key already.
- `tests/view-shortcuts.test.ts` and `tests/story-panel-toggle.test.ts` (part of `npm test`), changed as named above.
- 1280×800, in an episode: open each of the nine windows, press `Space`, `R`, `X`, `3` and `Esc`. Nothing changes behind it, and `Esc` closes only the small ones. After closing it, all of these keys work again.
- 1280×800: in each of the five full-screen modals, `Tab` reaches the X and `Enter` closes it.
- 1280×800, landing page: `P`, `/`, `shark`, then the X: the search is empty and the Atlas has not moved. Leave an episode with the browser's Back while a fact card is open: `/` and the arrows work on the Atlas.
- 1280×800 and 390×844: Settings shows no letters, and its rows still look tidy.

## 3. Track Checklists
### Track A — UI, Routing & State Edge Cases
- [ ] **Omitted vs. Explicit Inputs (Tri-State):** N/A — no new options.
- [ ] **Idempotency & Re-Entry:** a blocked key changes nothing, pressed once or held.
- [ ] **History & Focus Hygiene:** closing a modal gives the focus back as today; a blocked key moves no focus and adds no history.
- [ ] **Panel-Swap Consistency:** N/A — no panel moves.

### Track B — Visual, Simulation & Standards Retrofit
N/A — keyboard handling only.

## Also fixed
| Finding | New or old | Commit | How it was checked |
| :--- | :--- | :--- | :--- |

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-28 | 19/19 proof, 862/862 unit tests pass |
| Live browser check (`1280×800` & `390×844`; `Esc`/Back) | PASS (2026-12-29, plans/code_reviews/20261229_fixes_check/report.md) | 2026-12-28 | After-fix shots captured by bug-builder |
| Local checkpoint commit (`fix(modals-block-shortcuts): implemented`) | DONE | 2026-12-28 | `d8b29053` |
| `/check-code 20261229-feature plans/fixes/shipped/modals-block-shortcuts` | PASS (2026-12-29, plans/code_reviews/20261229_fixes_check/report.md) | 2026-12-28 | Merged directly into `20261229-feature` |
| `/check-ui plans/fixes/shipped/modals-block-shortcuts 20261229-feature <url>` | PASS (2026-12-29, plans/code_reviews/20261229_fixes_check/report.md) | 2026-12-28 | Merged directly into `20261229-feature` |
