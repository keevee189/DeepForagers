/**
 * Centralized 4-slot scene label manager (`plans/features/text-labels`).
 *
 * Pure, DOM-free state + layout engine governing ALL counted on-canvas labels:
 *   - X-Ray organ pills
 *   - Spotlight badges (with explicit TTL)
 *   - Counted scene/environmental labels (Q6)
 *
 * Rules (`DESIGN.md` §2–§4, §6):
 *   1. At most 4 labels around the focal anchor in 4 fixed slots (UL, UR, LL, LR)
 *      that move only with the focal anchor (and expand outward on 2× X-Ray zoom).
 *   2. A label claims the free slot nearest its target and keeps that slot until it leaves.
 *   3. Panels & HUD win: blocked slots nudge clear or close (fewer than 4 labels show).
 *   4. Open-ended labels stay until needed; evicted only at age >= 3.0 s (scene first,
 *      then least-important X-Ray organ) with a 0.5 s cross-fade (briefly 5 during swap).
 *   5. Fixed-TTL labels (e.g. 4 s spotlight badges) live exactly their TTL: never evicted
 *      early and never extended.
 *   6. Evicted open-ended labels return when a slot is free and they are still requested.
 *   7. Rare fixed-text switches (same stable `id`) happen at most once per chapter,
 *      respecting the 3 s age floor and cross-fading over 0.5 s.
 *   8. Reset on story/diver change, chapter jump, replay start, resize/orientation change,
 *      or X-Ray toggle. Time comes from `state.time`, so pausing does not age labels.
 */

import {
  HUD_FALLBACK_TOP_INSET,
  HUD_PILL_PAD,
  hudFallbackBottomInset,
  isLandscapePhone,
  pillHitsRect,
  usableHudLayout,
  xrayPillMetrics,
  type HudLayout,
  type HudRect,
} from './hudLayout.js';

export const MAX_SCENE_LABELS = 4;
export const LABEL_MIN_AGE_SEC = 3.0;
export const LABEL_SWAP_FADE_SEC = 0.5;

export type SceneLabelSlotId = 'UL' | 'UR' | 'LL' | 'LR';
export const SCENE_LABEL_SLOTS: readonly SceneLabelSlotId[] = ['UL', 'UR', 'LL', 'LR'];

export type SceneLabelKind = 'scene' | 'xray' | 'spotlight';

export interface SceneLabelRequest {
  readonly id: string;
  readonly text: string;
  readonly color: string;
  readonly kind: SceneLabelKind;
  readonly anchor: { readonly x: number; readonly y: number };
  /** Pill box width (measured text width + padding). */
  readonly bw: number;
  /** Pill box height (defaults to `xrayPillMetrics(w, h).height`). */
  readonly bh?: number;
  /** Higher value = kept longer. Scene labels always default lower than X-Ray labels. */
  readonly priority?: number;
  /** Explicit lifetime in seconds (e.g. 4 s spotlight badge). Omit for open-ended labels. */
  readonly ttlSec?: number;
}

export interface PlacedSceneLabel {
  readonly id: string;
  readonly slotId: SceneLabelSlotId;
  readonly kind: SceneLabelKind;
  readonly text: string;
  readonly color: string;
  readonly anchor: { readonly x: number; readonly y: number };
  readonly lx: number;
  readonly ly: number;
  readonly bw: number;
  readonly bh: number;
  /** Fade opacity in `[0, 1]` (handles 0.5 s enter/exit cross-fade). */
  readonly alpha: number;
  readonly fadingOut: boolean;
  readonly shownAtSec: number;
}

export interface SceneLabelLayoutOpts {
  readonly hud?: HudLayout | null;
  readonly exclusions?: ReadonlyArray<HudRect>;
  readonly pad?: number;
  readonly leftMargin?: number;
  readonly rightMargin?: number;
  /** Current 2× X-Ray inspect zoom factor (`>= 1`). */
  readonly inspectZoom?: number;
  /** Optional base radial offsets from focal center `(dx, dy)`. */
  readonly offsetX?: number;
  readonly offsetY?: number;
}

/**
 * Priority order for the 8 animals that can have 4+ X-Ray labels (`DESIGN.md` §4).
 * Listed from MOST important to LEAST important.
 * Returns a numeric priority (higher = kept longer, evicted later).
 */
