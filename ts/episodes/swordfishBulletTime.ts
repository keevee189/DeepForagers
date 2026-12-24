import { smoothRange, lerpNum } from './shared.js';
import { episodeStoryTime, episodeElapsedForStory, EPISODE_STORY_CLOCKS, getEpisodeStoryTime } from './storyClock.js';
import type { SwordfishBulletTimeState, SwordfishSquidSample } from '../types.js';

// ---------------------------------------------------------------------------
// Episode 13: Swordfish — "Bullet-Time at Midnight"
// ---------------------------------------------------------------------------

/** Close-up zoom for the vertical tracking scene (px per real metre). */
export const SWORDFISH_SCENE_PX_PER_M = 18;
/** Daytime hunting depth in the Straits of Florida (m). */
export const SWORDFISH_HUNT_DEPTH_M = 500;
/** Story beats (s): cold-eye what-if, warm-eye bullet-time, burst attack, slash contact, gulp. */
export const SWORDFISH_COLD_EYE_SEC = 48;
export const SWORDFISH_BULLET_SEC = 58;
export const SWORDFISH_STRIKE_SEC = 72;
export const SWORDFISH_HIT_SEC = 75.55;
export const SWORDFISH_GULP_SEC = 79.5;

/** Swordfish chapter knots (real / story), kept as named exports for its tests. */
export const SWORDFISH_CHAPTER_ELAPSED_SEC: readonly number[] = EPISODE_STORY_CLOCKS.swordfish_bullet_time!.elapsedKnots;
export const SWORDFISH_CHAPTER_STORY_SEC: readonly number[] = EPISODE_STORY_CLOCKS.swordfish_bullet_time!.storyKnots;
export const SWORDFISH_DURATION_SEC = 108;
export const SWORDFISH_STORY_DURATION_SEC = 98;

/** Real elapsed seconds → Swordfish story-clock seconds. */
export function computeSwordfishStoryTime(elapsed: number): number {
  return episodeStoryTime(EPISODE_STORY_CLOCKS.swordfish_bullet_time!, elapsed);
}

/** Inverse of `computeSwordfishStoryTime`. */
export function swordfishStoryToElapsed(storySec: number): number {
  return episodeElapsedForStory(EPISODE_STORY_CLOCKS.swordfish_bullet_time!, storySec);
}

/** Playback rate of the bullet-time slow motion (scene seconds per real second). */
export const SWORDFISH_BULLET_RATE = 0.3;
/** Illustrative motion "snapshots per second" for a ~9°C eye; warming adds up to ~10×. */
export const SWORDFISH_COLD_SNAPSHOTS_PER_SEC = 4;
export const SWORDFISH_SQUID_COUNT = 14;
/** Squid stunned by the slash (index 0 is the target the swordfish swallows). */
export const SWORDFISH_STUNNED_SQUID: ReadonlySet<number> = new Set([0, 2, 5]);

/**
 * Elapsed → scene time. Bullet-time is a fixed mapping, not a changed clock, so the chapter jumper,
 * pause and 2× speed stay exact: scene time runs at 0.3× between 58 s and 72 s.
 */
export function computeSwordfishSceneTime(elapsed: number): number {
  const t = Math.max(0, elapsed);
  if (t < SWORDFISH_BULLET_SEC) return t;
  if (t < SWORDFISH_STRIKE_SEC) return SWORDFISH_BULLET_SEC + SWORDFISH_BULLET_RATE * (t - SWORDFISH_BULLET_SEC);
  return SWORDFISH_BULLET_SEC + SWORDFISH_BULLET_RATE * (SWORDFISH_STRIKE_SEC - SWORDFISH_BULLET_SEC) + (t - SWORDFISH_STRIKE_SEC);
}

export function computeSwordfishVisionMode(elapsed: number): 'normal' | 'cold_eye' | 'bullet_time' {
  if (elapsed >= SWORDFISH_COLD_EYE_SEC && elapsed < SWORDFISH_BULLET_SEC) return 'cold_eye';
  if (elapsed >= SWORDFISH_BULLET_SEC && elapsed < SWORDFISH_STRIKE_SEC) return 'bullet_time';
  return 'normal';
}

