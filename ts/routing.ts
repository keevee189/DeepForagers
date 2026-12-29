/**
 * @fileoverview Pure query-parameter SPA routing for DeepForagers.
 *
 * Parses and serializes deterministic URLs for every Hero Diver, Rare Ocean Episode,
 * Atlas cluster view, and the Field Guide subsidiary overlay without DOM dependencies.
 */

import type { AtlasClusterId } from './atlasMap.js';
import type { PlaybackSpeed } from './chatContext.js';
import type { DiverSpecies, GuideTab, RareEpisodeId } from './types.js';

export type HeroRouteMode = 'typical' | 'deep' | 'sleep';
export type RouteChapter = 1 | 2 | 3 | 4;

export interface SerializeAppRouteOptions {
  readonly explicitFlags?: boolean;
}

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
      readonly hud: boolean | null;
      readonly commentary: boolean | null;
      readonly audio: boolean | null;
      readonly speed: PlaybackSpeed | null;
    }
  | {
      readonly kind: 'episode';
      readonly episode: RareEpisodeId;
      readonly guideTab: GuideTab | null;
      readonly xray: boolean | null;
      readonly chapter: RouteChapter | null;
      readonly hud: boolean | null;
      readonly commentary: boolean | null;
      readonly audio: boolean | null;
      readonly speed: PlaybackSpeed | null;
      readonly t?: number | null;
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

/**
 * Parses a binary URL flag (`'1' | 'true'` → `true`, `'0' | 'false'` → `false`,
 * anything else → `null`). Canonical serialization always emits `'1'` / `'0'`.
 */
export function parseBinaryFlag(raw: string | null): boolean | null {
  if (raw === '1' || raw === 'true') return true;
  if (raw === '0' || raw === 'false') return false;
  return null;
}

/**
 * Parses a playback speed URL flag (`'0.5' | '1' | '1.5' | '2'`).
 * Anything else (including `'1.0'` or out-of-range values) returns `null`.
 */
export function parseSpeedFlag(raw: string | null): PlaybackSpeed | null {
  if (raw === '0.5') return 0.5;
  if (raw === '1') return 1;
  if (raw === '1.5') return 1.5;
  if (raw === '2') return 2;
  return null;
}

/**
 * Parses a non-negative time offset URL flag (`t=17.3`).
 * Returns `null` for empty, negative, `NaN`, or non-finite values.
 */
export function parseTimeOffsetSec(raw: string | null): number | null {
  if (raw === null) return null;
  const trimmed = raw.trim();
  if (trimmed === '') return null;
  const num = Number(trimmed);
  if (!Number.isFinite(num) || num < 0) return null;
  return num;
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
  const xray = parseBinaryFlag(params.get('xray'));
  const chapter = parseChapter(params.get('chapter'));
  const hud = parseBinaryFlag(params.get('hud'));
  const commentary = parseBinaryFlag(params.get('commentary'));
  const audio = parseBinaryFlag(params.get('audio'));
  const speed = parseSpeedFlag(params.get('speed'));
  const isTestMode = params.get('test') === 'true';
  const t = isTestMode ? parseTimeOffsetSec(params.get('t')) : null;

  const episodeParam = params.get('episode');
  if (isValidKey(VALID_EPISODES, episodeParam)) {
    return {
      kind: 'episode',
      episode: episodeParam,
      guideTab,
      xray,
      chapter,
      hud,
      commentary,
      audio,
      speed,
      ...(t !== null ? { t } : {}),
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
      hud,
      commentary,
      audio,
      speed,
    };
  }

  const atlasParam = params.get('atlas');
  return {
    kind: 'landing',
    atlas: isValidKey(VALID_ATLAS_CLUSTERS, atlasParam) ? atlasParam : null,
    guideTab,
  };
}

function appendExperienceFlags(
  params: URLSearchParams,
  route: Extract<AppRoute, { kind: 'episode' | 'diver' }>,
  explicitFlags: boolean
): void {
  if (explicitFlags) {
    params.set('chapter', String(route.chapter ?? 1));
    params.set('xray', (route.xray ?? true) ? '1' : '0');
    params.set('hud', (route.hud ?? true) ? '1' : '0');
    params.set('commentary', (route.commentary ?? true) ? '1' : '0');
    params.set('audio', (route.audio ?? true) ? '1' : '0');
    params.set('speed', String(route.speed ?? 1));
    return;
  }
  if (route.xray !== null) params.set('xray', route.xray ? '1' : '0');
  if (route.chapter !== null) params.set('chapter', String(route.chapter));
  if (route.hud !== null) params.set('hud', route.hud ? '1' : '0');
  if (route.commentary !== null) params.set('commentary', route.commentary ? '1' : '0');
  if (route.audio !== null) params.set('audio', route.audio ? '1' : '0');
  if (route.speed !== null) params.set('speed', String(route.speed));
}

/**
 * Serializes an `AppRoute` to a canonical URL path + query string (relative to `/`).
 * Default landing (`atlas: null`, `guideTab: null`) serializes to `'/'`.
 * When `options.explicitFlags` is true (used by Share Episode), all 6 flags are emitted
 * explicitly with defaults filled in.
 */
export function serializeAppRoute(route: AppRoute, options?: SerializeAppRouteOptions): string {
  const params = new URLSearchParams();
  const explicitFlags = options?.explicitFlags === true;

  if (route.kind === 'episode') {
    params.set('episode', route.episode);
    appendExperienceFlags(params, route, explicitFlags);
  } else if (route.kind === 'diver') {
    params.set('diver', route.diver);
    if (route.mode !== 'typical') {
      params.set('mode', route.mode);
    }
    appendExperienceFlags(params, route, explicitFlags);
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
 * (ignoring subsidiary `guideTab`, `xray`, `chapter`, `hud`, `commentary`, `audio`, and `speed` flags),
 * so `popstate` or live URL mirroring never restarts an active dive.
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
 * Resolves the effective boolean flag state for a route: preserves `saved` when
 * `routeFlag` is `null` (omitted from URL), and overrides only when explicit.
 */
export function resolveAppliedFlag(saved: boolean, routeFlag: boolean | null): boolean {
  return routeFlag === null ? saved : routeFlag;
}

/**
 * Resolves the effective playback speed for a route: preserves `saved` when
 * `routeSpeed` is `null` (omitted from URL), and overrides only when explicit.
 */
export function resolveAppliedSpeed(
  saved: PlaybackSpeed,
  routeSpeed: PlaybackSpeed | null
): PlaybackSpeed {
  return routeSpeed === null ? saved : routeSpeed;
}

/**
 * Resolves the effective X-Ray state for a route: preserves `savedXray` when
 * `routeXray` is `null` (omitted from URL), and overrides only when explicit.
 */
export function resolveAppliedXray(savedXray: boolean, routeXray: boolean | null): boolean {
  return resolveAppliedFlag(savedXray, routeXray);
}
