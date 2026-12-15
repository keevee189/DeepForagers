import { computeBlueAttenuation, smoothRange, lerpNum } from './shared.js';
import { storyClockDuration, getEpisodeStoryTime } from './storyClock.js';
import type { BarreleyeState } from '../types.js';

/**
 * Initializes Episode 8: Deep-Sea Barreleye Fish ("The Glass-Domed Thief")
 * anchored at `anchorX` in the 600–800 m twilight-midnight boundary.
 */
export function createBarreleyeState(anchorX: number, baseDepthM = 700): BarreleyeState {
  const state: BarreleyeState = {
    kind: 'barreleye_thief',
    elapsed: 0,
    duration: storyClockDuration('barreleye_thief', 96),
    storyTimeSec: 0,
    chapter: 0,
    completed: false,
    anchorX,
    lastChapterAnnounced: -1,
    baseDepthM,
    pressureAtm: Math.round(1 + baseDepthM / 10),
    localTempC: 4.5,
    blueLightFraction: computeBlueAttenuation(baseDepthM + 20),
    domeSweep: 0,
    scanConeAlpha: 0,
    snareAlarm: 0,
    shieldHit: 0,
    captureGlint: 0,
    strikePos: 0,
    siphonophoreX: anchorX + 540,
    siphonophoreDepthM: baseDepthM - 34,
    siphSpanPx: 560,
    bellCount: 20,
    snareBellIdx: 11,
    guardBellIdx: 9,
    preyX: anchorX + 165,
    preyDepthM: baseDepthM - 5,
    preyEaten: false,
    snareTriggered: false,
    snatchTriggered: false,
    deflectTriggered: false,
    fishX: anchorX - 54,
    fishDepthM: baseDepthM + 20,
    bodyPitchRad: 0,
    eyeLocalAngleRad: -Math.PI * 0.5,
    eyeWorldX: anchorX - 24,
    eyeWorldDepthM: baseDepthM + 18,
    eyePitchDeg: 90,
    bodyPitchDeg: 0,
    phaseLabel: '475 nm Skylight • 90° Up',
  };
  stepBarreleyeEpisode(state, 0);
  return state;
}

/**
 * Advances Episode 8 across its 4 chapters & harmonized 4-WOW sub-beats:
 *   - Ch 1 (0–24 s): Nostril misdirection -> 475 nm dome reveal -> siphonophore chandelier arrival
 *   - Ch 2 (24–48 s): Copepod snare ripple -> green-lens 475 nm silhouette filter cone
 *   - Ch 3 (48–72 s): Gimbal lock (90° -> 0°) -> parting-tentacle snatch -> nematocyst dome deflection
 *   - Ch 4 (72–96 s): Clean exit & reset (0° -> 90° upward scan)
 */
