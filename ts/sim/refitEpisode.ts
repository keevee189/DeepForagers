import {
  computeBlueWhaleBodyLengthPx,
  computeOrcaFastIceEdgeX,
  computeSwordfishBodyLengthPx,
  computeIguanaBodyLengthPx,
  stepBlueWhaleGulpEpisode,
  stepGannetPlungeEpisode,
  stepIguanaColdDiveEpisode,
  stepSwordfishBulletTimeEpisode,
} from '../episodes.js';
import { COMPACT_CANVAS_MAX_WIDTH } from '../render/hudLayout.js';
import type { PhenomenonSpotlight, RareEpisodeId, SimulationState } from '../types.js';
import { BASE_PX_PER_METER, computeTargetCameraDepth, perchYetiCrabs, scenePxPerMeter } from './sceneCamera.js';
import type { SimRuntime } from './runtime.js';

/** Where `episodeUpdate.ts` parks the Hero Diver in stories that do not use it. */
const PARKED_HERO_X = -360;

/**
 * Horizontal centre of a story for a window width: right of the middle, but never closer than 260 px to the left edge.
 * The whale and the vents fill the width of a phone, so there they stand in the middle.
 */
export function episodeAnchorX(viewportWidth: number, episodeId?: RareEpisodeId): number {
  if (viewportWidth <= COMPACT_CANVAS_MAX_WIDTH && (episodeId === 'whalefall' || episodeId === 'hydrothermal')) {
    return viewportWidth * 0.5;
  }
  return Math.max(260, viewportWidth * 0.56);
}

function shiftSpotlight(sp: PhenomenonSpotlight | null, dx: number): void {
  if (sp?.anchor.kind === 'world') sp.anchor = { ...sp.anchor, x: sp.anchor.x + dx };
  else if (sp?.anchor.kind === 'creature') sp.anchor = { ...sp.anchor, fallbackX: sp.anchor.fallbackX + dx };
}

/**
 * Places the running story as if it had been opened in a window of this size, for example after turning a phone.
 * A story fixes its centre once, when it starts. Everything moves together, so it also works while paused.
 */
export function refitEpisodeToScreen(state: SimulationState, runtime: SimRuntime, viewportWidth: number, viewportHeight?: number, basePxPerMeter = BASE_PX_PER_METER): void {
  const ep = state.episode;
  if (!ep) return;
  const anchorX = episodeAnchorX(viewportWidth, ep.kind);
  const dx = anchorX - ep.anchorX;
  if ('sceneWidthPx' in ep) ep.sceneWidthPx = Math.max(320, viewportWidth);
  if (ep.kind === 'orca_wave_wash') ep.fastIceEdgeX = computeOrcaFastIceEdgeX(viewportWidth, anchorX);
  ep.anchorX = anchorX;

  if (dx !== 0) {
    // The hero of the rising layer crosses the window itself, not the story's centre.
    if (state.whale.x !== PARKED_HERO_X && ep.kind !== 'dvm') state.whale.x += dx;
    if (state.prey) state.prey.x += dx;
    for (const list of [state.creatures, state.particles, state.popups, state.sonarWaves]) {
      for (const item of list) item.x += dx;
    }
    for (const pop of state.popups) {
      if (pop.target?.kind === 'world') pop.target.x += dx;
    }
    shiftSpotlight(state.activeSpotlight, dx);
    shiftSpotlight(runtime.pendingSpotlight, dx);
  }

  if (ep.kind === 'dvm') ep.sonarEchoWaveX += dx;
  if (ep.kind === 'barreleye_thief') {
    ep.siphonophoreX += dx;
    ep.preyX += dx;
    ep.fishX += dx;
    ep.eyeWorldX += dx;
  }

  // These stand on a floor line that follows the height of the screen.
  if (ep.kind === 'brinicle' || ep.kind === 'hydrothermal' || ep.kind === 'whalefall') {
    state.pxPerMeter = scenePxPerMeter(ep.kind, basePxPerMeter, viewportWidth, viewportHeight);
    state.cameraDepth = computeTargetCameraDepth(state, { viewportWidth, viewportHeight });
    perchYetiCrabs(state, viewportWidth, viewportHeight);
  }

  // These lay out the whole scene across the window: work it out again for the same moment.
  if (ep.kind === 'blue_whale_gulp') {
    ep.bodyLengthPx = computeBlueWhaleBodyLengthPx(anchorX);
    stepBlueWhaleGulpEpisode(ep, 0);
  } else if (ep.kind === 'iguana_cold_dive') {
    ep.bodyLengthPx = computeIguanaBodyLengthPx(ep.sceneWidthPx);
    stepIguanaColdDiveEpisode(ep, 0);
  } else if (ep.kind === 'swordfish_bullet_time') {
    ep.bodyLengthPx = computeSwordfishBodyLengthPx(ep.sceneWidthPx);
    stepSwordfishBulletTimeEpisode(ep, 0);
  } else if (ep.kind === 'gannet_plunge_dive') {
    stepGannetPlungeEpisode(ep, 0);
  }
}
