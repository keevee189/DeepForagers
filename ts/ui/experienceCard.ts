import { formatGeoCoordinates } from '../geoMap.js';
import type { SimulationState } from '../types.js';
import { buildAtlasCatalog, fillAtlasPreviewCard } from './atlasCatalog.js';

export interface ExperienceCardHost {
  getState(): SimulationState;
  isStarted(): boolean;
  isPaused(): boolean;
  setPaused(flag: boolean): void;
  isPausedByHeroHover(): boolean;
  setPausedByHeroHover(flag: boolean): void;
  setHeroInspectLatched(latched: boolean): void;
}

export interface ExperienceCardDom {
  card: HTMLElement;
  button: HTMLButtonElement;
  playPause: HTMLElement;
}

/** The map pin's card for the running story or dive, opened from its icon in the top bar. Pauses while it is open. */
export class ExperienceCard {
  private ownsPause = false;

  constructor(
    private readonly dom: ExperienceCardDom,
    private readonly host: ExperienceCardHost,
    /** Closes the fact card, so that the two never lie on top of each other. */
    private readonly closeFactCard: () => void
  ) {
    dom.button.addEventListener('click', () => {
      if (this.isOpen()) this.close(true);
      else this.open();
    });
    // Whatever else is clicked or gets the focus closes it. Play/Pause does so itself, through `release()`.
    const closeIfOutside = (e: Event): void => {
      const target = e.target;
      if (!this.isOpen() || !(target instanceof Node)) return;
      if ([dom.card, dom.button, dom.playPause].some((el) => el.contains(target))) return;
      this.close();
    };
    document.addEventListener('pointerdown', closeIfOutside);
    document.addEventListener('focusin', closeIfOutside);
  }

  public isOpen(): boolean {
    return !this.dom.card.classList.contains('hidden');
  }

  public hasPauseOwnership(): boolean {
    return this.ownsPause;
  }

  private open(): void {
    if (!this.host.isStarted()) return;
    const s = this.host.getState();
    const id = s.episode ? `episode:${s.episode.kind}` : `diver:${s.diver}`;
    const entry = buildAtlasCatalog().find((e) => e.id === id);
    if (!entry) return;
    this.closeFactCard();
    fillAtlasPreviewCard(this.dom.card, entry, formatGeoCoordinates(entry.lat, entry.lon));
    this.dom.card.setAttribute('aria-label', `About ${entry.title}`);
    this.dom.button.setAttribute('aria-expanded', 'true');
    if (this.host.isPausedByHeroHover()) {
      this.host.setPausedByHeroHover(false);
      this.ownsPause = true;
    } else if (!this.host.isPaused()) {
      this.host.setPaused(true);
      this.ownsPause = true;
    }
    this.host.setHeroInspectLatched(false);
    this.dom.card.focus({ preventScroll: true });
  }

  /** Closes the card; the scene goes on, unless it was paused before. */
  public close(restoreFocus = false): void {
    if (!this.isOpen()) return;
    const owned = this.ownsPause;
    this.release(restoreFocus);
    if (owned) this.host.setPaused(false);
  }

  /** Closes the card and leaves pausing and going on to the caller. */
  public release(restoreFocus = false): void {
    this.ownsPause = false;
    if (!this.isOpen()) return;
    this.dom.card.classList.add('hidden');
    this.dom.button.setAttribute('aria-expanded', 'false');
    if (restoreFocus) this.dom.button.focus({ preventScroll: true });
  }
}