export const XRAY_PRIORITY_ORDER: Readonly<Record<string, readonly string[]>> = {
  bluefin_tuna: ['rete', 'heart', '2nd dorsal', 'ram gills', 'stomach'],
  leatherback: ['spiky throat', 'flipper heat', 'windpipe', 'heart', 'stomach'],
  beaked_whale: ['collapsing lungs', 'piston tongue', 'flipper pocket', 'heart', 'v-throat'],
  dolphin_mud_ring: ['melon', 'pan bone', 'blowhole plug', 'lungs', 'heart'],
  larvacean_mucus_palace: ['house-making skin', 'inner filter', 'stomach', 'heart', 'notochord'],
  octopus_long_watch: ['optic glands', 'stomach', 'beak', '3 hearts', 'arm nerves', 'siphon', 'brain'],
  humboldt_squid_double_life: ['light organs', '3 hearts', 'giant nerve', 'beak'],
  coral_spawning: ['egg', 'cryptochrome', 'lipid buoyancy', 'aragonite'],
};

/** Computes eviction priority for a label. Scene labels always step out before X-Ray organs. */
export function labelEvictionPriority(
  speciesKey: string | null | undefined,
  kind: SceneLabelKind,
  labelIdOrText: string,
  explicitPriority?: number
): number {
  if (explicitPriority !== undefined) return explicitPriority;
  if (kind === 'scene') return 0;
  if (kind === 'spotlight') return 1000;
  const order = speciesKey ? XRAY_PRIORITY_ORDER[speciesKey] : undefined;
  if (order) {
    const key = labelIdOrText.toLowerCase();
    const idx = order.findIndex((token) => key.includes(token));
    if (idx >= 0) return 100 + (order.length - idx) * 10;
  }
  return 50;
}

/**
 * True when the leader segment `(x1, y1) → (x2, y2)` passes through `panel` horizontally AND
 * vertically (fixes F5: the old `isAcrossPanel()` ignored vertical height and hid labels sitting
 * safely above the voice panel on sideways phones).
 */
export function segmentCrossesRect(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  rect: HudRect
): boolean {
  const rx1 = rect.x;
  const rx2 = rect.x + rect.w;
  const ry1 = rect.y;
  const ry2 = rect.y + rect.h;

  // Quick reject if segment bbox doesn't overlap rect.
  if (Math.max(x1, x2) < rx1 || Math.min(x1, x2) > rx2) return false;
  if (Math.max(y1, y2) < ry1 || Math.min(y1, y2) > ry2) return false;

  // Liang-Barsky clip
  const dx = x2 - x1;
  const dy = y2 - y1;
  let t0 = 0;
  let t1 = 1;
  const checks: readonly [number, number][] = [
    [-dx, x1 - rx1],
    [dx, rx2 - x1],
    [-dy, y1 - ry1],
    [dy, ry2 - y1],
  ];
  for (const [p, q] of checks) {
    if (p === 0) {
      if (q < 0) return false;
    } else {
      const r = q / p;
      if (p < 0) {
        if (r > t1) return false;
        if (r > t0) t0 = r;
      } else {
        if (r < t0) return false;
        if (r < t1) t1 = r;
      }
    }
  }
  return t0 <= t1;
}

interface SlotPos {
  readonly id: SceneLabelSlotId;
  readonly lx: number;
  readonly ly: number;
}

interface ActiveOccupant {
  id: string;
  slotId: SceneLabelSlotId;
  kind: SceneLabelKind;
  text: string;
  color: string;
  anchor: { x: number; y: number };
  bw: number;
  bh: number;
  priority: number;
  ttlSec: number | null;
  shownAtSec: number;
  enterStartSec: number;
  switchedText: boolean;
  /** Fixed placement mode chosen once on entry so labels never hop between slot and local mid-life. */
  placeMode: 'slot' | 'local';
  /** Offset from `anchor` when `placeMode === 'local'`. */
  localDx: number;
  localDy: number;
  /** Last drawn screen center, reused verbatim during exit fade so leaving labels never jump. */
  lastLx: number;
  lastLy: number;
}

interface ExitingOccupant {
  id: string;
  slotId: SceneLabelSlotId;
  kind: SceneLabelKind;
  text: string;
  color: string;
  anchor: { x: number; y: number };
  bw: number;
  bh: number;
  exitStartSec: number;
  lastLx: number;
  lastLy: number;
}

function slotSign(slotId: SceneLabelSlotId): readonly [number, number] {
  switch (slotId) {
    case 'UL': return [-1, -1];
    case 'UR': return [1, -1];
    case 'LL': return [-1, 1];
    case 'LR': return [1, 1];
  }
}

