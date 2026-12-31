/**
 * @fileoverview Pure PWA cache manifest and Service Worker request-classification helpers.
 * Intentionally has zero DOM, Worker, or Node built-in dependencies so `sw.ts`, `app.ts`,
 * and unit tests share a single source of truth for offline caching and build-version checks.
 */

export const SHELL_CACHE = 'deepforagers-shell-v185';
export const AUDIO_CACHE = 'deepforagers-audio-v2';
export const STAMP_CACHE = 'deepforagers-stamps-v2';

export const SHELL_PRECACHE_URLS: readonly string[] = [
  '/',
  '/index.html',
  '/styles/01-base-shell.css',
  '/styles/01-base-shell.css?v=66',
  '/styles/02-top-bar-popovers.css',
  '/styles/02-top-bar-popovers.css?v=66',
  '/styles/03-hud-globe.css',
  '/styles/03-hud-globe.css?v=66',
  '/styles/04-story-dock-modals.css',
  '/styles/04-story-dock-modals.css?v=66',
  '/styles/05-fact-card-chat.css',
  '/styles/05-fact-card-chat.css?v=66',
  '/styles/06-field-guide-responsive.css',
  '/styles/06-field-guide-responsive.css?v=66',
  '/styles/07-atlas.css',
  '/styles/07-atlas.css?v=66',
  '/styles/08-voice-landscape.css',
  '/styles/08-voice-landscape.css?v=66',
  '/styles/09-passport-quiz.css',
  '/styles/09-passport-quiz.css?v=66',
  '/styles/10-depth-column.css',
  '/styles/10-depth-column.css?v=66',
  '/manifest.webmanifest',
  '/fonts/outfit-latin.woff2',
  '/fonts/plus-jakarta-sans-latin.woff2',
  '/fonts/nunito-latin.woff2',
  '/fonts/chewy-latin.woff2',
  '/icons/icon.svg',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/stamps/certified-by-kame.png',
  '/icons/stamps/kame-medallion.png',
  '/dist/app.js',
  '/dist/app.js?v=84',
  '/dist/app/bindings.js',
  '/dist/app/completeModal.js',
  '/dist/app/domCache.js',
  '/dist/app/keyboard.js',
  '/dist/app/routing.js',
  '/dist/app/screensaver.js',
  '/dist/app/settings.js',
  '/dist/app/wildlife.js',
  '/dist/atlasDepth.js',
  '/dist/atlasMap.js',
  '/dist/audio.js',
  '/dist/chatClient.js',
  '/dist/chatContext.js',
  '/dist/chatHistory.js',
  '/dist/chatHistoryStore.js',
  '/dist/content.js',
  '/dist/data.js',
  '/dist/divers.js',
  '/dist/episodeData.js',
  '/dist/episodeFeatureFacts.js',
  '/dist/episodePhysics.js',
  '/dist/episodes.js',
  '/dist/episodes/barreleyeThief.js',
  '/dist/episodes/blueWhaleGulp.js',
  '/dist/episodes/brinePool.js',
  '/dist/episodes/brinicle.js',
  '/dist/episodes/bubbleNet.js',
  '/dist/episodes/canvasExclusions.js',
  '/dist/episodes/coralSpawning.js',
  '/dist/episodes/cuttlefishHypnosis.js',
  '/dist/episodes/dolphinMudRing.js',
  '/dist/episodes/dvm.js',
  '/dist/episodes/electricRayBattery.js',
  '/dist/episodes/featureWorldPos.js',
  '/dist/episodes/gannetPlungeDive.js',
  '/dist/episodes/hammerheadBreathHold.js',
  '/dist/episodes/humboldtSquidDoubleLife.js',
  '/dist/episodes/hydrothermal.js',
  '/dist/episodes/iguanaColdDive.js',
  '/dist/episodes/larvaceanMucusPalace.js',
  '/dist/episodes/mantaRicochet.js',
  '/dist/episodes/mantisShrimpStrike.js',
  '/dist/episodes/octopusLongWatch.js',
  '/dist/episodes/orcaWaveWash.js',
  '/dist/episodes/progress.js',
  '/dist/episodes/sailfishInvisibleSword.js',
  '/dist/episodes/shared.js',
  '/dist/episodes/storyClock.js',
  '/dist/episodes/swordfishBulletTime.js',
  '/dist/episodes/telemetry.js',
  '/dist/episodes/thresherWhip.js',
  '/dist/episodes/whalefall.js',
  '/dist/geoMap.js',
  '/dist/hitHistory.js',
  '/dist/icons.js',
  '/dist/kameChallenges.js',
  '/dist/liveVoiceClient.js',
  '/dist/narrator.js',
  '/dist/passportStore.js',
  '/dist/pwa.js',
  '/dist/quickTour.js',
  '/dist/quizData.js',
  '/dist/quizzes/cetacean.js',
  '/dist/quizzes/deepLife.js',
  '/dist/quizzes/divers.js',
  '/dist/quizzes/diverTargets.js',
  '/dist/quizzes/pelagicHunters.js',
  '/dist/quizzes/polarAbyssal.js',
  '/dist/quizzes/sensoryReef.js',
  '/dist/quizzes/types.js',
  '/dist/voiceDock.js',
  '/dist/render/animalNames.js',
  '/dist/render/creatures.js',
  '/dist/render/depth25d.js',
  '/dist/render/divers.js',
  '/dist/render/episodes.js',
  '/dist/render/episodesShared.js',
  '/dist/render/phoneSplash.js',
  '/dist/render/episodes/polarAbyssal.js',
  '/dist/render/episodes/polarAbyssal/brinePool.js',
  '/dist/render/episodes/polarAbyssal/brinicle.js',
  '/dist/render/episodes/polarAbyssal/dvm.js',
  '/dist/render/episodes/polarAbyssal/hydrothermal.js',
  '/dist/render/episodes/polarAbyssal/shared.js',
  '/dist/render/episodes/polarAbyssal/whalefall.js',
  '/dist/render/episodes/cetaceanPack.js',
  '/dist/render/episodes/cetaceanPack/blueWhaleGulp.js',
  '/dist/render/episodes/cetaceanPack/bubbleNet.js',
  '/dist/render/episodes/cetaceanPack/dolphinMudRing.js',
  '/dist/render/episodes/cetaceanPack/gannetPlungeDive.js',
  '/dist/render/episodes/cetaceanPack/orcaWaveWash.js',
  '/dist/render/episodes/cetaceanPack/orcaWaveWashActors.js',
  '/dist/render/episodes/pelagicHunters.js',
  '/dist/render/episodes/pelagicHunters/hammerheadBreathHold.js',
  '/dist/render/episodes/pelagicHunters/sailfishInvisibleSword.js',
  '/dist/render/episodes/pelagicHunters/swordfishBulletTime.js',
  '/dist/render/episodes/pelagicHunters/thresherWhip.js',
  '/dist/render/episodes/sensoryReef.js',
  '/dist/render/episodes/sensoryReef/barreleyeThief.js',
  '/dist/render/episodes/sensoryReef/cuttlefishHypnosis.js',
  '/dist/render/episodes/sensoryReef/cuttlefishSeabed.js',
  '/dist/render/episodes/sensoryReef/electricRayBattery.js',
  '/dist/render/episodes/sensoryReef/iguanaColdDive.js',
  '/dist/render/episodes/sensoryReef/mantaRicochet.js',
  '/dist/render/episodes/sensoryReef/mantisShrimpStrike.js',
  '/dist/render/episodes/sensoryReef/mantisShrimpStrikeCard.js',
  '/dist/render/episodes/sensoryReef/shared.js',
  '/dist/render/episodes/deepTinyLife.js',
  '/dist/render/episodes/deepTinyLife/coralSpawning.js',
  '/dist/render/episodes/deepTinyLife/humboldtSquidDoubleLife.js',
  '/dist/render/episodes/deepTinyLife/larvaceanMucusPalace.js',
  '/dist/render/episodes/deepTinyLife/octopusLongWatch.js',
  '/dist/render/episodes/deepTinyLife/shared.js',
  '/dist/render/heroOverlays.js',
  '/dist/render/hitTest.js',
  '/dist/render/hudLayout.js',
  '/dist/render/sceneLabels.js',
  '/dist/render/mantaPanels.js',
  '/dist/render/divePanels.js',
  '/dist/render/sideCards.js',
  '/dist/render/layerDeps.js',
  '/dist/render/portrait.js',
  '/dist/render/sceneMath.js',
  '/dist/render/seafloor.js',
  '/dist/render/spine25d.js',
  '/dist/render/surfaceLayers.js',
  '/dist/render/waterColumn.js',
  '/dist/renderer.js',
  '/dist/routing.js',
  '/dist/screensaver.js',
  '/dist/simEngine.js',
  '/dist/sim/animalNames.js',
  '/dist/sim/effects.js',
  '/dist/sim/episodeAnimalNames.js',
  '/dist/sim/episodeSpotlights.js',
  '/dist/sim/episodeUpdate.js',
  '/dist/sim/heroDescent.js',
  '/dist/sim/heroForaging.js',
  '/dist/sim/heroSurface.js',
  '/dist/sim/runtime.js',
  '/dist/sim/refitEpisode.js',
  '/dist/sim/sceneCamera.js',
  '/dist/sim/tripState.js',
  '/dist/sim/wildlife.js',
  '/dist/soundscape.js',
  '/dist/steering.js',
  '/dist/types.js',
  '/dist/ui/chatHistoryUi.js',
  '/dist/ui/controllers.js',
  '/dist/ui/controllers/domRefs.js',
  '/dist/ui/controllers/expeditionAtlas.js',
  '/dist/ui/controllers/hud.js',
  '/dist/ui/controllers/hudLayout.js',
  '/dist/ui/controllers/overlays.js',
  '/dist/ui/depthColumn.js',
  '/dist/ui/captionPieces.js',
  '/dist/ui/atlasCatalog.js',
  '/dist/ui/experienceCard.js',
  '/dist/ui/episodeChapterStory.js',
  '/dist/ui/hudPanels.js',
  '/dist/ui/hudText.js',
  '/dist/ui/kameChallengeHud.js',
  '/dist/ui/panelCadence.js',
  '/dist/ui/passportModal.js',
  '/dist/ui/passportWiring.js',
  '/dist/ui/quickTourModal.js',
  '/dist/ui/quizModal.js',
  '/dist/ui/scenePanels.js',
  '/dist/ui/sceneText.js',
  '/dist/ui/stampArt.js',
];

