import { resolveAtlasEscAction } from '../atlasMap.js';
import { isLandscapePhone } from '../render/hudLayout.js';
import { getDiverPhaseStepIndex } from '../simEngine.js';
import type { SimulationState } from '../types.js';
import type {
  AtlasViewMode,
  DomRefs,
  ExpeditionAtlasController,
  OverlaysController,
} from '../ui/controllers.js';
import type { PassportWiringHandle } from '../ui/passportWiring.js';
import type { VoiceDockController } from '../voiceDock.js';

export interface KeyboardHost {
  readonly dom: DomRefs;
  readonly atlas: ExpeditionAtlasController;
  readonly overlays: OverlaysController;
  readonly passportWiring: PassportWiringHandle;
  readonly voiceDock: VoiceDockController;
  readonly speeds: readonly number[];
  readonly state: SimulationState;
  readonly screensaverActive: boolean;
  readonly reelPromptOpen: boolean;
  readonly cinemaMode: boolean;
  readonly started: boolean;
  readonly speedIdx: number;
  readonly geminiEnabled: boolean;
  escLockUntilMs: number;
  closeReelPrompt(resume?: boolean): void;
  cycleReelPromptFocus(backwards: boolean): void;
  exitScreensaverViaHistory(): void;
  isShortcutsOpen(): boolean;
  setShortcutsOpen(open: boolean): void;
  isSettingsOpen(): boolean;
  setSettingsOpen(open: boolean, options?: { focusFirst?: boolean; restoreFocus?: boolean }): void;
  startScreensaver(): void;
  openQuickTour(triggerEl?: HTMLElement | null): void;
  isQuickTourOpen(): boolean;
  closeQuickTour(): void;
  prevQuickTourSlide(): void;
  nextQuickTourSlide(): void;
  setProfileDropdownOpen(open: boolean): void;
  isCompleteOpen(): boolean;
  closeExperienceModals(): void;
  setCinemaMode(enabled: boolean): void;
  returnToLandingHome(): void;
  /** Shrinks a panel the player opened in the scene; `false` when none is open. */
  shrinkScenePanel(): boolean;
  moveSettingsRowFocus(delta: 1 | -1): void;
  setSpeed(speed: number, persist?: boolean): void;
  replayCurrentExperience(): void;
  seekExperienceStep(stepIndex: 0 | 1 | 2 | 3): void;
  cycleEpisode(delta: 1 | -1): void;
  cycleDiver(delta: 1 | -1): void;
}

/** Landing page: `A`, `D` and `I` open the Atlas, Depth and Index views. */
const VIEW_KEYS: ReadonlyMap<string, AtlasViewMode> = new Map([
  ['a', 'atlas'],
  ['d', 'depth'],
  ['i', 'list'],
]);

/** True when `el` sits inside a native `[popover]` that is no longer `:popover-open`. */
function isInsideClosedPopover(el: Element): boolean {
  const popover = el.closest('[popover]');
  if (!popover || typeof popover.matches !== 'function') return false;
  try {
    return !popover.matches(':popover-open');
  } catch {
    return false;
  }
}

/** Switches the landing view like its toolbar button, and closes the small popups. The view already open stays untouched. */
function switchLandingView(host: KeyboardHost, e: KeyboardEvent, mode: AtlasViewMode): void {
  // An open Passport lets most keys through, so it is asked here.
  if (e.repeat || host.passportWiring.passportModal.isOpen() || host.atlas.getViewMode() === mode) return;
  e.preventDefault();
  const hadFocus = document.activeElement !== document.body;
  if (host.isShortcutsOpen()) host.setShortcutsOpen(false);
  host.passportWiring.setLandingMenuOpen(false);
  host.atlas.switchView(mode);

  // Focus must not stay in a panel or popup that is now hidden (moving the preview card drops it to the body).
  const active = document.activeElement;
  if (hadFocus && (!active || active === document.body || active.closest('.hidden') || isInsideClosedPopover(active))) {
    const button = { atlas: host.dom.btnViewAtlas, depth: host.dom.btnViewDepth, list: host.dom.btnViewList }[mode];
    button.focus({ preventScroll: true });
  }
}

