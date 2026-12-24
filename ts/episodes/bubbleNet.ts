import { storyClockDuration, getEpisodeStoryTime } from './storyClock.js';
import type { BubbleNetState } from '../types.js';

/**
 * Computes expanding bubble radius under Boyle's Law (`P(d) = 1 + d / 10` atm)
 * as an exhaled bubble ascends from `releaseDepthM` to `currentDepthM`.
 */
export function computeBubbleExpansionRadius(
  initialRadius: number,
  releaseDepthM: number,
  currentDepthM: number
): number {
  const r0 = Math.max(0.1, initialRadius);
  const pRelease = 1 + Math.max(0, releaseDepthM) / 10;
  const pCurrent = 1 + Math.max(0, currentDepthM) / 10;
  return Number((r0 * Math.cbrt(pRelease / pCurrent)).toFixed(4));
}

/**
 * Keeps krill herded inside the tightening bubble-net curtain: any krill offset
 * beyond `curtainRadius * 0.9` is nudged inward toward the core by up to `maxStepPx`.
 */
export function applyBubbleNetHerding(
  offsetFromCenter: number,
  curtainRadius: number,
  maxStepPx: number
): number {
  const safeLimit = Math.max(8, curtainRadius * 0.9);
  const absOff = Math.abs(offsetFromCenter);
  if (absOff <= safeLimit) return offsetFromCenter;
  const excess = absOff - safeLimit;
  const nudge = Math.min(excess, Math.max(0.5, maxStepPx));
  return Math.sign(offsetFromCenter) * (absOff - nudge);
}

/** Initializes a fresh 4-chapter Humpback Bubble-Net Feeding episode (`0–60 m`). */
export function createBubbleNetEpisodeState(anchorX: number): BubbleNetState {
  return {
    kind: 'bubble_net',
    elapsed: 0,
    duration: storyClockDuration('bubble_net', 90),
    storyTimeSec: 0,
    chapter: 0,
    completed: false,
    anchorX,
    baitballDepthM: 18,
    baitballRadiusPx: 120,
    spiralAngleRad: 0,
    leadWhaleDepthM: 8,
    spiralRadiusPx: 145,
    flankerDepthM: 42,
    curtainStrength: 0,
    trumpetPulse: 0,
    trumpetCooldown: 0.4,
    lungeProgress: 0,
    throatExpansion: 0,
    jawGape: 0,
    tonguePress: 0,
    krillInPouch: 0,
    baleenFilterPhase: 0,
    boyleExpansionFactor: 6,
    phaseLabel: 'Spiral Approach • 8 m',
    localTempC: -1.1,
    lastChapterAnnounced: -1,
  };
}

/**
 * Advances the 4-chapter (~90 s) Humpback Bubble-Net Feeding episode:
 * - Ch 0 (0–22s): Spiral Dive — 3 whales circle and dive around scattered krill (`8 -> 52 m`).
 * - Ch 1 (22–50s): Bubble Curtain — lead whale blows rising Boyle's-Law spiral net (`52 -> 34 m`).
 * - Ch 2 (50–74s): Vertical Lunge — 120 dB trumpet, flankers guard floor, hero 80° scoop surge + clamp.
 * - Ch 3 (74–90s): Baleen Filter — full submersion (`~20 m`) & pressurized water filtration with krill trapped inside.
 */
