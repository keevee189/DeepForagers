import {
  BASE_PX_PER_METER,
  EPISODE_SPOTLIGHT_BEATS,
  episodeAnchorX,
  getDiverPhaseStepIndex,
  resetSimRuntime,
  seekEpisodeToSec,
  stepSimulation,
  stepSpotlight,
  type SimEnv,
  type SimEvent,
  type SimRuntime,
} from '../simEngine.js';
import { EPISODE_CATALOG } from '../episodeData.js';
import { getEpisodeChapterStartSec, getEpisodeStoryTime } from '../episodes.js';
import type { CreatureInstance } from '../types.js';
import type { OceanAudio } from '../audio.js';
import { announceEpisodeChapter, type ChapterStoryHost } from '../ui/episodeChapterStory.js';
import type { PlaybackSpeed } from '../chatContext.js';
import { getDiverSpec } from '../divers.js';
import { resetGeoGlobeToNeutralHome, type GeoGlobeState } from '../geoMap.js';
import type { DocumentaryNarrator } from '../narrator.js';
import type { OceanRenderer } from '../renderer.js';
import {
  coerceHeroRouteMode,
  isSameRouteExperience,
  resolveAppliedFlag,
  serializeAppRoute,
  type AppRoute,
  type HeroRouteMode,
  type RouteChapter,
} from '../routing.js';
import type {
  DiveMode,
  DiverSpecies,
  EpisodeFeatureId,
  RareEpisodeId,
  SimulationState,
} from '../types.js';
import type {
  DomRefs,
  ExpeditionAtlasController,
  HudController,
  OverlaysController,
} from '../ui/controllers.js';
import type { VoiceDockController } from '../voiceDock.js';

export interface RoutingHost {
  readonly dom: DomRefs;
  readonly canvas: HTMLCanvasElement;
  readonly renderer: OceanRenderer;
  readonly audio: OceanAudio;
  readonly narrator: DocumentaryNarrator;
  readonly paused: boolean;
  readonly speedMultiplier: number;
  autoplayUnlockArmed: boolean;
  readonly hud: HudController;
  readonly overlays: OverlaysController;
  readonly atlas: ExpeditionAtlasController;
  readonly voiceDock: VoiceDockController;
  readonly geoGlobe: GeoGlobeState;
  readonly simRuntime: SimRuntime;
  readonly clickTrail: { clear(): void };
  readonly state: SimulationState;
  readonly preserveTestQuery: boolean;
  readonly preserveMockVoice: string | null;
  readonly screensaverActive: boolean;
  readonly cinemaMode: boolean;
  readonly tripNumber: number;
  completeChimePending: boolean;
  completeChimeQuietSec: number;
  episodeBoundaryHoldSec: number;
  heroInspectLatched: boolean;
  pausedByHeroHover: boolean;
  storyRevertTimer: number;
  lastMainStory: { icon: string; phase: string; title: string; text: string } | null;
  started: boolean;
  lastGlobeLanded: boolean | null;
  lastHeroHoverPt: { x: number; y: number; featureId?: EpisodeFeatureId } | null;
  lastHeroHoverMs: number;
  selectedDiver: DiverSpecies;
  selectedMode: DiveMode;
  isApplyingRoute: boolean;
  isCompleteOpen(): boolean;
  setCompleteOpen(open: boolean): void;
  setSettingsOpen(open: boolean): void;
  setShortcutsOpen(open: boolean): void;
  setCinemaMode(enabled: boolean): void;
  setPaused(flag: boolean): void;
  setSpeed(speed: number, persist?: boolean): void;
  syncTopSwitcher(episodeKind: RareEpisodeId | null): void;
  syncProfileLabels(): void;
  applyDiverUI(diver: DiverSpecies, episodeId?: RareEpisodeId): void;
  syncXrayButton(): void;
  applySoundEnabled(enabled: boolean, persist: boolean): void;
  applyNarratorEnabled(enabled: boolean, persist: boolean): void;
  persistUserSettings(): void;
  showAutoplayUnlockPill(needsAudio: boolean, needsCommentary: boolean): void;
  dismissAutoplayUnlockPill(): void;
  seekExperienceStep(stepIndex: 0 | 1 | 2 | 3): void;
  spawnEpisodeWildlife?(episodeId: RareEpisodeId, anchorX: number): CreatureInstance[];
  startNewTrip(mode?: DiveMode, resumeChallenge?: boolean): void;
  resetHudPanelsOnAtlas(): void;
  markDirty(hud?: boolean): void;
}

