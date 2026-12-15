import type { HudLayout, HudRect } from './hudLayout.js';
import { HUD_FALLBACK_TOP_INSET, hudFallbackBottomInset, usableHudLayout } from './hudLayout.js';
import {
  EPISODE_INSPECT_HEROES,
  computeHeroInspectTransform,
  depthToScreenY,
  keepHeroInspectPointOnScreen,
} from '../data.js';
import type { HeroInspectTransform } from '../data.js';
import type { DiverSpec } from '../divers.js';
import {
  getDiverPartLocalOffset,
  projectDiverPoint,
} from './divers.js';
import { buildDiverSpine } from './spine25d.js';
import {
  computeThresherScreenLayout,
  resolveEpisodeFeatureWorldPos,
} from '../episodes.js';
import {
  computeCreatureDepth,
  projectCreatureScreenX,
  type CreatureDepthPlacement,
} from './depth25d.js';
import type {
  CreatureInstance,
  DiverSpecies,
  PhenomenonSpotlight,
  RgbColor,
  SimulationState,
} from '../types.js';

/** True when the active scene uses the shared 2.5D depth pipeline (all 8 Hero Divers + all 24 episodes). */
export function is25dScene(_state: Pick<SimulationState, 'episode'>): boolean {
  return true;
}

/** Shared pure 2.5D creature depth and screen-X projection used by renderer, hit-testing, and spotlights. */
export function projectCreature25d(
  c: CreatureInstance,
  cameraX: number,
  viewportWidth: number
): { depthInfo: CreatureDepthPlacement; sx: number } {
  const depthInfo = computeCreatureDepth(c.uid ?? Math.round(c.phase * 1000), c.data.size, c.data.kind);
  const sx = projectCreatureScreenX(c.x, cameraX, viewportWidth, depthInfo.scale);
  return { depthInfo, sx };
}

/** Linearly interpolates between `a` and `b` by `t` in `[0, 1]`. */
export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * Math.max(0, Math.min(1, t));
}

/** Linearly blends two RGB tuples into an `rgb(r, g, b)` CSS color string. */
export function lerpColor(c1: RgbColor, c2: RgbColor, t: number): string {
  const k = Math.max(0, Math.min(1, t));
  const r = Math.round(lerp(c1[0], c2[0], k));
  const g = Math.round(lerp(c1[1], c2[1], k));
  const b = Math.round(lerp(c1[2], c2[2], k));
  return `rgb(${r},${g},${b})`;
}

/** Pure ocean depth-to-gradient helper: vibrant blue (0–200m) -> twilight dark (200–1000m) -> pitch black (1000m+). */
export function computeOceanColors(cameraDepth: number): { topColor: string; botColor: string } {
  if (cameraDepth < 200) {
    const t = Math.max(0, cameraDepth) / 200;
    return {
      topColor: lerpColor([26, 182, 228], [10, 42, 92], t),
      botColor: lerpColor([10, 104, 178], [5, 18, 48], t),
    };
  }
  if (cameraDepth < 1000) {
    const t = (cameraDepth - 200) / 800;
    const eased = Math.pow(t, 0.85);
    return {
      topColor: lerpColor([10, 34, 76], [0, 0, 0], eased),
      botColor: lerpColor([4, 14, 38], [0, 0, 0], eased),
    };
  }
  return { topColor: 'rgb(0,0,0)', botColor: 'rgb(0,0,0)' };
}

/** Pure helper: depth-aware documentary lens vignette intensity (0.14 surface -> 0.52 Midnight Zone). */
export function computeVignetteAlpha(cameraDepth: number): number {
  const t = Math.max(0, Math.min(1, cameraDepth / 1000));
  return Number((0.14 + t * 0.38).toFixed(3));
}

/**
 * Ensures a head-up (angle < 0) Sperm Whale stays cleanly submerged beneath the surface wave line
 * during vertical drift sleep and its entry/exit transitions, preventing snout overhang above water.
 */
export function computeSubmergedWhaleY(
  rawWhaleY: number,
  surfaceY: number,
  angle: number,
  scale: number,
  minClearancePx = 28
): number {
  if (angle >= -0.02 || minClearancePx <= 0) return rawWhaleY;
  const sinUp = Math.max(0, -Math.sin(angle));
  const cosTilt = Math.max(0, Math.cos(angle));
  const headTopPx =
    Math.max(
      112 * sinUp + 10 * cosTilt,
      106 * sinUp + 24 * cosTilt,
      96 * sinUp + 37 * cosTilt
    ) * scale;
  const blend = Math.min(1, sinUp * 1.35);
  const minCenterY = surfaceY + blend * (headTopPx + minClearancePx);
  return Math.max(rawWhaleY, minCenterY);
}

