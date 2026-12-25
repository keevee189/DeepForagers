import { isLandscapePhone, landscapePhoneRightCardY, topRightOnUprightPhone } from '../render/hudLayout.js';
import { sfClamp, sfLerp, sfSmooth } from './shared.js';
import { storyClockDuration, getEpisodeStoryTime } from './storyClock.js';
import type { SailfishCh3Beat, SailfishInvisibleSwordState } from '../types.js';

// ============================================================================
// Episode 20: Sailfish — "The Invisible Sword"
// ============================================================================

export const SAILFISH_DURATION_SEC = 134;

export interface SailfishSlashEval {
  strikeU: number;
  /** Bill yaw angle (rad; -40° -> +40°). */
  billYawRad: number;
  /** Slight coupled head yaw (rad). */
  headYawRad: number;
  /** Side-view foreshortening factor cos(yaw) and ellipse vertical offset sin(yaw). */
  tipRelX: number;
  tipRelY: number;
  /** Top-view inset sweep angle (rad). */
  topViewAngleRad: number;
  /** Contact flags for the two clipped sardines (C9). */
  contact1: boolean;
  contact2: boolean;
  hitCount: number;
  /** Scale-spray emission intensity (0..1). */
  scaleSprayAmp: number;
}

/**
 * Pure zero-buffer parametric slash evaluator shared identically by Ch 3 Beat A (1.0x Real Speed),
 * Beat B (Rewind Scrub), and Beat C (70x Slow-Mo Replay) per `rules/standards/high-speed-replay-spec.md`.
 */
export function evaluateSailfishSlash(strikeU: number): SailfishSlashEval {
  const u = Math.max(0, Math.min(1, strikeU));
  const eased = u * u * (3 - 2 * u);
  const maxYaw = (40 * Math.PI) / 180;
  const billYawRad = -maxYaw + eased * (2 * maxYaw);
  const headYawRad = billYawRad * 0.22;
  const contact1 = u >= 0.36;
  const contact2 = u >= 0.68;
  const hitCount = (contact1 ? 1 : 0) + (contact2 ? 1 : 0);
  const sprayIn = Math.max(0, Math.min(1, (u - 0.32) / 0.14));
  const sprayOut = 1 - Math.max(0, Math.min(1, (u - 0.85) / 0.15));
  return {
    strikeU: u,
    billYawRad,
    headYawRad,
    tipRelX: Math.cos(billYawRad),
    tipRelY: Math.sin(billYawRad),
    topViewAngleRad: billYawRad,
    contact1,
    contact2,
    hitCount,
    scaleSprayAmp: sprayIn * sprayOut,
  };
}

export interface SailfishStateEval {
  chapter: 0 | 1 | 2 | 3;
  depthM: number;
  heroX: number;
  heroY: number;
  heroPitchRad: number;
  heroZoom: number;
  sailRaise: number;
  darkFlash: number;
  billYawRad: number;
  ch3Beat: SailfishCh3Beat;
  strikeU: number;
  rewindFlash: number;
  topViewAlpha: number;
  slowMoBlend: number;
  stomachFill: number;
  attacksCount: number;
  catchesCount: number;
  activeAttackerIndex: number;
  activeAttackerSide: 'L' | 'R';
  attackerBadgeAlpha: number;
  mythBadgeAlpha: number;
  phaseLabel: string;
}

/** Attack-side preference per pack member (index 0 = the lefty hero; 3 lefties + 3 righties, C12). */
export const SAILFISH_PACK_SIDES: readonly ('L' | 'R')[] = ['L', 'R', 'R', 'L', 'L', 'R'];

/**
 * Ch 4 turn-taking order (pack indices, one 6 s slot each, 94..118 s). The hero (index 0) makes the
 * 4th attack, and that attack is the single catch, so the counter ends at 4 attacks / 1 catch (C10).
 */
export const SAILFISH_CH4_ATTACK_ORDER: readonly number[] = [1, 2, 3, 0];

/** Story time (s) at which the hero's Ch 4 attack lands its catch (counter, stomach fill, and SFX). */
export const SAILFISH_HERO_CATCH_SEC = 118.5;

/**
 * Deterministic, C0-continuous storyboard evaluator for Episode 20 (Sailfish).
 * Chapter boundaries: [25, 60, 94], end 134 s (1:1 with DESIGN.md §10).
 */
