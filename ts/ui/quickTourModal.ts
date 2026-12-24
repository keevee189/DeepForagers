/**
 * @fileoverview Quick Tour onboarding carousel modal controller (Style A — Sea-Mist Paper Card).
 * Handles idempotent open/close, separate `localStorage` seen persistence, focus restoration,
 * lazy media loading (with clean poster fallback when `videoSrc` is null), clip-synced auto-advance
 * across chapters, a live bottom-edge video progress bar, click-to-pause/resume on the video stage,
 * `prefers-reduced-motion: reduce`, and explicit Slide 6 handover.
 */

import {
  QUICK_TOUR_AUTO_OPEN_DELAY_MS,
  QUICK_TOUR_INTERSTITIAL_MS,
  QUICK_TOUR_INTERSTITIAL_SRC,
  QUICK_TOUR_SEEN_STORAGE_KEY,
  QUICK_TOUR_SLIDES,
  QUICK_TOUR_VIDEO_PLAYBACK_RATE,
  hasSeenQuickTour,
  nextQuickTourSlideIndex,
  wrapFocusIndex,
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
  const stage = root.querySelector<HTMLElement>('#quick-tour-stage');
  const video = root.querySelector<HTMLVideoElement>('#quick-tour-video');
  const posterImg = root.querySelector<HTMLImageElement>('#quick-tour-poster');
  const videoProgressFill = root.querySelector<HTMLElement>('#quick-tour-video-progress-fill');
  const pauseBadgeEl = root.querySelector<HTMLElement>('#quick-tour-pause-badge');
  const interstitialEl = root.querySelector<HTMLElement>('#quick-tour-interstitial');
  const interstitialKameImg = root.querySelector<HTMLImageElement>('#quick-tour-interstitial-kame');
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
  let userPaused = false;
  let fallbackTimer: number | null = null;
  let interstitialTimer: number | null = null;
  let interstitialFadeTimer: number | null = null;
  let progressRafId: number | null = null;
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

  const clearInterstitial = (): void => {
    if (interstitialTimer !== null) {
      window.clearTimeout(interstitialTimer);
      interstitialTimer = null;
    }
    if (interstitialFadeTimer !== null) {
      window.clearTimeout(interstitialFadeTimer);
      interstitialFadeTimer = null;
    }
    if (interstitialEl) {
      interstitialEl.classList.remove('is-visible');
      interstitialEl.classList.add('hidden');
    }
  };

  const applyPlaybackRate = (): void => {
    if (!video) return;
    video.defaultPlaybackRate = QUICK_TOUR_VIDEO_PLAYBACK_RATE;
    video.playbackRate = QUICK_TOUR_VIDEO_PLAYBACK_RATE;
  };

  const stopProgressLoop = (): void => {
    if (progressRafId !== null) {
      window.cancelAnimationFrame(progressRafId);
      progressRafId = null;
    }
  };

  const syncPauseBadge = (): void => {
    if (!pauseBadgeEl) return;
    pauseBadgeEl.classList.toggle('hidden', !userPaused);
  };

  const isAutoAdvanceActive = (): boolean => {
    if (!openState) return false;
    if (prefersReducedMotion()) return false;
    if (currentIndex >= QUICK_TOUR_SLIDES.length - 1) return false;
    return !userPaused;
  };

  const syncVideoLoop = (): void => {
    if (!video) return;
    const active = isAutoAdvanceActive();
    video.loop = shouldLoopQuickTourVideo({
      autoAdvanceActive: active,
      reducedMotion: prefersReducedMotion(),
      isFinal: QUICK_TOUR_SLIDES[currentIndex]!.isFinal,
    });
  };

  const setStaticRailFills = (activeFillPct?: number): void => {
    for (let i = 0; i < railFills.length; i++) {
      const fill = railFills[i]!;
      fill.style.transition = 'none';
      fill.style.animation = 'none';
      if (i < currentIndex) {
        fill.style.width = '100%';
      } else if (i > currentIndex) {
        fill.style.width = '0%';
      } else if (activeFillPct !== undefined) {
        fill.style.width = `${activeFillPct}%`;
      }
    }
  };

  const updateProgressUi = (): void => {
    const slide = QUICK_TOUR_SLIDES[currentIndex]!;
    if (!slide.videoSrc || !video) return;
    const pct =
      Number.isFinite(video.duration) && video.duration > 0
        ? Math.max(0, Math.min(100, (video.currentTime / video.duration) * 100))
        : 0;
    if (videoProgressFill) {
      videoProgressFill.style.transition = 'none';
      videoProgressFill.style.width = `${pct}%`;
    }
    const activeFill = railFills[currentIndex];
    if (activeFill) {
      activeFill.style.transition = 'none';
      activeFill.style.width = `${pct}%`;
    }
  };

  const startProgressLoop = (): void => {
    stopProgressLoop();
    const slide = QUICK_TOUR_SLIDES[currentIndex]!;
    if (!openState || userPaused || !slide.videoSrc || !video) return;
    const tick = (): void => {
      if (!openState || userPaused) {
        progressRafId = null;
        return;
      }
      updateProgressUi();
      progressRafId = window.requestAnimationFrame(tick);
    };
    progressRafId = window.requestAnimationFrame(tick);
  };

  const resetProgressAnimation = (slide: QuickTourSlide, active: boolean): void => {
    if (videoProgressFill) {
      videoProgressFill.style.transition = 'none';
    }
    if (slide.videoSrc && video) {
      setStaticRailFills();
      updateProgressUi();
      if (openState && !userPaused) {
        startProgressLoop();
      } else {
        stopProgressLoop();
      }
      return;
    }

    stopProgressLoop();
    setStaticRailFills(active ? 0 : 100);
    if (videoProgressFill) {
      videoProgressFill.style.width = active ? '0%' : '100%';
    }
    if (!active) return;

    const activeFill = railFills[currentIndex];
    if (activeFill) {
      void activeFill.offsetWidth;
      activeFill.style.transition = `width ${slide.fallbackDurationMs}ms linear`;
      activeFill.style.width = '100%';
    }
    if (videoProgressFill) {
      void videoProgressFill.offsetWidth;
      videoProgressFill.style.transition = `width ${slide.fallbackDurationMs}ms linear`;
      videoProgressFill.style.width = '100%';
    }
  };

  const syncAutoAdvance = (): void => {
    clearFallbackTimer();
    const slide = QUICK_TOUR_SLIDES[currentIndex]!;
    const active = isAutoAdvanceActive();
    syncVideoLoop();
    syncPauseBadge();
    resetProgressAnimation(slide, active);

    if (!active) return;

    if (!slide.videoSrc) {
      fallbackTimer = window.setTimeout(() => {
        fallbackTimer = null;
        if (isAutoAdvanceActive() && currentIndex < QUICK_TOUR_SLIDES.length - 1) {
          advanceWithInterstitial(currentIndex + 1);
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

    if (videoProgressFill) {
      videoProgressFill.style.transition = 'none';
      videoProgressFill.style.width = '0%';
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
      applyPlaybackRate();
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

  const advanceWithInterstitial = (nextIndex: number): void => {
    const clamped = Math.max(0, Math.min(QUICK_TOUR_SLIDES.length - 1, nextIndex));
    if (!interstitialEl || prefersReducedMotion()) {
      goToSlide(clamped, false);
      return;
    }
    clearInterstitial();
    stopProgressLoop();
    clearFallbackTimer();
    interstitialEl.classList.remove('hidden');
    void interstitialEl.offsetWidth;
    interstitialEl.classList.add('is-visible');

    interstitialTimer = window.setTimeout(() => {
      interstitialTimer = null;
      if (!openState || userPaused) return;
      currentIndex = clamped;
      userPaused = false;
      renderSlide(clamped);
      interstitialEl.classList.remove('is-visible');
      interstitialFadeTimer = window.setTimeout(() => {
        interstitialFadeTimer = null;
        interstitialEl.classList.add('hidden');
      }, 280);
    }, QUICK_TOUR_INTERSTITIAL_MS);
  };

  const goToSlide = (index: number, _manual = false): void => {
    const clamped = Math.max(0, Math.min(QUICK_TOUR_SLIDES.length - 1, index));
    clearInterstitial();
    userPaused = false;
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
    clearInterstitial();
    userPaused = false;
    currentIndex = 0;
    triggerEl = openOpts?.triggerEl ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null);

    writeSeenFlag();
    root.classList.remove('hidden');
    root.setAttribute('aria-hidden', 'false');
    if (interstitialKameImg && !interstitialKameImg.getAttribute('src')) {
      interstitialKameImg.src = QUICK_TOUR_INTERSTITIAL_SRC;
    }
    renderSlide(0);
    btnClose?.focus({ preventScroll: true });
  };

  const close = (closeOpts?: QuickTourCloseOptions): void => {
    if (!openState) return;
    openState = false;
    userPaused = false;
    clearFallbackTimer();
    clearInterstitial();
    stopProgressLoop();
    syncPauseBadge();
    writeSeenFlag();
    if (video) {
      video.pause();
    }
    root.classList.add('hidden');
    root.setAttribute('aria-hidden', 'true');
    const restoreTarget = triggerEl;
    triggerEl = null;
    if (!closeOpts?.skipFocusRestore) {
      if (restoreTarget && document.contains(restoreTarget)) {
        restoreTarget.focus({ preventScroll: true });
      }
      if (!restoreTarget || document.activeElement !== restoreTarget) {
        for (const id of ['btn-explorer-menu', 'btn-landing-explorer']) {
          const el = document.getElementById(id);
          if (el instanceof HTMLElement && el.offsetParent !== null) {
            el.focus({ preventScroll: true });
            break;
          }
        }
      }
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
    if (!openState || interstitialTimer !== null) return;
    if (video?.ended) {
      userPaused = false;
      video.currentTime = 0;
      applyPlaybackRate();
      void video.play().catch(() => undefined);
      syncAutoAdvance();
      return;
    }
    userPaused = !userPaused;
    if (userPaused) {
      stopProgressLoop();
      clearFallbackTimer();
      video?.pause();
    } else if (video && QUICK_TOUR_SLIDES[currentIndex]!.videoSrc) {
      applyPlaybackRate();
      void video.play().catch(() => undefined);
    }
    syncAutoAdvance();
  });

  // On the document, so `Tab` also comes back when the focus is not on a control of the tour.
  document.addEventListener('keydown', (e) => {
    if (!openState || e.key !== 'Tab' || e.ctrlKey || e.metaKey || e.altKey) return;
    const controls = Array.from(root.querySelectorAll<HTMLElement>('button, [tabindex="0"]')).filter(
      (el) => el.getClientRects().length > 0 && !(el instanceof HTMLButtonElement && el.disabled) && getComputedStyle(el).visibility !== 'hidden'
    );
    if (controls.length === 0) return;
    e.preventDefault();
    controls[wrapFocusIndex(controls.length, controls.indexOf(document.activeElement as HTMLElement), e.shiftKey)]!.focus();
  });

  stage?.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    if (!e.repeat) stage.click();
  });

  if (video) {
    video.addEventListener('loadedmetadata', () => {
      applyPlaybackRate();
      if (openState) {
        updateProgressUi();
      }
    });
    video.addEventListener('timeupdate', () => {
      if (openState) {
        updateProgressUi();
      }
    });
    video.addEventListener('pause', () => {
      if (userPaused) {
        stopProgressLoop();
      }
    });
    video.addEventListener('play', () => {
      applyPlaybackRate();
      if (openState && !userPaused) {
        startProgressLoop();
      }
    });
    video.addEventListener('ended', () => {
      if (!openState) return;
      if (videoProgressFill) {
        videoProgressFill.style.width = '100%';
      }
      const activeFill = railFills[currentIndex];
      if (activeFill) {
        activeFill.style.width = '100%';
      }
      if (isAutoAdvanceActive() && currentIndex < QUICK_TOUR_SLIDES.length - 1) {
        advanceWithInterstitial(currentIndex + 1);
      } else if (QUICK_TOUR_SLIDES[currentIndex]!.isFinal) {
        stopProgressLoop();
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
