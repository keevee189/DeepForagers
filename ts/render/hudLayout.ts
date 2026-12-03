/**
 * Live HUD clearance contract for on-canvas Tier 1–3 pills
 * (`rules/standards/canvas-callouts-spec.md` §2, fix spec `plans/fixed/pill-clamp-hud-clearance`).
 *
 * The HTML HUD floats over the full-viewport canvas. The UI layer measures the visible HUD
 * elements (see `measureHudLayout()` in `ts/ui/controllers.ts`) and hands the renderer a plain
 * `HudLayout`; pill layout stays a pure, DOM-free function of `(pills, viewport, opts)`.
 */

export interface HudRect {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

export interface HudLayout {
  /** Lowest bottom edge of full-width top chrome (`.top-bar`, `#mobile-telemetry-bar`, `.zone-pill`). */
  readonly topInset: number;
  /** Distance from the viewport bottom to the top edge of `.story-card` (0 when hidden). */
  readonly bottomInset: number;
  /** Partial-height obstacles: `.hud-left` / `.hud-right` cards, `.gemini-fab`. */
  readonly obstacles: ReadonlyArray<HudRect>;
  /** Viewport size the rects were measured at; ignored when it differs from the canvas. */
  readonly viewportW: number;
  readonly viewportH: number;
}

/** Worst-case top chrome (mobile telemetry bar bottom edge, measured 2026-12-03). */
export const HUD_FALLBACK_TOP_INSET = 104;
/** Clearance kept between any pill box and any HUD element. */
export const HUD_PILL_PAD = 8;
/** Canonical Tier 1 pill height. */
export const XRAY_PILL_HEIGHT = 18;

/** Worst-case Story card height from the viewport bottom when no live layout is available. */
export function hudFallbackBottomInset(viewportWidth: number): number {
  return viewportWidth > 768 ? 190 : 380;
}

/** Returns `hud` only when it was measured for this exact viewport; otherwise `null` (use fallback). */
export function usableHudLayout(
  hud: HudLayout | null | undefined,
  viewportWidth: number,
  viewportHeight: number
): HudLayout | null {
  if (!hud) return null;
  if (Math.abs(hud.viewportW - viewportWidth) > 0.5 || Math.abs(hud.viewportH - viewportHeight) > 0.5) {
    return null;
  }
  return hud;
}

/** Structural equality used to avoid re-pushing an identical measurement. */
export function hudLayoutsEqual(a: HudLayout | null, b: HudLayout | null): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  if (
    a.topInset !== b.topInset ||
    a.bottomInset !== b.bottomInset ||
    a.viewportW !== b.viewportW ||
    a.viewportH !== b.viewportH ||
    a.obstacles.length !== b.obstacles.length
  ) {
    return false;
  }
  return a.obstacles.every((r, i) => {
    const o = b.obstacles[i]!;
    return r.x === o.x && r.y === o.y && r.w === o.w && r.h === o.h;
  });
}

export interface XrayOrganPillInput {
  readonly organ: { readonly x: number; readonly y: number };
  readonly slot: { readonly x: number; readonly y: number };
  readonly text: string;
  readonly color: string;
}

export interface XrayOrganPillLayoutOpts {
  /** Live HUD exclusions. Omitted/`null`/size-mismatched → worst-case fallback insets. */
  readonly hud?: HudLayout | null;
  /** Episode-drawn Tier 4 canvas cards (rect exclusions instead of a full-height strip). */
  readonly exclusions?: ReadonlyArray<HudRect>;
  /** Clearance around every obstacle and band edge (default `HUD_PILL_PAD`). */
  readonly pad?: number;
  readonly leftMargin?: number;
  /** Legacy full-height right strip; prefer `exclusions`. Default 10. */
  readonly rightMargin?: number;
  readonly minVerticalGap?: number;
}

export interface XrayOrganPillPlaced {
  readonly organ: { readonly x: number; readonly y: number };
  readonly lx: number;
  readonly ly: number;
  readonly bw: number;
  readonly bh: number;
  readonly text: string;
  readonly color: string;
}

interface MutablePill {
  organ: { readonly x: number; readonly y: number };
  lx: number;
  ly: number;
  bw: number;
  bh: number;
  text: string;
  color: string;
}

/** True when the pill box (centre `lx, ly`) intersects rect `o` grown by `pad`. */
export function pillHitsRect(lx: number, ly: number, bw: number, bh: number, o: HudRect, pad: number): boolean {
  return (
    lx + bw / 2 > o.x - pad &&
    lx - bw / 2 < o.x + o.w + pad &&
    ly + bh / 2 > o.y - pad &&
    ly - bh / 2 < o.y + o.h + pad
  );
}

/**
 * Pure deterministic layout for X-Ray organ callout pills:
 * 1. clamps every pill box inside the vertical band between the top chrome and the Story card,
 *    and inside the horizontal margins;
 * 2. pushes pills out of partial-height HUD cards and Tier 4 canvas cards (shortest in-band move);
 * 3. runs a pairwise vertical relaxation (≥ `minVerticalGap`) re-applying 1–2 after every pass.
 * When the vertical band collapses (very short viewports) no pills are returned: pills are never
 * drawn under HUD chrome.
 */
