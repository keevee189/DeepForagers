import { smoothRange, lerpNum } from './shared.js';
import { storyClockDuration, getEpisodeStoryTime } from './storyClock.js';
import type { IguanaColdDiveState } from '../types.js';

// ---------------------------------------------------------------------------
// Episode 12: Galápagos Marine Iguana — "The Sun-Powered Cold-Current Diver"
// ---------------------------------------------------------------------------

/** Close-up zoom for the split-waterline scene (px per real metre). */
export const IGUANA_SCENE_PX_PER_M = 56;
/** Cromwell Current upwelling temperature off western Fernandina in the cool season (°C). */
export const IGUANA_WATER_TEMP_C = 17;
/** Core temperature at which the iguana turns for shore ("too cold = too slow"). */
export const IGUANA_TURN_BACK_TEMP_C = 27;
/** Sun-warmed lava air temperature used for the surroundings readout on land (°C). */
export const IGUANA_LAVA_AIR_TEMP_C = 31;
/** Time the iguana's body centre crosses the waterline on the plunge, and when it hauls back out (s). */
export const IGUANA_ENTER_WATER_SEC = 24.6;
export const IGUANA_EXIT_WATER_SEC = 75;
/** Newtonian rate constants (1/s, time-compressed): basking, cooling in water, re-warming in the sun. */
export const IGUANA_BASK_RATE = 0.14;
export const IGUANA_COOL_RATE = 0.016;
export const IGUANA_WARM_RATE = 0.056;

/**
 * Shoreline profile across the scene: `[fraction of scene width, ground depth in m]` (negative = lava above water).
 * Black lava shelf on the left (clear of the mission HUD panel), the surf line at ≈45%, then a rocky slope down to the
 * algae garden at ≈4 m.
 */
export const IGUANA_SHORE_PROFILE: readonly (readonly [number, number])[] = [
  [0, -1.0],
  [0.15, -1.1],
  [0.3, -0.95],
  [0.38, -0.7],
  [0.44, -0.25],
  [0.48, 0.6],
  [0.53, 1.6],
  [0.6, 2.8],
  [0.67, 3.8],
  [0.76, 4.2],
  [0.86, 4.9],
  [1.0, 5.6],
];
/** Fraction of the scene width where the lava meets the sea surface. */
export const IGUANA_SHORE_XF = 0.4518;
/** Fraction of the scene width where the iguana grips the rock to graze. */
export const IGUANA_GRAZE_XF = 0.7;

/** Ground depth (m, negative = above water) at fraction `xf` of the scene width. */
export function computeIguanaGroundDepthM(xf: number): number {
  const p = IGUANA_SHORE_PROFILE;
  const x = Math.max(0, Math.min(1, xf));
  for (let i = 1; i < p.length; i++) {
    const [x1, d1] = p[i]!;
    if (x <= x1) {
      const [x0, d0] = p[i - 1]!;
      return lerpNum(d0, d1, (x - x0) / (x1 - x0));
    }
  }
  return p[p.length - 1]![1];
}

/**
 * Piecewise Newtonian body temperature (°C) at `elapsed` seconds:
 *   - Bask on lava:  T = 37 − 9·e^(−k_b·t)                       (≈28 → 36.7°C)
 *   - In the water:  T = T_w + (T_in − T_w)·e^(−k_c·(t − t_in))   (cools toward 17°C; ≈27°C at the turn-back)
 *   - Warm-up:       T = 38 − (38 − T_out)·e^(−k_h·(t − t_out))   (k_h ≈ 3.5 k_c → about 2× faster on average)
 */
export function computeIguanaBodyTempC(elapsed: number): number {
  const t = Math.max(0, elapsed);
  const bask = (s: number): number => 37 - 9 * Math.exp(-IGUANA_BASK_RATE * s);
  const tIn = bask(IGUANA_ENTER_WATER_SEC);
  const cool = (s: number): number =>
    IGUANA_WATER_TEMP_C + (tIn - IGUANA_WATER_TEMP_C) * Math.exp(-IGUANA_COOL_RATE * (s - IGUANA_ENTER_WATER_SEC));
  if (t < IGUANA_ENTER_WATER_SEC) return bask(t);
  if (t < IGUANA_EXIT_WATER_SEC) return cool(t);
  const tOut = cool(IGUANA_EXIT_WATER_SEC);
  return 38 - (38 - tOut) * Math.exp(-IGUANA_WARM_RATE * (t - IGUANA_EXIT_WATER_SEC));
}