export type SwRouteStrategy = 'bypass' | 'navigate' | 'audio' | 'stamp' | 'shell';

export interface SwClassifyInput {
  pathname: string;
  method: string;
  mode?: string;
  hasRangeHeader?: boolean;
  sameOrigin?: boolean;
}

const EXACT_SHELL_PATHS: ReadonlySet<string> = new Set([
  '/manifest.webmanifest',
  '/favicon.ico',
]);

const SHELL_PATH_PREFIXES: readonly string[] = ['/dist/', '/icons/', '/fonts/'];

/**
 * Classifies an incoming Service Worker fetch into network-bypass, navigation,
 * lazy audio caching, or cache-first app shell caching.
 */
export function classifySwRequest(input: SwClassifyInput): SwRouteStrategy {
  const { pathname, method, mode = '', hasRangeHeader = false, sameOrigin = true } = input;

  if (!sameOrigin || method.toUpperCase() !== 'GET' || hasRangeHeader) {
    return 'bypass';
  }

  if (pathname.startsWith('/api/') || pathname === '/sw.js' || pathname === '/pwa.js') {
    return 'bypass';
  }

  if (mode === 'navigate' || pathname === '/' || pathname === '/index.html') {
    return 'navigate';
  }

  if (pathname.startsWith('/audio/')) {
    return 'audio';
  }

  if (
    pathname.startsWith('/icons/stamps/') &&
    pathname !== '/icons/stamps/kame-medallion.png' &&
    pathname !== '/icons/stamps/certified-by-kame.png'
  ) {
    return 'stamp';
  }

  if (
    EXACT_SHELL_PATHS.has(pathname) ||
    (pathname.startsWith('/styles/') && pathname.endsWith('.css')) ||
    SHELL_PATH_PREFIXES.some((p) => pathname.startsWith(p))
  ) {
    return 'shell';
  }

  return 'bypass';
}

