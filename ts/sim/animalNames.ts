/**
 * @fileoverview Pure rarity, queueing, timing, and placement rules for on-animal encounter names.
 * Replaces big animal-name splashes with small Chewy labels anchored to a dotted circle on the animal.
 */

import { ANIMAL_NAME_COOLDOWN_SEC } from '../data.js';
import type { HudRect } from '../render/hudLayout.js';
import type {
  AnimalNameHighlight,
  AnimalNameSide,
  CreatureInstance,
  SimulationState,
  WildlifeItem,
} from '../types.js';

export { ANIMAL_NAME_COOLDOWN_SEC };
export const MAX_ACTIVE_ANIMAL_NAMES = 1;
export const ANIMAL_NAME_LIFETIME_SEC = 3.5;
export const ANIMAL_NAME_FADE_IN_SEC = 0.2;
export const ANIMAL_NAME_FADE_OUT_SEC = 0.35;
export const ANIMAL_NAME_MAX_WAIT_SEC = 8.0;
export const ANIMAL_NAME_EDGE_MARGIN_PX = 24;
export const ANIMAL_NAME_GAP_PX = 8;
export const ANIMAL_NAME_MIN_RADIUS_PX = 24;
export const ANIMAL_NAME_SCREEN_PAD_PX = 8;

/** Computes the rarity rank (1 = rarest midnight unknown, 6 = most common sunlight well-known). */
export function computeAnimalRarity(
  item: Pick<WildlifeItem, 'minDepth' | 'wellKnown'>
): 1 | 2 | 3 | 4 | 5 | 6 {
  if (item.minDepth >= 1000) return item.wellKnown ? 2 : 1;
  if (item.minDepth >= 200) return item.wellKnown ? 4 : 3;
  return item.wellKnown ? 6 : 5;
}

/** Computes the dotted highlight circle radius around a creature, respecting its 2.5D scale. */
export function computeAnimalCircleRadius(baseSizePx: number, scale = 1): number {
  return Math.max(ANIMAL_NAME_MIN_RADIUS_PX, (baseSizePx + 8) * scale);
}

/** Computes the fade-in (0.2 s) / hold / fade-out (0.35 s) opacity over the 3.5 s active window. */
export function animalNameAlpha(elapsedSec: number): number {
  if (elapsedSec < 0 || elapsedSec >= ANIMAL_NAME_LIFETIME_SEC) return 0;
  if (elapsedSec < ANIMAL_NAME_FADE_IN_SEC) {
    return elapsedSec / ANIMAL_NAME_FADE_IN_SEC;
  }
  const remaining = ANIMAL_NAME_LIFETIME_SEC - elapsedSec;
  if (remaining < ANIMAL_NAME_FADE_OUT_SEC) {
    return remaining / ANIMAL_NAME_FADE_OUT_SEC;
  }
  return 1;
}

/** True when the circle's center is at least `marginPx` inside the visible screen. */
export function isAnimalCenterOnScreen(
  sx: number,
  sy: number,
  viewportW: number,
  viewportH: number,
  marginPx = ANIMAL_NAME_EDGE_MARGIN_PX
): boolean {
  return (
    sx >= marginPx &&
    sx <= viewportW - marginPx &&
    sy >= marginPx &&
    sy <= viewportH - marginPx
  );
}

/** True when the circle center has not left the visible screen. */
export function isAnimalStillOnScreen(
  sx: number,
  sy: number,
  viewportW: number,
  viewportH: number
): boolean {
  return sx >= 0 && sx <= viewportW && sy >= 0 && sy <= viewportH;
}

/** Priority comparator: lower rarity number first, then shorter distance to the hero. */
export function compareAnimalNamePriority(
  a: Pick<AnimalNameHighlight, 'rarity' | 'distPx'>,
  b: Pick<AnimalNameHighlight, 'rarity' | 'distPx'>
): number {
  if (a.rarity !== b.rarity) return a.rarity - b.rarity;
  return a.distPx - b.distPx;
}