export function layoutXrayOrganPills(
  pills: ReadonlyArray<XrayOrganPillInput & { readonly bw: number }>,
  viewportWidth: number,
  viewportHeight: number,
  opts: XrayOrganPillLayoutOpts = {}
): XrayOrganPillPlaced[] {
  const hud = usableHudLayout(opts.hud, viewportWidth, viewportHeight);
  const pad = opts.pad ?? HUD_PILL_PAD;
  const leftMargin = opts.leftMargin ?? 10;
  const rightMargin = opts.rightMargin ?? 10;
  const minGapY = opts.minVerticalGap ?? 22;
  const bh = XRAY_PILL_HEIGHT;
  const topInset = hud ? hud.topInset : HUD_FALLBACK_TOP_INSET;
  const bottomInset = hud ? hud.bottomInset : hudFallbackBottomInset(viewportWidth);
  const minY = topInset + pad + bh / 2;
  const maxY = viewportHeight - bottomInset - pad - bh / 2;
  if (pills.length === 0 || maxY < minY) return [];

  const obstacles: HudRect[] = [...(hud ? hud.obstacles : []), ...(opts.exclusions ?? [])];
  const clampX = (p: MutablePill, x: number): number => {
    const minX = leftMargin + p.bw / 2;
    const maxX = Math.max(minX, viewportWidth - rightMargin - p.bw / 2);
    return Math.max(minX, Math.min(maxX, x));
  };
  const clampY = (y: number): number => Math.max(minY, Math.min(maxY, y));
  const inBandX = (p: MutablePill, x: number): boolean => Math.abs(clampX(p, x) - x) < 0.01;
  const inBandY = (y: number): boolean => y >= minY - 0.01 && y <= maxY + 0.01;
  const hitsAny = (p: MutablePill, x: number, y: number): boolean =>
    obstacles.some((o) => pillHitsRect(x, y, p.bw, p.bh, o, pad));

  const resolveObstacles = (p: MutablePill): void => {
    for (let pass = 0; pass < 4; pass++) {
      const o = obstacles.find((r) => pillHitsRect(p.lx, p.ly, p.bw, p.bh, r, pad));
      if (!o) return;
      // Candidate moves in deterministic tie-break order: below, above, left, right.
      const candidates = [
        { x: p.lx, y: o.y + o.h + pad + p.bh / 2 },
        { x: p.lx, y: o.y - pad - p.bh / 2 },
        { x: o.x - pad - p.bw / 2, y: p.ly },
        { x: o.x + o.w + pad + p.bw / 2, y: p.ly },
      ].filter((c) => inBandX(p, c.x) && inBandY(c.y));
      if (candidates.length === 0) return;
      const dist = (c: { x: number; y: number }): number => Math.abs(c.x - p.lx) + Math.abs(c.y - p.ly);
      const clear = candidates.filter((c) => !hitsAny(p, c.x, c.y));
      const pool = clear.length > 0 ? clear : candidates;
      let best = pool[0]!;
      for (const c of pool) {
        if (dist(c) < dist(best) - 1e-9) best = c;
      }
      p.lx = best.x;
      p.ly = best.y;
    }
  };

  const placed: MutablePill[] = pills.map((p) => {
    const m: MutablePill = { organ: p.organ, lx: 0, ly: 0, bw: p.bw, bh, text: p.text, color: p.color };
    m.lx = clampX(m, p.slot.x);
    m.ly = clampY(p.slot.y);
    resolveObstacles(m);
    return m;
  });

  // Pairwise vertical relaxation for pills whose horizontal spans overlap. When one pill is pinned
  // against a band edge (e.g. a tall mobile Story card), its partner takes the whole push.
  for (let iter = 0; iter < 48; iter++) {
    let moved = false;
    for (let i = 0; i < placed.length; i++) {
      for (let j = i + 1; j < placed.length; j++) {
        const a = placed[i]!;
        const b = placed[j]!;
        const overlapX = Math.abs(a.lx - b.lx) < (a.bw + b.bw) * 0.5 + 6;
        if (!overlapX) continue;
        const dy = b.ly - a.ly;
        if (Math.abs(dy) < minGapY) {
          const total = (minGapY - Math.abs(dy)) * 1.04;
          const sign = dy >= 0 ? 1 : -1;
          const aNext = clampY(a.ly - sign * total * 0.5);
          const aMoved = Math.abs(aNext - a.ly);
          const bNext = clampY(b.ly + sign * (total - aMoved));
          const bMoved = Math.abs(bNext - b.ly);
          a.ly = clampY(aNext - sign * Math.max(0, total - aMoved - bMoved));
          b.ly = bNext;
          moved = true;
        }
      }
    }
    if (obstacles.length > 0) {
      for (const p of placed) resolveObstacles(p);
    }
    if (!moved) break;
  }

  return placed;
}
