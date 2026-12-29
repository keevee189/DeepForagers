/**
 * @fileoverview Phone-only corner placement and deferred drawing for big splash words.
 * Keeps splash words clear of labels, cards, and animals on upright and sideways phones
 * without moving or fading any label. Desktop and tablet keep the existing centered path.
 */

import type { EpisodeState, PopupCallout } from '../types.js';
import { drawSplashText } from './episodesShared.js';
import {
  isLandscapePhone,
  isLowFloorEpisode,
  isUprightPhone,
  sideCardAlpha,
  usableHudLayout,
  type HudLayout,
  type HudRect,
} from './hudLayout.js';
import { shownCanvasExclusions } from './sideCards.js';

export interface DeferredSplash {
  readonly text: string;
  readonly life: number;
  readonly obstacles: ReadonlyArray<HudRect>;
}

type Corner = 'br' | 'tl';

interface LockedCorner {
  corner: Corner;
  lastSeenAt: number;
}

const TOP_LEFT_BOTH_SCREENS = new Set<string>([
  'dolphin_mud_ring',
  'coral_spawning',
  'cuttlefish_hypnosis',
  'iguana_cold_dive',
]);

const TOP_LEFT_SIDEWAYS_ONLY = new Set<string>([
  'thresher_whip',
  'blue_whale_gulp',
]);

const STICKY_EXPIRE_SEC = 0.6;
const SIDE_MARGIN_PX = 24;
const SIDEWAYS_RIGHT_MARGIN_PX = 72;
const UPRIGHT_BOTTOM_OFFSET_PX = 200;
const UPRIGHT_TOP_Y_PX = 350;
const SIDEWAYS_BOTTOM_OFFSET_PX = 100;
const SIDEWAYS_TOP_Y_PX = 100;
const DIVE_STACK_GAP_PX = 6;
const CHEWY_FONT_FAMILY = 'Chewy, "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';

function isPhoneViewport(w: number, h: number): boolean {
  return isUprightPhone(w, h) || isLandscapePhone(w, h);
}

function rectsOverlap(a: HudRect, b: HudRect): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function firstCornerFor(episode: EpisodeState | null, sideways: boolean): Corner {
  if (!episode) return 'br';
  const kind = episode.kind;
  if (isLowFloorEpisode(kind) || TOP_LEFT_BOTH_SCREENS.has(kind)) return 'tl';
  if (sideways && TOP_LEFT_SIDEWAYS_ONLY.has(kind)) return 'tl';
  return 'br';
}

function measureWord(
  ctx: CanvasRenderingContext2D,
  text: string,
  basePx: number,
  maxW: number,
  minPx: number
): { fontPx: number; textW: number } {
  let fontPx = basePx;
  ctx.save();
  ctx.font = `400 ${fontPx}px ${CHEWY_FONT_FAMILY}`;
  let textW = ctx.measureText(text).width;
  if (textW > maxW && textW > 0) {
    fontPx = Math.max(minPx, Math.floor(fontPx * (maxW / textW)));
    ctx.font = `400 ${fontPx}px ${CHEWY_FONT_FAMILY}`;
    textW = ctx.measureText(text).width;
  }
  ctx.restore();
  return { fontPx, textW };
}

function boxForCorner(corner: Corner, textW: number, fontPx: number, w: number, h: number, sideways: boolean): { cx: number; cy: number; rect: HudRect } {
  const boxH = fontPx * 1.15;
  const cx = corner === 'tl'
    ? SIDE_MARGIN_PX + textW * 0.5
    : w - (sideways ? SIDEWAYS_RIGHT_MARGIN_PX : SIDE_MARGIN_PX) - textW * 0.5;
  const cy = sideways
    ? (corner === 'tl' ? SIDEWAYS_TOP_Y_PX : h - SIDEWAYS_BOTTOM_OFFSET_PX)
    : (corner === 'tl' ? UPRIGHT_TOP_Y_PX : h - UPRIGHT_BOTTOM_OFFSET_PX);
  return {
    cx,
    cy,
    rect: { x: cx - textW * 0.5, y: cy - boxH * 0.5, w: textW, h: boxH },
  };
}

export class PhoneSplashes {
  private readonly _queued: DeferredSplash[] = [];
  private readonly _chosen = new Map<string, LockedCorner>();
  private _lastW = 0;
  private _lastH = 0;
  private _lastTime = -Infinity;