/** Queues an encountered animal's short name without interrupting active names or splashes. */
export function queueAnimalName(
  state: SimulationState,
  creature: CreatureInstance,
  color: string,
  textOverride?: string
): void {
  const list = (state.animalNames ??= []);
  const uid = creature.uid;
  if (uid === undefined) return;
  if (state.highlightedSpecies?.has(creature.data.id)) return;
  if (list.some((entry) => entry.creatureUid === uid)) return;
  const distPx = Math.hypot(
    creature.x - state.whale.x,
    (creature.depth - state.whale.depth) * state.pxPerMeter
  );
  list.push({
    creatureUid: uid,
    creatureId: creature.data.id,
    text: textOverride ?? creature.data.shortName,
    color,
    rarity: computeAnimalRarity(creature.data),
    active: false,
    waitSec: 0,
    elapsedSec: 0,
    distPx,
  });
}

/** Advances timers for active and waiting animal names; drops expired, missing, or timed-out items. */
export function tickAnimalNames(state: SimulationState, dt: number): void {
  if (state.animalNameCooldownSec && state.animalNameCooldownSec > 0) {
    state.animalNameCooldownSec = Math.max(0, state.animalNameCooldownSec - dt);
  }
  const list = state.animalNames;
  if (!list || list.length === 0) return;
  const creatureByUid = new Map<number, CreatureInstance>();
  for (const c of state.creatures) {
    if (c.uid !== undefined) creatureByUid.set(c.uid, c);
  }
  for (let i = list.length - 1; i >= 0; i--) {
    const entry = list[i]!;
    if (entry.storyTarget) {
      if (entry.active) {
        entry.elapsedSec += dt;
        if (entry.elapsedSec >= ANIMAL_NAME_LIFETIME_SEC) {
          state.animalNameCooldownSec = ANIMAL_NAME_COOLDOWN_SEC;
          list.splice(i, 1);
        }
      } else {
        if (entry.storyKey && state.highlightedSpecies?.has(entry.storyKey)) {
          list.splice(i, 1);
          continue;
        }
        entry.waitSec += dt;
        if (entry.waitSec >= ANIMAL_NAME_MAX_WAIT_SEC) {
          list.splice(i, 1);
        }
      }
      continue;
    }
    const c = creatureByUid.get(entry.creatureUid);
    if (!c) {
      if (entry.active) state.animalNameCooldownSec = ANIMAL_NAME_COOLDOWN_SEC;
      list.splice(i, 1);
      continue;
    }
    entry.distPx = Math.hypot(
      c.x - state.whale.x,
      (c.depth - state.whale.depth) * state.pxPerMeter
    );
    if (entry.active) {
      entry.elapsedSec += dt;
      if (entry.elapsedSec >= ANIMAL_NAME_LIFETIME_SEC) {
        state.animalNameCooldownSec = ANIMAL_NAME_COOLDOWN_SEC;
        list.splice(i, 1);
      }
    } else {
      if (
        (entry.creatureId && state.highlightedSpecies?.has(entry.creatureId)) ||
        (entry.storyKey && state.highlightedSpecies?.has(entry.storyKey))
      ) {
        list.splice(i, 1);
        continue;
      }
      entry.waitSec += dt;
      if (entry.waitSec >= ANIMAL_NAME_MAX_WAIT_SEC) {
        list.splice(i, 1);
      }
    }
  }
}

function rectsOverlap(a: HudRect, b: HudRect, pad = 0): boolean {
  return (
    a.x - pad < b.x + b.w &&
    a.x + a.w + pad > b.x &&
    a.y - pad < b.y + b.h &&
    a.y + a.h + pad > b.y
  );
}

/**
 * Computes the clamped screen rect for an animal name placed either above or below its circle.
 * Moves horizontally only as far as needed to stay inside the screen edges.
 */
export function computeAnimalNameRect(
  cx: number,
  cy: number,
  radius: number,
  textW: number,
  textH: number,
  side: AnimalNameSide,
  viewportW: number,
  padPx = ANIMAL_NAME_SCREEN_PAD_PX
): { cx: number; cy: number; rect: HudRect } {
  const halfW = textW * 0.5;
  const halfH = textH * 0.5;
  const minX = padPx + halfW;
  const maxX = Math.max(minX, viewportW - padPx - halfW);
  const clampedX = Math.max(minX, Math.min(maxX, cx));
  const labelCy =
    side === 'above'
      ? cy - radius - ANIMAL_NAME_GAP_PX - halfH
      : cy + radius + ANIMAL_NAME_GAP_PX + halfH;
  return {
    cx: clampedX,
    cy: labelCy,
    rect: {
      x: clampedX - halfW,
      y: labelCy - halfH,
      w: textW,
      h: textH,
    },
  };
}

