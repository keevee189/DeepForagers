/**
 * @fileoverview Quick Tour onboarding carousel modal controller (Style A — Sea-Mist Paper Card).
 * Handles idempotent open/close, separate `localStorage` seen persistence, focus restoration,
 * lazy media loading (with clean poster fallback when `videoSrc` is null), clip-synced auto-advance,
 * hover/focus/tap pause, `prefers-reduced-motion: reduce`, and explicit Slide 6 handover.
 */

import {
  QUICK_TOUR_AUTO_OPEN_DELAY_MS,
  QUICK_TOUR_SEEN_STORAGE_KEY,
  QUICK_TOUR_SLIDES,
  hasSeenQuickTour,
  nextQuickTourSlideIndex,
  shouldAutoOpenQuickTour,
  shouldLoopQuickTourVideo,
  type QuickTourSlide,
} from '../quickTour.js';

export interface QuickTourModalOptions {
  readonly root: HTMLElement;
  readonly onLaunchHighlights: () => void;
}

export interface QuickTourOpenOptions {
  readonly triggerEl?: HTMLElement | null;
}

export interface QuickTourCloseOptions {
  readonly skipFocusRestore?: boolean;
}

export interface QuickTourModalController {
  isOpen(): boolean;
  hasSeen(): boolean;
  scheduleAutoOpen(canAutoOpen: () => boolean): void;
  open(options?: QuickTourOpenOptions): void;
  close(options?: QuickTourCloseOptions): void;
  goToSlide(index: number, manual?: boolean): void;
  prev(): void;
  next(): void;
  getCurrentSlideIndex(): number;
}

function readSeenFlag(): boolean {
  try {
    return hasSeenQuickTour(window.localStorage.getItem(QUICK_TOUR_SEEN_STORAGE_KEY));
  } catch {
    return false;
  }
}

