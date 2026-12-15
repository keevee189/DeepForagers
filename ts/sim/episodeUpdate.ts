import { DIVER_SPECS, getDiverSpec } from '../divers.js';
import {
  applyBubbleNetHerding,
  computeBrineDensityExcess,
  computeWaterBoilingPoint,
  computeThresherScreenLayout,
  thresherScreenToWorld,
  stepBarreleyeEpisode,
  stepBlueWhaleGulpEpisode,
  stepIguanaColdDiveEpisode,
  stepSwordfishBulletTimeEpisode,
  stepGannetPlungeEpisode,
  stepCuttlefishHypnosisEpisode,
  stepMantisShrimpEpisode,
  stepMantaRicochetEpisode,
  stepElectricRayBatteryEpisode,
  stepHammerheadBreathHoldEpisode,
  stepSailfishInvisibleSwordEpisode,
  stepOctopusLongWatchEpisode,
  stepLarvaceanEpisode,
  stepHumboldtSquidEpisode,
  stepCoralSpawningEpisode,
  stepDolphinMudRingEpisode,
  iguanaSceneDepthToWorld,
  swordfishSceneDepthToWorld,
  gannetAltToWorldDepth,
  stepBrinePoolEpisode,
  stepBrinicleEpisode,
  stepBubbleNetEpisode,
  stepDvmEpisode,
  stepHydrothermalEpisode,
  stepOrcaWaveWashEpisode,
  stepThresherWhipEpisode,
  stepWhaleFallEpisode,
} from '../episodes.js';
import type { SimulationState } from '../types.js';
import {
  type SimEvent,
  type SimRuntime,
  addPopup,
  clearActiveSpotlight,
  emitSparkles,
} from './runtime.js';
import { emitBubbles, emitSplash } from './effects.js';
import { stepEpisodeChapterSpotlights, triggerSpotlightOrPopup } from './episodeSpotlights.js';

