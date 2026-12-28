import {
  EpisodeRenderContext,
  mantisTelemetryCardRect,
} from "../../episodesShared.js";
import type {
  MantisShrimpStrikeState,
} from "../../../types.js";

export function drawMantisTelemetryCard(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: MantisShrimpStrikeState,
  storyT: number,
  w: number,
  h: number
): void {
  const { x: bx, y: by, w: boxW, h: boxH } = mantisTelemetryCardRect(w, h);

  ctx.save();
  ctx.fillStyle = 'rgba(4, 14, 28, 0.80)';
  ctx.strokeStyle = 'rgba(110, 231, 224, 0.24)';
  ctx.lineWidth = 1;
  rctx.roundRect(ctx, bx, by, boxW, boxH, 14);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#38e8ff';
  ctx.font = '800 9.5px Outfit, Nunito, sans-serif';
  ctx.fillText('STRIKE & STRAIN', bx + boxW * 0.5, by + 17);

  // Live Saddle Strain + Double-Impact Waveform Plot
  const sx = bx + 11;
  const sy = by + 25;
  const sw = boxW - 22;
  const sh = 38;
  ctx.save();
  rctx.roundRect(ctx, sx, sy, sw, sh, 8);
  ctx.clip();
  ctx.fillStyle = '#071826';
  ctx.fillRect(sx, sy, sw, sh);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(sx, sy + sh - 5);
  ctx.lineTo(sx + sw, sy + sh - 5);
  ctx.stroke();

  // Amber saddle load curve (24..68 s story)
  const sm = (a: number, b: number, x: number): number => {
    const u = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return u * u * (3 - 2 * u);
  };
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  for (let pxOff = 0; pxOff <= sw; pxOff += 2) {
    const u = pxOff / sw;
    let load = 0;
    if (u <= 0.45) {
      const ch2T = 24 + (u / 0.45) * 24;
      load = sm(27, 43, ch2T);
    } else {
      const su = (u - 0.45) / 0.55;
      load = 1 - sm(0.02, 0.3, su);
    }
    const py = sy + sh - 5 - load * (sh - 13);
    if (pxOff === 0) ctx.moveTo(sx + pxOff, py);
    else ctx.lineTo(sx + pxOff, py);
  }
  ctx.stroke();

  // Twin impact peaks (Hit #1 direct @ su=0.30 + Hit #2 cavitation @ su=0.62)
  ctx.strokeStyle = '#38e8ff';
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  for (let pxOff = 0; pxOff <= sw; pxOff += 2) {
    const u = pxOff / sw;
    let peak = 0;
    if (u >= 0.45) {
      const su = (u - 0.45) / 0.55;
      const h1 = Math.exp(-Math.pow((su - 0.3) / 0.055, 2));
      const h2 = 0.48 * Math.exp(-Math.pow((su - 0.62) / 0.05, 2));
      peak = Math.max(h1, h2);
    }
    const py = sy + sh - 5 - peak * (sh - 10);
    if (pxOff === 0) ctx.moveTo(sx + pxOff, py);
    else ctx.lineTo(sx + pxOff, py);
  }
  ctx.stroke();

  // Live cursor snaps right in Beat 3a, rewinds left in Beat 3b, glides in Beat 3c
  if (ep.chapter === 1 || ep.chapter === 2) {
    const curU =
      ep.chapter === 1
        ? ((storyT - 24) / 24) * 0.45
        : 0.45 + ep.strikeU * 0.55;
    const curX = sx + Math.max(0, Math.min(1, curU)) * sw;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(curX, sy + 2);
    ctx.lineTo(curX, sy + sh - 2);
    ctx.stroke();
  }
  ctx.restore();

  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 1;
  rctx.roundRect(ctx, sx, sy, sw, sh, 8);
  ctx.stroke();

  const loadPct = Math.round(ep.saddleLoad * 100);
  const peakHold = ep.chapter === 2 && ep.ch3Beat === 'real_speed' && ep.strikeU >= 0.95;
  const rows: ReadonlyArray<[string, string, boolean]> = [
    ['Saddle Load', `${loadPct}%`, false],
    ['Club Speed', peakHold ? '23.0 m/s PK' : `${ep.clubSpeedMps.toFixed(1)} m/s`, peakHold],
    ['Impact Force', peakHold ? '1,500 N PK' : `${Math.round(ep.impactForceN).toLocaleString()} N`, peakHold],
    ['Cavitation', peakHold ? '4,700°C PK' : `${Math.round(ep.cavTempC).toLocaleString()}°C`, peakHold],
  ];
  let ry = sy + sh + 17;
  for (const [label, val, isPeak] of rows) {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#9ec2dc';
    ctx.font = '700 10px Nunito, sans-serif';
    ctx.fillText(label, bx + 11, ry);
    ctx.textAlign = 'right';
    ctx.fillStyle = isPeak ? '#fde047' : '#f8fbff';
    ctx.font = '800 11px Nunito, sans-serif';
    ctx.fillText(val, bx + boxW - 11, ry);
    ry += 17;
  }

  const barY = ry - 6;
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  rctx.roundRect(ctx, bx + 11, barY, boxW - 22, 5, 3);
  ctx.fill();
  ctx.fillStyle = ep.saddleLoad > 0.6 ? '#fbbf24' : '#34d399';
  rctx.roundRect(ctx, bx + 11, barY, Math.max(4, (boxW - 22) * ep.saddleLoad), 5, 3);
  ctx.fill();

  const isFlash = ep.flashAlpha > 0.25;
  const isHot = ep.inBulletTime || ep.latchLocked > 0.5 || ep.meralSpread > 0.25;
  const badgeY = barY + 13;
  ctx.fillStyle = isFlash
    ? 'rgba(196, 181, 253, 0.26)'
    : isHot
      ? 'rgba(251, 191, 36, 0.22)'
      : 'rgba(56, 232, 255, 0.14)';
  ctx.strokeStyle = isFlash
    ? 'rgba(253, 224, 71, 0.85)'
    : isHot
      ? 'rgba(251, 191, 36, 0.72)'
      : 'rgba(56, 232, 255, 0.35)';
  const badgeX = bx + 8;
  const badgeW = boxW - 16;
  const innerMaxW = badgeW - 12;
  rctx.roundRect(ctx, badgeX, badgeY, badgeW, 22, 8);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = isFlash ? '#fefce8' : isHot ? '#fef3c7' : '#cffafe';
  const badgeText = ep.phaseLabel.toUpperCase();
  ctx.font = '800 9.5px Nunito, sans-serif';
  const measuredW = ctx.measureText(badgeText).width;
  if (measuredW > innerMaxW && measuredW > 0) {
    const fitPx = Math.max(7.5, Math.floor((9.5 * innerMaxW / measuredW) * 2) / 2);
    ctx.font = `800 ${fitPx}px Nunito, sans-serif`;
  }
  ctx.fillText(badgeText, bx + boxW * 0.5, badgeY + 14, innerMaxW);

  ctx.restore();
}


