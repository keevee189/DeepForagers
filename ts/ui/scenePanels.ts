import { dvmBellyGlowLabel, dvmCardRect, parseDvmTimeLabel } from '../episodes/dvm.js';
import { mantaLensShown, shrinkMantaPanel, toggleMantaPanel } from '../episodes/mantaRicochet.js';
import { divePhonePanel } from '../render/divePanels.js';
import { isCompactCanvas, isLandscapePhone, isUprightPhone, sideCardAlpha, type HudRect } from '../render/hudLayout.js';
import { mantaPanels } from '../render/mantaPanels.js';
import {
  hasSideCard,
  phoneOnlySmallCard,
  phoneOnlySmallCardRect,
  sideCardRect,
  smallSideCard,
  type SideCardEpisode,
  type SideCardRow,
} from '../render/sideCards.js';
import type { MantaRicochetState, SimulationState } from '../types.js';

/** Formats a panel's screen-reader label without repeating the prefix when a single row's label matches the name. */
export function formatPanelAriaLabel(name: string, rows: readonly SideCardRow[]): string {
  if (rows.length === 1 && rows[0]!.label.trim().toLowerCase() === name.trim().toLowerCase()) {
    return `${name}: ${rows[0]!.value}`;
  }
  return `${name}: ${rows.map((r) => `${r.label} ${r.value}`.trim()).join(', ')}`;
}

type PanelId = 'card' | 'lens';

/**
 * Real buttons over the tappable panels painted on the canvas (upright phones), plus a non-interactive
 * `role="region"` over non-tappable phone panels so fingers, keyboards and screen readers get the same values.
 */
export class ScenePanels {
  private readonly buttons: Record<PanelId, HTMLButtonElement>;
  private readonly region: HTMLDivElement;
  private episode: MantaRicochetState | SideCardEpisode | null = null;
  private diveState: SimulationState | null = null;
  /** Stories or dive states whose card has glowed: once per story/dive, so not again after a turn of the phone. */
  private readonly hinted = new WeakSet<object>();
  private lastKey = '';

  constructor(canvas: HTMLElement, private readonly onChange: () => void) {
    const make = (id: PanelId): HTMLButtonElement => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = `btn-scene-${id}`;
      btn.className = 'scene-panel-btn';
      btn.hidden = true;
      btn.addEventListener('click', () => {
        const ep = this.episode;
        if (ep) {
          if (ep.kind === 'manta_ricochet') toggleMantaPanel(ep, id);
          else ep.sideCardOpen = !ep.sideCardOpen;
          if (id === 'card') this.endHint();
          this.onChange();
          return;
        }
        if (this.diveState && id === 'card') {
          this.diveState.diveSideCardOpen = !this.diveState.diveSideCardOpen;
          this.endHint();
          this.onChange();
        }
      });
      return btn;
    };
    this.buttons = { card: make('card'), lens: make('lens') };
    this.buttons.card.addEventListener('animationend', () => this.endHint());

    this.region = document.createElement('div');
    this.region.id = 'region-scene-card';
    this.region.className = 'scene-panel-region';
    this.region.setAttribute('role', 'region');
    this.region.hidden = true;

