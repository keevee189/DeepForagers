import type { OceanAudio } from '../audio.js';
import { getDiverSpec } from '../divers.js';
import { resetGeoGlobeToNeutralHome, type GeoGlobeState } from '../geoMap.js';
import type { DocumentaryNarrator } from '../narrator.js';
import type { OceanRenderer } from '../renderer.js';
import {
  coerceHeroRouteMode,
  isSameRouteExperience,
  resolveAppliedXray,
  serializeAppRoute,
  type AppRoute,
  type HeroRouteMode,
} from '../routing.js';
import { resetSimRuntime, type SimRuntime } from '../simEngine.js';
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
  readonly hud: HudController;
  readonly overlays: OverlaysController;
  readonly atlas: ExpeditionAtlasController;
  readonly voiceDock: VoiceDockController;
  readonly geoGlobe: GeoGlobeState;
  readonly simRuntime: SimRuntime;
  readonly clickTrail: { clear(): void };
  readonly state: SimulationState;
  readonly preserveTestQuery: boolean;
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
  syncTopSwitcher(episodeKind: RareEpisodeId | null): void;
  syncProfileLabels(): void;
  applyDiverUI(diver: DiverSpecies, episodeId?: RareEpisodeId): void;
  syncXrayButton(): void;
  seekExperienceStep(stepIndex: 0 | 1 | 2 | 3): void;
  startNewTrip(mode?: DiveMode): void;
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
  resetToLandingState(host);
  host.dom.welcomeOverlay.scrollTop = 0;
  host.atlas.clearSearch(true);
  host.atlas.resumeCarousel();
  host.atlas.zoomToWorld(true, false);
  syncUrl(host, 'push');
  host.markDirty(true);
}

/**
 * Shared Landing Home teardown. Leaves the Atlas view (cluster zoom, list mode, scroll) and browser history
 * untouched, so the Ocean Reel can hand back the landing page exactly as the visitor left it.
 */
export function resetToLandingState(host: RoutingHost): void {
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
  resetGeoGlobeToNeutralHome(host.geoGlobe);
  host.dom.globeCanvasBtn.classList.remove('is-landed');
  host.lastGlobeLanded = false;
  const s = host.state;
  const spec = getDiverSpec(s.diver);
  s.phase = 'IDLE';
  s.phaseTimer = 0;
  s.episode = null;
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
}

/** Builds the canonical `AppRoute` representing the current UI & simulation state. */
function buildCurrentRoute(host: RoutingHost): AppRoute {
  const guideTab = host.overlays.isGuideOpen() ? host.overlays.getActiveGuideTab() : null;
  if (!host.started || !host.dom.welcomeOverlay.classList.contains('hidden')) {
    return {
      kind: 'landing',
      atlas: host.atlas.getActiveClusterId(),
      guideTab,
    };
  }
  if (host.state.episode) {
    return {
      kind: 'episode',
      episode: host.state.episode.kind,
      guideTab,
      xray: null,
      chapter: null,
    };
  }
  const mode = coerceHeroRouteMode(host.selectedMode);
  return {
    kind: 'diver',
    diver: host.selectedDiver,
    mode,
    guideTab,
    xray: null,
    chapter: null,
  };
}

/** Launches a Hero Diver or Rare Ocean Episode cleanly from the Atlas or URL router. */
export function launchExperience(
  host: RoutingHost,
  target:
    | { kind: 'diver'; diver: DiverSpecies; mode: HeroRouteMode }
    | { kind: 'episode'; episode: RareEpisodeId }
): void {
  host.audio.init();
  host.audio.setBedMuted(false);
  closeExperienceModals(host);
  host.started = true;
  if (target.kind === 'diver') {
    host.selectedDiver = target.diver;
    host.selectedMode = target.mode;
    host.applyDiverUI(target.diver);
    host.startNewTrip(target.mode);
  } else {
    host.startNewTrip(target.episode);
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
  const currentPath = `${window.location.pathname}${window.location.search}`;
  if (nextPath === currentPath) return;
  if (mode === 'push') {
    window.history.pushState(null, '', nextPath);
  } else {
    window.history.replaceState(null, '', nextPath);
  }
}

/** Applies a parsed `AppRoute` (from initial load or `popstate`) cleanly in-place. */
export function applyRoute(host: RoutingHost, route: AppRoute, isInitial: boolean): void {
  host.isApplyingRoute = true;
  try {
    const activeEl = document.activeElement;
    if (activeEl instanceof HTMLElement && activeEl !== document.body) {
      activeEl.blur();
    }

    const sameExperience = isSameRouteExperience(buildCurrentRoute(host), route);

    if (route.kind === 'landing') {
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
      const targetXray = resolveAppliedXray(host.state.xrayMode, route.xray);
      if (targetXray !== host.state.xrayMode) {
        host.state.xrayMode = targetXray;
        host.syncXrayButton();
      }
      if (route.chapter !== null) {
        host.seekExperienceStep((route.chapter - 1) as 0 | 1 | 2 | 3);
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