export function updateEpisode(
  s: SimulationState,
  dt: number,
  pxPerMeter: number,
  runtime: SimRuntime,
  events: SimEvent[],
  rng: () => number
): void {
  const ep = s.episode;
  const w = s.whale;
  if (!ep) return;

  w.facing = 1;
  w.upsideDown = false;

  if (ep.kind === 'bubble_net') {
    const res = stepBubbleNetEpisode(ep, dt);

    // Park unused hero diver offscreen (renderer hides hero during episodes)
    w.x = -360;
    w.depth = Math.max(0, ep.leadWhaleDepthM);
    w.angle = 0;
    w.swimFreq = 2.4;
    const targetBpm = DIVER_SPECS.whale.computeTargetBpm(w.depth);
    w.bpm += (targetBpm - w.bpm) * Math.min(1, dt * 2);
    w.lungVolume += (Math.max(0.18, 1 - w.depth / 80) - w.lungVolume) * Math.min(1, dt * 2);
    w.oxygen = Math.max(58, 96 - (ep.elapsed / ep.duration) * 18);

    // Emit rising Boyle's-Law bubbles along the spiraling ring during Ch 1 & early Ch 2
    if (ep.chapter >= 1 && ep.curtainStrength > 0.12 && ep.leadWhaleDepthM > 1.5) {
      const spawnProb = ep.curtainStrength * dt * 11;
      if (rng() < spawnProb) {
        const bx = ep.anchorX + Math.cos(ep.spiralAngleRad) * ep.spiralRadiusPx;
        emitBubbles(s, bx, Math.max(1.5, ep.leadWhaleDepthM), 1, rng);
      }
      if (ep.chapter === 1 && rng() < ep.curtainStrength * dt * 4.5) {
        const oppX = ep.anchorX + Math.cos(ep.spiralAngleRad + Math.PI) * (ep.spiralRadiusPx * 0.85);
        emitBubbles(s, oppX, Math.max(4, ep.leadWhaleDepthM - 8), 1, rng);
      }
    }

    // Herd swirling Antarctic krill inside the bubble curtain
    for (const c of s.creatures) {
      if (c.data.id === 'krill') {
        const dx = applyBubbleNetHerding(c.x - ep.anchorX, ep.baitballRadiusPx, dt * 52);
        c.x = ep.anchorX + dx;
        const targetKrillD = ep.baitballDepthM + Math.sin(s.time * 1.9 + dx * 0.04) * 3.5;
        c.depth += (targetKrillD - c.depth) * Math.min(1, dt * 2.2);
      }
    }

    // 120 dB acoustic trumpet call pulse at start of Ch 2 Vertical Lunge
    if (res.trumpetTriggered) {
      s.sonarWaves.push({
        x: ep.anchorX,
        depth: Math.max(6, ep.leadWhaleDepthM),
        angle: -Math.PI * 0.5,
        radius: 16,
        maxRadius: 260,
        speed: 220,
        isBuzz: true,
      });
      events.push({ kind: 'sound', sound: 'humpback_trumpet' });
      triggerSpotlightOrPopup(
        s,
        runtime,
        events,
        {
          id: 'bubblenet_trumpet_call',
          badgeText: '120 dB Trumpet Call 🎺',
          accent: '#38bdf8',
          radiusPx: 92,
          anchor: { kind: 'episode_feature', episode: 'bubble_net', featureKey: 'bubblenet_trumpet_call' },
          durationSec: 4.0,
          priority: 'high',
          storyMode: 'chapter_sync',
          category: 'episode',
          storyIcon: '',
          storyPhase: '',
          storyTitle: '',
          storyText: '',
        },
        ep.anchorX,
        Math.max(6, ep.leadWhaleDepthM - 5),
        '120 dB Trumpet Call! 🎺',
        '#38bdf8'
      );
      emitSparkles(s, pxPerMeter, ep.anchorX, Math.max(6, ep.leadWhaleDepthM), '#7dd3fc', 16, rng);
    }

    // Synchronized surface breach splash & 15,000 gal engulf spotlight/pill
    if (res.breachedNow) {
      emitSplash(s, pxPerMeter, ep.anchorX, 0.2, 28, rng);
      events.push({ kind: 'sound', sound: 'splash' });
      triggerSpotlightOrPopup(
        s,
        runtime,
        events,
        {
          id: 'bubblenet_trumpet_lunge',
          badgeText: '80° Jaw & 15,000-Gal Lunge',
          accent: '#bae6fd',
          radiusPx: 96,
          anchor: { kind: 'episode_feature', episode: 'bubble_net', featureKey: 'bubblenet_trumpet_lunge' },
          durationSec: 4.0,
          priority: 'high',
          storyMode: 'chapter_sync',
          category: 'episode',
          storyIcon: '',
          storyPhase: '',
          storyTitle: '',
          storyText: '',
        },
        ep.anchorX,
        2,
        '15,000 Gal Lunge! 🐋',
        '#bae6fd'
      );
    }

    // Pressurized seawater spray particles during submerged keratin baleen filtration
    if (
      ep.chapter === 3 &&
      ep.baleenFilterPhase >= 0.12 &&
      ep.baleenFilterPhase <= 0.94 &&
      ep.leadWhaleDepthM > 8 &&
      rng() < dt * 24
    ) {
      s.particles.push({
        x: ep.anchorX + 34 + rng() * 58,
        depth: ep.leadWhaleDepthM + 1.5 + rng() * 3.5,
        vx: 28 + rng() * 52,
        vDepth: 4 + rng() * 5.5,
        r: 2.0 + rng() * 2.6,
        color: rng() < 0.5 ? '#bae6fd' : '#e0f2fe',
        life: 0.75 + rng() * 0.4,
        maxLife: 1.15,
        gravity: 3,
        opacity: 0.78,
        glow: false,
      });
    }

    s.sonarLabel = ep.phaseLabel;
    if (res.chapterChanged) {
      clearActiveSpotlight(s, runtime, events, false);
      events.push({ kind: 'announce_episode_chapter', chapter: ep.chapter });
    }
    stepEpisodeChapterSpotlights(s, runtime, events);
    events.push({ kind: 'sync_mission_hud' });
    if (res.justCompleted) {
      s.phase = 'COMPLETE';
      events.push({ kind: 'experience_complete' });
    }
    return;
  }

  if (ep.kind === 'orca_wave_wash') {
    const res = stepOrcaWaveWashEpisode(ep, dt);

    // Park unused hero diver offscreen while tracking lead orca submergence depth for HUD telemetry
    w.x = -360;
    const leadZ = ep.pod[0]?.z ?? 0;
    w.depth = Math.max(0, -leadZ);
    w.angle = 0;
    w.swimFreq = 2.6;
    const targetBpm = DIVER_SPECS.weddell.computeTargetBpm(w.depth);
    w.bpm += (targetBpm - w.bpm) * Math.min(1, dt * 2.5);
    w.lungVolume += (Math.max(0.28, 1 - w.depth / 30) - w.lungVolume) * Math.min(1, dt * 2.5);
    w.oxygen = Math.max(72, 98 - (ep.elapsed / ep.duration) * 14);

    if (res.callTriggered) {
      events.push({ kind: 'sound', sound: 'orca_call' });
    }
    if (res.waveCrestHit) {
      events.push({ kind: 'sound', sound: 'wave_wash' });
    }
    if (res.fracturedNow) {
      events.push({ kind: 'sound', sound: 'ice_crack' });
      const fx = ep.anchorX + ep.floeX - ep.floeHalfW * 0.45;
      emitSparkles(s, pxPerMeter, fx, 0.5, '#a5f3fc', 16, rng);
    }
    if (res.sealWashedOff) {
      events.push({ kind: 'sound', sound: 'splash' });
      emitSplash(s, pxPerMeter, ep.anchorX + ep.sealX, 0.2, 18, rng);
    }
    if (res.bubbleBurstTriggered) {
      events.push({ kind: 'sound', sound: 'bubble_flush' });
    }
    if (res.sealEscapedNow) {
      events.push({ kind: 'sound', sound: 'splash' });
      emitSparkles(s, pxPerMeter, ep.anchorX + ep.fastIceEdgeX + 36, 0.5, '#5bf5c8', 18, rng);
    }
    if (res.sealCapturedNow) {
      events.push({ kind: 'sound', sound: 'splash' });
      events.push({ kind: 'sound', sound: 'orca_call' });
      emitSparkles(s, pxPerMeter, ep.anchorX + ep.captureX, 0.2, '#ef4444', 24, rng);
    }

    s.sonarLabel = ep.phaseLabel;
    if (res.chapterChanged) {
      clearActiveSpotlight(s, runtime, events, false);
      events.push({ kind: 'announce_episode_chapter', chapter: ep.chapter });
    }
    stepEpisodeChapterSpotlights(s, runtime, events);
    events.push({ kind: 'sync_mission_hud' });
    if (res.justCompleted) {
      s.phase = 'COMPLETE';
      events.push({ kind: 'experience_complete' });
    }
    return;
  }

  if (ep.kind === 'brine_pool') {
    const res = stepBrinePoolEpisode(ep, dt);

    // Park unused hero diver offscreen while tracking halocline depth for HUD telemetry
    w.x = -360;
    w.depth = ep.haloclineDepthM;
    w.angle = 0;
    w.swimFreq = 1.6;

    if (res.bounceEvent) {
      events.push({ kind: 'sound', sound: 'brine_bounce' });
      const f = ep.floaters.find((fl) => fl.bounced && fl.ripplePulse > 0.8);
      if (f) {
        emitSparkles(s, pxPerMeter, ep.anchorX + f.x, ep.haloclineDepthM, '#6ee7b7', 12, rng);
      }
    }
    if (res.eelRecoilEvent) {
      events.push({ kind: 'sound', sound: 'brine_recoil' });
      const e = ep.eels.find((el) => el.phase === 'recoil');
      if (e) {
        emitSparkles(s, pxPerMeter, ep.anchorX + e.x, ep.haloclineDepthM, '#a7f3d0', 14, rng);
      }
    }
    if (res.predatorShockEvent === 'squid') {
      events.push({ kind: 'sound', sound: 'brine_recoil' });
      const sq = ep.predators.find((p) => p.kind === 'squid');
      if (sq) {
        emitSparkles(s, pxPerMeter, ep.anchorX + sq.x, ep.haloclineDepthM, '#fde047', 16, rng);
        addPopup(s, ep.anchorX + sq.x, ep.haloclineDepthM - 5, 'HEAD-FOOT DIP • 165 PSU SHOCK! 🦑⚡', '#fde047');
      }
    } else if (res.predatorShockEvent === 'shark') {
      events.push({ kind: 'sound', sound: 'brine_recoil' });
      const sh = ep.predators.find((p) => p.kind === 'shark');
      if (sh) {
        emitSparkles(s, pxPerMeter, ep.anchorX + sh.x - 36, ep.haloclineDepthM, '#6ee7b7', 14, rng);
        addPopup(s, ep.anchorX + sh.x, ep.haloclineDepthM - 6, 'TAIL GRAZED BRINE • AMPULLAE JOLT! 🦈⚡', '#6ee7b7');
      }
    }

    s.sonarLabel = ep.phaseLabel;
    if (res.chapterChanged) {
      clearActiveSpotlight(s, runtime, events, false);
      events.push({ kind: 'announce_episode_chapter', chapter: ep.chapter });
    }
    stepEpisodeChapterSpotlights(s, runtime, events);
    events.push({ kind: 'sync_mission_hud' });
    if (ep.completed) {
      s.phase = 'COMPLETE';
      events.push({ kind: 'experience_complete' });
    }
    return;
  }


  if (ep.kind === 'barreleye_thief') {
    const res = stepBarreleyeEpisode(ep, dt);

    // Park unused Hero Diver offscreen while keeping depth telemetry aligned to the Barreleye
    w.x = -360;
    w.depth = ep.fishDepthM;
    w.angle = 0;
    w.swimFreq = 1.4;

    if (res.snareEvent) {
      events.push({ kind: 'sound', sound: 'twilight_shimmer' });
      emitSparkles(s, pxPerMeter, ep.preyX, ep.preyDepthM, '#f472b6', 14, rng);
    }
    if (res.snatchEvent) {
      events.push({ kind: 'sound', sound: 'barreleye_snatch' });
      emitSparkles(s, pxPerMeter, ep.preyX, ep.preyDepthM, '#34d399', 16, rng);
      addPopup(s, ep.preyX, ep.preyDepthM - 4, 'STOLEN COPEPOD! 🔮', '#34d399');
    }
    if (res.deflectEvent) {
      events.push({ kind: 'sound', sound: 'nematocyst_deflect' });
      emitSparkles(s, pxPerMeter, ep.fishX + 28, ep.fishDepthM - 8, '#f472b6', 18, rng);
      addPopup(s, ep.fishX + 28, ep.fishDepthM - 10, 'NEMATOCYST STINGS DEFLECTED! 🛡️⚡', '#f472b6');
    }

    s.sonarLabel = ep.phaseLabel;
    if (res.chapterChanged) {
      clearActiveSpotlight(s, runtime, events, false);
      events.push({ kind: 'announce_episode_chapter', chapter: ep.chapter });
    }
    stepEpisodeChapterSpotlights(s, runtime, events);
    events.push({ kind: 'sync_mission_hud' });
    if (ep.completed) {
      s.phase = 'COMPLETE';
      events.push({ kind: 'experience_complete' });
    }
    return;
  }


  if (ep.kind === 'thresher_whip') {
    const res = stepThresherWhipEpisode(ep, dt);

    // Park unused Hero Diver offscreen while keeping depth telemetry aligned to the Thresher Shark
    w.x = -360;
    w.depth = ep.sharkDepthM;
    w.angle = 0;
    w.swimFreq = 1.6;
    const thresherBubbleWorld = () => {
      const layout = computeThresherScreenLayout(ep);
      return thresherScreenToWorld(layout.bubbleX, layout.bubbleY, { cameraX: s.cameraX, cameraDepth: s.cameraDepth, pxPerMeter }, ep.sceneHeightPx);
    };

    if (res.fullSpeedCrackEvent) {
      events.push({ kind: 'sound', sound: 'thresher_whip_crack' });
      const bubble = thresherBubbleWorld();
      emitSparkles(s, pxPerMeter, bubble.x, bubble.depth, '#ecfeff', 22, rng);
      addPopup(s, bubble.x, bubble.depth - 5, '~80 km/h WHIP-CRACK! ⚡🫧', '#38e8ff');
    }
    if (res.rewindStarted) {
      clearActiveSpotlight(s, runtime, events, false);
    }
    if (res.slowMoBoomEvent) {
      events.push({ kind: 'sound', sound: 'thresher_slowmo_boom' });
      const bubble = thresherBubbleWorld();
      emitSparkles(s, pxPerMeter, bubble.x, bubble.depth, '#f5b942', 18, rng);
      addPopup(s, bubble.x, bubble.depth - 5, 'TAIL-TIP BUBBLES • 0.25× 🫧', '#f5b942');
    }

    s.sonarLabel = ep.phaseLabel;
    if (res.chapterChanged) {
      clearActiveSpotlight(s, runtime, events, false);
      events.push({ kind: 'announce_episode_chapter', chapter: ep.chapter });
    }
    stepEpisodeChapterSpotlights(s, runtime, events);
    events.push({ kind: 'sync_mission_hud' });
    if (ep.completed) {
      s.phase = 'COMPLETE';
      events.push({ kind: 'experience_complete' });
    }
    return;
  }


  if (ep.kind === 'dvm') {
    const res = stepDvmEpisode(ep, dt);

    // Let the rising Deep Scattering Layer take center stage in Ch 0, Ch 1 & Ch 3!
    // The Hero Diver glides in from the left edge for a purposeful cameo pass during Ch 2 ("Phantom Seafloor", 52–74 s)
    // to ping/inspect the dense living layer, then exits cleanly past the right edge.
    const approxViewportW = Math.max(1280, Math.round(ep.anchorX / 0.56));
    if (ep.elapsed < 52) {
      w.x = -320;
      w.depth = Math.max(40, ep.isolumeDepthM + 46);
      w.angle = 0;
      w.facing = 1;
    } else if (ep.elapsed <= 74) {
      const cameoT = (ep.elapsed - 52) / 22;
      const cameoX = -260 + cameoT * (approxViewportW + 540);
      const cameoDepth = Math.max(58, ep.isolumeDepthM + 48 + Math.sin(cameoT * Math.PI) * 10);
      if (Math.abs(cameoX - w.x) > 350) {
        w.x = cameoX;
        w.depth = cameoDepth;
      } else {
        w.x += (cameoX - w.x) * Math.min(1, dt * 4.5);
        w.depth += (cameoDepth - w.depth) * Math.min(1, dt * 3.0);
      }
      w.facing = 1;
      const targetAngle = Math.cos(cameoT * Math.PI) * 0.08 - 0.04;
      w.angle += (targetAngle - w.angle) * Math.min(1, dt * 3.0);
    } else {
      w.x = approxViewportW + 360;
      w.depth = Math.max(48, ep.isolumeDepthM + 48);
      w.angle = 0;
      w.facing = 1;
    }

    const spec = getDiverSpec(s.diver);
    w.swimFreq = 2.5;
    const targetBpm = spec.computeTargetBpm(w.depth);
    w.bpm += (targetBpm - w.bpm) * Math.min(1, dt * 2.2);
    w.lungVolume += (Math.max(0.16, 1 - w.depth / 120) - w.lungVolume) * Math.min(1, dt * 2);
    w.oxygen = Math.max(38, Math.min(96, w.oxygen + (w.depth < 70 ? dt * 0.25 : -dt * 0.14)));
    w.sonarFlash = Math.max(0, w.sonarFlash - dt * 2.2);
    if (s.diver === 'seal' || s.diver === 'weddell') {
      const targetWhisker = ep.chapter === 2 ? 0.92 : 0.35;
      w.whiskerGlow += (targetWhisker - w.whiskerGlow) * Math.min(1, dt * 2.5);
    }

    // Gently herd migrating wildlife creatures vertically along with the isolume band
    for (let i = 0; i < s.creatures.length; i++) {
      const c = s.creatures[i]!;
      if (
        c.data.kind === 'krill' ||
        c.data.kind === 'lanternfish' ||
        c.data.kind === 'comb_jelly' ||
        c.data.kind === 'jellyfish'
      ) {
        const tierOffset =
          c.data.kind === 'krill'
            ? -22 + (i % 3) * 8
            : c.data.kind === 'lanternfish'
              ? 2 + ((i % 4) - 1.5) * 9
              : 24 + (i % 3) * 10;
        const targetCreatureDepth = Math.max(18, Math.min(620, ep.isolumeDepthM + tierOffset));
        c.depth += (targetCreatureDepth - c.depth) * Math.min(1, dt * 1.9);
      }
    }

    // Chapter 2: "Phantom Seafloor" acoustic backscatter pings
    if (res.sonarEchoTriggered) {
      const diverInFrame = Math.abs(w.x - ep.anchorX) < 420;
      const hasEcholocation = (s.diver === 'whale' || s.diver === 'narwhal') && diverInFrame;
      if (hasEcholocation) {
        w.sonarFlash = 1.0;
        s.sonarWaves.push({
          x: w.x + w.facing * 48,
          depth: w.depth,
          angle: -0.42,
          radius: 14,
          maxRadius: 270,
          speed: 210,
          isBuzz: false,
        });
        events.push({ kind: 'sound_sonar_click', isBuzz: false, proximity: 0.55 });
      } else {
        // Overhead research echosounder / distant whale ping demonstrates the false seabed!
        s.sonarWaves.push({
          x: ep.sonarEchoWaveX,
          depth: Math.max(8, ep.isolumeDepthM - 36),
          angle: Math.PI * 0.5,
          radius: 12,
          maxRadius: 240,
          speed: 195,
          isBuzz: false,
        });
        events.push({ kind: 'sound_sonar_click', isBuzz: false, proximity: 0.45 });
      }
      triggerSpotlightOrPopup(
        s,
        runtime,
        events,
        {
          id: 'dvm_phantom_seafloor',
          badgeText: 'Phantom Seafloor Echo 📡',
          accent: '#38e8ff',
          radiusPx: 92,
          anchor: { kind: 'episode_feature', episode: 'dvm', featureKey: 'dvm_phantom_seafloor' },
          durationSec: 4.0,
          priority: 'high',
          storyMode: 'chapter_sync',
          category: 'episode',
          storyIcon: '',
          storyPhase: '',
          storyTitle: '',
          storyText: '',
        },
        ep.sonarEchoWaveX,
        ep.isolumeDepthM - 10,
        'Phantom Seafloor Echo! 📡',
        '#38e8ff'
      );
      emitSparkles(s, pxPerMeter, ep.sonarEchoWaveX, ep.isolumeDepthM + 4, '#38e8ff', 14, rng);
    }

    s.sonarLabel =
      ep.chapter === 2 && ep.sonarEchoStrength > 0.25
        ? 'Phantom Seafloor Echo'
        : ep.timeOfDayLabel;

    if (res.chapterChanged) {
      clearActiveSpotlight(s, runtime, events, false);
      events.push({ kind: 'announce_episode_chapter', chapter: ep.chapter });
    }
    stepEpisodeChapterSpotlights(s, runtime, events);
    events.push({ kind: 'sync_mission_hud' });
    if (res.justCompleted) {
      s.phase = 'COMPLETE';
      events.push({ kind: 'experience_complete' });
    }
    return;
  }

  if (ep.kind === 'whalefall') {
    const res = stepWhaleFallEpisode(ep, dt);

    if (ep.chapter === 0 && ep.elapsed < 11) {
      const goalX = ep.anchorX - 255 + Math.sin(s.time * 0.35) * 22;
      const goalDepth = 18 + Math.sin(s.time * 0.5) * 2;
      const goalAngle = Math.cos(s.time * 0.5) * 0.04;
      w.x += (goalX - w.x) * Math.min(1, dt * 1.4);
      w.depth += (goalDepth - w.depth) * Math.min(1, dt * 2.0);
      w.angle += (goalAngle - w.angle) * Math.min(1, dt * 2.2);
    } else if (ep.chapter === 0) {
      const goalX = ep.anchorX - 270 - ep.podSeparation * 380;
      const goalDepth = 16;
      w.x += (goalX - w.x) * Math.min(1, dt * 1.6);
      w.depth += (goalDepth - w.depth) * Math.min(1, dt * 2.0);
      w.angle += (-0.08 - w.angle) * Math.min(1, dt * 2.2);
    } else if (ep.chapter < 3 || ep.elapsed < 76) {
      w.x = ep.anchorX - 660;
      w.depth = 16;
      w.angle = 0;
    } else {
      const cameoT = Math.min(1, (ep.elapsed - 76) / 19);
      const cameoX = ep.anchorX - 660 + cameoT * 1340;
      const cameoDepth = ep.seafloorDepth - 86 + Math.sin(s.time * 0.4) * 5;
      if (w.depth < ep.seafloorDepth - 200) {
        w.x = cameoX;
        w.depth = cameoDepth;
        w.angle = 0.02;
      } else {
        w.x += (cameoX - w.x) * Math.min(1, dt * 4);
        w.depth += (cameoDepth - w.depth) * Math.min(1, dt * 3);
        w.angle += (Math.cos(s.time * 0.4) * 0.04 - w.angle) * Math.min(1, dt * 3);
      }
    }

    w.swimFreq = ep.chapter === 0 ? 2.1 : 2.5;
    const targetBpm = DIVER_SPECS.whale.computeTargetBpm(w.depth);
    w.bpm += (targetBpm - w.bpm) * Math.min(1, dt * 2);
    w.lungVolume += (Math.max(0.14, 1 - w.depth / 120) - w.lungVolume) * Math.min(1, dt * 2);
    w.oxygen = ep.chapter < 3 ? 96 : Math.max(42, w.oxygen - dt * 0.22);
    s.sonarLabel = ep.chapter === 0 ? 'Pod Vigil' : ep.timeLapseLabel;

    if (res.settledNow) {
      emitSparkles(s, pxPerMeter, ep.anchorX, ep.seafloorDepth - 4, '#cbd5e1', 20, rng);
    }
    if (res.chapterChanged) {
      clearActiveSpotlight(s, runtime, events, false);
      events.push({ kind: 'announce_episode_chapter', chapter: ep.chapter });
    }
    stepEpisodeChapterSpotlights(s, runtime, events);
    events.push({ kind: 'sync_mission_hud' });
    if (res.justCompleted) {
      s.phase = 'COMPLETE';
      events.push({ kind: 'experience_complete' });
    }
    return;
  }

  if (ep.kind === 'brinicle') {
    const res = stepBrinicleEpisode(ep, dt);
    const goalX = ep.anchorX - 185 + Math.sin(s.time * 0.45) * 42;
    const goalDepth = 30 + Math.sin(s.time * 0.65) * 16;
    const goalAngle = Math.cos(s.time * 0.65) * 0.16;
    w.x += (goalX - w.x) * Math.min(1, dt * 1.4);
    w.depth += (goalDepth - w.depth) * Math.min(1, dt * 1.6);
    w.angle += (goalAngle - w.angle) * Math.min(1, dt * 2.5);
    w.swimFreq = 3.2;

    const targetBpm = DIVER_SPECS.weddell.computeTargetBpm(w.depth);
    w.bpm += (targetBpm - w.bpm) * Math.min(1, dt * 2);
    w.oxygen = Math.max(35, w.oxygen - dt * 0.25);
    s.sonarLabel =
      computeBrineDensityExcess(ep.brineSalinityPsu, ep.brineTempC) > 20
        ? 'Dense Plume'
        : 'Ice Vision';

    if (ep.touchedDown) {
      for (const c of s.creatures) {
        if (c.data.kind === 'sea_star' || c.data.kind === 'sea_urchin') {
          if (Math.abs(c.x - ep.anchorX) <= ep.webRadiusPx) {
            c.frozenProgress = Math.min(1, (c.frozenProgress ?? 0) + dt * 0.48);
          }
        }
      }
    }

    if (res.chapterChanged) {
      clearActiveSpotlight(s, runtime, events, false);
    }
    if (res.chapterChanged || res.touchedDownNow) {
      events.push({ kind: 'announce_episode_chapter', chapter: ep.chapter });
    }
    stepEpisodeChapterSpotlights(s, runtime, events);
    events.push({ kind: 'sync_mission_hud' });
    if (res.justCompleted) {
      s.phase = 'COMPLETE';
      events.push({ kind: 'experience_complete' });
    }
    return;
  }

  if (ep.kind === 'blue_whale_gulp') {
    const res = stepBlueWhaleGulpEpisode(ep, dt);

    // Park unused Hero Diver offscreen while keeping depth telemetry aligned to the Blue Whale
    w.x = -360;
    w.depth = ep.whaleDepthM;
    w.angle = 0;
    w.swimFreq = 1.2;

    if (res.lungeWhooshEvent) {
      events.push({ kind: 'sound', sound: 'bluewhale_lunge_whoosh' });
    }
    if (res.gulpEvent) {
      events.push({ kind: 'sound', sound: 'bluewhale_gulp' });
      emitSparkles(s, pxPerMeter, ep.mouthX, ep.mouthDepthM, '#fb7185', 20, rng);
      addPopup(s, ep.mouthX, ep.mouthDepthM - 8, 'GULP! ~80 TONNES OF WATER 🐋', '#60a5fa');
    }
    if (res.heartbeatEvent) {
      events.push({ kind: 'sound', sound: 'bluewhale_heartbeat' });
    }
    if (res.spoutEvent) {
      events.push({ kind: 'sound', sound: 'bluewhale_spout' });
      addPopup(s, ep.mouthX, -4, 'WHOOSH! 9 m SPOUT 💨', '#e0f2fe');
    }

    s.sonarLabel = ep.phaseLabel;
    if (res.chapterChanged) {
      clearActiveSpotlight(s, runtime, events, false);
      events.push({ kind: 'announce_episode_chapter', chapter: ep.chapter });
    }
    stepEpisodeChapterSpotlights(s, runtime, events);
    events.push({ kind: 'sync_mission_hud' });
    if (ep.completed) {
      s.phase = 'COMPLETE';
      events.push({ kind: 'experience_complete' });
    }
    return;
  }


  if (ep.kind === 'iguana_cold_dive') {
    const res = stepIguanaColdDiveEpisode(ep, dt);

    // Park unused Hero Diver offscreen while keeping depth telemetry aligned to the iguana
    w.x = -360;
    w.depth = Math.max(0, ep.iguanaDepthM);
    w.angle = 0;
    w.swimFreq = 2.2;
    w.bpm = ep.heartBpm;

    const worldD = (depthM: number): number => iguanaSceneDepthToWorld(depthM, pxPerMeter, ep.scenePxPerM);

    if (res.splashEvent) {
      events.push({ kind: 'sound', sound: 'iguana_splash' });
      emitSplash(s, pxPerMeter, ep.iguanaX, 0.2, 16, rng);
    }
    if (res.turnBackEvent) {
      events.push({ kind: 'sound', sound: 'iguana_turn_back' });
      addPopup(s, ep.iguanaX, worldD(ep.iguanaDepthM) - 24, `BRRR — ${Math.round(ep.bodyTempC)}°C. TIME TO GO! 🥶`, '#93c5fd');
    }
    if (res.hauledOutEvent) {
      events.push({ kind: 'sound', sound: 'splash' });
    }
    if (res.sneezeEvent) {
      events.push({ kind: 'sound', sound: 'iguana_sneeze' });
    }

    s.sonarLabel = ep.phaseLabel;
    if (res.chapterChanged) {
      clearActiveSpotlight(s, runtime, events, false);
      events.push({ kind: 'announce_episode_chapter', chapter: ep.chapter });
    }
    stepEpisodeChapterSpotlights(s, runtime, events);
    events.push({ kind: 'sync_mission_hud' });
    if (ep.completed) {
      s.phase = 'COMPLETE';
      events.push({ kind: 'experience_complete' });
    }
    return;
  }


  if (ep.kind === 'swordfish_bullet_time') {
    const res = stepSwordfishBulletTimeEpisode(ep, dt);

    // Park unused Hero Diver offscreen while keeping depth telemetry aligned to the swordfish
    w.x = -360;
    w.depth = Math.max(0, ep.fishDepthM);
    w.angle = 0;
    w.swimFreq = 2.2;

    const worldD = (depthM: number): number => swordfishSceneDepthToWorld(depthM, ep.cameraDepthM, pxPerMeter, ep.scenePxPerM);

    // Soft "shutter" ticks in the cold-eye view (story effect; heater hum lives in EPISODE_SOUNDSCAPE)
    runtime.swordfishColdTickTimer += dt;
    if (ep.visionMode === 'cold_eye' && runtime.swordfishColdTickTimer >= 0.5) {
      runtime.swordfishColdTickTimer = 0;
      events.push({ kind: 'sound', sound: 'swordfish_cold_tick' });
    }

    if (res.diveEvent) events.push({ kind: 'sound', sound: 'swordfish_dive' });
    if (res.coldEyeEvent) {
      addPopup(s, ep.schoolX, worldD(ep.schoolDepthM) - 60, 'IF ITS EYES WERE COLD… ❄️', '#93c5fd');
    }
    if (res.bulletEvent) events.push({ kind: 'sound', sound: 'replay_slowmo_onset' });
    if (res.lockEvent) {
      events.push({ kind: 'sound', sound: 'swordfish_lock' });
    }
    if (res.slashEvent) events.push({ kind: 'sound', sound: 'swordfish_slash' });
    if (res.gulpEvent) events.push({ kind: 'sound', sound: 'fish_swallow' });

    s.sonarLabel = ep.phaseLabel;
    if (res.chapterChanged) {
      clearActiveSpotlight(s, runtime, events, false);
      events.push({ kind: 'announce_episode_chapter', chapter: ep.chapter });
    }
    stepEpisodeChapterSpotlights(s, runtime, events);
    events.push({ kind: 'sync_mission_hud' });
    if (ep.completed) {
      s.phase = 'COMPLETE';
      events.push({ kind: 'experience_complete' });
    }
    return;
  }


  if (ep.kind === 'gannet_plunge_dive') {
    const res = stepGannetPlungeEpisode(ep, dt, ep.sceneWidthPx, 800);

    // Park unused Hero Diver offscreen while keeping depth telemetry aligned to the gannet
    w.x = -360;
    w.depth = Math.max(0, -ep.altM);
    w.angle = 0;
    w.swimFreq = 2.2;

    const birdWorldDepth = gannetAltToWorldDepth(ep.altM, ep.cameraAltM, pxPerMeter, ep.scenePxPerM);
    if (res.plungeStarted) events.push({ kind: 'sound', sound: 'gannet_plunge_rush' });
    if (res.realImpactStarted) events.push({ kind: 'sound', sound: 'gannet_real_splash' });
    if (res.rewindStarted) {
      clearActiveSpotlight(s, runtime, events, false);
      events.push({ kind: 'sound', sound: 'gannet_rewind' });
    }
    if (res.slowMoStarted) events.push({ kind: 'sound', sound: 'replay_slowmo_onset' });
    if (res.splashHit) {
      events.push({ kind: 'sound', sound: 'gannet_slowmo_boom' });
      addPopup(s, ep.anchorX + ep.birdOffsetX, birdWorldDepth - 18, '19 G IMPACT • AIRBAGS CUSHION! 🛡️', '#fde047');
    }
    if (res.underwaterFlightStarted) events.push({ kind: 'sound', sound: 'gannet_underwater_flight' });
    if (res.gulpStarted) events.push({ kind: 'sound', sound: 'fish_swallow' });
    if (res.skyLaunchStarted) events.push({ kind: 'sound', sound: 'splash' });

    s.sonarLabel = ep.phaseLabel;
    if (res.chapterChanged) {
      clearActiveSpotlight(s, runtime, events, false);
      events.push({ kind: 'announce_episode_chapter', chapter: ep.chapter });
    }
    stepEpisodeChapterSpotlights(s, runtime, events);
    events.push({ kind: 'sync_mission_hud' });
    if (ep.completed) {
      s.phase = 'COMPLETE';
      events.push({ kind: 'experience_complete' });
    }
    return;
  }


  if (ep.kind === 'cuttlefish_hypnosis') {
    const res = stepCuttlefishHypnosisEpisode(ep, dt);

    // Park unused Hero Diver offscreen while keeping depth telemetry aligned to the cuttlefish
    w.x = -360;
    w.depth = ep.depthM;
    w.angle = 0;
    w.swimFreq = 1.6;

    if (res.passingCloudStarted) events.push({ kind: 'sound', sound: 'cuttlefish_passing_cloud' });
    if (res.realStrikeStarted) events.push({ kind: 'sound', sound: 'cuttlefish_real_snap' });
    if (res.rewindStarted) {
      clearActiveSpotlight(s, runtime, events, false);
      events.push({ kind: 'sound', sound: 'cuttlefish_rewind' });
    }
    if (res.slowMoStarted) {
      events.push({ kind: 'sound', sound: 'replay_slowmo_onset' });
      events.push({ kind: 'sound', sound: 'cuttlefish_slowmo_pulse' });
    }
    if (res.siphonInkFired) events.push({ kind: 'sound', sound: 'cuttlefish_siphon_jet' });

    s.sonarLabel = ep.phaseLabel;
    if (res.chapterChanged) {
      clearActiveSpotlight(s, runtime, events, false);
      events.push({ kind: 'announce_episode_chapter', chapter: ep.chapter });
    }
    stepEpisodeChapterSpotlights(s, runtime, events);
    events.push({ kind: 'sync_mission_hud' });
    if (ep.completed) {
      s.phase = 'COMPLETE';
      events.push({ kind: 'experience_complete' });
    }
    return;
  }


  if (ep.kind === 'mantis_shrimp_strike') {
    const res = stepMantisShrimpEpisode(ep, dt);

    w.x = -360;
    w.depth = ep.depthM;
    w.angle = 0;
    w.swimFreq = 1.8;

    if (res.saddleLoadStarted) events.push({ kind: 'sound', sound: 'mantis_saddle_creak' });
    if (res.realSpeedSnapFired) events.push({ kind: 'sound', sound: 'mantis_real_speed_snap' });
    if (res.rewindStarted) {
      clearActiveSpotlight(s, runtime, events, false);
      events.push({ kind: 'sound', sound: 'mantis_rewind' });
    }
    if (res.hit1ImpactFired) {
      events.push({ kind: 'sound', sound: 'replay_slowmo_onset' });
      events.push({ kind: 'sound', sound: 'mantis_hit1_thwack' });
    }
    if (res.hit2CavitationFired) events.push({ kind: 'sound', sound: 'mantis_hit2_cavitation' });
    if (res.meralDisplayStarted) events.push({ kind: 'sound', sound: 'mantis_meral_flare' });

    s.sonarLabel = ep.phaseLabel;
    if (res.chapterChanged) {
      clearActiveSpotlight(s, runtime, events, false);
      events.push({ kind: 'announce_episode_chapter', chapter: ep.chapter });
    }
    stepEpisodeChapterSpotlights(s, runtime, events);
    events.push({ kind: 'sync_mission_hud' });
    if (ep.completed) {
      s.phase = 'COMPLETE';
      events.push({ kind: 'experience_complete' });
    }
    return;
  }


  if (ep.kind === 'manta_ricochet') {
    const res = stepMantaRicochetEpisode(ep, dt);

    w.x = -360;
    w.depth = ep.depthM;
    w.angle = 0;
    w.swimFreq = 1.4;

    if (res.lobeUnfurlStarted) events.push({ kind: 'sound', sound: 'manta_lobe_unfurl' });
    if (res.barrelRollStarted) events.push({ kind: 'sound', sound: 'manta_barrel_whoosh' });
    if (res.ricochetLensOpened) events.push({ kind: 'sound', sound: 'manta_ricochet_shimmer' });
    if (res.cycloneJoined) events.push({ kind: 'sound', sound: 'manta_cyclone_swell' });

    s.sonarLabel = ep.phaseLabel;
    if (res.chapterChanged) {
      clearActiveSpotlight(s, runtime, events, false);
      events.push({ kind: 'announce_episode_chapter', chapter: ep.chapter });
    }
    stepEpisodeChapterSpotlights(s, runtime, events);
    events.push({ kind: 'sync_mission_hud' });
    if (ep.completed) {
      s.phase = 'COMPLETE';
      events.push({ kind: 'experience_complete' });
    }
    return;
  }


  if (ep.kind === 'electric_ray_battery') {
    const res = stepElectricRayBatteryEpisode(ep, dt);

    w.x = -360;
    w.depth = ep.depthM;
    w.angle = 0;
    w.swimFreq = 1.5;

    if (res.lorenziniPingFired) events.push({ kind: 'sound', sound: 'electric_ray_lorenzini_ping' });
    if (res.chargeHumStarted) events.push({ kind: 'sound', sound: 'electric_ray_charge_hum' });
    if (res.realSpeedShockFired) events.push({ kind: 'sound', sound: 'electric_ray_real_shock' });
    if (res.rewindStarted) {
      clearActiveSpotlight(s, runtime, events, false);
      events.push({ kind: 'sound', sound: 'electric_ray_rewind' });
    }
    if (res.slowMoVolleyFired) {
      events.push({ kind: 'sound', sound: 'replay_slowmo_onset' });
      events.push({ kind: 'sound', sound: 'electric_ray_slowmo_volley' });
    }
    if (res.sandBuryStarted) events.push({ kind: 'sound', sound: 'electric_ray_sand_settle' });

    s.sonarLabel = ep.phaseLabel;
    if (res.chapterChanged) {
      clearActiveSpotlight(s, runtime, events, false);
      events.push({ kind: 'announce_episode_chapter', chapter: ep.chapter });
    }
    stepEpisodeChapterSpotlights(s, runtime, events);
    events.push({ kind: 'sync_mission_hud' });
    if (ep.completed) {
      s.phase = 'COMPLETE';
      events.push({ kind: 'experience_complete' });
    }
    return;
  }


  if (ep.kind === 'hammerhead_breath_hold') {
    const wasCompleted = ep.completed;
    const res = stepHammerheadBreathHoldEpisode(ep, dt);

    w.x = -360;
    w.depth = ep.depthM;
    w.angle = ep.pitchRad;
    w.swimFreq = 1.5;

    if (res.gillSealFired) events.push({ kind: 'sound', sound: 'hammerhead_gill_seal' });
    if (res.electroLockFired) events.push({ kind: 'sound', sound: 'hammerhead_electro_lock' });
    if (res.ascentChillFired) events.push({ kind: 'sound', sound: 'hammerhead_ascent_chill' });

    s.sonarLabel = ep.phaseLabel;
    if (res.chapterChanged) {
      clearActiveSpotlight(s, runtime, events, false);
      events.push({ kind: 'announce_episode_chapter', chapter: ep.chapter });
    }
    stepEpisodeChapterSpotlights(s, runtime, events);
    events.push({ kind: 'sync_mission_hud' });
    if (!wasCompleted && ep.completed) {
      clearActiveSpotlight(s, runtime, events, false);
      s.phase = 'COMPLETE';
      events.push({ kind: 'experience_complete' });
    }
    return;
  }

  if (ep.kind === 'dolphin_mud_ring') {
    const wasCompleted = ep.completed;
    const res = stepDolphinMudRingEpisode(ep, dt);

    w.x = -360;
    w.depth = ep.depthM;
    w.angle = 0;
    w.swimFreq = 1.0;

    if (res.realSnapFired) events.push({ kind: 'sound', sound: 'dolphin_snap_real' });
    if (res.slowSnapFired) events.push({ kind: 'sound', sound: 'dolphin_snap_slow' });
    if (res.ch4CatchFired) events.push({ kind: 'sound', sound: 'dolphin_splash_catch' });

    s.sonarLabel = ep.phaseLabel;
    if (res.chapterChanged) {
      clearActiveSpotlight(s, runtime, events, false);
      events.push({ kind: 'announce_episode_chapter', chapter: ep.chapter });
    }
    stepEpisodeChapterSpotlights(s, runtime, events);
    events.push({ kind: 'sync_mission_hud' });
    if (!wasCompleted && ep.completed) {
      clearActiveSpotlight(s, runtime, events, false);
      s.phase = 'COMPLETE';
      events.push({ kind: 'experience_complete' });
    }
    return;
  }

  if (ep.kind === 'coral_spawning') {
    const wasCompleted = ep.completed;
    const res = stepCoralSpawningEpisode(ep, dt);

    w.x = -360;
    w.depth = ep.depthM;
    w.angle = 0;
    w.swimFreq = 1.0;

    if (res.eruptFired) events.push({ kind: 'sound', sound: 'coral_bundle_pop' });

    s.sonarLabel = ep.phaseLabel;
    if (res.chapterChanged) {
      clearActiveSpotlight(s, runtime, events, false);
      events.push({ kind: 'announce_episode_chapter', chapter: ep.chapter });
    }
    stepEpisodeChapterSpotlights(s, runtime, events);
    events.push({ kind: 'sync_mission_hud' });
    if (!wasCompleted && ep.completed) {
      clearActiveSpotlight(s, runtime, events, false);
      s.phase = 'COMPLETE';
      events.push({ kind: 'experience_complete' });
    }
    return;
  }

  if (ep.kind === 'humboldt_squid_double_life') {
    const wasCompleted = ep.completed;
    const res = stepHumboldtSquidEpisode(ep, dt);

    w.x = -360;
    w.depth = ep.depthM;
    w.angle = ep.heroPitchRad;
    w.swimFreq = 1.4;

    if (res.realSnapFired) events.push({ kind: 'sound', sound: 'humboldt_real_snap' });
    if (res.rewindFired) events.push({ kind: 'sound', sound: 'replay_rewind' });
    if (res.slowMoGripFired) events.push({ kind: 'sound', sound: 'humboldt_slowmo_grip' });
    if (res.inkPuffFired) events.push({ kind: 'sound', sound: 'humboldt_ink_puff' });
    if (res.escapeJetFired) events.push({ kind: 'sound', sound: 'humboldt_escape_jet' });
    if (res.whaleJawMissFired) events.push({ kind: 'sound', sound: 'humboldt_whale_jaw_miss' });

    s.sonarLabel = ep.phaseLabel;
    if (res.chapterChanged) {
      clearActiveSpotlight(s, runtime, events, false);
      events.push({ kind: 'announce_episode_chapter', chapter: ep.chapter });
    }
    stepEpisodeChapterSpotlights(s, runtime, events);
    events.push({ kind: 'sync_mission_hud' });
    if (!wasCompleted && ep.completed) {
      clearActiveSpotlight(s, runtime, events, false);
      s.phase = 'COMPLETE';
      events.push({ kind: 'experience_complete' });
    }
    return;
  }

  if (ep.kind === 'sailfish_invisible_sword') {
    const wasCompleted = ep.completed;
    const res = stepSailfishInvisibleSwordEpisode(ep, dt);

    w.x = -360;
    w.depth = ep.depthM;
    w.angle = ep.heroPitchRad;
    w.swimFreq = 1.8;

    if (res.realSpeedSlashFired) events.push({ kind: 'sound', sound: 'sailfish_real_slash' });
    if (res.rewindFired) events.push({ kind: 'sound', sound: 'replay_rewind' });
    if (res.slowMoSlashFired) events.push({ kind: 'sound', sound: 'sailfish_slowmo_slash' });
    if (res.heroCatchFired) events.push({ kind: 'sound', sound: 'sailfish_hero_catch' });

    s.sonarLabel = ep.phaseLabel;
    if (res.chapterChanged) {
      clearActiveSpotlight(s, runtime, events, false);
      events.push({ kind: 'announce_episode_chapter', chapter: ep.chapter });
    }
    stepEpisodeChapterSpotlights(s, runtime, events);
    events.push({ kind: 'sync_mission_hud' });
    if (!wasCompleted && ep.completed) {
      clearActiveSpotlight(s, runtime, events, false);
      s.phase = 'COMPLETE';
      events.push({ kind: 'experience_complete' });
    }
    return;
  }

  if (ep.kind === 'larvacean_mucus_palace') {
    const wasCompleted = ep.completed;
    const res = stepLarvaceanEpisode(ep, dt);

    w.x = -360;
    w.depth = ep.depthM;
    w.angle = 0;
    w.swimFreq = 1.2;

    if (res.getawayFired) events.push({ kind: 'sound', sound: 'larvacean_tail_pump' });

    s.sonarLabel = ep.phaseLabel;
    if (res.chapterChanged) {
      clearActiveSpotlight(s, runtime, events, false);
      events.push({ kind: 'announce_episode_chapter', chapter: ep.chapter });
    }
    stepEpisodeChapterSpotlights(s, runtime, events);
    events.push({ kind: 'sync_mission_hud' });
    if (!wasCompleted && ep.completed) {
      clearActiveSpotlight(s, runtime, events, false);
      s.phase = 'COMPLETE';
      events.push({ kind: 'experience_complete' });
    }
    return;
  }

  if (ep.kind === 'octopus_long_watch') {
    const wasCompleted = ep.completed;
    const res = stepOctopusLongWatchEpisode(ep, dt);

    w.x = -360;
    w.depth = ep.depthM;
    w.angle = 0;
    w.swimFreq = 1.2;

    if (res.pounceFired) events.push({ kind: 'sound', sound: 'octopus_siphon_whoosh' });
    if (res.thiefChasedFired) events.push({ kind: 'sound', sound: 'octopus_siphon_whoosh' });

    s.sonarLabel = ep.phaseLabel;
    if (res.chapterChanged) {
      clearActiveSpotlight(s, runtime, events, false);
      events.push({ kind: 'announce_episode_chapter', chapter: ep.chapter });
    }
    stepEpisodeChapterSpotlights(s, runtime, events);
    events.push({ kind: 'sync_mission_hud' });
    if (!wasCompleted && ep.completed) {
      clearActiveSpotlight(s, runtime, events, false);
      s.phase = 'COMPLETE';
      events.push({ kind: 'experience_complete' });
    }
    return;
  }

  const res = stepHydrothermalEpisode(ep, dt);
  const goalX = ep.anchorX - 215 + Math.sin(s.time * 0.4) * 52;
  const goalDepth =
    ep.chapter === 0
      ? 2315 + Math.min(1, ep.elapsed / 3.0) * 35
      : 2350 + Math.sin(s.time * 0.5) * 10;
  const goalAngle = ep.chapter === 0 ? 0.36 : Math.cos(s.time * 0.5) * 0.12;
  w.x += (goalX - w.x) * Math.min(1, dt * 1.4);
  w.depth += (goalDepth - w.depth) * Math.min(1, dt * 1.6);
  w.angle += (goalAngle - w.angle) * Math.min(1, dt * 2.4);
  w.swimFreq = s.diver === 'seal' ? 3.4 : 2.8;

  const targetBpm = DIVER_SPECS[s.diver].computeTargetBpm(w.depth);
  w.bpm += (targetBpm - w.bpm) * Math.min(1, dt * 2);
  w.oxygen = Math.max(25, w.oxygen - dt * 0.25);

  const boil = computeWaterBoilingPoint(ep.pressureAtm);
  s.sonarLabel = boil.isSupercritical ? 'No Boil (241 atm)' : 'Vent Scan';

  if (res.chapterChanged) {
    clearActiveSpotlight(s, runtime, events, false);
    events.push({ kind: 'announce_episode_chapter', chapter: ep.chapter });
  }
  stepEpisodeChapterSpotlights(s, runtime, events);
  events.push({ kind: 'sync_mission_hud' });
  if (res.justCompleted) {
    s.phase = 'COMPLETE';
    events.push({ kind: 'experience_complete' });
  }
}
