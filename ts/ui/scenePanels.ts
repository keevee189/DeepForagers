import { mantaLensShown, shrinkMantaPanel, toggleMantaPanel } from '../episodes/mantaRicochet.js';
import { isUprightPhone, type HudRect } from '../render/hudLayout.js';
import { mantaPanels } from '../render/mantaPanels.js';
import { hasSideCard, sideCardRect, smallSideCard, type SideCardEpisode } from '../render/sideCards.js';
import type { MantaRicochetState, SimulationState } from '../types.js';

type PanelId = 'card' | 'lens';

/**
 * Real buttons over the panels that are painted on the canvas, so that a finger, a keyboard and a screen reader
 * can open and shrink them. Upright phones only (`plans/features/phone-view`): the side card of every story that
 * has one, and the manta's close-up.
 */
export class ScenePanels {
  private readonly buttons: Record<PanelId, HTMLButtonElement>;
  private episode: MantaRicochetState | SideCardEpisode | null = null;
  /** Stories whose card has glowed: once per story, so not again after a turn of the phone. */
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
        if (!ep) return;
        if (ep.kind === 'manta_ricochet') toggleMantaPanel(ep, id);
        else ep.sideCardOpen = !ep.sideCardOpen;
        if (id === 'card') this.endHint();
        this.onChange();
      });
      return btn;
    };
    this.buttons = { card: make('card'), lens: make('lens') };
    this.buttons.card.addEventListener('animationend', () => this.endHint());
    canvas.after(this.buttons.lens, this.buttons.card);
  }

  /** Puts the buttons over what the canvas shows. Runs with every drawn frame, so it only touches the page on a change. */
  sync(state: SimulationState, w: number, h: number, live: boolean): void {
    const story = live && isUprightPhone(w, h) ? state.episode : null;
    this.episode = story && (story.kind === 'manta_ricochet' || hasSideCard(story)) ? story : null;
    if (this.episode && !this.hinted.has(this.episode)) {
      this.hinted.add(this.episode);
      this.restartHint();
    }
    if (this.episode && this.episode.kind !== 'manta_ricochet') {
      this.syncSideCard(this.episode, w, h);
      return;
    }
    const ep = this.episode;
    const p = ep ? mantaPanels(ep, w, h) : null;
    const card = p?.card ?? p?.numbers ?? null;
    // While the close-up fades in or out, only the one that is more visible can be tapped
    const lens = ep && p && mantaLensShown(ep) >= 0.5 ? p.lens : (p?.icon ?? null);
    const cardRect = card && card.alpha > 0.5 ? card.rect : null;
    const lensRect = lens && lens.alpha >= 0.5 ? lens.rect : null;
    const values = ep ? `speed ${ep.ramSpeedMps.toFixed(2)} meters per second, caught ${ep.capturePct} percent, clog 0 percent` : '';
    const key = JSON.stringify([cardRect, lensRect, Boolean(p?.card), values]);
    if (key === this.lastKey) return;
    this.lastKey = key;
    const focused = document.activeElement;
    this.place('card', cardRect, Boolean(p?.card), `Manta numbers: ${values}`);
    this.place('lens', lensRect, Boolean(lensRect && lens === p?.lens), 'Close-up of the filter');
    if (focused === this.buttons.card && !cardRect && lensRect) this.buttons.lens.focus();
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
    if (!ep) return false;
    if (ep.kind === 'manta_ricochet') {
      if (!shrinkMantaPanel(ep)) return false;
    } else {
      if (!ep.sideCardOpen) return false;
      ep.sideCardOpen = false;
    }
    this.onChange();
    return true;
  }

  private place(id: PanelId, rect: HudRect | null, open: boolean, label: string): void {
    const btn = this.buttons[id];
    if (id === 'card' && !rect && !btn.hidden) this.endHint();
    btn.hidden = rect === null;
    if (!rect) return;
    btn.setAttribute('aria-label', label);
    btn.setAttribute('aria-expanded', String(open));
    Object.assign(btn.style, { left: `${rect.x}px`, top: `${rect.y}px`, width: `${rect.w}px`, height: `${rect.h}px`, borderRadius: rect.w === rect.h ? '50%' : '' });
  }
}