/** Swordfish depth (m) before bobbing: cruise at 3 m, dive 3 → 500 m over 3–22 s, then hunt at 500 m. */
export function computeSwordfishDiveDepthM(elapsed: number): number {
  if (elapsed < 3) return 3;
  if (elapsed < 22) return 3 + (SWORDFISH_HUNT_DEPTH_M - 3) * smoothRange(3, 22, elapsed);
  return SWORDFISH_HUNT_DEPTH_M;
}

/** Straits of Florida water temperature (°C): ~28°C at the surface, ~9°C at 500 m. */
export function computeSwordfishWaterTempC(depthM: number): number {
  return 9 + 19 * Math.exp(-Math.max(0, depthM) / 120);
}

/** Eye/brain temperature (°C): the heater adds +2°C near the surface, rising to ~+12°C in cold water. */
export function computeSwordfishEyeTempC(depthM: number): number {
  const d = Math.max(0, depthM);
  return computeSwordfishWaterTempC(d) + 2 + 10 * (1 - Math.exp(-d / 150));
}

/** Body temperature (°C): follows the water with a ~6 s on-screen lag (only the eye and brain are heated). */
export function computeSwordfishBodyTempC(elapsed: number): number {
  return computeSwordfishWaterTempC(computeSwordfishDiveDepthM(Math.max(0, elapsed - 6)));
}

/** Illustrative motion snapshots per second: ~4 for a 9°C eye, ×10 per +11.8°C, capped at ~40. */
export function computeSwordfishSnapshotsPerSec(eyeTempC: number): number {
  return Math.min(40, SWORDFISH_COLD_SNAPSHOTS_PER_SEC * Math.pow(10, (eyeTempC - 9.3) / 11.8));
}

/** Sideways head swing (rad) of the slash: wind-up (75.0 s) → swing through the school → recover (76.6 s). */
export function computeSwordfishBladeYaw(elapsed: number): number {
  const t = elapsed;
  if (t < 75.0 || t > 76.6) return 0;
  if (t < 75.35) return lerpNum(0, -0.9, smoothRange(75.0, 75.35, t));
  if (t < 75.75) return lerpNum(-0.9, 1.0, smoothRange(75.35, 75.75, t));
  return lerpNum(1.0, 0, smoothRange(75.75, 76.6, t));
}

/** Scene layout shared by the model, renderer and hit-testing. */
export interface SwordfishLayout {
  sceneWidthPx: number;
  bodyLengthPx: number;
  scenePxPerM: number;
}

function sfHash(i: number, k: number): number {
  const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return v - Math.floor(v);
}

const SF_FRONT_HOMES: readonly (readonly [number, number])[] = [
  [-0.075, 0],
  [-0.02, -4.8],
  [-0.045, 3.7],
  [0.03, 1.8],
  [0, -2.2],
  [-0.06, -1.8],
];
/** School member homes: x offset (fraction of scene width from the school centre) and depth offset (m). */
const SF_SQUID_HOMES = Array.from({ length: SWORDFISH_SQUID_COUNT }, (_, i) => ({
  hx: i < SF_FRONT_HOMES.length ? SF_FRONT_HOMES[i]![0] : -0.01 + sfHash(i, 10) * 0.1,
  dyM: i < SF_FRONT_HOMES.length ? SF_FRONT_HOMES[i]![1] : (sfHash(i, 11) - 0.5) * 13,
  period: 1.15 + sfHash(i, 12) * 0.55,
  ph: sfHash(i, 13) * 3,
  size: 0.85 + sfHash(i, 14) * 0.35,
}));

export function computeSwordfishSchoolX(layout: SwordfishLayout): number {
  // Keeps the school clear of the temperature panel on the right edge
  return layout.sceneWidthPx * (layout.sceneWidthPx < 640 ? 0.7 : 0.62);
}

/** Free-swimming squid position (jet burst, then hover) before the strike; `sceneSec` is warped scene time. */
function sfSquidFree(i: number, sceneSec: number, layout: SwordfishLayout): { x: number; depthM: number; angleRad: number; jet: number } {
  const q = SF_SQUID_HOMES[i]!;
  const pxm = layout.scenePxPerM;
  const hx = computeSwordfishSchoolX(layout) + q.hx * layout.sceneWidthPx;
  const hd = SWORDFISH_HUNT_DEPTH_M + q.dyM;
  const phase = (sceneSec + q.ph) / q.period;
  const k = Math.floor(phase);
  const u = phase - k;
  const tgt = (kk: number) => ({ x: hx + (sfHash(i, kk * 3 + 100) - 0.5) * 90, d: hd + ((sfHash(i, kk * 3 + 101) - 0.5) * 60) / pxm });
  const a = tgt(k - 1);
  const b = tgt(k);
  const e = 1 - Math.pow(1 - Math.min(1, u / 0.2), 3);
  return {
    x: lerpNum(a.x, b.x, e),
    depthM: lerpNum(a.d, b.d, e),
    // Squid jet mantle-first: the body points along the direction of travel
    angleRad: Math.atan2((b.d - a.d) * pxm, b.x - a.x),
    jet: u < 0.2 ? 1 - u / 0.2 : 0,
  };
}

