import { smoothRange, lerpNum } from './shared.js';
import { storyClockDuration, getEpisodeStoryTime } from './storyClock.js';
import type { BlueWhaleGulpState } from '../types.js';

// ---------------------------------------------------------------------------
// Episode 11: Blue Whale — "The Biggest Gulp on Earth"
// ---------------------------------------------------------------------------

/** Eastern North Pacific blue whale body mass used for the engulfment ratio (t). */
export const BLUE_WHALE_BODY_MASS_T = 75;
/** Engulfed water mass relative to body mass for a full lunge (~1.1×). */
export const BLUE_WHALE_ENGULF_RATIO = 1.1;
/** Depth of the daytime krill layer feeding stage in the Santa Barbara Channel (m). */
export const BLUE_WHALE_KRILL_DEPTH_M = 140;

/**
 * Engulfed water mass (t) at engulfment progress `progress` (0..1):
 *   m_water = progress × ratio × m_body
 * A full lunge takes in roughly the whale's own body mass of water.
 */
export function computeEngulfedWaterTonnes(
  progress: number,
  bodyMassT = BLUE_WHALE_BODY_MASS_T,
  ratio = BLUE_WHALE_ENGULF_RATIO
): number {
  const p = Math.max(0, Math.min(1, progress));
  return Math.round(p * ratio * bodyMassT);
}

/**
 * "Parachute" braking: with quadratic drag (dv/dt = -k·v²) the speed after `seconds` is
 *   v(t) = v0 / (1 + k·v0·t)
 * With the jaw open and the pouch ballooning (k ≈ 0.2 /m), a 4 m/s lunge slows below 1 m/s in ~6–7 s.
 */
export function computeParachuteSpeedMps(v0: number, dragK: number, seconds: number): number {
  const v = Math.max(0, v0);
  const k = Math.max(0, dragK);
  const s = Math.max(0, seconds);
  return v / (1 + k * v * s);
}

/**
 * Distance travelled (m) while parachute-braking under quadratic drag:
 *   x(t) = ln(1 + k·v0·t) / k
 * A 4 m/s lunge (k ≈ 0.2 /m) still coasts ~9–11 m while the pouch fills: the mouth overtakes the krill.
 */
export function computeParachuteDistanceM(v0: number, dragK: number, seconds: number): number {
  const v = Math.max(0, v0);
  const k = Math.max(1e-6, dragK);
  const s = Math.max(0, seconds);
  return Math.log(1 + k * v * s) / k;
}

/** Linear water temperature profile for the summer Santa Barbara Channel (≈15°C surface → ≈9°C at 140 m). */
export function computeChannelTempC(depthM: number): number {
  const d = Math.max(0, Math.min(BLUE_WHALE_KRILL_DEPTH_M, depthM));
  return Number((15 - (d / BLUE_WHALE_KRILL_DEPTH_M) * 6).toFixed(1));
}

export interface BlueWhaleJawGeometry {
  /** Jaw hinge (fixed, just behind the eye). */
  hinge: { x: number; y: number };
  /** Lower-jaw tip after rotating open by `gapeRad`. */
  jawTip: { x: number; y: number };
  /** Belly point where the pleated pouch ends (navel). */
  navel: { x: number; y: number };
  /** Quadratic control point of the ballooning pouch outline. */
  pouchCtrl: { x: number; y: number };
  gapeRad: number;
}

/**
 * Pure side-view jaw & pouch geometry in body-length units (origin = body center, facing +x, +y = down).
 * Shared by the simulation (feature positions) and the renderer so click targets match the drawing.
 */
export function computeBlueWhaleJawGeometry(gape: number, pouchInflation: number): BlueWhaleJawGeometry {
  const g = Math.max(0, Math.min(1, gape));
  const p = Math.max(0, Math.min(1, pouchInflation));
  const gapeRad = g * 1.3;
  const hinge = { x: 0.27, y: 0.012 };
  const jx = 0.235;
  const jy = 0.008;
  const jawTip = {
    x: hinge.x + jx * Math.cos(gapeRad) - jy * Math.sin(gapeRad),
    y: hinge.y + jx * Math.sin(gapeRad) + jy * Math.cos(gapeRad),
  };
  const navel = { x: -0.03, y: 0.068 };
  const sag = p * 0.2 + g * 0.02;
  const pouchCtrl = {
    x: (jawTip.x + navel.x) / 2 + 0.03,
    y: Math.max(jawTip.y, navel.y) + 0.03 + sag * 1.9,
  };
  return { hinge, jawTip, navel, pouchCtrl, gapeRad };
}

