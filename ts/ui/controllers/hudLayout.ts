import { hudLayoutsEqual, isLandscapePhone, type HudLayout, type HudRect } from '../../render/hudLayout.js';

// ==================== HUD CLEARANCE MEASUREMENT (X-Ray pill safe zone) ====================

/** Full-width top chrome whose bottom edge bounds the pill band from above. */
const HUD_TOP_CHROME_SELECTORS = ['.top-bar', '#mobile-telemetry-bar', '.zone-pill'] as const;
const HUD_TOP_CHROME_LANDSCAPE_SELECTORS = ['.top-bar', '.zone-pill'] as const;
/** Partial-height HUD cards measured individually (containers can be full-width flex rows). */
export const HUD_OBSTACLE_SELECTORS = ['.hud-left > *', '.hud-right > *', '.story-card', '#fact-popup'] as const;
const HUD_OBSTACLE_LANDSCAPE_SELECTORS = [
  '.hud-left > *',
  '.hud-right > *',
  '#btn-story-archive',
  '#chapter-circle',
  '.chapter-toast.is-visible',
  '#voice-qa-panel:not(.hidden)',
  '#fact-popup',
] as const;

/** Story Panel off: Kame, the chapter title and the conversation panel replace `.story-card`. */
const HUD_OBSTACLE_PANEL_OFF_SELECTORS = [
  '.hud-left > *',
  '.hud-right > *',
  '#btn-story-archive',
  '#chapter-circle',
  '.chapter-toast.is-visible',
  '#voice-qa-panel:not(.hidden)',
  '#fact-popup',
] as const;

/**
 * True when `el` is rendered and (when `honorOpacity`) not faded out by itself or an ancestor.
 * Cinema mode fades chrome with `opacity: 0`, so a faded element no longer occludes pills.
 */
function isHudElementVisible(el: Element, honorOpacity: boolean): boolean {
  const rect = el.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return false;
  for (let node: Element | null = el; node && node !== document.documentElement; node = node.parentElement) {
    const cs = getComputedStyle(node);
    if (cs.display === 'none' || cs.visibility === 'hidden') return false;
    if (honorOpacity && parseFloat(cs.opacity) <= 0.05) return false;
  }
  return true;
}

/**
 * Reads the visible HUD rects (CSS px) into a plain `HudLayout` for the renderer.
 * `honorOpacity = false` treats fading elements as still present (strict, used while a
 * cinema/drawer transition is in flight so pills never flash under a still-visible card).
 */
export function measureHudLayout(root: ParentNode, honorOpacity = true): HudLayout {
  const appRect =
    typeof (root as Partial<Element>).getBoundingClientRect === 'function'
      ? (root as Element).getBoundingClientRect()
      : null;
  const viewportW = appRect && appRect.width > 0 ? Math.round(appRect.width) : window.innerWidth;
  const viewportH = appRect && appRect.height > 0 ? Math.round(appRect.height) : window.innerHeight;
  const landscapePhone = isLandscapePhone(window.innerWidth, window.innerHeight);
  const panelOff = (root as Partial<Element>).classList?.contains('story-panel-off') === true;
  const noStoryCard = landscapePhone || panelOff;
  const topSelectors = landscapePhone ? HUD_TOP_CHROME_LANDSCAPE_SELECTORS : HUD_TOP_CHROME_SELECTORS;
  let topInset = 0;
  for (const sel of topSelectors) {
    root.querySelectorAll(sel).forEach((el) => {
      if (!isHudElementVisible(el, honorOpacity)) return;
      topInset = Math.max(topInset, Math.ceil(el.getBoundingClientRect().bottom));
    });
  }
  let bottomInset = noStoryCard ? 24 : 0;
  if (!noStoryCard) {
    root.querySelectorAll('.story-card').forEach((el) => {
      if (!isHudElementVisible(el, honorOpacity)) return;
      bottomInset = Math.max(bottomInset, Math.ceil(viewportH - el.getBoundingClientRect().top));
    });
  }
  const obstacles: HudRect[] = [];
  let voicePanel: HudRect | undefined;
  const obstacleSelectors = landscapePhone
    ? HUD_OBSTACLE_LANDSCAPE_SELECTORS
    : panelOff
      ? HUD_OBSTACLE_PANEL_OFF_SELECTORS
      : HUD_OBSTACLE_SELECTORS;
  for (const sel of [...obstacleSelectors, '#kame-challenge-coin']) {
    root.querySelectorAll(sel).forEach((el) => {
      if (!isHudElementVisible(el, honorOpacity)) return;
      const r = el.getBoundingClientRect();
      const rect = { x: Math.floor(r.left), y: Math.floor(r.top), w: Math.ceil(r.width), h: Math.ceil(r.height) };
      obstacles.push(rect);
      if (el.id === 'voice-qa-panel') voicePanel = rect;
    });
  }
  return { topInset, bottomInset, obstacles, ...(voicePanel && { voicePanel }), viewportW, viewportH };
}

