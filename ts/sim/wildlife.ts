import { computeBoyleBubbleRadius, getSpermWhaleCodaPattern } from '../data.js';
import { getEpisodeHazard } from '../episodes.js';
import { applyMarineCollisionAvoidance, applyOrthogonalStartleImpulse } from '../steering.js';
import type { SimulationState } from '../types.js';
import {
  type SimEnv,
  type SimEvent,
  type SimRuntime,
  addPopup,
  MAX_ACTIVE_SPLASHES,
  SPLASH_LIFETIME_SEC,
  SPLASH_MAX_WAIT_SEC,
  pickFreeSplashSlot,
  emitSparkles,
  triggerPhenomenonSpotlight,
} from './runtime.js';
import { emitSonar } from './effects.js';
import { triggerSpotlightOrPopup } from './episodeSpotlights.js';
import { queueAnimalName, tickAnimalNames } from './animalNames.js';
import { hasEpisodeAnimalNameList } from './episodeAnimalNames.js';

export function updateEffects(s: SimulationState, dt: number, pxPerMeter: number): void {
  for (let i = s.sonarWaves.length - 1; i >= 0; i--) {
    const wave = s.sonarWaves[i]!;
    wave.radius += wave.speed * dt;
    if (wave.radius >= wave.maxRadius) {
      s.sonarWaves.splice(i, 1);
    }
  }

  for (let i = s.particles.length - 1; i >= 0; i--) {
    const p = s.particles[i]!;
    p.life -= dt;
    p.x += p.vx * dt;
    p.depth += p.vDepth * dt;
    if (p.gravity) {
      p.vDepth += (p.gravity / pxPerMeter) * dt;
    }
    if (p.boyleSurfaceRadius !== undefined) {
      if (p.depth <= 0.1) {
        s.particles.splice(i, 1);
        continue;
      }
      p.r = computeBoyleBubbleRadius(p.boyleSurfaceRadius, p.depth);
    }
    if (p.life <= 0) {
      s.particles.splice(i, 1);
    }
  }

  // 1. Tick active splashes (3.0 s each) and retire expired ones.
  for (let i = s.popups.length - 1; i >= 0; i--) {
    const pop = s.popups[i]!;
    if (pop.active === false) continue;
    pop.life -= dt;
    pop.depth -= 5.5 * dt;
    if (pop.life <= 0) {
      s.popups.splice(i, 1);
    }
  }

  // 2. Promote oldest queued splash whenever fewer than 2 are active.
  let activeCount = s.popups.filter((p) => p.active !== false).length;
  for (const pop of s.popups) {
    if (activeCount >= MAX_ACTIVE_SPLASHES) break;
    if (pop.active === false) {
      pop.active = true;
      pop.life = SPLASH_LIFETIME_SEC;
      pop.slot = pickFreeSplashSlot(s.popups);
      activeCount += 1;
    }
  }

  // 3. Age remaining queued splashes; warn & drop if one cannot be shown in time.
  for (let i = s.popups.length - 1; i >= 0; i--) {
    const pop = s.popups[i]!;
    if (pop.active !== false) continue;
    pop.waitSec = (pop.waitSec ?? 0) + dt;
    if (pop.waitSec >= SPLASH_MAX_WAIT_SEC) {
      const activeTexts = s.popups.filter((p) => p.active !== false).map((p) => `"${p.text}"`).join(', ');
      console.warn(
        `[splash] Dropped queued splash "${pop.text}" after waiting ${pop.waitSec.toFixed(1)}s (active: ${activeTexts || 'none'})`
      );
      s.popups.splice(i, 1);
    }
  }

  // 4. Age on-animal encounter highlight names (pause/reset with popups).
  tickAnimalNames(s, dt);
}