/** Synchronizes `#btn-brand` `aria-expanded` with whether an experience chooser or completion modal is visible. */
export function syncBrandToggleState(host: RoutingHost): void {
  const isModalOpen =
    !host.dom.welcomeOverlay.classList.contains('hidden') ||
    host.isCompleteOpen();
  host.dom.btnBrand.setAttribute('aria-expanded', String(isModalOpen));
}

/** Hides any open experience modal (`welcome` or `complete`), dropping back cleanly to the live scene underneath. */
export function closeExperienceModals(host: RoutingHost): void {
  host.dom.welcomeOverlay.classList.add('hidden');
  host.setCompleteOpen(false);
  host.dom.appRoot.classList.remove('is-onboarding');
  syncBrandToggleState(host);
}

/** Clears the top-left brand pill completion highlight when a new dive or episode starts. */
export function clearBrandCompleteGlow(host: RoutingHost): void {
  host.completeChimePending = false;
  host.completeChimeQuietSec = 0;
  host.dom.appRoot.classList.remove('is-experience-complete');
  host.dom.btnBrand.classList.remove('is-complete-ready');
  host.dom.btnBrand.setAttribute('aria-label', 'Return to Expedition Atlas');
  host.dom.btnBrand.title = 'Return to Expedition Atlas';
}

/** Stops active narration/overlays, resets simulation to the calm surface ocean, and opens Landing Home. */
export function returnToLandingHome(host: RoutingHost): void {
  const { episode, diver } = host.state;
  const leftEntryId = !host.started ? null : episode ? `episode:${episode.kind}` : `diver:${diver}`;
  resetToLandingState(host);
  host.dom.welcomeOverlay.scrollTop = 0;
  host.atlas.clearSearch(true);
  host.atlas.resumeCarousel();
  host.atlas.zoomToWorld(true, false);
  if (leftEntryId) host.atlas.showReturn(leftEntryId);
  syncUrl(host, 'push');
  host.markDirty(true);
}

/**
 * Shared Landing Home teardown. Leaves the Atlas view (cluster zoom, list mode, scroll) and browser history
 * untouched, so the Ocean Reel can hand back the landing page exactly as the visitor left it.
 */