/** Illustrative heart rate (bpm): rises with body temperature and roughly halves underwater (bradycardia). */
export function computeIguanaHeartBpm(bodyTempC: number, submerged: boolean): number {
  return Math.round((10 + bodyTempC * 1.2) * (submerged ? 0.5 : 1));
}

/** Expresses the iguana's heart rate in plain words (the bpm values are illustrative only). */
export function iguanaHeartWords(submerged: boolean): 'slow' | 'normal' {
  return submerged ? 'slow' : 'normal';
}

/** Expresses the iguana's nasal salt gland state in plain words. */
export function iguanaSaltGlandWords(saltGland: number, sneezeAgeSec: number): 'filling' | 'full' | 'empty' {
  if (sneezeAgeSec >= 0) return 'empty';
  return saltGland >= 0.9 ? 'full' : 'filling';
}

export interface IguanaPathSample {
  /** Body centre (scene px, real metres). */
  x: number;
  depthM: number;
  pose: 'bask' | 'walk' | 'swim' | 'grip';
  /** Direction of travel used for the heading (+1 right, −1 left). */
  dir: 1 | -1;
}

function quadBezier(
  p0: { x: number; d: number },
  p1: { x: number; d: number },
  p2: { x: number; d: number },
  u: number
): { x: number; d: number } {
  const m = 1 - u;
  return { x: m * m * p0.x + 2 * m * u * p1.x + u * u * p2.x, d: m * m * p0.d + 2 * m * u * p1.d + u * u * p2.d };
}

/** Sideways surge sway (px) while gripping the rock (40–68.5 s). */
export function computeIguanaSurgeSwayPx(elapsed: number, sceneWidthPx: number): number {
  const t = elapsed;
  if (t < 40 || t > 68.5) return 0;
  return Math.sin((t - 40) * 0.9) * 0.006 * sceneWidthPx * smoothRange(40, 44, t);
}

/**
 * Parametric path of the iguana's body centre (no surge sway):
 * bask (0–17 s) → walk to the surf (17–23.5) → plunge (23.5–26.5) → swim down (26.5–40) → grip & graze (40–68)
 * → swim back (68–75) → climb out (75–80) → bask & sneeze (80–96).
 */
export function evaluateIguanaPath(elapsed: number, sceneWidthPx: number, bodyLengthPx: number): IguanaPathSample {
  const t = elapsed;
  const W = sceneWidthPx;
  const pxm = IGUANA_SCENE_PX_PER_M;
  // Lift the body centre off the ground along the surface normal so it rides on steep rock instead of sinking in
  const stand = (xf: number, lift: number): number => {
    const slope = ((computeIguanaGroundDepthM(xf + 0.01) - computeIguanaGroundDepthM(xf - 0.01)) * pxm) / (0.02 * W);
    return computeIguanaGroundDepthM(xf) - (lift * bodyLengthPx * Math.sqrt(1 + slope * slope)) / pxm;
  };
  if (t < 17) return { x: 0.3 * W, depthM: stand(0.3, 0.095), pose: 'bask', dir: 1 };
  if (t < 23.5) {
    const xf = lerpNum(0.3, 0.435, smoothRange(17, 23.5, t));
    return { x: xf * W, depthM: stand(xf, lerpNum(0.095, 0.105, smoothRange(17, 18, t))), pose: 'walk', dir: 1 };
  }
  if (t < 26.5) {
    const p = quadBezier(
      { x: 0.435 * W, d: stand(0.435, 0.105) },
      { x: 0.475 * W, d: -0.3 },
      { x: 0.505 * W, d: 0.7 },
      (t - 23.5) / 3
    );
    return { x: p.x, depthM: p.d, pose: 'swim', dir: 1 };
  }
  if (t < 40) {
    const p = quadBezier(
      { x: 0.505 * W, d: 0.7 },
      { x: 0.6 * W, d: 1.8 },
      { x: IGUANA_GRAZE_XF * W, d: stand(IGUANA_GRAZE_XF, 0.1) },
      smoothRange(26.5, 40, t)
    );
    return { x: p.x, depthM: p.d, pose: 'swim', dir: 1 };
  }
  if (t < 68) return { x: IGUANA_GRAZE_XF * W, depthM: stand(IGUANA_GRAZE_XF, 0.1), pose: 'grip', dir: 1 };
  if (t < 75) {
    const p = quadBezier(
      { x: IGUANA_GRAZE_XF * W + computeIguanaSurgeSwayPx(68, W), d: stand(IGUANA_GRAZE_XF, 0.1) },
      { x: 0.6 * W, d: 2.2 },
      { x: 0.49 * W, d: stand(0.49, 0.105) },
      smoothRange(68, 75, t)
    );
    return { x: p.x, depthM: p.d, pose: 'swim', dir: -1 };
  }
  if (t < 80) {
    const xf = lerpNum(0.49, 0.33, smoothRange(75, 80, t));
    return { x: xf * W, depthM: stand(xf, 0.105), pose: 'walk', dir: -1 };
  }
  return { x: 0.33 * W, depthM: stand(0.33, lerpNum(0.105, 0.095, smoothRange(80, 81.5, t))), pose: 'bask', dir: 1 };
}

