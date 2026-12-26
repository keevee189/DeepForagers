import type { OceanAudio } from '../audio.js';
import { USER_SETTINGS_STORAGE_KEY, parseUserSettings } from '../chatContext.js';
import { getDiverSpec } from '../divers.js';
import { EPISODE_CATALOG } from '../episodes.js';
import { diverSilhouetteSvg, iconHtml } from '../icons.js';
import type { DocumentaryNarrator } from '../narrator.js';
import { isCompactCanvas } from '../render/hudLayout.js';
import type { OceanRenderer } from '../renderer.js';
import { coerceHeroRouteMode } from '../routing.js';
import type { DiveMode, DiverSpecies, RareEpisodeId, SimulationState } from '../types.js';
import type { DomRefs } from '../ui/controllers.js';
import { buildBrandText } from '../ui/hudText.js';

export interface SettingsHost {
  readonly dom: DomRefs;
  readonly audio: OceanAudio;
  readonly narrator: DocumentaryNarrator;
  readonly renderer: OceanRenderer;
  readonly state: SimulationState;
  readonly speeds: readonly number[];
  readonly paused: boolean;
  readonly selectedDiver: DiverSpecies;
  readonly selectedMode: DiveMode;
  cinemaMode: boolean;
  storyPanel: boolean;
  /** The saved Story Panel choices: phones have their own, `undefined` until the player makes one there. */
  storyPanelChoice?: { wide: boolean; phone?: boolean };
  liveCaptions: boolean;
  speedIdx: number;
  speedMultiplier: number;
  syncLiveRouteUrl?(): void;
  onStoryPanelChange?(): void;
  onLiveCaptionsChange?(): void;
  onFastForwardChange?(on: boolean): void;
  markDirty(hud?: boolean): void;
}

function isPhoneWindow(): boolean {
  return isCompactCanvas(window.innerWidth, window.innerHeight);
}

/** The Story Panel starts hidden on all screens; a saved choice for that screen class always wins. */
function wantedStoryPanel(host: SettingsHost): boolean {
  const { wide, phone } = host.storyPanelChoice ?? { wide: false };
  return isPhoneWindow() ? (phone ?? false) : wide;
}

/** After a resize: a window that becomes phone-sized, or stops being it, gets that size's own Story Panel choice. */
export function syncStoryPanelToScreen(host: SettingsHost): void {
  const wanted = wantedStoryPanel(host);
  if (wanted !== host.storyPanel) applyStoryPanel(host, wanted, false);
}

function isPopoverOpen(el: HTMLElement): boolean {
  if (typeof el.matches === 'function') {
    try {
      return el.matches(':popover-open');
    } catch {
      // Fallback when `:popover-open` selector is unsupported
    }
  }
  return !el.classList.contains('hidden');
}

export function isSettingsOpen(host: SettingsHost): boolean {
  return isPopoverOpen(host.dom.settingsPopover);
}

export function isShortcutsOpen(host: SettingsHost): boolean {
  return isPopoverOpen(host.dom.shortcutsPopover);
}

export function isCompleteOpen(host: SettingsHost): boolean {
  return host.dom.completeOverlay.open === true;
}

export function setCompleteOpen(host: SettingsHost, open: boolean): void {
  const dlg = host.dom.completeOverlay;
  if (open) {
    if (!dlg.open) {
      if (typeof dlg.show === 'function') dlg.show();
      else dlg.setAttribute('open', '');
    }
  } else if (dlg.open) {
    if (typeof dlg.close === 'function') dlg.close();
    else dlg.removeAttribute('open');
  }
}

function setPopoverOpen(el: HTMLElement, open: boolean): void {
  const currentlyOpen = isPopoverOpen(el);
  if (open === currentlyOpen) return;
  if (open && typeof el.showPopover === 'function') {
    el.showPopover();
  } else if (!open && typeof el.hidePopover === 'function') {
    el.hidePopover();
  } else {
    el.classList.toggle('hidden', !open);
  }
}

