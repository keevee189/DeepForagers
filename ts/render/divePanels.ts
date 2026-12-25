import type { SimulationState } from '../types.js';
import { buildHudIdentityText } from '../ui/hudText.js';
import { bluefinHeartStatus, penguinAirCoatLabel } from './divers.js';
import type { EpisodeRenderContext } from './episodesShared.js';
import {
  isCompactCanvas,
  isLandscapePhone,
  isUprightPhone,
  landscapePhoneRightCardY,
  UPRIGHT_PHONE_PANEL_TOP_PX,
  type HudRect,
} from './hudLayout.js';
import { drawCornerMark, drawSmallCard, smallCardHeight, type SideCardRow } from './sideCards.js';

export interface DivePhonePanel {
  /** What a screen reader calls the card. */
  readonly name: string;
  readonly rect: HudRect;
  readonly rows: readonly SideCardRow[];
  readonly tappable: boolean;
  readonly open: boolean;
}

const BLUEFIN_FULL_W = 144;
const BLUEFIN_FULL_H = 98;

/**
 * Phone panel for the 8 Hero Dives (`plans/features/mobile-panels`):
 * - Sideways phones (`844×390`): always shown during a dive (X-Ray on or off).
 *   Standard divers get O₂ + Heart; Bluefin Tuna adds 2nd Dorsal; Emperor Penguin adds Air coat.
 * - Upright phones: Bluefin Tuna gets a tappable 2-row panel (Heart + 2nd Dorsal, opens full 4-row Engine card);
 *   Emperor Penguin gets a 1-row non-tappable `Air coat` panel; other 6 divers use `.mobile-telemetry-bar`.
 * - Desktop/tablet: `null` (handled by desktop HUD and `drawBluefinThermalEngineCard`).
 */
export function divePhonePanel(state: SimulationState, w: number, h: number): DivePhonePanel | null {
  if (state.episode || !isCompactCanvas(w, h)) return null;

  const oxy = `${Math.round(state.whale.oxygen)}%`;
  const heartText = buildHudIdentityText(state).heartRate;
  const finLocked = (state.whale.finLockProgress ?? 0) > 0.35;
  const finLabel = finLocked ? 'LOCKED' : 'CRUISE';
  const heartStatus = bluefinHeartStatus(state.whale.heartTempC ?? 18, state.phase === 'ASCENDING');

  if (isLandscapePhone(w, h)) {
    const rows: SideCardRow[] = [
      { label: 'O₂', value: oxy },
      { label: 'Heart', value: state.diver === 'bluefin_tuna' ? heartStatus : heartText },
    ];
    let panelW = 138;
    let name = 'Dive vitals';
    if (state.diver === 'bluefin_tuna') {
      rows.push({ label: '2nd Dorsal', value: finLabel });
      panelW = 158;
      name = 'Thermal engine';
    } else if (state.diver === 'penguin') {
      rows.push({ label: 'Air coat', value: penguinAirCoatLabel(state.whale) });
      panelW = 148;
      name = 'Dive vitals';
    }
    const panelH = smallCardHeight(rows.length);
    return {
      name,
      rect: { x: w - panelW - 14, y: landscapePhoneRightCardY(h, panelH), w: panelW, h: panelH },
      rows,
      tappable: false,
      open: false,
    };
  }

  if (!isUprightPhone(w, h)) return null;

  if (state.diver === 'penguin') {
    const rows: SideCardRow[] = [{ label: 'Air coat', value: penguinAirCoatLabel(state.whale) }];
    const panelW = 142;
    const panelH = smallCardHeight(rows.length);
    return {
      name: 'Air coat',
      rect: { x: w - panelW - 14, y: UPRIGHT_PHONE_PANEL_TOP_PX, w: panelW, h: panelH },
      rows,
      tappable: false,
      open: false,
    };
  }

  if (state.diver === 'bluefin_tuna') {
    const rows: SideCardRow[] = [
      { label: 'Heart', value: heartStatus },
      { label: '2nd Dorsal', value: finLabel },
    ];
    const open = state.diveSideCardOpen === true;
    const panelW = open ? BLUEFIN_FULL_W : 156;
    const panelH = open ? BLUEFIN_FULL_H : smallCardHeight(rows.length);
    return {
      name: 'Thermal engine',
      rect: { x: w - panelW - 14, y: UPRIGHT_PHONE_PANEL_TOP_PX, w: panelW, h: panelH },
      rows,
      tappable: true,
      open,
    };
  }

  return null;
}

/** Draws the active phone dive panel (small card, or corner mark on tappable cards). */
export function drawDivePhonePanel(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  state: SimulationState,
  w: number,
  h: number,
  drawBluefinFull?: (rect: HudRect) => void
): void {
  const panel = divePhonePanel(state, w, h);
  if (!panel) return;
  if (panel.open && state.diver === 'bluefin_tuna' && drawBluefinFull) {
    drawBluefinFull(panel.rect);
  } else {
    drawSmallCard(ctx, rctx, panel.rect, panel.rows);
  }
  if (panel.tappable) {
    drawCornerMark(ctx, panel.rect.x, panel.rect.y + panel.rect.h, panel.open);
  }
}