/** Handles global `keydown` shortcuts across Quick Tour, Ocean Reel, Expedition Atlas, and live expeditions. */
export function handleGlobalKeyDown(host: KeyboardHost, e: KeyboardEvent): void {
  if (host.isQuickTourOpen()) {
    if (e.key === 'Escape') {
      if (e.repeat || performance.now() < host.escLockUntilMs) return;
      host.escLockUntilMs = performance.now() + 380;
      e.preventDefault();
      host.closeQuickTour();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      host.prevQuickTourSlide();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      host.nextQuickTourSlide();
    } else if (!e.ctrlKey && !e.metaKey && !e.altKey && (e.key.length === 1 || e.key.startsWith('Arrow'))) {
      e.preventDefault();
    }
    return;
  }
  if (host.screensaverActive) {
    if (host.reelPromptOpen) {
      if (e.key === 'Escape') {
        if (e.repeat || performance.now() < host.escLockUntilMs) return;
        host.escLockUntilMs = performance.now() + 380;
        e.preventDefault();
        host.closeReelPrompt();
      } else if (e.key === 'Tab') {
        e.preventDefault();
        host.cycleReelPromptFocus(e.shiftKey);
      }
      return;
    }
    if (e.key === 'Escape') {
      if (e.repeat || performance.now() < host.escLockUntilMs) return;
      host.escLockUntilMs = performance.now() + 380;
      e.preventDefault();
      host.exitScreensaverViaHistory();
      return;
    }
    // Swallow only the app's own hotkeys (letters, digits, Space, arrows); let F5, F11 and Ctrl/Meta combos through.
    const isAppHotkey = !e.ctrlKey && !e.metaKey && !e.altKey && (e.key.length === 1 || e.key.startsWith('Arrow'));
    if (isAppHotkey) {
      e.preventDefault();
    }
    return;
  }
  if (!host.dom.welcomeOverlay.classList.contains('hidden')) {
    if (host.passportWiring.handleGlobalKey(e, true)) return;
    if (e.key === 'Escape') {
      if (e.repeat || performance.now() < host.escLockUntilMs) return;
      const escAction = resolveAtlasEscAction({
        shortcutsOpen: host.isShortcutsOpen(),
        guideOpen: host.overlays.isGuideOpen(),
        previewOpen: host.atlas.hasOpenPreview(),
        zoomedIn: host.atlas.isZoomedIn() && host.atlas.getViewMode() !== 'depth',
        hasSearchQuery: host.atlas.hasActiveSearch(),
        searchFocused: host.atlas.isSearchInputFocused(),
      });
      if (escAction !== 'none') {
        e.preventDefault();
      }
      if (escAction === 'close-shortcuts') {
        host.escLockUntilMs = performance.now() + 380;
        host.setShortcutsOpen(false);
      } else if (escAction === 'close-guide') {
        host.escLockUntilMs = performance.now() + 380;
        host.dom.btnCloseGuide.click();
      } else if (escAction === 'dismiss-preview') {
        host.escLockUntilMs = performance.now() + 380;
        host.atlas.dismissPreview();
      } else if (escAction === 'step-out-cluster') {
        host.escLockUntilMs = performance.now() + 380;
        host.atlas.stepOutCluster();
      } else if (escAction === 'clear-search') {
        host.escLockUntilMs = performance.now() + 380;
        host.atlas.clearSearch(true);
      } else if (escAction === 'blur-search') {
        host.atlas.blurSearch();
      }
    } else if (
      !e.ctrlKey &&
      !e.metaKey &&
      !e.altKey &&
      !host.overlays.isGuideOpen() &&
      !host.overlays.isGeminiOpen() &&
      !host.isSettingsOpen()
    ) {
      const target = e.target as HTMLElement | null;
      const inInput = target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);
      const viewMode = VIEW_KEYS.get(e.key.toLowerCase());
      if (e.key === '?' && !inInput) {
        e.preventDefault();
        host.setShortcutsOpen(!host.isShortcutsOpen());
      } else if (viewMode && !inInput) {
        switchLandingView(host, e, viewMode);
      } else if (!host.isShortcutsOpen()) {
        if (e.key === 'Enter' && target === host.dom.atlasSearchInput) {
          if (host.atlas.handleSearchEnter()) {
            e.preventDefault();
          }
        } else if (!inInput) {
          if (
            e.key === 'ArrowLeft' ||
            e.key === 'ArrowRight' ||
            e.key === 'ArrowUp' ||
            e.key === 'ArrowDown'
          ) {
            if (host.atlas.handleAtlasKey(e.key)) {
              e.preventDefault();
            }
          } else if (e.key === 'Enter') {
            const activeEl = document.activeElement as HTMLElement | null;
            const canActivateMap =
              !activeEl ||
              activeEl === document.body ||
              host.dom.atlasMarkerLayer.contains(activeEl);
            if (canActivateMap && host.atlas.handleAtlasKey('Enter')) {
              e.preventDefault();
            }
          } else if (e.key === '/') {
            e.preventDefault();
            host.atlas.focusSearch();
          } else if (e.key.toLowerCase() === 'v') {
            if (host.passportWiring.passportModal.isOpen()) return;
            e.preventDefault();
            host.startScreensaver();
          } else if (e.key.toLowerCase() === 'p') {
            e.preventDefault();
            host.passportWiring.openPassport();
          } else if (e.key.toLowerCase() === 'q') {
            e.preventDefault();
            host.openQuickTour(host.dom.btnLandingExplorer);
          }
        }
      }
    }
    return;
  }
  // Any shortcut leaves the story's card; `Space` plays on, `Tab` and `Enter` work inside it.
  if (e.key.length === 1 && e.code !== 'Space' && !e.ctrlKey && !e.metaKey && !e.altKey) {
    host.overlays.experienceCard.close();
  }
  if (host.passportWiring.handleGlobalKey(e, false)) return;
  if (e.key === 'Escape') {
    if (e.repeat || performance.now() < host.escLockUntilMs) return;
    host.escLockUntilMs = performance.now() + 380;
    if (host.dom.liveProfileSwitcher.classList.contains('is-open')) {
      e.preventDefault();
      host.setProfileDropdownOpen(false);
      host.dom.btnLiveProfileChip?.focus();
    } else if (host.overlays.experienceCard.isOpen()) {
      host.overlays.experienceCard.close(true);
    } else if (host.isShortcutsOpen()) {
      // Shortcuts opens on top of Settings. The browser also closes a popover on `Esc`: stop it, or both close.
      e.preventDefault();
      host.setShortcutsOpen(false);
      if (host.isSettingsOpen()) host.dom.btnShortcuts.focus();
    } else if (host.isSettingsOpen()) {
      host.setSettingsOpen(false, { restoreFocus: true });
    } else if (host.overlays.isGuideOpen()) {
      host.dom.btnCloseGuide.click();
    } else if (host.isCompleteOpen()) {
      host.closeExperienceModals();
    } else if (host.overlays.isMeetKameOpen()) {
      host.overlays.closeMeetKameCard({ restoreFocus: true });
    } else if (host.overlays.isStartOverConfirmOpen()) {
      host.overlays.closeStartOverConfirm(true);
    } else if (host.overlays.isFactOpen()) {
      host.overlays.closeFactPopup(true);
    } else if (host.overlays.isGeminiOpen()) {
      host.overlays.closeGeminiDrawer(true);
    } else if (host.shrinkScenePanel()) {
      e.preventDefault();
    } else if (host.voiceDock.isActive()) {
      host.voiceDock.cancelActiveTurn();
    } else if (host.cinemaMode) {
      host.setCinemaMode(false);
    } else if (host.started) {
      host.returnToLandingHome();
    }
    return;
  }

  if (
    e.key === 'Tab' &&
    !e.shiftKey &&
    !e.ctrlKey &&
    !e.metaKey &&
    !e.altKey &&
    host.overlays.isGeminiOpen() &&
    !host.isSettingsOpen() &&
    !host.isShortcutsOpen() &&
    !host.overlays.isGuideOpen() &&
    !host.isCompleteOpen() &&
    !host.dom.geminiChatForm.classList.contains('hidden') &&
    !host.dom.geminiChatInput.disabled
  ) {
    const activeEl = document.activeElement;
    if (activeEl === host.dom.btnGeminiSend) {
      e.preventDefault();
      host.dom.geminiChatInput.focus();
      return;
    }
  }

  if (
    host.isSettingsOpen() &&
    !e.ctrlKey &&
    !e.metaKey &&
    !e.altKey
  ) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      host.moveSettingsRowFocus(e.key === 'ArrowDown' ? 1 : -1);
      return;
    }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      const activeEl = document.activeElement as HTMLElement | null;
      if (activeEl && activeEl.classList.contains('speed-seg-btn')) {
        const speedBtns = Array.from(host.dom.speedSegBtns);
        const idx = speedBtns.indexOf(activeEl as HTMLButtonElement);
        if (idx >= 0) {
          e.preventDefault();
          const nextIdx =
            (idx + (e.key === 'ArrowRight' ? 1 : -1) + speedBtns.length) %
            speedBtns.length;
          speedBtns[nextIdx]?.focus();
          return;
        }
      }
    }
  }

  const target = e.target as HTMLElement | null;
  if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
  if (
    !host.isSettingsOpen() &&
    !host.isShortcutsOpen() &&
    !host.overlays.isGuideOpen() &&
    !host.isCompleteOpen() &&
    host.voiceDock.handleKeyDown(e)
  ) {
    return;
  }
  const key = e.key.toLowerCase();

  if (e.code === 'Space') {
    if (host.isSettingsOpen() && target && host.dom.settingsPopover.contains(target)) {
      return;
    }
    if (target?.closest('.hud-panel-mini, .hud-panel-shrink-btn, .globe-canvas-btn, .globe-zoom-pill, .globe-replay-btn, .scene-panel-btn')) {
      return;
    }
    if (!host.started) return;
    e.preventDefault();
    host.dom.btnPlayPause.click();
  } else if (key === 's') {
    const nextIdx = (host.speedIdx + 1) % host.speeds.length;
    host.setSpeed(host.speeds[nextIdx]!);
  } else if (key === 'x') {
    host.dom.btnXray.click();
  } else if (key === 'm') {
    host.dom.btnSound.click();
  } else if (key === 'n') {
    host.dom.btnNarrator.click();
  } else if (key === 'f' && !e.ctrlKey && !e.metaKey && !e.altKey) {
    if (host.dom.guideOverlay.classList.contains('hidden')) {
      host.dom.btnGuide.click();
    } else {
      host.dom.btnCloseGuide.click();
    }
  } else if (key === 't' && !e.ctrlKey && !e.metaKey && !e.altKey) {
    if (
      !host.isSettingsOpen() &&
      !host.isShortcutsOpen() &&
      !host.overlays.isGuideOpen() &&
      !host.isCompleteOpen()
    ) {
      if (host.overlays.isGeminiOpen()) {
        e.preventDefault();
        host.overlays.setGeminiExpanded(!host.overlays.isGeminiExpanded());
      } else if (host.overlays.isFactOpen() && host.geminiEnabled && !host.overlays.isGeminiOpen()) {
        e.preventDefault();
        host.overlays.openGeminiDrawer();
        host.overlays.setGeminiExpanded(true);
      }
    }
  } else if (key === 'r') {
    host.replayCurrentExperience();
  } else if (key === 'h') {
    if (!host.started) return;
    host.setSettingsOpen(false);
    host.setShortcutsOpen(false);
    host.setCinemaMode(!host.cinemaMode);
  } else if (key === 'b' && !e.ctrlKey && !e.metaKey && !e.altKey) {
    // Story Panel: no visible effect in Cinema Mode or on landscape phones, so never change it unseen.
    if (e.repeat || !host.started || host.cinemaMode || isLandscapePhone(window.innerWidth, window.innerHeight)) return;
    host.dom.btnStoryPanel.click();
  } else if (key === 'q' && !e.ctrlKey && !e.metaKey && !e.altKey) {
    if (
      host.overlays.isGuideOpen() ||
      host.overlays.isGeminiOpen() ||
      host.isCompleteOpen()
    ) {
      return;
    }
    e.preventDefault();
    host.setSettingsOpen(false);
    host.setShortcutsOpen(false);
    host.passportWiring.setExplorerMenuOpen(false);
    host.openQuickTour();
  } else if (e.key === ',' && !e.ctrlKey && !e.metaKey && !e.altKey) {
    if (!host.started || host.cinemaMode) return;
    e.preventDefault();
    const nextOpen = !host.isSettingsOpen();
    host.setSettingsOpen(nextOpen, { focusFirst: nextOpen, restoreFocus: !nextOpen });
  } else if (e.key === '?') {
    host.setShortcutsOpen(!host.isShortcutsOpen());
  } else if (host.started && !e.ctrlKey && !e.metaKey && !e.altKey) {
    const currentIdx = host.state.episode
      ? host.state.episode.chapter
      : getDiverPhaseStepIndex(host.state.phase);
    if (e.key >= '1' && e.key <= '4') {
      host.seekExperienceStep((Number(e.key) - 1) as 0 | 1 | 2 | 3);
    } else if (e.key === '[') {
      host.seekExperienceStep(Math.max(0, currentIdx - 1) as 0 | 1 | 2 | 3);
    } else if (e.key === ']') {
      host.seekExperienceStep(Math.min(3, currentIdx + 1) as 0 | 1 | 2 | 3);
    } else if (
      (e.key === 'ArrowLeft' || e.key === 'ArrowRight') &&
      host.started &&
      !e.ctrlKey &&
      !e.metaKey &&
      !e.altKey &&
      !e.shiftKey &&
      !host.isSettingsOpen() &&
      !host.isShortcutsOpen() &&
      !host.overlays.isGuideOpen() &&
      !host.isCompleteOpen() &&
      !host.overlays.isGeminiOpen() &&
      !host.overlays.isFactOpen()
    ) {
      e.preventDefault();
      const delta = e.key === 'ArrowRight' ? 1 : -1;
      if (host.state.episode !== null) {
        host.cycleEpisode(delta);
      } else {
        host.cycleDiver(delta);
      }
    }
  }
}