export function resetToLandingState(host: RoutingHost): void {
  const prevApplying = host.isApplyingRoute;
  host.isApplyingRoute = true;
  try {
    host.narrator.stop();
    host.narrator.resetTrip();
    host.episodeBoundaryHoldSec = 0;
    host.audio.setDucking(false);
    host.audio.setBedMuted(true);

    host.setSettingsOpen(false);
    host.setShortcutsOpen(false);
    if (host.overlays.isGuideOpen()) {
      host.overlays.closeFieldGuide();
    }
    host.overlays.closeGeminiDrawer(false);
    host.overlays.closeFactPopup();
    host.setCompleteOpen(false);

    if (host.cinemaMode) {
      host.setCinemaMode(false);
    }
    host.dismissAutoplayUnlockPill();

    host.overlays.clearPauseOwnership();
    host.heroInspectLatched = false;
    host.pausedByHeroHover = false;
    host.setPaused(false);
    clearBrandCompleteGlow(host);

    host.clickTrail.clear();
    host.storyRevertTimer = 0;
    host.lastMainStory = null;
    host.canvas.classList.remove('can-click');

    host.started = false;
    host.resetHudPanelsOnAtlas();
    resetGeoGlobeToNeutralHome(host.geoGlobe);
    host.dom.globeCanvasBtn.classList.remove('is-landed');
    host.lastGlobeLanded = false;
    const s = host.state;
    const spec = getDiverSpec(s.diver);
    s.phase = 'IDLE';
    s.phaseTimer = 0;
    s.episode = null;
    s.pxPerMeter = BASE_PX_PER_METER;
    s.cameraX = 0;
    s.cameraDepth = 0;
    s.seafloorDepth = null;
    s.bathymetry = null;
    s.foragingStops = [];
    s.currentStopIndex = 0;
    s.caughtPreyThisTrip = [];
    s.diveTraceDepths = [];
    s.repositionWaypoint = null;
    s.isSleepDive = false;
    s.sleepDepth = 0;
    s.prey = null;
    s.creatures = [];
    s.sonarWaves = [];
    s.particles = [];
    s.popups = [];
    s.animalNames = [];
    s.highlightedSpecies = new Set();
    s.animalNameCooldownSec = 0;
    s.animalNameSpotlightCooldownSec = 0;
    s.activeSpotlight = null;
    s.hoveredTarget = null;
    s.heroInspectZoom = 1;
    s.heroInspectPivot = null;
    host.lastHeroHoverPt = null;
    host.lastHeroHoverMs = -Infinity;
    s.diveElapsedMinutes = 0;
    s.sonarTimer = 0;
    s.sonarLabel = 'Quiet';

    s.whale = {
      x: host.renderer.width * 0.5,
      depth: 4,
      angle: 0,
      facing: 1,
      scale: spec.baseScale,
      swimFreq: spec.kinematics.initialState.swimFreq,
      swimPhase: 0,
      glideFactor: 0,
      flukeEffortPct: 100,
      jawOpen: 0,
      upsideDown: false,
      spermacetiCool: 0,
      vasoconstriction: 0,
      whiskerGlow: 0,
      spleenContraction: 0,
      trillGlow: 0,
      tuskPulse: 0.3,
      sleepHemisphere: 'left',
      lungVolume: 1.0,
      heartPhase: 0,
      sonarFlash: 0,
      oxygen: 100,
      bpm: spec.kinematics.initialState.bpm,
    };

    resetSimRuntime(host.simRuntime, host.tripNumber, Math.random);
    host.hud.resetTripProgress();
    host.hud.resetStoryArchive();
    host.voiceDock.resetTrip();
    host.voiceDock.syncVisibility();
    host.episodeBoundaryHoldSec = 0;
    host.syncTopSwitcher(null);

    host.dom.appRoot.classList.add('is-onboarding');
    host.dom.welcomeOverlay.classList.remove('hidden');
    host.syncProfileLabels();
    syncBrandToggleState(host);
    host.markDirty(true);
  } finally {
    host.isApplyingRoute = prevApplying;
  }
}

/** Builds the canonical `AppRoute` representing the current UI & simulation state. */
function buildCurrentRoute(host: RoutingHost, options?: { explicit?: boolean }): AppRoute {
  const guideTab = host.overlays.isGuideOpen() ? host.overlays.getActiveGuideTab() : null;
  if (!host.started || !host.dom.welcomeOverlay.classList.contains('hidden')) {
    return {
      kind: 'landing',
      atlas: host.atlas.getActiveClusterId(),
      guideTab,
    };
  }
  const explicit = options?.explicit === true;
  const activeChapter = (
    host.state.episode
      ? Math.min(4, Math.max(1, host.state.episode.chapter + 1))
      : Math.min(4, Math.max(1, getDiverPhaseStepIndex(host.state.phase) + 1))
  ) as RouteChapter;

  const flags = explicit
    ? {
        chapter: activeChapter,
        xray: host.state.xrayMode,
        hud: !host.cinemaMode,
        commentary: host.narrator.enabled,
        audio: host.audio.enabled,
        speed: host.speedMultiplier as PlaybackSpeed,
      }
    : {
        chapter: activeChapter === 1 ? null : activeChapter,
        xray: host.state.xrayMode ? null : false,
        hud: host.cinemaMode ? false : null,
        commentary: host.narrator.enabled ? null : false,
        audio: host.audio.enabled ? null : false,
        speed: host.speedMultiplier === 1 ? null : (host.speedMultiplier as PlaybackSpeed),
      };

  if (host.state.episode) {
    return {
      kind: 'episode',
      episode: host.state.episode.kind,
      guideTab,
      ...flags,
    };
  }
  const mode = coerceHeroRouteMode(host.selectedMode);
  return {
    kind: 'diver',
    diver: host.selectedDiver,
    mode,
    guideTab,
    ...flags,
  };
}

