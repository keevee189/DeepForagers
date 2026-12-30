/**
 * @fileoverview Phone-only corner placement and deferred drawing for big splash words.
 * Keeps splash words clear of labels, cards, and animals on upright and sideways phones
 * without moving or fading any label. Desktop and tablet keep the existing centered path.
 */

import type { EpisodeState, PopupCallout } from '../types.js';
import { drawHighlightCircle } from './animalNames.js';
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

export interface SplashTargetCircle {
  readonly x: number;
  readonly y: number;
  readonly r: number;
}

export interface DeferredSplash {
  readonly text: string;
  readonly life: number;
  readonly obstacles: ReadonlyArray<HudRect>;
  readonly targetCircle?: SplashTargetCircle;
}

type Corner = 'br' | 'tl';

interface ActiveSplash {
  readonly text: string;
  readonly startedAt: number;
  readonly fromQueue: boolean;
  endsAt: number;
  readonly corner: Corner;
  targetCircle?: SplashTargetCircle;
}

interface PendingSplash {
  readonly text: string;
  readonly life: number;
  readonly fromQueue: boolean;
  readonly targetCircle?: SplashTargetCircle;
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

const MIN_SHOW_SEC = 1.0;
const POPUP_LIFE_SEC = 3.0;
const TIME_JUMP_BACK_SEC = 0.05;
const TIME_JUMP_FORWARD_SEC = 0.6;
const SIDE_MARGIN_PX = 24;
const SIDEWAYS_RIGHT_MARGIN_PX = 72;
const UPRIGHT_BOTTOM_OFFSET_PX = 200;
const UPRIGHT_TOP_Y_PX = 350;
const SIDEWAYS_BOTTOM_OFFSET_PX = 100;
const SIDEWAYS_TOP_Y_PX = 100;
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
  private _active: ActiveSplash | null = null;
  private readonly _pending: PendingSplash[] = [];
  private readonly _retired = new Set<string>();
  private _lastW = 0;
  private _lastH = 0;
  private _lastTime = -Infinity;

  /** Queues a story's splash word on phones so it is drawn after labels and cards. Returns false elsewhere. */
  public queue(item: DeferredSplash, w: number, h: number): boolean {
    if (!isPhoneViewport(w, h)) return false;
    const existing = this._queued.find((q) => q.text === item.text);
    if (existing) return true;
    this._queued.push(item);
    return true;
  }

  /** Draws at most one splash word at a time on phones. Returns false elsewhere. */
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
    reducedMotion: boolean,
    popupTargetCircles?: ReadonlyMap<PopupCallout, SplashTargetCircle>
  ): boolean {
    const queued = this._queued.splice(0);
    if (!isPhoneViewport(w, h)) return false;

    const jumped = this._lastTime !== -Infinity
      && (timeSec < this._lastTime - TIME_JUMP_BACK_SEC || timeSec - this._lastTime > TIME_JUMP_FORWARD_SEC);
    if (w !== this._lastW || h !== this._lastH || jumped) {
      this._active = null;
      this._pending.length = 0;
      this._retired.clear();
    }
    this._lastW = w;
    this._lastH = h;
    this._lastTime = timeSec;

    const items: PendingSplash[] = [];
    const seen = new Set<string>();
    const allObs: HudRect[] = [
      ...(usableHudLayout(hud, w, h)?.obstacles ?? []),
      ...baseObstacles,
    ];
    for (const q of queued) {
      if (!seen.has(q.text)) {
        seen.add(q.text);
        items.push({ text: q.text, life: q.life, fromQueue: true, ...(q.targetCircle && { targetCircle: q.targetCircle }) });
      }
      for (const r of q.obstacles) allObs.push(r);
    }
    for (const pop of popups) {
      if (!seen.has(pop.text)) {
        seen.add(pop.text);
        const targetCircle = popupTargetCircles?.get(pop);
        items.push({ text: pop.text, life: pop.life, fromQueue: false, ...(targetCircle && { targetCircle }) });
      }
    }

    // Forget retired words once they are no longer alive in the incoming list, so a later occurrence can show.
    for (const text of this._retired) {
      if (!seen.has(text)) this._retired.delete(text);
    }

    const incomingByText = new Map<string, PendingSplash>();
    for (const item of items) {
      incomingByText.set(item.text, item);
      if (this._retired.has(item.text)) continue;
      if (this._active?.text === item.text) continue;
      if (this._pending.some((p) => p.text === item.text)) continue;
      this._pending.push(item);
    }

    if (this._active) {
      const incoming = incomingByText.get(this._active.text);
      if (this._active.fromQueue && incoming) {
        this._active.endsAt = timeSec + Math.max(0, incoming.life);
      }
      this._active.targetCircle = incoming?.targetCircle;
      const expired = timeSec >= this._active.endsAt - 1e-6;
      const canReplace = this._pending.length > 0 && timeSec - this._active.startedAt >= MIN_SHOW_SEC - 1e-6;
      if (expired || canReplace) {
        if (seen.has(this._active.text)) this._retired.add(this._active.text);
        this._active = null;
      }
    }

    const sideways = isLandscapePhone(w, h);
    const baseFontPx = sideways ? 32 : 22;
    const maxWordW = sideways ? Math.max(120, w * 0.5 - SIDEWAYS_RIGHT_MARGIN_PX) : Math.max(120, w - SIDE_MARGIN_PX * 2);
    const minFontPx = sideways ? 22 : 18;

    if (!this._active && this._pending.length > 0) {
      const next = this._pending.shift()!;
      const { fontPx, textW } = measureWord(ctx, next.text, baseFontPx, maxWordW, minFontPx);
      let corner: Corner = 'br';
      if (episode) {
        const sideCardShown = !sideways || sideCardAlpha(xrayAlpha, w, h) > 0.02;
        for (const r of shownCanvasExclusions(episode, w, h, sideCardShown)) allObs.push(r);
        const preferred = firstCornerFor(episode, sideways);
        const alternate: Corner = preferred === 'br' ? 'tl' : 'br';
        corner = preferred;
        for (const c of [preferred, alternate] as const) {
          const box = boxForCorner(c, textW, fontPx, w, h, sideways);
          if (!allObs.some((r) => rectsOverlap(box.rect, r))) {
            corner = c;
            break;
          }
        }
      }
      const freshTc = incomingByText.get(next.text)?.targetCircle ?? next.targetCircle;
      this._active = {
        text: next.text,
        startedAt: timeSec,
        fromQueue: next.fromQueue,
        endsAt: timeSec + (next.fromQueue ? Math.max(0, next.life) : POPUP_LIFE_SEC),
        corner,
        ...(freshTc && { targetCircle: freshTc }),
      };
    }

    if (!this._active) return true;

    const { fontPx, textW } = measureWord(ctx, this._active.text, baseFontPx, maxWordW, minFontPx);
    const box = boxForCorner(this._active.corner, textW, fontPx, w, h, sideways);
    const incoming = incomingByText.get(this._active.text);
    const life = this._active.fromQueue && incoming
      ? incoming.life
      : Math.max(0, this._active.endsAt - timeSec);
    const fadeOut = Math.min(1, Math.max(0, life) / 0.35);
    const tc = this._active.targetCircle;
    if (tc && tc.x >= 0 && tc.x <= w && tc.y >= 0 && tc.y <= h) {
      drawHighlightCircle(ctx, tc.x, tc.y, tc.r, fadeOut);
    }
    drawSplashText(ctx, this._active.text, box.cx, box.cy, w, fadeOut, reducedMotion, fontPx);
    return true;
  }
}
