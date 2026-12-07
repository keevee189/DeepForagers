/**
 * @fileoverview Pure query-parameter SPA routing for DeepForagers.
 *
 * Parses and serializes deterministic URLs for every Hero Diver, Rare Ocean Episode,
 * Atlas cluster view, and the Field Guide subsidiary overlay without DOM dependencies.
 */

import type { AtlasClusterId } from './atlasMap.js';
import type { DiverSpecies, GuideTab, RareEpisodeId } from './types.js';

export type HeroRouteMode = 'typical' | 'deep' | 'sleep';
export type RouteChapter = 1 | 2 | 3 | 4;

export type AppRoute =
  | {
      readonly kind: 'landing';
      readonly atlas: AtlasClusterId | null;
      readonly guideTab: GuideTab | null;
    }
  | {
      readonly kind: 'diver';
      readonly diver: DiverSpecies;
      readonly mode: HeroRouteMode;
      readonly guideTab: GuideTab | null;
      readonly xray: boolean | null;
      readonly chapter: RouteChapter | null;
    }
  | {
      readonly kind: 'episode';
      readonly episode: RareEpisodeId;
      readonly guideTab: GuideTab | null;
      readonly xray: boolean | null;
      readonly chapter: RouteChapter | null;
    };

const VALID_DIVERS: Readonly<Record<DiverSpecies, true>> = {
  whale: true,
  seal: true,
  weddell: true,
  narwhal: true,
  penguin: true,
  leatherback: true,
  beaked_whale: true,
  bluefin_tuna: true,
};

const VALID_HERO_MODES: Readonly<Record<HeroRouteMode, true>> = {
  typical: true,
  deep: true,
  sleep: true,
};

/** Coerces any dive mode string (including legacy `'random'`) to a valid UI `HeroRouteMode`. */
export function coerceHeroRouteMode(mode: string | null | undefined): HeroRouteMode {
  return mode === 'deep' || mode === 'sleep' ? mode : 'typical';
}

const VALID_EPISODES: Readonly<Record<RareEpisodeId, true>> = {
  brinicle: true,
  hydrothermal: true,
  whalefall: true,
  dvm: true,
  bubble_net: true,
  orca_wave_wash: true,
  brine_pool: true,
  barreleye_thief: true,
  thresher_whip: true,
  blue_whale_gulp: true,
  iguana_cold_dive: true,
  swordfish_bullet_time: true,
  gannet_plunge_dive: true,
  cuttlefish_hypnosis: true,
  mantis_shrimp_strike: true,
  manta_ricochet: true,
  electric_ray_battery: true,
  hammerhead_breath_hold: true,
  sailfish_invisible_sword: true,
  octopus_long_watch: true,
  humboldt_squid_double_life: true,
  larvacean_mucus_palace: true,
  coral_spawning: true,
  dolphin_mud_ring: true,
};

const VALID_ATLAS_CLUSTERS: Readonly<Record<AtlasClusterId, true>> = {
  peninsula_scotia: true,
  ross_sea: true,
  california_current: true,
  gulf_florida: true,
  americas_hawaii: true,
  euro_africa: true,
  indo_pacific: true,
};

const VALID_GUIDE_TABS: Readonly<Record<GuideTab, true>> = {
  prey: true,
  neighbors: true,
  adaptations: true,
};

function isValidKey<T extends string>(map: Readonly<Record<T, true>>, value: string | null): value is T {
  return value !== null && Object.prototype.hasOwnProperty.call(map, value);
}

function parseChapter(raw: string | null): RouteChapter | null {
  if (raw === '1' || raw === '2' || raw === '3' || raw === '4') {
    return Number(raw) as RouteChapter;
  }
  return null;
}

function parseXray(raw: string | null): boolean | null {
  if (raw === '1' || raw === 'true') return true;
  if (raw === '0' || raw === 'false') return false;
  return null;
}

function parseGuideTab(params: URLSearchParams): GuideTab | null {
  if (params.get('view') !== 'guide') {
    return null;
  }
  const tab = params.get('tab');
  return isValidKey(VALID_GUIDE_TABS, tab) ? tab : 'prey';
}

/**
 * Parses `window.location.search` (or a query string) into a canonical `AppRoute`.
 * Unknown or malformed IDs fall back gracefully to the Landing view.
 */
export function parseAppRoute(search: string): AppRoute {
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  const guideTab = parseGuideTab(params);
  const xray = parseXray(params.get('xray'));
  const chapter = parseChapter(params.get('chapter'));

  const episodeParam = params.get('episode');
  if (isValidKey(VALID_EPISODES, episodeParam)) {
    return {
      kind: 'episode',
      episode: episodeParam,
      guideTab,
      xray,
      chapter,
    };
  }

  const diverParam = params.get('diver');
  if (isValidKey(VALID_DIVERS, diverParam)) {
    const modeParam = params.get('mode');
    const mode: HeroRouteMode = isValidKey(VALID_HERO_MODES, modeParam) ? modeParam : 'typical';
    return {
      kind: 'diver',
      diver: diverParam,
      mode,
      guideTab,
      xray,
      chapter,
    };
  }

  const atlasParam = params.get('atlas');
  return {
    kind: 'landing',
    atlas: isValidKey(VALID_ATLAS_CLUSTERS, atlasParam) ? atlasParam : null,
    guideTab,
  };
}

/**
 * Serializes an `AppRoute` to a canonical URL path + query string (relative to `/`).
 * Default landing (`atlas: null`, `guideTab: null`) serializes to `'/'`.
 */
export function serializeAppRoute(route: AppRoute): string {
  const params = new URLSearchParams();

  if (route.kind === 'episode') {
    params.set('episode', route.episode);
    if (route.xray !== null) params.set('xray', route.xray ? '1' : '0');
    if (route.chapter !== null) params.set('chapter', String(route.chapter));
  } else if (route.kind === 'diver') {
    params.set('diver', route.diver);
    if (route.mode !== 'typical') {
      params.set('mode', route.mode);
    }
    if (route.xray !== null) params.set('xray', route.xray ? '1' : '0');
    if (route.chapter !== null) params.set('chapter', String(route.chapter));
  } else if (route.atlas !== null) {
    params.set('atlas', route.atlas);
  }

  if (route.guideTab !== null) {
    params.set('view', 'guide');
    if (route.guideTab !== 'prey') {
      params.set('tab', route.guideTab);
    }
  }

  const qs = params.toString();
  return qs.length > 0 ? `/?${qs}` : '/';
}

/**
 * Returns true when `target` represents the same active experience as `current`
 * (ignoring subsidiary `guideTab`, `xray`, and `chapter` flags), so `popstate`
 * toggling the Field Guide does not restart an active dive.
 */
export function isSameRouteExperience(current: AppRoute, target: AppRoute): boolean {
  if (current.kind !== target.kind) return false;
  if (current.kind === 'episode' && target.kind === 'episode') {
    return current.episode === target.episode;
  }
  if (current.kind === 'diver' && target.kind === 'diver') {
    return current.diver === target.diver && current.mode === target.mode;
  }
  return true;
}

/**
 * Resolves the effective X-Ray state for a route: preserves `savedXray` when
 * `routeXray` is `null` (omitted from URL), and overrides only when explicit.
 */
export function resolveAppliedXray(savedXray: boolean, routeXray: boolean | null): boolean {
  return routeXray === null ? savedXray : routeXray;
}
