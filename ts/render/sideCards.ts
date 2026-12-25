import { getEpisodeCanvasExclusions } from '../episodes/canvasExclusions.js';
import { coralSpawningCardRect } from '../episodes/coralSpawning.js';
import { dolphinHuntCardRect } from '../episodes/dolphinMudRing.js';
import { humboldtCardRect } from '../episodes/humboldtSquidDoubleLife.js';
import { larvaceanCardRect } from '../episodes/larvaceanMucusPalace.js';
import { octopusBroodCardRect } from '../episodes/octopusLongWatch.js';
import { sailfishHuntCardRect, sailfishTopViewRect } from '../episodes/sailfishInvisibleSword.js';
import type { EpisodeState } from '../types.js';
import {
  cuttlefishTelemetryCardRect,
  electricRayTelemetryCardRect,
  gannetTelemetryCardRect,
  iguanaThermometerRect,
  mantisTelemetryCardRect,
  swordfishTempPanelRect,
  type EpisodeRenderContext,
} from './episodesShared.js';
import { isUprightPhone, sideCardAlpha, UPRIGHT_PHONE_PANEL_TOP_PX, type HudLayout, type HudRect } from './hudLayout.js';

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
  }
}

const ROW_STEP_PX = 18.5;

/** Where the side card is right now: small on an upright phone until the player opens it, else the full one. */
export function sideCardRect(ep: SideCardEpisode, w: number, h: number): HudRect {
  if (!isUprightPhone(w, h) || ep.sideCardOpen) return FULL_RECTS[ep.kind](w, h);
  const small = smallSideCard(ep);
  // One row still gives a finger 44 px
  const height = Math.max(44, 10.5 + small.rows.length * ROW_STEP_PX);
  return { x: w - small.w - 14, y: UPRIGHT_PHONE_PANEL_TOP_PX, w: small.w, h: height };
}

/** HUD clearance for wide replay signs, which have no room beside the card on upright phones: they go below it. */
export function hudBelowSideCard(hud: HudLayout | null | undefined, ep: SideCardEpisode, w: number, h: number): HudLayout | null {
  if (!hud || !isUprightPhone(w, h)) return hud ?? null;
  const card = sideCardRect(ep, w, h);
  return { ...hud, topInset: Math.max(hud.topInset, card.y + card.h) };
}

/** Boxes that badges and callouts keep clear of: `getEpisodeCanvasExclusions`, with the side card as it shows now. */
export function shownCanvasExclusions(ep: EpisodeState | null, w: number, h: number, sideCard = true): HudRect[] {
  if (!hasSideCard(ep)) return getEpisodeCanvasExclusions(ep, w, h, sideCard);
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
  if (hasSideCard(ep) && isUprightPhone(w, h)) {
    const rect = sideCardRect(ep, w, h);
    if (ep.sideCardOpen) drawFull();
    else drawSmallCard(ctx, rctx, rect, smallSideCard(ep).rows);
    drawCornerMark(ctx, rect.x, rect.y + rect.h, ep.sideCardOpen === true);
  } else {
    drawFull();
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
  rows.forEach(({ label, value, peak }, i) => {
    const rowY = firstY + i * ROW_STEP_PX;
    if (label) {
      ctx.textAlign = 'left';
      ctx.font = '700 11.5px Nunito, sans-serif';
      ctx.fillStyle = '#a9cbe0';
      ctx.fillText(label, x + 12, rowY);
    }
    ctx.textAlign = label ? 'right' : 'center';
    ctx.font = '800 12px Nunito, sans-serif';
    ctx.fillStyle = peak ? '#fde047' : '#f8fbff';
    ctx.fillText(value, label ? x + w - 12 : x + w / 2, rowY);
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
