import { getDiverPhaseStepIndex, refitEpisodeToScreen, type SimRuntime } from '../simEngine.js';
import { getEpisodeChapterStartSec } from '../episodes.js';
import type { OceanAudio } from '../audio.js';
import { isInspectHeroTarget } from '../data.js';
import {
  isGeoGlobeSettled,
  replayGeoGlobeFromHome,
  toggleGeoGlobeZoom,
  type GeoGlobeState,
} from '../geoMap.js';
import type { DocumentaryNarrator } from '../narrator.js';
import type { OceanRenderer } from '../renderer.js';
import { parseAppRoute, type AppRoute } from '../routing.js';
import {
  SCREENSAVER_TOUCH_PROMPT_ARM_MS,
  classifyReelTap,
  type ScreensaverClipId,
} from '../screensaver.js';
import type {
  DiveMode,
  EpisodeFeatureId,
  GuideTab,
  HoveredTarget,
  SimulationState,
} from '../types.js';
import { bindChatHistoryDomEvents } from '../ui/chatHistoryUi.js';
import type { AtlasViewMode, FactPopupData, HudController } from '../ui/controllers.js';
import { bindHudPanelEvents, type HudPanelId } from '../ui/hudPanels.js';
import { handleGlobalKeyDown, type KeyboardHost } from './keyboard.js';

export interface BindingsHost extends KeyboardHost {
  readonly canvas: HTMLCanvasElement;
  readonly renderer: OceanRenderer;
  readonly simRuntime: SimRuntime;
  readonly audio: OceanAudio;
  readonly narrator: DocumentaryNarrator;
  readonly hud: HudController;
  readonly geoGlobe: GeoGlobeState;
  readonly reducedMotionQuery: MediaQueryList;
  readonly clickTrail: { clear(): void };
  readonly screensaverFadePhase: 'none' | 'out' | 'in';
  readonly screensaverSavedAtlasView: AtlasViewMode;
  readonly reelPromptOpenedMs: number;
  readonly reelPromptClip: ScreensaverClipId | null;
  readonly paused: boolean;
  selectedMode: DiveMode;
  pausedByHeroHover: boolean;
  heroInspectLatched: boolean;
  screensaverOwnsFullscreen: boolean;
  lastHeroHoverMs: number;
  lastHeroHoverPt: { x: number; y: number; featureId?: EpisodeFeatureId } | null;
  syncGlobeCanvasSize(): void;
  syncGlobeDom(settled: boolean): void;
  syncHudPanelsViewport(): void;
  syncStoryPanelToScreen(): void;
  setHudPanelHover(panel: HudPanelId, hovered: boolean): void;
  engageHudPanel(panel: HudPanelId): void;
  toggleHudPanel(panel: HudPanelId): void;
  markDirty(hud?: boolean): void;
  syncProfileLabels(): void;
  startNewTrip(mode?: DiveMode): void;
  buildStoryLogFactData(): FactPopupData;
  onStoryLogOpened?(): void;
  onXrayToggled?(): void;
  setPaused(flag: boolean): void;
  syncXrayButton(): void;
  persistUserSettings(): void;
  readonly liveCaptions: boolean;
  applySoundEnabled(enabled: boolean, persist: boolean): void;
  applyNarratorEnabled(enabled: boolean, persist: boolean): void;
  applyLiveCaptionsEnabled(enabled: boolean, persist: boolean): void;
  toggleStoryPanel(): void;
  syncShortcutsContext(): void;
  syncUrl(mode?: 'push' | 'replace'): void;
  syncLiveRouteUrl(): void;
  shareCurrentEpisode(): void;
  unlockAutoplayIfArmed(): void;
  stopScreensaver(reason: 'popstate' | 'open_episode' | 'exit'): void;
  applyRoute(route: AppRoute, isInitial: boolean): void;
  openActiveScreensaverEpisode(clipOverride?: ScreensaverClipId | null): void;
  openQuickTour(triggerEl?: HTMLElement | null): void;
  openReelPrompt(): void;
  restartReelPromptTimer(): void;
  hitTestCanvas(cx: number, cy: number): HoveredTarget | null;
  handleCanvasClick(cx: number, cy: number): void;
  registerTestClockTick?(tick: (nowMs: number) => void): void;
}

