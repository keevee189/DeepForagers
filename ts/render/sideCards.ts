import { getEpisodeCanvasExclusions } from '../episodes/canvasExclusions.js';
import { hammerheadHeartWords } from '../episodes/hammerheadBreathHold.js';
import { coralSpawningCardRect } from '../episodes/coralSpawning.js';
import { dolphinHuntCardRect } from '../episodes/dolphinMudRing.js';
import { humboldtCardRect } from '../episodes/humboldtSquidDoubleLife.js';
import { larvaceanCardRect } from '../episodes/larvaceanMucusPalace.js';
import { octopusBroodCardRect } from '../episodes/octopusLongWatch.js';
import { sailfishHuntCardRect, sailfishTopViewRect } from '../episodes/sailfishInvisibleSword.js';
import type { EpisodeState } from '../types.js';
import { canvasPanelCadence } from '../ui/panelCadence.js';
import {
  cuttlefishTelemetryCardRect,
  electricRayTelemetryCardRect,
  gannetTelemetryCardRect,
  hammerheadTelemetryCardRect,
  iguanaThermometerRect,
  mantisTelemetryCardRect,
  swordfishTempPanelRect,
  type EpisodeRenderContext,
} from './episodesShared.js';
import {
  isCompactCanvas,
  isLandscapePhone,
  isUprightPhone,
  replayPillTopY,
  landscapePhoneRightCardY,
  sideCardAlpha,
  UPRIGHT_PHONE_PANEL_TOP_PX,
  type HudLayout,
  type HudRect,
} from './hudLayout.js';

/**
 * Side cards on upright phones (`plans/features/phone-view` §4): a story starts with a small card that keeps its
 * most telling numbers, a tap opens the full card and another tap shrinks it. The manta has its own (`mantaPanels.ts`).
 */

/** `label` is empty for a line of its own; `peak` marks a held record value. */
export interface SideCardRow {
  readonly label: string;
  readonly value: string;
  readonly peak?: boolean;
}

interface SmallCard {
  /** What a screen reader calls the card. */
  readonly name: string;
  readonly w: number;
  readonly rows: readonly SideCardRow[];
}

type FullRect = (w: number, h: number) => HudRect;

const FULL_RECTS = {
  gannet_plunge_dive: gannetTelemetryCardRect,
  cuttlefish_hypnosis: cuttlefishTelemetryCardRect,
  mantis_shrimp_strike: mantisTelemetryCardRect,
  electric_ray_battery: electricRayTelemetryCardRect,
  iguana_cold_dive: iguanaThermometerRect,
  swordfish_bullet_time: swordfishTempPanelRect,
  sailfish_invisible_sword: sailfishHuntCardRect,
  octopus_long_watch: octopusBroodCardRect,
  humboldt_squid_double_life: humboldtCardRect,
  larvacean_mucus_palace: larvaceanCardRect,
  coral_spawning: coralSpawningCardRect,
  dolphin_mud_ring: dolphinHuntCardRect,
  hammerhead_breath_hold: (w, h) => hammerheadTelemetryCardRect(w, h) ?? { x: w - 158, y: UPRIGHT_PHONE_PANEL_TOP_PX, w: 144, h: 246 },
} satisfies Partial<Record<EpisodeState['kind'], FullRect>>;

export type SideCardEpisode = Extract<EpisodeState, { kind: keyof typeof FULL_RECTS }>;

export function hasSideCard(ep: EpisodeState | null | undefined): ep is SideCardEpisode {
  return ep != null && ep.kind in FULL_RECTS;
}

const row = (label: string, value: string, peak = false): SideCardRow => ({ label, value, peak });

