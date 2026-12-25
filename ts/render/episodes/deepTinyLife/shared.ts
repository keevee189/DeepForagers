import {
  EpisodeRenderContext,
  drawDottedCalloutLeader,
  drawSplashText,
} from "../../episodesShared.js";
import {
  HUD_FALLBACK_TOP_INSET,
  hudFallbackBottomInset,
  usableHudLayout,
  type HudRect,
} from "../../hudLayout.js";

export type OcPt = { x: number; y: number };
/** Live HUD safe band (canvas-callouts-spec §2) for Tier 2–3 text, with the fallback insets. */
function octopusHudBand(rctx: EpisodeRenderContext, w: number, h: number): { top: number; bottom: number; obstacles: HudRect[] } {
  const hud = usableHudLayout(rctx.hudLayout, w, h);
  const top = (hud?.topInset ?? HUD_FALLBACK_TOP_INSET) + 8;
  const bottom = h - (hud?.bottomInset ?? hudFallbackBottomInset(w, h)) - 8;
  return { top, bottom, obstacles: hud ? [...hud.obstacles] : [] };
}


/** Pushes a box out of the given rects (8 px clearance), staying inside the band. */
function octopusClearBox(
  bx: number,
  by: number,
  bw: number,
  bh: number,
  w: number,
  band: { top: number; bottom: number },
  rects: readonly HudRect[]
): { x: number; y: number } {
  let x = Math.max(12, Math.min(w - 12 - bw, bx));
  let y = Math.max(band.top, Math.min(band.bottom - bh, by));
  for (let pass = 0; pass < 3; pass++) {
    for (const r of rects) {
      const hit = x < r.x + r.w + 8 && x + bw > r.x - 8 && y < r.y + r.h + 8 && y + bh > r.y - 8;
      if (!hit) continue;
      const leftX = r.x - 8 - bw;
      const belowY = r.y + r.h + 8;
      if (leftX >= 12) x = leftX;
      else if (belowY + bh <= band.bottom) y = belowY;
      else y = Math.max(band.top, r.y - 8 - bh);
    }
  }
  return { x, y };
}


/** Tier 2 environmental callout: dotted leader + boxed label (≤ 32 chars), clear of the live HUD and cards. */
export function drawOctopusEnvLabel(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  labelX: number,
  labelY: number,
  anchor: OcPt,
  text: string,
  color: string,
  w: number,
  h: number,
  exclusions: readonly HudRect[]
): HudRect {
  ctx.save();
  ctx.font = '700 11px Nunito, sans-serif';
  const bw = ctx.measureText(text).width + 16;
  const bh = 20;
  if (rctx.enqueueSceneLabel) {
    rctx.enqueueSceneLabel(
      {
        id: `scene:${rctx.speciesKey ?? 'ep'}:${text.toLowerCase()}`,
        text,
        color,
        kind: 'scene',
        anchor,
        bw,
        bh,
      },
      1,
      exclusions
    );
    ctx.restore();
    return { x: labelX - bw / 2, y: labelY - bh / 2, w: bw, h: bh };
  }
  const band = octopusHudBand(rctx, w, h);
  const p = octopusClearBox(labelX - bw / 2, labelY - bh / 2, bw, bh, w, band, [...exclusions, ...band.obstacles]);
  const cx = p.x + bw / 2;
  const cy = p.y + bh / 2;
  drawDottedCalloutLeader(ctx, cx, cy, anchor.x, anchor.y, `${color}99`, color);
  ctx.fillStyle = 'rgba(4, 12, 26, 0.86)';
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.2;
  rctx.roundRect(ctx, p.x, p.y, bw, bh, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f8fbff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, cx, cy + 0.5);
  ctx.restore();
  return { x: p.x, y: p.y, w: bw, h: bh };
}


/** Tier 3 story-beat badge (≤ 5 words, < 4 s), clamped to the live HUD band and clear of the cards. */
export function drawOctopusBadge(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  x: number,
  y: number,
  text: string,
  color: string,
  alpha: number,
  w: number,
  h: number,
  exclusions: readonly HudRect[]
): HudRect | null {
  if (alpha <= 0.03) return null;
  if (!/Time-lapse/i.test(text)) {
    const cx = Math.max(96, Math.min(w - 96, x));
    const cy = Math.max(96, Math.min(h - 110, y));
    drawSplashText(ctx, text, cx, cy, w, alpha, rctx.reducedMotion ?? false);
    return null;
  }
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.font = '800 12px Nunito, sans-serif';
  const bw = ctx.measureText(text).width + 20;
  const bh = 24;
  const band = octopusHudBand(rctx, w, h);
  const p = octopusClearBox(x - bw / 2, y - bh / 2, bw, bh, w, band, [...exclusions, ...band.obstacles]);
  ctx.fillStyle = 'rgba(4, 12, 26, 0.88)';
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.5;
  rctx.roundRect(ctx, p.x, p.y, bw, bh, 12);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, p.x + bw / 2, p.y + bh / 2 + 0.5);
  ctx.restore();
  return { x: p.x, y: p.y, w: bw, h: bh };
}
