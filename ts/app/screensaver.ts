import type { OceanAudio } from '../audio.js';
import { getDiverSpec } from '../divers.js';
import { EPISODE_CATALOG } from '../episodes.js';
import type { DocumentaryNarrator } from '../narrator.js';
import type { OceanRenderer } from '../renderer.js';
import { serializeAppRoute } from '../routing.js';
import {
  SCREENSAVER_CLIPS,
  SCREENSAVER_DIVER_CLIPS,
  SCREENSAVER_IDLE_TIMEOUT_MS,
  SCREENSAVER_PILL_VISIBLE_MS,
  SCREENSAVER_TOUCH_PROMPT_MS,
  createScreensaverBag,
  isScreensaverDiver,
  type ScreensaverClipId,
} from '../screensaver.js';
import {
  createDiveTripState,
  seekDiverToStep,
  seekEpisodeToSec,
  type SimRuntime,
} from '../simEngine.js';
import type {
  CreatureInstance,
  DiveMode,
  DiverSpecies,
  RareEpisodeId,
  SimulationState,
} from '../types.js';
import type {
  DomRefs,
  ExpeditionAtlasController,
  OverlaysController,
} from '../ui/controllers.js';
import type { VoiceDockController } from '../voiceDock.js';

export interface ScreensaverHost {
  readonly dom: DomRefs;
  readonly canvas: HTMLCanvasElement;
  readonly renderer: OceanRenderer;
  readonly audio: OceanAudio;
  readonly narrator: DocumentaryNarrator;
  readonly overlays: OverlaysController;
  readonly atlas: ExpeditionAtlasController;
  readonly voiceDock: VoiceDockController;
  readonly simRuntime: SimRuntime;
  readonly state: SimulationState;
  readonly pxPerMeter: number;
  readonly idleReelEnabled: boolean;
  readonly speedMultiplier: number;
  screensaverActive: boolean;
  screensaverOwnsFullscreen: boolean;
  screensaverBag: ScreensaverClipId[];
  screensaverCurrentClip: ScreensaverClipId | null;
  screensaverLastBagClip: ScreensaverClipId | null;
  screensaverClipElapsedSec: number;
  screensaverClipDurationSec: number;
  screensaverFadePhase: 'none' | 'out' | 'in';
  screensaverFadeSec: number;
  screensaverPillTimer: number | null;
  screensaverIdleTimer: number | null;
  screensaverSavedAtlasView: 'atlas' | 'list';
  screensaverSavedSpeed: 0.5 | 1 | 1.5 | 2;
  screensaverSavedXray: boolean;
  screensaverPillRect: { x: number; y: number; w: number; h: number } | null;
  screensaverStartToken: number;
  screensaverIdleStarted: boolean;
  reelPromptOpen: boolean;
  reelPromptClip: ScreensaverClipId | null;
  reelPromptOpenedMs: number;
  reelPromptTimer: number | null;
  started: boolean;
  paused: boolean;
  heroInspectLatched: boolean;
  selectedDiver: DiverSpecies;
  selectedMode: DiveMode;
  isSettingsOpen(): boolean;
  isShortcutsOpen(): boolean;
  closeExperienceModals(): void;
  setCinemaMode(enabled: boolean): void;
  spawnWildlife(maxDiveDepth: number, seafloorDepth: number | null): CreatureInstance[];
  spawnEpisodeWildlife(episodeId: RareEpisodeId, anchorX: number): CreatureInstance[];
  markDirty(hud?: boolean): void;
  syncXrayButton(): void;
  setSpeed(speed: number, persist?: boolean): void;
  resetToLandingState(): void;
  applyDiverUI(diver: DiverSpecies, episodeId?: RareEpisodeId): void;
  startNewTrip(mode?: DiveMode): void;
  startEpisodeTrip(episodeId: RareEpisodeId, isSurprise?: boolean): void;
}

export function syncScreensaverIdleSwitch(host: ScreensaverHost): void {
  for (const btn of [host.dom.btnScreensaverIdle, host.dom.btnReelPromptIdle]) {
    btn.setAttribute('aria-checked', String(host.idleReelEnabled));
    btn.textContent = host.idleReelEnabled ? 'On' : 'Off';
  }
}

