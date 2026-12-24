import { mantaLensShown } from '../episodes/mantaRicochet.js';
import { HudRect, isCompactCanvas, isLandscapePhone, landscapePhoneRightCardY } from './hudLayout.js';
import type { MantaRicochetState } from '../types.js';

/** What the manta story shows beside the animal: phone sizes and places, and the full ones everywhere else. */

export interface ScenePanelBox {
  readonly rect: HudRect;
  readonly alpha: number;
}

export interface MantaPanels {
  /** Upright phones only: the three most important numbers. */
  readonly numbers: ScenePanelBox | null;
  readonly card: ScenePanelBox | null;
  readonly lens: ScenePanelBox | null;
  /** Upright phones only: the plankton icon that opens the close-up again. */
  readonly icon: ScenePanelBox | null;
}

export type MantaPanelState = Pick<MantaRicochetState, 'ricochetLensAlpha' | 'phonePanel' | 'lensShrunk' | 'lensSeen'>;

/** Below this a fading panel is neither drawn nor avoided. */
const HIDDEN_ALPHA = 0.02;
/** First free line under the dive readouts, which end at 104 px. */
const PHONE_PANEL_TOP_PX = 112;

export function isUprightPhone(w: number, h: number): boolean {
  return isCompactCanvas(w, h) && !isLandscapePhone(w, h);
}

/** Screen rect of the full Manta Hanifaru telemetry card (Tier 4). */
export function mantaTelemetryCardRect(w: number, h: number): HudRect {
  const cardW = 152;
  const cardH = 224;
  const x = w - cardW - 14;
  if (isUprightPhone(w, h)) return { x, y: PHONE_PANEL_TOP_PX, w: cardW, h: cardH };
  const y = isLandscapePhone(w, h)
    ? landscapePhoneRightCardY(h, cardH)
    : Math.max(324, Math.min(h - cardH - 144, h * 0.46));
  return { x, y, w: cardW, h: cardH };
}

/** Screen rect of the Manta micro cross-section lens (top left on phones, clear of the dive readouts). */
export function mantaRicochetLensRect(w: number, h: number): HudRect {
  const boxW = Math.min(340, Math.max(248, w * 0.32));
  if (isLandscapePhone(w, h)) {
    // Moves up on short screens (a browser's own bars showing), to stay above the dive readouts at h − 109
    return { x: 18, y: Math.max(52, Math.min(72, h - 109 - 8 - 168)), w: boxW, h: 168 };
  }
  if (isCompactCanvas(w, h)) return { x: 18, y: PHONE_PANEL_TOP_PX, w: boxW, h: 168 };
  const boxH = 186;
  return { x: 18, y: Math.max(356, Math.min(h - boxH - 144, h * 0.48)), w: boxW, h: boxH };
}

function box(rect: HudRect, alpha: number): ScenePanelBox | null {
  return alpha > HIDDEN_ALPHA ? { rect, alpha } : null;
}

/** Which panels show right now, and where. On an upright phone only one big one is open at a time. */
export function mantaPanels(ep: MantaPanelState, w: number, h: number): MantaPanels {
  const cardRect = mantaTelemetryCardRect(w, h);
  const lensRect = mantaRicochetLensRect(w, h);
  if (!isUprightPhone(w, h)) {
    return { numbers: null, card: box(cardRect, 1), lens: box(lensRect, ep.ricochetLensAlpha), icon: null };
  }
  const lens = mantaLensShown(ep);
  const cardOpen = ep.phonePanel === 'card';
  return {
    numbers: box({ x: w - 124 - 14, y: PHONE_PANEL_TOP_PX, w: 124, h: 66 }, cardOpen ? 0 : 1 - lens),
    card: box(cardRect, cardOpen ? 1 : 0),
    lens: box(lensRect, lens),
    icon: box({ x: 18, y: PHONE_PANEL_TOP_PX, w: 44, h: 44 }, ep.lensSeen ? 1 - lens : 0),
  };
}

function shownRects(p: MantaPanels): HudRect[] {
  return [p.card, p.numbers, p.lens, p.icon].flatMap((b) => (b ? [b.rect] : []));
}

/** Boxes the Manta X-Ray labels keep clear of: every open panel, except the lens where no label would fit beside it. */
export function mantaXrayLabelExclusions(ep: MantaPanelState, w: number, h: number): HudRect[] {
  const p = mantaPanels(ep, w, h);
  if (!p.lens || isUprightPhone(w, h)) return shownRects(p);
  const card = mantaTelemetryCardRect(w, h);
  if (!isLandscapePhone(w, h)) return [card];
  // On the smallest landscape phones no label fits between the two boxes, and all of them would pile up below
  const widestLabelPx = 190;
  return card.x - (p.lens.rect.x + p.lens.rect.w) < widestLabelPx ? [card] : [card, p.lens.rect];
}

/** Boxes the Manta spotlight badges keep clear of, on every screen size: every open panel (`sideCard`: see `sideCardAlpha`). */
export function mantaSpotlightExclusions(ep: MantaPanelState, w: number, h: number, sideCard = true): HudRect[] {
  const panels = mantaPanels(ep, w, h);
  return shownRects(sideCard ? panels : { ...panels, card: null });
}