    canvas.after(this.region, this.buttons.lens, this.buttons.card);
  }

  /** Puts the buttons/region over what the canvas shows. Runs with every drawn frame, so it only touches the page on a change. */
  sync(state: SimulationState, w: number, h: number, live: boolean): void {
    const compact = live && isCompactCanvas(w, h);
    const upright = compact && isUprightPhone(w, h);
    const landscape = compact && isLandscapePhone(w, h);
    const xrayShown = sideCardAlpha(state.xrayMode ? 1 : 0, w, h) > 0.02;

    const story = upright ? state.episode : null;
    this.episode = story && (story.kind === 'manta_ricochet' || hasSideCard(story)) ? story : null;
    this.diveState = null;

    if (this.episode && !this.hinted.has(this.episode)) {
      this.hinted.add(this.episode);
      this.restartHint();
    }

    if (this.episode && this.episode.kind !== 'manta_ricochet') {
      this.syncSideCard(this.episode, w, h);
      return;
    }

    if (this.episode && this.episode.kind === 'manta_ricochet') {
      const ep = this.episode;
      const p = mantaPanels(ep, w, h);
      const card = p?.card ?? p?.numbers ?? null;
      // While the close-up fades in or out, only the one that is more visible can be tapped
      const lens = p && mantaLensShown(ep) >= 0.5 ? p.lens : (p?.icon ?? null);
      const cardRect = card && card.alpha > 0.5 ? card.rect : null;
      const lensRect = lens && lens.alpha >= 0.5 ? lens.rect : null;
      const values = `speed ${ep.ramSpeedMps.toFixed(2)} meters per second, caught ${ep.capturePct} percent, clog 0 percent`;
      const key = JSON.stringify(['manta', cardRect, lensRect, Boolean(p?.card), values]);
      if (key === this.lastKey) return;
      this.lastKey = key;
      const focused = document.activeElement;
      this.place('card', cardRect, Boolean(p?.card), `Manta numbers: ${values}`);
      this.place('lens', lensRect, Boolean(lensRect && lens === p?.lens), 'Close-up of the filter');
      this.placeRegion(null, '');
      if (focused === this.buttons.card && !cardRect && lensRect) this.buttons.lens.focus();
      return;
    }

    // Non-tappable Hammerhead small card on sideways phones (X-Ray only)
    if (landscape && state.episode?.kind === 'hammerhead_breath_hold' && xrayShown) {
      const { name, rows } = smallSideCard(state.episode);
      const rect = sideCardRect(state.episode, w, h);
      const label = formatPanelAriaLabel(name, rows);
      this.syncRegionOnly('hh-land', rect, label);
      return;
    }

    // Non-tappable Migration/DVM card on phones
    if (compact && state.episode?.kind === 'dvm' && xrayShown) {
      const { name, clock } = parseDvmTimeLabel(state.episode.timeOfDayLabel);
      const rect = dvmCardRect(w, h);
      const label = `Migration: Time ${clock || name}, Belly glow ${dvmBellyGlowLabel(state.episode.counterIllumAlpha)}, ${name}`;
      this.syncRegionOnly('dvm', rect, label);
      return;
    }

    // Non-tappable phone-only small cards for the 9 left-card stories
    if (compact && state.episode && xrayShown) {
      const card = phoneOnlySmallCard(state.episode, w, h);
      const rect = phoneOnlySmallCardRect(state.episode, w, h);
      if (card && rect) {
        const label = formatPanelAriaLabel(card.name, card.rows);
        this.syncRegionOnly(state.episode.kind, rect, label);
        return;
      }
    }

    // Dive phone panels (Bluefin Tuna upright tappable; Penguin & all sideways dive panels non-tappable)
    if (compact && !state.episode && state.phase !== 'IDLE') {
      const panel = divePhonePanel(state, w, h);
      if (panel) {
        const label = formatPanelAriaLabel(panel.name, panel.rows);
        if (panel.tappable) {
          this.diveState = state;
          if (!this.hinted.has(state)) {
            this.hinted.add(state);
            this.restartHint();
          }
          const key = JSON.stringify(['dive-btn', panel.rect, label, panel.open]);
          if (key === this.lastKey) return;
          this.lastKey = key;
          this.place('card', panel.rect, panel.open, label);
          this.place('lens', null, false, '');
          this.placeRegion(null, '');
          return;
        }
        this.syncRegionOnly(`dive-${state.diver}`, panel.rect, label);
        return;
      }
    }

    const key = 'none';
    if (key === this.lastKey) return;
    this.lastKey = key;
    this.place('card', null, false, '');
    this.place('lens', null, false, '');
    this.placeRegion(null, '');
  }

  private syncRegionOnly(tag: string, rect: HudRect, label: string): void {
    const key = JSON.stringify(['region', tag, rect, label]);
    if (key === this.lastKey) return;
    this.lastKey = key;
    this.place('card', null, false, '');
    this.place('lens', null, false, '');
    this.placeRegion(rect, label);
  }

  private syncSideCard(ep: SideCardEpisode, w: number, h: number): void {
    const { name, rows } = smallSideCard(ep);
    const rect = sideCardRect(ep, w, h);
    const label = `${name}: ${rows.map((r) => `${r.label} ${r.value}`.trim()).join(', ')}`;
    const key = JSON.stringify([rect, label, ep.sideCardOpen === true]);
    if (key === this.lastKey) return;
    this.lastKey = key;
    this.place('card', rect, ep.sideCardOpen === true, label);
    this.place('lens', null, false, '');
    this.placeRegion(null, '');
  }

  /** The card glows for a few seconds to show that it can be tapped (`.is-hinting`). */
  private restartHint(): void {
    const { classList } = this.buttons.card;
    classList.remove('is-hinting');
    void this.buttons.card.offsetWidth;
    classList.add('is-hinting');
  }

  /** Without this, the browser plays the glow again whenever the hidden button comes back. */
  private endHint(): void {
    this.buttons.card.classList.remove('is-hinting');
  }

  /** `Esc`: shrinks the panel the player opened. Returns `false` when there was none. */
  shrink(): boolean {
    const ep = this.episode;
    if (ep) {
      if (ep.kind === 'manta_ricochet') {
        if (!shrinkMantaPanel(ep)) return false;
      } else {
        if (!ep.sideCardOpen) return false;
        ep.sideCardOpen = false;
      }
      this.onChange();
      return true;
    }
    if (this.diveState?.diveSideCardOpen) {
      this.diveState.diveSideCardOpen = false;
      this.onChange();
      return true;
    }
    return false;
  }

  private place(id: PanelId, rect: HudRect | null, open: boolean, label: string): void {
    const btn = this.buttons[id];
    if (id === 'card' && !rect && !btn.hidden) this.endHint();
    if (!rect && document.activeElement === btn) btn.blur();
    btn.hidden = rect === null;
    if (!rect) return;
    btn.setAttribute('aria-label', label);
    btn.setAttribute('aria-expanded', String(open));
    Object.assign(btn.style, { left: `${rect.x}px`, top: `${rect.y}px`, width: `${rect.w}px`, height: `${rect.h}px`, borderRadius: rect.w === rect.h ? '50%' : '' });
  }

  private placeRegion(rect: HudRect | null, label: string): void {
    this.region.hidden = rect === null;
    if (!rect) return;
    this.region.setAttribute('aria-label', label);
    Object.assign(this.region.style, { left: `${rect.x}px`, top: `${rect.y}px`, width: `${rect.w}px`, height: `${rect.h}px` });
  }
}