/** The numbers that stay in the small card, with the same words and values as in the full one. */
export function smallSideCard(ep: SideCardEpisode): SmallCard {
  switch (ep.kind) {
    case 'gannet_plunge_dive': {
      const peak = ep.chapter === 1 && ep.ch2Beat === 'real_speed' && ep.impactU >= 0.95;
      return {
        name: 'Flight numbers',
        w: 142,
        rows: [
          row(ep.altM >= 0 ? 'Altitude' : 'Depth', `${ep.altM >= 0 ? '+' : ''}${ep.altM.toFixed(1)} m`),
          row('Speed', peak ? '98 km/h PK' : `${Math.round(ep.speedKmh)} km/h`, peak),
          row('Impact', peak ? '19.0 g PK' : `${ep.gForce.toFixed(1)} g`, peak),
        ],
      };
    }
    case 'cuttlefish_hypnosis': {
      const peak = ep.chapter === 2 && ep.ch3Beat === 'real_speed' && ep.strikeU >= 0.95;
      const rows =
        ep.chapter === 2
          ? [
              row('Harpoon', peak ? '25 ms PK' : ep.strikeU > 0.01 ? `${ep.strikeMs.toFixed(1)} ms` : 'Coiled', peak),
              row('Club Speed', peak ? '15.0 m/s PK' : `${ep.clubSpeedMps.toFixed(1)} m/s`, peak),
            ]
          : [row('Cuttlebone', `${ep.cuttleboneGasPct}% Gas`), row('3 Hearts', `${Math.round(ep.bpm)} bpm`)];
      return { name: 'Cuttlefish numbers', w: 156, rows };
    }
    case 'mantis_shrimp_strike': {
      const peak = ep.chapter === 2 && ep.ch3Beat === 'real_speed' && ep.strikeU >= 0.95;
      return {
        name: 'Strike numbers',
        w: 162,
        rows: [
          row('Club Speed', peak ? '23.0 m/s PK' : `${ep.clubSpeedMps.toFixed(1)} m/s`, peak),
          row('Impact Force', peak ? '1,500 N PK' : `${Math.round(ep.impactForceN).toLocaleString()} N`, peak),
          row('Cavitation', peak ? '4,700°C PK' : `${Math.round(ep.cavTempC).toLocaleString()}°C`, peak),
        ],
      };
    }
    case 'electric_ray_battery':
      return {
        name: 'Battery numbers',
        w: 146,
        rows: [row('Voltage', `${Math.round(ep.voltageV)} V`), row('Battery Charge', `${Math.round(ep.chargePct)}%`)],
      };
    case 'iguana_cold_dive':
      return { name: 'Body heat', w: 116, rows: [row('Body', `${ep.bodyTempC.toFixed(1)}°C`), row('Water', `${ep.waterTempC}°C`)] };
    case 'swordfish_bullet_time':
      return { name: 'Temperatures', w: 108, rows: [row('Eye', `${ep.eyeTempC.toFixed(1)}°`), row('Water', `${ep.waterTempC.toFixed(1)}°`)] };
    case 'sailfish_invisible_sword':
      return {
        name: 'Hunt numbers',
        w: 104,
        rows: [row('', (['6 Hunters', '0 Flinch', '~6 m/s', `${ep.attacksCount} Attacks`] as const)[ep.chapter])],
      };
    case 'octopus_long_watch':
      return {
        name: 'Brood numbers',
        w: 146,
        rows: (
          [
            [row('Meals', 'Hunting')],
            [row('Eggs', '~50,000'), row('Meals', 'Stopped')],
            [row('Time', 'Months pass'), row('Meals', 'None')],
            [row('Hatching', 'Tonight'), row('Meals', 'None')],
          ] as const
        )[ep.chapter],
      };
    case 'humboldt_squid_double_life':
      return { name: 'Hunt numbers', w: 146, rows: [row('Oxygen', ep.oxygenLabel), row('Lanternfish', `${ep.catchesCount} / 1`)] };
    case 'larvacean_mucus_palace':
      return ep.chapter === 3
        ? { name: 'Sinking house', w: 178, rows: [row('Sinks', 'can reach ~800 m/day')] }
        : {
            name: 'House and flow',
            w: 146,
            // Chapter 1 has no flow yet, so only the title stands there
            rows: [ep.chapter === 0 ? row('', 'House & Flow') : row('Flow', ep.chapter === 2 ? 'slowing…' : 'typical ~43 L/h')],
          };
    case 'coral_spawning':
      return { name: 'Spawning numbers', w: 172, rows: [row('Lunar window', 'Nights 1–6'), row('', ep.phaseLabel)] };
    case 'dolphin_mud_ring':
      return { name: 'Hunt numbers', w: 178, rows: [row('Mullet Caught', `${ep.mulletCaught}`), row('Ring Size', ep.ringStageLabel)] };
    case 'hammerhead_breath_hold':
      return {
        name: 'Thermal thermos',
        w: 132,
        rows: [row('Heart', hammerheadHeartWords(ep.bpm)), row('Core', `${ep.coreTempC.toFixed(1)}°C`)],
      };
  }
}

