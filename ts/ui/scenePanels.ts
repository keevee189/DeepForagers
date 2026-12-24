import { mantaLensShown, shrinkMantaPanel, toggleMantaPanel } from '../episodes/mantaRicochet.js';
import type { HudRect } from '../render/hudLayout.js';
import { isUprightPhone, mantaPanels } from '../render/mantaPanels.js';
import type { MantaRicochetState, SimulationState } from '../types.js';

type PanelId = 'card' | 'lens';

/**
 * Real buttons over the panels that are painted on the canvas, so that a finger, a keyboard and a screen reader
 * can open and shrink them. Only the manta on upright phones has them so far (`plans/features/phone-view`).
 */
export class ScenePanels {
  private readonly buttons: Record<PanelId, HTMLButtonElement>;
  private episode: MantaRicochetState | null = null;
  private lastKey = '';

  constructor(canvas: HTMLElement, private readonly onChange: () => void) {
    const make = (id: PanelId): HTMLButtonElement => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = `btn-scene-${id}`;
      btn.className = 'scene-panel-btn';
      btn.hidden = true;
      btn.addEventListener('click', () => {
        if (!this.episode) return;
        toggleMantaPanel(this.episode, id);
        this.onChange();
      });
      return btn;
    };
    this.buttons = { card: make('card'), lens: make('lens') };
    canvas.after(this.buttons.lens, this.buttons.card);
  }

  /** Puts the buttons over what the canvas shows. Runs with every drawn frame, so it only touches the page on a change. */
  sync(state: SimulationState, w: number, h: number, live: boolean): void {
    const ep = live && state.episode?.kind === 'manta_ricochet' && isUprightPhone(w, h) ? state.episode : null;
    this.episode = ep;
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

  /** `Esc`: shrinks the panel the player opened. Returns `false` when there was none. */
  shrink(): boolean {
    if (!this.episode || !shrinkMantaPanel(this.episode)) return false;
    this.onChange();
    return true;
  }

  private place(id: PanelId, rect: HudRect | null, open: boolean, label: string): void {
    const btn = this.buttons[id];
    btn.hidden = rect === null;
    if (!rect) return;
    btn.setAttribute('aria-label', label);
    btn.setAttribute('aria-expanded', String(open));
    Object.assign(btn.style, { left: `${rect.x}px`, top: `${rect.y}px`, width: `${rect.w}px`, height: `${rect.h}px`, borderRadius: rect.w === rect.h ? '50%' : '' });
  }
}
