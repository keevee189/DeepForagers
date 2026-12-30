import { isLandscapePhone, landscapePhoneRightCardY, topRightOnUprightPhone, type HudRect } from '../render/hudLayout.js';
import type { DvmState } from '../types.js';

/** Fixed-size Tier 4 card for Vertical Migration (`Time`, `Belly glow`, phase name). */
export function dvmCardRect(w: number, h: number): HudRect {
  const cw = 152;
  const ch = 66;
  if (isLandscapePhone(w, h)) {
    return { x: w - cw - 14, y: landscapePhoneRightCardY(h, ch), w: cw, h: ch };
  }
  return topRightOnUprightPhone({ x: w - cw - 14, y: 264, w: cw, h: ch }, w, h);
}

export interface DvmPillarWhalePos {
  readonly dx: number;
  readonly depthM: number;
  readonly scale: number;
  readonly phase: number;
  readonly x: number;
  readonly y: number;
}

export interface DvmSleepingPredatorPositions {
  readonly leftFloeX: number;
  readonly leftFloeY: number;
  readonly rightFloeX: number;
  readonly rightFloeY: number;
  readonly pillarWhales: readonly [DvmPillarWhalePos, DvmPillarWhalePos];
  readonly orcaX: number;
  readonly orcaY: number;
  readonly targets: {
    readonly penguins: { readonly x: number; readonly y: number; readonly radiusPx: number };
    readonly leopard_seal: { readonly x: number; readonly y: number; readonly radiusPx: number };
    readonly sperm_whale_deep: { readonly x: number; readonly y: number; readonly radiusPx: number };
    readonly orca: { readonly x: number; readonly y: number; readonly radiusPx: number };
  };
}

/**
 * Shared screen-space positions for the sleeping surface/near-surface predators in Vertical Migration.
 * Used identically by `drawDvmSleepingPredators()` and the episode animal-name highlights.
 */
export function dvmSleepingPredatorPositions(
  anchorSx: number,
  depthToY: (depthM: number) => number,
  time: number
): DvmSleepingPredatorPositions {
  const surfaceY = depthToY(0);
  const leftFloeX = anchorSx - 270;
  const leftFloeY = surfaceY + Math.sin(time * 1.2) * 2.2;
  const rightFloeX = anchorSx + 265;
  const rightFloeY = surfaceY + Math.cos(time * 1.05) * 2.2;

  const pw0 = { dx: -168, depthM: 15, scale: 0.46, phase: 0.2 } as const;
  const pw1 = { dx: -74, depthM: 29, scale: 0.38, phase: 1.9 } as const;
  const whale0: DvmPillarWhalePos = {
    ...pw0,
    x: anchorSx + pw0.dx,
    y: depthToY(pw0.depthM) + Math.sin(time * 0.9 + pw0.phase) * 4,
  };
  const whale1: DvmPillarWhalePos = {
    ...pw1,
    x: anchorSx + pw1.dx,
    y: depthToY(pw1.depthM) + Math.sin(time * 0.9 + pw1.phase) * 4,
  };

  const orcaX = anchorSx + 128 + Math.sin(time * 0.22) * 18;
  const orcaY = depthToY(9.5) + Math.sin(time * 1.1) * 2.5;

  return {
    leftFloeX,
    leftFloeY,
    rightFloeX,
    rightFloeY,
    pillarWhales: [whale0, whale1],
    orcaX,
    orcaY,
    targets: {
      penguins: { x: leftFloeX - 7, y: leftFloeY - 18, radiusPx: 40 },
      leopard_seal: { x: rightFloeX + 2, y: rightFloeY - 11, radiusPx: 44 },
      sperm_whale_deep: { x: whale1.x, y: whale1.y, radiusPx: 44 },
      orca: { x: orcaX + 5, y: orcaY - 5, radiusPx: 46 },
    },
  };
}

/** Expresses the lanternfish ventral glow intensity in plain words instead of a faux-exact percentage. */
export function dvmBellyGlowLabel(counterIllumAlpha: number): 'Faint' | 'Brighter' | 'Bright' {
  if (counterIllumAlpha < 0.38) return 'Faint';
  if (counterIllumAlpha < 0.72) return 'Brighter';
  return 'Bright';
}

