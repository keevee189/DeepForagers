/**
 * @fileoverview Renders on-animal encounter highlight circles and upright Chewy names,
 * plus the shared wordless `#46c8f5` dotted circle for story/danger splash targets.
 */

import { depthToScreenY } from '../data.js';
import { dvmSleepingPredatorPositions } from '../episodes/dvm.js';
import {
  ANIMAL_NAME_COOLDOWN_SEC,
  activateWaitingAnimalNames,
  animalNameAlpha,
  computeAnimalCircleRadius,
  isAnimalStillOnScreen,
  pickAnimalNameSide,
} from '../sim/animalNames.js';
import type { CreatureInstance, PopupCallout, SimulationState } from '../types.js';
import type { SplashTargetCircle } from './phoneSplash.js';
import {
  HUD_FALLBACK_TOP_INSET,
  hudFallbackBottomInset,
  isLandscapePhone,
  isUprightPhone,
  usableHudLayout,
  type HudLayout,
  type HudRect,
} from './hudLayout.js';
import { projectCreature25d } from './sceneMath.js';

export const ANIMAL_NAME_FONT_FAMILY =
  'Chewy, "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
export const HIGHLIGHT_CIRCLE_COLOR = 'rgba(70, 200, 245, 0.5)';
export const HIGHLIGHT_CIRCLE_LINE_WIDTH = 1.6;
export const HIGHLIGHT_CIRCLE_DASH: readonly number[] = [1.5, 4];

/** Font size in px: 16 on phones (upright or sideways), 18 on desktop and tablet. */
export function animalNameFontPx(viewportW: number, viewportH: number): number {
  return isUprightPhone(viewportW, viewportH) || isLandscapePhone(viewportW, viewportH) ? 16 : 18;
}