/** Formats the test-mode clock label to one decimal place (e.g. `ch 2 · 17.3 s` or `step 2 · 4.1 s`). */
export function formatTestClockLabel(
  kind: 'episode' | 'diver',
  index1Based: number,
  offsetSec: number
): string {
  const clamped = Math.max(0, offsetSec);
  const rounded = clamped.toFixed(1);
  return kind === 'episode'
    ? `ch ${index1Based} · ${rounded} s`
    : `step ${index1Based} · ${rounded} s`;
}

/** Builds a `?test=true` URL for the current test-mode clock moment (no `t` for dives). */
export function buildTestClockCopyUrl(
  origin: string,
  state: Pick<SimulationState, 'episode' | 'diver' | 'phase' | 'xrayMode'>,
  offsetSec: number,
  selectedMode: DiveMode
): string {
  const params = new URLSearchParams();
  if (state.episode) {
    const ch = Math.min(4, Math.max(1, state.episode.chapter + 1));
    params.set('episode', state.episode.kind);
    params.set('chapter', String(ch));
    params.set('xray', state.xrayMode ? '1' : '0');
    params.set('test', 'true');
    params.set('t', Math.max(0, offsetSec).toFixed(1));
  } else {
    const step = Math.min(4, Math.max(1, getDiverPhaseStepIndex(state.phase) + 1));
    params.set('diver', state.diver);
    const mode = selectedMode === 'deep' || selectedMode === 'sleep' ? selectedMode : 'typical';
    if (mode !== 'typical') params.set('mode', mode);
    params.set('chapter', String(step));
    params.set('xray', state.xrayMode ? '1' : '0');
    params.set('test', 'true');
  }
  return `${origin}/?${params.toString()}`;
}

function copyTestClockTextFallback(text: string): boolean {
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
  }
}

/** Inspect Zoom pivot for a hero hit: the point plus the hero feature, so two-hero episodes zoom the right one. */
export function heroInspectPoint(
  x: number,
  y: number,
  hit: HoveredTarget | null
): { x: number; y: number; featureId?: EpisodeFeatureId } {
  return hit?.kind === 'episode_feature' ? { x, y, featureId: hit.featureId } : { x, y };
}

/** Returns true when two optional canvas hover targets refer to the same entity. */
function sameHoveredTarget(a: HoveredTarget | null, b: HoveredTarget | null): boolean {
  if (a === b) return true;
  if (!a || !b || a.kind !== b.kind) return false;
  if (a.kind === 'creature' && b.kind === 'creature') return a.creatureId === b.creatureId;
  if (a.kind === 'episode_feature' && b.kind === 'episode_feature') {
    return a.featureId === b.featureId && a.groupMember === b.groupMember;
  }
  return true;
}

