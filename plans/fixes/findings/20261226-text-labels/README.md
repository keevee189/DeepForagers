# Findings — `text-labels` Feature Check (Round 2)

Tracked follow-ups from `plans/code_reviews/20261225_text-labels_feature_check/report.md` (deferred rather than fixed in the Round 2 answer pass):

| ID | Tier | Where | Finding | Next step |
| :--- | :--- | :--- | :--- | :--- |
| F1 (`S1`) | Should-Fix | `ts/render/episodes/**` (`bubbleNet.ts:672`, `brinePool.ts:864-921`, `hydrothermal.ts:198`, `barreleyeThief.ts:463,469`, `orcaWaveWash.ts:350,1145`, `dolphinMudRing.ts:783`, `humboldtSquidDoubleLife.ts:647,786`) | Remaining direct canvas scene texts bypass `SceneLabelManager` (Sailfish & DVM were routed in Round 1; Blue Whale duplicate ruler text fixed in Round 2). | Decide per item which are counted labels vs. drawing annotations, then route counted ones through `enqueueSceneLabel`. |
| F2 (`S3`) | Should-Fix | `ts/render/hudLayout.ts:529,687` | `placeSpotlightBadge` and `placePopupCallouts` have no callers in `ts/`, only in `tests/side-cards-phone.test.ts`, `tests/scene-room.test.ts`, and `tests/sim-hud-xray.test.ts`. | Remove both helpers once those 3 test files are pointed at `SceneLabelManager` and `drawFrameSplash`. |