/** Returns the ordered vertical navigation targets inside `#settings-popover`. */
function getSettingsRowTargets(host: SettingsHost): HTMLButtonElement[] {
  const targets: HTMLButtonElement[] = [];
  const speedBtns = Array.from(host.dom.speedSegBtns);
  const activeSpeedBtn =
    speedBtns.find((btn) => btn.classList.contains('active')) ?? speedBtns[0];
  if (activeSpeedBtn && !activeSpeedBtn.disabled) {
    targets.push(activeSpeedBtn);
  }
  const rowBtns = Array.from(
    host.dom.settingsPopover.querySelectorAll<HTMLButtonElement>('.settings-row-btn')
  );
  for (const btn of rowBtns) {
    // `getClientRects()` is empty for rows hidden by CSS (Story Panel on landscape phones).
    if (!btn.classList.contains('hidden') && !btn.disabled && btn.getClientRects().length > 0) {
      targets.push(btn);
    }
  }
  return targets;
}

/** Moves keyboard focus vertically between setting rows inside `#settings-popover`. */
export function moveSettingsRowFocus(host: SettingsHost, delta: 1 | -1): void {
  const rows = getSettingsRowTargets(host);
  if (rows.length === 0) return;
  const activeEl = document.activeElement as HTMLElement | null;
  let currentIdx = -1;
  if (activeEl && host.dom.settingsPopover.contains(activeEl)) {
    if (activeEl.closest('.speed-segmented')) {
      currentIdx = 0;
    } else {
      currentIdx = rows.indexOf(activeEl as HTMLButtonElement);
    }
  }
  const nextIdx =
    currentIdx === -1
      ? delta > 0
        ? 0
        : rows.length - 1
      : (currentIdx + delta + rows.length) % rows.length;
  rows[nextIdx]?.focus();
}

/** Toggles the Settings & Controls popover (mutually exclusive with `#shortcuts-popover`). */
export function setSettingsOpen(
  host: SettingsHost,
  open: boolean,
  options?: { focusFirst?: boolean; restoreFocus?: boolean }
): void {
  if (open) {
    setShortcutsOpen(host, false);
  }
  const activeBefore = document.activeElement as HTMLElement | null;
  const hadInnerFocus = Boolean(activeBefore && host.dom.settingsPopover.contains(activeBefore));
  setPopoverOpen(host.dom.settingsPopover, open);
  host.dom.btnSettings.classList.toggle('active-toggle', open);
  host.dom.btnSettings.setAttribute('aria-expanded', String(open));
  host.dom.appRoot.classList.toggle('settings-open', open);
  if (open && options?.focusFirst) {
    getSettingsRowTargets(host)[0]?.focus();
  } else if (!open && (options?.restoreFocus || hadInnerFocus)) {
    if (!host.cinemaMode) {
      host.dom.btnSettings.focus();
    } else if (activeBefore && typeof activeBefore.blur === 'function') {
      activeBefore.blur();
    }
  }
}

/** Restores saved playback speed, audio, narrator, X-Ray, and Story Panel preferences from `localStorage`. */
export function initSavedSettings(host: SettingsHost): void {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(USER_SETTINGS_STORAGE_KEY);
  } catch {
    raw = null;
  }
  const saved = parseUserSettings(raw);
  host.storyPanelChoice = { wide: saved.storyPanel, phone: saved.storyPanelPhone };
  applyStoryPanel(host, wantedStoryPanel(host), false);
  applyLiveCaptionsEnabled(host, saved.liveCaptions, false);
  setSpeed(host, saved.speed, false);
  applySoundEnabled(host, saved.sound, false);
  applyNarratorEnabled(host, saved.narrator, false);
  host.state.xrayMode = saved.xray;
}

/** Persists current playback speed, audio, narrator, live captions, X-Ray, and Story Panel preferences to `localStorage`. */
export function persistUserSettings(host: SettingsHost): void {
  try {
    window.localStorage.setItem(
      USER_SETTINGS_STORAGE_KEY,
      JSON.stringify({
        speed: host.speedMultiplier,
        sound: host.audio.enabled,
        narrator: host.narrator.enabled,
        liveCaptions: host.liveCaptions !== false,
        xray: host.state.xrayMode,
        storyPanel: host.storyPanelChoice?.wide ?? host.storyPanel,
        storyPanelPhone: host.storyPanelChoice?.phone,
      })
    );
  } catch {
    // Ignore storage restrictions in private browsing modes
  }
}

