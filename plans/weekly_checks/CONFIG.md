# Weekly Check Config — DeepForagers

## Smoke & Circuit Breaker
- `smoke_command`: `npm run test:ui`
- `weights`: `systemic=5, crash=2, interaction=2, layout=1`
- `circuit_breaker_threshold`: `5`

## Budget & Slots
- `budget_minutes`: `45`
- `phase1_minutes`: `35`
- `hubs_reserve_minutes`: `4`
- `pick_grace_minutes`: `1`
- `picks`: `5`
- `min_per_group`: `1`
- `rotating_slots`: `1`

## Experience Groups
| Group | URL template | Inventory command |
| :--- | :--- | :--- |
| `Heroes` | `/?diver=<id>` | `node -e "const s=require('fs').readFileSync('ts/types.ts','utf8').match(/export type DiverSpecies =([^;]+)/)[1]; console.log([...s.matchAll(/'([^']+)'/g)].map(m=>m[1]).join('\n'))"` |
| `Deep Stories` | `/?episode=<id>` | `node -e "const s=require('fs').readFileSync('ts/types.ts','utf8').match(/export type RareEpisodeId =([^;]+)/)[1]; console.log([...s.matchAll(/'([^']+)'/g)].map(m=>m[1]).join('\n'))"` |

## Spec Lookup
- `spec_paths`: `plans/episodes/shipped/*/DESIGN.md`, `plans/episodes/*/DESIGN.md` (match canonical `<id>` or folder slug)
- `spec_fallback`: `REQUIREMENTS.md` (used for the 10 pre-template legacy experiences without a dedicated `DESIGN.md`)

## Scoped T Rules (+3 when touched since last completed run, capped at 3)
| Path pattern | Target |
| :--- | :--- |
| `ts/divers.ts`, `ts/render/divers.ts` | `group:Heroes` |
| `ts/episodeData.ts`, `ts/episodeFeatureFacts.ts`, `ts/episodes.ts`, `ts/episodes/shared.ts`, `ts/episodes/storyClock.ts`, `ts/episodes/progress.ts`, `ts/episodes/canvasExclusions.ts`, `ts/episodes/featureWorldPos.ts`, `ts/episodes/telemetry.ts`, `ts/render/episodes.ts`, `ts/render/episodesShared.ts` | `group:Deep Stories` |
| `ts/episodes/brinicle.ts` | `brinicle` |
| `ts/episodes/hydrothermal.ts` | `hydrothermal` |
| `ts/episodes/whalefall.ts` | `whalefall` |
| `ts/episodes/dvm.ts` | `dvm` |
| `ts/episodes/bubbleNet.ts` | `bubble_net` |
| `ts/episodes/orcaWaveWash.ts` | `orca_wave_wash` |
| `ts/episodes/brinePool.ts` | `brine_pool` |
| `ts/episodes/barreleyeThief.ts` | `barreleye_thief` |
| `ts/episodes/thresherWhip.ts` | `thresher_whip` |
| `ts/episodes/blueWhaleGulp.ts` | `blue_whale_gulp` |
| `ts/episodes/iguanaColdDive.ts` | `iguana_cold_dive` |
| `ts/episodes/swordfishBulletTime.ts` | `swordfish_bullet_time` |
| `ts/episodes/gannetPlungeDive.ts` | `gannet_plunge_dive` |
| `ts/episodes/cuttlefishHypnosis.ts` | `cuttlefish_hypnosis` |
| `ts/episodes/mantisShrimpStrike.ts` | `mantis_shrimp_strike` |
| `ts/episodes/mantaRicochet.ts` | `manta_ricochet` |
| `ts/episodes/electricRayBattery.ts` | `electric_ray_battery` |
| `ts/episodes/hammerheadBreathHold.ts` | `hammerhead_breath_hold` |
| `ts/episodes/sailfishInvisibleSword.ts` | `sailfish_invisible_sword` |
| `ts/episodes/octopusLongWatch.ts` | `octopus_long_watch` |
| `ts/episodes/humboldtSquidDoubleLife.ts` | `humboldt_squid_double_life` |
| `ts/episodes/larvaceanMucusPalace.ts` | `larvacean_mucus_palace` |
| `ts/episodes/coralSpawning.ts` | `coral_spawning` |
| `ts/episodes/dolphinMudRing.ts` | `dolphin_mud_ring` |
| `ts/render/episodes/cetaceanPack.ts` | `bubble_net, orca_wave_wash, blue_whale_gulp, gannet_plunge_dive, dolphin_mud_ring` |
| `ts/render/episodes/cetaceanPack/bubbleNet.ts` | `bubble_net` |
| `ts/render/episodes/cetaceanPack/orcaWaveWashActors.ts` | `orca_wave_wash` |
| `ts/render/episodes/cetaceanPack/orcaWaveWash.ts` | `orca_wave_wash` |
| `ts/render/episodes/cetaceanPack/blueWhaleGulp.ts` | `blue_whale_gulp` |
| `ts/render/episodes/cetaceanPack/gannetPlungeDive.ts` | `gannet_plunge_dive` |
| `ts/render/episodes/cetaceanPack/dolphinMudRing.ts` | `dolphin_mud_ring` |
| `ts/render/episodes/deepTinyLife.ts` | `octopus_long_watch, humboldt_squid_double_life, larvacean_mucus_palace, coral_spawning` |
| `ts/render/episodes/deepTinyLife/octopusLongWatch.ts` | `octopus_long_watch` |
| `ts/render/episodes/deepTinyLife/humboldtSquidDoubleLife.ts` | `humboldt_squid_double_life` |
| `ts/render/episodes/deepTinyLife/larvaceanMucusPalace.ts` | `larvacean_mucus_palace` |
| `ts/render/episodes/deepTinyLife/coralSpawning.ts` | `coral_spawning` |
| `ts/render/episodes/pelagicHunters.ts` | `thresher_whip, swordfish_bullet_time, hammerhead_breath_hold, sailfish_invisible_sword` |
| `ts/render/episodes/pelagicHunters/thresherWhip.ts` | `thresher_whip` |
| `ts/render/episodes/pelagicHunters/swordfishBulletTime.ts` | `swordfish_bullet_time` |
| `ts/render/episodes/pelagicHunters/hammerheadBreathHold.ts` | `hammerhead_breath_hold` |
| `ts/render/episodes/pelagicHunters/sailfishInvisibleSword.ts` | `sailfish_invisible_sword` |
| `ts/render/episodes/polarAbyssal.ts` | `brinicle, hydrothermal, whalefall, dvm, brine_pool` |
| `ts/render/episodes/polarAbyssal/brinicle.ts` | `brinicle` |
| `ts/render/episodes/polarAbyssal/hydrothermal.ts` | `hydrothermal` |
| `ts/render/episodes/polarAbyssal/whalefall.ts` | `whalefall` |
| `ts/render/episodes/polarAbyssal/dvm.ts` | `dvm` |
| `ts/render/episodes/polarAbyssal/brinePool.ts` | `brine_pool` |
| `ts/render/episodes/sensoryReef.ts` | `barreleye_thief, iguana_cold_dive, cuttlefish_hypnosis, mantis_shrimp_strike, manta_ricochet, electric_ray_battery` |
| `ts/render/episodes/sensoryReef/barreleyeThief.ts` | `barreleye_thief` |
| `ts/render/episodes/sensoryReef/iguanaColdDive.ts` | `iguana_cold_dive` |
| `ts/render/episodes/sensoryReef/cuttlefishHypnosis.ts` | `cuttlefish_hypnosis` |
| `ts/render/episodes/sensoryReef/mantisShrimpStrike.ts` | `mantis_shrimp_strike` |
| `ts/render/episodes/sensoryReef/mantisShrimpStrikeCard.ts` | `mantis_shrimp_strike` |
| `ts/render/episodes/sensoryReef/mantaRicochet.ts` | `manta_ricochet` |
| `ts/render/episodes/sensoryReef/electricRayBattery.ts` | `electric_ray_battery` |
| `ts/render/hudLayout.ts` | `tag:dense_xray_hud` |