export type PhoneOnlyCardKind =
  | 'blue_whale_gulp'
  | 'whalefall'
  | 'bubble_net'
  | 'orca_wave_wash'
  | 'thresher_whip'
  | 'barreleye_thief'
  | 'brinicle'
  | 'brine_pool'
  | 'hydrothermal';

/** Phone-only non-tappable small cards for stories whose desktop data lives in the left card (`mobile-panels` §3). */
export function phoneOnlySmallCard(ep: EpisodeState, w: number, h: number): SmallCard | null {
  if (!isCompactCanvas(w, h)) return null;
  switch (ep.kind) {
    case 'blue_whale_gulp':
      return {
        name: 'Whale numbers',
        w: 146,
        rows: [row('Heart', `${Math.round(ep.heartBpm)} bpm`), row('Speed', `${ep.speedMps.toFixed(1)} m/s`)],
      };
    case 'whalefall':
      return { name: 'Whale fall stage', w: 204, rows: [row('', ep.timeLapseLabel)] };
    case 'bubble_net':
      return { name: 'Bubble expansion', w: 158, rows: [row('Bubbles', `${ep.boyleExpansionFactor.toFixed(1)}× bigger`)] };
    case 'orca_wave_wash':
      // Upright phones already show Pass, Crest and Floe % in `.mobile-telemetry-bar`.
      if (!isLandscapePhone(w, h)) return null;
      return { name: 'Ice floe', w: 126, rows: [row('Ice floe', `${Math.round(ep.floeRemainingPct)}%`)] };
    case 'thresher_whip':
      return { name: 'Tail speed', w: 152, rows: [row('Tail speed', `${Math.round(ep.tipSpeedKmh)} km/h`)] };
    case 'barreleye_thief':
      return { name: 'Eye angle', w: 112, rows: [row('Eyes', `${Math.round(ep.eyePitchDeg)}°`)] };
    case 'brinicle':
      return {
        name: 'Brinicle numbers',
        w: 142,
        rows: [row('Brine', `${ep.brineTempC.toFixed(1)}°C`), row('Salt', `${Math.round(ep.brineSalinityPsu)} PSU`)],
      };
    case 'brine_pool':
      return { name: 'Brine salinity', w: 132, rows: [row('Salt', `${Math.round(ep.brineSalinityPsu)} PSU`)] };
    case 'hydrothermal':
      return { name: 'Vent temperature', w: 120, rows: [row('Vent', `${Math.round(ep.orificeTempC)}°C`)] };
    default:
      return null;
  }
}

export function smallCardHeight(rowCount: number): number {
  return Math.max(44, 10.5 + rowCount * ROW_STEP_PX);
}

/** Top Y for landscape-phone small cards that clear right-side insets or X-Ray callout cards (`mobile-panels` M1–M3). */
const LANDSCAPE_PHONE_TOP_RIGHT_PANEL_Y = 58;

/** Screen rect of a phone-only small card (top-right upright, right-centered sideways), or `null` when absent. */
export function phoneOnlySmallCardRect(ep: EpisodeState, w: number, h: number): HudRect | null {
  const card = phoneOnlySmallCard(ep, w, h);
  if (!card) return null;
  const height = smallCardHeight(card.rows.length);
  const topRightLandscape =
    ep.kind === 'barreleye_thief' || ep.kind === 'brine_pool' || ep.kind === 'hydrothermal';
  const y = isLandscapePhone(w, h)
    ? topRightLandscape
      ? LANDSCAPE_PHONE_TOP_RIGHT_PANEL_Y
      : landscapePhoneRightCardY(h, height)
    : UPRIGHT_PHONE_PANEL_TOP_PX;
  return { x: w - card.w - 14, y, w: card.w, h: height };
}