/** Updates Ocean & Sonar Audio state, switch visuals, badge, and optional `localStorage` persistence. */
export function applySoundEnabled(host: SettingsHost, enabled: boolean, persist: boolean): void {
  host.audio.setEnabled(enabled);
  host.dom.soundIcon.innerHTML = iconHtml(enabled ? 'volume2' : 'volumeX');
  host.dom.btnSound.classList.toggle('is-on', enabled);
  host.dom.btnSound.classList.toggle('muted-toggle', !enabled);
  host.dom.btnSound.setAttribute('aria-checked', String(enabled));
  syncSettingsBadge(host);
  if (persist) {
    persistUserSettings(host);
  }
  host.syncLiveRouteUrl?.();
}

/** Updates Documentary Voiceover state, switch visuals, badge, and optional `localStorage` persistence. */
export function applyNarratorEnabled(host: SettingsHost, enabled: boolean, persist: boolean): void {
  host.narrator.setEnabled(enabled);
  host.dom.narratorIcon.innerHTML = iconHtml(enabled ? 'mic' : 'micOff');
  host.dom.btnNarrator.classList.toggle('is-on', enabled);
  host.dom.btnNarrator.classList.toggle('muted-toggle', !enabled);
  host.dom.btnNarrator.setAttribute('aria-checked', String(enabled));
  syncSettingsBadge(host);
  if (persist) {
    persistUserSettings(host);
  }
  host.syncLiveRouteUrl?.();
}

/** Syncs effective Live Captions (`liveCaptions && storyPanel`), row disabled state, and note. */
export function syncLiveCaptionsState(host: SettingsHost): void {
  const savedCc = host.liveCaptions !== false;
  const effective = savedCc && host.storyPanel;
  host.narrator?.setLiveCaptionsEnabled?.(effective);
  if (host.dom.btnLiveCaptions) {
    host.dom.btnLiveCaptions.disabled = !host.storyPanel;
    host.dom.btnLiveCaptions.classList.toggle('is-on', effective);
    host.dom.btnLiveCaptions.classList.toggle('muted-toggle', !effective);
    host.dom.btnLiveCaptions.setAttribute('aria-checked', String(effective));
  }
  if (host.dom.liveCaptionsNote) {
    host.dom.liveCaptionsNote.classList.toggle('hidden', host.storyPanel);
  }
  host.onLiveCaptionsChange?.();
}

/** Updates the saved Live Captions (CC) preference, effective state, badge, and optional `localStorage` persistence. */
export function applyLiveCaptionsEnabled(host: SettingsHost, enabled: boolean, persist: boolean): void {
  host.liveCaptions = enabled;
  syncLiveCaptionsState(host);
  syncSettingsBadge(host);
  if (persist) {
    persistUserSettings(host);
  }
}

/** Shows or hides the bottom Story Panel (off leaves the chapter circle left and Kame right) and syncs its top-bar button. */
export function applyStoryPanel(host: SettingsHost, enabled: boolean, persist: boolean): void {
  host.storyPanel = enabled;
  host.dom.appRoot.classList.toggle('story-panel-off', !enabled);
  host.dom.btnStoryPanel.classList.toggle('active-toggle', enabled);
  host.dom.btnStoryPanel.setAttribute('aria-pressed', String(enabled));
  const label = enabled ? 'Story Panel: On' : 'Story Panel: Off';
  host.dom.btnStoryPanel.setAttribute('aria-label', label);
  host.dom.btnStoryPanel.setAttribute('data-tooltip', `${label} · B`);
  syncLiveCaptionsState(host);
  host.onStoryPanelChange?.();
  if (persist) {
    host.storyPanelChoice = { wide: false, ...host.storyPanelChoice, [isPhoneWindow() ? 'phone' : 'wide']: enabled };
    persistUserSettings(host);
  }
  syncSettingsBadge(host);
  host.markDirty(true);
}

/** Lights up the status dot on the Settings gear when speed, audio, narrator, or live captions differs from defaults. */
export function syncSettingsBadge(host: SettingsHost): void {
  const isCustom =
    host.speedMultiplier !== 1 ||
    !host.audio.enabled ||
    !host.narrator.enabled ||
    host.liveCaptions === false;
  host.dom.btnSettings.classList.toggle('has-custom-state', isCustom);
}

