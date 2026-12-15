import { computeBrineDensityKgM3, computeHaloclineWaveOffsetPx, clamp01 } from './shared.js';
import type {
  BrineEelAgent,
  BrineFloater,
  BrineMethaneBubble,
  BrinePoolState,
  BrinePredatorAgent,
  BrineRimCrab,
} from '../types.js';

/** Creates the initial deterministic state for Episode 7: Abyssal Brine Pool ("The Underwater Lake"). */
export function createBrinePoolState(
  anchorX: number,
  seafloorDepth = 1806
): BrinePoolState {
  const haloclineDepthM = seafloorDepth - 6;
  const ambientTempC = 2.2;
  const brineTempC = 12.0;
  const ambientSalinityPsu = 35;
  const brineSalinityPsu = 165;
  const ambientDensityKgM3 = computeBrineDensityKgM3(ambientSalinityPsu, ambientTempC, haloclineDepthM);
  const brineDensityKgM3 = computeBrineDensityKgM3(brineSalinityPsu, brineTempC, haloclineDepthM);
  const reducedGravityMps2 = Number(
    (9.81 * Math.max(0.01, (brineDensityKgM3 - ambientDensityKgM3) / ambientDensityKgM3)).toFixed(2)
  );
  const poolHalfWidthPx = 235;

  const eels: BrineEelAgent[] = [
    {
      id: 0,
      x: -115,
      depthM: haloclineDepthM - 5.2,
      vx: 16,
      vDepth: 0,
      headingRad: 0,
      swimPhase: 0.2,
      shockLevel: 0,
      phase: 'patrol',
      phaseTimer: 0,
      side: -1,
      lengthScale: 1.05,
    },
    {
      id: 1,
      x: 128,
      depthM: haloclineDepthM - 6.8,
      vx: -14,
      vDepth: 0,
      headingRad: Math.PI,
      swimPhase: 2.1,
      shockLevel: 0,
      phase: 'patrol',
      phaseTimer: 0,
      side: 1,
      lengthScale: 0.94,
    },
    {
      id: 2,
      x: -35,
      depthM: haloclineDepthM - 9.4,
      vx: 12,
      vDepth: 0,
      headingRad: 0,
      swimPhase: 4.3,
      shockLevel: 0,
      phase: 'patrol',
      phaseTimer: 0,
      side: -1,
      lengthScale: 0.86,
    },
  ];

  const floaters: BrineFloater[] = [
    {
      id: 0,
      kind: 'crab_carcass',
      x: -22,
      depthM: haloclineDepthM - 16,
      vDepth: 0,
      densityKgM3: 1072,
      bounced: false,
      ripplePulse: 0,
      tiltRad: 0.14,
      releaseAtSec: 25.0,
      active: false,
    },
    {
      id: 1,
      kind: 'detritus',
      x: 54,
      depthM: haloclineDepthM - 15,
      vDepth: 0,
      densityKgM3: 1058,
      bounced: false,
      ripplePulse: 0,
      tiltRad: -0.22,
      releaseAtSec: 30.5,
      active: false,
    },
    {
      id: 2,
      kind: 'pickled_shell',
      x: -96,
      depthM: haloclineDepthM - 14.5,
      vDepth: 0,
      densityKgM3: 1086,
      bounced: false,
      ripplePulse: 0,
      tiltRad: 0.3,
      releaseAtSec: 36.5,
      active: false,
    },
  ];

  const rimCrabs: BrineRimCrab[] = [
    {
      id: 0,
      side: -1,
      x: -(poolHalfWidthPx + 24),
      homeX: -(poolHalfWidthPx + 24),
      depthM: haloclineDepthM - 1.1,
      retreatProgress: 0,
      walkPhase: 0.4,
    },
    {
      id: 1,
      side: -1,
      x: -(poolHalfWidthPx + 66),
      homeX: -(poolHalfWidthPx + 66),
      depthM: haloclineDepthM - 2.3,
      retreatProgress: 0,
      walkPhase: 2.0,
    },
    {
      id: 2,
      side: 1,
      x: poolHalfWidthPx + 26,
      homeX: poolHalfWidthPx + 26,
      depthM: haloclineDepthM - 1.0,
      retreatProgress: 0,
      walkPhase: 1.2,
    },
    {
      id: 3,
      side: 1,
      x: poolHalfWidthPx + 70,
      homeX: poolHalfWidthPx + 70,
      depthM: haloclineDepthM - 2.4,
      retreatProgress: 0,
      walkPhase: 3.5,
    },
  ];

  const methaneBubbles: BrineMethaneBubble[] = [];
  for (let i = 0; i < 18; i++) {
    const originSide: -1 | 1 = i % 2 === 0 ? -1 : 1;
    const baseOffset = poolHalfWidthPx + 14 + (i % 5) * 22;
    methaneBubbles.push({
      id: i,
      x: originSide * baseOffset,
      depthM: haloclineDepthM - 0.8 - ((i * 1.15) % 16),
      radiusPx: 2.1 + (i % 4) * 0.75,
      riseSpeedMps: 1.35 + (i % 3) * 0.35,
      wobblePhase: i * 1.17,
      originSide,
    });
  }

  const predators: BrinePredatorAgent[] = [
    {
      id: 0,
      kind: 'shark',
      x: -420,
      depthM: haloclineDepthM - 15,
      vx: 36,
      vDepth: 0,
      headingRad: 0,
      swimPhase: 0,
      phase: 'patrol',
      phaseTimer: 0,
      shockFlash: 0,
      tentacleReachPx: 0,
      inkPuffAlpha: 0,
      inkPuffX: 0,
      inkPuffDepthM: haloclineDepthM,
      active: false,
      hasDipped: false,
    },
    {
      id: 1,
      kind: 'squid',
      x: 410,
      depthM: haloclineDepthM - 12,
      vx: -34,
      vDepth: 0,
      headingRad: Math.PI,
      swimPhase: 1.2,
      phase: 'patrol',
      phaseTimer: 0,
      shockFlash: 0,
      tentacleReachPx: 0,
      inkPuffAlpha: 0,
      inkPuffX: 0,
      inkPuffDepthM: haloclineDepthM,
      active: false,
      hasDipped: false,
    },
  ];

  return {
    kind: 'brine_pool',
    elapsed: 0,
    duration: 96,
    chapter: 0,
    completed: false,
    anchorX,
    lastChapterAnnounced: -1,
    seafloorDepth,
    haloclineDepthM,
    ambientTempC,
    brineTempC,
    ambientSalinityPsu,
    brineSalinityPsu,
    ambientDensityKgM3,
    brineDensityKgM3,
    reducedGravityMps2,
    pressureAtm: Math.round(1 + haloclineDepthM / 10),
    wavePhase: 0,
    waveDisturbance: 0.18,
    poolHalfWidthPx,
    eels,
    floaters,
    rimCrabs,
    methaneBubbles,
    predators,
    musselSymbiosisGlow: 0.25,
    localTempC: ambientTempC,
    phaseLabel: 'Ch 1/4: Underwater Shoreline',
  };
}

