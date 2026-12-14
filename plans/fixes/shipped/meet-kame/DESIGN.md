# Fix Spec: Meet Kame Card, Say-My-Name Clip & Gemini Attribution Footer (`meet-kame`)

> **How to use:** Copy to `plans/fixes/<id>/DESIGN.md` (or `plans/features/<id>/DESIGN.md`) with `Status: Exploring`. Do not modify production code until signed off (*"Fix spec approved"*). Keep in the active folder after implementation until verified and explicitly archived (*"Verified, archive the fix"* → move to `plans/fixes/shipped/<id>/` or `plans/features/shipped/<id>/`).

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Approved | 2026-12-13 | Vijay: *"yes please we should implement it. can we do it in a dev branch"* (branched `20261213-meet-kame` from `20261213`). |
| 2a — Build & Polish | Done | 2026-12-13 | Implemented D11–D14 & Appendix K on `20261213-meet-kame`; `459/459` unit tests + live `1280×800` / `390×844` browser check passed. |
| 2b — Checkpoint & Review | Done | 2026-12-13 | Commit `f1bb509`; `/check-code` `PASS` (`Must-Fix: 0`), `/check-ui` `PASS` (`Must-Fix: 0`). |
| Archived | Done | 2026-12-13 | Vijay: *"verfied archive it and merge back to 20261213 too :)"* → moved to `plans/fixes/shipped/meet-kame/`. |

- **Track:** `Track A — UI / Routing / State` *(plus static narration audio clip & factual claim verification for the Meet Kame card)*
- **Governing standards (if Track B):** N/A — DOM drawer header/footer, Settings legal line, and modal/card UI; no canvas changes.

## 1. Problem & Root Cause
`story-panel-gemini` Phase 1 and `kame-hold-to-talk` / `kame-experience-review-fixes` shipped the round **Kame** turtle icon, life-stage progression (`hatchling` → `juvenile` → `adult` → `elder`), `"ASK KAME"` / `"YOUR STORY WITH KAME"` drawer headers, the `"Powered by Google Gemini · Gemini can make mistakes"` chat footer, and Kame's system-prompt identity. Remaining unbuilt work from `story-panel-gemini` Phase 2 (D12–D14 & Appendix K): no `"Meet Kame"` introduction card inside the drawer, no `"🔊 KAH-meh"` pronunciation clip, and no Settings legal line (`"Gemini is a trademark of Google LLC"`).

