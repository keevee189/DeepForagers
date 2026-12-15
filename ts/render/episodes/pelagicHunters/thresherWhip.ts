import {
  EpisodeRenderContext,
  beginHeroInspect,
  endHeroInspect,
  drawReplayPill,
  REWIND_PILL_STYLE,
  SLOW_MO_PILL_STYLE,
} from "../../episodesShared.js";
import {
  computeThresherScreenLayout,
  computeThresherTailLocalPoints,
} from "../../../episodes.js";
import {
  computeEpisodeActorDepth,
  drawDorsalCaustics,
} from "../../depth25d.js";
import {
  computeBodyRepulsionOffset,
  type RepulsorActor,
} from "../../../episodePhysics.js";
import type {
  HoveredTarget,
  ThresherWhipState,
} from "../../../types.js";

/** ~220 schooling sardines laid out on a sunflower spiral (normalized radius 0..1 inside the ball). */
const THRESHER_SARDINES = Array.from({ length: 220 }, (_, i) => ({
  a: i * 2.39996,
  r: Math.sqrt((i + 0.5) / 220),
  spd: 0.95 + (i % 4) * 0.24,
  front: i % 2 === 1,
  flash: i % 7 === 0,
}));


/** The 6 sardines stunned by the strike: offsets (m) around the strike zone where the tail tip enters the ball. */
const THRESHER_STUNNED = Array.from({ length: 6 }, (_, i) => ({
  ox: Math.cos(i * 1.7 + 0.4) * (0.12 + (i % 3) * 0.07),
  oy: Math.sin(i * 1.7 + 0.4) * (0.1 + (i % 2) * 0.08),
  spin: 1.4 + (i % 3) * 0.5,
  homeIdx: 3 + i * 31,
}));


/** School slots handed over to the stunned sardines (skipped in the ball once they are stunned). */
const THRESHER_STUNNED_HOME = new Set(THRESHER_STUNNED.map((s) => s.homeIdx));


/** Loose scales: offsets as a fraction of the ball radius. */
const THRESHER_SCALES = Array.from({ length: 28 }, (_, i) => ({
  ox: Math.sin(i * 7.3) * 0.8,
  oy: Math.cos(i * 4.1) * 0.58,
  phase: i * 0.9,
  sz: 0.012 + (i % 3) * 0.006,
}));


const _thresherSardineSprites = new Map<string, HTMLCanvasElement | null>();


/** Cached countershaded sardine sprite (64 px long master, scaled per frame by drawImage). */
function getThresherSardineSprite(variant: 'silver' | 'flash' | 'stunned'): HTMLCanvasElement | null {
  if (_thresherSardineSprites.has(variant)) return _thresherSardineSprites.get(variant) ?? null;
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 24;
  const g = c.getContext('2d');
  if (!g) {
    _thresherSardineSprites.set(variant, null);
    return null;
  }
  g.translate(34, 12);
  const grad = g.createLinearGradient(0, -7, 0, 7);
  if (variant === 'stunned') {
    grad.addColorStop(0, '#a16207');
    grad.addColorStop(0.45, '#fde68a');
    grad.addColorStop(1, '#fef9c3');
  } else {
    grad.addColorStop(0, variant === 'flash' ? '#64748b' : '#1e3a5f');
    grad.addColorStop(0.4, variant === 'flash' ? '#e2e8f0' : '#93c5fd');
    grad.addColorStop(0.62, '#f8fafc');
    grad.addColorStop(1, '#cbd5e1');
  }
  g.fillStyle = grad;
  g.beginPath();
  g.moveTo(26, 0);
  g.bezierCurveTo(14, -7, -10, -6, -18, 0);
  g.bezierCurveTo(-10, 6, 14, 7, 26, 0);
  g.fill();
  g.fillStyle = variant === 'stunned' ? 'rgba(161, 98, 7, 0.8)' : 'rgba(71, 85, 105, 0.9)';
  g.beginPath();
  g.moveTo(-17, 0);
  g.lineTo(-28, -7);
  g.lineTo(-24, 0);
  g.lineTo(-28, 7);
  g.closePath();
  g.fill();
  // Eye specular
  g.fillStyle = '#0f172a';
  g.beginPath();
  g.arc(18, -1, 1.8, 0, Math.PI * 2);
  g.fill();
  _thresherSardineSprites.set(variant, c);
  return c;
}