/** Pure helper projecting `depthMeters` to CSS Y coordinates — re-exported from `data.ts`. */

/** Pure resolution of a PhenomenonSpotlight anchor's screen coordinates and edge visibility alpha. */
export function resolveSpotlightScreenPos(
  state: SimulationState,
  spotlight: PhenomenonSpotlight,
  diverX: number,
  diverY: number,
  viewportWidth: number,
  viewportHeight: number,
  turnRateRad = 0
): { x: number; y: number; visibilityAlpha: number } {
  const edgeFade = (sx: number, sy: number): number => {
    const margin = 18;
    const distOutside = Math.min(sx - margin, viewportWidth - margin - sx, sy - margin, viewportHeight - margin - sy);
    if (distOutside >= 0) return 1;
    if (distOutside <= -95) return 0;
    return (distOutside + 95) / 95;
  };

  const anchor = spotlight.anchor;
  if (anchor.kind === 'hero_part') {
    const offset = getDiverPartLocalOffset(state.diver, anchor.part);
    const effort = state.whale.swimFreq === 0 ? 0 : Math.max(0, 1 - (state.whale.glideFactor ?? 0));
    const phase = state.whale.swimPhase ?? state.time * state.whale.swimFreq;
    const spine = buildDiverSpine(state.diver, phase, effort, turnRateRad, state.phase === 'SLEEPING');
    const pt = projectDiverPoint(state.whale, diverX, diverY, offset.lx, offset.ly, spine);
    return { x: pt.x, y: pt.y, visibilityAlpha: 1 };
  }

  if (anchor.kind === 'creature') {
    const creature =
      anchor.creatureUid !== undefined
        ? state.creatures.find((c) => c.uid === anchor.creatureUid)
        : state.creatures.find((c) => c.data.id === anchor.creatureId);
    if (!creature) {
      return {
        x: anchor.fallbackX - state.cameraX,
        y: depthToScreenY(anchor.fallbackDepth, state.cameraDepth, state.pxPerMeter, viewportHeight),
        visibilityAlpha: 0,
      };
    }
    let sx = creature.x - state.cameraX;
    if (is25dScene(state)) {
      sx = projectCreature25d(creature, state.cameraX, viewportWidth).sx;
    }
    const sy = depthToScreenY(creature.depth, state.cameraDepth, state.pxPerMeter, viewportHeight);
    return { x: sx, y: sy, visibilityAlpha: edgeFade(sx, sy) };
  }

  if (anchor.kind === 'episode_feature') {
    const wp = resolveEpisodeFeatureWorldPos(state, anchor.episode, anchor.featureKey, viewportWidth, viewportHeight);
    if (!wp.visible) {
      return { x: viewportWidth * 0.5, y: viewportHeight * 0.5, visibilityAlpha: 0 };
    }
    const sx =
      is25dScene(state) && wp.creature
        ? projectCreature25d(wp.creature, state.cameraX, viewportWidth).sx
        : wp.x - state.cameraX;
    const sy = depthToScreenY(wp.depth, state.cameraDepth, state.pxPerMeter, viewportHeight);
    return { x: sx, y: sy, visibilityAlpha: edgeFade(sx, sy) };
  }

  const sx = anchor.x - state.cameraX;
  const sy = depthToScreenY(anchor.depth, state.cameraDepth, state.pxPerMeter, viewportHeight);
  return { x: sx, y: sy, visibilityAlpha: edgeFade(sx, sy) };
}

/** Pure projection of the hero diver's rendered screen position (including vertical sleep submergence and 2× X-Ray zoom). */
export function computeHeroScreenPosition(
  state: SimulationState,
  viewportWidth: number,
  viewportHeight: number
): { x: number; y: number; surfaceY: number } {
  const { cameraX, cameraDepth, pxPerMeter, whale } = state;
  const surfaceY = depthToScreenY(0, cameraDepth, pxPerMeter, viewportHeight);
  const rawDiverX = whale.x - cameraX;
  const rawDiverY = depthToScreenY(whale.depth, cameraDepth, pxPerMeter, viewportHeight);

  let diverY = rawDiverY;
  if (state.diver === 'penguin') {
    if (whale.penguinPose === 'stand' && whale.depth <= 0.5) {
      diverY = surfaceY - 58;
    } else if (whale.penguinPose === 'slide' && whale.depth <= 0.5) {
      diverY = surfaceY - 22;
    } else {
      diverY = rawDiverY - (whale.penguinAirLiftPx ?? 0);
    }
  } else if (state.diver === 'whale') {
    const inSleepColumn =
      state.isSleepDive &&
      (state.phase === 'DESCENDING' || state.phase === 'SLEEPING' || state.phase === 'ASCENDING');
    if (inSleepColumn) {
      const clearance =
        state.phase === 'ASCENDING'
          ? Math.min(1, Math.max(0, (whale.depth - 2.0) / 5.0)) * 28
          : 28;
      diverY = computeSubmergedWhaleY(rawDiverY, surfaceY, whale.angle, whale.scale || 1, clearance);
    }
  }

  let diverX = rawDiverX;
  const zoom = Math.max(1, state.heroInspectZoom ?? 1);
  if (zoom > 1.001 && viewportWidth > 0 && viewportHeight > 0) {
    const zoomT = Math.min(1, zoom - 1);
    const minX = Math.min(viewportWidth * 0.5, 250);
    const maxX = Math.max(viewportWidth * 0.5, viewportWidth - 250);
    const minY = Math.min(viewportHeight * 0.5, 165);
    const maxY = Math.max(viewportHeight * 0.5, viewportHeight - 190);
    const safeX = Math.max(minX, Math.min(maxX, diverX));
    const safeY = Math.max(minY, Math.min(maxY, diverY));
    diverX = diverX + (safeX - diverX) * zoomT;
    diverY = diverY + (safeY - diverY) * zoomT;
  }

  return { x: diverX, y: diverY, surfaceY };
}