export function evaluateSailfishState(storyT: number): SailfishStateEval {
  const t = sfClamp(storyT, 0, SAILFISH_DURATION_SEC);
  const chapter: 0 | 1 | 2 | 3 = t < 25 ? 0 : t < 60 ? 1 : t < 94 ? 2 : 3;

  // Smooth C0 camera & posture blends across chapter seams (25 s, 60 s, 94 s)
  const toClose = sfSmooth(24.2, 27.2, t);
  const toWideCh4 = sfSmooth(83.5, 93.0, t);

  const heroX = sfLerp(sfLerp(0.30, 0.34, toClose), 0.28, toWideCh4);
  const heroY = sfLerp(sfLerp(0.45, 0.49, toClose), 0.45, toWideCh4);
  const heroZoom = sfLerp(sfLerp(1.0, 2.05, toClose), 0.95, toWideCh4);
  const depthM = sfLerp(sfLerp(3.2, 1.8, toClose), 2.1, toWideCh4);
  const heroPitchRad = sfLerp(-0.08 * (1 - toClose), 0.0, toWideCh4);

  // Sail & pelvic fins flare open by 18 s in Ch 1 and remain raised through attacks
  const sailRaise = sfLerp(0.35, 1.0, sfSmooth(12.0, 18.5, t));

  // Ch 2 dark attack flash (48..60 s) persists through Ch 3 slash, fades gently in Ch 4
  const darkFlash =
    sfSmooth(46.5, 51.0, t) * (1 - 0.65 * sfSmooth(85.0, 93.5, t));

  // Ch 3 Forensic High-Speed Replay (60..94 s; Beat A 60..63.4, B 63.4..64.4, C 64.4..78.4, D 78.4..82.4)
  let ch3Beat: SailfishCh3Beat = 'none';
  let strikeU = 0;
  let billYawRad = 0;
  let rewindFlash = 0;
  let topViewAlpha = 0;
  let slowMoBlend = 0;

  if (t >= 60 && t < 94) {
    const c3 = t - 60;
    const maxYaw = (40 * Math.PI) / 180;
    if (c3 < 0.8) {
      // Cocking from Ch 2's straight bill (0 rad) to -40° loaded posture
      ch3Beat = 'real_speed';
      strikeU = 0;
      billYawRad = sfLerp(0, -maxYaw, sfSmooth(0, 0.75, c3));
    } else if (c3 < 1.0) {
      // Beat A: 1.0x real-speed blink-fast slash (0.2 s)
      ch3Beat = 'real_speed';
      strikeU = sfClamp((c3 - 0.8) / 0.2, 0, 1);
      billYawRad = evaluateSailfishSlash(strikeU).billYawRad;
    } else if (c3 < 3.4) {
      // Beat A aftermath hold (2.4 s)
      ch3Beat = 'real_speed';
      strikeU = 1;
      billYawRad = evaluateSailfishSlash(1).billYawRad;
    } else if (c3 < 4.4) {
      // Beat B: Rewind scrub (1.0 s)
      ch3Beat = 'rewind';
      const rw = sfClamp((c3 - 3.4) / 1.0, 0, 1);
      strikeU = 1 - rw;
      billYawRad = evaluateSailfishSlash(strikeU).billYawRad;
      rewindFlash = Math.sin(rw * Math.PI);
      topViewAlpha = sfSmooth(3.4, 4.3, c3);
    } else if (c3 < 18.4) {
      // Beat C: 70x Slow-Mo Replay (14.0 s)
      ch3Beat = 'slow_mo';
      strikeU = sfClamp((c3 - 4.4) / 14.0, 0, 1);
      billYawRad = evaluateSailfishSlash(strikeU).billYawRad;
      topViewAlpha = 1;
      slowMoBlend = sfSmooth(4.4, 5.0, c3);
    } else if (c3 < 22.4) {
      // Beat D: Back to live settle (C0 return of bill to 0)
      ch3Beat = 'live_settle';
      strikeU = 1;
      billYawRad = sfLerp(maxYaw, 0, sfSmooth(18.4, 21.8, c3));
      topViewAlpha = 1 - sfSmooth(18.4, 21.4, c3);
      slowMoBlend = 1 - sfSmooth(18.4, 19.6, c3);
    } else {
      // Scale-drift beat (22.4..34 s)
      ch3Beat = 'live_settle';
      strikeU = 1;
      billYawRad = 0;
    }
  }

  // Ch 4 turn-taking cycle (94..118 s), hero's catch (118..126 s), myth badge (126..134 s)
  const stomachFill = sfSmooth(SAILFISH_HERO_CATCH_SEC, SAILFISH_HERO_CATCH_SEC + 5, t);
  let attacksCount = 0;
  let catchesCount = 0;
  let activeAttackerIndex = 0;
  let activeAttackerSide: 'L' | 'R' = 'L';
  let attackerBadgeAlpha = 0;
  if (t >= 94) {
    const c4 = t - 94;
    catchesCount = t >= SAILFISH_HERO_CATCH_SEC ? 1 : 0;
    if (c4 < 24) {
      // 4 turn-taking attacks over 24 s (6 s each); the hero's 4th attack (112..118 s) lands the 1 catch
      const slot = Math.min(3, Math.floor(c4 / 6));
      const local = c4 - slot * 6;
      activeAttackerIndex = SAILFISH_CH4_ATTACK_ORDER[slot]!;
      activeAttackerSide = SAILFISH_PACK_SIDES[activeAttackerIndex]!;
      attacksCount = Math.min(4, Math.floor((c4 + 4.5) / 6));
      attackerBadgeAlpha =
        local < 2.5
          ? sfSmooth(0.1, 0.45, local) * (1 - sfSmooth(2.0, 2.5, local))
          : 0;
    } else {
      attacksCount = 4;
      activeAttackerIndex = 0;
      activeAttackerSide = SAILFISH_PACK_SIDES[0]!;
      attackerBadgeAlpha = 0;
    }
  }

  const mythBadgeAlpha = sfSmooth(126.0, 127.0, t);

  const phaseLabel =
    chapter === 0
      ? sailRaise > 0.7
        ? 'Sails Raised • Ball Herded'
        : 'Pack Forms • Herd Up'
      : chapter === 1
        ? darkFlash > 0.4
          ? 'Dark Flash • Bill Inside'
          : 'Invisible Bill • 0 Flinch'
        : chapter === 2
          ? ch3Beat === 'real_speed'
            ? '1.0× Real Speed Slash'
            : ch3Beat === 'rewind'
              ? '↺ Rewinding Strike'
              : ch3Beat === 'slow_mo'
                ? '70× Slow-Mo • ~13 g Tip'
                : 'Drifting Silver Scales'
          : mythBadgeAlpha > 0.4
            ? '110 km/h Myth • ~30 km/h'
            : `Team Hunt • ${catchesCount}/${Math.max(1, attacksCount)} Catch`;

  return {
    chapter,
    depthM,
    heroX,
    heroY,
    heroPitchRad,
    heroZoom,
    sailRaise,
    darkFlash,
    billYawRad,
    ch3Beat,
    strikeU,
    rewindFlash,
    topViewAlpha,
    slowMoBlend,
    stomachFill,
    attacksCount,
    catchesCount,
    activeAttackerIndex,
    activeAttackerSide,
    attackerBadgeAlpha,
    mythBadgeAlpha,
    phaseLabel,
  };
}

