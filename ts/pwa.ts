// Pure PWA cache configuration and Service Worker request classification helpers.
// Zero DOM, Worker, or Node built-in dependencies so SW, browser, and tests share one source of truth.

export const SHELL_CACHE = 'deepforagers-shell-v22';
export const AUDIO_CACHE = 'deepforagers-audio-v1';

export const SHELL_PRECACHE_URLS: readonly string[] = [
  '/',
  '/index.html',
  '/styles.css',
  '/styles.css?v=30',
  '/manifest.webmanifest',
  '/fonts/outfit-latin.woff2',
  '/fonts/plus-jakarta-sans-latin.woff2',
  '/icons/icon.svg',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/dist/app.js',
  '/dist/app.js?v=44',
  '/dist/audio.js',
  '/dist/chatClient.js',
  '/dist/chatContext.js',
  '/dist/data.js',
  '/dist/episodes.js',
  '/dist/hitHistory.js',
  '/dist/icons.js',
  '/dist/narrator.js',
  '/dist/pwa.js',
  '/dist/renderer.js',
  '/dist/steering.js',
  '/dist/types.js',
];

export type SwRouteStrategy = 'bypass' | 'navigate' | 'audio' | 'shell';

export interface SwClassifyInput {
  pathname: string;
  method: string;
  mode?: string;
  hasRangeHeader?: boolean;
  sameOrigin?: boolean;
}

const EXACT_SHELL_PATHS: ReadonlySet<string> = new Set([
  '/styles.css',
  '/manifest.webmanifest',
  '/favicon.ico',
]);

const SHELL_PATH_PREFIXES: readonly string[] = ['/dist/', '/icons/', '/fonts/'];

/**
 * Classifies an incoming Service Worker fetch into network-bypass, navigation,
 * lazy audio caching, or stale-while-revalidate app shell caching.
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

  if (EXACT_SHELL_PATHS.has(pathname) || SHELL_PATH_PREFIXES.some((p) => pathname.startsWith(p))) {
    return 'shell';
  }

  return 'bypass';
}

export function isCurrentCacheName(name: string): boolean {
  return name === SHELL_CACHE || name === AUDIO_CACHE;
}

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
