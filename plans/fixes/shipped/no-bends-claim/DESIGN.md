# Fix Spec: "No Bends" claim on the whale, seals, narwhal and turtle (`no-bends-claim`)

> Copied from [`FIX_TEMPLATE.md`](../../../fixes/FIX_TEMPLATE.md). Archived 2026-12-07.

## Status & Sign-Off Log
| Gate | Status | Date | User's words / Notes |
| :--- | :--- | :--- | :--- |
| Fix Spec | Approved | 2026-12-07 | Vijay: "lets do the whale fix first as it is quick"; approved: "fix spec approved" |
| Implemented | Done | 2026-12-07 | Commit (`fix(no-bends-claim): implemented`): 2b45fe8 |
| Archived | Done | 2026-12-07 | Vijay: "verified, archive the fix" |

- **Track:** `Track B — Visual / Simulation / Retrofit`
- **Governing standards:** [`canvas-callouts-spec.md`](../../../../rules/standards/canvas-callouts-spec.md) (pill and badge text), [`episode-pacing-and-continuity-spec.md`](../../../../rules/standards/episode-pacing-and-continuity-spec.md) (narration headroom, if the clip is regenerated), [`x-ray-spec.md`](../../../../rules/standards/x-ray-spec.md) (lung pill).

## 1. Problem & Root Cause
The app tells kids that lung collapse means a diver "never gets the bends". The science says collapse **lowers** the risk but does not remove it:
- **Moore & Early 2004** (*Science* 306:2215, "Cumulative sperm whale bone damage and the bends"; [WHOI release](https://www.whoi.edu/press-room/news-release/cumulative-sperm-whale-bone-damage-and-the-bends)): sperm whale skeletons show bends-like bone damage (dysbaric osteonecrosis) that grows with age and size.
- **Hooker et al. 2012** (*Proc. R. Soc. B* 279:1041, "Deadly diving? Physiological and behavioural management of decompression stress in diving mammals"): diving mammals *manage* nitrogen risk with lung collapse, exhaling and behaviour; they are not immune.
- The beaked whale already had this claim marked **Refuted** (diver-c-cuviers-beaked-whale C8) and fixed to "N₂ Limited". The other divers kept the old wording because the guard's BANNED_CLAIMS only lists the beaked whale.

Where it shows (33 catalog lines: 17 `hud.lungs`, 15 `gemini.prompt`, 1 `story.text`, plus canvas text the catalog cannot see):

| # | Where | File | Divers | Current text |
| :-- | :-- | :-- | :-- | :-- |
| 1 | HUD Lung Volume | `ts/ui/hudText.ts:100` | whale, seal, weddell, narwhal, leatherback | `NN% • No Bends` |
| 2 | X-Ray lung pill | `ts/render/divers.ts:456, 863, 1191, 1569` | whale, seal, weddell, narwhal | `Lungs NN% • No Bends` |
| 3 | Spotlight badge + Story card | `ts/simEngine.ts:3610–3619` | non-beaked lung divers | `Alveoli Sealed • No Bends` / `PRESSURE ADAPTATION • NO BENDS` / "…preventing decompression sickness." |
| 4 | Gemini prompt | `ts/chatContext.ts:266` | same | "…so N₂ cannot enter blood (No Bends)" |
| 5 | Whale fact | `ts/content.ts:1170` | whale | "…so it never gets "the bends"!" |
| 6 | Whale story beat | `ts/divers.ts:326` | whale | "…so he won't get "the bends."" |
| 7 | **Narration** (has a WAV) | `ts/content.ts:2113`, `audio/narration/adapt_whale_lungs.wav` (15.4 s) | whale | "…sealing nitrogen away so he never suffers the bends." |
| 8 | Seal narration/fact | `ts/content.ts:2069` | seal | "…prevent nitrogen bubbles at extreme depth." |
| 9 | Code comments | `ts/data.ts:74`, `ts/render/divers.ts:236` | — | "N₂ cannot enter the bloodstream" / "(`No Bends`)" |

Note: narration text and Field Guide adaptation cards are not in the runtime text catalog, so a new test in `tests/runtime-text.test.ts` checks every Hero Diver's narration cues and adaptation cards against BANNED_CLAIMS (added from the `/check-code` Should-Fix).

Fine as written (they say "lower" or "keep out of lungs", not "never"): `ts/content.ts:1212`, `ts/simEngine.ts:3282`, `ts/divers.ts:509`.

## 2. Proposed Fix & Files Touched
Use the beaked whale's wording as the house phrase: **"N₂ Limited"** on short labels, **"lowers the risk of the bends"** in sentences.

| # | New text |
| :-- | :-- |
| 1 | `NN% • N₂ Limited` for every lung diver (drop the beaked-whale special case) |
| 2 | `Lungs NN% • N₂ Limited` |
| 3 | Badge `Alveoli Sealed • N₂ Limited`; phase `PRESSURE ADAPTATION • N₂ LIMITED`; title "Alveoli Collapse Flat to Limit Nitrogen!"; story "Below ~70 m, flexible alveoli fold flat and push air into the stiff windpipe, so far less nitrogen dissolves into blood—lowering the risk of the bends. {xrayHint}" |
| 4 | "…air shunted into rigid cartilage trachea sharply limiting N₂ uptake (lowers but does not remove bends risk)" — the sperm whale bone clause was dropped because this line also reaches the seal, Weddell and narwhal prompts, where the text guard flags "sperm whale" as a cross-species leak |
| 5 | "…This keeps most nitrogen out of its blood, lowering its risk of "the bends"!" |
| 6 | "…pushing air out of them to lower his risk of "the bends."" |
| 7 | "At one hundred meters—eleven atmospheres of pressure—flexible hinged ribs let his lungs collapse completely, keeping most nitrogen out of his blood to lower his risk of the bends." (26 → 30 words, about +2 s) |
| 8 | "…emptying his lungs to cut buoyancy and lower the risk of nitrogen bubbles at extreme depth." This is the voiced `launch_seal` clip (`audio/narration/launch_seal.wav`), so Decision 1 covers it too. |
| 9 | Comments match the new wording. |

**Guard:** move "No Bends", "never gets \"the bends\"", "never suffers the bends", "preventing decompression sickness", "cannot enter blood" and "prevent nitrogen bubbles" into BANNED_CLAIMS for whale, seal, weddell, narwhal and leatherback (cite this spec), so the claim can't come back. Update `tests/fixtures/runtime-text.catalog.txt`; fix any test that asserts the old text; `REQUIREMENTS.md` wording where it repeats "No Bends".

**Files:** `ts/ui/hudText.ts`, `ts/render/divers.ts`, `ts/simEngine.ts`, `ts/chatContext.ts`, `ts/content.ts`, `ts/divers.ts`, `ts/data.ts`, `tests/fixtures/text-guard.ts`, `tests/fixtures/runtime-text.catalog.txt`, affected tests, `REQUIREMENTS.md`, and (if Decision 1 = regenerate) `audio/narration/adapt_whale_lungs.wav`.

**Open question for Vijay:** regenerate the `adapt_whale_lungs` narration with the new line (recommended: the voice is the loudest place the claim appears), or keep the old audio and change only the on-screen text (the voice would then still say "never suffers the bends").

## 3. Track Checklists
### Track A — UI, Routing & State Edge Cases
N/A — text only; no routing, state or storage changes.

### Track B — Visual, Simulation & Standards Retrofit
- [x] **Applicable standards:** "N₂ Limited" (10 chars) is two characters longer than "No Bends"; check lung pill width and anti-overlap at `1280×800` and `390×844`; if the clip is regenerated, `tests/narration.test.ts` headroom must stay `≥ 1.5 s` (floor) with the real WAV.
- [x] **Factual claims:** every changed line says "limits/lowers", never "never/prevents", backed by Moore & Early 2004 and Hooker et al. 2012.

## 4. Verification & Review Record
| Check | Result | Date | Notes |
| :--- | :--- | :--- | :--- |
| `npm run typecheck && npm run build && npm test` | PASS (371/371) | 2026-12-07 | Includes `tests/narration.test.ts` with the two regenerated WAVs |
| Live browser check (`1280×800` & `390×844`) | PASS | 2026-12-07 | Whale at 880 m with X-Ray: HUD `15% • N₂ Limited` and pill `Lungs 15% • N₂ Limited` fit, no overlap, at desktop and 390×844. Only console error is the browser pane's service-worker fetch, unrelated to text |
| Local checkpoint commit (`fix(no-bends-claim): implemented`) | Done | 2026-12-07 | 2b45fe8 |
| `/check-code 20261207 plans/fixes/no-bends-claim` | PASS | 2026-12-07 | Reviewed 2b45fe8; Must-Fix: 0; Should-Fix applied (narration + adaptation cards banned-claims test; proven to fail on the old whale line); deferred: rename "Alveoli Sealed" badge / "Alveolar Collapse Shield" (Nice-to-have, still suggest a full seal); hero narration clips have no duration test (pre-existing) |
| `/check-ui plans/fixes/no-bends-claim 20261207 http://localhost:8123/` | PASS | 2026-12-07 | Reviewed 12eaf7d (built from 12eaf7d); Must-Fix: 0. Whale, elephant seal, Weddell, narwhal and leatherback HUD read `NN% • N₂ Limited`; whale and seal X-Ray pills fit at 1280-class and 390×844; story beat, alveoli story card and Field Guide card match rows 3, 5, 6 word for word; both regenerated clips played to their natural end (15.9 s, 15.6 s) with no overlap; smoothness whale hunt 99.3 %, sailfish comparison 99.0 %, longest frame 33 ms. Deferred: browser pane refuses service-worker registration on every page (`sw.js` serves 200 to curl; not touched by this fix); alveoli spotlight can surface late (655 m) behind queued spotlights while its text says "Below ~70 m" (pre-existing); listen check of the two new clips is Vijay's |

## Decision Log
| Date | Gate | Decision | Rejected | Why |
| :--- | :--- | :--- | :--- | :--- |
| 2026-12-07 | Spec | Reuse beaked whale's "N₂ Limited" wording for all lung divers | Diver-specific labels | One phrase, already reviewed, keeps pills short |
| 2026-12-07 | Build | Drop "sperm whale bones show bends-like damage" from the shared Gemini line (row 4) | Keep it, or make the line diver-specific | Shared line reaches seal/Weddell/narwhal; guard flagged the cross-species name |
| 2026-12-07 | Decision 1 | Regenerate both `adapt_whale_lungs` (771 KB) and `launch_seal` (757 KB) with the new lines (default voice/model of `generate-narration.mjs`) | Keep old audio | Vijay: "Sure" (whale) and "Ok" (seal) |
| 2026-12-07 | Build | Seal launch line (row 8) is a voiced clip; Decision 1 now covers both `adapt_whale_lungs` and `launch_seal` | — | Found during build |
