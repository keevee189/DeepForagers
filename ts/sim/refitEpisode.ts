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
import type { PhenomenonSpotlight, SimulationState } from '../types.js';
import type { SimRuntime } from './runtime.js';

/** Where `episodeUpdate.ts` parks the Hero Diver in stories that do not use it. */
const PARKED_HERO_X = -360;

/** Horizontal centre of a story for a window width: right of the middle, but never closer than 260 px to the left edge. */
export function episodeAnchorX(viewportWidth: number): number {
  return Math.max(260, viewportWidth * 0.56);
}

function shiftSpotlight(sp: PhenomenonSpotlight | null, dx: number): void {
  if (sp?.anchor.kind === 'world') sp.anchor = { ...sp.anchor, x: sp.anchor.x + dx };
  else if (sp?.anchor.kind === 'creature') sp.anchor = { ...sp.anchor, fallbackX: sp.anchor.fallbackX + dx };
}

/**
 * Places the running story as if it had been opened in a window of this width, for example after turning a phone.
 * A story fixes its centre once, when it starts. Everything moves together, so it also works while paused.
 */
export function refitEpisodeToWidth(state: SimulationState, runtime: SimRuntime, viewportWidth: number): void {
  const ep = state.episode;
  if (!ep) return;
  const anchorX = episodeAnchorX(viewportWidth);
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
