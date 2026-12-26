import {
  EpisodeRenderContext,
  drawDottedCalloutLeader,
} from "../../episodesShared.js";
import {
  computeEpisodeActorDepth,
  drawThermalPlume3D,
} from "../../depth25d.js";
import {
  computeBodyRepulsionOffset,
  computeTurbulentPlumePuffs,
  type RepulsorActor,
} from "../../../episodePhysics.js";
import { ventScale } from "../../../episodes/hydrothermal.js";
import type { HudRect } from "../../hudLayout.js";
import { shownCanvasExclusions } from "../../sideCards.js";
import type {
  HoveredTarget,
  HydrothermalState,
} from "../../../types.js";

/** Pure placement for Hydrothermal's orifice temperature pill, kept clear of phone panel exclusions. */
export function hydrothermalBadgeRect(
  ep: HydrothermalState,
  baseScreenX: number,
  floorY: number,
  boxW: number,
  viewW: number,
  viewH: number,
  topInset: number,
  bottomInset: number
): { boxX: number; boxY: number; rect: HudRect } {
  const { sx, sy } = ventScale(viewW, viewH);
  const boxX = Math.max(14, Math.min(viewW - boxW - 14, baseScreenX + 178 * sx));
  let boxY = Math.max(topInset + 22, Math.min(viewH - bottomInset - 22, floorY - 148 * sy - 68));
  const exclusions = shownCanvasExclusions(ep, viewW, viewH, true);
  for (const ex of exclusions) {
    const pillTop = boxY - 16;
    const pillBot = pillTop + 32;
    const overlaps =
      boxX < ex.x + ex.w && boxX + boxW > ex.x && pillTop < ex.y + ex.h && pillBot > ex.y;
    if (overlaps) {
      const belowY = ex.y + ex.h + 24;
      boxY = belowY <= viewH - bottomInset - 22 ? belowY : Math.max(topInset + 22, ex.y - 24);
    }
  }
  return { boxX, boxY, rect: { x: boxX, y: boxY - 16, w: boxW, h: 32 } };
}