/** Draws a phone-only non-tappable small card (no corner mark, X-Ray-only when sideways). */
export function drawPhoneOnlySmallCard(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: EpisodeState,
  xrayAlpha: number,
  w: number,
  h: number
): void {
  const card = phoneOnlySmallCard(ep, w, h);
  const rect = phoneOnlySmallCardRect(ep, w, h);
  if (!card || !rect) return;
  const alpha = sideCardAlpha(xrayAlpha, w, h);
  if (alpha <= 0.02) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  drawSmallCard(ctx, rctx, rect, card.rows);
  ctx.restore();
}

const ROW_STEP_PX = 18.5;

/** Where the side card is right now: small on an upright phone until the player opens it, small for hammerhead sideways, else the full one. */
export function sideCardRect(ep: SideCardEpisode, w: number, h: number): HudRect {
  const smallOnly = (isUprightPhone(w, h) && !ep.sideCardOpen) || (ep.kind === 'hammerhead_breath_hold' && isLandscapePhone(w, h));
  if (!smallOnly) return FULL_RECTS[ep.kind](w, h);
  const small = smallSideCard(ep);
  // One row still gives a finger 44 px
  const height = smallCardHeight(small.rows.length);
  const y = isLandscapePhone(w, h) ? landscapePhoneRightCardY(h, height) : UPRIGHT_PHONE_PANEL_TOP_PX;
  return { x: w - small.w - 14, y, w: small.w, h: height };
}

/** HUD clearance for wide replay signs, which have no room beside the card on upright phones: they go below it. */
export function hudBelowSideCard(hud: HudLayout | null | undefined, ep: SideCardEpisode, w: number, h: number): HudLayout | null {
  if (!hud || !isUprightPhone(w, h)) return hud ?? null;
  const card = sideCardRect(ep, w, h);
  return { ...hud, topInset: Math.max(hud.topInset, card.y + card.h) };
}

/**
 * HUD clearance for the replay signs of an animal that lies on a low floor. The usual place is just above the Story
 * Panel. Where that is over the floor line (`floorY`), the animal is there, so the sign goes above it and its labels:
 * `topY` is the top of that zone.
 */
export function hudAboveFloorHero(hud: HudLayout | null, floorY: number, topY: number, w: number, h: number): HudLayout | null {
  if (!hud || replayPillTopY(hud, w, h) > floorY + 30) return hud;
  return { ...hud, obstacles: [...hud.obstacles, { x: 0, y: topY, w, h: h - topY }] };
}

/** On phones, the body of an animal on a low floor as a box that X-Ray labels keep clear of; wider screens have room. */
export function floorHeroExclusion(body: HudRect, w: number, h: number): HudRect[] {
  return isUprightPhone(w, h) || isLandscapePhone(w, h) ? [body] : [];
}

/** Boxes that badges and callouts keep clear of: `getEpisodeCanvasExclusions`, with the side card or phone-only card as it shows now. */
export function shownCanvasExclusions(ep: EpisodeState | null, w: number, h: number, sideCard = true): HudRect[] {
  if (!ep) return getEpisodeCanvasExclusions(ep, w, h, sideCard);
  if (!hasSideCard(ep)) {
    const boxes = getEpisodeCanvasExclusions(ep, w, h, sideCard);
    if (!sideCard) return boxes;
    const phoneRect = phoneOnlySmallCardRect(ep, w, h);
    return phoneRect ? [...boxes, phoneRect] : boxes;
  }
  if (!isUprightPhone(w, h)) {
    const boxes = getEpisodeCanvasExclusions(ep, w, h, sideCard);
    return sideCard ? [...boxes, sideCardRect(ep, w, h)] : boxes;
  }
  const card = sideCardRect(ep, w, h);
  return ep.kind === 'sailfish_invisible_sword' && ep.topViewAlpha > 0.05 ? [card, sailfishTopViewRect(w, h)] : [card];
}