/**
 * Deterministic 4-chapter stepper for Episode 7: Abyssal Brine Pool ("The Underwater Lake").
 * Advances reduced-gravity halocline waves, buoyancy-bounce floaters, cutthroat eel toxic plunges,
 * wave-avoiding rim crabs, patrolling abyssal apex predators, and cold-seep CH₄ methane bubble streams.
 */
export function stepBrinePoolEpisode(
  ep: BrinePoolState,
  dt: number
): {
  chapterChanged: boolean;
  chapter: 0 | 1 | 2 | 3;
  bounceEvent: boolean;
  eelPlungeEvent: boolean;
  eelRecoilEvent: boolean;
  predatorShockEvent: 'shark' | 'squid' | null;
} {
  const stepDt = Math.max(0, Math.min(0.25, dt));
  const prevChapter = ep.chapter;
  ep.elapsed = Math.min(ep.duration, ep.elapsed + stepDt);

  const chapter: 0 | 1 | 2 | 3 =
    ep.elapsed < 24 ? 0 : ep.elapsed < 48 ? 1 : ep.elapsed < 72 ? 2 : 3;
  ep.chapter = chapter;
  if (ep.elapsed >= ep.duration - 1e-6) {
    ep.elapsed = ep.duration;
    ep.completed = true;
  }

  const chapterChanged = chapter !== prevChapter;
  let bounceEvent = false;
  let eelPlungeEvent = false;
  let eelRecoilEvent = false;
  let predatorShockEvent: 'shark' | 'squid' | null = null;

  // Slow reduced-gravity internal wave progression (g' ≈ 0.96 m/s²)
  ep.wavePhase += stepDt * (0.95 + ep.waveDisturbance * 0.65);
  ep.waveDisturbance = Math.max(0.14, ep.waveDisturbance * Math.exp(-stepDt * 0.42));

  if (chapter === 0) {
    ep.phaseLabel = 'Ch 1/4: Underwater Shoreline';
    ep.localTempC = ep.ambientTempC;
    ep.musselSymbiosisGlow = 0.28 + 0.08 * Math.sin(ep.elapsed * 1.1);
  } else if (chapter === 1) {
    ep.phaseLabel = 'Ch 2/4: Salt Beats Heat (165 PSU)';
    const tFrac = clamp01((ep.elapsed - 26) / 14);
    ep.localTempC = Number((ep.ambientTempC + (ep.brineTempC - ep.ambientTempC) * tFrac).toFixed(1));
    ep.musselSymbiosisGlow = 0.35;
  } else if (chapter === 2) {
    ep.phaseLabel = 'Ch 3/4: Toxic Plunge & Recoil';
    const anySubmerged = ep.eels.some((e) => e.depthM > ep.haloclineDepthM);
    ep.localTempC = anySubmerged ? ep.brineTempC : Number((ep.ambientTempC + 3.6).toFixed(1));
    ep.musselSymbiosisGlow = 0.42;
  } else {
    ep.phaseLabel = 'Ch 4/4: Methane Oasis Rim';
    ep.localTempC = ep.ambientTempC;
    ep.musselSymbiosisGlow = Number(
      (0.55 + 0.4 * clamp01((ep.elapsed - 72) / 14) + 0.05 * Math.sin(ep.elapsed * 2.0)).toFixed(2)
    );
  }

  // 1. Update sinking & halocline-bouncing floaters (Archimedes' principle demo)
  for (const f of ep.floaters) {
    if (!f.active && ep.elapsed >= f.releaseAtSec) {
      f.active = true;
    }
    if (!f.active) continue;

    f.ripplePulse = Math.max(0, f.ripplePulse - stepDt * 0.55);

    const targetEqDepth =
      ep.haloclineDepthM +
      ((f.densityKgM3 - ep.ambientDensityKgM3) /
        Math.max(10, ep.brineDensityKgM3 - ep.ambientDensityKgM3)) *
        0.55 -
      0.22;

    if (f.depthM < ep.haloclineDepthM) {
      const sinkAccel = 9.81 * ((f.densityKgM3 - ep.ambientDensityKgM3) / f.densityKgM3);
      f.vDepth += sinkAccel * 1.45 * stepDt;
      f.vDepth *= Math.exp(-stepDt * 0.85);
    } else {
      if (!f.bounced) {
        f.bounced = true;
        f.ripplePulse = 1.0;
        ep.waveDisturbance = Math.min(1.25, ep.waveDisturbance + 0.62);
        bounceEvent = true;
      }
      const disp = f.depthM - targetEqDepth;
      const springAccel = -14.5 * disp - 2.35 * f.vDepth;
      f.vDepth += springAccel * stepDt;
    }

    f.depthM += f.vDepth * stepDt;
    if (f.bounced) {
      f.x += Math.sin(ep.wavePhase * 0.7 + f.id * 1.8) * 3.5 * stepDt;
      f.x = Math.max(-(ep.poolHalfWidthPx - 36), Math.min(ep.poolHalfWidthPx - 36, f.x));
      f.tiltRad = Math.sin(ep.wavePhase * 1.15 + f.id * 2.1) * 0.16;
    }
  }

  // 2. Update Cutthroat Eels (patrol -> diving -> spasm -> recoil -> recover)
  const carcassTarget = ep.floaters[0];
  for (const eel of ep.eels) {
    eel.phaseTimer += stepDt;
    const swimSpeedMult =
      eel.phase === 'spasm' ? 4.4 : eel.phase === 'recoil' ? 3.2 : eel.phase === 'diving' ? 2.1 : 1.0;
    eel.swimPhase += stepDt * (4.2 * swimSpeedMult);

    const shouldPlunge =
      chapter === 2 &&
      eel.phase === 'patrol' &&
      ((eel.id === 0 &&
        ((ep.elapsed >= 49.5 && ep.elapsed < 51.5) || (ep.elapsed >= 64.0 && ep.elapsed < 66.0))) ||
        (eel.id === 1 && ep.elapsed >= 56.5 && ep.elapsed < 58.5));

    if (shouldPlunge) {
      eel.phase = 'diving';
      eel.phaseTimer = 0;
      eelPlungeEvent = true;
    }

    if (eel.phase === 'patrol') {
      const patrolSpan = ep.poolHalfWidthPx * 0.78;
      const targetDepth =
        ep.haloclineDepthM - (4.2 + eel.id * 2.2) + Math.sin(ep.elapsed * 0.8 + eel.id * 1.9) * 1.1;
      eel.vx += (eel.side * 24 - eel.vx) * Math.min(1, stepDt * 2.0);
      eel.vDepth = (targetDepth - eel.depthM) * 1.6;
      eel.x += eel.vx * stepDt;
      eel.depthM += eel.vDepth * stepDt;
      if (eel.x > patrolSpan) {
        eel.x = patrolSpan;
        eel.side = -1;
      } else if (eel.x < -patrolSpan) {
        eel.x = -patrolSpan;
        eel.side = 1;
      }
      eel.headingRad = Math.atan2(eel.vDepth * 2.5, eel.vx);
      eel.shockLevel = Math.max(0, eel.shockLevel - stepDt * 0.9);
    } else if (eel.phase === 'diving') {
      const aimX = carcassTarget ? carcassTarget.x + (eel.id === 1 ? 38 : -10) : eel.id * 35 - 20;
      const aimDepth = ep.haloclineDepthM + 2.6;
      const dx = aimX - eel.x;
      const dDepth = aimDepth - eel.depthM;
      eel.vx = Math.max(-68, Math.min(68, dx * 1.8));
      eel.vDepth = Math.max(2.6, Math.min(6.4, dDepth * 2.4));
      eel.x += eel.vx * stepDt;
      eel.depthM += eel.vDepth * stepDt;
      eel.headingRad = Math.atan2(eel.vDepth * 5.0, eel.vx || eel.side * 12);

      if (eel.depthM >= ep.haloclineDepthM + 0.15) {
        eel.shockLevel = Math.min(1, eel.shockLevel + stepDt * 2.2);
      }
      if (eel.depthM >= ep.haloclineDepthM + 2.1 || eel.phaseTimer >= 2.2) {
        eel.phase = 'spasm';
        eel.phaseTimer = 0;
        eel.shockLevel = 1.0;
        ep.waveDisturbance = Math.min(1.4, ep.waveDisturbance + 0.72);
      }
    } else if (eel.phase === 'spasm') {
      eel.shockLevel = 1.0;
      eel.vx = Math.sin(eel.phaseTimer * 18.0 + eel.id) * 18;
      eel.vDepth = Math.cos(eel.phaseTimer * 14.0) * 0.9;
      eel.x += eel.vx * stepDt;
      eel.depthM = Math.max(
        ep.haloclineDepthM + 1.1,
        Math.min(ep.seafloorDepth - 1.2, eel.depthM + eel.vDepth * stepDt)
      );
      eel.headingRad = Math.sin(eel.phaseTimer * 12.0) * 0.95;

      if (eel.phaseTimer >= 1.75) {
        eel.phase = 'recoil';
        eel.phaseTimer = 0;
        eel.side = eel.x >= 0 ? 1 : -1;
        ep.waveDisturbance = Math.min(1.45, ep.waveDisturbance + 0.65);
        eelRecoilEvent = true;
      }
    } else if (eel.phase === 'recoil') {
      eel.vx = eel.side * 52;
      eel.vDepth = -6.8;
      eel.x += eel.vx * stepDt;
      eel.depthM += eel.vDepth * stepDt;
      eel.headingRad = Math.atan2(eel.vDepth * 4.2, eel.vx);
      if (eel.depthM < ep.haloclineDepthM) {
        eel.shockLevel = Math.max(0.25, eel.shockLevel - stepDt * 0.55);
      }
      if (eel.depthM <= ep.haloclineDepthM - 6.8 || eel.phaseTimer >= 1.8) {
        eel.phase = 'recover';
        eel.phaseTimer = 0;
      }
    } else {
      eel.vx *= Math.exp(-stepDt * 1.1);
      eel.vDepth *= Math.exp(-stepDt * 1.8);
      eel.x += eel.vx * stepDt;
      eel.depthM += eel.vDepth * stepDt;
      eel.shockLevel = Math.max(0, eel.shockLevel - stepDt * 0.65);
      eel.headingRad = Math.atan2(eel.vDepth * 2.0, eel.vx || eel.side * 10);
      if (eel.phaseTimer >= 2.2) {
        eel.phase = 'patrol';
        eel.phaseTimer = 0;
      }
    }
  }

  // 3. Update rim-grazing Munidopsis squat lobsters / crabs
  for (const crab of ep.rimCrabs) {
    crab.walkPhase += stepDt * (2.6 + ep.waveDisturbance * 2.2);
    const edgeWave = computeHaloclineWaveOffsetPx(
      crab.side * (ep.poolHalfWidthPx - 14),
      ep.wavePhase,
      ep.waveDisturbance,
      ep.poolHalfWidthPx
    );
    const waveThreat = clamp01((-edgeWave + ep.waveDisturbance * 2.8) / 6.5);
    crab.retreatProgress += (waveThreat - crab.retreatProgress) * Math.min(1, stepDt * 3.8);
    crab.x =
      crab.homeX + crab.side * crab.retreatProgress * 22 + Math.sin(crab.walkPhase * 0.45) * 4.5;
    crab.depthM =
      ep.haloclineDepthM - (crab.id % 2 === 0 ? 1.05 : 2.3) - crab.retreatProgress * 0.85;
  }

  // 4. Update rising CH₄ methane seep bubbles escaping the oxygenated rim
  for (const b of ep.methaneBubbles) {
    b.wobblePhase += stepDt * 2.8;
    b.depthM -= b.riseSpeedMps * stepDt;
    b.x += Math.sin(b.wobblePhase) * 6.5 * stepDt;
    if (b.depthM < ep.haloclineDepthM - 18.5) {
      b.depthM = ep.haloclineDepthM - 0.6 - (b.id % 3) * 0.35;
      b.x = b.originSide * (ep.poolHalfWidthPx + 14 + (b.id % 5) * 22);
    }
  }

  // 5. Update visiting abyssal "Big Boys" (Sleeper/Sixgill Shark & "Head-Foot" Deep-Sea Squid)
  for (const pred of ep.predators) {
    pred.shockFlash = Math.max(0, pred.shockFlash - stepDt * 0.72);
    pred.inkPuffAlpha = Math.max(0, pred.inkPuffAlpha - stepDt * 0.38);

    if (pred.kind === 'shark') {
      // Ch 1 patrol + accidental tail-graze jolt (t = 4..23 s), then calm high patrol in Ch 4 (t = 76..95 s)
      if (!pred.active && ep.elapsed >= 4.0 && ep.elapsed < 23.0) {
        pred.active = true;
        pred.x = -380;
        pred.depthM = ep.haloclineDepthM - 13.5;
        pred.vx = 42;
        pred.vDepth = 0;
        pred.phase = 'patrol';
        pred.phaseTimer = 0;
      } else if (!pred.active && ep.elapsed >= 76.0 && pred.hasDipped) {
        pred.active = true;
        pred.x = 390;
        pred.depthM = ep.haloclineDepthM - 16.5;
        pred.vx = -34;
        pred.vDepth = 0;
        pred.phase = 'patrol';
        pred.phaseTimer = 0;
      }
      if (!pred.active) continue;

      pred.phaseTimer += stepDt;
      pred.swimPhase += stepDt * (pred.phase === 'fleeing' ? 6.4 : 2.8);

      if (pred.phase === 'patrol') {
        pred.x += pred.vx * stepDt;
        const cruiseDepth =
          ep.elapsed < 24
            ? ep.haloclineDepthM - 11.5 + Math.sin(ep.elapsed * 0.7) * 1.4
            : ep.haloclineDepthM - 16.5 + Math.sin(ep.elapsed * 0.55) * 1.2;
        pred.vDepth = (cruiseDepth - pred.depthM) * 1.4;
        pred.depthM += pred.vDepth * stepDt;
        pred.headingRad = Math.atan2(pred.vDepth * 3.5, pred.vx);

        // In Ch 1 near center of pool, curiosity pulls the shark low enough to graze its tail/fin on the brine!
        if (!pred.hasDipped && ep.elapsed >= 13.5 && Math.abs(pred.x) < 90) {
          pred.phase = 'dipping';
          pred.phaseTimer = 0;
        }
      } else if (pred.phase === 'dipping') {
        pred.vx = 36;
        pred.vDepth = 3.8;
        pred.x += pred.vx * stepDt;
        pred.depthM += pred.vDepth * stepDt;
        pred.headingRad = Math.atan2(pred.vDepth * 3.8, pred.vx);

        if (pred.depthM >= ep.haloclineDepthM - 2.4) {
          pred.hasDipped = true;
          pred.phase = 'shocked';
          pred.phaseTimer = 0;
          pred.shockFlash = 1.0;
          ep.waveDisturbance = Math.min(1.25, ep.waveDisturbance + 0.48);
          predatorShockEvent = 'shark';
        }
      } else if (pred.phase === 'shocked') {
        pred.vx = 54;
        pred.vDepth = -4.2;
        pred.x += pred.vx * stepDt;
        pred.depthM += pred.vDepth * stepDt;
        pred.headingRad = Math.atan2(pred.vDepth * 4.0, pred.vx);
        if (pred.phaseTimer >= 0.75) {
          pred.phase = 'fleeing';
          pred.phaseTimer = 0;
        }
      } else {
        pred.vx = 78;
        pred.vDepth = -2.8;
        pred.x += pred.vx * stepDt;
        pred.depthM = Math.max(ep.haloclineDepthM - 22, pred.depthM + pred.vDepth * stepDt);
        pred.headingRad = Math.atan2(pred.vDepth * 3.0, pred.vx);
      }

      if (Math.abs(pred.x) > 460) {
        pred.active = false;
      }
    } else {
      // Deep-Sea Squid ("Head-Foot" tentacle dip in Ch 2, t = 33..47 s!)
      if (!pred.active && !pred.hasDipped && ep.elapsed >= 33.0 && ep.elapsed < 46.0) {
        pred.active = true;
        pred.x = 370;
        pred.depthM = ep.haloclineDepthM - 11.5;
        pred.vx = -48;
        pred.vDepth = 0;
        pred.phase = 'patrol';
        pred.phaseTimer = 0;
        pred.tentacleReachPx = 0;
      }
      if (!pred.active) continue;

      pred.phaseTimer += stepDt;
      pred.swimPhase += stepDt * (pred.phase === 'fleeing' ? 9.5 : 3.6);

      if (pred.phase === 'patrol') {
        pred.x += pred.vx * stepDt;
        const targetD = ep.haloclineDepthM - 9.2 + Math.sin(ep.elapsed * 1.4) * 0.8;
        pred.vDepth = (targetD - pred.depthM) * 2.0;
        pred.depthM += pred.vDepth * stepDt;
        pred.headingRad = Math.atan2(pred.vDepth * 3.0, pred.vx);

        // Slow over the floating carcass and lower its two feeding tentacles ("head-foot"!)
        if (!pred.hasDipped && pred.x <= 72) {
          pred.phase = 'dipping';
          pred.phaseTimer = 0;
        }
      } else if (pred.phase === 'dipping') {
        pred.vx += (-10 - pred.vx) * Math.min(1, stepDt * 3.0);
        pred.vDepth = 1.9;
        pred.x += pred.vx * stepDt;
        pred.depthM = Math.min(ep.haloclineDepthM - 4.8, pred.depthM + pred.vDepth * stepDt);
        pred.tentacleReachPx = Math.min(48, pred.tentacleReachPx + stepDt * 24);
        pred.headingRad = Math.PI - 0.25;

        // Tentacle tips break the 165 PSU halocline -> SHOCK OF ITS LIFE!
        if (pred.tentacleReachPx >= 40 && pred.depthM >= ep.haloclineDepthM - 5.4) {
          pred.hasDipped = true;
          pred.phase = 'shocked';
          pred.phaseTimer = 0;
          pred.shockFlash = 1.0;
          pred.inkPuffAlpha = 0.95;
          pred.inkPuffX = pred.x - 10;
          pred.inkPuffDepthM = ep.haloclineDepthM - 3.0;
          ep.waveDisturbance = Math.min(1.35, ep.waveDisturbance + 0.56);
          predatorShockEvent = 'squid';
        }
      } else if (pred.phase === 'shocked') {
        // Snap tentacles back + chromatophore strobe before rocketing away
        pred.tentacleReachPx = Math.max(0, pred.tentacleReachPx - stepDt * 120);
        pred.vx = 45;
        pred.vDepth = -5.5;
        pred.x += pred.vx * stepDt;
        pred.depthM += pred.vDepth * stepDt;
        pred.headingRad = Math.atan2(pred.vDepth * 4.0, pred.vx);
        if (pred.phaseTimer >= 0.45) {
          pred.phase = 'fleeing';
          pred.phaseTimer = 0;
        }
      } else {
        // Jet-propulsion escape diagonally upward!
        pred.tentacleReachPx = 0;
        pred.vx = 135;
        pred.vDepth = -6.8;
        pred.x += pred.vx * stepDt;
        pred.depthM += pred.vDepth * stepDt;
        pred.headingRad = Math.atan2(pred.vDepth * 3.5, pred.vx);
      }

      if (Math.abs(pred.x) > 480 || pred.depthM < ep.haloclineDepthM - 36) {
        pred.active = false;
      }
    }
  }

  return { chapterChanged, chapter, bounceEvent, eelPlungeEvent, eelRecoilEvent, predatorShockEvent };
}