/**
 * Picks `'above'` if unobstructed, else `'below'` if unobstructed, else `null` (keep waiting).
 */
export function pickAnimalNameSide(
  cx: number,
  cy: number,
  radius: number,
  textW: number,
  textH: number,
  viewportW: number,
  viewportH: number,
  topInset: number,
  bottomInset: number,
  obstacles: ReadonlyArray<HudRect>,
  preferredSide?: AnimalNameSide
): { side: AnimalNameSide; cx: number; cy: number; rect: HudRect } | null {
  const sides: readonly AnimalNameSide[] =
    preferredSide === 'below' ? ['below', 'above'] : ['above', 'below'];
  for (const side of sides) {
    const pos = computeAnimalNameRect(cx, cy, radius, textW, textH, side, viewportW);
    if (pos.rect.y < topInset + 4) continue;
    if (pos.rect.y + pos.rect.h > viewportH - bottomInset - 4) continue;
    if (obstacles.some((obs) => rectsOverlap(pos.rect, obs, 2))) continue;
    return { side, ...pos };
  }
  return null;
}

/**
 * Pure helper promoting waiting animal names into free slots (up to `MAX_ACTIVE_ANIMAL_NAMES`),
 * rarest first then nearest to hero. Never cuts off an active name and never shows duplicate text.
 */
export function activateWaitingAnimalNames(
  list: AnimalNameHighlight[],
  candidates: ReadonlyMap<
    number,
    {
      sx: number;
      sy: number;
      radius: number;
      textW: number;
      textH: number;
    }
  >,
  viewportW: number,
  viewportH: number,
  topInset: number,
  bottomInset: number,
  baseObstacles: ReadonlyArray<HudRect>,
  highlightedSpecies?: Set<string>,
  cooldownSec = 0,
  spotlightBlocked = false
): HudRect[] {
  const placedRects: HudRect[] = [];
  const activeTexts = new Set<string>();
  let activeCount = 0;

  for (const entry of list) {
    if (!entry.active) continue;
    activeCount += 1;
    activeTexts.add(entry.text);
    const geom = candidates.get(entry.creatureUid);
    if (geom && entry.side) {
      const pos = computeAnimalNameRect(
        geom.sx,
        geom.sy,
        geom.radius,
        geom.textW,
        geom.textH,
        entry.side,
        viewportW
      );
      placedRects.push(pos.rect);
    }
  }

  if (activeCount >= MAX_ACTIVE_ANIMAL_NAMES || cooldownSec > 0 || spotlightBlocked) return placedRects;

  const waiting = list
    .filter((e) => !e.active)
    .sort(compareAnimalNamePriority);

  for (const entry of waiting) {
    if (activeCount >= MAX_ACTIVE_ANIMAL_NAMES) break;
    if (entry.creatureId && highlightedSpecies?.has(entry.creatureId)) continue;
    if (entry.storyKey && highlightedSpecies?.has(entry.storyKey)) continue;
    if (activeTexts.has(entry.text)) continue;
    const geom = candidates.get(entry.creatureUid);
    if (!geom) continue;
    if (!isAnimalCenterOnScreen(geom.sx, geom.sy, viewportW, viewportH)) continue;

    const picked = pickAnimalNameSide(
      geom.sx,
      geom.sy,
      geom.radius,
      geom.textW,
      geom.textH,
      viewportW,
      viewportH,
      topInset,
      bottomInset,
      [...baseObstacles, ...placedRects]
    );
    if (!picked) continue;

    entry.active = true;
    entry.elapsedSec = 0;
    entry.side = picked.side;
    if (entry.creatureId && highlightedSpecies) highlightedSpecies.add(entry.creatureId);
    if (entry.storyKey && highlightedSpecies) highlightedSpecies.add(entry.storyKey);
    activeCount += 1;
    activeTexts.add(entry.text);
    placedRects.push(picked.rect);
  }

  return placedRects;
}