/**
 * Full pose at `elapsed`: body heading blends the ground slope (when slow) with the direction of travel
 * (when swimming), and the facing scale squashes through zero for the two turn-arounds (68 s and 80 s).
 */
/** Iguana storyboard length (s); the real episode is longer (see EPISODE_STORY_CLOCKS). */
export const IGUANA_STORY_DURATION_SEC = 96;

export function evaluateIguanaPose(
  elapsed: number,
  sceneWidthPx: number,
  bodyLengthPx: number,
  duration = 96
): IguanaPathSample & { pitchRad: number; dirScale: number } {
  const W = sceneWidthPx;
  const pxm = IGUANA_SCENE_PX_PER_M;
  const p = evaluateIguanaPath(elapsed, W, bodyLengthPx);
  const a0 = evaluateIguanaPath(Math.max(0, elapsed - 0.08), W, bodyLengthPx);
  const a1 = evaluateIguanaPath(Math.min(duration - 0.001, elapsed + 0.08), W, bodyLengthPx);
  const vx = (a1.x - a0.x) / 0.16;
  const vy = ((a1.depthM - a0.depthM) * pxm) / 0.16;
  const speed = Math.hypot(vx, vy);
  const xf = p.x / W;
  const slope = ((computeIguanaGroundDepthM(xf + 0.01) - computeIguanaGroundDepthM(xf - 0.01)) * pxm) / (0.02 * W);
  const slopeA = Math.atan(slope);
  const velA = Math.atan2(p.dir * vy, p.dir * vx);
  let w = Math.max(0, Math.min(1, speed / (0.05 * W)));
  if (p.pose === 'swim') w = Math.max(w, 0.85);
  let da = velA - slopeA;
  while (da > Math.PI) da -= Math.PI * 2;
  while (da < -Math.PI) da += Math.PI * 2;
  let pitchRad = Math.max(-1.1, Math.min(1.1, slopeA + da * w));
  const t = elapsed;
  // Ease the heading through the 68 s turn-around so the body pivots instead of snapping
  if (t >= 68 && t < 68.8) {
    const gripPitch = evaluateIguanaPose(67.999, W, bodyLengthPx, duration).pitchRad;
    pitchRad = lerpNum(gripPitch, pitchRad, smoothRange(68, 68.8, t));
  }
  const dirScale =
    t < 68 ? 1 : t < 68.8 ? lerpNum(1, -1, smoothRange(68, 68.8, t)) : t < 80 ? -1 : lerpNum(-1, 1, smoothRange(80, 80.9, t));
  return { ...p, x: p.x + computeIguanaSurgeSwayPx(t, W), pitchRad, dirScale };
}

/** Maps an iguana body-local point (body-length units, facing +x, +y down) to scene `{x, depthM}`. */
export function iguanaLocalToScene(
  ep: Pick<IguanaColdDiveState, 'iguanaX' | 'iguanaDepthM' | 'pitchRad' | 'dirScale' | 'bodyLengthPx' | 'scenePxPerM'>,
  lx: number,
  ly: number
): { x: number; depthM: number } {
  const L = ep.bodyLengthPx;
  const x = ep.dirScale * lx * L;
  const y = ly * L;
  const c = Math.cos(ep.pitchRad);
  const s = Math.sin(ep.pitchRad);
  return { x: ep.iguanaX + x * c - y * s, depthM: ep.iguanaDepthM + (x * s + y * c) / ep.scenePxPerM };
}

/**
 * Converts a real depth in the close-up scene into the "world depth" used by the global camera
 * (`depthToScreenY` at `pxPerMeter`), so spotlights and click targets line up with the zoomed drawing
 * while the camera sits at the surface (`cameraDepth = 0`).
 */
export function iguanaSceneDepthToWorld(depthM: number, pxPerMeter = 4.5, scenePxPerM = IGUANA_SCENE_PX_PER_M): number {
  return (depthM * scenePxPerM) / pxPerMeter;
}