export interface SailfishActorScreenCoords {
  L: number;
  heroX: number;
  heroY: number;
  sailX: number;
  sailY: number;
  billTipX: number;
  billTipY: number;
  teethX: number;
  teethY: number;
  heartX: number;
  heartY: number;
  gillsX: number;
  gillsY: number;
  stomachX: number;
  stomachY: number;
  ballX: number;
  ballY: number;
  ballR: number;
  packX: number;
  packY: number;
  stragglerX: number;
  stragglerY: number;
}

/** Pure Tier 4 Hunt Card rect for Episode 20, shared by rendering and `layoutXrayOrganPills` exclusions. */
export function sailfishHuntCardRect(
  w: number,
  h: number
): { x: number; y: number; w: number; h: number } {
  if (isLandscapePhone(w, h)) {
    const ch = 124;
    return { x: w - 114 - 12, y: landscapePhoneRightCardY(h, ch), w: 114, h: ch };
  }
  const mob = w < 700;
  const cw = mob ? 96 : 128;
  return topRightOnUprightPhone({
    x: w - cw - (mob ? 12 : 16),
    y: mob ? 116 : 264,
    w: cw,
    h: mob ? 118 : 148,
  }, w, h);
}

export interface SailfishTopViewLayout {
  x: number;
  y: number;
  w: number;
  h: number;
  /**
   * True only on short desktop windows with no free space beside or below the action: the inset then
   * takes the Hunt Card's column while visible, and the Hunt Card fades out (DESIGN.md §9).
   */
  replacesHuntCard: boolean;
}

