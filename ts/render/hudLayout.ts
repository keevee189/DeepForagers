import { segmentCrossesRect } from './sceneLabels.js';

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
  /** Partial-height obstacles: `.hud-left` / `.hud-right` cards, `.story-card`. */
  readonly obstacles: ReadonlyArray<HudRect>;
  /** The open conversation panel, which is also one of the `obstacles`. */
  readonly voicePanel?: HudRect;
  /** Viewport size the rects were measured at; ignored when it differs from the canvas. */
  readonly viewportW: number;
  readonly viewportH: number;
}

/** Worst-case top chrome (mobile telemetry bar bottom edge, measured 2026-12-03). */
export const HUD_FALLBACK_TOP_INSET = 104;
/** Clearance kept between any pill box and any HUD element. */
export const HUD_PILL_PAD = 8;
/** Canonical desktop Tier 1 pill height. */
export const XRAY_PILL_HEIGHT = 22;

export interface XrayPillMetrics {
  readonly font: string;
  readonly height: number;
  readonly radius: number;
  readonly padX: number;
  readonly baselineOffset: number;
  readonly minVerticalGap: number;
}

const MOBILE_XRAY_PILL_METRICS: XrayPillMetrics = Object.freeze({
  font: '700 11.5px Nunito, sans-serif',
  height: 20,
  radius: 10,
  padX: 12,
  baselineOffset: 3.8,
  minVerticalGap: 24,
});

const DESKTOP_XRAY_PILL_METRICS: XrayPillMetrics = Object.freeze({
  font: '700 12px Nunito, sans-serif',
  height: XRAY_PILL_HEIGHT,
  radius: 11,
  padX: 14,
  baselineOffset: 4,
  minVerticalGap: 26,
});

/**
 * Responsive Tier 1 X-Ray pill metrics: crisp 12px pills on desktop/tablet (`W > 640`),
 * slightly more compact 11.5px pills on narrow mobile viewports (`W ≤ 640`).
 */
export function xrayPillMetrics(viewportWidth: number, viewportHeight?: number): XrayPillMetrics {
  return isCompactCanvas(viewportWidth, viewportHeight) ? MOBILE_XRAY_PILL_METRICS : DESKTOP_XRAY_PILL_METRICS;
}

/** Widest viewport that gets the compact (phone) canvas layout: smaller pills, compact Tier 4 cards. */
export const COMPACT_CANVAS_MAX_WIDTH = 640;

/** Tallest landscape viewport treated as a phone (matches CSS `(orientation: landscape) and (max-height: 500px)`). */
export const LANDSCAPE_PHONE_MAX_HEIGHT = 500;

/** True on landscape phones (`W > H` and `H <= 500`), matching the CSS landscape-phone breakpoint. */
export function isLandscapePhone(viewportWidth: number, viewportHeight?: number): boolean {
  return (
    viewportHeight !== undefined &&
    viewportHeight > 0 &&
    viewportWidth > viewportHeight &&
    viewportHeight <= LANDSCAPE_PHONE_MAX_HEIGHT
  );
}

/**
 * Vertically centers a right-side Tier 4 canvas card between the landscape-phone top bar (~52 px)
 * and the bottom-right Kame button (44 px, 16 px from the edge) with 22 px of air, preventing overlap with either.
 */
export function landscapePhoneRightCardY(viewportHeight: number, cardHeight: number): number {
  const safeTop = 52;
  const safeBottom = Math.max(safeTop + cardHeight, viewportHeight - 82);
  return Math.max(safeTop, Math.round((safeTop + safeBottom - cardHeight) / 2));
}

/** Sideways phones too short for a tall side card above Kame: it leaves out its last line. */
export function isShortSideCard(viewportWidth: number, viewportHeight: number): boolean {
  return isLandscapePhone(viewportWidth, viewportHeight) && viewportHeight < 344;
}

/** Opacity of a story's side card: a sideways phone shows it only with X-Ray on, every other screen always. */
export function sideCardAlpha(xrayAlpha: number, viewportWidth: number, viewportHeight: number): number {
  return isLandscapePhone(viewportWidth, viewportHeight) ? Math.max(0, Math.min(1, xrayAlpha)) : 1;
}