/**
 * Computes the 4 fixed candidate slot centers around `focal`, nudged clear of HUD & obstacles.
 * Slots that cannot fit clear of HUD/obstacles (or voice panel crossing on landscape phones)
 * are omitted (closed) so fewer than 4 labels show rather than overlapping or hopping.
 */
export function computeFixedSlots(
  focal: { readonly x: number; readonly y: number },
  viewportWidth: number,
  viewportHeight: number,
  sampleBw: number,
  sampleBh: number,
  opts: SceneLabelLayoutOpts = {}
): Map<SceneLabelSlotId, SlotPos> {
  const hud = usableHudLayout(opts.hud, viewportWidth, viewportHeight);
  const pad = opts.pad ?? HUD_PILL_PAD;
  const leftMargin = opts.leftMargin ?? 10;
  const rightMargin = opts.rightMargin ?? 10;
  const topInset = hud ? hud.topInset : HUD_FALLBACK_TOP_INSET;
  const bottomInset = hud ? hud.bottomInset : hudFallbackBottomInset(viewportWidth, viewportHeight);
  const minY = topInset + pad + sampleBh / 2;
  const maxY = viewportHeight - bottomInset - pad - sampleBh / 2;
  const open = new Map<SceneLabelSlotId, SlotPos>();
  if (maxY < minY) return open;

  const obstacles: HudRect[] = [...(hud ? hud.obstacles : []), ...(opts.exclusions ?? [])];
  const zoomT = Math.max(0, Math.min(1, Math.max(1, opts.inspectZoom ?? 1) - 1));
  const compact = viewportWidth <= 640 || isLandscapePhone(viewportWidth, viewportHeight);
  const baseDx = opts.offsetX ?? (compact ? Math.min(105, viewportWidth * 0.24) : Math.min(145, viewportWidth * 0.12));
  const baseDy = opts.offsetY ?? (isLandscapePhone(viewportWidth, viewportHeight) ? 64 : compact ? 76 : 84);
  const dx = baseDx * (1 + zoomT * 0.45);
  const dy = baseDy * (1 + zoomT * 0.45);

  const clampX = (x: number, bw: number): number => {
    const minX = leftMargin + bw / 2;
    const maxX = Math.max(minX, viewportWidth - rightMargin - bw / 2);
    return Math.max(minX, Math.min(maxX, x));
  };
  const clampY = (y: number): number => Math.max(minY, Math.min(maxY, y));
  const inBandX = (x: number, bw: number): boolean =>
    x >= leftMargin + bw / 2 - 0.01 && x <= viewportWidth - rightMargin - bw / 2 + 0.01;
  const inBandY = (y: number): boolean => y >= minY - 0.01 && y <= maxY + 0.01;
  const hitsAny = (x: number, y: number, bw: number, bh: number): boolean =>
    obstacles.some((o) => pillHitsRect(x, y, bw, bh, o, pad));

  const voicePanel = isLandscapePhone(viewportWidth, viewportHeight) ? hud?.voicePanel : undefined;

  for (const slotId of SCENE_LABEL_SLOTS) {
    const [sx, sy] = slotSign(slotId);
    let lx = clampX(focal.x + sx * dx, sampleBw);
    let ly = clampY(focal.y + sy * dy);

    // Nudge clear of partial-height obstacles along shortest in-band axis.
    let clear = !hitsAny(lx, ly, sampleBw, sampleBh);
    if (!clear) {
      for (let pass = 0; pass < 4; pass++) {
        const hit = obstacles.find((o) => pillHitsRect(lx, ly, sampleBw, sampleBh, o, pad));
        if (!hit) {
          clear = true;
          break;
        }
        const candidates = [
          { x: lx, y: hit.y + hit.h + pad + sampleBh / 2 + 0.01 },
          { x: lx, y: hit.y - pad - sampleBh / 2 - 0.01 },
          { x: hit.x - pad - sampleBw / 2 - 0.01, y: ly },
          { x: hit.x + hit.w + pad + sampleBw / 2 + 0.01, y: ly },
        ].filter((c) => inBandX(c.x, sampleBw) && inBandY(c.y));
        const free = candidates.filter((c) => !hitsAny(c.x, c.y, sampleBw, sampleBh));
        if (free.length === 0) break;
        const isWideBand = hit.w >= viewportWidth * 0.4;
        const scoreCandidate = (c: { x: number; y: number }): number => {
          const dist = Math.abs(c.x - lx) + Math.abs(c.y - ly);
          // For wide horizontal bands (e.g. the waterline band), stay on the same side as the focal animal
          // instead of snapping a label across the surface into the sky (or vice versa).
          if (isWideBand) {
            const bandMidY = hit.y + hit.h * 0.5;
            const focalBelow = focal.y >= bandMidY;
            const candBelow = c.y >= bandMidY;
            if (focalBelow !== candBelow) return dist + 1000;
          }
          return dist;
        };
        let best = free[0]!;
        let bestDist = scoreCandidate(best);
        for (const c of free) {
          const d = scoreCandidate(c);
          if (d < bestDist) {
            bestDist = d;
            best = c;
          }
        }
        lx = best.x;
        ly = best.y;
        clear = true;
      }
    }
    if (!clear) continue;

    // On landscape phones, close a slot whose leader from the focal anchor crosses the open voice panel.
    if (voicePanel && segmentCrossesRect(focal.x, focal.y, lx, ly, voicePanel)) {
      continue;
    }

    // Avoid overlapping an already-opened slot.
    let crowds = false;
    for (const prev of open.values()) {
      if (Math.abs(lx - prev.lx) < (sampleBw + sampleBw) * 0.5 + 4 && Math.abs(ly - prev.ly) < sampleBh + 4) {
        crowds = true;
        break;
      }
    }
    if (crowds) continue;

    open.set(slotId, { id: slotId, lx, ly });
  }

  return open;
}