export const INSPECT_BADGE_FONT = '700 10.5px "Outfit", system-ui, sans-serif';

/** Active 2× X-Ray Inspect Zoom transform for an episode hero, or `null` (Hero Divers zoom via `heroInspectZoom` scale). */
export function computeEpisodeHeroInspectTransform(
  state: SimulationState,
  viewportWidth: number,
  viewportHeight: number,
  hudLayout?: HudLayout | null
): HeroInspectTransform | null {
  const kind = state.episode?.kind ?? null;
  if (kind === null || !EPISODE_INSPECT_HEROES[kind]) return null;
  // Cheap exit on the common 1× frame, before any allocation.
  if ((state.heroInspectZoom ?? 1) <= 1.001 || !state.heroInspectPivot) return null;
  const hud = usableHudLayout(hudLayout, viewportWidth, viewportHeight);
  const insets = hud
    ? { top: hud.topInset, bottom: hud.bottomInset }
    : { top: HUD_FALLBACK_TOP_INSET, bottom: hudFallbackBottomInset(viewportWidth, viewportHeight) };
  const pivot = state.heroInspectPivot;
  const xf = computeHeroInspectTransform(state.heroInspectZoom ?? 1, pivot, viewportWidth, viewportHeight, insets);
  if (!xf) return null;
  const tagged: HeroInspectTransform = pivot.featureId ? { ...xf, featureId: pivot.featureId } : xf;
  if (state.episode?.kind === 'thresher_whip') {
    // The thresher's scythe tail is the star: keep its tip in frame while zoomed into the close-up lens.
    const layout = computeThresherScreenLayout(state.episode);
    return keepHeroInspectPointOnScreen(
      tagged,
      { x: layout.tipX, y: layout.tipY },
      { left: 24, top: insets.top + 24, right: viewportWidth - 24, bottom: viewportHeight - insets.bottom - 24 }
    );
  }
  return tagged;
}

/**
 * Computes effective hero render scale, applying `spec.mobileScale` on narrow viewports (`< 640 px`)
 * and `inspectZoom` when X-Ray inspect zoom is active.
 */
export function getViewportHeroScale(
  spec: DiverSpec,
  viewportWidth: number,
  whaleScale: number,
  inspectZoom = 1
): number {
  const mobileFactor =
    viewportWidth > 0 && viewportWidth < 640 && spec.mobileScale !== undefined
      ? spec.mobileScale / spec.baseScale
      : 1;
  return (whaleScale || 1) * mobileFactor * Math.max(1, inspectZoom);
}

/** Inverse-scales stroke widths under `heroInspectZoom` so 2× X-Ray contours stay crisp. */
export function computeInspectStrokeWidth(baseWidth: number, inspectZoom: number): number {
  return baseWidth / Math.max(1, inspectZoom);
}

/** Computes the screen Y of the `X-RAY INSPECT • 2×` badge below the lowest organ pill. */
export function computeInspectBadgeY(
  diverY: number,
  zoomT: number,
  viewportHeight: number
): number {
  return Math.max(84, Math.min(viewportHeight - 108, diverY + 148 * zoomT + 28));
}

/**
 * Badge Y for an episode hero's 2× Inspect Zoom: below the hero like the Hero Divers, but flipped above it
 * whenever the Story Dock (live `bottomInset`) would cover it, and never under the top chrome.
 */