export function updateWildlife(
  s: SimulationState,
  dt: number,
  env: SimEnv,
  runtime: SimRuntime,
  events: SimEvent[],
  rng: () => number
): void {
  const w = s.whale;
  const avoidanceCtx = {
    dt,
    pxPerMeter: env.pxPerMeter,
    diver: s.diver,
    whale: w,
    prey: s.prey,
    seafloorDepth: s.seafloorDepth,
    bathymetry: s.episode ? null : s.bathymetry,
    cameraX: s.cameraX,
    viewportWidth: env.viewportWidth,
    heroVx: runtime.heroVx,
    heroVDepth: runtime.heroVDepth,
    episodeHazard: s.episode ? getEpisodeHazard(s.episode) : null,
  };

  applyMarineCollisionAvoidance(s.creatures, avoidanceCtx);

  const allowAutoNames = !hasEpisodeAnimalNameList(s.episode?.kind);
  const queueAutoName: typeof queueAnimalName = (...args) => {
    if (allowAutoNames) queueAnimalName(...args);
  };

  for (const c of s.creatures) {
    if (c.flashTimer > 0) c.flashTimer = Math.max(0, c.flashTimer - dt * 1.4);
    if (c.clickRingTimer && c.clickRingTimer > 0) c.clickRingTimer = Math.max(0, c.clickRingTimer - dt * 1.4);
    if (c.alarmTimer && c.alarmTimer > 0) c.alarmTimer = Math.max(0, c.alarmTimer - dt);
    if (c.codaGlow && c.codaGlow > 0) c.codaGlow = Math.max(0, c.codaGlow - dt * 2.4);

    const k = c.data.kind;
    const dyMeters = Math.abs(c.depth - w.depth);
    const dxPx = Math.abs(c.x - w.x);
    const maxDy = k === 'sperm_whale' ? 38 : k === 'jellyfish' || k === 'comb_jelly' ? 28 : 24;
    const maxDx = k === 'sperm_whale' ? 320 : k === 'jellyfish' || k === 'comb_jelly' ? 220 : 195;

    if (!c.interacted && dyMeters < maxDy && dxPx < maxDx) {
      c.interacted = true;
      c.flashTimer = 1.0;
      s.spottedThisTrip.add(c.data.id);
      events.push({ kind: 'discover_wildlife', wildlifeId: c.data.id });

      applyOrthogonalStartleImpulse(c, avoidanceCtx);

      if (k === 'penguin') {
        emitSparkles(s, env.pxPerMeter, c.x, c.depth, '#d8f6ff', 10, rng);
        queueAutoName(s, c, '#74f2ff');
      } else if (k === 'orca') {
        if (s.diver === 'whale') {
          emitSonar(s, env.pxPerMeter, w, false, 0, events);
          queueAutoName(s, c, '#ffd166');
        } else if (s.diver === 'bluefin_tuna') {
          queueAutoName(s, c, '#ffd166');
        } else {
          addPopup(
            s,
            c.x,
            c.depth - 10,
            'DANGER!',
            '#fb7185',
            false,
            c.uid !== undefined ? { kind: 'creature', uid: c.uid } : undefined
          );
        }
      } else if (k === 'leopard_seal') {
        queueAutoName(s, c, '#ffd166');
      } else if (k === 'crabeater_seal') {
        queueAutoName(s, c, '#93c5fd');
      } else if (k === 'bottlenose_whale') {
        emitSonar(s, env.pxPerMeter, w, false, 0, events);
        queueAutoName(s, c, '#38e8ff');
      } else if (k === 'elephant_seal') {
        queueAutoName(s, c, '#a5f3fc');
      } else if (k === 'sperm_whale') {
        const pattern = getSpermWhaleCodaPattern(runtime.tripNumber + Math.round(c.depth));
        if (s.diver === 'whale') {
          pattern.beatsSec.forEach((beat, idx) => {
            runtime.pendingCodaEvents.push({ delay: beat, source: 'hero', creature: c, beatIndex: idx });
            runtime.pendingCodaEvents.push({
              delay: 1.65 + beat,
              source: 'neighbor',
              creature: c,
              beatIndex: idx,
            });
          });
          s.sonarLabel = `Clan Coda (${pattern.label})`;
        } else {
          pattern.beatsSec.forEach((beat, idx) => {
            runtime.pendingCodaEvents.push({ delay: beat, source: 'neighbor', creature: c, beatIndex: idx });
          });
        }
        if (s.episode !== null || s.triggeredMilestones.has('whale_coda')) {
          queueAutoName(s, c, '#fbbf24');
        } else {
          triggerPhenomenonSpotlight(s, runtime, events, {
            id: 'whale_coda',
            badgeText: `${pattern.name} Coda • ${pattern.label}`,
            accent: '#fbbf24',
            radiusPx: 88,
            anchor: {
              kind: 'creature',
              creatureUid: c.uid,
              creatureId: c.data.id,
              fallbackX: c.x,
              fallbackDepth: c.depth,
            },
            priority: 'high',
            category: 'behavior',
            storyIcon: '🐋',
            storyPhase: 'ACOUSTIC CULTURE • CLAN DIALECT',
            storyTitle: `Sperm Whale Clan Exchange: ${pattern.name} (${pattern.label})!`,
            storyText:
              'Sperm whales share Morse-code-like click rhythms called codas to identify their social clan across dark ocean basins.',
          });
        }
      } else if (k === 'krill') {
        queueAutoName(s, c, '#ff9aa2');
      } else if (k === 'lanternfish') {
        emitSparkles(s, env.pxPerMeter, c.x, c.depth, '#7ef9ff', 14, rng);
        const allowLanternSpotlight = s.episode === null;
        if (allowLanternSpotlight && !s.triggeredMilestones.has('lanternfish_counter_illum')) {
          triggerSpotlightOrPopup(
            s,
            runtime,
            events,
            {
              id: 'lanternfish_counter_illum',
              badgeText: 'Counter-Illumination ✨',
              accent: '#38e8ff',
              radiusPx: 72,
              anchor: {
                kind: 'creature',
                creatureUid: c.uid,
                creatureId: c.data.id,
                fallbackX: c.x,
                fallbackDepth: c.depth,
              },
              priority: s.episode === null ? 'high' : 'normal',
              storyMode: s.episode === null ? 'override' : 'chapter_sync',
              category: 'behavior',
              storyIcon: '✨',
              storyPhase: 'TWILIGHT CAMOUFLAGE • PHOTOPHORES',
              storyTitle: 'Lanternfish Erase Their Silhouette With Cyan Glow!',
              storyText:
                'Belly photophores match the exact brightness and color of faint downwelling twilight—making lanternfish nearly invisible to predators hunting from below.',
            },
            c.x,
            c.depth - 8,
            'Lanternfish flash cyan! ✨',
            '#38e8ff'
          );
        } else {
          queueAutoName(s, c, '#38e8ff');
        }
      } else if (k === 'icefish') {
        emitSparkles(s, env.pxPerMeter, c.x, c.depth, '#bae6fd', 12, rng);
        const allowIcefishSpotlight = s.episode === null || s.episode.kind === 'brinicle';
        if (!allowIcefishSpotlight || s.triggeredMilestones.has('icefish_clear_blood')) {
          queueAutoName(s, c, '#bae6fd');
        } else {
          const xrayHint = s.xrayMode
            ? 'X-Ray reveals its pale, hemoglobin-free heart pumping clear oxygen-rich plasma!'
            : 'Toggle X-Ray to peek at its clear, hemoglobin-free blood and oversized pale heart!';
          const iceBadge =
            s.episode !== null && !s.xrayMode
              ? 'Clear Blood • Press X'
              : '0% Hemoglobin • Clear Blood';
          triggerSpotlightOrPopup(
            s,
            runtime,
            events,
            {
              id: 'icefish_clear_blood',
              badgeText: iceBadge,
              accent: '#bae6fd',
              radiusPx: 68,
              anchor: {
                kind: 'creature',
                creatureUid: c.uid,
                creatureId: c.data.id,
                fallbackX: c.x,
                fallbackDepth: c.depth,
              },
              priority: s.episode === null ? 'high' : 'normal',
              storyMode: s.episode === null ? 'override' : 'chapter_sync',
              category: 'behavior',
              storyIcon: '🧊',
              storyPhase: 'EXTREME BIOLOGY • ANTARCTIC ICEFISH',
              storyTitle: 'Only Vertebrate Without Red Hemoglobin!',
              storyText: `In oxygen-saturated sub-zero Southern waters, icefish evolved clear blood without red blood cells to keep viscosity low. ${xrayHint}`,
            },
            c.x,
            c.depth - 10,
            'Icefish!',
            '#bae6fd'
          );
        }
      } else if (k === 'shark') {
        queueAutoName(s, c, '#cbd5e1');
      } else if (k === 'dragonfish') {
        emitSparkles(s, env.pxPerMeter, c.x, c.depth, '#fb7185', 16, rng);
        if (s.episode === null && !s.triggeredMilestones.has('dragonfish_sniper')) {
          triggerSpotlightOrPopup(
            s,
            runtime,
            events,
            {
              id: 'dragonfish_sniper',
              badgeText: 'Red Sniper-Beam 🔴',
              accent: '#fb7185',
              radiusPx: 74,
              anchor: {
                kind: 'creature',
                creatureUid: c.uid,
                creatureId: c.data.id,
                fallbackX: c.x,
                fallbackDepth: c.depth,
              },
              priority: 'high',
              category: 'behavior',
              storyIcon: '🔴',
              storyPhase: 'STEALTH BIOLUMINESCENCE • DRAGONFISH',
              storyTitle: 'Far-Red Stealth Beam Invisible to Midnight Prey!',
              storyText:
                'Most deep-sea creatures only see blue light—so the Dragonfish’s rare far-red cheek photophore acts like a night-vision sniper beam only it can detect.',
            },
            c.x,
            c.depth - 10,
            'Red sniper-beam Dragonfish! 🔴',
            '#fb7185'
          );
        } else {
          queueAutoName(s, c, '#fb7185');
        }
      } else if (k === 'sea_spider') {
        queueAutoName(s, c, '#fecdd3');
      } else if (k === 'jellyfish' || k === 'comb_jelly') {
        c.alarmTimer = 4.2;
        events.push({ kind: 'sound', sound: 'biolum_pulse' });
        emitSparkles(s, env.pxPerMeter, c.x, c.depth, '#22d3ee', 10, rng);
        emitSparkles(s, env.pxPerMeter, c.x, c.depth, '#c084fc', 8, rng);
        const allowAlarmSpotlight = s.episode === null;
        if (!allowAlarmSpotlight || s.triggeredMilestones.has('burglar_alarm')) {
          queueAutoName(s, c, k === 'jellyfish' ? '#38e8ff' : '#e879f9');
        } else {
          triggerSpotlightOrPopup(
            s,
            runtime,
            events,
            {
              id: 'burglar_alarm',
              badgeText: k === 'jellyfish' ? 'Biolum Burglar Alarm 🪼' : 'Comb Jelly Alarm Wave ✨',
              accent: '#c084fc',
              radiusPx: 74,
              anchor: {
                kind: 'creature',
                creatureUid: c.uid,
                creatureId: c.data.id,
                fallbackX: c.x,
                fallbackDepth: c.depth,
              },
              priority: s.episode === null ? 'high' : 'normal',
              storyMode: s.episode === null ? 'override' : 'chapter_sync',
              category: 'behavior',
              storyIcon: '🪼',
              storyPhase: 'DEFENSE SIGNAL • BURGLAR ALARM',
              storyTitle:
                k === 'jellyfish'
                  ? 'Crown Jellyfish Spins a Bioluminescent Alarm!'
                  : 'Comb Jelly Flashes Iridescent Warning Waves!',
              storyText:
                'When startled by a passing diver, gelatinous drifters flash bright bioluminescent light to attract bigger predators—turning the tables on attackers!',
            },
            c.x,
            c.depth - 10,
            k === 'jellyfish'
              ? 'Burglar alarm!'
              : 'Comb jelly!',
            k === 'jellyfish' ? '#38e8ff' : '#e879f9'
          );
        }
      } else {
        queueAutoName(s, c, '#5bf5c8');
      }
    }

    // Wider highlight range: queue passing animals further from the hero (once per species per dive),
    // without triggering encounters (sound, sparkles, startle, log) or pre-empting a pending spotlight.
    if (!allowAutoNames) continue;
    const highlightMaxDx = Math.max(520, env.viewportWidth * 0.55);
    const highlightMaxDy = Math.max(95, env.viewportHeight ? Math.round(env.viewportHeight / (env.pxPerMeter * 2)) : 95);
    if (
      !c.interacted &&
      dyMeters < highlightMaxDy &&
      dxPx < highlightMaxDx &&
      !s.highlightedSpecies?.has(c.data.id)
    ) {
      const isDangerOrca = k === 'orca' && s.diver !== 'whale' && s.diver !== 'bluefin_tuna';
      const pendingSpotlight =
        (k === 'sperm_whale' && s.episode === null && !s.triggeredMilestones.has('whale_coda')) ||
        (k === 'lanternfish' && s.episode === null && !s.triggeredMilestones.has('lanternfish_counter_illum')) ||
        (k === 'icefish' && (s.episode === null || s.episode.kind === 'brinicle') && !s.triggeredMilestones.has('icefish_clear_blood')) ||
        (k === 'dragonfish' && s.episode === null && !s.triggeredMilestones.has('dragonfish_sniper')) ||
        ((k === 'jellyfish' || k === 'comb_jelly') && s.episode === null && !s.triggeredMilestones.has('burglar_alarm'));
      if (!isDangerOrca && !pendingSpotlight) {
        queueAnimalName(s, c, '#5bf5c8');
      }
    }
  }
}
