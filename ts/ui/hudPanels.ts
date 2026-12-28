/**
 * Pure state reducer, storage helpers, glow thresholds, and DOM bindings for
 * shrinking/expanding HUD panels (`plans/features/hud-shrink-panels/DESIGN.md`).
 *
 * All four panels (`globe`, `mission`, `depth`, `vitals`) open big on a new
 * experience, shrink together after 5.0 s of unpaused real time (`rawDt`), and
 * toggle on click anywhere on the panel (excluding inner controls).
 */

export const HUD_PANELS_STORAGE_KEY = 'deepforagers.hudPanels';
export const HUD_PANEL_IDS = ['globe', 'mission', 'depth', 'vitals'] as const;
export type HudPanelId = (typeof HUD_PANEL_IDS)[number];

export const HUD_PERSISTED_PANEL_IDS = ['depth', 'mission', 'vitals'] as const;
export type HudPersistedPanelId = (typeof HUD_PERSISTED_PANEL_IDS)[number];

export const HUD_AUTO_SHRINK_SEC = 5.0;
export const HUD_HOVER_RELEASE_SEC = 1.0;
export const HUD_SHRINK_MIN_WIDTH = 769;
export const HUD_SHRINK_MIN_HEIGHT = 601;
export const HUD_NARROW_TABLET_MAX_WIDTH = 980;
export const HUD_OXYGEN_GLOW_PCT = 30;
export const HUD_HR_GLOW_FRAC = 0.5;

export interface HudPanelPrefs {
  depth?: 'expanded';
  mission?: 'expanded';
  vitals?: 'expanded';
}

export interface HudPanelsState {
  experienceKey: string | null;
  countdownSec: number;
  countdownActive: boolean;
  compact: Record<HudPanelId, boolean>;
  pendingAutoShrink: Record<HudPanelId, boolean>;
  hovered: Record<HudPanelId, boolean>;
  hoverHoldSec: Record<HudPanelId, number>;
  engaged: Record<HudPanelId, boolean>;
  glowFired: {
    oxygen: boolean;
    hr: boolean;
  };
}

export interface LaunchHudPanelsInput {
  experienceKey: string;
  isEpisode: boolean;
  viewportW: number;
  viewportH: number;
  prefs: HudPanelPrefs;
}

export interface TickHudPanelsInput {
  eligible: boolean;
  held: boolean;
}

export interface EvaluateVitalsGlowInput {
  isEpisode: boolean;
  oxygenPct: number;
  bpm: number;
  surfaceBpm: number;
}

export interface HudPanelsDom {
  appRoot: HTMLElement;
  depthRulerCard: HTMLElement;
  vitalsCard: HTMLElement;
  missionCard: HTMLElement;
  expeditionGlobeCard: HTMLElement;
  btnShrinkDepth: HTMLButtonElement;
  btnExpandDepth: HTMLButtonElement;
  btnShrinkVitals: HTMLButtonElement;
  btnExpandVitals: HTMLButtonElement;
  btnShrinkMission: HTMLButtonElement;
  btnExpandMission: HTMLButtonElement;
  btnShrinkGlobe: HTMLButtonElement;
  btnExpandGlobe: HTMLButtonElement;
}

export interface HudPanelBindingCallbacks {
  onHoverChange(panel: HudPanelId, hovered: boolean): void;
  onEngage(panel: HudPanelId): void;
  onToggle(panel: HudPanelId, source: 'mini' | 'shrink' | 'card'): void;
}

const COMPACT_CLASS_BY_PANEL: Readonly<Record<HudPanelId, string>> = {
  globe: 'globe-compact',
  mission: 'mission-compact',
  depth: 'depth-compact',
  vitals: 'vitals-compact',
};

const INNER_CONTROL_SELECTOR =
  '#globe-canvas-btn, #globe-zoom-pill, #btn-globe-replay, #glide-indicator, button, a, input, select, textarea';

function makePanelMap<T>(value: T): Record<HudPanelId, T> {
  return {
    globe: value,
    mission: value,
    depth: value,
    vitals: value,
  };
}