/** Applies a playback speed (`0.5`, `1`, `1.5`, or `2`) and synchronizes the segmented selector and badge. */
export function setSpeed(host: SettingsHost, speed: number, persist = true): void {
  const idx = host.speeds.indexOf(speed);
  const prevSpeed = host.speedMultiplier;
  host.speedIdx = idx >= 0 ? idx : 1;
  host.speedMultiplier = host.speeds[host.speedIdx]!;
  host.dom.speedSegBtns.forEach((btn) => {
    const isSelected = Number(btn.dataset.speed) === host.speedMultiplier;
    btn.classList.toggle('active', isSelected);
    btn.setAttribute('aria-pressed', String(isSelected));
  });
  // Narration is muted at 2×: remember the interrupted line and replay it once the user slows down again
  if (host.speedMultiplier >= 2 && prevSpeed < 2) {
    host.narrator.suspend('fast_forward');
  } else if (host.speedMultiplier < 2 && prevSpeed >= 2) {
    host.narrator.resumeInterrupted(host.paused, host.speedMultiplier);
  }
  host.onFastForwardChange?.(host.speedMultiplier >= 2);
  syncSettingsBadge(host);
  if (persist) {
    persistUserSettings(host);
  }
  host.syncLiveRouteUrl?.();
}

/** Syncs the shortcuts popover heading and rows to either Atlas View or Expedition View. */
export function syncShortcutsContext(host: SettingsHost): void {
  const isAtlas = !host.dom.welcomeOverlay.classList.contains('hidden');
  host.dom.shortcutsTitle.textContent = isAtlas ? 'Atlas Shortcuts' : 'Expedition Shortcuts';
  host.dom.shortcutsPopover.setAttribute(
    'aria-label',
    isAtlas ? 'Atlas Keyboard Shortcuts' : 'Expedition Keyboard Shortcuts'
  );
  host.dom.shortcutsGridAtlas.classList.toggle('hidden', !isAtlas);
  host.dom.shortcutsGridExpedition.classList.toggle('hidden', isAtlas);
}

/** Toggles the keyboard shortcuts popover and synchronizes its `aria-expanded` attribute. */
export function setShortcutsOpen(host: SettingsHost, open: boolean): void {
  if (open) {
    setSettingsOpen(host, false);
    syncShortcutsContext(host);
  }
  setPopoverOpen(host.dom.shortcutsPopover, open);
  host.dom.btnShortcuts.classList.toggle('active-toggle', open);
  host.dom.btnShortcuts.setAttribute('aria-expanded', String(open));
  host.dom.btnAtlasShortcuts.classList.toggle('active-toggle', open);
  host.dom.btnAtlasShortcuts.setAttribute('aria-expanded', String(open));
}

/** Toggles distraction-free Cinema Mode (hiding HUD panels while leaving the live canvas interactive). */
export function setCinemaMode(host: SettingsHost, enabled: boolean): void {
  host.cinemaMode = enabled;
  host.renderer.setCinemaMode(enabled);
  host.dom.appRoot.classList.toggle('cinema-mode', enabled);
  host.dom.btnCinema.classList.toggle('active-toggle', enabled);
  host.dom.btnCinema.setAttribute('aria-pressed', String(enabled));
  host.markDirty(false);
  host.syncLiveRouteUrl?.();
}

/** Opens or closes the dive menu, which replaces the pace buttons and Replay on phones. */
export function setProfileDropdownOpen(host: SettingsHost, open: boolean): void {
  const canOpen = open && isCompactCanvas(window.innerWidth, window.innerHeight) && host.state.episode === null;
  if (!canOpen && host.dom.liveProfileSwitcher.contains(document.activeElement)) host.dom.btnLiveProfileChip?.focus();
  host.dom.liveProfileSwitcher.classList.toggle('is-open', canOpen);
  host.dom.btnLiveProfileChip?.setAttribute('aria-expanded', String(canOpen));
}

