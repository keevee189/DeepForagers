import {
  generateKameChallenges, KameChallengeSession, kameChallengesStore,
  recordKameChallenge, useLocalCuriosity, type KameChallengeId, type KameChallengeProgress,
} from '../kameChallenges.js';
import type { ExperienceId } from '../passportStore.js';

interface ChallengeHudHost {
  isEnabled(): boolean;
  canAskKame(): boolean;
  isPaused(): boolean;
  setPaused(paused: boolean): void;
  chime(): void;
  toast(message: string): void;
}

export class KameChallengeHud {
  private readonly coin = document.querySelector<HTMLElement>('#kame-challenge-coin')!;
  private readonly button = this.coin.querySelector<HTMLButtonElement>('.kame-coin-button')!;
  private readonly dismiss = this.coin.querySelector<HTMLButtonElement>('.kame-coin-dismiss')!;
  private readonly badge = this.coin.querySelector<HTMLElement>('.kame-coin-count')!;
  private readonly intro = document.querySelector<HTMLDialogElement>('#kame-challenge-card')!;
  private readonly status = document.querySelector<HTMLDialogElement>('#kame-challenge-status-card')!;
  private readonly zone = document.querySelector<HTMLElement>('#zone-pill')!;
  private readonly telemetry = document.querySelector<HTMLElement>('#mobile-telemetry-bar')!;
  private readonly topBar = document.querySelector<HTMLElement>('.top-bar')!;
  private readonly obstacles = document.querySelectorAll(
    '.brand-cluster, .controls, .hud-left > *, .hud-right > *, #chapter-circle, #btn-story-archive, ' +
    '#fact-popup, .scene-panel-btn, .scene-panel-region',
  );
  private readonly session = new KameChallengeSession();
  private progress?: KameChallengeProgress;
  private pausedByIntro = false;
  private inviteTimer = 0;
  private feedbackTimer = 0;

  constructor(private readonly host: ChallengeHudHost) {
    this.button.addEventListener('click', () => this.open());
    this.dismiss.addEventListener('click', () => this.clear());
    this.intro.querySelector('[data-accept]')!.addEventListener('click', () => this.accept());
    this.intro.querySelector('[data-dismiss]')!.addEventListener('click', () => this.clear());
    this.status.querySelector('[data-dismiss]')!.addEventListener('click', () => this.status.close());
    this.intro.addEventListener('cancel', (event) => {
      event.preventDefault();
      this.clear();
    });
    for (const dialog of [this.intro, this.status]) {
      dialog.addEventListener('keydown', (event) => event.stopPropagation());
    }

    const observer = new ResizeObserver(() => this.position());
    for (const el of [this.topBar, this.zone, this.telemetry, ...this.obstacles]) observer.observe(el);
    window.addEventListener('resize', () => this.position());
    window.addEventListener('offline', () => this.syncAvailability());
  }

  start(id: ExperienceId, flags: { isCinemaHudOverride: boolean; isTestMode: boolean; isHighlightsMode: boolean }, resume = false): void {
    this.clear();
    const previous = kameChallengesStore.get(id);
    const offer = this.session.start({
      ...flags,
      settingEnabled: this.host.isEnabled(),
      alreadyCompletedForEpisode: Boolean(previous?.stampAwardedAt),
    }, resume);
    if (resume) {
      this.resume(id);
      return;
    }
    if (!offer) return;

    this.progress = previous ? { ...previous, accepted: false } : {
      experienceId: id, accepted: false,
      challenges: generateKameChallenges(true, this.host.canAskKame()), completedIds: [],
    };
    this.render();
    this.inviteTimer = window.setTimeout(() => {
      this.coin.classList.add('is-tucking');
      this.inviteTimer = window.setTimeout(() => this.clear(), 300);
    }, 9700);
  }

  private resume(id: ExperienceId): void {
    const progress = kameChallengesStore.get(id);
    if (!this.host.isEnabled() || !progress || progress.stampAwardedAt) return;
    this.clear();
    this.progress = progress;
    this.syncAvailability();
    this.render();
  }

  clear(): void {
    window.clearTimeout(this.inviteTimer);
    window.clearTimeout(this.feedbackTimer);
    this.coin.classList.remove('is-tucking', 'is-celebrating');
    this.progress = undefined;
    this.render();
    this.closeIntro();
    if (this.status.open) this.status.close();
  }

  syncAvailability(): void {
    if (!this.progress || this.host.canAskKame()) return;
    const updated = useLocalCuriosity(this.progress);
    if (updated === this.progress) return;
    this.progress = updated;
    if (this.progress.accepted) kameChallengesStore.save(updated);
    this.render();
  }