function writeSeenFlag(): void {
  try {
    window.localStorage.setItem(QUICK_TOUR_SEEN_STORAGE_KEY, '1');
  } catch {
    // Ignore storage restrictions in private browsing modes
  }
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function createQuickTourModalController(
  options: QuickTourModalOptions
): QuickTourModalController {
  const { root, onLaunchHighlights } = options;

  const backdrop = root.querySelector<HTMLElement>('.quick-tour-backdrop');
  const card = root.querySelector<HTMLElement>('.quick-tour-card');
  const stage = root.querySelector<HTMLElement>('#quick-tour-stage');
  const video = root.querySelector<HTMLVideoElement>('#quick-tour-video');
  const posterImg = root.querySelector<HTMLImageElement>('#quick-tour-poster');
  const btnClose = root.querySelector<HTMLButtonElement>('#btn-quick-tour-close');
  const eyebrowEl = root.querySelector<HTMLElement>('#quick-tour-eyebrow');
  const titleEl = root.querySelector<HTMLElement>('#quick-tour-title');
  const bodyEl = root.querySelector<HTMLElement>('#quick-tour-body');
  const pillsEl = root.querySelector<HTMLElement>('#quick-tour-pills');
  const railEl = root.querySelector<HTMLElement>('#quick-tour-rail');
  const btnPrev = root.querySelector<HTMLButtonElement>('#btn-quick-tour-prev');
  const btnNext = root.querySelector<HTMLButtonElement>('#btn-quick-tour-next');
  const handoverEl = root.querySelector<HTMLElement>('#quick-tour-handover');
  const btnExplore = root.querySelector<HTMLButtonElement>('#btn-quick-tour-explore');
  const btnHighlights = root.querySelector<HTMLButtonElement>('#btn-quick-tour-highlights');

  let openState = false;
  let currentIndex = 0;
  let triggerEl: HTMLElement | null = null;
  let autoAdvancePaused = false;
  let manualPause = false;
  let hoverPause = false;
  let focusPause = false;
  let fallbackTimer: number | null = null;
  let preloadedNextSrc: string | null = null;
  let preloadVideo: HTMLVideoElement | null = null;
  const railButtons: HTMLButtonElement[] = [];
  const railFills: HTMLElement[] = [];

  const clearFallbackTimer = (): void => {
    if (fallbackTimer !== null) {
      window.clearTimeout(fallbackTimer);
      fallbackTimer = null;
    }
  };

  const isAutoAdvanceActive = (): boolean => {
    if (!openState) return false;
    if (prefersReducedMotion()) return false;
    if (currentIndex >= QUICK_TOUR_SLIDES.length - 1) return false;
    return !manualPause && !hoverPause && !focusPause && !autoAdvancePaused;
  };

  const syncVideoLoop = (): void => {
    if (!video) return;
    const active = isAutoAdvanceActive();
    video.loop = shouldLoopQuickTourVideo({
      autoAdvanceActive: active,
      reducedMotion: prefersReducedMotion(),
    });
  };

  const resetProgressAnimation = (slide: QuickTourSlide, active: boolean): void => {
    for (let i = 0; i < railFills.length; i++) {
      const fill = railFills[i]!;
      fill.style.transition = 'none';
      fill.style.animation = 'none';
      if (i < currentIndex) {
        fill.style.width = '100%';
      } else if (i > currentIndex) {
        fill.style.width = '0%';
      } else if (!active) {
        fill.style.width = '100%';
      } else {
        fill.style.width = '0%';
        void fill.offsetWidth;
        const durMs =
          video && slide.videoSrc && Number.isFinite(video.duration) && video.duration > 0
            ? Math.round(video.duration * 1000)
            : slide.fallbackDurationMs;
        fill.style.transition = `width ${durMs}ms linear`;
        fill.style.width = '100%';
      }
    }
  };

  const syncAutoAdvance = (): void => {
    clearFallbackTimer();
    const slide = QUICK_TOUR_SLIDES[currentIndex]!;
    const active = isAutoAdvanceActive();
    syncVideoLoop();
    resetProgressAnimation(slide, active);

    if (!active) return;

    if (!slide.videoSrc) {
      fallbackTimer = window.setTimeout(() => {
        fallbackTimer = null;
        if (isAutoAdvanceActive() && currentIndex < QUICK_TOUR_SLIDES.length - 1) {
          goToSlide(currentIndex + 1, false);
        }
      }, slide.fallbackDurationMs);
    }
  };

  const preloadNextSlide = (index: number): void => {
    const next = QUICK_TOUR_SLIDES[index + 1];
    if (!next || !next.videoSrc) return;
    if (preloadedNextSrc === next.videoSrc) return;
    preloadedNextSrc = next.videoSrc;
    if (!preloadVideo) {
      preloadVideo = document.createElement('video');
      preloadVideo.preload = 'metadata';
      preloadVideo.muted = true;
    }
    preloadVideo.src = next.videoSrc;
  };

  const renderRail = (): void => {
    if (!railEl || railButtons.length > 0) return;
    railEl.innerHTML = '';
    for (let i = 0; i < QUICK_TOUR_SLIDES.length; i++) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'quick-tour-segment';
      btn.setAttribute('aria-label', `Go to slide ${i + 1} of ${QUICK_TOUR_SLIDES.length}`);
      btn.dataset.slideIndex = String(i);
      const fill = document.createElement('span');
      fill.className = 'quick-tour-segment-fill';
      btn.appendChild(fill);
      btn.addEventListener('click', () => {
        goToSlide(i, true);
      });
      railEl.appendChild(btn);
      railButtons.push(btn);
      railFills.push(fill);
    }
  };

  const renderSlide = (index: number): void => {
    renderRail();
    const slide = QUICK_TOUR_SLIDES[index]!;
    if (eyebrowEl) eyebrowEl.textContent = slide.eyebrow;
    if (titleEl) titleEl.textContent = slide.title;
    if (bodyEl) bodyEl.textContent = slide.body;

    if (pillsEl) {
      pillsEl.innerHTML = '';
      for (const label of slide.desktopPills) {
        const chip = document.createElement('span');
        chip.className = 'quick-tour-keycap';
        chip.textContent = label;
        pillsEl.appendChild(chip);
      }
    }

    if (slide.videoSrc && video) {
      if (posterImg) posterImg.classList.add('hidden');
      video.classList.remove('hidden');
      video.poster = slide.posterSrc;
      if (video.getAttribute('src') !== slide.videoSrc) {
        video.src = slide.videoSrc;
        video.load();
      }
      video.currentTime = 0;
      video.muted = true;
      video.playsInline = true;
      void video.play().catch(() => undefined);
    } else {
      if (video) {
        video.pause();
        video.removeAttribute('src');
        video.classList.add('hidden');
      }
      if (posterImg) {
        posterImg.src = slide.posterSrc;
        posterImg.alt = `${slide.title} preview`;
        posterImg.classList.remove('hidden');
      }
    }

    for (let i = 0; i < railButtons.length; i++) {
      const btn = railButtons[i]!;
      btn.classList.toggle('is-active', i === index);
      btn.classList.toggle('is-done', i < index);
      btn.setAttribute('aria-current', i === index ? 'step' : 'false');
    }

    if (btnPrev) {
      btnPrev.disabled = index === 0;
    }
    if (btnNext) {
      btnNext.classList.toggle('hidden', slide.isFinal);
    }
    if (handoverEl) {
      handoverEl.classList.toggle('hidden', !slide.isFinal);
    }

    preloadNextSlide(index);
    syncAutoAdvance();
  };

  const goToSlide = (index: number, manual = false): void => {
    const clamped = Math.max(0, Math.min(QUICK_TOUR_SLIDES.length - 1, index));
    if (manual) {
      manualPause = true;
    }
    currentIndex = clamped;
    renderSlide(clamped);
  };

  const prev = (): void => {
    if (currentIndex <= 0) return;
    goToSlide(nextQuickTourSlideIndex(currentIndex, -1), true);
  };

  const next = (): void => {
    if (currentIndex >= QUICK_TOUR_SLIDES.length - 1) return;
    goToSlide(nextQuickTourSlideIndex(currentIndex, 1), true);
  };

  const open = (openOpts?: QuickTourOpenOptions): void => {
    if (openState) return; // Idempotent: never stack overlays
    openState = true;
    manualPause = false;
    autoAdvancePaused = false;
    hoverPause = false;
    focusPause = false;
    currentIndex = 0;
    triggerEl = openOpts?.triggerEl ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null);

    writeSeenFlag();
    root.classList.remove('hidden');
    root.setAttribute('aria-hidden', 'false');
    renderSlide(0);
    btnClose?.focus({ preventScroll: true });
  };

  const close = (closeOpts?: QuickTourCloseOptions): void => {
    if (!openState) return;
    openState = false;
    clearFallbackTimer();
    writeSeenFlag();
    if (video) {
      video.pause();
    }
    root.classList.add('hidden');
    root.setAttribute('aria-hidden', 'true');
    const restoreTarget = triggerEl;
    triggerEl = null;
    if (!closeOpts?.skipFocusRestore && restoreTarget && document.contains(restoreTarget)) {
      restoreTarget.focus({ preventScroll: true });
    }
  };

  backdrop?.addEventListener('click', () => close());
  btnClose?.addEventListener('click', () => close());
  btnPrev?.addEventListener('click', () => prev());
  btnNext?.addEventListener('click', () => next());
  btnExplore?.addEventListener('click', () => close());
  btnHighlights?.addEventListener('click', () => {
    close({ skipFocusRestore: true });
    onLaunchHighlights();
  });

  stage?.addEventListener('click', () => {
    if (!openState) return;
    autoAdvancePaused = true;
    syncAutoAdvance();
  });

  card?.addEventListener('mouseenter', () => {
    if (!openState) return;
    hoverPause = true;
    syncAutoAdvance();
  });
  card?.addEventListener('mouseleave', () => {
    if (!openState) return;
    hoverPause = false;
    syncAutoAdvance();
  });
  card?.addEventListener('focusin', (e: FocusEvent) => {
    if (!openState) return;
    if (e.target !== btnClose) {
      focusPause = true;
      syncAutoAdvance();
    }
  });
  card?.addEventListener('focusout', () => {
    if (!openState) return;
    window.setTimeout(() => {
      if (openState && card && !card.contains(document.activeElement)) {
        focusPause = false;
        syncAutoAdvance();
      }
    }, 0);
  });

  if (video) {
    video.addEventListener('loadedmetadata', () => {
      if (openState && isAutoAdvanceActive()) {
        resetProgressAnimation(QUICK_TOUR_SLIDES[currentIndex]!, true);
      }
    });
    video.addEventListener('ended', () => {
      if (!openState) return;
      if (isAutoAdvanceActive() && currentIndex < QUICK_TOUR_SLIDES.length - 1) {
        goToSlide(currentIndex + 1, false);
      }
    });
  }

  const scheduleAutoOpen = (canAutoOpen: () => boolean): void => {
    const check = (): boolean =>
      shouldAutoOpenQuickTour({
        seen: readSeenFlag(),
        search: window.location.search,
        isLanding: canAutoOpen(),
        screensaverActive: false,
        started: false,
      });
    if (!check()) return;
    window.setTimeout(() => {
      if (check()) open();
    }, QUICK_TOUR_AUTO_OPEN_DELAY_MS);
  };

  return {
    isOpen: () => openState,
    hasSeen: readSeenFlag,
    scheduleAutoOpen,
    open,
    close,
    goToSlide,
    prev,
    next,
    getCurrentSlideIndex: () => currentIndex,
  };
}