export function stepBarreleyeEpisode(
  ep: BarreleyeState,
  dt: number
): {
  chapterChanged: boolean;
  chapter: 0 | 1 | 2 | 3;
  snareEvent: boolean;
  snatchEvent: boolean;
  deflectEvent: boolean;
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

  const pxPerM = 4.5;
  // Siphonophore chandelier enters Beat 1C (14..24 s), lingers Ch 2–3, drifts left Ch 4 (76..95 s)
  const enterT = smoothRange(14, 24, t);
  const exitT = smoothRange(76, 95, t);
  ep.siphonophoreX =
    lerpNum(ep.anchorX + 540, ep.anchorX + 10, enterT) - exitT * 980;
  ep.siphonophoreDepthM = ep.baseDepthM - 34 + (Math.sin(t * 0.7) * 7) / pxPerM;

  const siphStartX = ep.siphonophoreX - ep.siphSpanPx * 0.5;
  const snareFrac = ep.snareBellIdx / (ep.bellCount - 1);
  const snareBellX = siphStartX + snareFrac * ep.siphSpanPx;
  const snareBellDepthM =
    ep.siphonophoreDepthM + (Math.sin(snareFrac * 4.6 + t * 0.85) * 14) / pxPerM;

  // Copepod drift -> snare -> reel upward -> snatched at t = 60.5 s
  const snareT = smoothRange(24, 28, t);
  const reelT = smoothRange(28, 34, t);
  const preyStartX = snareBellX + 115;
  const preyStartDepthM = snareBellDepthM + 132 / pxPerM;
  const preyHookX = snareBellX + Math.sin(t * 1.4) * 5;
  const preyHookDepthM =
    snareBellDepthM + (lerpNum(128, 96, reelT) + Math.sin(t * 2.1) * 3) / pxPerM;

  ep.preyX = lerpNum(preyStartX, preyHookX, snareT);
  ep.preyDepthM = lerpNum(preyStartDepthM, preyHookDepthM, snareT);

  let snareEvent = false;
  if (!ep.snareTriggered && t >= 25.5) {
    ep.snareTriggered = true;
    snareEvent = true;
  }

  let snatchEvent = false;
  if (!ep.snatchTriggered && t >= 60.5) {
    ep.snatchTriggered = true;
    ep.preyEaten = true;
    snatchEvent = true;
  }

  let deflectEvent = false;
  if (!ep.deflectTriggered && t >= 64.5) {
    ep.deflectTriggered = true;
    deflectEvent = true;
  }

  // Barreleye hover -> approach & heist -> smooth return
  const hoverX = ep.anchorX - 54;
  const hoverDepthM = ep.baseDepthM + 20 + (Math.sin(t * 1.15) * 6) / pxPerM;
  ep.strikePos = smoothRange(55.5, 60.2, t) * (1 - smoothRange(62.5, 76, t));
  const strikeX = preyHookX - 58;
  const strikeDepthM = preyHookDepthM + 12.5;
  ep.fishX = lerpNum(hoverX, strikeX, ep.strikePos);
  ep.fishDepthM = lerpNum(hoverDepthM, strikeDepthM, ep.strikePos);

  // Body pitches nose-up during Ch 3 heist (48.5..55.5 s), levels in Ch 4 (72.5..81.5 s)
  const pitchUp = smoothRange(48.5, 55.5, t) * (1 - smoothRange(72.5, 81.5, t));
  ep.bodyPitchRad = -0.73 * pitchUp;
  ep.bodyPitchDeg = Math.round((-ep.bodyPitchRad * 180) / Math.PI);

  // Gimbal eye lock: stays ~90° upward in Ch 1-2, counter-rotates 90° -> 0° during heist, resets Ch 4
  const eyeOffsetLocalX = 30;
  const eyeOffsetLocalY = -10;
  ep.eyeWorldX =
    ep.fishX +
    Math.cos(ep.bodyPitchRad) * eyeOffsetLocalX -
    Math.sin(ep.bodyPitchRad) * eyeOffsetLocalY;
  ep.eyeWorldDepthM =
    ep.fishDepthM +
    (Math.sin(ep.bodyPitchRad) * eyeOffsetLocalX +
      Math.cos(ep.bodyPitchRad) * eyeOffsetLocalY) /
      pxPerM;

  const gimbalBlend = smoothRange(48.5, 55.5, t) * (1 - smoothRange(75.5, 83.5, t));
  const trackBias = smoothRange(34, 38, t) * (1 - smoothRange(48, 52, t)) * 0.14;
  const worldAimToPrey = Math.atan2(
    (ep.preyDepthM - ep.eyeWorldDepthM) * pxPerM,
    ep.preyX - ep.eyeWorldX
  );
  const worldGaze = lerpNum(-Math.PI * 0.5 + trackBias, worldAimToPrey, gimbalBlend);
  ep.eyeLocalAngleRad = Math.max(-Math.PI * 0.5, Math.min(0.14, worldGaze - ep.bodyPitchRad));
  ep.eyePitchDeg = Math.round(
    Math.max(0, Math.min(1, -ep.eyeLocalAngleRad / (Math.PI * 0.5))) * 90
  );

  // Effect envelopes
  ep.domeSweep = smoothRange(10, 13, t) * (1 - smoothRange(14, 16.5, t));
  ep.scanConeAlpha = smoothRange(34, 37, t) * (1 - smoothRange(49, 53, t));
  ep.snareAlarm = smoothRange(25, 26.5, t) * (1 - smoothRange(31.5, 34.5, t));
  ep.shieldHit = smoothRange(64, 65.2, t) * (1 - smoothRange(68.8, 70.8, t));
  ep.captureGlint = smoothRange(60.3, 60.7, t) * (1 - smoothRange(61.1, 62.2, t));
  ep.blueLightFraction = computeBlueAttenuation(ep.fishDepthM);
  ep.pressureAtm = Math.round(1 + ep.fishDepthM / 10);

  ep.phaseLabel =
    t < 10
      ? 'Nostril Illusion • 90° Up'
      : t < 16
        ? '475 nm Dome Reveal'
        : t < 24
          ? '10 m Siphonophore Drift'
          : t < 34
            ? 'Copepod Snare Ripple'
            : t < 48
              ? 'Green-Lens 475 nm Filter'
              : t < 56
                ? 'Gimbal Lock • 90° → 0°'
                : t < 64
                  ? 'Tentacle Heist Snatch'
                  : t < 72
                    ? 'Dome Deflected Venom!'
                    : '90° Upward Scan Reset';

  return {
    chapterChanged,
    chapter: newChapter,
    snareEvent,
    snatchEvent,
    deflectEvent,
    completed: ep.completed,
  };
}