/** Draws a story's side card as this screen shows it: the small one, or the full one through `drawFull`. */
export function drawSideCard(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: EpisodeState,
  xrayAlpha: number,
  w: number,
  h: number,
  drawFull: () => void
): void {
  const alpha = sideCardAlpha(xrayAlpha, w, h);
  if (alpha <= 0.02) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  const drawFullThrottled = (): void => {
    // Throttle continuously changing numbers inside every story's big side card to ≤ 2 Hz (`Q8` / M4)
    // while leaving gauges, bars, sparklines, and waveforms smooth at 60 FPS.
    const nowSec = rctx.sceneTimeSec ?? 0;
    const ctxKey = rctx.sceneCtxKey ?? ep.kind;
    const hadOwnFillText = Object.prototype.hasOwnProperty.call(ctx, 'fillText');
    const origFillText = ctx.fillText;
    let callIdx = 0;
    ctx.fillText = function throttledFillText(text: string, tx: number, ty: number, maxWidth?: number): void {
      const idx = callIdx++;
      const shown = /\d/.test(text)
        ? canvasPanelCadence.sample(`${ctxKey}|big:${idx}`, text, nowSec, ctxKey)
        : text;
      if (maxWidth !== undefined) origFillText.call(this, shown, tx, ty, maxWidth);
      else origFillText.call(this, shown, tx, ty);
    };
    try {
      drawFull();
    } finally {
      if (hadOwnFillText) ctx.fillText = origFillText;
      else delete (ctx as Partial<CanvasRenderingContext2D>).fillText;
    }
  };
  if (hasSideCard(ep) && isUprightPhone(w, h)) {
    const rect = sideCardRect(ep, w, h);
    if (ep.sideCardOpen) drawFullThrottled();
    else drawSmallCard(ctx, rctx, rect, smallSideCard(ep).rows);
    drawCornerMark(ctx, rect.x, rect.y + rect.h, ep.sideCardOpen === true);
  } else if (ep.kind === 'hammerhead_breath_hold' && isLandscapePhone(w, h)) {
    drawSmallCard(ctx, rctx, sideCardRect(ep, w, h), smallSideCard(ep).rows);
  } else {
    drawFullThrottled();
  }
  ctx.restore();
}

export function drawSmallCard(ctx: CanvasRenderingContext2D, rctx: EpisodeRenderContext, { x, y, w, h }: HudRect, rows: readonly SideCardRow[]): void {
  ctx.save();
  rctx.roundRect(ctx, x, y, w, h, 12);
  ctx.fillStyle = 'rgba(4, 12, 28, 0.72)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(110, 231, 224, 0.30)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.textBaseline = 'middle';
  const firstY = y + h / 2 - ((rows.length - 1) * ROW_STEP_PX) / 2;
  const nowSec = rctx.sceneTimeSec ?? 0;
  const ctxKey = rctx.sceneCtxKey ?? '';
  rows.forEach(({ label, value, peak }, i) => {
    const rowY = firstY + i * ROW_STEP_PX;
    if (label) {
      ctx.textAlign = 'left';
      ctx.font = '700 11.5px Nunito, sans-serif';
      ctx.fillStyle = '#a9cbe0';
      ctx.fillText(label, x + 12, rowY);
    }
    const shown = canvasPanelCadence.sample(`${ctxKey}|${label || i}`, value, nowSec, ctxKey);
    ctx.textAlign = label ? 'right' : 'center';
    ctx.font = '800 12px Nunito, sans-serif';
    ctx.fillStyle = peak ? '#fde047' : '#f8fbff';
    ctx.fillText(shown, label ? x + w - 12 : x + w / 2, rowY);
  });
  ctx.restore();
}

/** Small round mark on a panel's corner: arrows pointing apart open it, arrows pointing together shrink it. */
export function drawCornerMark(ctx: CanvasRenderingContext2D, x: number, y: number, open: boolean): void {
  ctx.save();
  ctx.fillStyle = '#0b2740';
  ctx.strokeStyle = 'rgba(56, 232, 255, 0.75)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(x, y, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#e6f6ff';
  ctx.lineWidth = 1.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (const side of [1, -1]) {
    const tip = open ? 1.2 : 4.2;
    const back = open ? 4.2 : 1.2;
    ctx.moveTo(x + side * back, y - side * tip);
    ctx.lineTo(x + side * tip, y - side * tip);
    ctx.lineTo(x + side * tip, y - side * back);
  }
  ctx.stroke();
  ctx.restore();
}
