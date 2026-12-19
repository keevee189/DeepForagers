/**
 * @fileoverview Expedition Complete summary overlay for Living Ocean Atlas (split-hotties H3e).
 * Takes a live `CompleteModalHost` (getters into `DeepForagersApp`), never copied state.
 */

import { computeHydrostaticPressure } from '../data.js';
import { getDiverSpec } from '../divers.js';
import { EPISODE_CATALOG } from '../episodes.js';
import { diverSilhouetteSvg, iconHtml } from '../icons.js';
import type { SimulationState } from '../types.js';
import type { DomRefs } from '../ui/controllers.js';
import type { PassportWiringHandle } from '../ui/passportWiring.js';

export interface CompleteModalHost {
  readonly dom: DomRefs;
  readonly state: SimulationState;
  readonly passportWiring: PassportWiringHandle;
  setCompleteOpen(open: boolean): void;
  syncBrandToggleState(): void;
}

/** Populates and reveals the translucent Expedition Complete summary overlay tailored to episodes or dives. */
export function showCompleteModal(host: CompleteModalHost): void {
  const s = host.state;
  const spec = getDiverSpec(s.diver);
  const maxDepth = s.isSleepDive ? s.sleepDepth : s.maxDepthReached;
  const isDeep = !s.isSleepDive && spec.isDeepBout(maxDepth);
  const caught = s.caughtPreyThisTrip.length > 0 ? s.caughtPreyThisTrip : [s.targetPreyData];
  const caughtListText = caught.map((item) => item.name).join(', ');
  const caughtEmojis = caught.map((item) => item.emoji).join(' ');

  const pressureAtTarget = computeHydrostaticPressure(maxDepth);
  if (s.episode) {
    const ep = s.episode;
    const meta = EPISODE_CATALOG[ep.kind];
    host.dom.completeHero.innerHTML = `<span class="complete-episode-emoji">${meta.emoji}</span> ${iconHtml('sparkles', 'complete-badge-icon')}`;
    host.dom.completeTitle.textContent = `${meta.title} — Episode Complete!`;
    host.dom.completeSummary.textContent =
      ep.kind === 'orca_wave_wash' && ep.outcome === 'capture'
        ? 'The coordinated Type B1 pod synced their bow wakes, fractured the ice floe across repeated passes, and closed a bubble pincer to share their Weddell seal catch.'
        : ep.kind === 'octopus_long_watch'
          ? `${meta.scienceHook} Her whole body was built for one great gift.`
          : meta.scienceHook;
    host.dom.sumLabel1.textContent = 'Depth';
    host.dom.sumLabel2.textContent = 'Key Phenomenon';
    host.dom.sumLabel3.textContent = 'Location';
    host.dom.sumDepth.textContent =
      ep.kind === 'brinicle'
        ? `${ep.shelfDepth} m`
        : ep.kind === 'dvm'
          ? '580 → 38 m'
          : ep.kind === 'bubble_net'
            ? '0–60 m'
            : ep.kind === 'orca_wave_wash'
              ? '0–40 m'
              : ep.kind === 'brine_pool'
                ? `${ep.haloclineDepthM.toLocaleString()} m`
                : ep.kind === 'barreleye_thief'
                  ? '600–800 m'
                  : ep.kind === 'thresher_whip'
                    ? '18–25 m'
                    : ep.kind === 'blue_whale_gulp'
                      ? '0–140 m'
                      : ep.kind === 'iguana_cold_dive'
                        ? '0–5 m'
                        : ep.kind === 'swordfish_bullet_time'
                          ? '0–500 m'
                          : ep.kind === 'gannet_plunge_dive'
                            ? '+30 m → 12 m'
                            : ep.kind === 'cuttlefish_hypnosis'
                              ? '2–8 m Reef'
                              : ep.kind === 'mantis_shrimp_strike'
                                ? '5–15 m Reef'
                                : ep.kind === 'manta_ricochet'
                                  ? '6–14 m Bay'
                                  : ep.kind === 'electric_ray_battery'
                                    ? '8–20 m Sand'
                                    : ep.kind === 'hammerhead_breath_hold'
                                      ? '18–800 m'
                                      : ep.kind === 'sailfish_invisible_sword'
                                        ? '0–5 m'
                                        : ep.kind === 'octopus_long_watch'
                                          ? 'Shallow rocky den'
                                        : ep.kind === 'humboldt_squid_double_life'
                                          ? '0–~400 m'
                                          : ep.kind === 'larvacean_mucus_palace'
                                            ? '~100 m → canyon floor'
                                            : ep.kind === 'coral_spawning'
                                              ? '0–12 m Reef'
                                              : ep.kind === 'dolphin_mud_ring'
                                                ? '0.3–1.0 m Mud Bank'
                                                : `${ep.seafloorDepth.toLocaleString()} m`;
    host.dom.sumPrey.textContent =
      ep.kind === 'brinicle'
        ? '-6.2°C Brine Icicle'
        : ep.kind === 'whalefall'
          ? '5-Year Abyssal Reef'
          : ep.kind === 'dvm'
            ? 'Phantom Seafloor'
            : ep.kind === 'bubble_net'
              ? '15,000 Gal • Baleen'
              : ep.kind === 'orca_wave_wash'
                ? ep.outcome === 'capture'
                  ? `${ep.totalPasses} Passes • Pod Feast`
                  : `${ep.totalPasses} Passes • Seal Escaped`
                : ep.kind === 'brine_pool'
                  ? '165 PSU • Methane Rim'
                  : ep.kind === 'barreleye_thief'
                    ? '475 nm Filter • Dome Shield'
                    : ep.kind === 'thresher_whip'
                      ? '~80 km/h Whip • Bubbles'
                      : ep.kind === 'blue_whale_gulp'
                        ? '~80 t Gulp • Krill Kept'
                        : ep.kind === 'iguana_cold_dive'
                          ? '2× Warm-Up • Salt Sneeze'
                          : ep.kind === 'swordfish_bullet_time'
                            ? '+12°C Eyes • Bullet-Time'
                            : ep.kind === 'gannet_plunge_dive'
                              ? '98 km/h • Chest Airbags'
                              : ep.kind === 'cuttlefish_hypnosis'
                                ? '2.5 Hz Cloud • 3 Hearts'
                                : ep.kind === 'mantis_shrimp_strike'
                                  ? '23 m/s • 4,700°C Flash'
                                  : ep.kind === 'manta_ricochet'
                                    ? '0% Clog • Ricochet Filter'
                                    : ep.kind === 'electric_ray_battery'
                                      ? '200 V • 500-Cell Battery'
                                      : ep.kind === 'hammerhead_breath_hold'
                                        ? '+20.5°C Thermos • 290 m Chill'
                                        : ep.kind === 'sailfish_invisible_sword'
                                          ? 'Round sardinella (sardines)'
                                          : ep.kind === 'octopus_long_watch'
                                            ? '1 crab — then nothing for months'
                                          : ep.kind === 'humboldt_squid_double_life'
                                            ? '1 lanternfish'
                                            : ep.kind === 'larvacean_mucus_palace'
                                              ? 'Bacteria & tiny food specks'
                                              : ep.kind === 'coral_spawning'
                                                ? 'Buoyant Egg–Sperm Bundles'
                                                : ep.kind === 'dolphin_mud_ring'
                                                  ? `${ep.mulletCaught} Leaping Mullet`
                                                  : '380°C • 241 atm';
    host.dom.sumSpotted.textContent = meta.location.region;
    host.passportWiring.syncCompletionActions(ep.kind);
    host.setCompleteOpen(true);
    host.syncBrandToggleState();
    return;
  }

  if (s.isSleepDive) {
    host.dom.completeHero.innerHTML = `${diverSilhouetteSvg(s.diver, 'welcome-svg')} ${iconHtml('moon', 'complete-badge-icon')}`;
    host.dom.completeTitle.textContent = spec.story.complete.sleepTitle(s.diveElapsedMinutes);
    host.dom.completeSummary.textContent = spec.story.complete.sleepSummary({
      minutes: s.diveElapsedMinutes,
      sleepDepth: s.sleepDepth,
      pressureAtm: pressureAtTarget,
    });
    host.dom.sumLabel1.textContent = 'Sleep Depth';
    host.dom.sumLabel2.textContent = 'Rest Pattern';
    host.dom.sumLabel3.textContent = 'Creatures Met';
    host.dom.sumDepth.textContent = `${s.sleepDepth} m`;
    host.dom.sumPrey.textContent = spec.story.sleepMission.completePreyLabel;
  } else {
    host.dom.completeHero.innerHTML = `${diverSilhouetteSvg(s.diver, 'welcome-svg')} ${iconHtml(isDeep ? 'trophy' : 'sparkles', 'complete-badge-icon')}`;
    host.dom.completeTitle.textContent = spec.story.complete.huntTitle({
      isDeep,
      maxDepth,
      caughtCount: caught.length,
    });
    host.dom.completeSummary.textContent = spec.story.complete.huntSummary({
      isDeep,
      minutes: s.diveElapsedMinutes,
      maxDepth,
      pressureAtm: pressureAtTarget,
      caughtCount: caught.length,
      caughtListText,
    });
    host.dom.sumLabel1.textContent = 'Max Depth';
    host.dom.sumLabel2.textContent = 'Prey Caught';
    host.dom.sumLabel3.textContent = 'Creatures Met';
    host.dom.sumDepth.textContent = `${maxDepth.toLocaleString()} m`;
    host.dom.sumPrey.innerHTML = `${caughtEmojis}<br><span style="font-size:0.78rem;opacity:0.9">${caught.length} caught</span>`;
  }
  host.dom.sumSpotted.textContent = `${s.spottedThisTrip.size} species`;
  host.passportWiring.syncCompletionActions(s.diver);
  host.setCompleteOpen(true);
  host.syncBrandToggleState();
}
