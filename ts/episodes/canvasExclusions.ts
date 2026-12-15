import type { EpisodeState } from '../types.js';
import {
  sailfishHuntCardRect,
  sailfishTopViewRect,
  sailfishHuntCardAlpha,
} from './sailfishInvisibleSword.js';
import { octopusBroodCardRect } from './octopusLongWatch.js';
import { humboldtCardRect } from './humboldtSquidDoubleLife.js';
import { larvaceanCardRect } from './larvaceanMucusPalace.js';
import { coralSpawningCardRect } from './coralSpawning.js';
import { dolphinHuntCardRect } from './dolphinMudRing.js';

/**
 * Screen-space rects an episode draws on its own canvas (Tier 4 cards, insets) that generic overlays
 * such as chapter spotlight badges must avoid. Empty for episodes without such rects.
 */
export function getEpisodeCanvasExclusions(
  ep: EpisodeState | null,
  w: number,
  h: number
): { x: number; y: number; w: number; h: number }[] {
  if (!ep) return [];
  if (ep.kind === 'octopus_long_watch') return [octopusBroodCardRect(w, h)];
  if (ep.kind === 'larvacean_mucus_palace') return [larvaceanCardRect(w, h)];
  if (ep.kind === 'coral_spawning') return [coralSpawningCardRect(w, h)];
  if (ep.kind === 'dolphin_mud_ring') return [dolphinHuntCardRect(w, h)];
  if (ep.kind === 'mantis_shrimp_strike') {
    const boxW = 152;
    const boxH = 204;
    return [{ x: w - boxW - 14, y: Math.max(96, Math.min(h - 142 - boxH, h * 0.5 - boxH * 0.5)), w: boxW, h: boxH }];
  }
  if (ep.kind === 'humboldt_squid_double_life') {
    return [humboldtCardRect(w, h)];
  }
  if (ep.kind !== 'sailfish_invisible_sword') return [];
  const rects: { x: number; y: number; w: number; h: number }[] = [];
  if (sailfishHuntCardAlpha(ep.topViewAlpha, w, h) > 0.05) rects.push(sailfishHuntCardRect(w, h));
  if (ep.topViewAlpha > 0.05) rects.push(sailfishTopViewRect(w, h));
  return rects;
}