/** Touch tap on the running reel: freeze it and ask "Leave the Ocean Reel?" (fix ocean-reel-exit-fixes). */
export function openReelPrompt(host: ScreensaverHost): void {
  if (!host.screensaverActive || host.reelPromptOpen) return;
  const clipId = host.screensaverCurrentClip;
  if (!clipId) return;
  host.reelPromptOpen = true;
  host.reelPromptClip = clipId;
  host.reelPromptOpenedMs = performance.now();

  const title = host.dom.screensaverPillTitle.textContent ?? '';
  host.dom.reelPromptClip.textContent = title;
  host.dom.reelPromptDiveName.textContent = title;
  host.dom.btnReelDive.setAttribute('aria-label', `Dive in: open ${title}`);
  host.dom.reelPromptIdle.classList.toggle('hidden', !host.screensaverIdleStarted);
  syncScreensaverIdleSwitch(host);

  clearScreensaverPillTimer(host);
  host.dom.screensaverPill.classList.add('is-faded');
  host.dom.screensaverPill.inert = true;
  host.canvas.inert = true;
  host.audio.setDucking(true);

  host.dom.reelPrompt.classList.remove('hidden');
  restartReelPromptTimer(host);
  host.dom.btnReelKeep.focus({ preventScroll: true });
}

/** Closes the touch prompt; `resume` (Keep watching / backdrop / Esc / timeout) un-freezes the reel and shows the pill. */
export function closeReelPrompt(host: ScreensaverHost, resume = true): void {
  if (!host.reelPromptOpen) return;
  host.reelPromptOpen = false;
  if (host.reelPromptTimer !== null) {
    window.clearTimeout(host.reelPromptTimer);
    host.reelPromptTimer = null;
  }
  host.dom.reelPrompt.classList.add('hidden');
  host.dom.screensaverPill.inert = false;
  host.canvas.inert = false;
  const activeEl = document.activeElement;
  if (activeEl instanceof HTMLElement && host.dom.reelPrompt.contains(activeEl)) {
    activeEl.blur();
  }
  if (resume && host.screensaverActive) {
    // Mid-crossfade the overlay is still dark; keep the sound ducked until the swap un-ducks it.
    if (host.screensaverFadePhase !== 'out') {
      host.audio.setDucking(false);
    }
    revealScreensaverPill(host);
  }
}

/** (Re)starts the 10 s auto-resume timer and its draining bar on Keep watching. */
export function restartReelPromptTimer(host: ScreensaverHost): void {
  if (host.reelPromptTimer !== null) {
    window.clearTimeout(host.reelPromptTimer);
  }
  host.reelPromptTimer = window.setTimeout(() => {
    host.reelPromptTimer = null;
    closeReelPrompt(host);
  }, SCREENSAVER_TOUCH_PROMPT_MS);
  const bar = host.dom.btnReelKeep.querySelector<HTMLElement>('.reel-prompt-timer');
  if (bar) {
    bar.style.animation = 'none';
    void bar.offsetWidth;
    bar.style.animation = '';
  }
}

/** Keeps keyboard focus inside the prompt card (Tab / Shift+Tab). */
export function cycleReelPromptFocus(host: ScreensaverHost, backwards: boolean): void {
  const buttons = Array.from(host.dom.reelPrompt.querySelectorAll<HTMLButtonElement>('button')).filter(
    (b) => b.offsetParent !== null
  );
  if (buttons.length === 0) return;
  const idx = buttons.indexOf(document.activeElement as HTMLButtonElement);
  const next = idx < 0 ? 0 : (idx + (backwards ? buttons.length - 1 : 1)) % buttons.length;
  buttons[next]!.focus();
}

export function clearScreensaverIdleTimer(host: ScreensaverHost): void {
  if (host.screensaverIdleTimer !== null) {
    window.clearTimeout(host.screensaverIdleTimer);
    host.screensaverIdleTimer = null;
  }
}

