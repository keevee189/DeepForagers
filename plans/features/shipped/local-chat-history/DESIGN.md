# Feature Spec: Per-Episode Local Kame Chat History (`local-chat-history`)

> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` (or `plans/features/<id>/DESIGN.md`) with `Status: Exploring`. Do not modify production code until signed off (*"Fix spec approved"*). Keep in the active folder after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixes/shipped/<id>/` or `plans/features/shipped/<id>/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Approved | 2026-12-15 | "fix spec approved" (Vijay). Q1–Q5 were not answered one by one; resolved as in §4 (Q2, Q4, Q5 = recommended answers; Q1, Q3 = defaults applied at approval, reopen if Vijay wants otherwise). |
| 2a — Build & Polish | Approved | 2026-12-16 | "2a approved" (Vijay). |
| 2b — Checkpoint & Review | Approved | 2026-12-16 | Checkpoint `68127c6`; review fixes at `bc1f4d2`; `/check-code` & `/check-ui` both `PASS`. |
| Archived | Approved | 2026-12-16 | "lets archive it, move to daily and delete the dev branch" (Vijay). |

- **Status:** Implemented
- **Track:** `Track A — UI / Routing / State`
- **Governing standards (if Track B):** N/A — no canvas, narration, X-Ray or callout change.
- **Base branch:** `20261216` (day branch). Feature branch: `20261216-local-chat-history`.
- **Resolved paths:** `ts/app.ts` and `ts/ui/controllers.ts` remain unsplit on `20261216`; building directly against the current tree (`index.html:820` for `.gemini-window-controls`).

### Decision Log
| Date | Decision | Rejected alternatives | Why |
| :--- | :--- | :--- | :--- |
| 2026-12-15 | Kame chat history is kept **per episode/experience, in the browser only, in IndexedDB**. No login, server or DB. Ships before the server chat records of `google-sign-in` Phase 2. | `localStorage`; server `messages` table now. | IndexedDB is async (no main-thread stalls while a dive runs), has indexes and far more room than `localStorage`'s ~5 MB string store. Server storage needs sign-in first. |
| 2026-12-15 | Record shape mirrors the planned server `messages` table (`google-sign-in` DESIGN §4) plus a `turn_id` that groups a question with its answer. | Own ad-hoc shape. | Makes a later "save these chats to your family account" upload a straight copy. |
| 2026-12-15 | Keep the **last 50 Q&A pairs per experience**; when pair 51 lands, the oldest pair is dropped. | Unlimited; time-based expiry. | Bounded storage, predictable UI length. |
| 2026-12-15 | **Text only.** Voice turns store the transcript, never audio. | Store audio clips. | Size and privacy. |
| 2026-12-15 | Send only a **trimmed recent slice (last 10 turns = 5 pairs, max)** back to Gemini as context. | Whole history; none. | Keeps token cost and request size small; recent context is what matters for follow-ups. |
| 2026-12-15 | User can delete **one pair** (trash icon on each Q&A card, deletes question + answer by `turn_id`) or **clear the whole experience** ("Start over" in the Kame drawer header, one confirm). Settings "Clear all chats" is optional. | No delete; delete per message. | Kids and parents need an easy undo; deleting half a pair leaves orphans that confuse Gemini context. |
| 2026-12-15 | Call `navigator.storage.persist()` once, on the first save. | Never ask. | Lowers eviction risk on Chromium/Firefox. Safari caveat noted in §2.7. |
| 2026-12-15 | `mode` uses the server's values `text` \| `voice` (the thread said "typed \| voice"; `text` = typed). | `typed`. | Exact mirror of the server column avoids a mapping step on upload. |
| 2026-12-15 | Q1: every drawer in an experience shows the **whole experience history**; each card carries a small subject label (`subject_name`). | Show only the current subject's pairs. | Default applied at "fix spec approved". One timeline matches the Gemini context slice. |
| 2026-12-15 | Q2: when Gemini is offline or locked, saved chats show **read-only**; trash and Start over still work. | Hide history. | Recommended answer, accepted at approval. |
| 2026-12-15 | Q3: below 768 px wide or at `max-height: 600px`, **"Start over" moves to the bottom of the chat, beside the footnote**; header on wider screens. | Header on all sizes. | Default applied at approval; the phone header is already tight (`styles.css:5836`). |
| 2026-12-15 | Q4: **drawer chats only**. Voice questions asked during story playback (Story Archive) are out of scope. | Also save story-playback voice Q&A. | Recommended answer, accepted at approval. |
| 2026-12-16 | Reopened Q4 during 2a: **all voice Q&A** (both drawer voice and story-playback voice via Kame) are saved to `chatHistory` so audio turns never vanish on refresh; Story Log renders them from `chatHistory` without duplicating `story-voice-qa-card`. | Keep story-playback voice in-memory only. | User tested audio Q&A and observed it vanished on refresh. |
| 2026-12-15 | Q5: spec lives in **`plans/features/local-chat-history/`** (new user-facing capability, per AGENTS.md). | `plans/fixes/`. | AGENTS.md folder rule. |
| 2026-12-16 | Build now on `20261216-local-chat-history` (current unsplit tree); offline read-only uses Story Log drawer with Replay hidden/disabled and `"Gemini is not currently available for chat."` at the bottom; inline confirm banners for Start over and Settings › "Clear all chats" (`Esc` dismisses confirm before drawer). | Wait for split refactor; `window.confirm()`; modal `<dialog>`. | Settled in pre-2a `/grill-me`; inline confirm respects `Esc` hierarchy and works cleanly in automated/touch UI. |

## 1. Problem & Root Cause
Every Kame conversation is thrown away as soon as the drawer reopens, the subject changes or the page reloads, so a child who comes back to an episode starts from zero and Kame forgets what was just asked.

- `OverlaysController.openGeminiDrawer()` wipes the thread on every open: `activeInteractionId = null` and `geminiMessages.innerHTML = ''` (`ts/ui/controllers.ts:1720`, `:1774`). `openStoryLogDrawer()` does the same (`:1801`, `:1891`).
- Gemini's memory is only the server-side Interactions chain: `previousInteractionId` is held in memory (`ts/ui/controllers.ts:1366`, set in `onDone` at `:2241–2245`) and sent by `streamChatQuestion()` (`ts/chatClient.ts`). Nothing persists it, and reset on every drawer open ends the chain.
- Voice turns spoken in the drawer (`appendVoiceTurnToDrawer`, `ts/ui/controllers.ts:2132`, fed by `onRecordChatQa` at `ts/app.ts:488`) are shown but never reach the text chain, so a typed follow-up to a spoken question has no context.
- The only other record is the in-memory Story Archive (`HudController.appendVoiceQaToStoryLog`, `ts/ui/controllers.ts:567`, capped at 60 entries, voice only), which dies on reload.
- No IndexedDB or `navigator.storage` use exists anywhere in `ts/` today.

## 2. Proposed Fix & Files Touched

### 2.1 Experience key
Reuse the existing key from `getChapterKey()` (`ts/app.ts:466–469`): `episode:<RareEpisodeId>` during an episode, `diver:<DiverSpecies>` otherwise. This is the same format as the server's `experience_key` example (`episode:whale_fall`). One history per key, shared by every drawer opened in that experience (creature cards, live scene, Story Log), each card labelled with its subject (§4 Q1).

### 2.2 Storage: IndexedDB schema
- DB `deepforagers-chat`, version `1`, object store `messages`, keyPath `id`.
- Indexes: `by_experience_created` on `[experience_key, created_at]`; `by_turn` on `turn_id`.
- One record per message (a pair = two records sharing `turn_id`):

| Field | Type | Server column (`google-sign-in` §4) | Notes |
| :--- | :--- | :--- | :--- |
| `id` | string (`crypto.randomUUID()`) | `id` | Client UUID; server may re-key on upload. |
| `experience_key` | string | `experience_key` | §2.1 |
| `turn_id` | string (UUID) | — (new) | Groups question + answer. Proposed as an extra column for the server table so uploads keep pairs. |
| `role` | `'user'` \| `'gemini'` | `role` | |
| `mode` | `'text'` \| `'voice'` | `mode` | Voice = transcript only. |
| `content` | string | `content` | Plain text as shown (answers stored as the final markdown-lite text passed to `appendFormattedChatText`). Capped at 4 000 chars per message. |
| `created_at` | string, ISO 8601 UTC | `created_at` | Answer's `created_at` ≥ question's. |
| `subject_name` | string, optional | — (local only) | Creature/scene name from the snapshot (`ChatEntitySnapshot.name`), shown as a small label on the card; dropped or added as a column at upload time. |

- No `conversant_id`: there is no login. On a later upload the server assigns the signed-in conversant.

### 2.3 New module `ts/chatHistory.ts`
Split into a pure core (Node-testable) and a thin IndexedDB adapter:
- **Pure:** `buildPair(experienceKey, question, answer, mode, subjectName, now) → [userMsg, geminiMsg]`; `pairsToDrop(existingTurnIds, cap = 50)`; `recentTurnsForContext(messages, maxTurns = 10, maxChars)` (newest last, whole pairs only); `groupIntoPairs(messages)` (orphans — a lone `user` or `gemini` row — are dropped on read).
- **Adapter:** `ChatHistoryStore` with `load(key)`, `savePair(...)` (write pair + trim to 50 in **one** readwrite transaction), `deletePair(turnId)`, `clearExperience(key)`, `clearAll()`, `requestPersistence()`.
- **Graceful fallback:** if `indexedDB` is missing or `open()` fails (private mode, blocked, quota), the store becomes an in-memory map for the session and the app shows no error. Chat never blocks on storage: saves are fire-and-forget after the answer has rendered.

### 2.4 Saving turns
- **Typed** (`submitGeminiQuestion`, `ts/ui/controllers.ts:2184`): save one pair in `onDone` only when the answer has text. Errors and aborts save nothing. The "quiet sea" fallback line is not saved.
- **Retry/replay** (`replayTurn` path, `:2190–2200`): the re-asked card reuses the old card's `turn_id`; the old pair is replaced (delete + save in one transaction), not duplicated. The card element carries `data-turn-id`.
- **Voice in the drawer** (`appendVoiceTurnToDrawer`, `:2132`): save a pair with `mode: 'voice'`. Interrupted voice turns are already not recorded (`ts/voiceDock.ts:243`), so nothing changes there.
- **Voice outside the drawer** (`onRecordQa` → Story Archive only, `ts/app.ts:485`): out of scope, not saved (§4 Q4).

### 2.5 Restoring and showing history
- On `openGeminiDrawer` / `openStoryLogDrawer`, after the existing reset, load the experience's pairs and render them with `_createUnifiedQaCard` (`:2522`) above the empty hint / starter chips (Story Log: below the story-paper card). Restored voice pairs keep the 🎙️ voice styling; Read Aloud works on restored answers.
- Each card gets a small trash button (`aria-label="Delete this question and answer"`). Deleting removes both records by `turn_id` and the card; focus moves to the next card's trash button, else the chat input.
- Header gets **"Start over"** (icon button in `.gemini-window-controls`, `index.html:820`), shown only when the experience has history. Below 768 px or at `max-height: 600px` it moves to the bottom of the chat beside the footnote (§4 Q3). Clicking it opens an inline confirm banner inside the drawer ("Clear all of Kame's chat for this dive?" + Cancel / Clear; `Esc` closes the confirm before closing the drawer), then `clearExperience(key)`, empty the thread, reset `activeInteractionId`.
- Settings › **"Clear all chats"** row (`index.html:154` settings popover) with an inline confirm banner, clearing all experiences via `clearAll()`.
- When Gemini is offline/locked in Story Log, restored cards hide/disable Replay, and the bottom of the drawer displays **"Gemini is not currently available for chat."**
- The Story Archive badge count is unchanged (it counts story beats, not chats).

### 2.6 Sending recent context to Gemini
- Client: `StreamChatOptions` gains `recentTurns?: { role: 'user' | 'gemini'; text: string }[]` (`ts/chatClient.ts`). Sent **only on the first question after a drawer open** (when `activeInteractionId` is null), like `screenshot` and `storyLog` today (`ts/ui/controllers.ts:2226–2234`). Later questions ride the Interactions chain, so the slice is never sent twice.
- Slice: last 10 turns (5 whole pairs) of this experience, each `text` cut to 600 chars, ≤ 6 000 chars total. Voice and typed turns are mixed in time order, which also fixes "typed follow-up to a spoken question has no context".
- Server: `validateChatRequest` (`ts/chatContext.ts:1259`) accepts and sanitises `recentTurns` (array ≤ 10, role whitelist, string, per-item and total char caps; still under `MAX_BODY_BYTES = 196_608`, `:96`). `buildSystemInstruction` (`:185`) appends a short **"Recent conversation with this explorer"** block after the story log, marked as earlier turns, not new instructions. Chosen over sending multi-turn `input` because it reuses the proven `storyLog` path and keeps the screenshot + question input unchanged (`ts/server.ts:596–607`).
- `previousInteractionId` is **not** persisted: it can expire upstream and would tie history to a server-side object we do not control.
- `API.md` documents the new `recentTurns` body field on `POST /api/chat`.

### 2.7 Privacy & durability notes (shown nowhere on screen; for README/REQUIREMENTS)
- Everything stays on this device; nothing is sent anywhere except the ≤ 10-turn slice that goes to Gemini with a question, as today's question already does.
- Anyone using the same browser profile can read the chats. That matches the agreed family model ("family can read any chat").
- `navigator.storage.persist()` is requested once on first save; the result is ignored.
- **Safari / iOS:** WebKit deletes script-writable storage (IndexedDB included) after **7 days of browser use without a visit** to the site, unless the site is added to the Home Screen (WebKit "Full Third-Party Cookie Blocking and More", 2020). `persist()` does not override this on Safari. Private browsing keeps nothing past the session.
- Clearing site data in the browser deletes all chats; there is no undo.

### 2.8 Mockup (described only; not made yet)
The fix template does not require one. If Vijay wants a visual check before 2a, a one-file `plans/features/local-chat-history/preview.html` would show the drawer with 3 restored pairs (one 🎙️ voice), the per-card trash icon, the "Start over" header button and its confirm, at `1280×800` and `390×844`. Not built now.

### 2.9 Footnote (on-screen copy)
- One line at the bottom of the Kame chat thread (below the last card, above the input), small muted text, shown whenever the drawer is open for an experience, even before the first question.
- Fixed copy, no hero name: **"Kame remembers your last 50 questions · this device only"**.
- Short fallback: **"Last 50 questions · this device only"**, used on narrow screens or whenever the full line would wrap.
- **Must stay on one line, including on 360 px-wide phones and in landscape:** `white-space: nowrap`. Choose between the two lines with a width check (a container query or a measured fit at render and on resize), never by cutting text with an ellipsis mid-phrase. Both strings must fit at 360 px with the drawer's footnote font size.
- The `50` comes from the same constant as the cap in §2.3, never typed twice.

#### Copy deck (every new on-screen line; the fix template has no copy section, so it lives here and the 2a text review checks against it)
| Where | Text |
| :--- | :--- |
| Chat footnote | Kame remembers your last 50 questions · this device only |
| Chat footnote (narrow fallback) | Last 50 questions · this device only |
| Trash icon `aria-label` / tooltip | Delete this question and answer |
| Header button | Start over |
| Start over confirm | Clear all of Kame's chat for this dive? |
| Offline read-only notice | Gemini is not currently available for chat. |
| Settings row | Clear all chats |
| Clear all chats confirm | Clear all saved Kame chats on this device? |

### 2.10 Files touched (provisional paths, see header)
| File | Change |
| :--- | :--- |
| `ts/chatHistory.ts` (new) | Pure core + IndexedDB adapter (§2.3). |
| `ts/ui/controllers.ts` | Load/render history on drawer open; save on done/voice; `data-turn-id` on cards; trash + Start over handlers; send `recentTurns`. |
| `ts/app.ts` | Pass the experience key (from `getChapterKey`) and the store into `OverlaysController`. |
| `ts/chatClient.ts` | `recentTurns` in `StreamChatOptions` and request body. |
| `ts/chatContext.ts` | Validate `recentTurns`; add the block to `buildSystemInstruction`. |
| `index.html`, `styles.css` | Start over button, trash icon, confirm, chat footnote (§2.9), optional Settings row. |
| `tests/chatHistory.test.ts` (new) | Pure core: pair build, 50-pair trim, slice selection & caps, orphan drop. |
| `tests/chat.test.ts` | `recentTurns` validation (bad role, too many, too long) and system-instruction block. |
| `tests/ui/smoke.ui.ts` | Ask → reload → history shown; delete pair; Start over; storage blocked → chat still works. |
| `API.md`, `REQUIREMENTS.md`, `README.md` | New body field; shipped behaviour; privacy/Safari note. |

## 3. Track Checklists

### Track A — UI, Routing & State Edge Cases
- [x] **Omitted vs. Explicit Inputs (Tri-State):** Missing `recentTurns` on the wire = no history block (old clients keep working). A failed or missing IndexedDB never clears or overwrites stored chats; it only falls back to memory. Opening the drawer never deletes history; only the trash icon, Start over and Clear all do.
- [x] **Idempotency & Re-Entry:** Reopening the drawer for the same experience re-renders the same history once (no duplicate cards); a second open while a save is in flight does not lose that pair. Retry replaces the pair by `turn_id` instead of adding one. Two tabs on the same experience: each save+trim is one transaction, so the cap holds.
- [x] **History & Focus Hygiene:** Delete, Start over and its confirm push no browser history entries; `Esc` closes the confirm first, then the drawer (existing hierarchy). After a delete, focus moves to the next trash button or the input; after Start over, to the input.

### Track B — Visual, Simulation & Standards Retrofit
N/A — DOM drawer only; no canvas rendering, narration, X-Ray, callout or telemetry change, and no new on-screen science claims.

## 4. Resolved Questions (2026-12-15, at "fix spec approved")
1. **Thread scope:** whole experience history in every drawer, each card labelled with its subject.
2. **Gemini offline or locked:** Story Log drawer opens read-only when offline (`openGeminiDrawer` stays gated as today); saved chats are shown read-only with Replay hidden/disabled, delete and Start over still work, input and starter chips stay hidden, and **"Gemini is not currently available for chat."** is shown at the bottom.
3. **Phones & landscape:** below 768 px or at `max-height: 600px`, "Start over" sits at the bottom of the chat next to the footnote; header elsewhere. They share a line only if the footnote still fits on one line (short fallback first); otherwise the button sits on its own line above the footnote.
4. **Story-playback voice Q&A:** also saved to `chatHistory` (`mode: 'voice'`); Story Log renders all saved pairs from `chatHistory` without duplicating an in-memory voice section.
5. **Folder:** moved to `plans/features/local-chat-history/`.

## 5. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS (519/519, 80 suites) | 2026-12-16 | |
| Live browser check (`1280×800` & `390×844`; routing/`Esc`/Back if Track A) | | | Ask, reload, history restored; delete pair; Start over; DevTools "block storage" → chat still works |
| Local checkpoint commit (`feat(local-chat-history): implemented`) | `68127c6` (fixes at `bc1f4d2`) | 2026-12-16 | Clean git tree before review |
| `/check-code <base-branch> plans/features/local-chat-history` | PASS | 2026-12-16 | Reviewed `68127c6` (Should-Fix items addressed at `bc1f4d2`); Must-Fix: 0; deferred: none |
| `/check-ui plans/features/local-chat-history <base-branch> <url>` (whenever shipped files changed; else `N/A — nothing shipped changed`) | PASS | 2026-12-16 | Reviewed `68127c6`, fixes verified at `bc1f4d2` on `http://localhost:8123` (`1280×800`, `390×844`, `360×740`, `740×360`); Must-Fix: 0; deferred: none |