/** Builds an absolute Share Episode URL with all 6 live flags explicit and no QA query params. */
export function buildShareEpisodeUrl(host: RoutingHost): string {
  const relative = serializeAppRoute(buildCurrentRoute(host, { explicit: true }), {
    explicitFlags: true,
  });
  return new URL(relative, window.location.origin).toString();
}

export interface AutoplayUnlockHost {
  readonly dom: DomRefs;
  readonly audio: OceanAudio;
  readonly narrator: DocumentaryNarrator;
  readonly paused: boolean;
  readonly speedMultiplier: number;
  autoplayUnlockArmed: boolean;
}

export function showAutoplayUnlockPill(
  host: AutoplayUnlockHost,
  needsAudio: boolean,
  needsCommentary: boolean
): void {
  host.autoplayUnlockArmed = needsAudio || needsCommentary;
  if (!host.autoplayUnlockArmed) {
    dismissAutoplayUnlockPill(host);
    return;
  }
  const label =
    needsAudio && needsCommentary
      ? 'Tap screen for narration & ocean sounds'
      : needsCommentary
        ? 'Tap screen for episode narration'
        : 'Tap screen for ocean sounds';
  host.dom.autoplayUnlockLabel.textContent = label;
  host.dom.autoplayUnlockPill.classList.remove('hidden');
}

export function dismissAutoplayUnlockPill(host: AutoplayUnlockHost): void {
  host.autoplayUnlockArmed = false;
  host.dom.autoplayUnlockPill.classList.add('hidden');
}

export function unlockAutoplayIfArmed(host: AutoplayUnlockHost): void {
  if (!host.autoplayUnlockArmed) return;
  host.audio.init();
  dismissAutoplayUnlockPill(host);
  if (host.narrator.enabled && !host.paused && host.speedMultiplier < 2) {
    host.narrator.resumeInterrupted(host.paused, host.speedMultiplier);
  }
}

let shareToastTimer: number | null = null;

export function showAppToast(dom: DomRefs, message: string): void {
  dom.shareToast.textContent = message;
  dom.shareToast.classList.add('is-visible');
  if (shareToastTimer !== null) {
    window.clearTimeout(shareToastTimer);
  }
  shareToastTimer = window.setTimeout(() => {
    shareToastTimer = null;
    dom.shareToast.classList.remove('is-visible');
  }, 2200);
}

function copyTextFallback(text: string): boolean {
  const prevFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  let ta: HTMLTextAreaElement | null = null;
  try {
    ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    if (ta && ta.parentNode) {
      ta.parentNode.removeChild(ta);
    }
    if (prevFocus && document.contains(prevFocus)) {
      prevFocus.focus({ preventScroll: true });
    }
    if (!prevFocus || document.activeElement !== prevFocus) {
      document.getElementById('btn-explorer-menu')?.focus({ preventScroll: true });
    }
  }
}

async function copyShareUrl(dom: DomRefs, url: string): Promise<void> {
  let copied = false;
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(url);
      copied = true;
    } catch {
      copied = copyTextFallback(url);
    }
  } else {
    copied = copyTextFallback(url);
  }
  if (copied) {
    showAppToast(dom, 'Link copied!');
  } else {
    showAppToast(dom, "Couldn't copy — link is in the address bar");
  }
}