/** Farthest a wide label moves sideways from its slot to stay clear of a button or panel. */
const SLOT_LABEL_MAX_SHIFT_PX = 90;

export class SceneLabelManager {
  private _ctxKey = '';
  private _lastNowSec = -Infinity;
  private _settleTimeSec: number | null = null;
  private _active = new Map<string, ActiveOccupant>();
  private _exiting: ExitingOccupant[] = [];
  private _lastSlots = new Map<SceneLabelSlotId, SlotPos>();

  /** Admits newly entering labels at full opacity while `nowSec` stays pinned at `targetSec`. */
  settleAtTime(targetSec: number | null): void {
    this._settleTimeSec = targetSec;
  }

  /** Resets all active and fading labels (story switch, chapter jump, replay, resize, X-Ray toggle). */
  reset(ctxKey = ''): void {
    this._ctxKey = ctxKey;
    this._lastNowSec = -Infinity;
    this._active.clear();
    this._exiting = [];
    this._lastSlots.clear();
  }

  /** Number of currently active (non-exiting) labels. */
  get activeCount(): number {
    return this._active.size;
  }

  /** True if a spotlight with explicit TTL can take a slot right now (empty slot or evictable >= 3 s occupant). */
  canAcceptSpotlight(nowSec: number, maxOpenSlots = MAX_SCENE_LABELS): boolean {
    const cap = Math.max(0, Math.min(MAX_SCENE_LABELS, maxOpenSlots));
    if (cap === 0) return false;
    if (this._active.size < cap) return true;
    for (const occ of this._active.values()) {
      if (occ.ttlSec === null && nowSec - occ.shownAtSec >= LABEL_MIN_AGE_SEC) return true;
    }
    return false;
  }