## Global Churn Files (surfaced in Phase 0 banner; not added to per-pick T)
`ts/app.ts`, `ts/app/*`, `ts/simEngine.ts`, `ts/sim/*`, `ts/ui/controllers.ts`, `ts/ui/controllers/*`, `ts/ui/episodeChapterStory.ts`, `ts/ui/hudText.ts`, `ts/ui/sceneText.ts`, `ts/chatContext.ts`, `ts/renderer.ts`, `ts/render/sceneMath.ts`, `ts/render/hitTest.ts`, `ts/render/portrait.ts`, `ts/render/layerDeps.ts`, `ts/render/heroOverlays.ts`, `ts/render/seafloor.ts`, `ts/render/waterColumn.ts`, `ts/render/surfaceLayers.ts`, `ts/routing.ts`, `ts/sw.ts`, `ts/pwa.ts`, `ts/audio.ts`, `ts/soundscape.ts`, `ts/narrator.ts`, `ts/atlasMap.ts`, `ts/screensaver.ts`, `styles/*.css`, `index.html`

## Complexity Tags (C, 0–2)
- `replay_or_zoom` (`+1`): `thresher_whip, swordfish_bullet_time, gannet_plunge_dive, cuttlefish_hypnosis, mantis_shrimp_strike, electric_ray_battery, sailfish_invisible_sword, humboldt_squid_double_life, dolphin_mud_ring`
- `dense_xray_hud` (`+1`): `whale, seal, weddell, narwhal, leatherback, beaked_whale, bluefin_tuna, cuttlefish_hypnosis, mantis_shrimp_strike, electric_ray_battery, hammerhead_breath_hold, sailfish_invisible_sword, octopus_long_watch, humboldt_squid_double_life, larvacean_mucus_palace, dolphin_mud_ring`

## Busiest Mobile Chapter Overrides (default: 1)
- `thresher_whip`: `3`
- `swordfish_bullet_time`: `3`
- `gannet_plunge_dive`: `2`
- `cuttlefish_hypnosis`: `3`
- `mantis_shrimp_strike`: `3`
- `electric_ray_battery`: `3`
- `sailfish_invisible_sword`: `3`
- `humboldt_squid_double_life`: `3`
- `dolphin_mud_ring`: `3`