export function computeIguanaBodyLengthPx(sceneWidthPx: number): number {
  return Math.round(Math.max(96, Math.min(200, sceneWidthPx * 0.2)));
}

/**
 * Initializes Episode 12 at Punta Espinoza. The scene spans the viewport (`viewportWidth`, or `anchorX / 0.56`)
 * and the iguana is drawn ~2.5–3× life size so kids can read its claws, teeth and salt gland.
 */
export function createIguanaColdDiveState(anchorX: number, viewportWidth?: number): IguanaColdDiveState {
  // The scene spans the viewport; without an explicit width, recover it from the anchor (anchorX ≈ 0.56 W).
  const sceneWidthPx = Math.round(Math.max(320, viewportWidth ?? anchorX / 0.56));
  const bodyLengthPx = computeIguanaBodyLengthPx(sceneWidthPx);
  const state: IguanaColdDiveState = {
    kind: 'iguana_cold_dive',
    elapsed: 0,
    duration: storyClockDuration('iguana_cold_dive', 96),
    storyTimeSec: 0,
    chapter: 0,
    completed: false,
    anchorX,
    lastChapterAnnounced: -1,
    sceneWidthPx,
    scenePxPerM: IGUANA_SCENE_PX_PER_M,
    bodyLengthPx,
    waterTempC: IGUANA_WATER_TEMP_C,
    turnBackTempC: IGUANA_TURN_BACK_TEMP_C,
    bodyTempC: 28,
    heartBpm: 44,
    submerged: false,
    warming: false,
    iguanaX: 0,
    iguanaDepthM: 0,
    pitchRad: 0,
    dirScale: 1,
    pose: 'bask',
    headTilt: 0,
    jawOpen: 0,
    grazeProgress: 0,
    saltGland: 0.12,
    saltCrust: 0.25,
    sneezeAgeSec: -1,
    pressureAtm: 1,
    localTempC: IGUANA_LAVA_AIR_TEMP_C,
    headX: 0,
    headDepthM: 0,
    clawX: 0,
    clawDepthM: 0,
    algaeX: 0,
    algaeDepthM: 0,
    heartBeatPhase: 0,
    splashTriggered: false,
    turnBackTriggered: false,
    hauledOutTriggered: false,
    sneezeTriggered: false,
    phaseLabel: 'Charging Up on Black Lava',
  };
  stepIguanaColdDiveEpisode(state, 0);
  return state;
}

/**
 * Advances Episode 12 across its 4 chapters. Every value is a pure function of `elapsed`:
 *   - Ch 1 (0–24 s): bask 28 → 36.7°C, walk to the surf, slide in
 *   - Ch 2 (24–48 s): splash (~24.6 s), legs tucked, tail sculls down to the algae at ~4 m; heart slows; grips at 40 s
 *   - Ch 3 (48–72 s): graze 47–67 s while cooling to the 27°C turn-back line (~66 s, "Brrr" cue); lets go at 68 s
 *   - Ch 4 (72–96 s): swim back, haul out (~75 s), warm ~2× faster, salt sneeze at ~87.7 s, salt crust grows
 */