export function shareCurrentEpisode(
  host: RoutingHost,
  closeExplorerMenu: () => void
): void {
  const url = buildShareEpisodeUrl(host);
  closeExplorerMenu();
  if (typeof navigator.share === 'function') {
    void navigator
      .share({ title: document.title, url })
      .catch((err: unknown) => {
        if (err && typeof err === 'object' && 'name' in err && err.name === 'AbortError') {
          return;
        }
        void copyShareUrl(host.dom, url);
      });
    return;
  }
  void copyShareUrl(host.dom, url);
}

/** Launches a Hero Diver or Rare Ocean Episode cleanly from the Atlas or URL router. */
export function launchExperience(
  host: RoutingHost,
  target:
    | { kind: 'diver'; diver: DiverSpecies; mode: HeroRouteMode }
    | { kind: 'episode'; episode: RareEpisodeId },
  resumeChallenge = false,
): void {
  host.audio.init();
  host.audio.setBedMuted(false);
  closeExperienceModals(host);
  host.started = true;
  if (target.kind === 'diver') {
    host.selectedDiver = target.diver;
    host.selectedMode = target.mode;
    host.applyDiverUI(target.diver);
    host.startNewTrip(target.mode, resumeChallenge);
  } else {
    host.startNewTrip(target.episode, resumeChallenge);
  }
}

/** Syncs `window.location` with the current route without causing a reload or feedback loop. */
export function syncUrl(host: RoutingHost, mode: 'push' | 'replace' = 'push'): void {
  if (host.isApplyingRoute || typeof window === 'undefined' || !window.history) return;
  let nextPath = serializeAppRoute(buildCurrentRoute(host));
  if (host.preserveTestQuery) {
    const sep = nextPath.includes('?') ? '&' : '?';
    nextPath = `${nextPath}${sep}test=true`;
  }
  if (host.preserveMockVoice !== null) {
    const sep = nextPath.includes('?') ? '&' : '?';
    nextPath = `${nextPath}${sep}mockVoice=${encodeURIComponent(host.preserveMockVoice)}`;
  }
  const currentPath = `${window.location.pathname}${window.location.search}`;
  if (nextPath === currentPath) return;
  if (mode === 'push') {
    window.history.pushState(null, '', nextPath);
  } else {
    window.history.replaceState(null, '', nextPath);
  }
}

/** Mirrors live experience state into the address bar via `replaceState` (skipped during Ocean Reel). */
export function syncLiveRouteUrl(host: RoutingHost): void {
  if (
    host.isApplyingRoute ||
    host.screensaverActive ||
    !host.started ||
    !host.dom.welcomeOverlay.classList.contains('hidden')
  ) {
    return;
  }
  syncUrl(host, 'replace');
}

/**
 * Deterministically seeks an episode to `chapterOffsetSec` past the start of `chapterIndex`
 * (clamped to the chapter's end). Coarse-seeks to ~5 s before the target with `seekEpisodeToSec()`,
 * then steps forward at normal 60 Hz ticks (`1/60 s`) including `stepSpotlight()` so splash words,
 * labels, and spotlights match live playback. Returns collected `SimEvent[]` so callers can apply
 * the latest story banner without playing audio or narration.
 */