/** Synchronizes the compact live top-bar Dive Profile strip (`Typical | Deep | Sleep 💤`) and species tooltips. */
export function syncProfileLabels(host: SettingsHost): void {
  const mode = coerceHeroRouteMode(host.selectedMode);
  const labels = getDiverSpec(host.selectedDiver).modeLabels;
  const chipNames: Record<'typical' | 'deep' | 'sleep', string> = {
    typical: 'Typical',
    deep: 'Deep',
    sleep: 'Sleep 💤',
  };
  if (host.dom.liveProfileChipLabel) {
    host.dom.liveProfileChipLabel.textContent = chipNames[mode];
  }
  if (host.dom.btnLiveProfileChip) {
    host.dom.btnLiveProfileChip.title = labels[mode];
    host.dom.btnLiveProfileChip.setAttribute('aria-label', `Dive menu: ${chipNames[mode]}`);
  }
  host.dom.liveProfileBtns.forEach((btn) => {
    const btnMode = (btn.dataset.mode as 'typical' | 'deep' | 'sleep' | undefined) ?? 'typical';
    const isActive = btnMode === mode;
    btn.classList.toggle('active', isActive);
    btn.setAttribute('aria-pressed', String(isActive));
    btn.title = labels[btnMode];
  });
}

/** Synchronizes the X-Ray button active glow, `aria-pressed`, `aria-label`, and hover tooltip. */
export function syncXrayButton(host: SettingsHost): void {
  const on = host.state.xrayMode;
  host.dom.btnXray.classList.toggle('active-toggle', on);
  host.dom.btnXray.setAttribute('aria-pressed', String(on));
  host.dom.btnXray.setAttribute('aria-label', on ? 'X-Ray Physiology: On' : 'X-Ray Physiology: Off');
  host.dom.btnXray.setAttribute('data-tooltip', on ? 'X-Ray: On · X' : 'X-Ray: Off · X');
}

/** Updates top-bar mode chrome: shows the Dive Profile strip only for Hero Divers and updates Replay aria-label. */
export function syncTopSwitcher(host: SettingsHost, episodeKind: RareEpisodeId | null): void {
  const inEpisode = episodeKind !== null;
  host.dom.appRoot.classList.toggle('is-rare-episode', inEpisode);
  host.dom.liveProfileSwitcher.classList.toggle('hidden', inEpisode);
  host.dom.btnLiveProfileChip?.classList.toggle('hidden', inEpisode);
  if (inEpisode) {
    setProfileDropdownOpen(host, false);
  }
  if (episodeKind) {
    host.dom.btnLiveReplay.setAttribute(
      'aria-label',
      `Replay ${EPISODE_CATALOG[episodeKind].shortTitle} episode (R)`
    );
    host.dom.btnLiveReplay.title = `Replay ${EPISODE_CATALOG[episodeKind].shortTitle} (R)`;
  } else {
    const spec = getDiverSpec(host.selectedDiver);
    host.dom.btnLiveReplay.setAttribute('aria-label', `Start a new ${spec.shortLabel} dive (R)`);
    host.dom.btnLiveReplay.title = `Start a fresh ${spec.shortLabel} dive (R)`;
  }
}

/** Synchronizes the top bar's icon, name and place, depth ruler marker, profile tooltips, and sense labels for `diver`. */
export function applyDiverUI(host: SettingsHost, diver: DiverSpecies, episodeId?: RareEpisodeId): void {
  const spec = getDiverSpec(diver);
  host.dom.btnLiveReplay.setAttribute('aria-label', `Start a new ${spec.shortLabel} dive (R)`);
  host.dom.btnLiveReplay.title = `Start a fresh ${spec.shortLabel} dive (R)`;

  const brand = buildBrandText(diver, episodeId);
  host.dom.brandTitle.textContent = brand.title;
  host.dom.brandSubtitle.textContent = brand.subtitle;
  if (episodeId) host.dom.brandIcon.textContent = EPISODE_CATALOG[episodeId].emoji;
  else host.dom.brandIcon.innerHTML = diverSilhouetteSvg(diver, 'diver-svg-brand');
  host.dom.btnExperienceCard.setAttribute('aria-label', `About ${brand.title}, ${brand.subtitle}`);
  host.dom.btnExperienceCard.title = `About this ${episodeId ? 'story' : 'dive'}`;
  host.dom.whaleMarker.innerHTML = diverSilhouetteSvg(diver, 'diver-svg-marker');
  host.dom.whaleMarkerMini.innerHTML = diverSilhouetteSvg(diver, 'diver-svg-marker');
  host.dom.labelSense.innerHTML = `${iconHtml(spec.senseLabel.icon, 'icon-2xs')} ${brand.senseLabel}`;
  syncProfileLabels(host);
  syncXrayButton(host);
}