  /**
   * Advances slot assignment and returns the labels to draw for this frame.
   *
   * - `nowSec`: `state.time` (pausing stops aging).
   * - `ctxKey`: changes whenever story/diver, chapter, replay, viewport size, or X-Ray mode changes.
   */
  update(
    nowSec: number,
    ctxKey: string,
    focal: { readonly x: number; readonly y: number },
    requests: ReadonlyArray<SceneLabelRequest>,
    viewportWidth: number,
    viewportHeight: number,
    opts: SceneLabelLayoutOpts = {}
  ): PlacedSceneLabel[] {
    const rewound = nowSec < this._lastNowSec - 0.05;
    if (rewound) {
      this.reset(ctxKey);
    } else if (ctxKey !== this._ctxKey) {
      const stripChapter = (k: string): string => k.replace(/:ch\d+/, '');
      if (this._ctxKey.startsWith('diver:') && ctxKey.startsWith('diver:') && stripChapter(ctxKey) === stripChapter(this._ctxKey)) {
        // Dive phase/chapter change keeps unchanged labels smoothly in place, while allowing a new
        // chapter's single fixed-text switch (avoids flashing all 4 labels on surfacing).
        this._ctxKey = ctxKey;
        for (const occ of this._active.values()) {
          occ.switchedText = false;
        }
      } else {
        this.reset(ctxKey);
      }
    }
    this._lastNowSec = nowSec;
    if (this._settleTimeSec !== null && Math.abs(nowSec - this._settleTimeSec) > 1e-4) {
      this._settleTimeSec = null;
    }
    const enterStartSec = this._settleTimeSec !== null ? nowSec - LABEL_SWAP_FADE_SEC : nowSec;

    const metrics = xrayPillMetrics(viewportWidth, viewportHeight);
    const defaultBh = metrics.height;
    // 1. Compute currently open fixed slots around focal center using a constant nominal width
    // so one label entering or leaving with a different text length never shifts the other 3 slots (M1).
    const nominalBw = viewportWidth <= 640 || isLandscapePhone(viewportWidth, viewportHeight) ? 112 : 144;
    const openSlots = computeFixedSlots(focal, viewportWidth, viewportHeight, nominalBw, defaultBh, opts);
    this._lastSlots = openSlots;
    const maxCap = Math.min(MAX_SCENE_LABELS, openSlots.size);

    // 2. Purge completed fade-outs.
    this._exiting = this._exiting.filter((ex) => nowSec - ex.exitStartSec < LABEL_SWAP_FADE_SEC);

    const isOnScreen = (a: { readonly x: number; readonly y: number }): boolean =>
      a.x >= 8 && a.x <= viewportWidth - 8 && a.y >= 8 && a.y <= viewportHeight - 8;

    // 3. Remove active occupants that either expired (TTL), left the viewport,
    //    are no longer requested, or whose slot closed due to HUD/panel expansion.
    const reqById = new Map<string, SceneLabelRequest>();
    for (const r of requests) {
      if (isOnScreen(r.anchor)) reqById.set(r.id, r);
    }

    for (const [id, occ] of [...this._active.entries()]) {
      const req = reqById.get(id);
      const ttlExpired = occ.ttlSec !== null && nowSec - occ.shownAtSec >= occ.ttlSec;
      const slotClosed = !openSlots.has(occ.slotId);
      const withdrawn = !req;
      if (ttlExpired || slotClosed || withdrawn) {
        this._active.delete(id);
        const dropImmediately = slotClosed || (occ.kind === 'spotlight' && withdrawn) || !isOnScreen(occ.anchor);
        if (!dropImmediately) {
          this._exiting.push({
            id: occ.id,
            slotId: occ.slotId,
            kind: occ.kind,
            text: occ.text,
            color: occ.color,
            anchor: { ...occ.anchor },
            bw: occ.bw,
            bh: occ.bh,
            exitStartSec: nowSec,
            lastLx: occ.lastLx,
            lastLy: occ.lastLy,
          });
        }
        continue;
      }

      if (req) {
        occ.anchor = { x: req.anchor.x, y: req.anchor.y };
        occ.color = req.color;
        occ.priority = req.priority ?? occ.priority;
        // Rare fixed-text switch (Q3): at most once per chapter, after 3 s minimum age, with fade.
        if (
          req.text !== occ.text &&
          !occ.switchedText &&
          nowSec - occ.shownAtSec >= LABEL_MIN_AGE_SEC
        ) {
          this._exiting.push({
            id: occ.id,
            slotId: occ.slotId,
            kind: occ.kind,
            text: occ.text,
            color: occ.color,
            anchor: { ...occ.anchor },
            bw: occ.bw,
            bh: occ.bh,
            exitStartSec: nowSec,
            lastLx: occ.lastLx,
            lastLy: occ.lastLy,
          });
          occ.text = req.text;
          occ.bw = req.bw;
          occ.bh = req.bh ?? defaultBh;
          occ.shownAtSec = nowSec;
          occ.enterStartSec = nowSec;
          occ.switchedText = true;
        }
      }
    }

    // Helper: pick the free open slot nearest to target anchor.
    const usedSlots = new Set<SceneLabelSlotId>();
    for (const occ of this._active.values()) usedSlots.add(occ.slotId);

    const nearestFreeSlot = (anchor: { x: number; y: number }): SceneLabelSlotId | null => {
      let bestId: SceneLabelSlotId | null = null;
      let bestDist = Infinity;
      for (const [sid, pos] of openSlots.entries()) {
        if (usedSlots.has(sid)) continue;
        const d = (pos.lx - anchor.x) ** 2 + (pos.ly - anchor.y) ** 2;
        if (d < bestDist) {
          bestDist = d;
          bestId = sid;
        }
      }
      return bestId;
    };

    // Shared HUD geometry for choosing initial placement mode once on entry and clamping local labels.
    const hud = usableHudLayout(opts.hud, viewportWidth, viewportHeight);
    const pad = opts.pad ?? HUD_PILL_PAD;
    const topInset = hud ? hud.topInset : HUD_FALLBACK_TOP_INSET;
    const bottomInset = hud ? hud.bottomInset : hudFallbackBottomInset(viewportWidth, viewportHeight);
    const minY = topInset + pad + defaultBh / 2;
    const maxY = viewportHeight - bottomInset - pad - defaultBh / 2;
    const obstacles: HudRect[] = [...(hud ? hud.obstacles : []), ...(opts.exclusions ?? [])];

    // Slots are found for a standard width. A wider label moves sideways, back inside the screen and off the
    // buttons and panels it would touch; `null` when that takes more than a short step.
    const slotLabelX = (x: number, y: number, bw: number, bh: number): number | null => {
      const minX = 10 + bw / 2;
      const maxX = Math.max(minX, viewportWidth - 10 - bw / 2);
      const inside = Math.max(minX, Math.min(maxX, x));
      const hits = (tryX: number): boolean => obstacles.some((o) => pillHitsRect(tryX, y, bw, bh, o, pad));
      if (!hits(inside)) return inside;
      const reach = pad + bw / 2 + 0.01;
      const free = obstacles
        .flatMap((o) => [o.x - reach, o.x + o.w + reach])
        .filter((tryX) => tryX >= minX && tryX <= maxX && Math.abs(tryX - inside) <= SLOT_LABEL_MAX_SHIFT_PX && !hits(tryX))
        .sort((a, b) => Math.abs(a - inside) - Math.abs(b - inside));
      return free[0] ?? null;
    };

    const pickLocalOffset = (
      anchor: { readonly x: number; readonly y: number },
      bw: number,
      bh: number,
      takenBoxes: ReadonlyArray<HudRect>
    ): { lx: number; ly: number; dx: number; dy: number } | null => {
      const sx = anchor.x > viewportWidth * 0.5 ? -1 : 1;
      const sy = anchor.y > viewportHeight * 0.5 ? -1 : 1;
      const minX = (opts.leftMargin ?? 10) + bw / 2;
      const maxX = Math.max(minX, viewportWidth - (opts.rightMargin ?? 10) - bw / 2);
      const candidates = [
        { lx: Math.max(minX, Math.min(maxX, anchor.x + sx * 85)), ly: Math.max(minY, Math.min(maxY, anchor.y + sy * 52)) },
        { lx: Math.max(minX, Math.min(maxX, anchor.x + sx * 85)), ly: Math.max(minY, Math.min(maxY, anchor.y - sy * 52)) },
        { lx: Math.max(minX, Math.min(maxX, anchor.x - sx * 85)), ly: Math.max(minY, Math.min(maxY, anchor.y + sy * 52)) },
        { lx: Math.max(minX, Math.min(maxX, anchor.x - sx * 85)), ly: Math.max(minY, Math.min(maxY, anchor.y - sy * 52)) },
      ];
      for (const c of candidates) {
        const hitsObs = obstacles.some((o) => pillHitsRect(c.lx, c.ly, bw, bh, o, pad));
        const hitsSibling = takenBoxes.some((r) => pillHitsRect(c.lx, c.ly, bw, bh, r, 4));
        if (!hitsObs && !hitsSibling) {
          return { lx: c.lx, ly: c.ly, dx: c.lx - anchor.x, dy: c.ly - anchor.y };
        }
      }
      return null;
    };

    const chooseEntryPlacement = (
      slotId: SceneLabelSlotId,
      anchor: { readonly x: number; readonly y: number },
      bw: number,
      bh: number
    ): { placeMode: 'slot' | 'local'; localDx: number; localDy: number; lastLx: number; lastLy: number } | null => {
      const base = openSlots.get(slotId);
      if (!base) return null;
      const taken: HudRect[] = [];
      for (const occ of this._active.values()) {
        taken.push({ x: occ.lastLx - occ.bw / 2, y: occ.lastLy - occ.bh / 2, w: occ.bw, h: occ.bh });
      }
      const dist = Math.hypot(base.lx - anchor.x, base.ly - anchor.y);
      const slotX = slotLabelX(base.lx, base.ly, bw, bh);
      if (dist <= 200 && slotX !== null && !taken.some((r) => pillHitsRect(slotX, base.ly, bw, bh, r, 4))) {
        return { placeMode: 'slot', localDx: 0, localDy: 0, lastLx: slotX, lastLy: base.ly };
      }
      const local = pickLocalOffset(anchor, bw, bh, taken);
      if (local) {
        return { placeMode: 'local', localDx: local.dx, localDy: local.dy, lastLx: local.lx, lastLy: local.ly };
      }
      // Never draw under HUD/obstacles when every local candidate is blocked (`canvas-callouts-spec.md` §2 rule 4).
      return null;
    };

    // 4. Admit incoming requests not yet active (on-screen only). Higher-priority requests first.
    const incoming = requests
      .filter((r) => !this._active.has(r.id) && isOnScreen(r.anchor))
      .sort((a, b) => {
        const pa = a.priority ?? labelEvictionPriority(null, a.kind, a.id);
        const pb = b.priority ?? labelEvictionPriority(null, b.kind, b.id);
        return pb - pa;
      });

    for (const req of incoming) {
      if (this._active.size < maxCap) {
        const slotId = nearestFreeSlot(req.anchor);
        if (!slotId) continue;
        const bh = req.bh ?? defaultBh;
        const placed = chooseEntryPlacement(slotId, req.anchor, req.bw, bh);
        if (!placed) continue;
        usedSlots.add(slotId);
        this._active.set(req.id, {
          id: req.id,
          slotId,
          kind: req.kind,
          text: req.text,
          color: req.color,
          anchor: { x: req.anchor.x, y: req.anchor.y },
          bw: req.bw,
          bh,
          priority: req.priority ?? labelEvictionPriority(null, req.kind, req.id),
          ttlSec: req.ttlSec ?? null,
          shownAtSec: nowSec,
          enterStartSec,
          switchedText: false,
          ...placed,
        });
        continue;
      }

      // Full: can we evict an open-ended occupant that is >= 3.0 s old?
      // Order: scene labels step out first (lowest priority), then least-important X-Ray organ.
      const reqPriority = req.priority ?? labelEvictionPriority(null, req.kind, req.id);
      let victim: ActiveOccupant | null = null;
      for (const occ of this._active.values()) {
        if (occ.ttlSec !== null) continue; // Fixed-TTL labels are never evicted early.
        if (nowSec - occ.shownAtSec < LABEL_MIN_AGE_SEC) continue;
        // A candidate can evict any older scene label, or any lower-priority X-Ray label,
        // or (for a spotlight) any older open-ended label.
        const canEvict =
          req.kind === 'spotlight' ||
          occ.priority < reqPriority ||
          (occ.kind === 'scene' && req.kind === 'xray');
        if (!canEvict) continue;
        if (!victim || occ.priority < victim.priority) {
          victim = occ;
        }
      }
      if (!victim) continue;

      // Cross-fade swap: outgoing fades out where it stood over 0.5 s while incoming takes its exact slot and fades in.
      const freedSlot = victim.slotId;
      this._active.delete(victim.id);
      this._exiting.push({
        id: victim.id,
        slotId: freedSlot,
        kind: victim.kind,
        text: victim.text,
        color: victim.color,
        anchor: { ...victim.anchor },
        bw: victim.bw,
        bh: victim.bh,
        exitStartSec: nowSec,
        lastLx: victim.lastLx,
        lastLy: victim.lastLy,
      });
      const bh = req.bh ?? defaultBh;
      const placed = chooseEntryPlacement(freedSlot, req.anchor, req.bw, bh);
      if (!placed) continue;
      this._active.set(req.id, {
        id: req.id,
        slotId: freedSlot,
        kind: req.kind,
        text: req.text,
        color: req.color,
        anchor: { x: req.anchor.x, y: req.anchor.y },
        bw: req.bw,
        bh,
        priority: reqPriority,
        ttlSec: req.ttlSec ?? null,
        shownAtSec: nowSec,
        enterStartSec,
        switchedText: false,
        ...placed,
      });
    }

    // 5. Build placed output list (active + currently fading-out).
    // Active labels keep the exact placement mode chosen on entry (no mid-life jumps across 200 px);
    // fading-out labels always remain at `(ex.lastLx, ex.lastLy)` where they stood when exiting.
    // Higher-priority active labels claim space first; any label that would overlap an already-placed
    // neighbour is omitted (M6: labels never overlap).
    const out: PlacedSceneLabel[] = [];
    const placedBoxes: HudRect[] = [];
    const activeSorted = [...this._active.values()].sort((a, b) => b.priority - a.priority);
    for (const occ of activeSorted) {
      if (!isOnScreen(occ.anchor)) continue;
      const pos = openSlots.get(occ.slotId);
      if (!pos) continue;
      let lx: number;
      let ly: number;
      if (occ.placeMode === 'local') {
        const minX = (opts.leftMargin ?? 10) + occ.bw / 2;
        const maxX = Math.max(minX, viewportWidth - (opts.rightMargin ?? 10) - occ.bw / 2);
        lx = Math.max(minX, Math.min(maxX, occ.anchor.x + occ.localDx));
        ly = Math.max(minY, Math.min(maxY, occ.anchor.y + occ.localDy));
        // If a panel later blocks a local label, omit instead of drawing under the panel or jumping.
        if (obstacles.some((o) => pillHitsRect(lx, ly, occ.bw, occ.bh, o, pad))) continue;
      } else {
        // Keep a slot-mode label on the same side of any wide moving obstacle (e.g. waterline band):
        // if holding `prevDy` barely touches the band edge, slide clear on the same side instead of
        // teleporting 60–90 px across it (`Hydraulic 2nd Dorsal` on iPhone SE landscape).
        const prevDy = occ.lastLy - focal.y;
        const holdY = focal.y + prevDy;
        const jumpDist = Math.abs(pos.ly - occ.lastLy);
        if (jumpDist > 24) {
          const hitObs = obstacles.find((o) => pillHitsRect(pos.lx, holdY, occ.bw, occ.bh, o, pad));
          const sameSideY = hitObs
            ? holdY >= hitObs.y + hitObs.h * 0.5
              ? hitObs.y + hitObs.h + pad + occ.bh / 2 + 0.01
              : hitObs.y - pad - occ.bh / 2 - 0.01
            : holdY;
          if (
            sameSideY >= minY &&
            sameSideY <= maxY &&
            Math.abs(sameSideY - occ.lastLy) < jumpDist &&
            !obstacles.some((o) => pillHitsRect(pos.lx, sameSideY, occ.bw, occ.bh, o, pad)) &&
            !placedBoxes.some((r) => pillHitsRect(pos.lx, sameSideY, occ.bw, occ.bh, r, 4))
          ) {
            lx = pos.lx;
            ly = sameSideY;
          } else {
            lx = pos.lx;
            ly = pos.ly;
          }
        } else {
          lx = pos.lx;
          ly = pos.ly;
        }
      }
      if (occ.placeMode === 'slot') {
        const slotX = slotLabelX(lx, ly, occ.bw, occ.bh);
        if (slotX === null) continue;
        lx = slotX;
      }
      if (placedBoxes.some((r) => pillHitsRect(lx, ly, occ.bw, occ.bh, r, 4))) {
        continue;
      }
      placedBoxes.push({ x: lx - occ.bw / 2, y: ly - occ.bh / 2, w: occ.bw, h: occ.bh });
      occ.lastLx = lx;
      occ.lastLy = ly;
      const fadeIn = Math.max(0, Math.min(1, (nowSec - occ.enterStartSec) / LABEL_SWAP_FADE_SEC));
      // Fixed-TTL labels also fade out smoothly in the final 0.5 s of their lifetime.
      const fadeOut = occ.ttlSec !== null
        ? Math.max(0, Math.min(1, (occ.ttlSec - (nowSec - occ.shownAtSec)) / LABEL_SWAP_FADE_SEC))
        : 1;
      out.push({
        id: occ.id,
        slotId: occ.slotId,
        kind: occ.kind,
        text: occ.text,
        color: occ.color,
        anchor: occ.anchor,
        lx,
        ly,
        bw: occ.bw,
        bh: occ.bh,
        alpha: Math.min(fadeIn, fadeOut),
        fadingOut: false,
        shownAtSec: occ.shownAtSec,
      });
    }
    for (const ex of this._exiting) {
      if (!isOnScreen(ex.anchor)) continue;
      const t = Math.max(0, Math.min(1, (nowSec - ex.exitStartSec) / LABEL_SWAP_FADE_SEC));
      out.push({
        id: ex.id,
        slotId: ex.slotId,
        kind: ex.kind,
        text: ex.text,
        color: ex.color,
        anchor: ex.anchor,
        lx: ex.lastLx,
        ly: ex.lastLy,
        bw: ex.bw,
        bh: ex.bh,
        alpha: 1 - t,
        fadingOut: true,
        shownAtSec: ex.exitStartSec,
      });
    }
    return out;
  }

  /** Last computed open slot positions (for splash message / collision checks). */
  get lastSlots(): ReadonlyMap<SceneLabelSlotId, SlotPos> {
    return this._lastSlots;
  }
}