/** Position of a stunned squid after the slash: frozen at contact, then tumbling and sinking slowly. */
function sfSquidStunned(i: number, elapsed: number, layout: SwordfishLayout): { x: number; depthM: number; angleRad: number; jet: number } {
  const p = sfSquidFree(i, computeSwordfishSceneTime(SWORDFISH_HIT_SEC), layout);
  const tau = Math.max(0, elapsed - SWORDFISH_HIT_SEC);
  return { x: p.x + 10 * tau, depthM: p.depthM + (28 * tau) / layout.scenePxPerM, angleRad: p.angleRad + tau * 2.2 * (i % 2 ? 1 : -1), jet: 0 };
}

interface SwordfishPathSample {
  x: number;
  depthM: number;
}

/** Key x positions (scene px) for the stalk, burst and slash, derived from the target squid's home. */
function sfKeyX(layout: SwordfishLayout): { x0: number; xb: number; xc: number } {
  const W = layout.sceneWidthPx;
  const L = layout.bodyLengthPx;
  const x0 = Math.max(W * (W < 640 ? 0.22 : 0.27), 0.53 * L);
  const sq0x = computeSwordfishSchoolX(layout) + SF_SQUID_HOMES[0]!.hx * W;
  return { x0, xb: Math.max(x0, sq0x - 0.68 * L), xc: Math.max(x0, sq0x - 0.47 * L) };
}

/**
 * Parametric path of the swordfish body centre: dive (3–22 s) → cruise in the dark (22–48) → stalk (48–72)
 * → burst (72–75.2) → slash (75.2–76.6) → glide to the stunned target and swallow (76.6–79.5) → cruise on.
 */
function sfFishBase(elapsed: number, layout: SwordfishLayout): SwordfishPathSample {
  const t = elapsed;
  const L = layout.bodyLengthPx;
  const W = layout.sceneWidthPx;
  const pxm = layout.scenePxPerM;
  const K = sfKeyX(layout);
  const bobM = (Math.sin(computeSwordfishSceneTime(t) * 0.8) * 4) / pxm;
  const H = SWORDFISH_HUNT_DEPTH_M;
  if (t < 48) return { x: K.x0 + (t > 24 ? (t - 24) * 0.6 : 0), depthM: computeSwordfishDiveDepthM(t) + (t > 22 ? bobM * smoothRange(22, 24, t) : 0) };
  const x48 = K.x0 + 24 * 0.6;
  if (t < SWORDFISH_STRIKE_SEC) return { x: lerpNum(x48, Math.max(x48, K.xb), smoothRange(48, SWORDFISH_STRIKE_SEC, t)), depthM: H + bobM };
  const xb = Math.max(x48, K.xb);
  const xc = Math.max(xb, K.xc);
  const bobEnd = (Math.sin(computeSwordfishSceneTime(SWORDFISH_STRIKE_SEC) * 0.8) * 4) / pxm;
  if (t < 75.2) return { x: lerpNum(xb, xc, Math.pow(smoothRange(SWORDFISH_STRIKE_SEC, 75.2, t), 1.6)), depthM: H + bobEnd * (1 - smoothRange(72, 73, t)) };
  if (t < 76.6) return { x: xc + 0.03 * L * smoothRange(75.2, 76.6, t), depthM: H };
  const q = sfSquidStunned(0, SWORDFISH_GULP_SEC, layout);
  const target = { x: q.x - 0.215 * L * Math.cos(0.22), d: q.depthM - (0.215 * L * Math.sin(0.22)) / pxm };
  if (t < SWORDFISH_GULP_SEC) {
    const u = smoothRange(76.6, SWORDFISH_GULP_SEC, t);
    const p0 = { x: xc + 0.03 * L, d: H };
    const p1 = { x: xc + 0.16 * L, d: H + 6 / pxm };
    const m = 1 - u;
    return { x: m * m * p0.x + 2 * m * u * p1.x + u * u * target.x, depthM: m * m * p0.d + 2 * m * u * p1.d + u * u * target.d };
  }
  const endX = Math.max(target.x, Math.min(target.x + W * 0.1, W - 0.52 * L));
  return {
    x: lerpNum(target.x, endX, smoothRange(SWORDFISH_GULP_SEC, SWORDFISH_STORY_DURATION_SEC, t)),
    depthM: lerpNum(target.d, H - 10 / pxm, smoothRange(SWORDFISH_GULP_SEC + 1, SWORDFISH_STORY_DURATION_SEC, t)),
  };
}

