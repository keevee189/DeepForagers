# Feature Spec: Animal Fact Card & QA Coin Two-Way Loop (`animal-card-kame-loop`)

> **How to use:** `Status: Exploring`. Do not modify production code until signed off (*"Fix spec approved"*). Keep in `plans/features/animal-card-kame-loop/` after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/features/shipped/animal-card-kame-loop/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Approved | 2026-12-16 | "fix spec approved" — `34px` gold Kame-like coin straddling bottom-right (`z-index: 1`); hover tooltip + tap opens Fact Card (`openedFromChat`) |
| 2a — Build & Polish | Done | 2026-12-16 | "2a approved" |
| 2b — Checkpoint & Review | Done | 2026-12-16 | Commit `6f5649c`, fixes at `ea5bdac`; `/check-code` PASS, `/check-ui` PASS |
| Archived | Done | 2026-12-16 | "verified archive the fix" → moved to `plans/features/shipped/animal-card-kame-loop/` |

- **Track:** `Track A — UI / Routing / State` *(pure DOM/CSS/overlay UX & chat-card presentation; no 3D/X-Ray/simulation physics changes)*
- **Governing standards (if Track B):** `N/A — Track A only (no canvas rendering, X-Ray, or narration timeline changes; reuses existing renderEntityPortrait())`

---

## 1. Problem & Root Cause
1. **No animal icon on Q&A cards (`ts/ui/chatHistoryUi.ts:118-124`):**
   - `buildUnifiedQaCardDom()` renders `Asked: <question>` with an inline `.gemini-qa-subject` text pill (`0.66rem`), and prepends `🎙️` only for voice turns (`opts.isVoice`). Typed turns have no icon, and the subject pill wraps unpredictably depending on question length.
   - Multi-animal chat histories (primary diver/episode + supporting cast creatures/prey in the same experience) are hard to scan visually and provide no direct link back to each animal's Fact Card (`#fact-popup`).
2. **Duplicate inline Ask-Kame bar & awkward handoff on `#fact-popup` (`index.html:784-828`, `ts/ui/controllers.ts:1517-1561`):**
   - `#fact-popup` currently embeds `#fact-ask-bar` (text input + mic + send button), duplicating `#gemini-drawer` and causing a jarring panel flip when transitioning to chat.
   - `#fact-popup` is anchored at a fixed corner rather than near the clicked animal on the canvas.

---

## 2. Proposed Fix & Files Touched