export function resetScreensaverIdleTimer(host: ScreensaverHost): void {
  clearScreensaverIdleTimer(host);
  if (
    !host.idleReelEnabled ||
    host.screensaverActive ||
    host.started ||
    document.visibilityState !== 'visible'
  ) {
    return;
  }
  host.screensaverIdleTimer = window.setTimeout(() => {
    host.screensaverIdleTimer = null;
    if (
      host.idleReelEnabled &&
      !host.screensaverActive &&
      !host.started &&
      document.visibilityState === 'visible' &&
      !host.overlays.isGuideOpen() &&
      !host.overlays.isGeminiOpen() &&
      !host.isSettingsOpen() &&
      !host.isShortcutsOpen()
    ) {
      startScreensaver(host, true);
    }
  }, SCREENSAVER_IDLE_TIMEOUT_MS);
}

export function clearScreensaverPillTimer(host: ScreensaverHost): void {
  if (host.screensaverPillTimer !== null) {
    window.clearTimeout(host.screensaverPillTimer);
    host.screensaverPillTimer = null;
  }
}

export function scheduleScreensaverPillHide(host: ScreensaverHost): void {
  clearScreensaverPillTimer(host);
  host.screensaverPillTimer = window.setTimeout(() => {
    host.screensaverPillTimer = null;
    if (host.screensaverActive && !host.dom.screensaverPill.contains(document.activeElement)) {
      host.dom.screensaverPill.classList.add('is-faded');
    }
  }, SCREENSAVER_PILL_VISIBLE_MS);
}

export function revealScreensaverPill(host: ScreensaverHost): void {
  if (!host.screensaverActive || host.reelPromptOpen) return;
  host.dom.screensaverPill.classList.remove('is-faded');
  scheduleScreensaverPillHide(host);
}

export function measureScreensaverPillRect(host: ScreensaverHost): void {
  if (host.dom.screensaverPill.classList.contains('hidden')) {
    host.screensaverPillRect = null;
    return;
  }
  const r = host.dom.screensaverPill.getBoundingClientRect();
  if (r.width > 0 && r.height > 0) {
    host.screensaverPillRect = {
      x: Math.floor(r.left),
      y: Math.floor(r.top),
      w: Math.ceil(r.width),
      h: Math.ceil(r.height),
    };
  }
}

export function startScreensaver(host: ScreensaverHost, isIdle: boolean): void {
  if (host.screensaverActive || host.started) return;
  clearScreensaverIdleTimer(host);

  host.screensaverSavedAtlasView = host.atlas.getViewMode();
  host.screensaverSavedSpeed = host.speedMultiplier as 0.5 | 1 | 1.5 | 2;
  host.screensaverSavedXray = host.state.xrayMode;
  host.screensaverActive = true;
  host.voiceDock.cancelActiveTurn();
  host.voiceDock.syncVisibility();
  host.screensaverIdleStarted = isIdle;
  host.screensaverOwnsFullscreen = false;
  host.screensaverStartToken += 1;
  const token = host.screensaverStartToken;

  if (!isIdle) {
    host.audio.init();
    host.audio.setBedMuted(false);
  } else if (host.audio.getContext()?.state === 'running') {
    host.audio.setBedMuted(false);
  }

  let requestedFullscreen = false;
  if (!isIdle && typeof host.dom.appRoot.requestFullscreen === 'function') {
    requestedFullscreen = true;
    try {
      const p = host.dom.appRoot.requestFullscreen();
      if (p && typeof p.then === 'function') {
        void p
          .then(() => {
            if (host.screensaverActive && host.screensaverStartToken === token) {
              host.screensaverOwnsFullscreen = true;
            }
          })
          .catch(() => {
            host.screensaverOwnsFullscreen = false;
          });
      }
    } catch {
      requestedFullscreen = false;
    }
  }

  const reelUrl = new URL(window.location.href);
  reelUrl.searchParams.set('reel', '1');
  window.history.pushState(null, '', `${reelUrl.pathname}${reelUrl.search}`);

  host.narrator.stop();
  host.closeExperienceModals();
  host.dom.appRoot.classList.add('screensaver-active');
  host.setCinemaMode(true);
  host.started = true;
  host.paused = false;
  host.heroInspectLatched = false;
  host.state.heroInspectZoom = 1;
  host.state.heroInspectPivot = null;

  host.dom.screensaverPill.classList.remove('hidden', 'is-faded');
  host.dom.screensaverIdleRow.classList.toggle('hidden', !isIdle);
  syncScreensaverIdleSwitch(host);
  host.dom.screensaverCrossfade.classList.add('active');

  const beginFirstClip = (): void => {
    if (!host.screensaverActive || host.screensaverStartToken !== token) return;
    loadNextScreensaverClip(host);
    host.dom.screensaverCrossfade.classList.remove('active');
  };

  if (requestedFullscreen) {
    let settled = false;
    const finish = (): void => {
      if (settled) return;
      settled = true;
      document.removeEventListener('fullscreenchange', onFsChange);
      beginFirstClip();
    };
    const onFsChange = (): void => finish();
    document.addEventListener('fullscreenchange', onFsChange, { once: true });
    window.setTimeout(finish, 300);
  } else {
    beginFirstClip();
  }
}