/** True on phone viewports (`W ≤ 640` or landscape phone), the one cut-off shared by compact canvas layouts. */
export function isCompactCanvas(viewportWidth: number, viewportHeight?: number): boolean {
  return viewportWidth <= COMPACT_CANVAS_MAX_WIDTH || isLandscapePhone(viewportWidth, viewportHeight);
}

/**
 * Worst-case Story card height from the viewport bottom when no live layout is available.
 * Landscape phones hide the story card and keep only the slim progress rail (~24 px).
 * Its `768` cut-off is about Story card height (tablet portrait also stacks the dock), not
 * canvas text size, so it intentionally differs from `isCompactCanvas()`.
 */
export function hudFallbackBottomInset(viewportWidth: number, viewportHeight?: number): number {
  if (isLandscapePhone(viewportWidth, viewportHeight)) return 24;
  return viewportWidth > 768 ? 190 : 380;
}

/**
 * Cuttlefish stage: shift (px) of the whole reef scene, used by the drawing, the taps and the spotlights.
 * Never positive: the scene moves down (negative) until only a thin strip of seabed is left at the bottom,
 * just enough to clear the Story Panel. Fixed per screen size, so nothing moves between chapters.
 */
export function cuttlefishStageLift(viewportWidth: number, viewportHeight: number): number {
  const panelRoom = viewportHeight <= 500 ? 32 : viewportWidth > COMPACT_CANVAS_MAX_WIDTH ? 162 : 128;
  // The crab rests at 0.785 of the height: 0.215 of it lies below, 10 px more for its legs.
  return -Math.max(0, Math.round(viewportHeight * 0.215 - panelRoom - 10));
}

/**
 * Height of the strip below the floor line in stories that stand on the seabed: thin, but always enough for the
 * Story Panel.
 */
export function lowFloorStripPx(viewportWidth: number, viewportHeight: number): number {
  if (viewportHeight <= LANDSCAPE_PHONE_MAX_HEIGHT) return Math.round(viewportHeight * 0.12);
  if (viewportWidth > COMPACT_CANVAS_MAX_WIDTH) return 150;
  return Math.round(Math.max(104, viewportHeight * 0.125));
}

/**
 * The strip for animals that lie or stand on the seabed itself (Ray, Shrimp): the Story Panel plus 15 % of the height,
 * so that legs, clubs, labels and signs have room below the animal. The Shrimp has it on every screen (`everyScreen`),
 * the Ray on upright phones only; elsewhere it is `lowFloorStripPx()`. Sideways phones have a slim bar for a panel.
 */
export function seabedAnimalStripPx(viewportWidth: number, viewportHeight: number, everyScreen = false): number {
  const upright = isUprightPhone(viewportWidth, viewportHeight);
  if (!upright && !everyScreen) return lowFloorStripPx(viewportWidth, viewportHeight);
  const panelPx = upright ? 104 : viewportHeight <= LANDSCAPE_PHONE_MAX_HEIGHT ? 24 : 150;
  return Math.round(panelPx + viewportHeight * 0.15);
}

const LOW_FLOOR_EPISODES: ReadonlySet<string> = new Set(['electric_ray_battery', 'mantis_shrimp_strike', 'whalefall', 'hydrothermal', 'brinicle']);

