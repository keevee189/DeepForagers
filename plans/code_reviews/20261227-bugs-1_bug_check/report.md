# 20261227-bugs-1: all good

Checked by Claude (Opus 5.6), 2026-12-27, at `0190457`. Built by Antigravity (Gemini Neon, Medium). Tests on this commit: typecheck and build, 844 of 844 unit tests, 64 of 64 browser tests (whole suite). Own server on port 35799 from the run's worktree; "before" is `989e7bc`, whose app files are the same as on `20261227`.

| Bug | What | Result | Evidence |
| :--- | :--- | :--- | :--- |
| 2 | End card covers the whole screen, no undimmed strip | PASS | All 32 stories on `844×390`, `568×320`, `667×375`, `390×844`, `1280×800`: overlay is exactly the screen, 160 measurements. [Picture](bug2-landscape.webp) |
| 2 | Quiz, Passport and `×` visible and clickable | PASS | Same 160: inside the screen, nothing on top. Only the Cuttlefish at `568×320` scrolls, by 11 px; its buttons show |
| 2 | `×`, tap beside the card, `Esc`, Quiz, Passport | PASS | Each one tried at `844×390`; the card closes, the quiz and the passport open |
| 2 | *Expedition Complete* and *Episode Complete!* are gone | PASS | All 32 titles read |
| 6 | 128 stamps, matte, four colors easy to tell apart | PASS | All 128 looked at beside the old ones; passport on phone, sideways phone and desktop. [Picture](bug6-passport-phone.webp) |
| 6 | An app with old stamps in its cache shows the new ones | PASS | Old version opened with its service worker, then the new one on the same port: `?v=3` and cache `v2` after the first reload, `v1` gone |
| 6 | Files | PASS | 3.8 MB in all (6.5 MB before); the two Kame stamps are unchanged |
| 7 | Map, sideways phone: whole card on screen after a tap | PASS | 19 pins in four regions on `861×384`, `844×390`, `667×375`: 57 of 57, before 1 of 57. Also Americas, Indo-Pacific and the world map. [Picture](bug7-map-landscape.webp) |
| 7 | A second tap on the same spot does not close the card | PASS | Same pins; also with smooth scrolling, 80 to 1000 ms after the first tap |
| 7 | The button, and the pin itself, start the dive; a tap beside closes the card | PASS | As before the fix |
| 7 | `Depth`: whale tapped twice, phone turned, Penguin at `1024×768` | PASS | `390×844`: stays open (before: closed). `412×915` to `915×412`: 204 to 404 of 412 px (before: to 554). Penguin: 7.5 px gap (before: −0.5) |
| 7 | Upright phone and desktop: page moves no more than before | PASS | 0 of 57 taps moved the page, before and after |
| 7 | F5, mouse on a phone-sized window | listed | Left out as the card allows; row F1 of the run's list |
| All | The address bar of a phone slides away while a card is open | PASS | No jump that was not there before |
| All | The fixes together | PASS | No shared code files; no page errors in any run |
| All | New tests fail without the fixes | PASS | Run on `20261227`: 6 of 6 unit tests and the Atlas browser test fail |

## Wrong
Nothing.

## For the findings list
F2 and F3 in [`findings.md`](../../fixes/findings/20261227-bugs-1-check/findings.md).

## Only you can check
- **Bug 6:** do you like the stamps? The silver Emperor Penguin has a paler rim than the other silver ones, and on a few stamps the drawing touches the tier word, as it did before (Antarctic Brinicle most of all).