/** Maps a body-local point (body-length units) to world `{x, depthM}` using the whale's pose. */
export function blueWhaleLocalToWorld(
  ep: Pick<BlueWhaleGulpState, 'whaleX' | 'whaleDepthM' | 'pitchRad' | 'bodyLengthPx'>,
  lx: number,
  ly: number,
  pxPerMeter = 4.5
): { x: number; depthM: number } {
  const L = ep.bodyLengthPx;
  const c = Math.cos(ep.pitchRad);
  const s = Math.sin(ep.pitchRad);
  const rx = (lx * c - ly * s) * L;
  const ry = (lx * s + ly * c) * L;
  return { x: ep.whaleX + rx, depthM: ep.whaleDepthM + ry / pxPerMeter };
}

export function computeBlueWhaleBodyLengthPx(anchorX: number): number {
  return Math.round(Math.max(380, Math.min(600, anchorX * 0.88)));
}

/**
 * Initializes Episode 11: Blue Whale ("The Biggest Gulp on Earth") in the Santa Barbara Channel.
 * `bodyLengthPx` is clamped from the anchor so the whale fills roughly half the viewport.
 */
export function createBlueWhaleGulpState(anchorX: number, krillDepthM = BLUE_WHALE_KRILL_DEPTH_M): BlueWhaleGulpState {
  const bodyLengthPx = computeBlueWhaleBodyLengthPx(anchorX);
  const state: BlueWhaleGulpState = {
    kind: 'blue_whale_gulp',
    elapsed: 0,
    duration: storyClockDuration('blue_whale_gulp', 96),
    chapter: 0,
    completed: false,
    anchorX,
    lastChapterAnnounced: -1,
    bodyLengthPx,
    krillDepthM,
    pressureAtm: 1,
    localTempC: 15,
    whaleX: anchorX - bodyLengthPx * 1.17,
    whaleDepthM: 104,
    pitchRad: 0.16,
    speedMps: 1.4,
    flukeRate: 0.9,
    roll: 0,
    gape: 0,
    pouchInflation: 0,
    engulfProgress: 0,
    filterProgress: 0,
    engulfedWaterT: 0,
    heartBpm: 8,
    spoutAlpha: 0,
    swarmX: anchorX + bodyLengthPx * 0.3,
    swarmDepthM: krillDepthM,
    swarmRadiusPx: bodyLengthPx * 0.36,
    swarmDispersal: 0,
    mouthX: 0,
    mouthDepthM: 0,
    heartX: 0,
    heartDepthM: 0,
    baleenX: 0,
    baleenDepthM: 0,
    pouchX: 0,
    pouchDepthM: 0,
    sweepStartX: 0,
    sweepEndX: 0,
    apertureTopDepthM: 0,
    apertureBottomDepthM: 0,
    bowWave: 0,
    lungeWhooshTriggered: false,
    gulpTriggered: false,
    spoutTriggered: false,
    heartBeatPhase: 0,
    phaseLabel: 'Gliding to the Krill Layer',
  };
  stepBlueWhaleGulpEpisode(state, 0);
  return state;
}

/**
 * Advances Episode 11 across its 4 chapters. Every pose value is a pure function of `elapsed`:
 *   - Ch 1 (0–22 s): scale reveal; whale glides 104 → 140 m, heart 8 → 4 bpm
 *   - Ch 2 (22–44 s): flukes power to ~4 m/s, side roll (30–37 s), jaw drops ~80° (37–44 s)
 *   - Ch 3 (44–70 s): engulfment (44–51 s) with parachute braking, jaw closes (51–54 s), baleen filter (54–68 s)
 *   - Ch 4 (70–96 s): shallow ascent at ~2 bpm (surfaces by ~86 s), 9 m spout (~88 s), heart races to ~30 bpm
 */