/** HUD fade transitions run 320 ms; re-measure exactly once they have settled. */
const HUD_SETTLE_MS = 420;

/**
 * Keeps the renderer's `HudLayout` in sync with the live HUD: re-measures (coalesced to one
 * animation frame) on HUD element resizes, `#app` state-class changes and the end of HUD
 * fade transitions. Idempotent: identical measurements are not re-pushed, and `connect()`
 * is a no-op when already connected.
 */
export class HudLayoutObserver {
  private resizeObserver: ResizeObserver | null = null;
  private mutationObserver: MutationObserver | null = null;
  private rafId = 0;
  private settleTimer = 0;
  private strictPending = false;
  private last: HudLayout | null = null;
  private readonly onTransitionEnd = (e: TransitionEvent): void => {
    if (e.propertyName === 'opacity' || e.propertyName === 'transform') this.schedule(false);
  };
  private readonly onResize = (): void => this.schedule(false);

  constructor(
    private readonly root: HTMLElement,
    private readonly apply: (layout: HudLayout) => void
  ) {}

  public connect(): void {
    if (this.resizeObserver) return;
    this.resizeObserver = new ResizeObserver(() => this.schedule(false));
    this.resizeObserver.observe(this.root);
    for (const sel of ['.story-card', '.top-bar', '#mobile-telemetry-bar', '.hud-left', '.hud-right', '.story-dock', '#fact-popup', '#btn-story-archive', '#chapter-circle', '#voice-qa-panel', '#kame-challenge-coin']) {
      this.root.querySelectorAll(sel).forEach((el) => this.resizeObserver!.observe(el));
    }
    // State classes (cinema-mode, gemini-open, is-rare-episode, is-onboarding, story-panel-off) move/fade HUD chrome:
    // measure strictly now, then again once the fade has settled.
    this.mutationObserver = new MutationObserver(() => this.schedule(true));
    this.mutationObserver.observe(this.root, { attributes: true, attributeFilter: ['class'] });
    for (const sel of ['#fact-popup', '#chapter-toast', '#voice-qa-panel']) {
      const el = this.root.querySelector(sel);
      if (el) {
        this.mutationObserver.observe(el, { attributes: true, attributeFilter: ['class'] });
      }
    }
    this.root.addEventListener('transitionend', this.onTransitionEnd);
    window.addEventListener('resize', this.onResize);
    this.schedule(false);
  }

  public disconnect(): void {
    this.resizeObserver?.disconnect();
    this.mutationObserver?.disconnect();
    this.resizeObserver = null;
    this.mutationObserver = null;
    this.root.removeEventListener('transitionend', this.onTransitionEnd);
    window.removeEventListener('resize', this.onResize);
    if (this.rafId) cancelAnimationFrame(this.rafId);
    if (this.settleTimer) window.clearTimeout(this.settleTimer);
    this.rafId = 0;
    this.settleTimer = 0;
  }

  /** Coalesces measurement into the next frame; `strict` ignores opacity for that measurement. */
  public schedule(strict: boolean): void {
    this.strictPending = this.strictPending || strict;
    if (strict) {
      // HUD fades run 320 ms; settle to an exact (opacity-aware) measurement afterwards even if
      // no `transitionend` fires (e.g. a pure layout change), so stale obstacles never linger.
      if (this.settleTimer) window.clearTimeout(this.settleTimer);
      this.settleTimer = window.setTimeout(() => {
        this.settleTimer = 0;
        this.schedule(false);
      }, HUD_SETTLE_MS);
    }
    if (this.rafId) return;
    this.rafId = requestAnimationFrame(() => {
      this.rafId = 0;
      const strictNow = this.strictPending;
      this.strictPending = false;
      const next = measureHudLayout(this.root, !strictNow);
      if (strictNow || this.settleTimer !== 0) {
        // Keep the stricter union while a fade or panel shrink/expand transition is in flight: never relax mid-transition.
        this.push(this.last ? mergeStrict(this.last, next) : next);
        return;
      }
      this.push(next);
    });
  }

  private push(next: HudLayout): void {
    if (hudLayoutsEqual(this.last, next)) return;
    this.last = next;
    this.apply(next);
  }
}

/** Union of two layouts measured at the same viewport (the stricter of each inset, all obstacles). */
function mergeStrict(a: HudLayout, b: HudLayout): HudLayout {
  if (a.viewportW !== b.viewportW || a.viewportH !== b.viewportH) return b;
  const seen = new Set<string>();
  const obstacles = [...a.obstacles, ...b.obstacles].filter((r) => {
    const k = `${r.x},${r.y},${r.w},${r.h}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  return {
    topInset: Math.max(a.topInset, b.topInset),
    bottomInset: Math.max(a.bottomInset, b.bottomInset),
    obstacles,
    viewportW: b.viewportW,
    viewportH: b.viewportH,
  };
}