## 2. Proposed Fix & Files Touched
1. **Drawer top-border Meet Kame medallion (D12):** Add `#btn-meet-kame`, a centered `38 px` golden-rimmed Kame medallion (`32 px` SVG, matching the Story Dock's golden fill) straddling the top border of `#gemini-drawer` (with a 2-second glow pulse on drawer open, disabled under `prefers-reduced-motion`). Hide `.gemini-eyebrow` when Kame is online (keeping `"YOUR DIVE STORY LOG"` when offline), and hide the medallion while `#meet-kame-card` is open.
2. **"Meet Kame" card (D13, Appendix K):** Short card (4–5 kid-friendly lines) covering Urashima Taro, Chinese oracle-bone turtle shells, Kurma, Turtle Island, and real sea turtle navigation/biology science. Myths are labelled as stories and science as facts; all factual claims in Appendix K below must be verified against sources and pass the text-review gate before sign-off.
3. **Say-my-name clip (D14):** `"🔊 KAH-meh"` pill next to Kame's name playing a short pre-recorded static audio clip in the narrator's voice (`"Kah-meh. Hello, I'm Kame."`) with no runtime API call, respecting the app's mute setting.
4. **Settings legal line (D11):** `"Gemini is a trademark of Google LLC"` (exact text from Google's Legal line generator; the chat footer `"Powered by Google Gemini · Gemini can make mistakes"` is already shipped).

### Files
`index.html`, `styles.css`, `ts/app.ts`, `ts/ui/controllers.ts`, `audio/narration/` (static say-my-name WAV/MP3), `tests/chat.test.ts` / `tests/ui/smoke.ui.ts`.

## 3. Track Checklists
### Track A — UI, Routing & State Edge Cases
- [x] **Omitted vs. Explicit Inputs (Tri-State):** No new stored settings; `"🔊 KAH-meh"` clip respects the existing mute/audio toggle (`DocumentaryNarrator.playOnce('meet_kame_name')`).
- [x] **Idempotency & Re-Entry:** Opening/closing the `"Meet Kame"` card inside the drawer preserves the active chat messages and story log; re-clicking `"🔊 KAH-meh"` restarts cleanly without overlapping clips (`this.stop()` before play).
- [x] **History & Focus Hygiene:** Opening `"Meet Kame"` does not push browser history; `Esc` closes the card first before closing the drawer and returns focus to `#btn-meet-kame`.

### Track B — Visual, Simulation & Standards Retrofit
- [ ] **Applicable `rules/standards/*.md` invariants:** N/A — no canvas or episode simulation changes.
- [x] **Factual claims & telemetry:** All 8 historical/scientific claims in Appendix K verified with cited sources (2026-12-13); text-review gate to run in 2a after copy is wired.

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | **PASS** | 2026-12-13 | `459/459` unit tests (67 suites) passed. |
| Live browser check (`1280×800` & `390×844`; routing/`Esc`/Back if Track A) | **PASS** | 2026-12-13 | Verified `1280×800` & `390×844` (`0` console/page errors, `scrollW === clientW`, `#meet-kame-card` & `.settings-legal` verified); `npm run test:ui` `43/44` passed (Meet Kame `Esc` + focus-restore passed; 1 pre-existing failure in `tab-order-and-gemini-focus` on disabled `#btn-gemini-send`). |
| Local checkpoint commit (`fix(meet-kame): implemented`) | **Committed** | 2026-12-13 | `f1bb509` (clean git tree before review) |
| `/check-code 20261213` | **PASS** | 2026-12-13 | Reviewed `f1bb509`; Must-Fix: 0; deferred: none |
| `/check-ui plans/fixes/meet-kame 20261213 http://127.0.0.1:8124` | **PASS** | 2026-12-13 | Reviewed `f1bb509` (built from `f1bb509`); Must-Fix: 0; deferred: none (1 Should-Fix: 2nd Esc within 380 ms debounce leaves drawer open until next Esc) |

## Appendix K — "Meet Kame" card, draft copy (needs claim verification & text-review gate)
Mockup: [`../../features/shipped/story-panel-gemini/mockup-meet-kame.png`](../../features/shipped/story-panel-gemini/mockup-meet-kame.png)

Header: turtle avatar · **Kame** · 🔊 KAH-meh · *The sea sage*

> Hello, I'm Kame. My name means "turtle" in Japanese. I have been swimming through the ocean, and through people's stories, for a very long time. Ask me anything about the dive you're on, and I'll do my best to help.

**Turtles in old stories** (tag: STORIES)
- **Japan:** A kind fisherman named Urashima Taro saved a sea turtle. To thank him, the turtle carried him down to the Dragon Palace at the bottom of the sea.
- **China:** Over 3,000 years ago, people carved questions on turtle shells and looked for answers in the cracks. Some of the oldest Chinese writing is on those shells.
- **India:** In Hindu stories, Vishnu became a giant turtle named Kurma and held a mountain on his back while the great ocean was churned.
- **North America:** In many Indigenous stories, the land rests on a great turtle's back. That is why some people call North America "Turtle Island".

**Real turtle superpowers** (tag: SCIENCE)
- Sea turtles have swum Earth's oceans for over 100 million years, since the time of the dinosaurs.
- Green sea turtles cross thousands of kilometers of open ocean, partly by sensing Earth's magnetic field.
- Many green sea turtles come back to nest on the same beach where they hatched, decades later.
- Green sea turtles are named for their green fat, which comes from eating seagrass and algae.
- A resting sea turtle can hold its breath for hours.
- Kame lives a whole lifetime in one dive. Real green turtles take about 30 years just to grow up.

Card footer: "My answers come from Google Gemini, an AI. I can make mistakes, so if something sounds surprising, check it with a grown-up or a book."

### Verified Claims & Sources (2026-12-13)
| Claim | Where used | Source | Confidence | Decision |
| :--- | :--- | :--- | :--- | :--- |
| Sea turtles > 100M years old (*Desmatochelys padillai*, > 120 Ma, Early Cretaceous Colombia) | Science bullet 1 | Cadena & Parham (2015), *PaleoBios* / Colombian fossil record | High | Use |
| Green sea turtles navigate thousands of km using Earth's magnetic field | Science bullet 2 | Lohmann & Lohmann (UNC Chapel Hill), geomagnetic map & compass studies | High | Use |
| Natal homing to birthplace beach decades later (geomagnetic imprinting) | Science bullet 3 | Lohmann et al., *Current Biology* / NOAA Fisheries | High | Use |
| Named for green subdermal fat/cartilage from seagrass & algae diet | Science bullet 4 | NOAA Fisheries (*Chelonia mydas* species profile) | High | Use |
| Resting sea turtle can hold breath for hours (2–5 h resting/sleeping) | Science bullet 5 | NOAA Fisheries | High | Use |
| Green turtles take ~30 years to mature (20–50 yr range, ~25–35+ yr typical) | Science bullet 6 | NOAA Fisheries | High | Use |
| Shang dynasty oracle bones (> 3,000 years ago, c. 1250 BCE at Yinxu; turtle plastrons & oldest Chinese writing *jiǎgǔwén*) | Story bullet 2 | Columbia University Asia for Educators / Smithsonian / Anyang archaeological record | High | Use |
| Urashima Taro (Japanese folklore), Kurma (Hindu *Samudra Manthan*), Turtle Island (Haudenosaunee & Anishinaabe creation traditions) | Story bullets 1, 3, 4 | Explicitly framed and tagged as `STORIES` | High | Use |
