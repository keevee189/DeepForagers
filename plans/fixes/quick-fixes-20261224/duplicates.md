# Facts shown twice: all 8 dives and 24 stories

Only a list; nothing here is fixed (`quick-fixes-20261224`, item 14).

**How it was made (2026-12-24):** every canvas text and the readout bar were recorded at `390×844` with X-Ray on, for about 3.5 s per chapter. So a message that comes later in a chapter can be missing, and two texts in one row were seen in the same 3.5 s, not always at the same moment. The desktop side panels were not compared.

## Look at these first: the two places disagree
| Where | One place says | The other says |
| :--- | :--- | :--- |
| `whalefall` ch. 4 | strip: "Year 2 • Sulfophilic Reef" | pop-up: "YEAR 5+ • SULFOPHILIC REEF!" |
| Elephant seal, step 3 | badge: "Bradycardia • 8 bpm" | label and top bar: "14 bpm" |
| Leatherback, step 1 | label: "Heart Slows" | top bar: "HR steady" |
| `gannet_plunge_dive` ch. 1 | label: "Chest Airbags: Ready" | card: "Airbags: Standby" |
| `gannet_plunge_dive` ch. 1 | badge: "17°C" | top bar: "19.4°C" (may be air and water) |

## Stories
| Story | Said more than once |
| :--- | :--- |
| `hydrothermal` | ch. 1–2: 380 °C and 241 atm (label, pop-up, top bar) · ch. 3: yeti crabs farming (pop-up, badge) |
| `orca_wave_wash` | floe size and crest height (label, top bar) · ch. 4: bubble burst (pop-up, badge) |
| `whalefall` | ch. 3: Osedax · ch. 4: sulfophilic reef (strip, pop-up) |
| `brinicle` | ch. 1: "Clear Blood • 0% Hemoglobin" twice, in two word orders · ch. 3: touchdown (pop-up, badge) |
| `dvm` | ch. 3: phantom seafloor three times · ch. 1 and 4: dusk and dawn |
| `bubble_net` | ch. 1: spiral dive · ch. 2: 6× volume four times, twice in one strip · ch. 3: 120 dB trumpet · ch. 4: submerged, 15,000 gal |
| `brine_pool` | ch. 1–2: 165 PSU, "salt beats heat" · ch. 4: methane mussels |
| `barreleye_thief` | 475 nm filter (card, label, pop-up) · ch. 3: 90° → 0° (pop-up, badge) |
| `thresher_whip` | ch. 3: ~80 km/h three times |
| `blue_whale_gulp` | ch. 3: ram, not suction (label, badge) |
| `iguana_cold_dive` | water 17 °C (card, top bar; ch. 2 also badge) |
| `swordfish_bullet_time` | ch. 1: eye +2 °C (label, card), water 27.5 °C (card, top bar) · ch. 3: cold-eye view |
| `gannet_plunge_dive` | heart rate and airbags (label, card) |
| `cuttlefish_hypnosis` | cuttlebone 78 %, 36 bpm (label, card) · ch. 2: 2.5 Hz · ch. 3: "1.0× REAL SPEED" twice, 25 ms · ch. 4: dolphin ambush |
| `hammerhead_breath_hold` | 26.0 °C (label, badge, top bar) |
| `manta_ricochet` | clog, ram speed and stomach (label, card) · ch. 1: 28 °C and depth (badge, top bar) |
| `electric_ray_battery` | battery 92 %, 1.5 µV (label, card) · ch. 3: "1.0× real speed" twice |
| `mantis_shrimp_strike` | saddle load, 26 °C (label, card) · ch. 3: 2.7 ms three times · ch. 4: armor intact |
| `sailfish_invisible_sword` | ch. 1: 6 hunters · ch. 2: no flinch (card, footer) |
| `octopus_long_watch` | meals and stomach (card, label), water ~10 °C (card, top bar) |
| `humboldt_squid_double_life` | ch. 1: depth ~300 m (card, top bar) |
| `larvacean_mucus_palace` | depth, pressure and water (card, top bar) |
| `dolphin_mud_ring` | bank depth (card, top bar) · ch. 2: ring-maker three times |
| `coral_spawning` | ch. 1: 475 nm moonlight three times · ch. 2: setting four times · ch. 3: ~0.5 cm/s three times, upward snow · ch. 4: pink slick |

## Dives
| Dive | Said more than once |
| :--- | :--- |
| Sperm, seal, Weddell, narwhal, penguin | heart rate (label, top bar) |
| Sperm whale | step 3: spermaceti cooling (label, badge); two messages at a catch |
| Elephant seal | "N₂ Limited" (label, badge) |
| Weddell seal | step 1: exhaled, spleen (label, badge, pop-up) · step 2: "N₂ Limited" |
| Narwhal | two messages at a catch |
| Emperor penguin | step 1: air sacs 45 %, air-coat (label, pop-up) · two messages at a catch |
| Leatherback | step 3: spiky throat (label, message); jellies eaten and "Caught … (1/3)" |
| Beaked whale | collapsed lungs, piston tongue (label, badge); two messages at a catch |
| Bluefin tuna | cleaned up here on phones; "24/7" ram swimming still shows as label and badge at the start |

## Fixed heights at the top (from item 7)
`sailfish_invisible_sword` still places its badge at a fixed height (`sailfishInvisibleSword.ts:1209`, 122 or 106 px). The other stories measure the bar.