/** Wires all button clicks, canvas hover/click handlers, Gemini drawer forms, and global keyboard shortcuts. */
export function bindAppEvents(host: BindingsHost): void {
  const appEl = host.canvas.parentElement;
  const isTestQuery =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('test') === 'true';
  let sysBarReadout: HTMLSpanElement | null = null;
  let testClockBtn: HTMLButtonElement | null = null;
  let testClockTime: HTMLSpanElement | null = null;
  let testClockSep: HTMLSpanElement | null = null;
  let lastClockUpdateMs = -Infinity;
  let lastClockText = '';
  let lastClockActive = false;
  let clockCopiedUntilMs = 0;
  let lastDiveStepKey = '';
  let lastDiveStateTime = 0;
  let diveStepStartTime = 0;
  let currentOffsetSec = 0;

  if (isTestQuery && appEl) {
    testClockBtn = document.createElement('button');
    testClockBtn.type = 'button';
    testClockBtn.id = 'test-mode-clock';
    testClockBtn.className = 'sys-bar-test-readout';
    testClockBtn.setAttribute('aria-label', 'Copy test link to this moment');
    testClockTime = document.createElement('span');
    testClockTime.id = 'test-mode-clock-time';
    testClockTime.className = 'test-mode-clock-time';
    testClockTime.hidden = true;
    testClockSep = document.createElement('span');
    testClockSep.id = 'test-mode-clock-sep';
    testClockSep.className = 'test-mode-clock-sep';
    testClockSep.setAttribute('aria-hidden', 'true');
    testClockSep.textContent = ' · ';
    testClockSep.hidden = true;
    sysBarReadout = document.createElement('span');
    sysBarReadout.id = 'sys-bar-test-readout';
    testClockBtn.append(testClockTime, testClockSep, sysBarReadout);
    appEl.appendChild(testClockBtn);

    const stopBubble = (e: Event): void => {
      e.stopPropagation();
    };
    testClockBtn.addEventListener('pointerdown', stopBubble);
    testClockBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!lastClockActive) return;
      const url = buildTestClockCopyUrl(
        window.location.origin,
        host.state,
        currentOffsetSec,
        host.selectedMode
      );
      const showCopied = (): void => {
        clockCopiedUntilMs = performance.now() + 1200;
        if (testClockTime) {
          testClockTime.textContent = 'Copied';
          lastClockText = 'Copied';
        }
        testClockBtn?.classList.add('is-copied');
      };
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        void navigator.clipboard.writeText(url).then(showCopied, () => {
          if (copyTestClockTextFallback(url)) showCopied();
        });
      } else if (copyTestClockTextFallback(url)) {
        showCopied();
      }
    });

    const tickTestClock = (nowMs: number): void => {
      if (!testClockBtn || !testClockTime || !testClockSep) return;
      const active =
        host.started &&
        !host.screensaverActive &&
        host.dom.welcomeOverlay.classList.contains('hidden');
      if (active !== lastClockActive) {
        lastClockActive = active;
        testClockTime.hidden = !active;
        testClockSep.hidden = !active;
        testClockBtn.classList.toggle('is-active', active);
        if (!active) {
          testClockBtn.classList.remove('is-copied');
          clockCopiedUntilMs = 0;
          lastClockText = '';
          lastDiveStepKey = '';
          return;
        }
        lastClockUpdateMs = -Infinity;
      }
      if (!active) return;
      if (nowMs < clockCopiedUntilMs) return;
      if (testClockBtn.classList.contains('is-copied')) {
        testClockBtn.classList.remove('is-copied');
        lastClockUpdateMs = -Infinity;
      }
      if (nowMs - lastClockUpdateMs < 100) return;
      lastClockUpdateMs = nowMs;

      let nextText = '';
      const ep = host.state.episode;
      if (ep) {
        const chIdx = Math.min(3, Math.max(0, ep.chapter)) as 0 | 1 | 2 | 3;
        const chStart = getEpisodeChapterStartSec(ep.kind, chIdx);
        currentOffsetSec = Math.max(0, ep.elapsed - chStart);
        nextText = formatTestClockLabel('episode', chIdx + 1, currentOffsetSec);
        lastDiveStepKey = '';
      } else {
        const stepIdx = getDiverPhaseStepIndex(host.state.phase);
        const stepKey = `${host.simRuntime.tripNumber}:${host.state.diver}:${stepIdx}`;
        if (stepKey !== lastDiveStepKey || host.state.time < lastDiveStateTime) {
          lastDiveStepKey = stepKey;
          diveStepStartTime = host.state.time;
        }
        lastDiveStateTime = host.state.time;
        currentOffsetSec = Math.max(0, host.state.time - diveStepStartTime);
        nextText = formatTestClockLabel('diver', stepIdx + 1, currentOffsetSec);
      }

      if (nextText !== lastClockText) {
        testClockTime.textContent = nextText;
        lastClockText = nextText;
      }
    };
    host.registerTestClockTick?.(tickTestClock);
  }
  const syncAppHeightVar = (): void => {
    const h = appEl?.getBoundingClientRect().height ?? 0;
    if (h > 0) {
      document.documentElement.style.setProperty('--app-h', `${Math.round(h)}px`);
    }
    if (isTestQuery && appEl) {
      const bottomPx = parseFloat(getComputedStyle(appEl).bottom);
      const sysBar = Number.isFinite(bottomPx) && bottomPx > 0 ? Math.round(bottomPx) : 0;
      appEl.dataset.sysBar = String(sysBar);
      if (sysBarReadout) {
        sysBarReadout.textContent = `bar ${sysBar}px`;
      }
    }
  };
  const onResize = (): void => {
    const { width: prevWidth, height: prevHeight } = host.renderer;
    syncAppHeightVar();
    host.renderer.resize();
    host.clickTrail.clear();
    if (host.renderer.width !== prevWidth || host.renderer.height !== prevHeight) {
      refitEpisodeToScreen(host.state, host.simRuntime, host.renderer.width, host.renderer.height);
      if (host.state.phase === 'IDLE') {
        host.state.whale.x = host.renderer.width * 0.5;
      }
    }
    host.syncGlobeCanvasSize();
    host.syncHudPanelsViewport();
    host.syncStoryPanelToScreen();
    if (!host.dom.welcomeOverlay.classList.contains('hidden')) {
      host.atlas.syncLayout(false);
    }
    if (host.overlays.isGeminiOpen()) {
      host.overlays.updateHistoryLayout();
    }
    // Also refresh the HUD: rotating a paused phone changes which chapter names can take focus.
    host.markDirty(true);
  };
  syncAppHeightVar();
  window.addEventListener('resize', onResize);
  if (appEl && typeof ResizeObserver !== 'undefined') {
    new ResizeObserver(onResize).observe(appEl);
  }

  const handleGlobeZoomToggle = (): void => {
    if (toggleGeoGlobeZoom(host.geoGlobe, { reducedMotion: host.reducedMotionQuery.matches })) {
      host.syncGlobeDom(isGeoGlobeSettled(host.geoGlobe));
    }
  };
  const handleGlobeReplay = (): void => {
    if (replayGeoGlobeFromHome(host.geoGlobe, { reducedMotion: host.reducedMotionQuery.matches })) {
      host.syncGlobeDom(isGeoGlobeSettled(host.geoGlobe));
    }
  };
  host.dom.globeCanvasBtn.addEventListener('click', handleGlobeZoomToggle);
  host.dom.globeZoomPill.addEventListener('click', handleGlobeZoomToggle);
  host.dom.globeCanvasBtn.addEventListener('dblclick', handleGlobeReplay);
  host.dom.btnGlobeReplay.addEventListener('click', (e: MouseEvent) => {
    e.stopPropagation();
    host.dom.btnGlobeReplay.blur();
    handleGlobeReplay();
  });

  bindHudPanelEvents(host.dom, {
    onHoverChange: (panel, hovered) => host.setHudPanelHover(panel, hovered),
    onEngage: (panel) => host.engageHudPanel(panel),
    onToggle: (panel) => host.toggleHudPanel(panel),
  });

  host.dom.btnLiveProfileChip?.addEventListener('click', (e: MouseEvent) => {
    e.stopPropagation();
    const next = !host.dom.liveProfileSwitcher.classList.contains('is-open');
    host.setProfileDropdownOpen(next);
  });

  document.addEventListener('pointerdown', (e: PointerEvent) => {
    if (!host.dom.liveProfileSwitcher.classList.contains('is-open')) return;
    const target = e.target as Node | null;
    if (
      target &&
      !host.dom.liveProfileSwitcher.contains(target) &&
      !host.dom.btnLiveProfileChip?.contains(target)
    ) {
      host.setProfileDropdownOpen(false);
    }
  });

  host.dom.btnExperienceCard.addEventListener('click', () => host.setProfileDropdownOpen(false));

  if (typeof window.matchMedia === 'function') {
    // The dive menu exists on phones only (`isCompactCanvas`).
    window
      .matchMedia('(max-width: 640px), (orientation: landscape) and (max-height: 500px)')
      .addEventListener('change', (ev) => {
        if (!ev.matches) host.setProfileDropdownOpen(false);
      });
    const mql = window.matchMedia('(orientation: landscape) and (max-height: 500px)');
    const onLandscapeChange = (matches: boolean): void => {
      if (!matches) {
        host.hud.hideChapterToast();
        return;
      }
      const active = document.activeElement;
      if (
        active instanceof HTMLElement &&
        host.dom.storyBody.contains(active)
      ) {
        if (!host.dom.btnStoryArchive.disabled) {
          host.dom.btnStoryArchive.focus();
        } else {
          active.blur();
        }
      }
    };
    mql.addEventListener('change', (ev) => onLandscapeChange(ev.matches));
  }

  host.dom.liveProfileBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = (btn.dataset.mode as DiveMode | undefined) ?? 'typical';
      host.audio.init();
      host.selectedMode = mode;
      host.syncProfileLabels();
      host.setProfileDropdownOpen(false);
      if (host.started && host.state.episode === null) {
        host.startNewTrip(mode);
      }
    });
  });

  host.dom.btnLiveProfileRestart.addEventListener('click', () => {
    host.setProfileDropdownOpen(false);
    host.replayCurrentExperience();
  });

  host.dom.chapterToast?.addEventListener('click', () => {
    host.hud.hideChapterToast();
    if (!host.dom.btnStoryArchive.disabled) {
      host.dom.btnStoryArchive.click();
    }
  });

  host.dom.btnLiveReplay.addEventListener('click', (e: MouseEvent) => {
    e.stopPropagation();
    host.dom.btnLiveReplay.blur();
    host.replayCurrentExperience();
  });

  host.dom.btnStoryArchive.addEventListener('click', () => {
    const log = host.hud.getFullStoryLog();
    if (log.length === 0) return;
    host.overlays.openStoryLogDrawer(log, host.buildStoryLogFactData());
    host.onStoryLogOpened?.();
  });

  host.dom.btnBrand.addEventListener('click', () => {
    host.audio.init();
    host.setSettingsOpen(false);
    host.setShortcutsOpen(false);
    host.returnToLandingHome();
  });

  host.dom.btnCloseComplete.addEventListener('click', () => host.closeExperienceModals());
  host.dom.completeOverlay.addEventListener('click', (e: MouseEvent) => {
    if (e.target === host.dom.completeOverlay) host.closeExperienceModals();
  });

  host.dom.btnPlayPause.addEventListener('click', () => {
    host.overlays.clearPauseOwnership();
    host.pausedByHeroHover = false;
    host.setPaused(!host.paused);
  });

  host.dom.settingsPopover.addEventListener('toggle', (e: Event) => {
    const open = (e as ToggleEvent).newState === 'open';
    host.dom.btnSettings.classList.toggle('active-toggle', open);
    host.dom.btnSettings.setAttribute('aria-expanded', String(open));
    host.dom.appRoot.classList.toggle('settings-open', open);
    if (!open) {
      host.escLockUntilMs = performance.now() + 380;
    }
  });

  host.dom.btnCloseSettings.addEventListener('click', () => {
    host.setSettingsOpen(false);
  });

  host.dom.speedSegBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextSpeed = Number(btn.dataset.speed);
      if (Number.isFinite(nextSpeed)) {
        host.setSpeed(nextSpeed);
      }
    });
  });

  host.dom.btnXray.addEventListener('click', () => {
    host.state.xrayMode = !host.state.xrayMode;
    host.onXrayToggled?.();
    if (!host.state.xrayMode) {
      host.heroInspectLatched = false;
      if (host.pausedByHeroHover && !host.overlays.hasPauseOwnership()) {
        host.pausedByHeroHover = false;
        host.setPaused(false);
      }
    }
    host.syncXrayButton();
    host.persistUserSettings();
    host.syncLiveRouteUrl();
    host.markDirty(false);
  });

  host.dom.btnSound.addEventListener('click', () => {
    host.audio.init();
    host.applySoundEnabled(!host.audio.enabled, true);
  });

  host.dom.btnNarrator.addEventListener('click', () => {
    host.audio.init();
    host.applyNarratorEnabled(!host.narrator.enabled, true);
  });

  host.dom.btnLiveCaptions.addEventListener('click', () => {
    if (host.dom.btnLiveCaptions.disabled) return;
    host.applyLiveCaptionsEnabled(!host.liveCaptions, true);
  });

  host.dom.btnStoryPanel.addEventListener('click', () => host.toggleStoryPanel());

  host.dom.btnCinema.addEventListener('click', () => {
    host.setSettingsOpen(false);
    host.setShortcutsOpen(false);
    host.setCinemaMode(!host.cinemaMode);
  });

  host.dom.btnShareEpisode.addEventListener('click', () => {
    host.shareCurrentEpisode();
  });

  host.dom.autoplayUnlockPill.addEventListener('click', (e: MouseEvent) => {
    e.stopPropagation();
    host.unlockAutoplayIfArmed();
  });

  host.dom.btnExitCinema.addEventListener('click', () => {
    host.setCinemaMode(false);
  });

  host.dom.shortcutsPopover.addEventListener('beforetoggle', (e: Event) => {
    if ((e as ToggleEvent).newState === 'open') {
      host.syncShortcutsContext();
    }
  });

  host.dom.shortcutsPopover.addEventListener('toggle', (e: Event) => {
    const open = (e as ToggleEvent).newState === 'open';
    if (open) {
      host.syncShortcutsContext();
    }
    host.dom.btnShortcuts.classList.toggle('active-toggle', open);
    host.dom.btnShortcuts.setAttribute('aria-expanded', String(open));
    host.dom.btnAtlasShortcuts.classList.toggle('active-toggle', open);
    host.dom.btnAtlasShortcuts.setAttribute('aria-expanded', String(open));
    if (!open) {
      host.escLockUntilMs = performance.now() + 380;
    }
  });

  host.dom.btnAtlasShortcuts.addEventListener('click', () => {
    host.setShortcutsOpen(!host.isShortcutsOpen());
  });

  host.dom.btnCloseShortcuts.addEventListener('click', () => {
    host.setShortcutsOpen(false);
  });

  const stepByDelta = (delta: -1 | 1, btn: HTMLButtonElement): void => {
    if (!host.started || btn.getAttribute('aria-disabled') === 'true') return;
    const current = Number(host.dom.chapterCircle.dataset.activeStep ?? '0');
    const total = Math.max(1, Number(host.dom.chapterCircle.dataset.totalSteps ?? '4'));
    const next = Math.max(0, Math.min(total - 1, current + delta));
    if (next === current) return;
    host.seekExperienceStep(next as 0 | 1 | 2 | 3);
  };
  host.dom.btnChapterPrev.addEventListener('click', () => stepByDelta(-1, host.dom.btnChapterPrev));
  host.dom.btnChapterNext.addEventListener('click', () => stepByDelta(1, host.dom.btnChapterNext));
  host.dom.chapterCircle.addEventListener('pointerenter', (e: PointerEvent) => {
    if (e.pointerType !== 'touch') host.hud.peekChapterToast({ hold: true });
  });
  host.dom.chapterCircle.addEventListener('pointerleave', (e: PointerEvent) => {
    if (e.pointerType !== 'touch') host.hud.releaseChapterToastHold();
  });
  host.dom.chapterCircleRing.addEventListener('click', (e: MouseEvent) => {
    e.stopPropagation();
    host.hud.peekChapterToast({ hold: false });
  });

  host.dom.btnGuide.addEventListener('click', () => {
    host.passportWiring.setExplorerMenuOpen(false);
    host.setSettingsOpen(false);
    host.pausedByHeroHover = false;
    host.setPaused(true);
    host.overlays.openFieldGuide();
    host.syncUrl('replace');
  });

  host.dom.btnCloseGuide.addEventListener('click', () => {
    host.overlays.closeFieldGuide();
    host.setPaused(false);
    host.syncUrl('replace');
  });

  const tabButtons = document.querySelectorAll<HTMLButtonElement>('.tab-btn');
  tabButtons.forEach((tab) => {
    tab.addEventListener('click', () => {
      tabButtons.forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');
      host.overlays.selectGuideTab((tab.dataset.tab as GuideTab | undefined) ?? 'prey');
      host.syncUrl('replace');
    });
  });

  window.addEventListener('popstate', () => {
    const wasScreensaver = host.screensaverActive;
    if (wasScreensaver) {
      host.stopScreensaver('popstate');
    }
    host.applyRoute(parseAppRoute(window.location.search), false);
    if (wasScreensaver && host.screensaverSavedAtlasView !== 'atlas') {
      host.atlas.setViewMode(host.screensaverSavedAtlasView);
    }
  });

  host.dom.btnScreensaver.addEventListener('click', () => {
    host.startScreensaver();
  });

  host.dom.btnQuickTour.addEventListener('click', () => {
    host.setSettingsOpen(false);
    host.openQuickTour(document.getElementById('btn-explorer-menu'));
  });

  host.dom.btnAtlasQuickTour.addEventListener('click', () => {
    host.openQuickTour(host.dom.btnLandingExplorer);
  });

  host.dom.btnScreensaverDismiss.addEventListener('click', (e: MouseEvent) => {
    e.stopPropagation();
    host.exitScreensaverViaHistory();
  });

  // Touch "Leave the Ocean Reel?" prompt (fix ocean-reel-exit-fixes, F1–F5).
  window.addEventListener('pointerup', (e: PointerEvent) => {
    if (!host.screensaverActive) return;
    const target = e.target instanceof Element ? e.target : null;
    const action = classifyReelTap({
      pointerType: e.pointerType,
      onPillControl: target?.closest('#btn-screensaver-dismiss') != null,
      promptOpen: host.reelPromptOpen,
    });
    if (action === 'open_prompt') {
      host.openReelPrompt();
    }
  });
  const promptArmed = (): boolean =>
    host.reelPromptOpen && performance.now() - host.reelPromptOpenedMs >= SCREENSAVER_TOUCH_PROMPT_ARM_MS;
  host.dom.btnReelDive.addEventListener('click', () => {
    if (!promptArmed()) return;
    const clipId = host.reelPromptClip;
    host.closeReelPrompt(false);
    host.openActiveScreensaverEpisode(clipId);
  });
  host.dom.btnReelKeep.addEventListener('click', () => {
    if (promptArmed()) host.closeReelPrompt();
  });
  host.dom.reelPromptBackdrop.addEventListener('click', () => {
    if (promptArmed()) host.closeReelPrompt();
  });
  host.dom.btnReelExit.addEventListener('click', () => {
    if (!promptArmed()) return;
    host.closeReelPrompt(false);
    host.exitScreensaverViaHistory();
  });

  document.addEventListener('fullscreenchange', () => {
    if (host.screensaverActive && host.screensaverOwnsFullscreen && !document.fullscreenElement) {
      host.screensaverOwnsFullscreen = false;
      host.exitScreensaverViaHistory();
    }
  });

  host.dom.btnCloseFact.addEventListener('click', () => {
    host.overlays.closeFactPopup(true);
  });

  host.dom.btnFactKame.addEventListener('click', () => {
    host.overlays.openGeminiDrawer();
  });

  host.dom.btnGeminiFontToggle.addEventListener('click', () => {
    host.overlays.toggleGeminiFontSize();
  });

  host.dom.btnExpandGemini.addEventListener('click', () => {
    host.overlays.setGeminiExpanded(!host.overlays.isGeminiExpanded());
  });

  host.dom.btnCloseGemini.addEventListener('click', () => {
    host.overlays.closeGeminiDrawer(true);
  });

  bindChatHistoryDomEvents(host.dom, host.overlays);

  host.dom.btnMeetKame.addEventListener('click', () => {
    if (host.overlays.isMeetKameOpen()) {
      host.overlays.closeMeetKameCard({ restoreFocus: true });
    } else {
      host.overlays.openMeetKameCard();
    }
  });

  host.dom.btnCloseMeetKame.addEventListener('click', () => {
    host.overlays.closeMeetKameCard({ restoreFocus: true });
  });

  host.dom.btnMeetKamePronounce.addEventListener('click', () => {
    host.overlays.playMeetKamePronunciation();
  });

  host.dom.geminiChatForm.addEventListener('submit', (e: SubmitEvent) => {
    e.preventDefault();
    const q = host.dom.geminiChatInput.value.trim();
    if (q.length > 0) {
      host.dom.geminiChatInput.value = '';
      host.voiceDock.syncActionButtons();
      void host.overlays.submitGeminiQuestion(q);
    }
  });

  host.canvas.addEventListener('mousemove', (e: MouseEvent) => {
    if (host.screensaverActive) return;
    const rect = host.canvas.getBoundingClientRect();
    const hx = e.clientX - rect.left;
    const hy = e.clientY - rect.top;
    const hit = host.hitTestCanvas(hx, hy);
    const prevHover = host.state.hoveredTarget;
    const prevLatched = host.heroInspectLatched;
    host.state.hoveredTarget = hit;
    if (isInspectHeroTarget(host.state.episode?.kind ?? null, hit)) {
      host.lastHeroHoverMs = performance.now();
      host.lastHeroHoverPt = heroInspectPoint(hx, hy, hit);
      const canHoverInspect =
        host.started &&
        host.state.xrayMode &&
        host.state.phase !== 'IDLE' &&
        host.state.phase !== 'COMPLETE' &&
        !host.overlays.isGuideOpen();
      if (canHoverInspect) {
        if (!host.paused) {
          host.pausedByHeroHover = true;
          host.setPaused(true);
        }
        host.heroInspectLatched = true;
      }
    } else {
      if (host.pausedByHeroHover && !host.overlays.hasPauseOwnership()) {
        host.pausedByHeroHover = false;
        host.heroInspectLatched = false;
        host.setPaused(false);
      } else if (hit !== null) {
        host.heroInspectLatched = false;
      }
    }
    if (!sameHoveredTarget(prevHover, hit) || prevLatched !== host.heroInspectLatched) {
      host.markDirty(false);
    }
    host.canvas.classList.toggle('can-click', hit !== null);
  });

  host.canvas.addEventListener('mouseleave', () => {
    const hadHover = host.state.hoveredTarget !== null || host.heroInspectLatched;
    host.state.hoveredTarget = null;
    if (host.pausedByHeroHover && !host.overlays.hasPauseOwnership()) {
      host.pausedByHeroHover = false;
      host.heroInspectLatched = false;
      host.setPaused(false);
    }
    if (hadHover) {
      host.markDirty(false);
    }
    host.canvas.classList.remove('can-click');
  });

  host.canvas.addEventListener('click', (e: MouseEvent) => {
    if (host.screensaverActive) return;
    const rect = host.canvas.getBoundingClientRect();
    host.handleCanvasClick(e.clientX - rect.left, e.clientY - rect.top);
  });

  window.addEventListener('pointerdown', () => {
    host.unlockAutoplayIfArmed();
  }, { passive: true });

  window.addEventListener('keydown', (e: KeyboardEvent) => {
    host.unlockAutoplayIfArmed();
    handleGlobalKeyDown(host, e);
  });

  window.addEventListener('keyup', (e) => {
    host.voiceDock.handleKeyUp(e);
  });
}