const _sailfishTopViewCache = new Map<string, SailfishTopViewLayout>();

/**
 * Pure Ch 3 Top-View Inset layout for Episode 20, shared by rendering, `layoutXrayOrganPills`
 * exclusions, spotlight badges and tests. Never covers the sardine ball or the hero; never overlaps a
 * visible Hunt Card.
 */
export function sailfishTopViewLayout(w: number, h: number): SailfishTopViewLayout {
  const key = `${w}x${h}`;
  const cached = _sailfishTopViewCache.get(key);
  if (cached) return cached;

  const mob = w < 700;
  const card = sailfishHuntCardRect(w, h);
  let out: SailfishTopViewLayout;
  if (isLandscapePhone(w, h)) {
    // Below the fish, so that the view from above lines up with the side view; the corners belong to other controls
    const th = Math.min(116, h - 226);
    const tw = Math.round((th * 190) / 124);
    out = { x: Math.round((w - tw) / 2), y: h - th - 12, w: tw, h: th, replacesHuntCard: false };
  } else if (mob) {
    const th = 124;
    out = { x: 12, y: Math.max(116, h - 326 - th - 14), w: 190, h: th, replacesHuntCard: false };
  } else {
    // The inset only shows during Ch 3 Beats B–D, whose framing is fixed, so the hero + sardine-ball
    // bounds are a pure function of the viewport.
    const FULL_W = 340;
    const ASPECT = 210 / 340;
    const MIN_W = 150;
    const FLOOR_W = 110;
    const GAP = 12;
    const TOP_Y = 258;
    const STORY_RESERVE = 172;
    const frame = evaluateSailfishState(70);
    const layout = computeSailfishActorScreenCoords({ ...frame, billYawRad: 0 }, w, h);
    const k = layout.L / 166;
    const actionRight = layout.ballX + layout.ballR;
    const actionBottom = Math.max(layout.ballY + layout.ballR, layout.heroY + 16 * k);
    const maxBottom = h - STORY_RESERVE;
    const fitH = (maxBottom - TOP_Y) / ASPECT;

    // A: beside the action, left of the Hunt Card
    const besideRight = card.x - GAP;
    const besideW = Math.min(FULL_W, besideRight - (actionRight + GAP), fitH);
    // B: below the action and the Hunt Card, right-aligned
    const belowY = Math.max(actionBottom, card.y + card.h) + GAP;
    const belowW = Math.min(FULL_W, (maxBottom - belowY) / ASPECT, w - 32);

    if (besideW >= MIN_W && besideW >= belowW) {
      const tw = Math.floor(besideW);
      out = { x: besideRight - tw, y: TOP_Y, w: tw, h: Math.round(tw * ASPECT), replacesHuntCard: false };
    } else if (belowW >= MIN_W) {
      const tw = Math.floor(belowW);
      const th = Math.round(tw * ASPECT);
      out = { x: w - 16 - tw, y: Math.round(Math.min(belowY, maxBottom - th)), w: tw, h: th, replacesHuntCard: false };
    } else {
      // C: short window — take over the Hunt Card's column (card fades out while the inset is visible)
      const colRight = w - 16;
      const tw = Math.floor(Math.max(FLOOR_W, Math.min(FULL_W, colRight - (actionRight + GAP), fitH)));
      out = { x: colRight - tw, y: TOP_Y, w: tw, h: Math.round(tw * ASPECT), replacesHuntCard: true };
    }
  }
  if (_sailfishTopViewCache.size > 32) _sailfishTopViewCache.clear();
  _sailfishTopViewCache.set(key, out);
  return out;
}

