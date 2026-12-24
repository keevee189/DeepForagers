/**
 * @fileoverview Pure Quick Tour slide registry and state helpers.
 * Zero DOM dependencies so unit tests and UI controller share one source of truth.
 */

export const QUICK_TOUR_SEEN_STORAGE_KEY = 'deepforagers.quickTourSeen';
export const QUICK_TOUR_AUTO_OPEN_DELAY_MS = 450;
export const QUICK_TOUR_INTERSTITIAL_MS = 1_100;
export const QUICK_TOUR_INTERSTITIAL_SRC = '/media/quick-tour/kame-interstitial.png';
export const QUICK_TOUR_VIDEO_PLAYBACK_RATE = 0.8;

export interface QuickTourSlide {
  readonly index: number;
  readonly eyebrow: string;
  readonly title: string;
  readonly body: string;
  readonly desktopPills: readonly string[];
  readonly posterSrc: string;
  readonly videoSrc: string | null;
  readonly fallbackDurationMs: number;
  readonly isFinal: boolean;
}

/** Locked 6-slide Copy Deck from `plans/features/quick-tour/DESIGN.md` §2.A.3. */
export const QUICK_TOUR_SLIDES: readonly QuickTourSlide[] = [
  {
    index: 0,
    eyebrow: 'SLIDE 1 · OCEAN ATLAS',
    title: 'Explore the Living Ocean Atlas',
    body: 'Pick a pin on the globe, browse the episode index, or search by name—from sunlit reefs to polar trenches.',
    desktopPills: ['/ · Search', 'V · Highlights'],
    posterSrc: '/media/quick-tour/slide-1.jpg',
    videoSrc: '/media/quick-tour/slide-1.mp4',
    fallbackDurationMs: 11_633,
    isFinal: false,
  },
  {
    index: 1,
    eyebrow: 'SLIDE 2 · ANATOMY & CHAPTERS',
    title: 'See Inside with Live X-Ray',
    body: 'Flip on X-Ray [Key: X] anytime to watch beating hearts, lungs, and prey strikes—or jump between chapters [1–4].',
    desktopPills: ['X · X-Ray', '1–4 · Chapters'],
    posterSrc: '/media/quick-tour/slide-2.jpg',
    videoSrc: '/media/quick-tour/slide-2.mp4',
    fallbackDurationMs: 10_367,
    isFinal: false,
  },
  {
    index: 2,
    eyebrow: 'SLIDE 3 · DISCOVERY',
    title: 'Tap Sea Life for Facts & Stickers',
    body: 'Click any swimming creature (🐢) to pause the dive, read its story, and collect its sticker (⭐).',
    desktopPills: ['F · Field Guide'],
    posterSrc: '/media/quick-tour/slide-3.jpg',
    videoSrc: '/media/quick-tour/slide-3.mp4',
    fallbackDurationMs: 9_067,
    isFinal: false,
  },
  {
    index: 3,
    eyebrow: 'SLIDE 4 · QUIZZES & STAMPS',
    title: 'Quizzes & Passport Stamps',
    body: 'Finish an episode, take a quick quiz, and earn passport stamps—from Bronze (🥉) to Gold (🥇).',
    desktopPills: ['P · Passport'],
    posterSrc: '/media/quick-tour/slide-4.jpg',
    videoSrc: '/media/quick-tour/slide-4.mp4',
    fallbackDurationMs: 10_767,
    isFinal: false,
  },
  {
    index: 4,
    eyebrow: 'SLIDE 5 · AI GUIDE',
    title: 'Ask Kame Anything',
    body: 'Enable voice chat in Settings (⚙️), hold Kame to talk (🎙️), or tap Kame to chat (💬).',
    desktopPills: ['Hold K · Voice'],
    posterSrc: '/media/quick-tour/slide-5.jpg',
    videoSrc: '/media/quick-tour/slide-5.mp4',
    fallbackDurationMs: 12_000,
    isFinal: false,
  },
  {
    index: 5,
    eyebrow: 'SLIDE 6 · CONTROLS & SHORTCUTS',
    title: 'Make It Yours',
    body: 'Use keyboard or mouse to adjust speed, voice, Cinema Mode, or X-Ray. [Key: ?] shows keyboard shortcuts.',
    desktopPills: [', · Settings', '? · Shortcuts'],
    posterSrc: '/media/quick-tour/slide-6.jpg',
    videoSrc: '/media/quick-tour/slide-6.mp4',
    fallbackDurationMs: 13_233,
    isFinal: true,
  },
];

/** Returns true when the persisted Quick Tour flag marks the onboarding tour as already seen. */
export function hasSeenQuickTour(raw: string | null): boolean {
  if (!raw) return false;
  const normalized = raw.trim().toLowerCase();
  return normalized === '1' || normalized === 'true';
}

export interface AutoOpenQuickTourInput {
  readonly seen: boolean;
  readonly search: string;
  readonly isLanding: boolean;
  readonly screensaverActive: boolean;
  readonly started: boolean;
}

/**
 * Returns true only on a first-time Atlas landing load without `?test=true`.
 * Manual replay from Settings bypasses this check.
 */
export function shouldAutoOpenQuickTour(input: AutoOpenQuickTourInput): boolean {
  if (input.seen || !input.isLanding || input.screensaverActive || input.started) {
    return false;
  }
  const params = new URLSearchParams(input.search);
  if (params.get('test') === 'true') {
    return false;
  }
  return true;
}

/**
 * Omits `<video loop>` while auto-advance is active so slides advance cleanly on `ended`,
 * and on the final slide so it plays once and stops cleanly; enables `loop` otherwise when
 * paused or reduced-motion is preferred.
 */
export function shouldLoopQuickTourVideo(input: {
  readonly autoAdvanceActive: boolean;
  readonly reducedMotion: boolean;
  readonly isFinal?: boolean;
}): boolean {
  if (input.isFinal) return false;
  return input.reducedMotion || !input.autoAdvanceActive;
}

/** Clamps slide navigation to `[0, total - 1]`. */
export function nextQuickTourSlideIndex(
  current: number,
  delta: 1 | -1,
  total: number = QUICK_TOUR_SLIDES.length
): number {
  if (total <= 0) return 0;
  return Math.max(0, Math.min(total - 1, current + delta));
}

/** Which of `count` controls `Tab` (or `Shift+Tab`) goes to from `current`; `-1` means the focus is outside them. */
export function wrapFocusIndex(count: number, current: number, backwards: boolean): number {
  if (current < 0) return backwards ? count - 1 : 0;
  return (current + (backwards ? count - 1 : 1)) % count;
}