/** Renders Episode 2: 2,400m volcanic Black Smoker chimneys, buoyant sulfide plumes & golden chemosynthesis motes. */
export function drawHydrothermalEpisode(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: HydrothermalState,
  hoveredTarget: HoveredTarget | null,
  cameraX: number,
  cameraDepth: number,
  pxPerMeter: number,
  time: number,
  viewW: number,
  viewH: number
): void {
  const baseScreenX = ep.anchorX - cameraX;
  const floorY = rctx.depthToY(ep.seafloorDepth, cameraDepth, pxPerMeter);

  const { sx, sy } = ventScale(viewW, viewH);

  ctx.save();
  // Vents, smoke and motes are drawn at their base size around the foot of the middle vent; signs keep theirs.
  ctx.save();
  ctx.translate(baseScreenX, floorY);
  ctx.scale(sx, sy);

  const hotCoreRepulsors: RepulsorActor[] = [];
  for (let cIdx = 0; cIdx < ep.chimneys.length; cIdx++) {
    const ch = ep.chimneys[cIdx];
    const cx = ch.dx;
    const topY = -ch.heightPx;
    const halfBase = ch.baseWidthPx * 0.5;
    const halfTop = halfBase * 0.42;
    hotCoreRepulsors.push({ x: cx, y: topY - 34, rx: 38, ry: 52, strength: 34, z: 0 });

    // 2.5D depth-sorted turbulent rising plume with thermal orifice glow (not bio bloom)
    const plumePuffs = computeTurbulentPlumePuffs(
      (st) => ({
        x: cx + Math.sin(st * 3.4 + cIdx) * 4,
        y: topY - 4,
        vx: Math.sin(st * 1.7 + cIdx) * 14,
        vy: -ep.plumeHeightPx * 0.36,
        baseRadius: 11,
        intensity: ch.isPrimary ? 0.66 : 0.48,
      }),
      time + cIdx * 0.7,
      14,
      16,
      2.8
    );
    drawThermalPlume3D(ctx, plumePuffs, {
      cx,
      topY,
      halfTop,
      time,
      seedIndex: cIdx,
      xrayAlpha: 0,
    });

    // Subtle Yeti-crab flank jostle micro-silt puffs along warm ~20°C chimney base
    const flankSilt = computeTurbulentPlumePuffs(
      (st) => ({
        x: cx + (Math.sin(st * 5 + cIdx) > 0 ? 1 : -1) * halfBase * 0.75,
        y: -6,
        vx: Math.cos(st * 3 + cIdx) * 10,
        vy: -7,
        baseRadius: 5,
        intensity: 0.34,
      }),
      time + cIdx,
      6,
      8,
      1.8
    );
    for (const sp of flankSilt) {
      ctx.fillStyle = `rgba(180, 165, 146, ${(0.28 * sp.alpha).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, sp.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.save();
    ctx.translate(cx, topY);
    const chGrad = rctx.getCachedGradient(`hydro_chimney_${Math.round(ch.heightPx)}`, () => {
      const g = ctx.createLinearGradient(0, 0, 0, ch.heightPx + 12);
      g.addColorStop(0, '#57534e');
      g.addColorStop(0.5, '#332f3a');
      g.addColorStop(1, '#1c1923');
      return g;
    });
    ctx.fillStyle = chGrad;
    ctx.strokeStyle = 'rgba(251, 146, 60, 0.35)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-halfBase * 1.08, ch.heightPx + 24);
    ctx.lineTo(-halfBase * 0.78, ch.heightPx * 0.48);
    ctx.lineTo(-halfTop, 0);
    ctx.lineTo(halfTop, 0);
    ctx.lineTo(halfBase * 0.76, ch.heightPx * 0.44);
    ctx.lineTo(halfBase * 1.08, ch.heightPx + 24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  if (ep.bacteriaIntensity > 0.1) {
    const moteAlpha = 0.55 * ep.bacteriaIntensity;
    for (let m = 0; m < 18; m++) {
      const depth = computeEpisodeActorDepth('hydrothermal', m, 8, 'support');
      let mx = Math.sin(m * 1.9 + time * 0.7) * 145 * depth.scale;
      let my = -12 - ((m * 17 + time * 14) % 92);
      // Depth-gated thermal-plume repulsion curves motes around superheated 380°C cores
      const rep = computeBodyRepulsionOffset(mx, my, hotCoreRepulsors, 1.0, depth.z);
      mx += rep.dx;
      my += rep.dy;
      ctx.fillStyle = `rgba(251, 191, 36, ${(moteAlpha * depth.alpha).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(mx, my, (1.8 + (m % 3) * 0.6) * depth.scale, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (hoveredTarget?.kind === 'episode_feature' && hoveredTarget.featureId === 'black_smoker') {
    ctx.strokeStyle = 'rgba(91, 245, 200, 0.88)';
    ctx.lineWidth = 2.4;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.ellipse(0, -72, 54, 86, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.restore();

  const badgeText = `${ep.orificeTempC}°C • ${ep.pressureAtm} atm (No Boil!)`;
  ctx.font = '700 13px "Outfit", "Plus Jakarta Sans", sans-serif';
  const boxW = ctx.measureText(badgeText).width + 26;
  const topInset = rctx.hudLayout?.topInset ?? 96;
  const bottomInset = rctx.hudLayout?.bottomInset ?? (viewW > 768 ? 190 : 380);
  const { boxX, boxY } = hydrothermalBadgeRect(ep, baseScreenX, floorY, boxW, viewW, viewH, topInset, bottomInset);
  const targetX = baseScreenX + 10;
  const leaderStartX = boxX + boxW < targetX ? boxX + boxW : boxX > targetX ? boxX : boxX + boxW * 0.5;
  drawDottedCalloutLeader(
    ctx,
    leaderStartX,
    boxY,
    targetX,
    floorY - 124 * sy,
    'rgba(245, 158, 11, 0.82)',
    '#fbbf24'
  );
  ctx.fillStyle = 'rgba(14, 10, 22, 0.94)';
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.85)';
  ctx.lineWidth = 1.5;
  rctx.addSceneExclusion?.({ x: boxX, y: boxY - 16, w: boxW, h: 32 });
  rctx.roundRect(ctx, boxX, boxY - 16, boxW, 32, 11);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fef3c7';
  ctx.textAlign = 'left';
  ctx.fillText(badgeText, boxX + 13, boxY + 4.5);

  ctx.restore();
}