/** Draws the thin static dotted `#46c8f5` highlight circle (50% opaque) around a target. */
export function drawHighlightCircle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  alpha = 1
): void {
  const clamped = Math.max(0, Math.min(1, alpha));
  if (clamped <= 0.01) return;
  ctx.save();
  ctx.globalAlpha *= clamped;
  ctx.strokeStyle = HIGHLIGHT_CIRCLE_COLOR;
  ctx.lineWidth = HIGHLIGHT_CIRCLE_LINE_WIDTH;
  ctx.setLineDash([...HIGHLIGHT_CIRCLE_DASH]);
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

/** Draws a single animal name label using the splash's Chewy colours and 3 px dark edge, upright and static. */
function drawAnimalNameText(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  cy: number,
  fontPx: number,
  alpha: number
): void {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha *= Math.max(0, Math.min(1, alpha));
  ctx.translate(cx, cy);
  ctx.font = `400 ${fontPx}px ${ANIMAL_NAME_FONT_FAMILY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const halfH = fontPx * 0.6;
  const fill = ctx.createLinearGradient(0, -halfH, 0, halfH);
  fill.addColorStop(0, '#6fdcee');
  fill.addColorStop(0.5, '#2fb4e6');
  fill.addColorStop(1, '#4a74e0');

  ctx.lineJoin = 'round';
  ctx.miterLimit = 2;
  ctx.strokeStyle = '#071a33';
  ctx.lineWidth = 3;
  ctx.strokeText(text, 0, 0);

  ctx.fillStyle = fill;
  ctx.fillText(text, 0, 0);
  ctx.restore();
}

/**
 * Resolves 2.5D positions, promotes waiting animal names (rarest first, max 1 active, 3 s cooldown),
 * removes any active name whose animal has left the screen, and draws circles + names.
 */
export function drawAnimalNames(
  ctx: CanvasRenderingContext2D,
  state: SimulationState,
  viewportW: number,
  viewportH: number,
  hudLayout: HudLayout | null | undefined,
  obstacles: ReadonlyArray<HudRect>,
  inspectZoomT: number
): void {
  const list = state.animalNames;
  if (!list || list.length === 0) return;

  // Hide while the X-Ray zoom or any spotlight is active.
  if (inspectZoomT > 0.05 || state.activeSpotlight !== null) return;

  const creatureByUid = new Map<number, CreatureInstance>();
  for (const c of state.creatures) {
    if (c.uid !== undefined) creatureByUid.set(c.uid, c);
  }

  // Remove any active name whose creature is gone or has left the visible screen.
  const geomMap = new Map<
    number,
    { sx: number; sy: number; radius: number; textW: number; textH: number }
  >();

  const fontPx = animalNameFontPx(viewportW, viewportH);
  const textH = fontPx * 1.15;
  ctx.save();
  ctx.font = `400 ${fontPx}px ${ANIMAL_NAME_FONT_FAMILY}`;

  const dvmPos =
    state.episode?.kind === 'dvm'
      ? dvmSleepingPredatorPositions(
          state.episode.anchorX - state.cameraX,
          (depthM) => depthToScreenY(depthM, state.cameraDepth, state.pxPerMeter, viewportH),
          state.time
        )
      : null;

  for (let i = list.length - 1; i >= 0; i--) {
    const entry = list[i]!;
    if (entry.storyTarget) {
      let sx = NaN;
      let sy = NaN;
      let radius = entry.storyTarget.radiusPx;
      if (entry.storyTarget.episode === 'dvm' && dvmPos) {
        const key = entry.storyTarget.key as keyof typeof dvmPos.targets;
        const target = dvmPos.targets[key];
        if (target) {
          sx = target.x;
          sy = target.y;
          radius = target.radiusPx;
        }
      }
      if (!Number.isFinite(sx) || !Number.isFinite(sy)) {
        if (entry.active) state.animalNameCooldownSec = ANIMAL_NAME_COOLDOWN_SEC;
        list.splice(i, 1);
        continue;
      }
      if (entry.active && !isAnimalStillOnScreen(sx, sy, viewportW, viewportH)) {
        state.animalNameCooldownSec = ANIMAL_NAME_COOLDOWN_SEC;
        list.splice(i, 1);
        continue;
      }
      const textW = ctx.measureText(entry.text).width + 6;
      geomMap.set(entry.creatureUid, { sx, sy, radius, textW, textH });
      continue;
    }
    const c = creatureByUid.get(entry.creatureUid);
    if (!c) {
      if (entry.active) state.animalNameCooldownSec = ANIMAL_NAME_COOLDOWN_SEC;
      list.splice(i, 1);
      continue;
    }
    const { depthInfo, sx } = projectCreature25d(c, state.cameraX, viewportW);
    const sy = depthToScreenY(c.depth, state.cameraDepth, state.pxPerMeter, viewportH);
    if (entry.active && !isAnimalStillOnScreen(sx, sy, viewportW, viewportH)) {
      state.animalNameCooldownSec = ANIMAL_NAME_COOLDOWN_SEC;
      list.splice(i, 1);
      continue;
    }
    const radius = computeAnimalCircleRadius(c.data.size, depthInfo.scale);
    const textW = ctx.measureText(entry.text).width + 6;
    geomMap.set(entry.creatureUid, { sx, sy, radius, textW, textH });
  }
  ctx.restore();

  if (list.length === 0) return;

  const hud = usableHudLayout(hudLayout, viewportW, viewportH);
  const topInset = hud ? hud.topInset : HUD_FALLBACK_TOP_INSET;
  const bottomInset = hud ? hud.bottomInset : hudFallbackBottomInset(viewportW, viewportH);
  const allObstacles: HudRect[] = [
    ...(hud?.obstacles ?? []),
    ...obstacles,
  ];

  state.highlightedSpecies ??= new Set<string>();
  const spotlightBlocked =
    state.activeSpotlight !== null || (state.animalNameSpotlightCooldownSec ?? 0) > 0;
  activateWaitingAnimalNames(
    list,
    geomMap,
    viewportW,
    viewportH,
    topInset,
    bottomInset,
    allObstacles,
    state.highlightedSpecies,
    state.animalNameCooldownSec ?? 0,
    spotlightBlocked
  );

  for (const entry of list) {
    if (!entry.active || !entry.side) continue;
    const geom = geomMap.get(entry.creatureUid);
    if (!geom) continue;
    const alpha = animalNameAlpha(entry.elapsedSec);
    if (alpha <= 0.01) continue;
    const placed = pickAnimalNameSide(
      geom.sx,
      geom.sy,
      geom.radius,
      geom.textW,
      geom.textH,
      viewportW,
      viewportH,
      topInset,
      bottomInset,
      allObstacles,
      entry.side
    );
    if (!placed) continue;
    entry.side = placed.side;
    drawHighlightCircle(ctx, geom.sx, geom.sy, geom.radius, alpha);
    drawAnimalNameText(ctx, entry.text, placed.cx, placed.cy, fontPx, alpha);
  }
}

/** Resolves screen-space highlight circles for popups carrying a `target`. */
export function resolvePopupTargetCircles(
  popups: readonly PopupCallout[],
  state: SimulationState | null,
  cameraX: number,
  cameraDepth: number,
  pxPerMeter: number,
  viewportW: number,
  viewportH: number
): Map<PopupCallout, SplashTargetCircle> {
  const out = new Map<PopupCallout, SplashTargetCircle>();
  if (!state) return out;
  for (const pop of popups) {
    if (!pop.target) continue;
    if (pop.target.kind === 'creature') {
      const uid = pop.target.uid;
      const c = state.creatures.find((cr) => cr.uid === uid);
      if (!c) continue;
      const { depthInfo, sx } = projectCreature25d(c, cameraX, viewportW);
      const sy = depthToScreenY(c.depth, cameraDepth, pxPerMeter, viewportH);
      out.set(pop, { x: sx, y: sy, r: computeAnimalCircleRadius(c.data.size, depthInfo.scale) });
    } else {
      const sx = pop.target.x - cameraX;
      const sy = depthToScreenY(pop.target.depth, cameraDepth, pxPerMeter, viewportH);
      out.set(pop, { x: sx, y: sy, r: pop.target.radiusPx });
    }
  }
  return out;
}