/** Splits `timeOfDayLabel` (e.g. `'Starlight Midnight (00:30)'`) into phase name and clock time. */
export function parseDvmTimeLabel(label: string): { name: string; clock: string } {
  const m = /^(.*?)\s*\(([^)]+)\)\s*$/.exec(label);
  return m ? { name: m[1]!.trim(), clock: m[2]!.trim() } : { name: label, clock: '' };
}

/**
 * Places the "Phantom Seafloor Echo" callout pill above the isolume while keeping clear
 * of the fixed top-right `dvmCardRect` when visible.
 */
export function dvmEchoCalloutPos(
  echoCenterX: number,
  isolumeY: number,
  halfBandPx: number,
  labelW: number,
  viewportWidth: number,
  viewportHeight: number,
  cardVisible: boolean
): { lx: number; ly: number } {
  let lx = Math.max(labelW * 0.5 + 14, Math.min(viewportWidth - labelW * 0.5 - 14, echoCenterX + 56));
  let ly = Math.max(80, isolumeY - halfBandPx - 68);
  if (cardVisible) {
    const card = dvmCardRect(viewportWidth, viewportHeight);
    const pad = 8;
    const halfH = 12;
    const overlaps =
      lx + labelW * 0.5 > card.x - pad &&
      lx - labelW * 0.5 < card.x + card.w + pad &&
      ly + halfH > card.y - pad &&
      ly - halfH < card.y + card.h + pad;
    if (overlaps) {
      const leftX = card.x - pad - labelW * 0.5;
      if (leftX - labelW * 0.5 >= 14) {
        lx = leftX;
      } else {
        ly = card.y + card.h + pad + halfH;
      }
    }
  }
  return { lx, ly };
}

/**
 * Computes the isolume comfort-light depth (m) tracked by the Deep Scattering Layer (DSL)
 * as a function of polar equinox solar elevation angle (`+6°` dusk/dawn to `-14°` starlight midnight).
 * Follows a smooth logistic phototaxis response between `~38 m` (midnight) and `~580 m` (day/dusk).
 */
export function computeIsolumeDepth(solarElevationDeg: number): number {
  const minDepth = 38;
  const maxDepth = 580;
  // Inflection around -3.5° (civil/nautical polar twilight) where surface visual risk collapses
  const logistic = 1 / (1 + Math.exp(-(solarElevationDeg + 3.5) * 0.42));
  return Number((minDepth + (maxDepth - minDepth) * logistic).toFixed(1));
}

/**
 * Computes downward-facing ventral photophore counter-illumination intensity (0..1)
 * for migrating lanternfish and glass squids matching downwelling twilight/starlight.
 */
export function computeDvmCounterIllumination(
  depthMeters: number,
  solarElevationDeg: number
): number {
  const depthFactor = Math.exp(-Math.max(0, depthMeters - 30) / 165);
  // Under bright sunlight (> 4°), bioluminescence cannot match skylight; under twilight/starlight (-14°..+1°), it peaks!
  const skyMatch =
    solarElevationDeg <= 0
      ? 0.85 + 0.13 * Math.min(1, Math.abs(solarElevationDeg) / 12)
      : Math.max(0.15, 0.85 - solarElevationDeg * 0.12);
  return Number(Math.max(0.08, Math.min(0.98, depthFactor * skyMatch)).toFixed(2));
}

/** Initializes a fresh 4-chapter Great Diel Vertical Migration episode (`0–580 m`). */
export function createDvmEpisodeState(anchorX: number): DvmState {
  const initialSolar = 6.0;
  const initialIsolume = computeIsolumeDepth(initialSolar);
  return {
    kind: 'dvm',
    elapsed: 0,
    duration: 100,
    chapter: 0,
    completed: false,
    anchorX,
    solarElevationDeg: initialSolar,
    twilightFactor: 0.15,
    isolumeDepthM: initialIsolume,
    layerThicknessM: 86,
    counterIllumAlpha: computeDvmCounterIllumination(initialIsolume, initialSolar),
    sonarEchoStrength: 0,
    sonarEchoWaveX: anchorX,
    sonarEchoCooldown: 2.2,
    predatorSleepFactor: 0,
    timeOfDayLabel: 'Polar Dusk (20:30)',
    localTempC: 0.4,
    lastChapterAnnounced: -1,
  };
}

/**
 * Advances the Great Diel Vertical Migration episode by `dt` seconds across:
 * Ch 0 (`0–22 s` Polar Dusk), Ch 1 (`22–50 s` The Rising Wave),
 * Ch 2 (`50–78 s` Phantom Seafloor), and Ch 3 (`78–100 s` Pre-Dawn Retreat).
 */