/** Full swordfish pose: position plus pitch (nose-down during the dive, along the velocity afterwards). */
export function evaluateSwordfishPose(elapsed: number, layout: SwordfishLayout, duration = SWORDFISH_STORY_DURATION_SEC): SwordfishPathSample & { pitchRad: number } {
  const p = sfFishBase(elapsed, layout);
  let pitchRad: number;
  if (elapsed < 22) {
    const u = Math.max(0, Math.min(1, (elapsed - 3) / 19));
    pitchRad = 0.8 * 4 * u * (1 - u);
  } else {
    const a0 = sfFishBase(Math.max(0, elapsed - 0.1), layout);
    const a1 = sfFishBase(Math.min(duration - 0.001, elapsed + 0.1), layout);
    const vx = (a1.x - a0.x) / 0.2 + 0.03 * layout.sceneWidthPx;
    const vy = ((a1.depthM - a0.depthM) * layout.scenePxPerM) / 0.2;
    pitchRad = Math.max(-0.5, Math.min(0.5, Math.atan2(vy, vx)));
    // Blend out of the dive so the body levels off smoothly at the bottom
    if (elapsed < 23) pitchRad = lerpNum(0, pitchRad, smoothRange(22, 23, elapsed));
  }
  return { ...p, pitchRad };
}

/** Maps a swordfish body-local point (body-length units, facing +x, +y down) to scene `{x, depthM}`. */
export function swordfishLocalToScene(
  ep: Pick<SwordfishBulletTimeState, 'fishX' | 'fishDepthM' | 'pitchRad' | 'bodyLengthPx' | 'scenePxPerM'>,
  lx: number,
  ly: number
): { x: number; depthM: number } {
  const L = ep.bodyLengthPx;
  const c = Math.cos(ep.pitchRad);
  const s = Math.sin(ep.pitchRad);
  const x = lx * L;
  const y = ly * L;
  return { x: ep.fishX + x * c - y * s, depthM: ep.fishDepthM + (x * s + y * c) / ep.scenePxPerM };
}

/** Bill tip in body-local units for a given sideways swing: foreshortened, tilted by a slightly raised camera. */
export function swordfishBillTipLocal(yawRad: number): { x: number; y: number } {
  const Lb = 0.3;
  return { x: 0.205 + Lb * Math.cos(yawRad), y: -0.004 - 0.22 * Lb * Math.sin(yawRad) };
}

/**
 * One squid of the school at `elapsed`, with an optional scene-time override (the renderer samples earlier
 * scene times for cold-eye ghosts and bullet-time trails). Pure function of time and layout.
 */