/** Names the shell cache of one build, so two builds never share a cache. */
export function shellCacheName(buildId: string): string {
  return `${SHELL_CACHE}-${buildId}`;
}

/** Returns true if a CacheStorage key is this build's shell cache or the active audio or stamp cache. */
export function isCurrentCacheName(name: string, buildId: string): boolean {
  return name === shellCacheName(buildId) || name === AUDIO_CACHE || name === STAMP_CACHE;
}

/**
 * Returns true when a shell cache lookup may fall back to `{ ignoreSearch: true }`.
 * Requests carrying an explicit `?v=` cache-busting query param must match exact URLs
 * online so bumped CSS/JS versions never serve stale cached assets.
 */
export function canIgnoreShellSearch(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl, 'http://localhost');
    return !parsed.searchParams.has('v');
  } catch {
    return false;
  }
}

/**
 * Determines whether the running client should reload to pick up a newly deployed server build.
 * Returns false when either version string is missing/empty to avoid accidental reload loops.
 */
export function shouldReloadForBuildVersion(
  knownVersion: string | null,
  latestVersion: string | undefined
): boolean {
  const normalizedKnown = knownVersion?.trim() ?? '';
  const normalizedLatest = latestVersion?.trim() ?? '';
  if (!normalizedKnown || !normalizedLatest) {
    return false;
  }
  return normalizedKnown !== normalizedLatest;
}