export function computeEpisodeInspectBadgeY(
  anchorY: number,
  zoomT: number,
  viewportHeight: number,
  topInset: number,
  bottomInset: number
): number {
  const half = 11;
  const pad = 8;
  const below = anchorY + 148 * zoomT + 28;
  if (below + half <= viewportHeight - bottomInset - pad) return below;
  const above = anchorY - 148 * zoomT - 28;
  return Math.max(topInset + half + pad, Math.min(viewportHeight - bottomInset - half - pad, above));
}

/**
 * Badge centre X: follows the hero but slides sideways out of any live side card (mission card, expedition
 * card, FAB) it would sit under, staying inside the viewport.
 */
export function computeInspectBadgeX(
  anchorX: number,
  by: number,
  badgeW: number,
  badgeH: number,
  viewportWidth: number,
  obstacles: ReadonlyArray<HudRect>
): number {
  const minX = badgeW * 0.5 + 12;
  const maxX = viewportWidth - badgeW * 0.5 - 12;
  let bx = Math.max(minX, Math.min(maxX, anchorX));
  const pad = 8;
  for (const o of obstacles) {
    const overlapsY = by + badgeH * 0.5 > o.y && by - badgeH * 0.5 < o.y + o.h;
    const overlapsX = bx + badgeW * 0.5 > o.x && bx - badgeW * 0.5 < o.x + o.w;
    if (!overlapsY || !overlapsX) continue;
    const right = o.x + o.w + pad + badgeW * 0.5;
    const left = o.x - pad - badgeW * 0.5;
    bx = right <= maxX && (Math.abs(right - bx) <= Math.abs(left - bx) || left < minX) ? right : Math.max(minX, left);
  }
  return bx;
}

/** Returns species-accurate horizontal depth-zone markers for a Hero Diver, or neutral oceanographic labels for episodes (`null`). */
export function depthMarkerLabels(diver: DiverSpecies | null): readonly { depth: number; label: string }[] {
  if (diver === null) {
    return [
      { depth: 200, label: '200 m — Twilight Zone Begins (Sunlight Fades)' },
      { depth: 500, label: '500 m — Mid-Twilight Zone' },
      { depth: 1000, label: '1,000 m — Midnight Zone Begins (Total Darkness)' },
      { depth: 1500, label: '1,500 m — Extreme Pressure (151 Atmospheres)' },
      { depth: 2000, label: '2,000 m+ — Abyssal Zone' },
    ];
  }
  if (diver === 'bluefin_tuna') {
    return [
      { depth: 200, label: '200 m — Kuroshio Thermocline (~200 m)' },
      { depth: 350, label: '350 m — Sub-Thermocline Foraging (300–550 m)' },
      { depth: 600, label: '600 m — Deep Cold-Heart Plunge' },
      { depth: 1000, label: '1,000 m — Midnight Zone Begins' },
    ];
  }
  if (diver === 'beaked_whale') {
    return [
      { depth: 200, label: '200 m — Twilight Zone Begins (Sunlight Fades)' },
      { depth: 500, label: '500 m — Echolocation ON (~475 m)' },
      { depth: 1000, label: '1,000 m — Midnight Zone Begins (Total Darkness)' },
      { depth: 1500, label: '1,500 m — Extreme Pressure (151 Atmospheres)' },
      { depth: 2000, label: '2,000 m+ — Abyssal Zone (Beaked Whale Record: 2,992 m)' },
    ];
  }
  if (diver === 'whale') {
    return [
      { depth: 200, label: '200 m — Twilight Zone Begins (Sunlight Fades)' },
      { depth: 500, label: '500 m — Typical Sperm Whale Hunting Grounds' },
      { depth: 1000, label: '1,000 m — Midnight Zone Begins (Total Darkness)' },
      { depth: 1500, label: '1,500 m — Extreme Pressure (151 Atmospheres)' },
      { depth: 2000, label: '2,000 m+ — Abyssal Zone' },
    ];
  }
  if (diver === 'seal') {
    return [
      { depth: 200, label: '200 m — Twilight Zone Begins (Sunlight Fades)' },
      { depth: 500, label: '500 m — Mid-Twilight Zone' },
      { depth: 1000, label: '1,000 m — Midnight Zone Begins (Total Darkness)' },
      { depth: 1500, label: '1,500 m — Extreme Pressure (151 Atmospheres)' },
      { depth: 2000, label: '2,000 m+ — Abyssal Zone (Seal Record: 2,388 m)' },
    ];
  }
  return [
    { depth: 200, label: '200 m — Twilight Zone Begins (Sunlight Fades)' },
    { depth: 500, label: '500 m — Mid-Twilight Zone' },
    { depth: 1000, label: '1,000 m — Midnight Zone Begins (Total Darkness)' },
    { depth: 1500, label: '1,500 m — Extreme Pressure (151 Atmospheres)' },
    { depth: 2000, label: '2,000 m+ — Abyssal Zone' },
  ];
}
