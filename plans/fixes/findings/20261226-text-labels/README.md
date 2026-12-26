# Findings — `text-labels` Feature Check (Round 2)

Tracked follow-ups from `plans/code_reviews/20261225_text-labels_feature_check/report.md` (deferred rather than fixed in the Round 2 answer pass):

| ID | Tier | Where | Finding | Next step |
| :--- | :--- | :--- | :--- | :--- |
| F1 (`S1`) | Should-Fix | `ts/render/episodes/**` (`bubbleNet.ts:672`, `brinePool.ts:864-921`, `hydrothermal.ts:198`, `barreleyeThief.ts:463,469`, `orcaWaveWash.ts:350,1145`, `dolphinMudRing.ts:783`, `humboldtSquidDoubleLife.ts:647,786`) | Remaining direct canvas scene texts bypass `SceneLabelManager` (Sailfish & DVM were routed in Round 1; Blue Whale duplicate ruler text fixed in Round 2). | Decide per item which are counted labels vs. drawing annotations, then route counted ones through `enqueueSceneLabel`. |
| F2 (`S3`) | Should-Fix | `ts/render/hudLayout.ts:529,687` | `placeSpotlightBadge` and `placePopupCallouts` have no callers in `ts/`, only in `tests/side-cards-phone.test.ts`, `tests/scene-room.test.ts`, and `tests/sim-hud-xray.test.ts`. | Remove both helpers once those 3 test files are pointed at `SceneLabelManager` and `drawFrameSplash`. |
| F3 (`M9`) | Must-Fix, accepted by Vijay 2026-12-26 | `ts/render/sceneLabels.ts` (`computeFixedSlots`, nominal width 112) | Wide labels are cut off at the edge of an upright phone (`390×844`, X-Ray on: blue whale from 6 s, gannet from 4 s, barreleye from 11 s). | Goes into the story camera spec ("we need to redo that completely"), with a check that no label is cut off at 390 px. |
| F4 (`N3`) | Nice-to-have | `ts/render/sceneLabels.ts` (`holdY`) | A label keeps its height when its place moves far, and can hang away from its animal: gannet at `844×390`, 39-47 s, up to 143 px; on desktop blue whale "Car-Sized Heart" and swordfish "Warm Eye & Brain" (measured, not looked at). | Look at it with Vijay. |
| F5 | Test | `tests/ui/depthColumnContract.ts` | *Depth view* passes in some runs and fails in others: "Tap on open water closes the card" taps the page's footer (`atlas-map-footer`). | Repair the test before the merge gate. |