/**
 * Renders Episode 9: Pelagic Thresher Shark ("The Underwater Bullwhip") through a close-up lens:
 * a true-scale 3.1 m pelagic thresher, 11.6 cm sardines in a dense ~220-fish ball, the 9-segment
 * scythe tail, pectoral stall, a tail-tip bubble plume, glittering loose scales, X-Ray overlays,
 * and the 0.25× Documentary Slow-Mo Instant Replay treatment. No sky: at 22 m the surface is far
 * above frame, so the top of the frame is a soft down-welling glow with moving light shafts.
 */
export function drawThresherWhipEpisode(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: ThresherWhipState,
  hoveredTarget: HoveredTarget | null,
  time: number,
  width: number,
  height: number,
  xrayAlpha: number
): void {
  ctx.save();
  ep.sceneWidthPx = Math.max(320, width);
  ep.sceneHeightPx = Math.max(320, height);

  const animTime = ep.replayActive ? ep.elapsed * 0.25 : time;
  const tScale = ep.replayActive ? 0.25 : 1.0;
  const swimSway = ep.whipProgress < 0.01 ? Math.sin(animTime * 3.2) * 0.12 : 0;
  const layout = computeThresherScreenLayout(ep, swimSway);
  const P = layout.lens.pxPerM;
  const L = layout.sharkScale;

  // 1. Sunlit 22 m water column: opaque depth gradient, down-welling glow, moving light shafts
  const bg = ctx.createLinearGradient(0, 0, 0, height);
  bg.addColorStop(0, '#1a73ad');
  bg.addColorStop(0.45, '#0d548c');
  bg.addColorStop(1, '#05294d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  const glow = ctx.createLinearGradient(0, 0, 0, height * 0.32);
  glow.addColorStop(0, `rgba(196, 238, 255, ${0.22 + 0.04 * Math.sin(animTime * 0.6)})`);
  glow.addColorStop(1, 'rgba(196, 238, 255, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height * 0.32);

  for (let i = 0; i < 7; i++) {
    const sx = width * (0.06 + i * 0.15) + Math.sin(animTime * 0.45 + i) * 32;
    const sg = ctx.createLinearGradient(sx, 0, sx + 70, height * 0.9);
    sg.addColorStop(0, 'rgba(214, 244, 255, 0.2)');
    sg.addColorStop(1, 'rgba(214, 244, 255, 0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.moveTo(sx - 26, 0);
    ctx.lineTo(sx + 26, 0);
    ctx.lineTo(sx + 115, height * 0.9);
    ctx.lineTo(sx - 50, height * 0.9);
    ctx.closePath();
    ctx.fill();
  }

  // Tier C: distant hazed sardine streaks far behind the hunt (flat, low contrast)
  ctx.fillStyle = 'rgba(148, 197, 233, 0.12)';
  for (let i = 0; i < 14; i++) {
    const hx = ((i * 197.3 + animTime * 9) % (width + 120)) - 60;
    const hy = height * (0.2 + ((i * 0.137) % 0.55));
    ctx.beginPath();
    ctx.ellipse(hx, hy, 5, 1.4, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2. Sardine bait ball (Tier B, cached sprites, back half drawn behind the shark)
  const R = layout.ballRadiusPx;
  const fishLen = layout.sardineLenPx;
  const spriteScale = fishLen / 46;
  const radialPush = 1 + ep.scatterAmt * 1.55;
  const stunnedActive = ep.stunnedCount > 0;
  const drawSprite = (
    sprite: HTMLCanvasElement | null,
    x: number,
    y: number,
    rot: number,
    alpha: number,
    fallback: string,
    depthScale = 1
  ): void => {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(rot);
    if (sprite) {
      ctx.scale(spriteScale * depthScale, spriteScale * depthScale);
      ctx.drawImage(sprite, -34, -12);
    } else {
      ctx.fillStyle = fallback;
      ctx.beginPath();
      ctx.ellipse(0, 0, fishLen * 0.5 * depthScale, fishLen * 0.14 * depthScale, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };
  const sharkRepulsor: RepulsorActor[] = [
    {
      x: layout.sharkX,
      y: layout.sharkY,
      rx: 96 * L,
      ry: 34 * L,
      angle: ep.sharkPitchRad * ep.sharkFacing,
      strength: 52 * L,
      z: 0,
    },
  ];
  const fishPos = (i: number, z = 0) => {
    const f = THRESHER_SARDINES[i]!;
    const ang = f.a + animTime * f.spd * 0.55 * tScale;
    let x = layout.ballX + Math.cos(ang) * f.r * R;
    let y = layout.ballY + Math.sin(ang * 1.08) * f.r * R * 0.72;
    let rot = ang + Math.PI * 0.5;
    // Ch 1–2 depth-gated shark-body herding indentation on the baitball
    const herd = computeBodyRepulsionOffset(x, y, sharkRepulsor, 1.05, z);
    x += herd.dx;
    y += herd.dy;
    // Directional whip-impulse scatter & tumble away from the tail-tip arc
    if (ep.scatterAmt > 0.01) {
      const dxW = x - layout.strikeX;
      const dyW = y - layout.strikeY;
      const dW = Math.hypot(dxW, dyW) || 1;
      const dirPush = ep.scatterAmt * R * (0.85 + 0.7 * f.r);
      x += (dxW / dW) * dirPush;
      y += (dyW / dW) * dirPush * 0.78;
      rot += ep.scatterAmt * Math.sin(i * 1.9 + animTime * 4) * 1.3;
    }
    return { x, y, rot };
  };
  const drawSchool = (front: boolean): void => {
    const silver = getThresherSardineSprite('silver');
    const flash = getThresherSardineSprite('flash');
    for (let i = 0; i < THRESHER_SARDINES.length; i++) {
      const f = THRESHER_SARDINES[i]!;
      if (f.front !== front) continue;
      if (stunnedActive && THRESHER_STUNNED_HOME.has(i)) continue;
      const depth = computeEpisodeActorDepth('thresher_whip', i, 12, 'support');
      const p = fishPos(i, depth.z);
      const fade = (ep.chapter === 3 ? Math.max(0.25, 1 - ((ep.elapsed - 68) / 22) * 0.7) : 1) * depth.alpha * (front ? 1 - 0.45 * xrayAlpha : 1);
      drawSprite(f.flash ? flash : silver, p.x, p.y, p.rot, (front ? 1 : 0.72) * fade, '#dbeafe', depth.scale);
    }
  };
  // Silvery body of the school: soft depth glow so the ball reads as dense, not a scatter of dots
  ctx.save();
  ctx.translate(layout.ballX, layout.ballY);
  ctx.scale(1, 0.72);
  const schoolGlow = ctx.createRadialGradient(0, 0, 0, 0, 0, R * radialPush * 1.05);
  const glowA = 0.2 * (1 - ep.scatterAmt * 0.8);
  schoolGlow.addColorStop(0, `rgba(214, 232, 248, ${glowA})`);
  schoolGlow.addColorStop(0.7, `rgba(186, 214, 240, ${glowA * 0.55})`);
  schoolGlow.addColorStop(1, 'rgba(186, 214, 240, 0)');
  ctx.fillStyle = schoolGlow;
  ctx.beginPath();
  ctx.arc(0, 0, R * radialPush * 1.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  drawSchool(false);

  // Stunned sardines: pulled from their place in the ball to the strike zone, then mouth-proximity Ch 4 harvest + jaw-snap scale puff
  if (stunnedActive) {
    const stunnedSprite = getThresherSardineSprite('stunned');
    const sinkT = ep.chapter === 3 ? (ep.elapsed - 68) / 22 : 0;
    const mouthX = layout.sharkX + Math.cos(ep.sharkPitchRad) * 62 * L * ep.sharkFacing;
    const mouthY = layout.sharkY + Math.sin(ep.sharkPitchRad) * 62 * L + 6 * L;
    THRESHER_STUNNED.forEach((s, idx) => {
      const home = fishPos(s.homeIdx);
      const tx = layout.strikeX + s.ox * P;
      const ty = layout.strikeY + s.oy * P + sinkT * 0.35 * P + Math.sin(animTime * 1.3 + idx) * 0.03 * P;
      const blend = Math.min(1, ep.scatterAmt);
      let x = home.x + (tx - home.x) * blend;
      let y = home.y + (ty - home.y) * blend;
      if (ep.chapter === 3) {
        if (idx < ep.harvestedCount) return;
        const distMouth = Math.hypot(x - mouthX, y - mouthY);
        // Brief glittering jaw-snap scale puff right as the next stunned sardine is scooped into the mouth
        if (idx === ep.harvestedCount && distMouth < 42 * L) {
          ctx.save();
          ctx.fillStyle = 'rgba(248, 250, 252, 0.85)';
          for (let k = 0; k < 5; k++) {
            const ka = animTime * 6 + k * 1.25 + idx;
            ctx.beginPath();
            ctx.arc(mouthX + Math.cos(ka) * (8 + k * 3), mouthY + Math.sin(ka) * (6 + k * 2), 1.6, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
        // Pull approaching target gently toward mouth just before capture
        if (distMouth < 88 * L) {
          const pull = (1 - distMouth / (88 * L)) * 0.45;
          x += (mouthX - x) * pull;
          y += (mouthY - y) * pull;
        }
      }
      drawSprite(stunnedSprite, x, y, animTime * s.spin * (ep.replayActive ? 0.3 : 1) + idx, 1, '#fde68a');
    });
  }

  // 3. Glittering detached scales after the strike
  if ((ep.chapter === 2 && ep.scatterAmt > 0.2) || ep.chapter === 3) {
    for (const sc of THRESHER_SCALES) {
      const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(animTime * (ep.replayActive ? 1.6 : 5.2) + sc.phase));
      ctx.fillStyle = `rgba(248, 250, 252, ${twinkle * 0.85})`;
      ctx.beginPath();
      ctx.ellipse(
        layout.strikeX + sc.ox * R,
        layout.strikeY + sc.oy * R + Math.sin(animTime + sc.phase) * 0.04 * P,
        Math.max(1.2, sc.sz * P),
        Math.max(0.6, sc.sz * P * 0.45),
        animTime + sc.phase,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
  }

  // 4. Pelagic thresher (Tier A) — local art is ~300 units long, scaled to a true 3.1 m
  const thresherInspect = beginHeroInspect(ctx, rctx);
  ctx.save();
  ctx.translate(layout.sharkX, layout.sharkY);
  ctx.scale(L * ep.sharkFacing, L);
  ctx.rotate(ep.sharkPitchRad);

  // Far-side pectoral (behind the body)
  ctx.save();
  ctx.translate(20, 10);
  ctx.rotate(-ep.pectoralFlare * 0.45 + 0.1);
  ctx.fillStyle = '#22354d';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-6, 30, -22, 52);
  ctx.quadraticCurveTo(-18, 20, -14, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Torpedo body: countershaded (dark back, white belly) with a top highlight and rim light
  const bodyGrad = rctx.getCachedGradient('ep_pelagicHunters_327_bodyGrad', () => {
    const g = ctx.createLinearGradient(0, -26, 0, 26);
    g.addColorStop(0, '#1e3a5f');
    g.addColorStop(0.55, '#334155');
    g.addColorStop(1, '#e2e8f0');
    return g;
  });
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(76, 0);
  ctx.quadraticCurveTo(22, -26, -68, -7);
  ctx.lineTo(-68, 7);
  ctx.quadraticCurveTo(20, 24, 76, 0);
  ctx.fill();
  const causticA = 0.28 * (1 - 0.74 * xrayAlpha);
  if (causticA > 0.02) {
    ctx.save();
    ctx.clip();
    drawDorsalCaustics(ctx, animTime, -68, 76, -26, 6, causticA, 2.2);
    ctx.restore();
  }
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.45)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(70, -3);
  ctx.quadraticCurveTo(22, -24, -60, -7);
  ctx.stroke();

  // Tall dorsal fin
  ctx.fillStyle = '#263a54';
  ctx.beginPath();
  ctx.moveTo(8, -19);
  ctx.lineTo(-10, -46);
  ctx.lineTo(-22, -16);
  ctx.closePath();
  ctx.fill();

  // Lower caudal lobe (small)
  ctx.fillStyle = '#475569';
  ctx.beginPath();
  ctx.moveTo(-64, 5);
  ctx.lineTo(-82, 22);
  ctx.lineTo(-56, 7);
  ctx.closePath();
  ctx.fill();

  // Gill slits
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
  ctx.lineWidth = 1.4;
  for (let g = 0; g < 5; g++) {
    ctx.beginPath();
    ctx.moveTo(28 - g * 4, -3);
    ctx.lineTo(27 - g * 4, 8);
    ctx.stroke();
  }

  // Large pelagic eye with specular
  ctx.fillStyle = '#020617';
  ctx.beginPath();
  ctx.arc(56, -5, 4.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#bae6fd';
  ctx.beginPath();
  ctx.arc(57, -6, 1.5, 0, Math.PI * 2);
  ctx.fill();

  // Near-side scythe pectoral fin (stalls the lunge)
  ctx.save();
  ctx.translate(16, 12);
  ctx.rotate(-ep.pectoralFlare * 0.55);
  ctx.fillStyle = xrayAlpha > 0.15 && ep.pectoralFlare > 0.35 ? 'rgba(56, 232, 255, 0.8)' : '#3b516b';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-8, 36, -28, 62);
  ctx.quadraticCurveTo(-24, 24, -18, 0);
  ctx.closePath();
  ctx.fill();
  if (ep.pectoralFlare > 0.45) {
    ctx.strokeStyle = `rgba(186, 230, 253, ${ep.pectoralFlare * 0.55})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(-28, 58, 9, 0.2, Math.PI * 1.55);
    ctx.stroke();
  }
  ctx.restore();

  // X-Ray dorsal spine elastic coil
  if (xrayAlpha > 0.05) {
    ctx.save();
    ctx.globalAlpha = xrayAlpha;
    ctx.strokeStyle = ep.coil > 0.35 ? '#f5b942' : '#38e8ff';
    ctx.lineWidth = 3;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(46, -2);
    ctx.quadraticCurveTo(-12, -10 - ep.coil * 9, -68, 0);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  // 9-segment articulated upper caudal lobe (about half the total length)
  const pts = computeThresherTailLocalPoints(ep.coil, ep.whipProgress, swimSway);
  for (let i = 0; i < pts.length - 1; i++) {
    const f = i / (pts.length - 1);
    ctx.strokeStyle = i % 2 === 0 ? '#475569' : '#64748b';
    ctx.lineWidth = Math.max(2, 10 * (1 - f * 0.78));
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(pts[i]![0], pts[i]![1]);
    ctx.lineTo(pts[i + 1]![0], pts[i + 1]![1]);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.75)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1])));
  ctx.stroke();
  ctx.restore();
  endHeroInspect(ctx, thresherInspect);

  drawSchool(true);

  // 5. Tail-tip bubble plume (seen in some strikes) + faint water ripple where the tip enters the ball
  // (attached to the tail tip, so it follows the 2× Inspect Zoom; the readout text stays 1×)
  const plumeInspect = beginHeroInspect(ctx, rctx, false);
  if (ep.cavitationAlpha > 0.02) {
    ctx.save();
    const rise = ep.cavitationAlpha;
    for (let i = 0; i < 26; i++) {
      const h1 = Math.sin(i * 12.9898) * 43758.5453;
      const h2 = Math.sin(i * 78.233) * 12345.678;
      const jx = (h1 - Math.floor(h1) - 0.5) * 0.5 * P;
      const jy = (h2 - Math.floor(h2) - 0.5) * 0.3 * P;
      const bx = layout.bubbleX + jx + Math.sin(animTime * 4 + i) * 0.015 * P;
      const by = layout.bubbleY + jy - rise * (0.1 + (i % 5) * 0.04) * P;
      ctx.fillStyle = `rgba(255, 255, 255, ${ep.cavitationAlpha * 0.85})`;
      ctx.beginPath();
      ctx.arc(bx, by, Math.max(1.2, (0.008 + (i % 4) * 0.005) * P), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  if (ep.shockwaveProgress > 0 && ep.shockwaveProgress < 1) {
    ctx.strokeStyle = `rgba(186, 230, 253, ${(1 - ep.shockwaveProgress) * 0.32})`;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(layout.strikeX, layout.strikeY, (0.15 + ep.shockwaveProgress * 1.2) * P, 0, Math.PI * 2);
    ctx.stroke();
  }
  endHeroInspect(ctx, plumeInspect);

  // X-Ray: low-pressure pocket at the tail tip + measured peak-speed readout (no pressure figure)
  if (xrayAlpha > 0.05 && ep.cavitationAlpha > 0.02) {
    ctx.save();
    ctx.globalAlpha = xrayAlpha;
    const pocketInspect = beginHeroInspect(ctx, rctx, false);
    for (let r = 1; r <= 2; r++) {
      ctx.strokeStyle = `rgba(56, 232, 255, ${0.5 / r})`;
      ctx.setLineDash([6, 5]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(layout.bubbleX, layout.bubbleY, (0.12 + r * 0.14) * P, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    const pg = ctx.createRadialGradient(layout.tipX, layout.tipY, 2, layout.tipX, layout.tipY, 0.28 * P);
    pg.addColorStop(0, 'rgba(245, 185, 66, 0.6)');
    pg.addColorStop(1, 'rgba(245, 185, 66, 0)');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.arc(layout.tipX, layout.tipY, 0.28 * P, 0, Math.PI * 2);
    ctx.fill();
    endHeroInspect(ctx, pocketInspect);

    // Readout sits beside the plume (left of it) so it never crowds the top HUD or replay pill
    ctx.fillStyle = '#38e8ff';
    ctx.font = '700 12px Outfit, Nunito, sans-serif';
    ctx.textBaseline = 'middle';
    const readout = `PEAK TIP SPEED ${ep.tipSpeedKmh} km/h (${ep.tipSpeedMps} m/s) • BUBBLES MAY FORM`;
    const readoutW = ctx.measureText(readout).width;
    const besideX = layout.bubbleX - Math.max(24, 0.4 * P);
    if (besideX - readoutW >= 12) {
      ctx.textAlign = 'right';
      ctx.fillText(readout, besideX, Math.max(150, layout.bubbleY));
    } else {
      // Narrow screens: centred above the plume, clamped inside the frame
      ctx.textAlign = 'center';
      const cx = Math.min(width - readoutW * 0.5 - 8, Math.max(readoutW * 0.5 + 8, layout.bubbleX));
      ctx.fillText(readout, cx, Math.max(150, layout.bubbleY - Math.max(28, 0.45 * P)));
    }
    ctx.restore();
  }

  // 6. Documentary 0.25× Slow-Mo Replay vignette, rewind glint & top-center pill
  const replayCenterX = Math.min(width * 0.5, width - 178 - 140);
  // Keep the replay/rewind pill below the measured top chrome (the mobile telemetry bar reaches ~104 px)
  if (ep.chapter === 2 && ep.ch3Beat === 'rewind') {
    drawReplayPill(ctx, rctx, '↺  REWINDING STRIKE…', replayCenterX, width, height, {
      ...REWIND_PILL_STYLE,
      minW: 198,
      fill: 'rgba(8, 28, 56, 0.88)',
    });
  } else if (ep.replayActive) {
    const vig = ctx.createRadialGradient(
      width * 0.5,
      height * 0.5,
      Math.min(width, height) * 0.34,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.72
    );
    vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vig.addColorStop(1, 'rgba(2, 12, 28, 0.38)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, width, height);

    drawReplayPill(ctx, rctx, '↺  SLOW-MO REPLAY • 0.25×', replayCenterX, width, height, {
      ...SLOW_MO_PILL_STYLE,
      minW: 228,
      fill: 'rgba(8, 28, 56, 0.88)',
      stroke: 'rgba(245, 185, 66, 0.72)',
      pulseDot: { color: 'rgb(245, 185, 66)', phase: time * 5.2 },
    });
  }

  if (ep.rewindFlash > 0.01) {
    ctx.fillStyle = `rgba(214, 244, 255, ${ep.rewindFlash * 0.24})`;
    ctx.fillRect(0, 0, width, height);
  }

  // 7. Hover halos for all 4 clickable features
  if (hoveredTarget?.kind === 'episode_feature') {
    ctx.save();
    ctx.strokeStyle = '#38e8ff';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    const haloInspect =
      (hoveredTarget.featureId === 'thresher_tail' || hoveredTarget.featureId === 'thresher_pectorals') &&
      beginHeroInspect(ctx, rctx, false);
    ctx.beginPath();
    if (hoveredTarget.featureId === 'thresher_tail') {
      ctx.arc(layout.tipX, layout.tipY, Math.max(30, 26 * L), 0, Math.PI * 2);
    } else if (hoveredTarget.featureId === 'thresher_cavitation') {
      ctx.arc(layout.bubbleX, layout.bubbleY, Math.max(44, 0.4 * P), 0, Math.PI * 2);
    } else if (hoveredTarget.featureId === 'thresher_pectorals') {
      ctx.arc(layout.sharkX + 10 * L * ep.sharkFacing, layout.sharkY + 30 * L, Math.max(28, 26 * L), 0, Math.PI * 2);
    } else if (hoveredTarget.featureId === 'thresher_baitball') {
      ctx.arc(layout.ballX, layout.ballY, Math.max(48, R), 0, Math.PI * 2);
    }
    ctx.stroke();
    endHeroInspect(ctx, haloInspect);
    ctx.setLineDash([]);
    ctx.restore();
  }

  ctx.restore();
}