function isPersistedPanel(panel: HudPanelId): panel is HudPersistedPanelId {
  return panel === 'depth' || panel === 'mission' || panel === 'vitals';
}

/** True on desktop and tablet viewports where shrinking panels apply (`≥ 769 px × ≥ 601 px`). */
export function isHudShrinkViewport(viewportW: number, viewportH: number): boolean {
  return viewportW >= HUD_SHRINK_MIN_WIDTH && viewportH >= HUD_SHRINK_MIN_HEIGHT;
}

/** True on narrow tablets (`769–980 px` wide, `≥ 601 px` tall) while showing a Hero Diver (P3). */
export function isNarrowTabletHero(viewportW: number, viewportH: number, isEpisode: boolean): boolean {
  return !isEpisode && isHudShrinkViewport(viewportW, viewportH) && viewportW <= HUD_NARROW_TABLET_MAX_WIDTH;
}

/** Creates a fresh idle `HudPanelsState`. */
export function createHudPanelsState(): HudPanelsState {
  return {
    experienceKey: null,
    countdownSec: 0,
    countdownActive: false,
    compact: makePanelMap(false),
    pendingAutoShrink: makePanelMap(false),
    hovered: makePanelMap(false),
    hoverHoldSec: makePanelMap(0),
    engaged: makePanelMap(false),
    glowFired: { oxygen: false, hr: false },
  };
}