/** The stories whose seabed stands on `lowFloorStripPx()`. */
export function isLowFloorEpisode(key: string | null | undefined): boolean {
  return key != null && LOW_FLOOR_EPISODES.has(key);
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

export interface ReplayPillBounds {
  readonly x: number;
  readonly w: number;
  readonly h: number;
}

/**
 * Top Y for a bottom-center Mode / Playback Sign pill: ~100 px above bottom, lifting above any open Story Panel
 * and above any bottom-half HUD obstacle (such as `#chapter-circle` or Kame) that its horizontal span overlaps.
 */
export function replayPillTopY(
  hud: HudLayout | null | undefined,
  viewportWidth: number,
  viewportHeight: number,
  pill?: ReplayPillBounds
): number {
  const live = usableHudLayout(hud, viewportWidth, viewportHeight);
  const topInset = live ? live.topInset : HUD_FALLBACK_TOP_INSET;
  const botInset = live ? live.bottomInset : 0;
  let targetTop = Math.min(viewportHeight - botInset - 36, viewportHeight - 114);
  if (live && live.obstacles.length > 0) {
    const pillH = pill?.h ?? 28;
    const defaultW = Math.min(viewportWidth - 24, 240);
    const minX = pill ? pill.x : (viewportWidth - defaultW) * 0.5;
    const maxX = pill ? pill.x + pill.w : minX + defaultW;
    for (let pass = 0; pass < 4; pass++) {
      let lifted = false;
      for (const o of live.obstacles) {
        if (o.y + o.h <= viewportHeight * 0.5) continue;
        const overlapsX = maxX > o.x - HUD_PILL_PAD && minX < o.x + o.w + HUD_PILL_PAD;
        const overlapsY = targetTop + pillH > o.y - HUD_PILL_PAD && targetTop < o.y + o.h + HUD_PILL_PAD;
        if (overlapsX && overlapsY) {
          const nextTop = o.y - pillH - HUD_PILL_PAD;
          if (nextTop < targetTop) {
            targetTop = nextTop;
            lifted = true;
          }
        }
      }
      if (!lifted) break;
    }
  }
  return Math.max(topInset + HUD_PILL_PAD, targetTop);
}

/** Centre Y for a Tier 3 badge shown during a replay: stacked cleanly above the replay pill. */
export function replayBadgeY(
  hud: HudLayout | null | undefined,
  viewportWidth: number,
  viewportHeight: number,
  pill?: ReplayPillBounds
): number {
  const live = usableHudLayout(hud, viewportWidth, viewportHeight);
  const topInset = live ? live.topInset : HUD_FALLBACK_TOP_INSET;
  return Math.max(topInset + HUD_PILL_PAD, replayPillTopY(hud, viewportWidth, viewportHeight, pill) - 32);
}

/**
 * Line of the orca story's "10 m" scale bar: above the Story Panel, whose card is taller on wide screens.
 */
export function aerialScaleBarY(hud: HudLayout | null | undefined, viewportWidth: number, viewportHeight: number): number {
  const live = usableHudLayout(hud, viewportWidth, viewportHeight);
  return viewportHeight - Math.max(144, (live ? live.bottomInset : 0) + 12);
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
  readonly id?: string;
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

/**
 * Full-width waterline band at the animated surface line: keeps X-Ray pills clear of the
 * wave crest when the hero is near the surface (fix spec `plans/fixes/micro/bluefin-waterline-pill-clearance`).
 * Returns `null` when there is no surface line in frame.
 */
export function waterlineBandRect(
  viewportWidth: number,
  surfaceY: number | null | undefined
): HudRect | null {
  if (surfaceY == null || !isFinite(surfaceY)) return null;
  return { x: 0, y: surfaceY - 16, w: viewportWidth, h: 32 };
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
 * 3. runs a pairwise vertical relaxation (≥ `minVerticalGap`) re-applying 1–2 after every pass;
 * 4. moves a pill to the nearest free spot, sideways included, when two still overlap;
 * 5. on landscape phones, leaves out a pill that the open conversation panel parted from its organ.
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
  const metrics = xrayPillMetrics(viewportWidth, viewportHeight);
  const pad = opts.pad ?? HUD_PILL_PAD;
  const leftMargin = opts.leftMargin ?? 10;
  const rightMargin = opts.rightMargin ?? 10;
  const minGapY = opts.minVerticalGap ?? metrics.minVerticalGap;
  const bh = metrics.height;
  const topInset = hud ? hud.topInset : HUD_FALLBACK_TOP_INSET;
  const bottomInset = hud ? hud.bottomInset : hudFallbackBottomInset(viewportWidth, viewportHeight);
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
  separateStackedPills(placed, { minGapY, hitsAny, inBandX, inBandY });

  const panel = isLandscapePhone(viewportWidth, viewportHeight) ? hud?.voicePanel : undefined;
  return panel ? placed.filter((p) => !isAcrossPanel(p, panel)) : placed;
}

/** True when the leader segment crosses the voice panel horizontally AND vertically (fixes F5). */
function isAcrossPanel(p: MutablePill, panel: HudRect): boolean {
  return segmentCrossesRect(p.organ.x, p.organ.y, p.lx, p.ly, panel);
}

/** Horizontal gap kept between two pills that sit side by side. */
const PILL_SIDE_GAP = 6;

/**
 * Last resort for pills the vertical relaxation left on top of each other (no room to stack, e.g. one free
 * row between the top bar and a Tier 4 card on a landscape phone): the earlier pill moves to the nearest free
 * spot, sideways included (the later one when the earlier has none). Does nothing when no two pill boxes overlap.
 */
function separateStackedPills(
  placed: MutablePill[],
  band: {
    readonly minGapY: number;
    readonly hitsAny: (p: MutablePill, x: number, y: number) => boolean;
    readonly inBandX: (p: MutablePill, x: number) => boolean;
    readonly inBandY: (y: number) => boolean;
  }
): void {
  const crowds = (p: MutablePill, x: number, y: number, o: MutablePill): boolean =>
    Math.abs(x - o.lx) < (p.bw + o.bw) / 2 + PILL_SIDE_GAP - 0.01 && Math.abs(y - o.ly) < band.minGapY - 0.01;
  const nearestFreeSpot = (p: MutablePill): { x: number; y: number; d: number } | null => {
    const others = placed.filter((o) => o !== p);
    const ys = [p.ly, ...others.flatMap((o) => [o.ly, o.ly - band.minGapY, o.ly + band.minGapY])];
    let best: { x: number; y: number; d: number } | null = null;
    for (const y of ys) {
      if (!band.inBandY(y)) continue;
      const xs = [p.lx];
      for (const o of others) {
        const reach = (p.bw + o.bw) / 2 + PILL_SIDE_GAP;
        xs.push(o.lx - reach, o.lx + reach);
      }
      for (const x of xs) {
        const d = Math.abs(x - p.lx) + Math.abs(y - p.ly);
        if (d >= (best?.d ?? Infinity) - 1e-9 || !band.inBandX(p, x)) continue;
        if (band.hitsAny(p, x, y) || others.some((o) => crowds(p, x, y, o))) continue;
        best = { x, y, d };
      }
    }
    return best;
  };
  for (let i = 0; i < placed.length; i++) {
    for (let j = i + 1; j < placed.length; j++) {
      const a = placed[i]!;
      const b = placed[j]!;
      if (Math.abs(a.lx - b.lx) >= (a.bw + b.bw) / 2 || Math.abs(a.ly - b.ly) >= a.bh) continue;
      // Always try the earlier pill first: picking the shorter move made two labels swap places as the animal bobbed.
      const pill = nearestFreeSpot(a) ? a : b;
      const spot = nearestFreeSpot(pill);
      if (!spot) continue;
      pill.lx = spot.x;
      pill.ly = spot.y;
    }
  }
}

export interface SpotlightBadgeInput {
  readonly anchorX: number;
  readonly anchorY: number;
  readonly radius: number;
  readonly badgeW: number;
  readonly badgeH?: number;
  readonly viewportWidth: number;
  readonly viewportHeight: number;
  readonly hud?: HudLayout | null;
  readonly exclusions?: ReadonlyArray<HudRect>;
}

export interface SpotlightBadgePlaced {
  readonly startX: number;
  readonly startY: number;
  readonly elbowX: number;
  readonly elbowY: number;
  readonly badgeCx: number;
  readonly badgeCy: number;
  readonly badgeEdgeX: number;
  readonly rect: HudRect;
  /** False when no free spot exists: the badge and its leader are then left out. */
  readonly fits: boolean;
}

/**
 * The centre nearest `wantX, wantY` (inside `bounds`) where a `w`×`h` pill is clear of every obstacle, or
 * `null` when there is none. The slightly smaller pad keeps a pill that only touches the gap from counting
 * as a hit through rounding.
 */
function nearestFreeSpot(
  wantX: number,
  wantY: number,
  w: number,
  h: number,
  obstacles: ReadonlyArray<HudRect>,
  bounds: { readonly minX: number; readonly maxX: number; readonly minY: number; readonly maxY: number }
): { x: number; y: number } | null {
  const { minX, maxX, minY, maxY } = bounds;
  const reachX = w * 0.5 + HUD_PILL_PAD;
  const reachY = h * 0.5 + HUD_PILL_PAD;
  const xs = [wantX, minX, maxX, ...obstacles.flatMap((r) => [r.x - reachX, r.x + r.w + reachX])]
    .filter((x) => x >= minX - 0.01 && x <= maxX + 0.01);
  const ys = [wantY, minY, maxY, ...obstacles.flatMap((r) => [r.y - reachY, r.y + r.h + reachY])]
    .filter((y) => y >= minY - 0.01 && y <= maxY + 0.01);
  let best: { x: number; y: number } | null = null;
  let bestDist = Infinity;
  for (const x of xs) {
    for (const y of ys) {
      const d = Math.abs(x - wantX) + Math.abs(y - wantY);
      if (d >= bestDist || obstacles.some((r) => pillHitsRect(x, y, w, h, r, HUD_PILL_PAD - 0.01))) continue;
      bestDist = d;
      best = { x, y };
    }
  }
  return best;
}

/**
 * Pure deterministic placement for a phenomenon spotlight's corner badge & 45-deg leader.
 * Picks the quadrant with lowest HUD/exclusion overlap penalty and resolves any remaining
 * intersection within the safe viewport band.
 */
export function placeSpotlightBadge(input: SpotlightBadgeInput): SpotlightBadgePlaced {
  const {
    anchorX,
    anchorY,
    radius,
    badgeW,
    badgeH = 24,
    viewportWidth,
    viewportHeight,
    exclusions = [],
  } = input;
  const hud = usableHudLayout(input.hud, viewportWidth, viewportHeight);
  const landscapePhone = isLandscapePhone(viewportWidth, viewportHeight);
  const leftSafe = viewportWidth >= 768 && !landscapePhone ? 276 : 14;
  const rightSafe = viewportWidth - 14;
  const topInset = hud ? hud.topInset : HUD_FALLBACK_TOP_INSET;
  const bottomInset = hud ? hud.bottomInset : hudFallbackBottomInset(viewportWidth, viewportHeight);
  const topSafe = landscapePhone ? Math.max(52, topInset + 14) : Math.max(94, topInset + 14);
  const botSafe = landscapePhone
    ? viewportHeight - bottomInset - 14
    : Math.min(viewportHeight - 154, viewportHeight - bottomInset - 14);
  const diagDist = radius + 24;
  const cos45 = Math.SQRT1_2;
  const pad = HUD_PILL_PAD;
  const obstacles: HudRect[] = [...(hud ? hud.obstacles : []), ...exclusions];

  const minCx = Math.min(rightSafe - badgeW * 0.5, leftSafe + badgeW * 0.5);
  const maxCx = Math.max(minCx, rightSafe - badgeW * 0.5);
  const minCy = Math.min(botSafe - badgeH * 0.5, topSafe + badgeH * 0.5);
  const maxCy = Math.max(minCy, botSafe - badgeH * 0.5);
  const clampCx = (x: number): number => Math.max(minCx, Math.min(maxCx, x));
  const clampCy = (y: number): number => Math.max(minCy, Math.min(maxCy, y));

  const quadrants: ReadonlyArray<readonly [number, number]> = [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ];
  let bestDir: readonly [number, number] = quadrants[0]!;
  let bestPenalty = Infinity;
  for (const q of quadrants) {
    const endX = anchorX + q[0] * diagDist * cos45;
    const endY = anchorY + q[1] * diagDist * cos45;
    const rawCx = endX + q[0] * (badgeW * 0.5 + 4);
    const rawCy = endY;
    const cx = clampCx(rawCx);
    const cy = clampCy(rawCy);
    const overL = Math.max(0, leftSafe + badgeW * 0.5 - rawCx);
    const overR = Math.max(0, rawCx - (rightSafe - badgeW * 0.5));
    const overT = Math.max(0, topSafe + badgeH * 0.5 - rawCy);
    const overB = Math.max(0, rawCy - (botSafe - badgeH * 0.5));
    let penalty = overL + overR + overT + overB;
    for (const r of obstacles) {
      const ox = Math.min(cx + badgeW * 0.5, r.x + r.w + pad) - Math.max(cx - badgeW * 0.5, r.x - pad);
      const oy = Math.min(cy + badgeH * 0.5, r.y + r.h + pad) - Math.max(cy - badgeH * 0.5, r.y - pad);
      if (ox > 0 && oy > 0) penalty += ox + oy + 400;
    }
    if (penalty < bestPenalty) {
      bestPenalty = penalty;
      bestDir = q;
    }
  }

  const startX = anchorX + bestDir[0] * radius * cos45;
  const startY = anchorY + bestDir[1] * radius * cos45;
  const elbowX = anchorX + bestDir[0] * diagDist * cos45;
  const elbowY = anchorY + bestDir[1] * diagDist * cos45;
  let badgeCx = clampCx(elbowX + bestDir[0] * (badgeW * 0.5 + 4));
  let badgeCy = clampCy(elbowY);

  const hitsAny = (cx: number, cy: number): boolean =>
    obstacles.some((r) => pillHitsRect(cx, cy, badgeW, badgeH, r, pad));
  for (let pass = 0; pass < 4; pass++) {
    const r = obstacles.find((o) => pillHitsRect(badgeCx, badgeCy, badgeW, badgeH, o, pad));
    if (!r) break;
    const candidates = [
      { x: r.x - badgeW * 0.5 - pad, y: badgeCy },
      { x: r.x + r.w + badgeW * 0.5 + pad, y: badgeCy },
      { x: badgeCx, y: r.y + r.h + badgeH * 0.5 + pad },
      { x: badgeCx, y: r.y - badgeH * 0.5 - pad },
    ].filter((c) => c.x >= minCx - 0.01 && c.x <= maxCx + 0.01 && c.y >= minCy - 0.01 && c.y <= maxCy + 0.01);
    if (candidates.length === 0) break;
    const clear = candidates.filter((c) => !hitsAny(c.x, c.y));
    const pool = clear.length > 0 ? clear : candidates;
    let best = pool[0]!;
    let bestDist = Math.abs(best.x - badgeCx) + Math.abs(best.y - badgeCy);
    for (const c of pool) {
      const d = Math.abs(c.x - badgeCx) + Math.abs(c.y - badgeCy);
      if (d < bestDist - 1e-9) {
        bestDist = d;
        best = c;
      }
    }
    badgeCx = clampCx(best.x);
    badgeCy = clampCy(best.y);
  }

  // The pushes leave one box at a time and can end on another: then take the free spot nearest the wanted one.
  // The slightly smaller pad keeps a badge that only touches the gap from counting as a hit through rounding.
  const isFree = (cx: number, cy: number): boolean =>
    !obstacles.some((r) => pillHitsRect(cx, cy, badgeW, badgeH, r, pad - 0.01));
  let fits = isFree(badgeCx, badgeCy);
  if (!fits) {
    const wantX = clampCx(elbowX + bestDir[0] * (badgeW * 0.5 + 4));
    const wantY = clampCy(elbowY);
    const spot = nearestFreeSpot(wantX, wantY, badgeW, badgeH, obstacles, {
      minX: minCx,
      maxX: maxCx,
      minY: minCy,
      maxY: maxCy,
    });
    if (spot) {
      badgeCx = spot.x;
      badgeCy = spot.y;
      fits = true;
    }
  }

  const badgeEdgeX = badgeCx - bestDir[0] * (badgeW * 0.5);
  return {
    startX,
    startY,
    elbowX,
    elbowY,
    badgeCx,
    badgeCy,
    badgeEdgeX,
    fits,
    rect: { x: badgeCx - badgeW * 0.5, y: badgeCy - badgeH * 0.5, w: badgeW, h: badgeH },
  };
}

export interface PopupCalloutLayoutInput {
  readonly rawX: number;
  readonly rawY: number;
  readonly boxW: number;
  readonly boxH?: number;
}

export interface PopupCalloutPlaced {
  readonly cx: number;
  readonly cy: number;
  readonly w: number;
  readonly h: number;
  readonly rect: HudRect;
}

export interface PopupCalloutLayoutOpts {
  readonly hud?: HudLayout | null;
  readonly exclusions?: ReadonlyArray<HudRect>;
}

/**
 * Pure deterministic placement for Tier 3 floating popup callouts:
 * clamps inside safe HUD bounds, avoids `hud.obstacles` + `exclusions`, and stacks clear
 * of earlier popups.
 */
export function placePopupCallouts(
  popups: ReadonlyArray<PopupCalloutLayoutInput>,
  viewportWidth: number,
  viewportHeight: number,
  opts: PopupCalloutLayoutOpts = {}
): Array<PopupCalloutPlaced | null> {
  const hud = usableHudLayout(opts.hud, viewportWidth, viewportHeight);
  const landscapePhone = isLandscapePhone(viewportWidth, viewportHeight);
  const obstacles: HudRect[] = [...(hud ? hud.obstacles : []), ...(opts.exclusions ?? [])];
  const pad = HUD_PILL_PAD;
  const topInset = hud ? hud.topInset : HUD_FALLBACK_TOP_INSET;
  const bottomInset = hud ? hud.bottomInset : hudFallbackBottomInset(viewportWidth, viewportHeight);
  const placed: Array<PopupCalloutPlaced | null> = [];
  const placedRects: HudRect[] = [];

  for (const pop of popups) {
    const boxW = pop.boxW;
    const boxH = pop.boxH ?? 26;
    const minPx = Math.min(viewportWidth - boxW / 2 - 12, boxW / 2 + 12);
    const maxPx = Math.max(minPx, viewportWidth - boxW / 2 - 12);
    const minPy = landscapePhone
      ? Math.max(52, topInset + boxH / 2 + pad)
      : Math.max(98, topInset + boxH / 2 + pad);
    const maxPy = landscapePhone
      ? viewportHeight - bottomInset - boxH / 2 - pad
      : Math.min(viewportHeight - 142, viewportHeight - bottomInset - boxH / 2 - pad);
    if (maxPy < minPy) {
      placed.push(null);
      continue;
    }
    let px = Math.max(minPx, Math.min(maxPx, pop.rawX));
    let py = Math.max(minPy, Math.min(maxPy, pop.rawY));

    const allAvoid: HudRect[] = [
      ...obstacles,
      ...placedRects,
    ];
    for (let pass = 0; pass < 4; pass++) {
      const hit = allAvoid.find((r) => pillHitsRect(px, py, boxW, boxH, r, pad));
      if (!hit) break;
      const candidates = [
        { x: px, y: hit.y + hit.h + boxH / 2 + pad },
        { x: px, y: hit.y - boxH / 2 - pad },
        { x: hit.x - boxW / 2 - pad, y: py },
        { x: hit.x + hit.w + boxW / 2 + pad, y: py },
      ].filter((c) => c.x >= minPx - 0.01 && c.x <= maxPx + 0.01 && c.y >= minPy - 0.01 && c.y <= maxPy + 0.01);
      if (candidates.length === 0) break;
      const clear = candidates.filter((c) => !allAvoid.some((r) => pillHitsRect(c.x, c.y, boxW, boxH, r, pad)));
      const pool = clear.length > 0 ? clear : candidates;
      let best = pool[0]!;
      let bestDist = Math.abs(best.x - px) + Math.abs(best.y - py);
      for (const c of pool) {
        const d = Math.abs(c.x - px) + Math.abs(c.y - py);
        if (d < bestDist - 1e-9) {
          bestDist = d;
          best = c;
        }
      }
      px = Math.max(minPx, Math.min(maxPx, best.x));
      py = Math.max(minPy, Math.min(maxPy, best.y));
    }
    // The pushes can end on another box: then take the free spot nearest the place wanted first, if any.
    if (allAvoid.some((r) => pillHitsRect(px, py, boxW, boxH, r, pad - 0.01))) {
      const spot = nearestFreeSpot(
        Math.max(minPx, Math.min(maxPx, pop.rawX)),
        Math.max(minPy, Math.min(maxPy, pop.rawY)),
        boxW,
        boxH,
        allAvoid,
        { minX: minPx, maxX: maxPx, minY: minPy, maxY: maxPy }
      );
      if (spot) {
        px = spot.x;
        py = spot.y;
      }
    }

    const rect: HudRect = { x: px - boxW / 2, y: py - boxH / 2, w: boxW, h: boxH };
    placedRects.push(rect);
    placed.push({
      cx: px,
      cy: py,
      w: boxW,
      h: boxH,
      rect,
    });
  }

  return placed;
}

/** First free line 16 px under the dive readouts of an upright phone, which end at 104 px. */
export const UPRIGHT_PHONE_PANEL_TOP_PX = 120;

export function isUprightPhone(w: number, h: number): boolean {
  return isCompactCanvas(w, h) && !isLandscapePhone(w, h);
}

/** Upright phones show every full side card at the top right, where its small one was; other screens keep `rect`. */
export function topRightOnUprightPhone(rect: HudRect, w: number, h: number): HudRect {
  return isUprightPhone(w, h) ? { ...rect, x: w - rect.w - 14, y: UPRIGHT_PHONE_PANEL_TOP_PX } : rect;
}
