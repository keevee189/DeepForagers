# Bug sweep

Your ratings and answers, saved by `/bug-run --sweep`. The script rewrites this file; change it through a sweep.

| Card | Player impact | Your rating | Where | What the player sees | Answer | Card version |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `atlas-moved-marker-dot-hidden` |  |  | Atlas map, World View | markers and name tags hide the real-place dots at the ends of dotted lines |  | a1b2d9665c |
| `autoplay-unlock-skip-mute-click` |  |  | opening a link with sound on, then muting | sound was thought to start briefly before the mute, but the last check found this cannot happen as described |  | 5c97d342a2 |
| `barreleye-dome-label-clearance` |  |  | Barreleye story, chapter 3 | the Gimbal Lock badge can cover the Fluid Shield Dome label |  | e35629b535 |
| `barreleye-lens-compact` |  |  | Barreleye story, chapter 3, upright phone | the round Emerald Lens picture covers the end of the Fluid Shield Dome label |  | 5ccff6ed4b |
| `bubble-net-ch1-announce` |  |  | Humpback Bubble-Net story, chapter 1 | the first chapter's text and narration never play, and the welcome message stays instead |  | 33cec91921 |
| `chapter-toast-instant-hide-on-voice` |  |  | upright phone, Story Panel off, starting a voice question | the gold chapter message shows behind the voice bubble for a quarter of a second |  | cafe0a73c9 |
| `depth-preview-card-coverage` |  |  | Atlas, Depth view, worst on an upright tablet | the preview card hides many of the other animal icons while it is open |  | 98799639ea |
| `depth25d-all-chapters-test` |  |  | Antarctic Orca story, jumping from chapter 3 to 4 | the seal and bubble burst spotlights land slightly to one side, too little to notice |  | 5722827a4d |
| `gannet-airbags-badge-fit` |  |  | Cape Gannet, chapter 3, phones | the text "Airbags: Compressed" sticks out on both sides of its badge |  | a1d6068ea0 |
| `live-captions-voice-exit-sync` |  |  | story panel, turning captions off during a voice question | the old caption can show briefly when the voice question ends |  | beb1ab3216 |
| `manta-spotlight-stays-after-turning` |  |  | Manta story, chapter 3, turning the phone while paused | the spotlight ring stays at the manta's old place, on its tail and empty water |  | 848cc7c662 |
| `manta-telemetry-covers-head-other-chapters` |  |  | Manta story, chapters 1, 2 and 4, upright phone | the telemetry card covers the manta's head for part of each chapter, longest at the end of chapter 1 |  | c85acd9864 |
| `manta-telemetry-under-story-card` |  |  | Manta story, chapter 3, small upright phones | the story card covers the last rows of the telemetry card |  | fccae0bda6 |
| `orca-scale-bar-dock` |  |  | Antarctic Orca story, desktop and tablet | the story panel covers the end of the 10 m scale bar label |  | 59299e5470 |
| `popover-stacking-esc-order` |  |  | Settings, Shortcuts and Explorer Menu, desktop | one panel stays open under another with text showing through, one Esc closes both Settings and Shortcuts, and closing Settings loses keyboard focus |  | 495629b80f |
| `quick-tour-a11y-focus-trap` |  |  | Quick Tour, using the keyboard | pressing Tab past the last button moves to controls hidden behind the tour |  | 6e98d349da |
| `quick-tour-overlay-guards` |  |  | first visit, opening another panel within half a second | the Quick Tour opens on top of the panel the player just opened |  | be1a7ae9ad |
| `settings-popover-locator-visibility` |  |  | Settings, speed buttons | nothing noticeable: a testing tool reported the visible buttons as hidden |  | f33ee456f3 |
| `spotlight-badge-covers-cards-other-episodes` |  |  | Cuttlefish, Electric Ray, Marine Iguana, Cape Gannet and Swordfish stories, phones | spotlight badges cover part of the story's own side card |  | 64edd26e69 |
| `story-card-caption-overflow-phone` |  |  | Manta story, chapter 3, upright phones | the caption runs past the bottom edge of the story card |  | e472214d9b |
| `story-panel-off-landscape-guard` |  |  | landscape phone, Story Panel off, during a voice answer | nothing noticeable: the app uses the wrong layout rule behind the scenes |  | c8538b6ad1 |
| `story-stepper-over-heading-tablet` |  |  | Manta story, chapter 3, upright tablet | the chapter steps lie on the story card's heading |  | be0b686d5c |
| `tuna-spotlight-badge-jumps` |  |  | Bluefin Tuna dive with X-Ray on, upright phone | the spotlight badge jumps between places several times while it shows |  | e84f378648 |
| `voice-off-card-clear-on-cancel` |  |  | leaving a screen just after trying voice while it is locked | the voice reminder stays on the next screen for up to 3 seconds |  | 32dcf1a4bf |
| `voice-panel-narrow-phone-readouts` |  |  | every story and dive, very small landscape phones | the voice panel covers the right edge of the dive readouts |  | b763906c37 |
| `xray-labels-across-voice-panel` |  |  | Cuttlefish with X-Ray on, landscape phone, while talking to Kame | two labels land on the far side of the voice panel, a long way from the animal |  | 48247bc2ce |
| `xray-labels-tight-landscape` |  |  | Cape Gannet with X-Ray on, landscape phones | labels keep jumping to new spots, and on very small screens two still overlap |  | 5c8e4844ff |