export function seekEpisodeToMoment(
  state: SimulationState,
  chapterIndex: 0 | 1 | 2 | 3,
  chapterOffsetSec: number,
  env: SimEnv,
  runtime: SimRuntime,
  options: {
    creatures?: CreatureInstance[];
  } = {}
): SimEvent[] {
  const prevEp = state.episode;
  if (!prevEp) return [];

  const episodeId = prevEp.kind;
  const spec = EPISODE_CATALOG[episodeId];
  const chapterStart = getEpisodeChapterStartSec(episodeId, chapterIndex);
  const chapterEnd =
    chapterIndex === 0
      ? spec.chapterBoundariesSec[0]
      : chapterIndex === 1
        ? spec.chapterBoundariesSec[1]
        : chapterIndex === 2
          ? spec.chapterBoundariesSec[2]
          : prevEp.duration;
  const clampedOffset = Math.max(0, Math.min(chapterEnd - chapterStart, chapterOffsetSec));
  const targetSec = chapterStart + clampedOffset;

  const preservedOutcome = prevEp.kind === 'orca_wave_wash' ? prevEp.outcome : null;
  const preservedSpotted = new Set(state.spottedThisTrip);

  const PRE_PLAY_SEC = 5.0;
  const coarseSec = Math.max(0, targetSec - PRE_PLAY_SEC);

  seekEpisodeToSec(state, episodeId, coarseSec, env, runtime, {
    xray: state.xrayMode,
    creatures: options.creatures,
    preservedOutcome,
    preservedSpotted,
  });

  if (state.episode) {
    state.episode.lastChapterAnnounced = chapterIndex - 1;
  }

  const coarseStoryT = state.episode ? getEpisodeStoryTime(state.episode) : 0;
  for (const beat of EPISODE_SPOTLIGHT_BEATS) {
    if (beat.episode !== episodeId) continue;
    if (
      beat.chapter < chapterIndex ||
      (beat.chapter === chapterIndex && beat.minElapsedSec < coarseStoryT)
    ) {
      state.triggeredMilestones.add(beat.featureKey);
    } else {
      state.triggeredMilestones.delete(beat.featureKey);
    }
  }

  const events: SimEvent[] = [];
  const SMALL_DT = 1 / 60;
  let remaining = Math.max(0, targetSec - coarseSec);
  while (remaining > 1e-6) {
    const dt = Math.min(SMALL_DT, remaining);
    events.push(...stepSimulation(state, dt, env, runtime));
    events.push(...stepSpotlight(state, dt, runtime, env));
    remaining -= dt;
  }

  if (state.episode) {
    state.episode.chapter = chapterIndex;
  }
  return events;
}

function applyEpisodeMomentSeek(
  host: RoutingHost,
  stepIndex: 0 | 1 | 2 | 3,
  offsetSec: number
): void {
  const ep = host.state.episode;
  if (!ep) return;
  host.voiceDock.cancelActiveTurn();
  host.narrator.stop();
  host.narrator.resetTrip();
  host.hud.clearNarrationCaption();
  host.episodeBoundaryHoldSec = 0;
  host.storyRevertTimer = 0;
  clearBrandCompleteGlow(host);
  host.hud.resetTripProgress();
  if (host.overlays.isFactOpen()) host.overlays.closeFactPopup();
  host.heroInspectLatched = false;
  host.state.heroInspectZoom = 1;
  host.state.heroInspectPivot = null;
  host.lastHeroHoverPt = null;

  const w = host.renderer.width;
  const h = host.renderer.height;
  const creatures = host.spawnEpisodeWildlife?.(ep.kind, episodeAnchorX(w, ep.kind));
  const events = seekEpisodeToMoment(
    host.state,
    stepIndex,
    offsetSec,
    { viewportWidth: w, viewportHeight: h, pxPerMeter: host.state.pxPerMeter },
    host.simRuntime,
    { creatures }
  );

  if (host.state.episode) {
    host.state.episode.lastChapterAnnounced = -1;
  }
  const silentAudio = { playCue: () => {} } as unknown as OceanAudio;
  const silentHud = new Proxy(host.hud, {
    get(target, prop) {
      if (prop === 'setStory') {
        return (
          icon: string,
          phase: string,
          title: string,
          text: string,
          opts?: { isRestore?: boolean }
        ): void => {
          host.lastMainStory = { icon, phase, title, text };
          target.setStory(icon, phase, title, text, opts);
        };
      }
      const val = Reflect.get(target, prop);
      return typeof val === 'function' ? val.bind(target) : val;
    },
  });
  const silentChapterHost: ChapterStoryHost = {
    state: host.state,
    hud: silentHud,
    audio: silentAudio,
    narrate: () => {},
    addPopup: () => {},
    emitSparkles: () => {},
  };
  announceEpisodeChapter(silentChapterHost, stepIndex);

  if (host.state.activeSpotlight) {
    let lastSpotlightStory: Extract<SimEvent, { kind: 'story' }> | null = null;
    for (const ev of events) {
      if (ev.kind === 'story' && ev.spotlightAccent) lastSpotlightStory = ev;
    }
    if (lastSpotlightStory) {
      host.hud.setStory(
        lastSpotlightStory.icon,
        lastSpotlightStory.phase,
        lastSpotlightStory.title,
        lastSpotlightStory.text
      );
    }
  }
  host.hud.syncSpotlightUI(host.state);
  host.hud.syncMissionHUD(host.state, host.tripNumber);
  host.hud.updateHUD(host.state, host.started);
  host.renderer.settleMomentSeek?.(host.state);
  host.setPaused(true);
  host.markDirty(true);
}