export function evaluateSwordfishSquid(i: number, elapsed: number, layout: SwordfishLayout, sceneSecOverride?: number): SwordfishSquidSample {
  const t = elapsed;
  const sceneSec = sceneSecOverride ?? computeSwordfishSceneTime(t);
  const q = SF_SQUID_HOMES[i]!;
  const stunned = SWORDFISH_STUNNED_SQUID.has(i) && t >= SWORDFISH_HIT_SEC;
  const eaten = i === 0 && t >= SWORDFISH_GULP_SEC;
  let alpha = t < 24 ? 0 : 0.3 + 0.7 * smoothRange(42, 50, t);
  let lights = 1;
  const size = q.size * (0.7 + 0.3 * smoothRange(30, 48, t));
  if (eaten) {
    const p = sfSquidStunned(i, SWORDFISH_GULP_SEC, layout);
    return { ...p, alpha: 0, lights: 0, size, stunned: true, eaten: true };
  }
  if (stunned) {
    const p = sfSquidStunned(i, t, layout);
    const tau = t - SWORDFISH_HIT_SEC;
    lights = (0.4 + 0.6 * Math.abs(Math.sin(tau * 14))) * Math.exp(-tau * 0.25);
    if (t > 86) alpha *= 1 - smoothRange(86, 92, t);
    return { ...p, alpha, lights, size, stunned: true, eaten: false };
  }
  const p = sfSquidFree(i, sceneSec, layout);
  // The school drifts in from the dark during Ch 2
  p.x += (1 - smoothRange(30, 48, t)) * layout.sceneWidthPx * 0.14;
  if (t >= SWORDFISH_HIT_SEC) {
    // The rest of the school jets away from the strike point
    const tau = t - SWORDFISH_HIT_SEC;
    const hit = sfHitPoint(layout);
    const dx = p.x - hit.x;
    const dy = (p.depthM - hit.depthM) * layout.scenePxPerM;
    const n = Math.hypot(dx, dy) || 1;
    const push = (1 - Math.exp(-tau * 3)) * layout.sceneWidthPx * 0.4;
    p.x += (dx / n) * push;
    p.depthM += ((dy / n) * push * 0.7) / layout.scenePxPerM;
    p.angleRad = Math.atan2(dy, dx);
    p.jet = Math.exp(-tau * 2);
    alpha *= 1 - smoothRange(SWORDFISH_HIT_SEC + 0.5, SWORDFISH_HIT_SEC + 2.5, t);
  }
  return { ...p, alpha, lights, size, stunned: false, eaten: false };
}

/** Where the bill sweeps through the school (scene px / real metres): the un-yawed bill tip at contact. */
function sfHitPoint(layout: SwordfishLayout): { x: number; depthM: number } {
  const pose = evaluateSwordfishPose(SWORDFISH_HIT_SEC, layout);
  return swordfishLocalToScene(
    { fishX: pose.x, fishDepthM: pose.depthM, pitchRad: pose.pitchRad, bodyLengthPx: layout.bodyLengthPx, scenePxPerM: layout.scenePxPerM },
    0.5,
    0
  );
}

/**
 * Converts a real depth in the tracking scene into the "world depth" used by the global camera
 * (`depthToScreenY` at `pxPerMeter`, camera parked at 0), so spotlights and click targets line up with the
 * zoomed drawing: the scene camera depth `cameraDepthM` sits on the global camera's anchor line.
 */
export function swordfishSceneDepthToWorld(
  depthM: number,
  cameraDepthM: number,
  pxPerMeter = 4.5,
  scenePxPerM = SWORDFISH_SCENE_PX_PER_M
): number {
  return ((depthM - cameraDepthM) * scenePxPerM) / pxPerMeter;
}

/** Initializes Episode 13 in the Straits of Florida; the swordfish is drawn ~2× life size for readability. */
export function computeSwordfishBodyLengthPx(sceneWidthPx: number): number {
  return Math.round(Math.max(220, Math.min(480, sceneWidthPx * (sceneWidthPx < 640 ? 0.6 : 0.33))));
}

export function createSwordfishBulletTimeState(anchorX: number, viewportWidth?: number): SwordfishBulletTimeState {
  const sceneWidthPx = Math.round(Math.max(320, viewportWidth ?? anchorX / 0.56));
  const bodyLengthPx = computeSwordfishBodyLengthPx(sceneWidthPx);
  const state: SwordfishBulletTimeState = {
    kind: 'swordfish_bullet_time',
    elapsed: 0,
    duration: SWORDFISH_DURATION_SEC,
    storyTimeSec: 0,
    chapter: 0,
    completed: false,
    anchorX,
    lastChapterAnnounced: -1,
    sceneWidthPx,
    scenePxPerM: SWORDFISH_SCENE_PX_PER_M,
    bodyLengthPx,
    sceneTimeSec: 0,
    visionMode: 'normal',
    bulletAmt: 0,
    lockAmt: 0,
    cameraDepthM: 3,
    fishX: 0,
    fishDepthM: 3,
    pitchRad: 0,
    bladeYawRad: 0,
    jawOpen: 0,
    tailEffort: 0,
    waterTempC: 28,
    eyeTempC: 30,
    bodyTempC: 28,
    lightPct: 100,
    snapshotsPerSec: 40,
    pressureAtm: 1,
    localTempC: 28,
    scatteringLayerDepthM: 10,
    squid: [],
    eyeX: 0,
    eyeDepthM: 0,
    heaterX: 0,
    heaterDepthM: 0,
    billBaseX: 0,
    billBaseDepthM: 0,
    billTipX: 0,
    billTipDepthM: 0,
    schoolX: 0,
    schoolDepthM: SWORDFISH_HUNT_DEPTH_M,
    slashAgeSec: -1,
    gulpAgeSec: -1,
    diveTriggered: false,
    coldEyeTriggered: false,
    bulletTriggered: false,
    lockTriggered: false,
    slashTriggered: false,
    gulpTriggered: false,
    phaseLabel: 'Sunrise at the Surface',
  };
  stepSwordfishBulletTimeEpisode(state, 0);
  return state;
}