### A. Q&A Card Animal Coins (`#gemini-drawer`)
- **Coin placement & sizing:** Add an interactive circular **animal coin** (`36px` diameter, `18px` radius — `2px` smaller than Kame's `38px` `.gemini-kame-medallion`, straddling the bottom-right border of `.gemini-qa-card` with `z-index: 1`).
- **Portrait rendering:** Render the animal's procedural thumbnail via `renderEntityPortrait()` (`ts/render/portrait.ts`) into the coin's mini-canvas (cached per `subjectKey` or rendered at `28×28` CSS px). Remove the inline `.gemini-qa-subject` text pill from `.gemini-qa-q`.
- **Subject resolution (per-experience):** `ChatHistoryStore` (`ts/chatHistoryStore.ts`) is already scoped per `experience_key`, so every turn belongs to an entity in the active experience (primary diver/episode or supporting-cast target). Persist an optional `subjectKey` / `portraitTarget` ref alongside `subjectName` on new turns, and resolve older turns by matching `subjectName` against the active experience's entities (with a clean fallback badge if unmatched).
- **Hover & Tap behavior:**
  - **Hover:** Show a nicely formatted species name tooltip (`title` + custom styled tooltip pill, e.g., `Bull Sperm Whale` / `Emperor Penguin`).
  - **Click / Tap:** Open `#fact-popup` for that animal **in chat context** (`openedFromChat: true`), anchored directly above/beside the clicked `.gemini-qa-coin` (instead of far away on the ocean canvas):
    - Keep `#gemini-drawer` **open** underneath (`#fact-popup` pops over it near the coin at `z-index: 54`, above `.gemini-drawer` `45` and `.gemini-drawer.is-expanded` `52`).
    - **Hide** the Kame button on `#fact-popup` so there is no circular `Chat → Fact Card → Kame → Chat` loop.
    - Dismissing `#fact-popup` (`×` / `Esc`) returns focus directly to `#gemini-drawer`.

### B. Animal Fact Card (`#fact-popup`) Simplification & Near-Animal Placement
- **Replace `#fact-ask-bar` with a Kame button:** Remove/hide the inline text input, mic button, and send button (`#fact-ask-bar`) from `#fact-popup`. Instead, place a **Kame medallion button** on `#fact-popup`:
  - Shown when `openedFromChat === false` and Gemini is enabled.
  - Hidden when `openedFromChat === true` (opened from a Q&A card coin).
  - Clicking Kame closes `#fact-popup` and opens `#gemini-drawer` at the bottom-right for that animal.
- **Near-animal canvas positioning (desktop):** When opened from a canvas click (or from a chat coin for a visible entity), position `#fact-popup` near the animal's screen coordinates, clamped within the safe viewport bounds (clearing the top bar, left telemetry rail, bottom Story Dock, and — when `openedFromChat === true` — `#gemini-drawer`). Fall back to centered/bottom-sheet layout on mobile (`< 640px`).

### State Flow
```mermaid
stateDiagram-v2
    [*] --> CanvasIdle
    CanvasIdle --> FactCard_Direct : Click animal on canvas
    FactCard_Direct --> GeminiChat : Click Kame button on Fact Card
    FactCard_Direct --> CanvasIdle : Dismiss (× / Esc)
    GeminiChat --> FactCard_FromChat : Click Q&A animal coin (Kame hidden, Drawer stays open)
    FactCard_FromChat --> GeminiChat : Dismiss (× / Esc)
    GeminiChat --> CanvasIdle : Close Drawer
```

### Files to Modify
- `index.html` — Replace `#fact-ask-bar` in `#fact-popup` with `#btn-fact-kame` medallion button.
- `styles.css` — Style `.gemini-qa-coin` (`36px`, hover name tooltip), `#btn-fact-kame`, and near-animal `.fact-popup` positioning (`z-index: 54`).
- `ts/ui/sceneText.ts` — Add `openedFromChat` / `anchorX` / `anchorY` on `FactPopupData`, `clampFactPopupPosition()`, and `resolveSubjectFactData()`.
- `ts/ui/chatHistoryUi.ts` — Render `.gemini-qa-coin` via `renderEntityPortrait()`, hover tooltip, click handler, and `applyFactPopupAnchor()`; remove inline `.gemini-qa-subject` pill.
- `ts/ui/controllers.ts` — Update `showFactPopup()`, `closeFactPopup()`, and `closeGeminiDrawer()` for `openedFromChat` state, `#btn-fact-kame` visibility, and coin-click lookup.
- `ts/app.ts` — Replace `#fact-ask-bar` bindings with `#btn-fact-kame`, pass canvas click coordinates, and reorder `Escape` to dismiss `#fact-popup` before `#gemini-drawer`.
- `ts/voiceDock.ts` — Make retired `#fact-ask-bar` DOM references optional.
- `tests/animalCardKameLoop.test.ts` — Unit tests for `formatSpeciesCoinLabel`, `clampFactPopupPosition`, `buildUnifiedQaCardDom`, and `resolveSubjectFactData`.

---

## 3. Track Checklists

### Track A — UI, Routing & State Edge Cases
- [x] **Omitted vs. Explicit Inputs (Tri-State):** `openedFromChat` defaults to `false` only when omitted on direct canvas clicks; existing `ChatHistoryMessage` records without `subjectKey` fall back to `subjectName` matching without mutating stored records.
- [x] **Idempotency & Re-Entry:** Clicking the animal coin for the already-open `#fact-popup` entity refreshes/focuses without duplicating DOM or resetting `#gemini-drawer` scroll/messages.
- [x] **History & Focus Hygiene:** Opening `#fact-popup` from a chat coin does not push a browser history entry; dismissing `#fact-popup` (`×` or `Esc`) moves focus back to the originating coin button (or `#gemini-drawer`) before hiding `#fact-popup`.
- [x] **Panel-Swap Consistency:** Direct `Fact Card → Kame` transition preserves the dive pause lock (`pausedByFactPopup` → `pausedByGeminiDrawer`) and clears `#fact-popup` cleanly before revealing `#gemini-drawer`.

### Track B — Visual, Simulation & Standards Retrofit
- `N/A — Track A only (no canvas rendering, X-Ray, or narration timeline changes)`

---

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS | 2026-12-16 | 523/523 tests passing across 80 suites (at `ea5bdac`) |
| Live browser check (`1280×800` & `390×844`; routing/`Esc`/Back if Track A) | PASS | 2026-12-16 | Covered by `/check-ui` T1–T6 on `http://localhost:8123` |
| Local checkpoint commit (`feat(animal-card-kame-loop): implemented`) | PASS | 2026-12-16 | `6f5649c` (fixes at `ea5bdac`) |
| `/check-code main` | PASS | 2026-12-17 | Reviewed `6f5649c`, fixes verified at `ea5bdac`; deferred: none |
| `/check-ui plans/features/animal-card-kame-loop main http://localhost:8123` | PASS | 2026-12-17 | Reviewed `6f5649c`; Must-Fix: 0; deferred: none |