/** Applies a parsed `AppRoute` (from initial load or `popstate`) cleanly in-place. */
export function applyRoute(host: RoutingHost, route: AppRoute, isInitial: boolean): void {
  host.isApplyingRoute = true;
  try {
    const activeEl = document.activeElement;
    if (activeEl instanceof HTMLElement && activeEl !== document.body) {
      activeEl.blur();
    }

    host.overlays.experienceCard.close();
    const sameExperience = isSameRouteExperience(buildCurrentRoute(host), route);

    if (route.kind === 'landing') {
      host.dismissAutoplayUnlockPill();
      if (host.started) {
        returnToLandingHome(host);
      }
      if (route.atlas) {
        host.atlas.zoomToCluster(route.atlas, isInitial, false);
      } else {
        host.atlas.zoomToWorld(true, false);
      }
    } else {
      if (!sameExperience) {
        launchExperience(
          host,
          route.kind === 'diver'
            ? { kind: 'diver', diver: route.diver, mode: route.mode }
            : { kind: 'episode', episode: route.episode }
        );
      }
      const targetAudio = resolveAppliedFlag(host.audio.enabled, route.audio);
      if (route.audio !== null) {
        host.applySoundEnabled(targetAudio, true);
      }
      const targetCommentary = resolveAppliedFlag(host.narrator.enabled, route.commentary);
      if (route.commentary !== null) {
        host.applyNarratorEnabled(targetCommentary, true);
      }
      const targetXray = resolveAppliedFlag(host.state.xrayMode, route.xray);
      if (route.xray !== null) {
        if (targetXray !== host.state.xrayMode) {
          host.state.xrayMode = targetXray;
          host.syncXrayButton();
        }
        host.persistUserSettings();
      }
      const targetHud = resolveAppliedFlag(!host.cinemaMode, route.hud);
      if (host.cinemaMode !== !targetHud) {
        host.setCinemaMode(!targetHud);
      }
      if (route.speed !== null) {
        host.setSpeed(route.speed, true);
      }
      if (route.kind === 'episode' && route.t != null && !sameExperience) {
        applyEpisodeMomentSeek(host, ((route.chapter ?? 1) - 1) as 0 | 1 | 2 | 3, route.t);
      } else if (route.chapter !== null) {
        host.seekExperienceStep((route.chapter - 1) as 0 | 1 | 2 | 3);
      }
      const needsAudio = route.audio === true;
      const needsCommentary = route.commentary === true && host.speedMultiplier < 2;
      if ((needsAudio || needsCommentary) && host.audio.isLocked()) {
        host.showAutoplayUnlockPill(needsAudio, needsCommentary);
      } else {
        host.dismissAutoplayUnlockPill();
      }
    }

    if (route.guideTab !== null) {
      const tabButtons = document.querySelectorAll<HTMLButtonElement>('.tab-btn');
      tabButtons.forEach((t) => {
        t.classList.toggle('active', t.dataset.tab === route.guideTab);
      });
      host.overlays.selectGuideTab(route.guideTab);
      if (host.started) {
        host.pausedByHeroHover = false;
        host.setPaused(true);
      }
      host.overlays.openFieldGuide();
    } else if (host.overlays.isGuideOpen()) {
      host.overlays.closeFieldGuide();
      if (host.started) {
        host.setPaused(false);
      }
    }
  } finally {
    host.isApplyingRoute = false;
  }
}