/** Pure Ch 3 Top-View Inset rect for Episode 20 (see `sailfishTopViewLayout`). */
export function sailfishTopViewRect(
  w: number,
  h: number
): { x: number; y: number; w: number; h: number } {
  const { x, y, w: rw, h: rh } = sailfishTopViewLayout(w, h);
  return { x, y, w: rw, h: rh };
}

/**
 * Hunt Card opacity (0..1). It fades out only while the Top-View Inset has taken its column on a short
 * window, so the inset never sits on top of a visible card.
 */
export function sailfishHuntCardAlpha(topViewAlpha: number, w: number, h: number): number {
  return sailfishTopViewLayout(w, h).replacesHuntCard ? 1 - Math.max(0, Math.min(1, topViewAlpha)) : 1;
}

export function computeSailfishActorScreenCoords(
  ep: Pick<SailfishInvisibleSwordState, 'chapter' | 'heroX' | 'heroY' | 'heroPitchRad' | 'heroZoom' | 'sailRaise' | 'billYawRad'>,
  w: number,
  h: number
): SailfishActorScreenCoords {
  const safeW = Math.max(320, w);
  const safeH = Math.max(320, h);
  const mob = safeW < 700;
  const unit = Math.min(safeW, safeH);
  const baseL = Math.min(safeW * 0.28, mob ? 195 : 230);
  const L = baseL * ep.heroZoom;
  const k = L / 166;

  const heroX = safeW * (mob ? ep.heroX * 0.85 : ep.heroX);
  const heroY = safeH * (mob ? ep.heroY * 0.78 : ep.heroY);

  const cos = Math.cos(ep.heroPitchRad);
  const sin = Math.sin(ep.heroPitchRad);
  const pt = (u: number, v: number) => ({
    x: heroX + (u * cos - v * sin) * k,
    y: heroY + (u * sin + v * cos) * k,
  });

  const bl = 40 * Math.cos(ep.billYawRad);
  const by = 7 * Math.sin(ep.billYawRad);

  const sailPt = pt(10, -5 - 26 * (0.25 + 0.75 * ep.sailRaise));
  const billTipPt = pt(62 + bl, by);
  const teethPt = pt(62 + bl * 0.6, by * 0.6);
  const heartPt = pt(38, 4);
  const gillsPt = pt(45, 2);
  const stomachPt = pt(18, 3);

  const ballR = ep.chapter === 3 ? unit * 0.065 : ep.chapter === 0 ? unit * 0.095 : unit * 0.14;
  const ballX =
    ep.chapter === 0
      ? safeW * (mob ? 0.40 : 0.52)
      : ep.chapter === 3
        ? safeW * 0.50
        : billTipPt.x + ballR * 0.28;
  const ballY =
    ep.chapter === 0
      ? Math.max(58, safeH * 0.12) + unit * 0.20
      : ep.chapter === 3
        ? Math.max(58, safeH * 0.12) + unit * 0.22
        : billTipPt.y;

  const packX = ballX + ballR * 2.8;
  const packY = ballY - ballR * 0.2;
  const stragglerX = ballX + ballR * 2.4;
  const stragglerY = ballY + ballR * 1.4;

  return {
    L,
    heroX,
    heroY,
    sailX: sailPt.x,
    sailY: sailPt.y,
    billTipX: billTipPt.x,
    billTipY: billTipPt.y,
    teethX: teethPt.x,
    teethY: teethPt.y,
    heartX: heartPt.x,
    heartY: heartPt.y,
    gillsX: gillsPt.x,
    gillsY: gillsPt.y,
    stomachX: stomachPt.x,
    stomachY: stomachPt.y,
    ballX,
    ballY,
    ballR,
    packX,
    packY,
    stragglerX,
    stragglerY,
  };
}

