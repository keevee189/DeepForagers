# Fix Spec: Gemini Drawer `T` Expand/Collapse Shortcut & `Tab` Focus Cycle (`gemini-expand-shortcut`)

> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` with `Status: Exploring`. Do not modify production code until signed off (*"Fix spec approved"*). Keep in `plans/fixes/<id>/` after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixes/shipped/<id>/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Approved | 2026-12-05 | "sounds good. lets do it" |
| Implemented | Done | 2026-12-05 | Commit (`fix(gemini-expand-shortcut): implemented`): `6363afe`, review fixes at `bed4410` |
| Archived | Done | 2026-12-05 | "verified, archive it." |

- **Track:** `Track A — UI / Routing / State`
- **Governing standards (if Track B):** `N/A — Track A UI & keyboard focus fix only`

## 1. Problem & Root Cause
1. **No keyboard shortcut for Gemini window size:** `#btn-expand-gemini` (`ts/ui/controllers.ts:1270-1280`, `setGeminiExpanded`) toggles `.is-expanded` on `#gemini-drawer`, but there is no keyboard shortcut wired in `ts/app.ts` or documented in `#shortcuts-popover` (`index.html:206-220`).
2. **Immediate input autofocus blocks single-letter hotkeys on open:** Both `openGeminiDrawer()` (`ts/ui/controllers.ts:1354`) and `openStoryLog()` (`ts/ui/controllers.ts:1483`) immediately call `this.dom.geminiChatInput.focus()` whenever Gemini is online. Because `ts/app.ts:1292-1293` returns early whenever `e.target` is an `INPUT` / `TEXTAREA` / `SELECT`, pressing a single-letter shortcut like `T` right after opening Gemini would type `"t"` into the input instead of toggling window size.
3. **Native `Tab` order requires 7+ presses to reach the prompt:** In `index.html:635-699`, `#gemini-drawer` has 4 header buttons (`11pt`, `12pt`, `Expand`, `Close`) and 3 starter chips before `#gemini-chat-input`, and pressing `Tab` from `#btn-gemini-send` exits the drawer into the background HUD.
4. **Focus hygiene on close:** `closeGeminiDrawer()` (`ts/ui/controllers.ts:1496`) hides `#gemini-drawer` without blurring an active element inside it.

## 2. Proposed Fix & Files Touched
- **`ts/ui/controllers.ts`**:
  - Remove `this.dom.geminiChatInput.focus()` from `openGeminiDrawer()` (line 1354) and `openStoryLog()` (line 1483) so single-letter shortcuts (`T`, `G`) work immediately upon opening. (Keep post-stream focus in `submitGeminiQuestion()` at line 1685 for follow-up typing.)
  - In `closeGeminiDrawer()` (line 1496), if `document.activeElement` is inside `this.dom.geminiDrawer`, blur it before adding `.hidden`.
- **`ts/app.ts`**:
  - In `window.addEventListener('keydown', ...)` (after the `Escape` block, before the `INPUT`/`TEXTAREA`/`SELECT` guard):
    - When `this.overlays.isGeminiOpen()`, `!this.dom.geminiChatForm.classList.contains('hidden')`, and `!this.dom.geminiChatInput.disabled`, intercept plain `Tab` (`e.key === 'Tab' && !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey`):
      - If `document.activeElement === this.dom.btnGeminiSend` or `!this.dom.geminiDrawer.contains(document.activeElement)`, `e.preventDefault()` and `this.dom.geminiChatInput.focus()` and `return`.
      - When `document.activeElement === this.dom.geminiChatInput`, native `Tab` moves to `#btn-gemini-send`, creating a clean `outside → input → Send → input` cycle (while `Shift+Tab` remains free to reach starter chips and window controls).
  - In the single-letter hotkey block:
    - Add `else if (key === 't' && !e.ctrlKey && !e.metaKey && !e.altKey)` to toggle `this.overlays.setGeminiExpanded(!this.overlays.isGeminiExpanded())` when `this.overlays.isGeminiOpen()`.
- **`index.html`**:
  - Add `<div class="shortcut-row"><kbd>T</kbd><span>Expand / Restore Gemini Window</span></div>` to `#shortcuts-popover`.
- **`README.md`**:
  - Document `T` and `Tab` in the Keyboard Shortcuts section.

## 3. Track Checklists
Complete the active track(s) before coding; mark an unused track `N/A — <reason>`.

### Track A — UI, Routing & State Edge Cases
- [x] **Omitted vs. Explicit Inputs (Tri-State):** No new optional flags/settings added; `T` explicitly toggles `isGeminiExpanded()`, and `closeGeminiDrawer()` still resets `setGeminiExpanded(false)` as before.
- [x] **Idempotency & Re-Entry:** Pressing `T` repeatedly toggles `.is-expanded` cleanly without touching `activeChatSnapshot`, `activeInteractionId`, or simulation/chapter state; `Tab` only moves focus when `#gemini-chat-form` is visible and enabled.
- [x] **History & Focus Hygiene:** No browser history entries added; `closeGeminiDrawer()` blurs `document.activeElement` if it resides inside `#gemini-drawer` before hiding; `Shift+Tab` is preserved for full drawer keyboard accessibility.

### Track B — Visual, Simulation & Standards Retrofit
`N/A — Track A UI & keyboard focus fix only; no visual, simulation, narration, or audio changes.`

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS (341/341) | 2026-12-05 | 49 suites, 0 failures |
| Live browser check (`1280×800` & `390×844`; routing/`Esc`/Back if Track A) | PASS | 2026-12-05 | Verified `G` → `T` → `Tab` ↔ `Send` → `Shift+Tab` → `Esc`, `?` popover, `390×844` mobile expand/restore, 0 console/page errors |
| Local checkpoint commit (`fix(gemini-expand-shortcut): implemented`) | Done | 2026-12-05 | `6363afe` + review fixes `bed4410` |
| `/check-code 1bc451b plans/fixes/gemini-expand-shortcut` | PASS | 2026-12-05 | Reviewed `6363afe`, fixes verified at `bed4410`; deferred: none |
| `/check-ui plans/fixes/gemini-expand-shortcut 1bc451b http://localhost:8123` | PASS | 2026-12-05 | Reviewed `6363afe`, fixes verified at `bed4410` (`1280×800`, `390×844`); Must-Fix: 0; deferred: pre-existing `390×844` Gemini FAB / Story Archive 4px overlap & Atlas `Gulf & Florida` / `Leatherback` label overlap |