export function stepBubbleNetEpisode(
  ep: BubbleNetState,
  dt: number
): {
  chapterChanged: boolean;
  trumpetTriggered: boolean;
  breachedNow: boolean;
  justCompleted: boolean;
} {
  if (ep.completed) {
    return {
      chapterChanged: false,
      trumpetTriggered: false,
      breachedNow: false,
      justCompleted: false,
    };
  }
  const prevChapter = ep.chapter;
  const prevLeadDepth = ep.leadWhaleDepthM;
  ep.elapsed = Math.min(ep.duration, ep.elapsed + Math.max(0, dt));
  // Beats below are on the storyboard clock (Ch 4 stretched to fit its narration; see EPISODE_STORY_CLOCKS)
  const t = getEpisodeStoryTime(ep);
  ep.storyTimeSec = t;
  let trumpetTriggered = false;

  if (t < 22) {
    ep.chapter = 0;
    const p = t / 22;
    ep.spiralAngleRad = p * Math.PI * 3.4;
    ep.leadWhaleDepthM = 8 + p * 44;
    ep.spiralRadiusPx = 145 - p * 35;
    ep.baitballDepthM = 18 - p * 2;
    ep.baitballRadiusPx = 120 - p * 24;
    ep.flankerDepthM = 40 + Math.sin(t * 0.8) * 3;
    ep.curtainStrength = p * 0.2;
    ep.lungeProgress = 0;
    ep.throatExpansion = 0;
    ep.jawGape = 0;
    ep.tonguePress = 0;
    ep.krillInPouch = 0;
    ep.baleenFilterPhase = 0;
    ep.trumpetPulse = 0;
    ep.boyleExpansionFactor = Number((1 + ep.leadWhaleDepthM / 10).toFixed(1));
    ep.phaseLabel = `Spiral Dive • ${Math.round(ep.leadWhaleDepthM)} m`;
  } else if (t < 50) {
    ep.chapter = 1;
    const p = (t - 22) / 28;
    ep.spiralAngleRad = Math.PI * 3.4 + p * Math.PI * 5.2;
    ep.leadWhaleDepthM = 52 - p * 18;
    ep.spiralRadiusPx = 110 - p * 48;
    ep.baitballDepthM = 16 - p * 5;
    ep.baitballRadiusPx = 96 - p * 48;
    ep.flankerDepthM = 44 - p * 4;
    ep.curtainStrength = Math.min(1, 0.25 + p * 1.15);
    ep.lungeProgress = 0;
    ep.throatExpansion = 0;
    ep.jawGape = 0;
    ep.tonguePress = 0;
    ep.krillInPouch = 0;
    ep.baleenFilterPhase = 0;
    ep.trumpetPulse = Math.max(0, ep.trumpetPulse - dt * 1.2);
    ep.boyleExpansionFactor = Number((1 + 52 / 10).toFixed(1));
    ep.phaseLabel = `Boyle Net • ${ep.boyleExpansionFactor.toFixed(1)}× Vol Gain`;
  } else if (t < 74) {
    ep.chapter = 2;
    const p = (t - 50) / 24;
    if (prevChapter < 2) {
      ep.trumpetCooldown = 0.05;
    }
    ep.trumpetCooldown -= Math.max(0, dt);
    if (p < 0.55 && ep.trumpetCooldown <= 0) {
      ep.trumpetCooldown = 6.2;
      ep.trumpetPulse = 1.0;
      trumpetTriggered = true;
    } else {
      ep.trumpetPulse = Math.max(0, ep.trumpetPulse - dt * 0.7);
    }

    // Pod mates remain down at the base of the bubble cylinder guarding the net floor
    ep.flankerDepthM = 43 + Math.sin(t * 1.1) * 2.5;

    if (p < 0.22) {
      const stageP = p / 0.22;
      ep.leadWhaleDepthM = 34 + stageP * 4;
      ep.baitballDepthM = 11 - stageP * 2;
      ep.baitballRadiusPx = 48 - stageP * 14;
      ep.lungeProgress = 0;
      ep.jawGape = stageP * 0.22;
      ep.throatExpansion = stageP * 0.08;
      ep.tonguePress = 0;
      ep.krillInPouch = 0;
      ep.phaseLabel = '120 dB Trumpet • Krill Pinned';
    } else if (p < 0.88) {
      const lungeP = (p - 0.22) / 0.66;
      const easeOut = 1 - Math.pow(1 - lungeP, 2.0);
      const startD = 38;
      const peakD = -4.5;
      ep.leadWhaleDepthM = startD + (peakD - startD) * easeOut;
      ep.baitballDepthM = Math.max(2, 9 - easeOut * 7);
      ep.baitballRadiusPx = Math.max(12, 34 * (1 - lungeP * 0.65));
      ep.lungeProgress = lungeP;
      ep.jawGape =
        lungeP < 0.45
          ? 0.22 + (lungeP / 0.45) * 0.78
          : lungeP < 0.84
            ? 1.0
            : 1.0 - ((lungeP - 0.84) / 0.16) * 0.45;
      ep.throatExpansion = Math.min(1, 0.08 + Math.pow(lungeP, 1.15) * 0.96);
      ep.krillInPouch = Math.min(1, Math.max(0, (lungeP - 0.18) / 0.62));
      ep.tonguePress = 0;
      ep.phaseLabel =
        ep.leadWhaleDepthM <= 0
          ? 'Surface Breach • 15k Gal Engulfed'
          : '80° Scoop Lunge • Engulfing Krill';
    } else {
      const clampP = (p - 0.88) / 0.12;
      ep.leadWhaleDepthM = -4.5 + clampP * 3.0;
      ep.baitballDepthM = 2;
      ep.baitballRadiusPx = 12;
      ep.lungeProgress = 1.0;
      ep.jawGape = Math.max(0, 0.55 * (1 - clampP));
      ep.throatExpansion = 1.0;
      ep.krillInPouch = 1.0;
      ep.tonguePress = 0;
      ep.phaseLabel = 'Jaws Clamped • 15,000 Gal Locked';
    }
    ep.curtainStrength = Math.max(0.25, 1 - p * 0.65);
    ep.spiralRadiusPx = 62 - p * 12;
    ep.baleenFilterPhase = 0;
  } else {
    ep.chapter = 3;
    const p = (t - 74) / 16;
    ep.flankerDepthM = 43 - p * 8;
    ep.baitballDepthM = 2 + p * 6;
    ep.baitballRadiusPx = 12;
    ep.curtainStrength = Math.max(0, 0.35 * (1 - p * 1.4));
    ep.trumpetPulse = Math.max(0, ep.trumpetPulse - dt * 1.5);
    ep.jawGape = 0;

    if (p < 0.28) {
      // Submerge fully beneath surface waves before squeezing water out
      const subP = p / 0.28;
      const ease = subP * subP * (3 - 2 * subP);
      ep.leadWhaleDepthM = -1.5 + ease * 21.0; // -1.5 m -> 19.5 m
      ep.lungeProgress = 1 - ease;
      ep.throatExpansion = 1.0 - subP * 0.04;
      ep.tonguePress = subP * 0.12;
      ep.baleenFilterPhase = subP * 0.12;
      ep.krillInPouch = 1.0;
      ep.phaseLabel = 'Fully Submerged • Pouch Full';
    } else if (p < 0.88) {
      // Pressurized underwater filtration: water forced out while krill pack onto inner baleen
      const fP = (p - 0.28) / 0.6;
      ep.leadWhaleDepthM = 19.5 + Math.sin(fP * Math.PI) * 1.5;
      ep.lungeProgress = 0;
      ep.tonguePress = 0.12 + fP * 0.88;
      ep.throatExpansion = Math.max(0.08, 0.96 - fP * 0.88);
      ep.baleenFilterPhase = 0.12 + fP * 0.82;
      ep.krillInPouch = 1.0 - fP * 0.12;
      ep.phaseLabel = 'Keratin Baleen • Filtering Water';
    } else {
      const swP = (p - 0.88) / 0.12;
      ep.leadWhaleDepthM = 19.5 + swP * 2.5;
      ep.lungeProgress = 0;
      ep.tonguePress = 1.0 - swP * 0.4;
      ep.throatExpansion = Math.max(0.05, 0.08 - swP * 0.03);
      ep.baleenFilterPhase = Math.min(1, 0.94 + swP * 0.06);
      ep.krillInPouch = Math.max(0.15, 0.88 - swP * 0.73);
      ep.phaseLabel = 'Krill Trapped & Swallowed';
    }
  }

  if (ep.elapsed >= ep.duration) {
    ep.completed = true;
  }
  const breachedNow = prevLeadDepth > 0 && ep.leadWhaleDepthM <= 0;
  return {
    chapterChanged: ep.chapter !== prevChapter,
    trumpetTriggered,
    breachedNow,
    justCompleted: ep.completed,
  };
}