/** Reads remembered expanded panel preferences (`globe` is never remembered). */
export function loadHudPanelPrefs(storage?: Storage | null): HudPanelPrefs {
  try {
    const target = storage === undefined ? (typeof window !== 'undefined' ? window.localStorage : null) : storage;
    if (!target) return {};
    const raw = target.getItem(HUD_PANELS_STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const obj = parsed as Record<string, unknown>;
    const prefs: HudPanelPrefs = {};
    for (const id of HUD_PERSISTED_PANEL_IDS) {
      if (obj[id] === 'expanded') {
        prefs[id] = 'expanded';
      }
    }
    return prefs;
  } catch {
    return {};
  }
}

/** Writes a manual expand/shrink preference for `depth`, `mission`, or `vitals` (`globe` is ignored). */
export function saveHudPanelPref(
  panel: HudPanelId,
  expanded: boolean,
  storage?: Storage | null
): void {
  if (!isPersistedPanel(panel)) return;
  try {
    const target = storage === undefined ? (typeof window !== 'undefined' ? window.localStorage : null) : storage;
    if (!target) return;
    const next = loadHudPanelPrefs(target);
    if (expanded) {
      next[panel] = 'expanded';
    } else {
      delete next[panel];
    }
    if (Object.keys(next).length === 0) {
      target.removeItem(HUD_PANELS_STORAGE_KEY);
    } else {
      target.setItem(HUD_PANELS_STORAGE_KEY, JSON.stringify(next));
    }
  } catch {
    // Ignore storage errors (private mode / quota / blocked).
  }
}

/**
 * Transitions panel state on `startNewTrip()`.
 * Same `experienceKey` (replay, next trip, chapter jump, `popstate`) preserves panel states untouched.
 * Returning from the Atlas clears `experienceKey`, so re-entering counts as a new launch.
 */
export function launchHudPanels(state: HudPanelsState, input: LaunchHudPanelsInput): HudPanelsState {
  const glowFired = { oxygen: false, hr: false };
  if (state.experienceKey === input.experienceKey) {
    return {
      ...state,
      glowFired,
    };
  }

  const eligible = isHudShrinkViewport(input.viewportW, input.viewportH);
  if (!eligible) {
    return {
      experienceKey: input.experienceKey,
      countdownSec: 0,
      countdownActive: false,
      compact: makePanelMap(false),
      pendingAutoShrink: makePanelMap(false),
      hovered: makePanelMap(false),
      hoverHoldSec: makePanelMap(0),
      engaged: makePanelMap(false),
      glowFired,
    };
  }

  const narrowHero = isNarrowTabletHero(input.viewportW, input.viewportH, input.isEpisode);
  const compact = makePanelMap(false);
  const pendingAutoShrink = makePanelMap(false);

  if (narrowHero) {
    // P3: on narrow tablets, Hero Diver mission & globe start shrunk and never auto-open.
    compact.globe = true;
    compact.mission = true;
    pendingAutoShrink.globe = false;
    pendingAutoShrink.mission = false;
  } else {
    pendingAutoShrink.globe = true;
    pendingAutoShrink.mission = input.prefs.mission !== 'expanded';
  }

  pendingAutoShrink.depth = input.prefs.depth !== 'expanded';
  pendingAutoShrink.vitals = input.prefs.vitals !== 'expanded';

  const countdownActive = HUD_PANEL_IDS.some((id) => pendingAutoShrink[id]);

  return {
    experienceKey: input.experienceKey,
    countdownSec: countdownActive ? HUD_AUTO_SHRINK_SEC : 0,
    countdownActive,
    compact,
    pendingAutoShrink,
    hovered: makePanelMap(false),
    hoverHoldSec: makePanelMap(0),
    engaged: makePanelMap(false),
    glowFired,
  };
}

/** Clears active experience tracking when returning to the Expedition Atlas. */
export function resetHudPanelsOnAtlas(state: HudPanelsState): HudPanelsState {
  if (
    state.experienceKey === null &&
    !state.countdownActive &&
    HUD_PANEL_IDS.every((id) => !state.compact[id] && !state.pendingAutoShrink[id])
  ) {
    return state;
  }
  return createHudPanelsState();
}

/**
 * Advances the 5.0 s auto-shrink countdown and per-panel 1.0 s hover release timers
 * using real wall-clock `rawDt` (unaffected by playback speed).
 */
export function tickHudPanels(
  state: HudPanelsState,
  rawDt: number,
  input: TickHudPanelsInput
): { state: HudPanelsState; changed: boolean } {
  if (!input.eligible || input.held || rawDt <= 0 || !state.countdownActive) {
    return { state, changed: false };
  }

  let changed = false;
  const nextCountdown = Math.max(0, state.countdownSec - rawDt);
  const compact = { ...state.compact };
  const pendingAutoShrink = { ...state.pendingAutoShrink };
  const hoverHoldSec = { ...state.hoverHoldSec };

  let anyPending = false;
  for (const id of HUD_PANEL_IDS) {
    if (!pendingAutoShrink[id]) continue;
    if (state.engaged[id]) {
      pendingAutoShrink[id] = false;
      hoverHoldSec[id] = 0;
      continue;
    }
    if (state.hovered[id]) {
      hoverHoldSec[id] = HUD_HOVER_RELEASE_SEC;
      anyPending = true;
      continue;
    }
    if (nextCountdown <= 0) {
      const remainingHold = Math.max(0, hoverHoldSec[id] - rawDt);
      hoverHoldSec[id] = remainingHold;
      if (remainingHold <= 0) {
        if (!compact[id]) {
          compact[id] = true;
          changed = true;
        }
        pendingAutoShrink[id] = false;
        hoverHoldSec[id] = 0;
      } else {
        anyPending = true;
      }
    } else {
      anyPending = true;
    }
  }

  const nextState: HudPanelsState = {
    ...state,
    countdownSec: nextCountdown,
    countdownActive: anyPending,
    compact,
    pendingAutoShrink,
    hoverHoldSec,
  };
  return { state: nextState, changed };
}

/** Tracks pointer hover on a panel; leaving arms a 1.0 s release hold if auto-shrink is still pending. */
export function setHudPanelHover(
  state: HudPanelsState,
  panel: HudPanelId,
  hovered: boolean
): HudPanelsState {
  if (state.hovered[panel] === hovered) return state;
  const nextHovered = { ...state.hovered, [panel]: hovered };
  const nextHold = { ...state.hoverHoldSec };
  if (hovered) {
    if (state.pendingAutoShrink[panel] && !state.engaged[panel]) {
      nextHold[panel] = HUD_HOVER_RELEASE_SEC;
    }
  } else if (state.pendingAutoShrink[panel] && !state.engaged[panel]) {
    nextHold[panel] = HUD_HOVER_RELEASE_SEC;
  }
  return {
    ...state,
    hovered: nextHovered,
    hoverHoldSec: nextHold,
  };
}

/** Cancels auto-shrink for a panel after keyboard focus or inner-control interaction. */
export function engageHudPanel(state: HudPanelsState, panel: HudPanelId): HudPanelsState {
  if (state.engaged[panel] && !state.pendingAutoShrink[panel]) return state;
  return {
    ...state,
    engaged: { ...state.engaged, [panel]: true },
    pendingAutoShrink: { ...state.pendingAutoShrink, [panel]: false },
    hoverHoldSec: { ...state.hoverHoldSec, [panel]: 0 },
  };
}

/** Manually toggles a panel between shrunk and expanded, canceling its auto-shrink. */
export function toggleHudPanel(
  state: HudPanelsState,
  panel: HudPanelId
): { state: HudPanelsState; nextExpanded: boolean } {
  const nextCompact = !state.compact[panel];
  return {
    state: {
      ...state,
      compact: { ...state.compact, [panel]: nextCompact },
      pendingAutoShrink: { ...state.pendingAutoShrink, [panel]: false },
      hoverHoldSec: { ...state.hoverHoldSec, [panel]: 0 },
      engaged: { ...state.engaged, [panel]: true },
    },
    nextExpanded: !nextCompact,
  };
}

/** Checks one-shot vitals glow thresholds while the vitals panel is shrunk (P4). */
export function evaluateVitalsGlow(
  state: HudPanelsState,
  input: EvaluateVitalsGlowInput
): { state: HudPanelsState; glowOxygen: boolean; glowHr: boolean } {
  if (input.isEpisode || !state.compact.vitals) {
    return { state, glowOxygen: false, glowHr: false };
  }
  const hitO2 = !state.glowFired.oxygen && input.oxygenPct <= HUD_OXYGEN_GLOW_PCT;
  const hitHr =
    !state.glowFired.hr &&
    input.surfaceBpm > 0 &&
    input.bpm <= input.surfaceBpm * HUD_HR_GLOW_FRAC;
  if (!hitO2 && !hitHr) {
    return { state, glowOxygen: false, glowHr: false };
  }
  return {
    state: {
      ...state,
      glowFired: {
        oxygen: state.glowFired.oxygen || hitO2,
        hr: state.glowFired.hr || hitHr,
      },
    },
    glowOxygen: hitO2,
    glowHr: hitHr,
  };
}

/** Applies or clears `*-compact` classes on `#app` based on viewport eligibility. */
export function syncHudPanelClasses(
  appRoot: HTMLElement,
  state: HudPanelsState,
  eligible: boolean
): void {
  for (const id of HUD_PANEL_IDS) {
    appRoot.classList.toggle(COMPACT_CLASS_BY_PANEL[id], eligible && state.compact[id]);
  }
}

/** Launches HUD panels for an experience and syncs `#app` compact classes in one call. */
export function launchHudPanelsDom(
  appRoot: HTMLElement,
  state: HudPanelsState,
  experienceKey: string,
  isEpisode: boolean
): HudPanelsState {
  const appRect = appRoot.getBoundingClientRect();
  const appH = appRect.height > 0 ? Math.round(appRect.height) : window.innerHeight;
  const next = launchHudPanels(state, {
    experienceKey,
    isEpisode,
    viewportW: window.innerWidth,
    viewportH: appH,
    prefs: loadHudPanelPrefs(),
  });
  syncHudPanelClasses(appRoot, next, isHudShrinkViewport(window.innerWidth, window.innerHeight));
  return next;
}

/** Toggles a HUD panel, persists manual preference, and syncs `#app` compact classes. */
export function toggleHudPanelDom(
  appRoot: HTMLElement,
  state: HudPanelsState,
  panel: HudPanelId
): HudPanelsState {
  const res = toggleHudPanel(state, panel);
  saveHudPanelPref(panel, res.nextExpanded);
  syncHudPanelClasses(appRoot, res.state, isHudShrinkViewport(window.innerWidth, window.innerHeight));
  return res.state;
}

/** Advances the auto-shrink timer and one-shot vitals glow in the frame loop. */
export function stepHudPanelsDom(
  appRoot: HTMLElement,
  state: HudPanelsState,
  rawDt: number,
  held: boolean,
  isEpisode: boolean,
  oxygenPct: number,
  bpm: number,
  surfaceBpm: number,
  onGlow: (which: 'oxygen' | 'hr') => void
): HudPanelsState {
  const eligible = isHudShrinkViewport(window.innerWidth, window.innerHeight);
  const tick = tickHudPanels(state, rawDt, { eligible, held });
  let next = tick.state;
  if (tick.changed) syncHudPanelClasses(appRoot, next, eligible);
  const glow = evaluateVitalsGlow(next, { isEpisode, oxygenPct, bpm, surfaceBpm });
  next = glow.state;
  if (glow.glowOxygen) onGlow('oxygen');
  if (glow.glowHr) onGlow('hr');
  return next;
}

/** Wires hover, focus, click-to-toggle, mini-handle, and visually-hidden shrink buttons for all 4 panels. */
export function bindHudPanelEvents(dom: HudPanelsDom, callbacks: HudPanelBindingCallbacks): void {
  const entries: ReadonlyArray<{
    id: HudPanelId;
    card: HTMLElement;
    miniBtn: HTMLButtonElement;
    shrinkBtn: HTMLButtonElement;
  }> = [
    {
      id: 'depth',
      card: dom.depthRulerCard,
      miniBtn: dom.btnExpandDepth,
      shrinkBtn: dom.btnShrinkDepth,
    },
    {
      id: 'vitals',
      card: dom.vitalsCard,
      miniBtn: dom.btnExpandVitals,
      shrinkBtn: dom.btnShrinkVitals,
    },
    {
      id: 'mission',
      card: dom.missionCard,
      miniBtn: dom.btnExpandMission,
      shrinkBtn: dom.btnShrinkMission,
    },
    {
      id: 'globe',
      card: dom.expeditionGlobeCard,
      miniBtn: dom.btnExpandGlobe,
      shrinkBtn: dom.btnShrinkGlobe,
    },
  ];

  for (const { id, card, miniBtn, shrinkBtn } of entries) {
    card.addEventListener('pointerenter', () => {
      callbacks.onHoverChange(id, true);
    });
    card.addEventListener('pointerleave', () => {
      callbacks.onHoverChange(id, false);
    });
    card.addEventListener('focusin', (e: FocusEvent) => {
      if (e.target === miniBtn) return;
      callbacks.onEngage(id);
    });
    card.addEventListener('click', (e: MouseEvent) => {
      if (!isHudShrinkViewport(window.innerWidth, window.innerHeight)) return;
      if (dom.appRoot.classList.contains(COMPACT_CLASS_BY_PANEL[id])) return;
      const target = e.target as Element | null;
      if (!target) return;
      if (target.closest('.hud-panel-mini')) return;
      if (target.closest('.hud-panel-shrink-btn')) return;
      if (target.closest(INNER_CONTROL_SELECTOR)) {
        callbacks.onEngage(id);
        return;
      }
      callbacks.onToggle(id, 'card');
    });
    miniBtn.addEventListener('click', (e: MouseEvent) => {
      e.stopPropagation();
      callbacks.onToggle(id, 'mini');
      shrinkBtn.focus();
    });
    shrinkBtn.addEventListener('click', (e: MouseEvent) => {
      e.stopPropagation();
      callbacks.onToggle(id, 'shrink');
      miniBtn.focus();
    });
  }
}