/**
 * Advances Episode 13 across its 4 chapters. Every value is a pure function of `elapsed`, mapped onto the
 * 96 s storyboard by `computeSwordfishStoryTime` (story-clock times below; real chapters are 30/28/24/26 s):
 *   - Ch 1 (0–24 s): sunrise, dive 3 → 500 m following the scattering layer; water 28 → 9°C
 *   - Ch 2 (24–48 s): cold body, warm eyes (+12°C) from the heater organ; the squid school drifts in
 *   - Ch 3 (48–72 s): the chase through a cold eye (48–58, ~4 snapshots/s), then warm-eye bullet-time (58–72, 0.3×)
 *   - Ch 4 (72–98 s): burst, sideways slash (~75.55 s), swallow the stunned target (~79.5 s), cruise on
 */
export function stepSwordfishBulletTimeEpisode(
  ep: SwordfishBulletTimeState,
  dt: number
): {
  chapterChanged: boolean;
  chapter: 0 | 1 | 2 | 3;
  diveEvent: boolean;
  coldEyeEvent: boolean;
  bulletEvent: boolean;
  lockEvent: boolean;
  slashEvent: boolean;
  gulpEvent: boolean;
  completed: boolean;
} {
  const prevChapter = ep.chapter;
  const safeDt = Math.max(0, dt);
  ep.elapsed = Math.min(ep.duration, ep.elapsed + safeDt);
  // Everything below runs on the story clock (see SWORDFISH_CHAPTER_ELAPSED_SEC)
  const t = getEpisodeStoryTime(ep);
  ep.storyTimeSec = t;
  const newChapter: 0 | 1 | 2 | 3 = t < 24 ? 0 : t < 48 ? 1 : t < 72 ? 2 : 3;
  ep.chapter = newChapter;
  const chapterChanged = newChapter !== prevChapter;
  if (ep.elapsed >= ep.duration - 1e-6) {
    ep.elapsed = ep.duration;
    ep.completed = true;
  }

  const layout: SwordfishLayout = { sceneWidthPx: ep.sceneWidthPx, bodyLengthPx: ep.bodyLengthPx, scenePxPerM: ep.scenePxPerM };
  ep.sceneTimeSec = computeSwordfishSceneTime(t);
  ep.visionMode = computeSwordfishVisionMode(t);
  ep.bulletAmt = t >= SWORDFISH_BULLET_SEC && t < SWORDFISH_STRIKE_SEC + 0.6 ? smoothRange(58, 58.6, t) * (1 - smoothRange(72, 72.6, t)) : 0;
  ep.lockAmt = t < SWORDFISH_STRIKE_SEC ? smoothRange(59, 62, t) : 0;

  const pose = evaluateSwordfishPose(t, layout);
  ep.fishX = pose.x;
  ep.fishDepthM = pose.depthM;
  ep.pitchRad = pose.pitchRad;
  ep.cameraDepthM = computeSwordfishDiveDepthM(t);
  ep.bladeYawRad = computeSwordfishBladeYaw(t);
  ep.jawOpen = t > SWORDFISH_GULP_SEC - 0.5 && t < SWORDFISH_GULP_SEC + 0.4 ? 0.35 * Math.sin((Math.PI * (t - (SWORDFISH_GULP_SEC - 0.5))) / 0.9) : 0;
  ep.tailEffort = t > SWORDFISH_STRIKE_SEC && t < 75.4 ? smoothRange(72, 72.4, t) : t > 3 && t < 20 ? 0.35 : 0;

  const d = Math.max(0, ep.fishDepthM);
  ep.waterTempC = Number(computeSwordfishWaterTempC(d).toFixed(2));
  ep.eyeTempC = Number(computeSwordfishEyeTempC(d).toFixed(2));
  ep.bodyTempC = Number(computeSwordfishBodyTempC(t).toFixed(2));
  ep.lightPct = 100 * Math.exp(-d / 45);
  ep.snapshotsPerSec = ep.visionMode === 'cold_eye' ? SWORDFISH_COLD_SNAPSHOTS_PER_SEC : computeSwordfishSnapshotsPerSec(ep.eyeTempC);
  ep.pressureAtm = Number((1 + d / 10).toFixed(1));
  ep.localTempC = ep.waterTempC;
  // The scattering layer sinks just ahead of the swordfish ("following the food elevator")
  ep.scatteringLayerDepthM = Math.min(SWORDFISH_HUNT_DEPTH_M, computeSwordfishDiveDepthM(t + 1.5) + 4);

  const squid: SwordfishSquidSample[] = [];
  for (let i = 0; i < SWORDFISH_SQUID_COUNT; i++) squid.push(evaluateSwordfishSquid(i, t, layout));
  ep.squid = squid;

  const eye = swordfishLocalToScene(ep, 0.165, -0.018);
  const heater = swordfishLocalToScene(ep, 0.135, -0.03);
  const base = swordfishLocalToScene(ep, 0.205, -0.004);
  const tipL = swordfishBillTipLocal(ep.bladeYawRad);
  const tip = swordfishLocalToScene(ep, tipL.x, tipL.y);
  ep.eyeX = eye.x;
  ep.eyeDepthM = eye.depthM;
  ep.heaterX = heater.x;
  ep.heaterDepthM = heater.depthM;
  ep.billBaseX = base.x;
  ep.billBaseDepthM = base.depthM;
  ep.billTipX = tip.x;
  ep.billTipDepthM = tip.depthM;
  ep.schoolX = computeSwordfishSchoolX(layout) + (1 - smoothRange(30, 48, t)) * ep.sceneWidthPx * 0.14;
  ep.schoolDepthM = SWORDFISH_HUNT_DEPTH_M;
  ep.slashAgeSec = t >= SWORDFISH_HIT_SEC ? t - SWORDFISH_HIT_SEC : -1;
  ep.gulpAgeSec = t >= SWORDFISH_GULP_SEC ? t - SWORDFISH_GULP_SEC : -1;

  if (t < 3) ep.phaseLabel = 'Sunrise at the Surface';
  else if (t < 22) ep.phaseLabel = 'Diving into Midnight';
  else if (t < 26) ep.phaseLabel = '500 m: Dark as Midnight';
  else if (t < 38) ep.phaseLabel = 'The Heater Behind the Eyes';
  else if (t < 48) ep.phaseLabel = 'Warm Eyes, Cold Body';
  else if (t < SWORDFISH_BULLET_SEC) ep.phaseLabel = 'If Its Eyes Were Cold…';
  else if (t < SWORDFISH_STRIKE_SEC) ep.phaseLabel = ep.lockAmt < 0.95 ? 'Bullet-Time Vision' : 'Bullet-Time: Target Locked';
  else if (t < 75.2) ep.phaseLabel = 'Burst Attack';
  else if (t < 77) ep.phaseLabel = 'The Sword Strike';
  else if (t < 81) ep.phaseLabel = 'Swallowed Whole';
  else ep.phaseLabel = 'Hunting in the Dark All Day';

  const fire = (flag: 'diveTriggered' | 'coldEyeTriggered' | 'bulletTriggered' | 'lockTriggered' | 'slashTriggered' | 'gulpTriggered', cond: boolean): boolean => {
    if (ep[flag] || !cond) return false;
    ep[flag] = true;
    return true;
  };
  const diveEvent = fire('diveTriggered', t >= 3);
  const coldEyeEvent = fire('coldEyeTriggered', t >= SWORDFISH_COLD_EYE_SEC);
  const bulletEvent = fire('bulletTriggered', t >= SWORDFISH_BULLET_SEC);
  const lockEvent = fire('lockTriggered', t >= 62);
  const slashEvent = fire('slashTriggered', t >= SWORDFISH_HIT_SEC);
  const gulpEvent = fire('gulpTriggered', t >= SWORDFISH_GULP_SEC);

  return { chapterChanged, chapter: newChapter, diveEvent, coldEyeEvent, bulletEvent, lockEvent, slashEvent, gulpEvent, completed: ep.completed };
}