export function createSailfishInvisibleSwordState(
  anchorX: number,
  sceneWidthPx = 1280,
  sceneHeightPx = 800
): SailfishInvisibleSwordState {
  const k = evaluateSailfishState(0);
  return {
    kind: 'sailfish_invisible_sword',
    elapsed: 0,
    duration: storyClockDuration('sailfish_invisible_sword', SAILFISH_DURATION_SEC),
    chapter: 0,
    completed: false,
    anchorX,
    lastChapterAnnounced: -1,
    sceneWidthPx: Math.max(320, sceneWidthPx),
    sceneHeightPx: Math.max(320, sceneHeightPx),
    depthM: k.depthM,
    pressureAtm: 1 + k.depthM / 10,
    localTempC: 26,
    heroX: k.heroX,
    heroY: k.heroY,
    heroPitchRad: k.heroPitchRad,
    heroZoom: k.heroZoom,
    sailRaise: k.sailRaise,
    darkFlash: k.darkFlash,
    billYawRad: k.billYawRad,
    ch3Beat: k.ch3Beat,
    strikeU: k.strikeU,
    rewindFlash: k.rewindFlash,
    topViewAlpha: k.topViewAlpha,
    slowMoBlend: k.slowMoBlend,
    stomachFill: k.stomachFill,
    attacksCount: k.attacksCount,
    catchesCount: k.catchesCount,
    activeAttackerIndex: k.activeAttackerIndex,
    activeAttackerSide: k.activeAttackerSide,
    attackerBadgeAlpha: k.attackerBadgeAlpha,
    mythBadgeAlpha: k.mythBadgeAlpha,
    heartPhase: 0,
    realSpeedSlashTriggered: false,
    rewindTriggered: false,
    slowMoSlashTriggered: false,
    heroCatchTriggered: false,
    phaseLabel: k.phaseLabel,
  };
}

export interface SailfishStepResult {
  chapterChanged: boolean;
  realSpeedSlashFired: boolean;
  rewindFired: boolean;
  slowMoSlashFired: boolean;
  heroCatchFired: boolean;
}

export function stepSailfishInvisibleSwordEpisode(
  ep: SailfishInvisibleSwordState,
  dt: number
): SailfishStepResult {
  const prevChapter = ep.chapter;
  ep.elapsed = Math.min(ep.duration, ep.elapsed + Math.max(0, dt));
  const storyT = getEpisodeStoryTime(ep);
  const k = evaluateSailfishState(storyT);

  ep.chapter = k.chapter;
  ep.depthM = k.depthM;
  ep.pressureAtm = 1 + k.depthM / 10;
  ep.heroX = k.heroX;
  ep.heroY = k.heroY;
  ep.heroPitchRad = k.heroPitchRad;
  ep.heroZoom = k.heroZoom;
  ep.sailRaise = k.sailRaise;
  ep.darkFlash = k.darkFlash;
  ep.billYawRad = k.billYawRad;
  ep.ch3Beat = k.ch3Beat;
  ep.strikeU = k.strikeU;
  ep.rewindFlash = k.rewindFlash;
  ep.topViewAlpha = k.topViewAlpha;
  ep.slowMoBlend = k.slowMoBlend;
  ep.stomachFill = k.stomachFill;
  ep.attacksCount = k.attacksCount;
  ep.catchesCount = k.catchesCount;
  ep.activeAttackerIndex = k.activeAttackerIndex;
  ep.activeAttackerSide = k.activeAttackerSide;
  ep.attackerBadgeAlpha = k.attackerBadgeAlpha;
  ep.mythBadgeAlpha = k.mythBadgeAlpha;
  ep.phaseLabel = k.phaseLabel;
  ep.heartPhase += Math.max(0, dt) * 1.2 * Math.PI * 2;
  ep.completed = ep.elapsed >= ep.duration;

  let realSpeedSlashFired = false;
  if (!ep.realSpeedSlashTriggered && storyT >= 60.8) {
    ep.realSpeedSlashTriggered = true;
    realSpeedSlashFired = true;
  }
  let rewindFired = false;
  if (!ep.rewindTriggered && storyT >= 63.4) {
    ep.rewindTriggered = true;
    rewindFired = true;
  }
  let slowMoSlashFired = false;
  if (!ep.slowMoSlashTriggered && storyT >= 69.0) {
    ep.slowMoSlashTriggered = true;
    slowMoSlashFired = true;
  }
  let heroCatchFired = false;
  if (!ep.heroCatchTriggered && storyT >= SAILFISH_HERO_CATCH_SEC) {
    ep.heroCatchTriggered = true;
    heroCatchFired = true;
  }

  return {
    chapterChanged: ep.chapter !== prevChapter,
    realSpeedSlashFired,
    rewindFired,
    slowMoSlashFired,
    heroCatchFired,
  };
}