  complete(id: KameChallengeId): void {
    if (!this.progress?.accepted) return;
    // A question the player managed to send still counts if availability changed mid-turn.
    if (id !== 'question') this.syncAvailability();
    const updated = recordKameChallenge(this.progress, id);
    if (updated === this.progress) return;
    this.progress = updated;
    kameChallengesStore.save(updated);
    this.render();
    this.host.chime();
    window.clearTimeout(this.feedbackTimer);
    this.coin.classList.remove('is-celebrating');
    void this.coin.offsetWidth;
    this.coin.classList.add('is-celebrating');
    this.feedbackTimer = window.setTimeout(() => this.coin.classList.remove('is-celebrating'), 2000);
    if (updated.stampAwardedAt) {
      this.host.toast('Kame Challenge Complete! Micro-stamp added to your Passport.');
    }
  }

  private open(): void {
    if (!this.progress) return;
    window.clearTimeout(this.inviteTimer);
    this.coin.classList.remove('is-tucking');
    this.syncAvailability();
    if (this.progress.accepted) {
      this.renderList(this.status);
      this.status.showModal();
      return;
    }
    this.pausedByIntro = !this.host.isPaused();
    if (this.pausedByIntro) this.host.setPaused(true);
    this.renderList(this.intro);
    this.intro.showModal();
  }

  private accept(): void {
    if (!this.progress) return;
    this.progress = { ...this.progress, accepted: true };
    kameChallengesStore.save(this.progress);
    this.render();
    this.closeIntro();
  }

  private closeIntro(): void {
    if (this.intro.open) this.intro.close();
    if (this.pausedByIntro) this.host.setPaused(false);
    this.pausedByIntro = false;
  }

  private render(): void {
    this.coin.classList.toggle('hidden', !this.progress);
    const accepted = this.progress?.accepted === true;
    this.coin.classList.toggle('is-invite', !!this.progress && !accepted);
    this.dismiss.hidden = accepted;
    this.badge.hidden = !accepted;
    this.badge.textContent = `${this.progress?.completedIds.length ?? 0}/3`;
    this.button.setAttribute('aria-label', accepted
      ? `Kame Challenges, ${this.progress?.completedIds.length ?? 0} of 3 complete`
      : 'See Kame’s challenges');
    if (this.intro.open) this.renderList(this.intro);
    if (this.status.open) this.renderList(this.status);
    this.position();
  }

  private renderList(dialog: HTMLDialogElement): void {
    const rows = (this.progress?.challenges ?? []).map(({ id, label }) => {
      const item = document.createElement('li');
      const done = this.progress?.completedIds.includes(id);
      item.textContent = done ? `✓ ${label}` : label;
      if (this.progress?.accepted) item.setAttribute('aria-label', `${done ? 'Complete' : 'Remaining'}: ${label}`);
      item.classList.toggle('is-done', !!done);
      return item;
    });
    dialog.querySelector('ol')!.replaceChildren(...rows);
  }

  private position(): void {
    if (!this.progress) return;
    const zone = this.zone.getBoundingClientRect();
    const topBar = this.topBar.getBoundingClientRect();
    const telemetry = this.telemetry.getBoundingClientRect();
    const width = this.coin.offsetWidth;
    const height = this.coin.offsetHeight;
    const belowChrome = Math.max(topBar.bottom, telemetry.bottom) + 5;
    const obstacles = Array.from(this.obstacles, (el) => el.getBoundingClientRect())
      .filter((rect) => rect.width > 0 && rect.height > 0);
    const fits = (x: number, y: number, w: number, h: number): boolean =>
      x >= topBar.left && x + w <= topBar.right && obstacles.every((rect) =>
        x + w <= rect.left || x >= rect.right || y + h <= rect.top || y >= rect.bottom,
      );

    const buttonWidth = this.button.offsetWidth;
    let left = (topBar.left + topBar.right - buttonWidth) / 2;
    let top = belowChrome;
    let dismissOnLeft = false;
    if (zone.height > 0) {
      const centeredTop = zone.top + (zone.height - height) / 2;
      const besideTop = zone.top < topBar.bottom ? centeredTop : Math.max(centeredTop, belowChrome);
      const beside = [zone.right + 6, zone.left - width - 6].find((x) => fits(x, besideTop, width, height));
      left = beside ?? (zone.left + zone.right - width) / 2;
      top = beside !== undefined ? besideTop : Math.max(belowChrome, zone.bottom + 5);
    } else if (!this.dismiss.hidden) {
      const dismissWidth = this.dismiss.offsetWidth;
      const dismissHeight = this.dismiss.offsetHeight;
      const gap = width - buttonWidth - dismissWidth;
      const leftSide = left - gap - dismissWidth;
      if (!fits(left + buttonWidth + gap, top, dismissWidth, dismissHeight) &&
          fits(leftSide, top, dismissWidth, dismissHeight)) {
        left = leftSide;
        dismissOnLeft = true;
      }
    }
    this.coin.classList.toggle('is-dismiss-left', dismissOnLeft);
    this.coin.style.left = `${left}px`;
    this.coin.style.top = `${top}px`;
  }
}