function loadNextScreensaverClip(host: ScreensaverHost): void {
  if (host.screensaverBag.length === 0) {
    host.screensaverBag = createScreensaverBag(Math.random, host.screensaverLastBagClip);
  }
  const clipId = host.screensaverBag.shift()!;
  host.screensaverLastBagClip = clipId;
  host.screensaverCurrentClip = clipId;
  host.screensaverClipElapsedSec = 0;
  host.screensaverFadePhase = 'none';
  host.screensaverFadeSec = 0;

  host.heroInspectLatched = false;
  host.state.heroInspectZoom = 1;
  host.state.heroInspectPivot = null;

  if (isScreensaverDiver(clipId)) {
    const spec = SCREENSAVER_DIVER_CLIPS[clipId];
    host.screensaverClipDurationSec = spec.durationSec;
    const fresh = createDiveTripState(clipId, spec.mode, {
      viewportWidth: host.renderer.width,
      pxPerMeter: host.pxPerMeter,
      xrayMode: spec.xray,
    });
    Object.assign(host.state, fresh);
    const s = host.state;
    const maxWildlifeDepth = s.isSleepDive
      ? Math.max(s.sleepDepth + 80, 400)
      : Math.max(s.targetDepth, ...s.foragingStops.map((st) => st.depth));
    const anyBenthicStop = s.foragingStops.find((st) => st.preyData.habitat === 'benthic');
    const wildlifeSeafloor =
      s.seafloorDepth ?? (anyBenthicStop ? anyBenthicStop.depth + 14 : null);
    const creatures = host.spawnWildlife(maxWildlifeDepth, wildlifeSeafloor);
    seekDiverToStep(
      s,
      spec.stepIndex,
      { viewportWidth: host.renderer.width, pxPerMeter: host.pxPerMeter, rng: Math.random },
      host.simRuntime,
      { creatures }
    );
    s.popups = [];
    s.activeSpotlight = null;
    host.simRuntime.pendingSpotlight = null;
    host.dom.screensaverPillTitle.textContent = getDiverSpec(clipId).shortLabel;
  } else {
    const spec = SCREENSAVER_CLIPS[clipId];
    host.screensaverClipDurationSec = spec.durationSec;
    const anchorX = Math.max(260, host.renderer.width * 0.56);
    const creatures = host.spawnEpisodeWildlife(clipId, anchorX);
    seekEpisodeToSec(
      host.state,
      clipId,
      spec.startSec,
      { viewportWidth: host.renderer.width, pxPerMeter: host.pxPerMeter, rng: Math.random },
      host.simRuntime,
      { xray: spec.xray, creatures }
    );
    host.dom.screensaverPillTitle.textContent = EPISODE_CATALOG[clipId].shortTitle;
  }

  host.dom.btnScreensaverOpen.setAttribute('aria-label', `Open ${host.dom.screensaverPillTitle.textContent ?? ''}`);
  measureScreensaverPillRect(host);
  host.renderer.setHudLayout({
    topInset: 12,
    bottomInset: 12,
    obstacles: host.screensaverPillRect ? [host.screensaverPillRect] : [],
    viewportW: host.renderer.width,
    viewportH: host.renderer.height,
  });
  revealScreensaverPill(host);
  host.markDirty(true);
}