export function stepIguanaColdDiveEpisode(
  ep: IguanaColdDiveState,
  dt: number
): {
  chapterChanged: boolean;
  chapter: 0 | 1 | 2 | 3;
  splashEvent: boolean;
  turnBackEvent: boolean;
  hauledOutEvent: boolean;
  sneezeEvent: boolean;
  heartbeatEvent: boolean;
  completed: boolean;
} {
  const prevChapter = ep.chapter;
  const safeDt = Math.max(0, dt);
  ep.elapsed = Math.min(ep.duration, ep.elapsed + safeDt);
  // Beats below are on the storyboard clock (stretched to fit the narration; see EPISODE_STORY_CLOCKS)
  const t = getEpisodeStoryTime(ep);
  ep.storyTimeSec = t;

  const newChapter: 0 | 1 | 2 | 3 = t < 24 ? 0 : t < 48 ? 1 : t < 72 ? 2 : 3;
  ep.chapter = newChapter;
  const chapterChanged = newChapter !== prevChapter;
  if (ep.elapsed >= ep.duration - 1e-6) {
    ep.elapsed = ep.duration;
    ep.completed = true;
  }

  const pose = evaluateIguanaPose(t, ep.sceneWidthPx, ep.bodyLengthPx, IGUANA_STORY_DURATION_SEC);
  ep.iguanaX = pose.x;
  ep.iguanaDepthM = pose.depthM;
  ep.pitchRad = pose.pitchRad;
  ep.dirScale = pose.dirScale;
  ep.pose = pose.pose;

  ep.bodyTempC = Number(computeIguanaBodyTempC(t).toFixed(2));
  ep.submerged = ep.iguanaDepthM > 0;
  ep.warming = t >= IGUANA_EXIT_WATER_SEC;
  ep.heartBpm = computeIguanaHeartBpm(ep.bodyTempC, ep.submerged);
  ep.grazeProgress = smoothRange(47, 67, t);
  ep.saltGland = t < 87.8 ? 0.12 + 0.83 * smoothRange(47, 68, t) : 0.95 - 0.85 * smoothRange(87.8, 88.6, t);
  ep.saltCrust = 0.25 + 0.75 * smoothRange(88, 92, t);
  ep.sneezeAgeSec = t >= 87.7 ? t - 87.7 : -1;

  // Head: lifted while basking, bobbing down to crop algae, then the sneeze wind-up → snap → recover
  ep.headTilt = ep.pose === 'bask' ? -0.08 : 0;
  ep.jawOpen = 0;
  if (t > 47 && t < 67) {
    ep.headTilt = 0.18 + Math.sin(t * 4.2) * 0.12;
    ep.jawOpen = Math.max(0, Math.sin(t * 4.2)) * 0.25;
  }
  if (t > 86.6 && t < 88.8) {
    ep.headTilt =
      t < 87.6
        ? lerpNum(-0.08, -0.38, smoothRange(86.6, 87.6, t))
        : t < 87.85
          ? lerpNum(-0.38, 0.16, smoothRange(87.6, 87.85, t))
          : lerpNum(0.16, -0.08, smoothRange(87.85, 88.8, t));
    ep.jawOpen = t > 87.6 && t < 88.2 ? 0.1 : 0;
  }

  ep.pressureAtm = Number((1 + Math.max(0, ep.iguanaDepthM) / 10).toFixed(2));
  ep.localTempC = ep.submerged ? ep.waterTempC : IGUANA_LAVA_AIR_TEMP_C;

  const head = iguanaLocalToScene(ep, 0.29, -0.02);
  const claw = iguanaLocalToScene(ep, 0.19, 0.11);
  ep.headX = head.x;
  ep.headDepthM = head.depthM;
  ep.clawX = claw.x;
  ep.clawDepthM = claw.depthM;
  ep.algaeX = 0.76 * ep.sceneWidthPx;
  ep.algaeDepthM = computeIguanaGroundDepthM(0.76) - 0.45;

  if (t < 17) ep.phaseLabel = 'Charging Up on Black Lava';
  else if (t < 23.5) ep.phaseLabel = 'Walking to the Surf';
  else if (t < 40) ep.phaseLabel = 'Plunging into the Cold Current';
  else if (t < 47) ep.phaseLabel = 'Claws Hooked on the Rock';
  else if (t < 66) ep.phaseLabel = 'Grazing Red Algae';
  else if (t < 68) ep.phaseLabel = 'Too Cold! Time to Go';
  else if (t < 75) ep.phaseLabel = 'Racing Back to Shore';
  else if (t < 86.5) ep.phaseLabel = 'Warming Up 2× Faster';
  else if (t < 89.5) ep.phaseLabel = 'ACHOO! Salt Sneeze';
  else ep.phaseLabel = 'Wearing the Salt Wig';

  const prevBeats = Math.floor(ep.heartBeatPhase);
  ep.heartBeatPhase += (safeDt * ep.heartBpm) / 60;
  const heartbeatEvent = safeDt > 0 && Math.floor(ep.heartBeatPhase) > prevBeats;

  let splashEvent = false;
  let turnBackEvent = false;
  let hauledOutEvent = false;
  let sneezeEvent = false;
  if (!ep.splashTriggered && t >= IGUANA_ENTER_WATER_SEC) {
    ep.splashTriggered = true;
    splashEvent = true;
  }
  if (!ep.turnBackTriggered && t >= 66) {
    ep.turnBackTriggered = true;
    turnBackEvent = true;
  }
  if (!ep.hauledOutTriggered && t >= IGUANA_EXIT_WATER_SEC) {
    ep.hauledOutTriggered = true;
    hauledOutEvent = true;
  }
  if (!ep.sneezeTriggered && t >= 87.7) {
    ep.sneezeTriggered = true;
    sneezeEvent = true;
  }

  return {
    chapterChanged,
    chapter: newChapter,
    splashEvent,
    turnBackEvent,
    hauledOutEvent,
    sneezeEvent,
    heartbeatEvent,
    completed: ep.completed,
  };
}