export function stepDvmEpisode(
  ep: DvmState,
  dt: number
): { chapterChanged: boolean; sonarEchoTriggered: boolean; justCompleted: boolean } {
  if (ep.completed) {
    return { chapterChanged: false, sonarEchoTriggered: false, justCompleted: false };
  }

  const prevChapter = ep.chapter;
  const safeDt = Math.max(0, dt);
  ep.elapsed = Math.min(ep.duration, ep.elapsed + safeDt);
  const t = ep.elapsed;
  let sonarEchoTriggered = false;

  // Decay active sonar backscatter ripple smoothly
  ep.sonarEchoStrength = Math.max(0, ep.sonarEchoStrength - safeDt * 0.48);

  if (t < 22) {
    const f = t / 22;
    ep.chapter = 0;
    ep.solarElevationDeg = Number((6.0 - f * 8.2).toFixed(2)); // +6° -> -2.2°
    ep.twilightFactor = Number((0.15 + f * 0.35).toFixed(2));
    ep.predatorSleepFactor = Number((Math.max(0, (f - 0.35) / 0.65) * 0.5).toFixed(2));
    ep.timeOfDayLabel = f < 0.5 ? 'Polar Dusk (20:30)' : 'Civil Twilight (21:15)';
  } else if (t < 50) {
    const f = (t - 22) / 28;
    ep.chapter = 1;
    ep.solarElevationDeg = Number((-2.2 - f * 10.6).toFixed(2)); // -2.2° -> -12.8°
    ep.twilightFactor = Number((0.5 + f * 0.46).toFixed(2));
    ep.predatorSleepFactor = Number((0.5 + f * 0.5).toFixed(2)); // 0.5 -> 1.0 (full ZZZ!)
    ep.timeOfDayLabel = f < 0.5 ? 'Rising Wave (22:10)' : 'Nautical Night (23:15)';
  } else if (t < 78) {
    const f = (t - 50) / 28;
    ep.chapter = 2;
    // Starlight midnight trough around -14°
    ep.solarElevationDeg = Number((-12.8 - Math.sin(f * Math.PI) * 1.4).toFixed(2));
    ep.twilightFactor = 0.98;
    ep.predatorSleepFactor = 1.0;
    ep.timeOfDayLabel = f < 0.5 ? 'Starlight Midnight (00:30)' : 'Phantom Seafloor (02:00)';

    ep.sonarEchoCooldown -= safeDt;
    if (ep.sonarEchoCooldown <= 0) {
      ep.sonarEchoCooldown = 5.4;
      ep.sonarEchoStrength = 1.0;
      ep.sonarEchoWaveX = ep.anchorX + Math.sin(t * 0.7) * 90;
      sonarEchoTriggered = true;
    }
  } else {
    const f = Math.min(1, (t - 78) / 22);
    ep.chapter = 3;
    ep.solarElevationDeg = Number((-12.8 + f * 18.0).toFixed(2)); // -12.8° -> +5.2°
    ep.twilightFactor = Number(Math.max(0.14, 0.98 - f * 0.84).toFixed(2));
    // Predators wake up early in Pre-Dawn Retreat, triggering the living wave's rapid plunge!
    ep.predatorSleepFactor = Number(Math.max(0, 1.0 - f * 2.2).toFixed(2));
    ep.timeOfDayLabel = f < 0.5 ? 'Pre-Dawn Glow (04:15)' : 'Polar Dawn (05:30)';
    if (ep.elapsed >= ep.duration) {
      ep.completed = true;
    }
  }

  ep.isolumeDepthM = computeIsolumeDepth(ep.solarElevationDeg);
  ep.layerThicknessM = Number((54 + (ep.isolumeDepthM / 580) * 34).toFixed(1));
  ep.counterIllumAlpha = computeDvmCounterIllumination(ep.isolumeDepthM, ep.solarElevationDeg);
  // Cold polar surface (-1.6°C) to slightly warmer Circumpolar Deep Water (+0.5°C) at 580 m
  ep.localTempC = Number((-1.6 + (ep.isolumeDepthM / 580) * 2.1).toFixed(1));

  return {
    chapterChanged: ep.chapter !== prevChapter,
    sonarEchoTriggered,
    justCompleted: ep.completed,
  };
}