export function stepBlueWhaleGulpEpisode(
  ep: BlueWhaleGulpState,
  dt: number
): {
  chapterChanged: boolean;
  chapter: 0 | 1 | 2 | 3;
  lungeWhooshEvent: boolean;
  gulpEvent: boolean;
  spoutEvent: boolean;
  heartbeatEvent: boolean;
  completed: boolean;
} {
  const prevChapter = ep.chapter;
  const safeDt = Math.max(0, dt);
  ep.elapsed = Math.min(ep.duration, ep.elapsed + safeDt);
  const t = getEpisodeStoryTime(ep);
  const L = ep.bodyLengthPx;
  const A = ep.anchorX;
  const K = ep.krillDepthM;

  const newChapter: 0 | 1 | 2 | 3 = t < 22 ? 0 : t < 44 ? 1 : t < 70 ? 2 : 3;
  ep.chapter = newChapter;
  const chapterChanged = newChapter !== prevChapter;
  if (ep.elapsed >= ep.duration - 1e-6) {
    ep.elapsed = ep.duration;
    ep.completed = true;
  }

  ep.swarmX = A + L * 0.3;
  // Ram engulfment: during 44–54 s the whale coasts forward under quadratic parachute drag,
  // so the open mouth physically overtakes the krill (no suction). Body lengths are ~25 m.
  const BODY_M = 25;
  const engulfX = (sec: number): number =>
    A - L * 0.32 + (L * computeParachuteDistanceM(4.0, 0.2, Math.min(10, Math.max(0, sec)))) / BODY_M;
  ep.swarmDepthM = K;
  ep.swarmRadiusPx = L * 0.36;
  ep.swarmDispersal = 0;
  ep.roll = 0;
  ep.gape = 0;
  ep.pouchInflation = 0;
  ep.engulfProgress = 0;
  ep.filterProgress = 0;
  ep.spoutAlpha = 0;

  if (t < 22) {
    const u = smoothRange(0, 22, t);
    ep.whaleX = lerpNum(A - L * 1.17, A - L * 0.5, u);
    ep.whaleDepthM = lerpNum(104, K, u);
    ep.pitchRad = lerpNum(0.16, 0.02, u);
    ep.speedMps = 1.4;
    ep.flukeRate = 0.9;
    ep.heartBpm = Math.round(lerpNum(8, 4, u));
    ep.phaseLabel = u < 0.5 ? 'A 25 m Shadow Arrives' : 'Gliding to the Krill Layer';
  } else if (t < 44) {
    const acc = smoothRange(22, 32, t);
    const u2 = Math.max(0, Math.min(1, (t - 22) / 22));
    ep.whaleX = lerpNum(A - L * 0.5, A - L * 0.32, u2 * u2); // accelerating into the lunge
    ep.whaleDepthM = K;
    ep.pitchRad = lerpNum(0.02, -0.06, acc);
    ep.speedMps = lerpNum(1.4, 4.0, acc);
    ep.flukeRate = lerpNum(0.9, 2.6, acc);
    ep.roll = smoothRange(30, 37, t);
    ep.gape = smoothRange(37, 44, t);
    ep.heartBpm = 4;
    ep.phaseLabel = ep.gape > 0.05 ? 'Jaw Dropping ~80°' : ep.roll > 0.05 ? 'Rolling onto Its Side' : 'Flukes Power Up';
  } else if (t < 70) {
    const engulf = smoothRange(44, 51, t);
    const close = smoothRange(51, 54, t);
    const filter = smoothRange(54, 68, t);
    ep.engulfProgress = engulf;
    ep.filterProgress = filter;
    ep.whaleX = engulfX(t - 44);
    ep.whaleDepthM = K;
    ep.pitchRad = lerpNum(-0.06, 0.03, engulf);
    ep.gape = 1 - close;
    ep.pouchInflation = engulf * (1 - filter * 0.72);
    ep.roll = 1 - smoothRange(56, 64, t);
    // Parachute braking from 4 m/s with drag growing as the mouth opens and pouch inflates
    const openSec = Math.min(7, Math.max(0, t - 44));
    ep.speedMps = t < 54 ? computeParachuteSpeedMps(4.0, 0.2, openSec) : lerpNum(computeParachuteSpeedMps(4.0, 0.2, 7), 0.9, smoothRange(54, 70, t));
    ep.flukeRate = lerpNum(2.6, 0.4, engulf);
    ep.heartBpm = t < 53 ? 4 : 6; // brief rise in heart rate right after the lunge
    ep.phaseLabel =
      t < 51 ? 'Pouch Ballooning • Parachute Brake' : t < 54 ? 'Jaw Closing' : filter < 0.98 ? 'Baleen Filtering' : 'Krill Kept';
  } else {
    // Surface with the back and blowhole just breaking the waterline (body center sits ~0.058 L below it)
    const surfaceDepthM = Math.max(1.2, (0.058 * L) / 4.5);
    const rise = smoothRange(70, 86, t);
    ep.engulfProgress = 1;
    ep.filterProgress = 1;
    ep.pouchInflation = 0.28 * (1 - smoothRange(70, 80, t));
    ep.whaleX = lerpNum(engulfX(10), A + L * 0.22, smoothRange(70, 96, t));
    ep.whaleDepthM = lerpNum(K, surfaceDepthM, rise);
    ep.pitchRad = t < 78 ? lerpNum(0.03, -0.14, smoothRange(70, 74, t)) : lerpNum(-0.14, 0, smoothRange(78, 86, t));
    ep.speedMps = 1.6;
    ep.flukeRate = 1.1;
    ep.swarmDispersal = smoothRange(70, 84, t);
    ep.spoutAlpha = t > 88 ? Math.sin(Math.min(1, (t - 88) / 5) * Math.PI) : 0;
    ep.heartBpm = t < 88 ? 2 : Math.round(lerpNum(2, 30, smoothRange(88, 94, t)));
    ep.phaseLabel = t < 88 ? 'Rising at 2 Beats a Minute' : 'Spout! Heart Racing';
  }

  ep.engulfedWaterT = computeEngulfedWaterTonnes(ep.engulfProgress);

  // Mouth sweep: the open aperture (snout underside → jaw tip at full gape) swept forward from 44 s
  // until the jaw closes. Krill inside this swept band are engulfed; it is frozen afterward.
  const fullGape = computeBlueWhaleJawGeometry(1, 1);
  ep.sweepStartX = engulfX(0) + L * 0.495;
  ep.sweepEndX = t < 44 ? ep.sweepStartX : engulfX(Math.min(10, t - 44)) + L * 0.495;
  ep.apertureTopDepthM = K + (0.008 * L) / 4.5;
  ep.apertureBottomDepthM = K + (fullGape.jawTip.y * L) / 4.5;
  // Bow wave: positive pressure pushed ahead of the open mouth while it is still moving fast
  ep.bowWave = t >= 37 && t < 54 ? Math.max(0, Math.min(1, ep.gape * (ep.speedMps / 3))) : 0;
  ep.pressureAtm = Number((1 + ep.whaleDepthM / 10).toFixed(1));
  ep.localTempC = computeChannelTempC(ep.whaleDepthM);

  // Feature anchors in world space (shared with spotlights & hit-testing)
  const geo = computeBlueWhaleJawGeometry(ep.gape, ep.pouchInflation);
  const mouth = blueWhaleLocalToWorld(ep, (0.49 + geo.jawTip.x) / 2, (0.01 + geo.jawTip.y) / 2);
  const heart = blueWhaleLocalToWorld(ep, 0.1, 0.028);
  const baleen = blueWhaleLocalToWorld(ep, 0.4, 0.02);
  const pouch = blueWhaleLocalToWorld(
    ep,
    (geo.jawTip.x + geo.navel.x) / 2,
    (0.04 + geo.pouchCtrl.y) / 2
  );
  ep.mouthX = mouth.x;
  ep.mouthDepthM = mouth.depthM;
  ep.heartX = heart.x;
  ep.heartDepthM = heart.depthM;
  ep.baleenX = baleen.x;
  ep.baleenDepthM = baleen.depthM;
  ep.pouchX = pouch.x;
  ep.pouchDepthM = pouch.depthM;

  // Heartbeats accumulate deterministically from the live bpm
  const prevBeats = Math.floor(ep.heartBeatPhase);
  ep.heartBeatPhase += (safeDt * ep.heartBpm) / 60;
  const heartbeatEvent = safeDt > 0 && Math.floor(ep.heartBeatPhase) > prevBeats;

  let lungeWhooshEvent = false;
  let gulpEvent = false;
  let spoutEvent = false;
  if (!ep.lungeWhooshTriggered && t >= 30) {
    ep.lungeWhooshTriggered = true;
    lungeWhooshEvent = true;
  }
  if (!ep.gulpTriggered && t >= 44.6) {
    ep.gulpTriggered = true;
    gulpEvent = true;
  }
  if (!ep.spoutTriggered && t >= 88.2) {
    ep.spoutTriggered = true;
    spoutEvent = true;
  }

  return {
    chapterChanged,
    chapter: newChapter,
    lungeWhooshEvent,
    gulpEvent,
    spoutEvent,
    heartbeatEvent,
    completed: ep.completed,
  };
}