  /** Queues a story's splash word on phones so it is drawn after labels and cards. Returns false elsewhere. */
  public queue(item: DeferredSplash, w: number, h: number): boolean {
    if (!isPhoneViewport(w, h)) return false;
    if (this._queued.some((q) => q.text === item.text)) return true;
    this._queued.push(item);
    return true;
  }

  /** Draws queued and popup splash words in free corners on phones. Returns false elsewhere. */
  public draw(
    ctx: CanvasRenderingContext2D,
    popups: readonly PopupCallout[],
    w: number,
    h: number,
    hud: HudLayout | null | undefined,
    baseObstacles: ReadonlyArray<HudRect>,
    episode: EpisodeState | null,
    xrayAlpha: number,
    timeSec: number,
    reducedMotion: boolean
  ): boolean {
    const queued = this._queued.splice(0);
    if (!isPhoneViewport(w, h)) return false;

    if (w !== this._lastW || h !== this._lastH || timeSec < this._lastTime - 0.05) {
      this._chosen.clear();
    }
    this._lastW = w;
    this._lastH = h;
    this._lastTime = timeSec;

    for (const [key, entry] of this._chosen) {
      if (timeSec - entry.lastSeenAt > STICKY_EXPIRE_SEC) this._chosen.delete(key);
    }

    const items: Array<{ text: string; life: number }> = [];
    const seen = new Set<string>();
    const allObs: HudRect[] = [
      ...(usableHudLayout(hud, w, h)?.obstacles ?? []),
      ...baseObstacles,
    ];
    for (const q of queued) {
      if (!seen.has(q.text)) {
        seen.add(q.text);
        items.push({ text: q.text, life: q.life });
      }
      for (const r of q.obstacles) allObs.push(r);
    }
    for (const pop of popups) {
      if (!seen.has(pop.text)) {
        seen.add(pop.text);
        items.push({ text: pop.text, life: pop.life });
      }
    }
    if (items.length === 0) return true;

    const sideways = isLandscapePhone(w, h);
    const sideCardShown = !sideways || sideCardAlpha(xrayAlpha, w, h) > 0.02;
    for (const r of shownCanvasExclusions(episode, w, h, sideCardShown)) allObs.push(r);

    const baseFontPx = sideways ? 32 : 22;
    const maxWordW = sideways ? Math.max(120, w * 0.5 - SIDEWAYS_RIGHT_MARGIN_PX) : Math.max(120, w - SIDE_MARGIN_PX * 2);
    const minFontPx = sideways ? 22 : 18;
    const preferred = firstCornerFor(episode, sideways);
    const alternate: Corner = preferred === 'br' ? 'tl' : 'br';

    const placedRects: HudRect[] = [];
    for (let i = 0; i < items.length; i++) {
      const item = items[i]!;
      const { fontPx, textW } = measureWord(ctx, item.text, baseFontPx, maxWordW, minFontPx);
      let cx: number;
      let cy: number;
      let rect: HudRect;

      if (!episode && i > 0 && placedRects.length > 0) {
        // Dives keep the animal across the middle/top-left; stack the second word directly above the first at bottom-right.
        const below = placedRects[placedRects.length - 1]!;
        const boxH = fontPx * 1.15;
        cx = w - (sideways ? SIDEWAYS_RIGHT_MARGIN_PX : SIDE_MARGIN_PX) - textW * 0.5;
        cy = below.y - DIVE_STACK_GAP_PX - boxH * 0.5;
        rect = { x: cx - textW * 0.5, y: cy - boxH * 0.5, w: textW, h: boxH };
      } else {
        const locked = this._chosen.get(item.text);
        let corner: Corner;
        if (locked) {
          corner = locked.corner;
          locked.lastSeenAt = timeSec;
        } else {
          const candidates: readonly Corner[] = [preferred, alternate];
          corner = preferred;
          for (const c of candidates) {
            const box = boxForCorner(c, textW, fontPx, w, h, sideways);
            const blocked = allObs.some((r) => rectsOverlap(box.rect, r))
              || placedRects.some((r) => rectsOverlap(box.rect, r));
            if (!blocked) {
              corner = c;
              break;
            }
          }
          this._chosen.set(item.text, { corner, lastSeenAt: timeSec });
        }
        const box = boxForCorner(corner, textW, fontPx, w, h, sideways);
        cx = box.cx;
        cy = box.cy;
        rect = box.rect;
      }

      placedRects.push(rect);
      const fadeOut = Math.min(1, Math.max(0, item.life) / 0.35);
      drawSplashText(ctx, item.text, cx, cy, w, fadeOut, reducedMotion, fontPx);
    }

    return true;
  }
}