export function stepScreensaver(host: ScreensaverHost, rawDt: number): void {
  host.screensaverClipElapsedSec += rawDt;
  if (
    host.screensaverFadePhase === 'none' &&
    host.screensaverClipElapsedSec >= host.screensaverClipDurationSec - 0.3
  ) {
    host.screensaverFadePhase = 'out';
    host.screensaverFadeSec = 0;
    host.dom.screensaverCrossfade.classList.add('active');
    host.audio.setDucking(true);
  } else if (host.screensaverFadePhase === 'out') {
    host.screensaverFadeSec += rawDt;
    if (host.screensaverFadeSec >= 0.3) {
      loadNextScreensaverClip(host);
      host.screensaverFadePhase = 'in';
      host.screensaverFadeSec = 0;
      host.dom.screensaverCrossfade.classList.remove('active');
      host.audio.setDucking(false);
    }
  } else if (host.screensaverFadePhase === 'in') {
    host.screensaverFadeSec += rawDt;
    if (host.screensaverFadeSec >= 0.3) {
      host.screensaverFadePhase = 'none';
    }
  }
}

export function stopScreensaver(host: ScreensaverHost, reason: 'popstate' | 'open_episode' | 'exit'): void {
  if (!host.screensaverActive) return;
  closeReelPrompt(host, false);
  host.screensaverActive = false;
  host.voiceDock.syncVisibility();
  // A later session must never show or open this session's clip before its own first clip loads.
  host.screensaverCurrentClip = null;
  host.screensaverStartToken += 1;
  clearScreensaverPillTimer(host);
  host.dom.screensaverCrossfade.classList.remove('active');
  host.dom.screensaverPill.classList.add('hidden');
  host.dom.screensaverPill.classList.remove('is-faded');
  host.dom.appRoot.classList.remove('screensaver-active');
  host.screensaverPillRect = null;
  host.audio.setDucking(false);
  host.audio.setBedMuted(true);

  host.state.xrayMode = host.screensaverSavedXray;
  host.syncXrayButton();

  if (host.screensaverOwnsFullscreen) {
    host.screensaverOwnsFullscreen = false;
    if (document.fullscreenElement && typeof document.exitFullscreen === 'function') {
      void document.exitFullscreen().catch(() => undefined);
    }
  }

  // Not `_returnToLandingHome()`: that zooms the Atlas to World View and pushes a history entry (D8, D15).
  host.resetToLandingState();
  host.setSpeed(host.screensaverSavedSpeed, false);
  if (reason === 'exit' && host.screensaverSavedAtlasView === 'list') {
    host.atlas.setViewMode('list');
  }
  resetScreensaverIdleTimer(host);
}

export function exitScreensaverViaHistory(host: ScreensaverHost): void {
  if (!host.screensaverActive) return;
  if (new URLSearchParams(window.location.search).has('reel')) {
    window.history.back();
  } else {
    stopScreensaver(host, 'exit');
  }
}

export function openActiveScreensaverEpisode(
  host: ScreensaverHost,
  clipOverride: ScreensaverClipId | null = null
): void {
  const clipId = clipOverride ?? host.screensaverCurrentClip;
  if (!clipId) {
    exitScreensaverViaHistory(host);
    return;
  }
  stopScreensaver(host, 'open_episode');
  host.closeExperienceModals();
  host.audio.init();
  host.audio.setBedMuted(false);
  host.started = true;
  if (isScreensaverDiver(clipId)) {
    const mode = SCREENSAVER_DIVER_CLIPS[clipId].mode;
    const diverUrl = serializeAppRoute({
      kind: 'diver',
      diver: clipId,
      mode,
      guideTab: null,
      xray: null,
      chapter: null,
      hud: null,
      commentary: null,
      audio: null,
      speed: null,
    });
    window.history.replaceState(null, '', diverUrl);
    host.selectedDiver = clipId;
    host.selectedMode = mode;
    host.applyDiverUI(clipId);
    host.startNewTrip(mode);
  } else {
    const epUrl = serializeAppRoute({
      kind: 'episode',
      episode: clipId,
      guideTab: null,
      xray: null,
      chapter: null,
      hud: null,
      commentary: null,
      audio: null,
      speed: null,
    });
    window.history.replaceState(null, '', epUrl);
    host.startEpisodeTrip(clipId, false);
  }
}
