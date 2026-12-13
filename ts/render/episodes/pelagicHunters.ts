import {
  EpisodeRenderContext,
  beginHeroInspect,
  heroInspectFor,
  heroInspectT,
  endHeroInspect,
  drawDottedCalloutLeader,
  drawXrayOrganPills,
  drawIconicXrayHeart,
  drawCuttlefishKineticBadge,
  sfClamp01,
  sfLerp,
  sfRamp,
  swordfishThermalRgb,
  swordfishTempPanelRect,
  hammerheadTelemetryCardRect,
  hammerheadTopDownInsetRect,
  type XrayOrganPillInput,
} from "../episodesShared.js";
import {
  computeHammerheadActorScreenCoords,
  computeSailfishActorScreenCoords,
  computeThresherScreenLayout,
  computeThresherTailLocalPoints,
  evaluateHammerheadState,
  evaluateSailfishSlash,
  evaluateSwordfishSquid,
  getEpisodeStoryTime,
  HAMMERHEAD_DURATION_SEC,
  SAILFISH_PACK_SIDES,
  getEpisodeCanvasExclusions,
  sailfishHuntCardAlpha,
  sailfishHuntCardRect,
  sailfishTopViewRect,
  swordfishBillTipLocal,
  SWORDFISH_BULLET_SEC,
  SWORDFISH_HIT_SEC,
} from "../../episodes.js";
import type { SwordfishLayout } from "../../episodes.js";
import { applyHeroInspect } from "../../data.js";
import {
  computeEpisodeActorDepth,
  createBioCloudParticles,
  drawBioBloomLayer,
  drawDorsalCaustics,
  drawEpisodeWaterColumn25d,
  type EpisodeWaterColumnPreset,
} from "../depth25d.js";
import {
  isLandscapePhone,
  type HudRect,
} from "../hudLayout.js";
import {
  computeBodyRepulsionOffset,
  computeBurstPlumePuffs,
  computeWakeTrailPoints,
  type RepulsorActor,
} from "../../episodePhysics.js";
import type {
  HammerheadBreathHoldState,
  HoveredTarget,
  SailfishInvisibleSwordState,
  SwordfishBulletTimeState,
  SwordfishSquidSample,
  ThresherWhipState,
} from "../../types.js";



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
  const hud = rctx.hudLayout;
  const hudTop = hud && hud.viewportW === width && hud.viewportH === height ? hud.topInset : 0;
  const replayPillY = Math.max(94, hudTop + 8);
  if (ep.chapter === 2 && ep.ch3Beat === 'rewind') {
    ctx.save();
    ctx.font = '800 11.5px Outfit, Nunito, sans-serif';
    const label = '↺  REWINDING STRIKE…';
    const pillW = Math.max(198, ctx.measureText(label).width + 28);
    const pillH = 26;
    const pillX = Math.max(12, replayCenterX - pillW * 0.5);
    const pillY = replayPillY;
    ctx.fillStyle = 'rgba(8, 28, 56, 0.88)';
    ctx.strokeStyle = 'rgba(56, 232, 255, 0.85)';
    ctx.lineWidth = 1.4;
    rctx.roundRect(ctx, pillX, pillY, pillW, pillH, 13);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#cffafe';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, pillX + pillW * 0.5, pillY + pillH * 0.5 + 0.5);
    ctx.restore();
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

    // Compact documentary Slow-Mo Replay badge cleanly centered inside HUD safe zone (y = 94)
    ctx.save();
    ctx.font = '800 11.5px Outfit, Nunito, sans-serif';
    const label = '↺  SLOW-MO REPLAY • 0.25×';
    const pillW = Math.max(228, ctx.measureText(label).width + 38);
    const pillH = 28;
    const pillX = Math.max(12, replayCenterX - pillW * 0.5);
    const pillY = replayPillY;
    ctx.fillStyle = 'rgba(8, 28, 56, 0.88)';
    ctx.strokeStyle = 'rgba(245, 185, 66, 0.72)';
    ctx.lineWidth = 1.4;
    rctx.roundRect(ctx, pillX, pillY, pillW, pillH, 14);
    ctx.fill();
    ctx.stroke();

    const pulse = 0.55 + 0.45 * Math.sin(time * 5.2);
    ctx.fillStyle = `rgba(245, 185, 66, ${pulse})`;
    ctx.beginPath();
    ctx.arc(pillX + 16, pillY + pillH * 0.5, 4.0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fef3c7';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, pillX + pillW * 0.5 + 7, pillY + pillH * 0.5 + 0.5);
    ctx.restore();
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


// ---------------------------------------------------------------------------
// 13. Swordfish — "Bullet-Time at Midnight"
// Vertical tracking close-up: the scene camera follows the swordfish from the sunrise surface down to
// ~500 m. Scene depths are real metres drawn at `ep.scenePxPerM`, with `ep.cameraDepthM` on the global
// camera's anchor line. Ch 3 adds two "vision" passes: cold-eye stutter and warm-eye bullet-time.
// ---------------------------------------------------------------------------

function sfHash(i: number, k: number): number {
  const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return v - Math.floor(v);
}

function sfSmooth(a: number, b: number, t: number): number {
  const u = sfClamp01((t - a) / (b - a));
  return u * u * (3 - 2 * u);
}

const SF_WATER_STOPS: readonly (readonly [number, readonly [number, number, number]])[] = [
  [0, [56, 189, 248]],
  [40, [3, 105, 161]],
  [140, [30, 58, 138]],
  [260, [30, 27, 75]],
  [380, [12, 10, 34]],
  [500, [5, 4, 15]],
];

function sfThermal(tempC: number, alpha = 1): string {
  const [r, g, b] = swordfishThermalRgb(tempC);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function sfWater(depthM: number): string {
  const [r, g, b] = sfRamp(SF_WATER_STOPS, depthM);
  return `rgb(${r}, ${g}, ${b})`;
}

/** Darkens a hex colour toward the deep-water navy as sunlight fades (`dim` 0..1). */
function sfShade(hex: string, dim: number): string {
  const n = parseInt(hex.slice(1), 16);
  const k = dim * 0.55;
  const r = Math.round(sfLerp((n >> 16) & 255, 11, k));
  const g = Math.round(sfLerp((n >> 8) & 255, 16, k));
  const b = Math.round(sfLerp(n & 255, 32, k));
  return `rgb(${r}, ${g}, ${b})`;
}


const SF_SNOW = Array.from({ length: 110 }, (_, i) => ({ x: sfHash(i, 1), y: sfHash(i, 2), s: 0.6 + sfHash(i, 3) * 1.6, p: 0.5 + sfHash(i, 4) * 0.8 }));

const SF_DSL = Array.from({ length: 140 }, (_, i) => ({ x: sfHash(i, 5), dyM: (sfHash(i, 6) - 0.5) * 50, ph: sfHash(i, 7) * 6.28, s: 0.8 + sfHash(i, 8) * 1.4, sp: 0.4 + sfHash(i, 9) }));

const SF_SPARKS = Array.from({ length: 40 }, (_, i) => ({ a: sfHash(i, 20) * 6.28, v: 60 + sfHash(i, 21) * 220, s: 1 + sfHash(i, 22) * 2.2 }));


function sfPill(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  x: number,
  y: number,
  text: string,
  bg: string,
  fg: string,
  width: number
): void {
  ctx.font = '800 13px system-ui, -apple-system, sans-serif';
  const w = ctx.measureText(text).width + 22;
  const px = Math.max(8, Math.min(width - w - 8, x - w / 2));
  ctx.fillStyle = bg;
  rctx.roundRect(ctx, px, y - 14, w, 26, 13);
  ctx.fill();
  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, px + w / 2, y - 1);
  ctx.textBaseline = 'alphabetic';
}


/** Swordfish body-local point → screen (body-length units, facing +x, +y down). */
function sfLocalToScreen(ep: SwordfishBulletTimeState, sx: number, sy: number, lx: number, ly: number): { x: number; y: number } {
  const L = ep.bodyLengthPx;
  const c = Math.cos(ep.pitchRad);
  const s = Math.sin(ep.pitchRad);
  return { x: sx + lx * L * c - ly * L * s, y: sy + lx * L * s + ly * L * c };
}


function sfBodyPath(): Path2D {
  const b = new Path2D();
  b.moveTo(0.215, -0.012);
  b.bezierCurveTo(0.16, -0.06, 0.0, -0.074, -0.15, -0.05);
  b.bezierCurveTo(-0.27, -0.03, -0.34, -0.015, -0.385, -0.01);
  b.lineTo(-0.385, 0.01);
  b.bezierCurveTo(-0.3, 0.022, -0.15, 0.056, 0.0, 0.058);
  b.bezierCurveTo(0.12, 0.055, 0.185, 0.035, 0.215, 0.014);
  b.closePath();
  return b;
}


/**
 * Draws the swordfish in body-local units (L = bill tip to tail). The crescent tail's side-to-side sweep and
 * the sideways slash are both seen from the side as foreshortening, not as up-down motion.
 */
function sfDrawSwordfish(
  ctx: CanvasRenderingContext2D,
  ep: SwordfishBulletTimeState,
  sx: number,
  sy: number,
  xrayAlpha: number,
  dim: number,
  ambSec: number
): void {
  const L = ep.bodyLengthPx;
  const px = 1 / Math.max(1, L);
  const xa = sfClamp01(xrayAlpha);
  const skinFade = 1 - xa * 0.74;
  // Fin/tail/heater motion runs on the ambient clock so the fish stays alive during narration holds
  const s = ambSec;
  const Tb = ep.bodyTempC;
  const Te = ep.eyeTempC;
  const coldFactor = sfClamp01((24 - Tb) / 17);
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(ep.pitchRad);
  ctx.scale(L, L);
  ctx.lineJoin = 'round';
  const rim = 'rgba(165, 243, 252, 0.35)';
  const finCol = sfShade('#3b2552', dim);
  const xrayRim = 'rgba(138, 232, 255, 0.78)';
  const xrayFinFill = 'rgba(54, 98, 152, 0.32)';

  // Crescent tail (lateral sweep → foreshortening + shading)
  const effort = ep.tailEffort;
  const sweep = Math.sin(s * (8 + 10 * effort)) * (0.35 + 0.45 * effort);
  ctx.save();
  ctx.translate(-0.385, 0);
  ctx.scale(Math.cos(sweep), 1);
  const tail = new Path2D();
  tail.moveTo(0.01, -0.01);
  tail.quadraticCurveTo(-0.04, -0.08, -0.115, -0.155);
  tail.quadraticCurveTo(-0.07, -0.055, -0.045, 0);
  tail.quadraticCurveTo(-0.07, 0.055, -0.115, 0.155);
  tail.quadraticCurveTo(-0.04, 0.08, 0.01, 0.01);
  tail.closePath();
  ctx.save();
  ctx.globalAlpha *= skinFade;
  ctx.fillStyle = finCol;
  ctx.fill(tail);
  ctx.fillStyle = `rgba(0, 0, 0, ${0.35 * Math.abs(Math.sin(sweep))})`;
  ctx.fill(tail);
  ctx.strokeStyle = rim;
  ctx.lineWidth = 0.003;
  ctx.stroke(tail);
  ctx.restore();
  if (xa > 0.02) {
    ctx.save();
    ctx.globalAlpha *= xa;
    ctx.fillStyle = xrayFinFill;
    ctx.fill(tail);
    ctx.strokeStyle = xrayRim;
    ctx.lineWidth = 1.6 * px;
    ctx.stroke(tail);
    // Subtle caudal fin rays
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.48)';
    ctx.lineWidth = 1.1 * px;
    for (const sign of [-1, 1]) {
      for (let r = 0; r < 3; r++) {
        ctx.beginPath();
        ctx.moveTo(-0.008, sign * 0.006);
        ctx.lineTo(-0.06 - r * 0.018, sign * (0.045 + r * 0.04));
        ctx.stroke();
      }
    }
    ctx.restore();
  }
  ctx.restore();

  // Far-side pectoral
  ctx.save();
  ctx.globalAlpha *= skinFade;
  ctx.fillStyle = sfShade('#271a3a', dim);
  ctx.beginPath();
  ctx.moveTo(0.12, 0.03);
  ctx.quadraticCurveTo(0.06, 0.08, 0.035, 0.11);
  ctx.quadraticCurveTo(0.07, 0.06, 0.1, 0.04);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Tall sickle first dorsal, small second dorsal and anal fins
  const dorsal = new Path2D();
  dorsal.moveTo(0.125, -0.056);
  dorsal.quadraticCurveTo(0.105, -0.14, 0.05, -0.19);
  dorsal.quadraticCurveTo(0.065, -0.11, 0.02, -0.07);
  dorsal.closePath();
  const anal = new Path2D();
  anal.moveTo(-0.03, 0.056);
  anal.quadraticCurveTo(-0.06, 0.09, -0.095, 0.105);
  anal.quadraticCurveTo(-0.08, 0.07, -0.08, 0.05);
  anal.closePath();

  ctx.save();
  ctx.globalAlpha *= skinFade;
  ctx.fillStyle = finCol;
  ctx.fill(dorsal);
  ctx.strokeStyle = rim;
  ctx.lineWidth = 0.003;
  ctx.stroke(dorsal);
  for (const sign of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(-0.325, 0.017 * sign);
    ctx.lineTo(-0.35, 0.044 * sign);
    ctx.lineTo(-0.345, 0.015 * sign);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fill(anal);
  ctx.restore();

  if (xa > 0.02) {
    ctx.save();
    ctx.globalAlpha *= xa;
    ctx.fillStyle = xrayFinFill;
    ctx.strokeStyle = xrayRim;
    ctx.lineWidth = 1.5 * px;
    ctx.fill(dorsal);
    ctx.stroke(dorsal);
    ctx.fill(anal);
    ctx.stroke(anal);
    // Sickle dorsal fin rays
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.5)';
    ctx.lineWidth = 1.1 * px;
    for (let r = 0; r < 5; r++) {
      const f = r / 4;
      const bx = sfLerp(0.11, 0.035, f);
      const by = sfLerp(-0.058, -0.068, f);
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(sfLerp(0.062, 0.042, f), sfLerp(-0.17, -0.1, f));
      ctx.stroke();
    }
    ctx.restore();
  }

  // Flat bill (foreshortened by the sideways swing)
  const tip = swordfishBillTipLocal(ep.bladeYawRad);
  const bill = new Path2D();
  bill.moveTo(0.205, -0.013);
  bill.lineTo(tip.x, tip.y);
  bill.lineTo(0.205, 0.006);
  bill.closePath();
  ctx.save();
  ctx.globalAlpha *= skinFade;
  ctx.fillStyle = sfShade('#4b4a63', dim);
  ctx.fill(bill);
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.45)';
  ctx.lineWidth = 0.0025;
  ctx.beginPath();
  ctx.moveTo(0.205, -0.013);
  ctx.lineTo(tip.x, tip.y);
  ctx.stroke();
  ctx.restore();
  if (xa > 0.02) {
    ctx.save();
    ctx.globalAlpha *= xa;
    ctx.fillStyle = 'rgba(54, 98, 152, 0.28)';
    ctx.fill(bill);
    ctx.strokeStyle = xrayRim;
    ctx.lineWidth = 1.5 * px;
    ctx.stroke(bill);
    // Premaxilla sword-bill bone core running cleanly down the slashing blade
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.85)';
    ctx.lineWidth = 2.4 * px;
    ctx.beginPath();
    ctx.moveTo(0.19, -0.006);
    ctx.lineTo(tip.x, tip.y);
    ctx.stroke();
    ctx.restore();
  }

  // Body
  const body = sfBodyPath();
  ctx.save();
  ctx.globalAlpha *= skinFade;
  const gr = ctx.createLinearGradient(0, -0.075, 0, 0.06);
  gr.addColorStop(0, sfShade('#2e1a45', dim));
  gr.addColorStop(0.35, sfShade('#5b4a80', dim));
  gr.addColorStop(0.65, sfShade('#a8a9c8', dim));
  gr.addColorStop(1, sfShade('#d9dceb', dim));
  ctx.fillStyle = gr;
  ctx.fill(body);
  ctx.strokeStyle = rim;
  ctx.lineWidth = 0.003;
  ctx.stroke(body);
  // Lateral line, caudal keel, gill arc
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.18)';
  ctx.lineWidth = 0.002;
  ctx.beginPath();
  ctx.moveTo(0.12, -0.02);
  ctx.bezierCurveTo(0.0, -0.03, -0.2, -0.01, -0.38, 0);
  ctx.stroke();
  ctx.fillStyle = finCol;
  ctx.beginPath();
  ctx.ellipse(-0.36, 0, 0.025, 0.006, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(15, 10, 30, 0.5)';
  ctx.lineWidth = 0.003;
  ctx.beginPath();
  ctx.arc(0.2, 0.0, 0.06, Math.PI * 0.72, Math.PI * 1.22);
  ctx.stroke();
  ctx.restore();

  // Short toothless lower jaw
  ctx.save();
  ctx.translate(0.17, 0.016);
  ctx.rotate(ep.jawOpen);
  ctx.save();
  ctx.globalAlpha *= skinFade;
  ctx.fillStyle = sfShade('#9a9bb5', dim);
  ctx.beginPath();
  ctx.moveTo(0, -0.004);
  ctx.lineTo(0.065, -0.006);
  ctx.lineTo(0, 0.008);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  if (xa > 0.02) {
    ctx.save();
    ctx.globalAlpha *= xa;
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.72)';
    ctx.lineWidth = 1.6 * px;
    ctx.beginPath();
    ctx.moveTo(0, 0.002);
    ctx.lineTo(0.06, -0.004);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();

  // Radiographic X-Ray Body: translucent cyan glass shell, full teleost skeleton, cold gills/heart/aorta & warm cranial heater
  if (xa > 0.02) {
    ctx.save();
    ctx.globalAlpha *= xa;

    // Layer 1: Translucent cyan glass hull + soft low-alpha thermal wash (cold body vs warm head)
    ctx.fillStyle = 'rgba(54, 98, 152, 0.24)';
    ctx.fill(body);
    const thermWash = ctx.createLinearGradient(0.22, 0, -0.38, 0);
    thermWash.addColorStop(0, sfThermal(sfLerp(Tb, Te, 0.35), 0.22));
    thermWash.addColorStop(0.25, sfThermal(Tb, 0.18));
    thermWash.addColorStop(1, sfThermal(Tb - 0.5, 0.14));
    ctx.fillStyle = thermWash;
    ctx.fill(body);
    ctx.strokeStyle = xrayRim;
    ctx.lineWidth = 1.9 * px;
    ctx.stroke(body);

    // Layer 3: Full Teleost Skeleton (skull, segmented vertebral column, 9 curved ribs)
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.62)';
    ctx.lineWidth = 2.1 * px;
    ctx.setLineDash([0.015, 0.007]);
    ctx.beginPath();
    ctx.moveTo(0.14, -0.016);
    ctx.quadraticCurveTo(-0.08, -0.024, -0.375, 0);
    ctx.stroke();
    ctx.setLineDash([]);

    // Cranial skull contour
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.65)';
    ctx.lineWidth = 1.6 * px;
    ctx.beginPath();
    ctx.moveTo(0.195, -0.01);
    ctx.quadraticCurveTo(0.155, -0.048, 0.1, -0.042);
    ctx.stroke();

    // 9 curved ribs cradling the body cavity
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.5)';
    ctx.lineWidth = 1.35 * px;
    for (let r = 0; r < 9; r++) {
      const rx = -0.17 + r * 0.03;
      const depth = 0.046 - Math.abs(r - 4) * 0.0055;
      ctx.beginPath();
      ctx.moveTo(rx, -0.022);
      ctx.quadraticCurveTo(rx - 0.01, 0.004, rx + 0.006, depth);
      ctx.stroke();
    }

    // Layer 4a: Red Aerobic Cruise Muscle band along the lateral line
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(159, 18, 57, 0.58)';
    ctx.lineWidth = 0.014;
    ctx.beginPath();
    ctx.moveTo(-0.34, -0.001);
    ctx.quadraticCurveTo(-0.14, -0.016, 0.03, -0.012);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.5)';
    ctx.lineWidth = 0.005;
    ctx.stroke();

    // Layer 4b: Translucent silvery-cyan Swim Bladder beneath the spine
    ctx.fillStyle = 'rgba(186, 230, 253, 0.24)';
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.65)';
    ctx.lineWidth = 1.15 * px;
    ctx.beginPath();
    ctx.ellipse(-0.055, -0.006, 0.072, 0.013, -0.03, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Layer 4c: Dorsal Aorta (shifts from warm crimson at surface -> chilled icy cyan at 500 m!)
    const aoR = Math.round(sfLerp(244, 56, coldFactor));
    const aoG = Math.round(sfLerp(63, 189, coldFactor));
    const aoB = Math.round(sfLerp(94, 248, coldFactor));
    ctx.strokeStyle = `rgba(${aoR}, ${aoG}, ${aoB}, 0.82)`;
    ctx.lineWidth = 2.1 * px;
    ctx.beginPath();
    ctx.moveTo(0.115, 0.02);
    ctx.quadraticCurveTo(0.05, -0.006, -0.32, 0);
    ctx.stroke();

    // Layer 4d: Cold Gill Arches (shows ambient icy seawater chilling blood before it enters the body!)
    const gR = Math.round(sfLerp(251, 56, coldFactor));
    const gG = Math.round(sfLerp(113, 189, coldFactor));
    const gB = Math.round(sfLerp(133, 248, coldFactor));
    ctx.strokeStyle = `rgba(${gR}, ${gG}, ${gB}, 0.88)`;
    ctx.lineWidth = 2.2 * px;
    for (let g = 0; g < 3; g++) {
      const gx = 0.132 - g * 0.011;
      ctx.beginPath();
      ctx.arc(gx + 0.026, 0.002, 0.032 - g * 0.002, Math.PI * 0.74, Math.PI * 1.24);
      ctx.stroke();
    }

    // Layer 4e: 2-Chambered Fish Heart right behind the gills (iconic `#ff3b5c` heart + rhythmic beat)
    const heartBeat = Math.pow(Math.max(0, Math.sin(s * 3.8)), 6);
    drawIconicXrayHeart(ctx, 0.095, 0.024, 0.014, heartBeat, px);

    // Layer 4f: Hero Cranial Showcase — Warm Halo, Countercurrent Rete Mirabile, Eye Heater & Warm Brain
    const halo = ctx.createRadialGradient(0.15, -0.025, 0.004, 0.15, -0.025, 0.075);
    halo.addColorStop(0, sfThermal(Te, 0.72));
    halo.addColorStop(1, sfThermal(Te, 0));
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0.15, -0.025, 0.075, 0, Math.PI * 2);
    ctx.fill();

    // Countercurrent rete mirabile heat exchanger (warm red & cold blue intertwined coils)
    for (let k = 0; k < 2; k++) {
      ctx.strokeStyle = k ? 'rgba(56, 189, 248, 0.92)' : 'rgba(239, 68, 68, 0.95)';
      ctx.lineWidth = 2.2 * px;
      ctx.beginPath();
      for (let j = 0; j <= 20; j++) {
        const u = j / 20;
        const x = sfLerp(0.125, 0.035, u);
        const y = sfLerp(-0.02, 0.01, u) + Math.sin(u * 18 + k * Math.PI) * 0.004 + (k ? 0.005 : 0);
        if (j) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
      }
      ctx.stroke();
    }

    // Pulsing cranial eye-heater organ (modified superior rectus muscle)
    const pulse = 0.5 + 0.5 * Math.sin(s * 5);
    const hg = ctx.createRadialGradient(0.135, -0.03, 0.002, 0.135, -0.03, 0.026);
    hg.addColorStop(0, `rgba(253, 224, 71, ${0.85 + pulse * 0.15})`);
    hg.addColorStop(0.5, 'rgba(239, 68, 68, 0.95)');
    hg.addColorStop(1, 'rgba(127, 29, 29, 0.9)');
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.ellipse(0.135, -0.03, 0.024 * (1 + pulse * 0.08), 0.012, -0.2, 0, Math.PI * 2);
    ctx.fill();

    // Warm brain highlight
    ctx.fillStyle = 'rgba(244, 114, 182, 0.42)';
    ctx.strokeStyle = 'rgba(244, 114, 182, 0.95)';
    ctx.lineWidth = 1.4 * px;
    ctx.beginPath();
    ctx.ellipse(0.118, -0.045, 0.016, 0.0085, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  // Near-side pectoral
  const pec = new Path2D();
  pec.moveTo(0.13, 0.03);
  pec.quadraticCurveTo(0.07, 0.085, 0.02, 0.12);
  pec.quadraticCurveTo(0.07, 0.07, 0.105, 0.04);
  pec.closePath();
  ctx.save();
  ctx.globalAlpha *= skinFade;
  ctx.fillStyle = finCol;
  ctx.fill(pec);
  ctx.strokeStyle = rim;
  ctx.lineWidth = 0.0025;
  ctx.stroke(pec);
  ctx.restore();
  if (xa > 0.02) {
    ctx.save();
    ctx.globalAlpha *= xa;
    ctx.fillStyle = xrayFinFill;
    ctx.fill(pec);
    ctx.strokeStyle = xrayRim;
    ctx.lineWidth = 1.4 * px;
    ctx.stroke(pec);
    ctx.restore();
  }

  // Giant eye (glows gold in bullet-time; warm retina tint in X-Ray)
  const ex = 0.165;
  const ey = -0.018;
  if (ep.bulletAmt > 0) {
    const glow = ctx.createRadialGradient(ex, ey, 0.01, ex, ey, 0.06);
    glow.addColorStop(0, `rgba(251, 191, 36, ${0.6 * ep.bulletAmt})`);
    glow.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(ex, ey, 0.06, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = xa > 0.35 ? sfThermal(Te) : '#c7d2fe';
  ctx.beginPath();
  ctx.arc(ex, ey, 0.021, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = xa > 0.35 ? 'rgba(15, 23, 42, 0.8)' : '#1e3a8a';
  ctx.beginPath();
  ctx.arc(ex + 0.002, ey, 0.015, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#020617';
  ctx.beginPath();
  ctx.arc(ex + 0.003, ey, 0.009, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.arc(ex + 0.008, ey - 0.006, 0.004, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}


/** Draws one firefly squid at screen `(x, y)`: arms trailing (mantle-first jetting) and cyan photophores. */
function sfDrawSquid(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  q: SwordfishSquidSample,
  sizePx: number,
  alpha: number,
  sceneSec: number,
  i: number,
  cold = false
): void {
  if (alpha <= 0.01) return;
  const S = sizePx * q.size;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(q.angleRad);
  ctx.globalAlpha *= alpha;
  ctx.strokeStyle = cold ? 'rgba(186, 198, 220, 0.45)' : 'rgba(251, 207, 232, 0.55)';
  ctx.lineWidth = Math.max(1, S * (cold ? 0.08 : 0.05));
  ctx.lineCap = 'round';
  for (let k = 0; k < 6; k++) {
    const off = (k - 2.5) * 0.05 * S;
    const w = Math.sin(sceneSec * 6 + k + i) * 0.08 * S * (1 - q.jet);
    ctx.beginPath();
    ctx.moveTo(-0.45 * S, off * 0.6);
    ctx.quadraticCurveTo(-0.75 * S, off + w, -(1.05 - q.jet * 0.15) * S, off * 0.4 + w * 1.5);
    ctx.stroke();
  }
  ctx.fillStyle = cold ? 'rgba(170, 180, 205, 0.42)' : 'rgba(244, 114, 182, 0.45)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 0.5 * S, 0.17 * S * (1 - 0.2 * q.jet), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0.28 * S, 0);
  ctx.lineTo(0.5 * S, -0.16 * S);
  ctx.lineTo(0.5 * S, 0.16 * S);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = cold ? 'rgba(220, 226, 240, 0.5)' : 'rgba(253, 242, 248, 0.6)';
  ctx.beginPath();
  ctx.ellipse(-0.42 * S, 0, 0.09 * S, 0.12 * S, 0, 0, Math.PI * 2);
  ctx.fill();
  for (let k = 0; k < 5; k++) {
    const px = (-0.3 + k * 0.17) * S;
    const py = (k % 2 ? -0.06 : 0.07) * S;
    const tw = q.lights * (0.65 + 0.35 * Math.sin(sceneSec * 3 + k * 1.7 + i));
    ctx.fillStyle = cold ? `rgba(148, 178, 210, ${0.22 * tw})` : `rgba(34, 211, 238, ${0.25 * tw})`;
    ctx.beginPath();
    ctx.arc(px, py, S * 0.13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = cold ? `rgba(226, 232, 240, ${0.7 * tw})` : `rgba(207, 250, 254, ${0.95 * tw})`;
    ctx.beginPath();
    ctx.arc(px, py, Math.max(1, S * 0.035), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}


const SWORDFISH_BIO_CLOUD = createBioCloudParticles(16);
const HAMMERHEAD_BIO_CLOUD = createBioCloudParticles(18);

function swordfishWaterPreset(depthM: number): EpisodeWaterColumnPreset {
  if (depthM < 80) return 'pelagicSunlit';
  if (depthM < 350) return 'twilight';
  return 'midnight';
}

function hammerheadWaterPreset(depthM: number): EpisodeWaterColumnPreset {
  if (depthM < 80) return 'pelagicSunlit';
  if (depthM < 400) return 'twilight';
  return 'midnight';
}

/**
 * Episode 13 full-frame renderer (dedicated pipeline: draws its own sky and water column).
 * `xrayAlpha` crossfades the thermal camera over the natural swordfish.
 */
export function drawSwordfishBulletTimeEpisode(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: SwordfishBulletTimeState,
  hoveredTarget: HoveredTarget | null,
  cameraX: number,
  cameraDepth: number,
  pxPerMeter: number,
  time: number,
  width: number,
  height: number,
  xrayAlpha: number
): void {
  // Story clock (stretched per chapter to fit the narration); see computeSwordfishStoryTime
  const t = ep.storyTimeSec;
  const PXM = ep.scenePxPerM;
  const L = ep.bodyLengthPx;
  const s = ep.sceneTimeSec;
  const layout: SwordfishLayout = { sceneWidthPx: ep.sceneWidthPx, bodyLengthPx: L, scenePxPerM: PXM };
  const anchorY = rctx.depthToY(0, cameraDepth, pxPerMeter);
  const sceneY = (depthM: number): number => anchorY + (depthM - ep.cameraDepthM) * PXM;
  const fishD = Math.max(0, ep.fishDepthM);
  const light = Math.exp(-fishD / 45);
  const dim = 1 - light;
  const cold = ep.visionMode === 'cold_eye';
  const bullet = ep.visionMode === 'bullet_time';
  // A cold eye only "sees" moving things a few times a second
  const sEye = cold ? Math.floor(s * 4) / 4 : s;
  // Ambient clock: scene time plus any time the episode spent held at a chapter boundary waiting for the
  // narration (`time` keeps running during a hold, `elapsed` does not; both stop on pause). Decorative motion
  // (water, snow, sparkles, fins, tentacles, lights) uses it so a hold never looks like a frozen frame.
  const amb = s + (time - ep.elapsed);
  const ambEye = cold ? Math.floor(amb * 4) / 4 : amb;

  ctx.save();

  // 1. Water column coloured by depth
  const topD = ep.cameraDepthM + (0 - anchorY) / PXM;
  const botD = ep.cameraDepthM + (height - anchorY) / PXM;
  const wg = ctx.createLinearGradient(0, 0, 0, height);
  for (let k = 0; k <= 8; k++) wg.addColorStop(k / 8, sfWater(sfLerp(topD, botD, k / 8)));
  ctx.fillStyle = wg;
  ctx.fillRect(0, 0, width, height);

  // 2. Sunrise sky above the surface
  const surfY = sceneY(0);
  if (surfY > 0) {
    const sky = ctx.createLinearGradient(0, 0, 0, surfY);
    sky.addColorStop(0, '#7dd3fc');
    sky.addColorStop(0.7, '#fed7aa');
    sky.addColorStop(1, '#fdba74');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, surfY);
    const sunX = width * 0.62;
    const sun = ctx.createRadialGradient(sunX, surfY, 4, sunX, surfY, height * 0.3);
    sun.addColorStop(0, 'rgba(255, 247, 200, 1)');
    sun.addColorStop(0.12, 'rgba(255, 214, 140, 0.8)');
    sun.addColorStop(1, 'rgba(255, 214, 140, 0)');
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, width, surfY);
    ctx.fillStyle = '#fff7d6';
    ctx.beginPath();
    ctx.arc(sunX, surfY, Math.min(width, height) * 0.035, Math.PI, 0);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 0; x <= width; x += 10) {
      const y = surfY + Math.sin(x * 0.02 + amb * 1.6) * 3;
      if (x) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    }
    ctx.stroke();
  }
  // Sun shafts fade with depth
  if (light > 0.02) {
    const top = Math.max(0, surfY);
    for (let i = 0; i < 6; i++) {
      const sx = width * (0.3 + i * 0.13) + Math.sin(amb * 0.3 + i) * 24;
      const sg = ctx.createLinearGradient(0, top, 0, height);
      sg.addColorStop(0, `rgba(255, 236, 190, ${0.2 * light})`);
      sg.addColorStop(1, 'rgba(255, 236, 190, 0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.moveTo(sx - 20, top);
      ctx.lineTo(sx + 20, top);
      ctx.lineTo(sx - 60, height);
      ctx.lineTo(sx - 160, height);
      ctx.closePath();
      ctx.fill();
    }
  }

  const fx = ep.fishX - cameraX;
  const fy = sceneY(ep.fishDepthM);
  const sfPreset = swordfishWaterPreset(fishD);
  drawEpisodeWaterColumn25d(ctx, rctx, {
    width,
    height,
    time: ambEye,
    pass: 'bg',
    preset: sfPreset,
    xrayAlpha,
    cameraX,
    cameraDepth: ep.cameraDepthM,
    pxPerMeter: PXM,
    surfaceY: surfY,
  });
  const slashRec = -ep.bladeYawRad * L * 0.045;
  const sfBillLocal = swordfishBillTipLocal(ep.bladeYawRad);
  const billTipX = fx + sfBillLocal.x * L;
  const billTipY = fy + slashRec + sfBillLocal.y * L;

  // 3. Marine snow streaming upward + tangential swirl around the slashing bill & body
  const scroll = ep.cameraDepthM * PXM;
  const streakAmt = t > 3 && t < 22 ? sfSmooth(3, 8, t) * (1 - sfSmooth(18, 22, t)) : 0;
  const snowRepulsors: RepulsorActor[] = [
    { x: fx + L * 0.12, y: fy + slashRec, rx: L * 0.38, ry: L * 0.16, strength: 30 },
  ];
  if (Math.abs(ep.bladeYawRad) > 0.03) {
    snowRepulsors.push({
      x: billTipX,
      y: billTipY,
      rx: L * 0.26,
      ry: L * 0.22,
      vx: Math.sin(ep.bladeYawRad) * 140,
      vy: Math.cos(ep.bladeYawRad) * 110,
      strength: 44 * Math.min(1, Math.abs(ep.bladeYawRad) * 2.5),
    });
  }
  ctx.fillStyle = ctx.strokeStyle = `rgba(220, 230, 255, ${0.18 + 0.25 * light})`;
  for (const m of SF_SNOW) {
    const baseMx = (((m.x * width - ambEye * 26 * m.p) % width) + width) % width;
    const baseMy = (((m.y * height * 1.5 - scroll * m.p) % height) + height) % height;
    const rep = computeBodyRepulsionOffset(baseMx, baseMy, snowRepulsors, 1.0);
    const swirlX = rep.intensity > 0.05 ? -rep.dy * 0.35 * Math.sign(ep.bladeYawRad || 1) : 0;
    const swirlY = rep.intensity > 0.05 ? rep.dx * 0.35 * Math.sign(ep.bladeYawRad || 1) : 0;
    const mx = baseMx + rep.dx + swirlX;
    const my = baseMy + rep.dy + swirlY;
    const streak = Math.min(28, 56 * m.p * streakAmt);
    if (streak > 1) {
      ctx.lineWidth = m.s * 0.7;
      ctx.beginPath();
      ctx.moveTo(mx, my);
      ctx.lineTo(mx, my + streak);
      ctx.stroke();
    } else {
      ctx.fillRect(mx, my, m.s, m.s);
    }
  }

  // 4. Deep scattering layer (the "food elevator") sinking with the dawn
  const span = width + 40;
  for (const d0 of SF_DSL) {
    const x = (((d0.x * span - ambEye * 9 * d0.sp) % span) + span) % span - 20;
    const y = sceneY(ep.scatteringLayerDepthM + d0.dyM * 0.4) + Math.sin(ambEye * d0.sp + d0.ph) * 6;
    if (y < -10 || y > height + 10) continue;
    const tw = 0.5 + 0.5 * Math.sin(ambEye * 2.4 * d0.sp + d0.ph * 3);
    ctx.fillStyle = `rgba(110, 231, 183, ${(0.15 + 0.5 * tw) * (0.4 + 0.6 * dim)})`;
    ctx.beginPath();
    ctx.arc(x, y, d0.s, 0, Math.PI * 2);
    ctx.fill();
  }

  // 5. Depth ruler (left edge; the temperature panel sits on the right)
  ctx.font = '700 11px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'left';
  for (let d = Math.max(0, Math.ceil(topD / 25) * 25); d <= botD; d += 25) {
    const y = sceneY(d);
    const major = d % 100 === 0;
    ctx.strokeStyle = `rgba(255, 255, 255, ${major ? 0.45 : 0.2})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(major ? 18 : 9, y);
    ctx.stroke();
    if (major) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.fillText(`${d} m`, 22, y + 4);
    }
  }

  // 6. Firefly squid school (+ pre-strike bow startle, staggered blade-contact spin & fleeing ink puffs)
  const squidPx = L * 0.075;
  const bowRepulsor: RepulsorActor[] = [
    { x: fx + L * 0.28, y: fy + slashRec, rx: L * 0.36, ry: L * 0.16, vx: 120, vy: 0, strength: 34, z: 0 },
  ];
  // No ctx.filter here: a per-draw blur makes the browser allocate a full-canvas layer for every
  // fill/stroke (~600 per frame for the school), which stalls and then freezes the tab. The
  // cold-eye look comes from a desaturated palette plus faded ghost snapshots instead.
  for (let i = ep.squid.length - 1; i >= 0; i--) {
    const q = ep.squid[i]!;
    if (q.alpha <= 0.01) continue;
    const qDepth = i === 0
      ? { z: 0, scale: 1, alpha: 1, foreground: false }
      : computeEpisodeActorDepth('swordfish_bullet_time', i, 14, 'support');
    const draw = (sample: SwordfishSquidSample, a: number, sec: number, coldLook = false): void => {
      let qx = sample.x - cameraX;
      let qy = sceneY(sample.depthM);
      if (i > 0 && !sample.stunned) {
        const rep = computeBodyRepulsionOffset(qx, qy, bowRepulsor, 1.0, qDepth.z);
        qx += rep.dx;
        qy += rep.dy;
      }
      if (fishD > 150 && sample.lights > 0.2 && !coldLook) {
        drawBioBloomLayer(ctx, SWORDFISH_BIO_CLOUD, qx, qy, squidPx * 1.6 * qDepth.scale, sec, 'back', a * 0.35 * (1 - 0.55 * xrayAlpha));
      }
      // Staggered blade-contact spin & fleeing ink puff when hit/startled
      if (sample.stunned) {
        const hitAge = Math.max(0, t - (SWORDFISH_HIT_SEC + (i % 4) * 0.12));
        if (hitAge > 0 && hitAge < 1.6) {
          const inkPuffs = computeBurstPlumePuffs(qx, qy, 0, hitAge, 5, squidPx * 2.2, 1.5, squidPx * 0.32);
          ctx.save();
          for (const p of inkPuffs) {
            ctx.fillStyle = `rgba(18, 22, 42, ${(0.45 * p.alpha).toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
        const staggeredSample: SwordfishSquidSample = {
          ...sample,
          angleRad: sample.angleRad + Math.min(1, hitAge * 2.4) * (i % 2 === 0 ? 1 : -1) * 1.15,
        };
        sfDrawSquid(ctx, qx, qy, staggeredSample, squidPx * qDepth.scale, a * qDepth.alpha, sec, i, coldLook);
      } else {
        sfDrawSquid(ctx, qx, qy, sample, squidPx * qDepth.scale, a * qDepth.alpha, sec, i, coldLook);
      }
    };
    if (cold && !q.stunned) {
      draw(evaluateSwordfishSquid(i, t, layout, sEye - 0.5), q.alpha * 0.12, ambEye, true);
      draw(evaluateSwordfishSquid(i, t, layout, sEye - 0.25), q.alpha * 0.25, ambEye, true);
      draw(evaluateSwordfishSquid(i, t, layout, sEye), q.alpha * 0.85, ambEye, true);
    } else {
      if (bullet && !q.stunned) {
        for (let j = 5; j >= 1; j--) draw(evaluateSwordfishSquid(i, t, layout, s - j * 0.035), q.alpha * 0.07 * (6 - j), amb);
      }
      draw(q, q.alpha, amb);
    }
  }

  // 7. Swordfish (+ lateral body-whip recoil & radiographic glass X-Ray crossfade)
  const xa = sfClamp01(xrayAlpha);
  const swordfishInspect = beginHeroInspect(ctx, rctx);
  sfDrawSwordfish(ctx, ep, fx, fy + slashRec, xa, dim, amb);
  endHeroInspect(ctx, swordfishInspect);

  // 8. Bullet-time gaze line + reticle lock on the target squid
  const target = ep.squid[0];
  if (ep.bulletAmt > 0 && target && !target.eaten) {
    const eyeLocal = sfLocalToScreen(ep, fx, fy, 0.165, -0.018);
    // The gaze starts at the eye where it is drawn, also under the 2× Inspect Zoom.
    const eye = applyHeroInspect(heroInspectFor(rctx), eyeLocal.x, eyeLocal.y);
    const qx = target.x - cameraX;
    const qy = sceneY(target.depthM);
    ctx.save();
    ctx.setLineDash([4, 7]);
    ctx.strokeStyle = `rgba(251, 191, 36, ${0.5 * ep.bulletAmt})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(eye.x, eye.y);
    ctx.lineTo(qx, qy);
    ctx.stroke();
    ctx.setLineDash([]);
    const R = sfLerp(70, 30, ep.lockAmt);
    ctx.translate(qx, qy);
    ctx.rotate(amb * 1.5);
    ctx.strokeStyle = `rgba(251, 191, 36, ${0.95 * ep.bulletAmt})`;
    ctx.lineWidth = 2.5;
    for (let k = 0; k < 4; k++) {
      ctx.rotate(Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(R, -R * 0.45);
      ctx.lineTo(R, -R);
      ctx.lineTo(R * 0.55, -R);
      ctx.stroke();
    }
    ctx.restore();
    if (ep.lockAmt > 0.95 && bullet) sfPill(ctx, rctx, qx, qy - 46, 'LOCKED', 'rgba(120, 53, 15, 0.9)', '#fde68a', width);
  }

  // 9. Slash arc (tip path of the foreshortened sideways swing), spark burst and "SWISH!"
  if (t > 75.35 && t < 76.3) {
    const fade = 1 - sfSmooth(75.8, 76.3, t);
    const arcInspect = beginHeroInspect(ctx, rctx, false);
    ctx.lineCap = 'round';
    for (let j = 0; j < 14; j++) {
      const p0 = swordfishBillTipLocal(sfLerp(-0.9, ep.bladeYawRad, j / 14));
      const p1 = swordfishBillTipLocal(sfLerp(-0.9, ep.bladeYawRad, (j + 1) / 14));
      const a0 = sfLocalToScreen(ep, fx, fy, p0.x, p0.y);
      const a1 = sfLocalToScreen(ep, fx, fy, p1.x, p1.y);
      ctx.strokeStyle = `rgba(255, 255, 255, ${fade * (0.15 + (0.75 * j) / 14)})`;
      ctx.lineWidth = 2 + (6 * j) / 14;
      ctx.beginPath();
      ctx.moveTo(a0.x, a0.y);
      ctx.lineTo(a1.x, a1.y);
      ctx.stroke();
    }
    endHeroInspect(ctx, arcInspect);
  }
  if (ep.slashAgeSec >= 0 && ep.slashAgeSec < 1.6) {
    const tau = ep.slashAgeSec;
    for (let i = 0; i < ep.squid.length; i++) {
      const q = ep.squid[i]!;
      if (!q.stunned) continue;
      const hit = evaluateSwordfishSquid(i, SWORDFISH_HIT_SEC, layout);
      const hx = hit.x - cameraX;
      const hy = sceneY(hit.depthM);
      ctx.fillStyle = `rgba(165, 243, 252, ${0.9 * (1 - tau / 1.6)})`;
      for (const sp of SF_SPARKS) {
        const r = sp.v * tau;
        ctx.beginPath();
        ctx.arc(hx + Math.cos(sp.a) * r, hy + Math.sin(sp.a) * r + 30 * tau * tau, sp.s, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    const tipS = { x: ep.billTipX - cameraX, y: sceneY(ep.billTipDepthM) };
    const pop = Math.min(1, tau * 5);
    ctx.save();
    ctx.translate(tipS.x + 40, tipS.y - L * 0.2);
    ctx.rotate(-0.1);
    ctx.scale(0.6 + pop * 0.5, 0.6 + pop * 0.5);
    ctx.globalAlpha = 1 - sfClamp01((tau - 1.0) / 0.6);
    ctx.font = '900 30px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#0f172a';
    ctx.strokeText('SWISH!', 0, 0);
    ctx.fillStyle = '#e0f2fe';
    ctx.fillText('SWISH!', 0, 0);
    ctx.restore();
  }

  // 2.5D foreground bokeh BEFORE vision overlays, cards & pills
  if (fishD < 65) {
    const causticA = Math.max(0, 1 - fishD / 65) * 0.28 * (1 - 0.74 * xa);
    if (causticA > 0.02) {
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(fx, fy + slashRec, L * 0.32, L * 0.08, 0, 0, Math.PI * 2);
      ctx.clip();
      drawDorsalCaustics(ctx, ambEye, fx - L * 0.32, fx + L * 0.32, fy - L * 0.1, fy + L * 0.06, causticA, 2.0);
      ctx.restore();
    }
  }
  drawEpisodeWaterColumn25d(ctx, rctx, {
    width,
    height,
    time: ambEye,
    pass: 'fg',
    preset: sfPreset,
    xrayAlpha: xa,
    cameraX,
    cameraDepth: ep.cameraDepthM,
    pxPerMeter: PXM,
    surfaceY: surfY,
  });

  // 10. Vision overlays: cold-eye tint, bullet-time vignette + letterbox, flash on switching eyes
  const labelY = Math.max(90, height * 0.2);
  const narrow = width < 640;
  // Phones: keep centred pills left of the temperature panel on the right edge
  const pillW = narrow ? width - 124 : width;
  if (cold) {
    ctx.fillStyle = 'rgba(71, 85, 105, 0.16)';
    ctx.fillRect(0, 0, width, height);
    const flick = Math.floor(amb * 4) % 2 ? 0.9 : 0.7;
    const coldText = narrow ? '❄ COLD-EYE VIEW • ~4 snapshots/s' : '❄ COLD-EYE VIEW (what if?) • ~4 snapshots/s';
    sfPill(ctx, rctx, pillW / 2, labelY, coldText, `rgba(30, 58, 138, ${flick})`, '#e0f2fe', pillW);
  }
  if (ep.bulletAmt > 0) {
    const k = ep.bulletAmt;
    const vg = ctx.createRadialGradient(width / 2, height / 2, Math.min(width, height) * 0.35, width / 2, height / 2, Math.max(width, height) * 0.75);
    vg.addColorStop(0, 'rgba(251, 191, 36, 0)');
    vg.addColorStop(1, `rgba(180, 110, 20, ${0.35 * k})`);
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, width, height * 0.09 * k);
    ctx.fillRect(0, height - height * 0.09 * k, width, height * 0.09 * k);
    const warmText = narrow ? '⚡ BULLET-TIME • ~10× sharper' : '⚡ WARM-EYE VIEW • BULLET-TIME • ~10× sharper motion vision';
    if (bullet) sfPill(ctx, rctx, pillW / 2, labelY, warmText, 'rgba(120, 53, 15, 0.9)', '#fde68a', pillW);
  }
  if (t >= SWORDFISH_BULLET_SEC && t < SWORDFISH_BULLET_SEC + 0.35) {
    ctx.fillStyle = `rgba(255, 251, 235, ${0.5 * (1 - (t - SWORDFISH_BULLET_SEC) / 0.35)})`;
    ctx.fillRect(0, 0, width, height);
  }

  // 11. Story callouts and the X-Ray explainer
  const dawnText = narrow ? 'Sunrise up top… midnight down here' : 'Sunrise up top… dark as midnight down here';
  const duskText = narrow ? 'Hunts all day • rises at dusk' : 'Hunts in the dark all day • rises to the surface at dusk';
  if (t > 14 && t < 23) sfPill(ctx, rctx, pillW / 2, labelY + 40, dawnText, 'rgba(30, 27, 75, 0.9)', '#e0e7ff', pillW);
  if (t > 86) sfPill(ctx, rctx, pillW / 2, labelY + 40, duskText, 'rgba(30, 27, 75, 0.9)', '#e0e7ff', pillW);
  // Hero-Diver-style X-Ray organ callout pills (clamped clear of the right-side Temperature panel)
  if (xa > 0.05) {
    const P = (lx: number, ly: number): { x: number; y: number } => sfLocalToScreen(ep, fx, fy, lx, ly);
    const deltaC = Math.max(0, Math.round(ep.eyeTempC - ep.bodyTempC));
    const tip = swordfishBillTipLocal(ep.bladeYawRad);
    const billMid = { x: (0.205 + tip.x) * 0.5, y: (-0.004 + tip.y) * 0.5 };
    const pills: XrayOrganPillInput[] = [
      {
        organ: P(0.135, -0.03),
        slot: { x: fx + L * 0.16, y: fy - L * 0.24 },
        text: `Eye Heater • ${ep.eyeTempC.toFixed(0)}°C${deltaC > 1 ? ` (+${deltaC}°C)` : ''}`,
        color: '#fde047',
      },
      {
        organ: P(0.118, -0.045),
        slot: { x: fx - L * 0.08, y: fy - L * 0.28 },
        text: ep.bulletAmt > 0.3 ? 'Warm Eye & Brain • 10× Faster' : 'Warm Eye & Brain',
        color: '#f472b6',
      },
      {
        organ: P(0.08, -0.005),
        slot: { x: fx - L * 0.22, y: fy + L * 0.2 },
        text: 'Rete Mirabile • Traps Heat',
        color: '#fb923c',
      },
      {
        organ: P(0.115, 0.015),
        slot: { x: fx + L * 0.14, y: fy + L * 0.22 },
        text: `Cold Gills & Body • ${ep.bodyTempC.toFixed(0)}°C`,
        color: '#38bdf8',
      },
    ];
    if (ep.chapter >= 1) {
      pills.push({
        organ: P(billMid.x, billMid.y),
        slot: { x: fx + L * 0.36, y: fy - L * 0.12 },
        text: 'Premaxilla Sword Bone',
        color: '#e2f4ff',
      });
    }
    drawXrayOrganPills(ctx, rctx, pills, width, height, xa, {
      exclusions: [swordfishTempPanelRect(width, height)],
      onHero: true,
    });
  }

  // 12. Water vs Eye temperature panel (always visible)
  sfDrawTempPanel(ctx, rctx, ep, width, height);

  // 13. Hover halos for the 4 clickable features
  if (hoveredTarget?.kind === 'episode_feature') {
    ctx.save();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    const haloInspect = hoveredTarget.featureId !== 'swordfish_squid' && beginHeroInspect(ctx, rctx, false);
    ctx.beginPath();
    if (hoveredTarget.featureId === 'swordfish_eye') {
      ctx.arc(ep.eyeX - cameraX, sceneY(ep.eyeDepthM), Math.max(14, L * 0.03), 0, Math.PI * 2);
    } else if (hoveredTarget.featureId === 'swordfish_heater') {
      ctx.arc(ep.heaterX - cameraX, sceneY(ep.heaterDepthM), Math.max(16, L * 0.04), 0, Math.PI * 2);
    } else if (hoveredTarget.featureId === 'swordfish_bill') {
      const bx = ep.billBaseX - cameraX;
      const by = sceneY(ep.billBaseDepthM);
      const tx = ep.billTipX - cameraX;
      const ty = sceneY(ep.billTipDepthM);
      const ang = Math.atan2(ty - by, tx - bx);
      ctx.ellipse((bx + tx) / 2, (by + ty) / 2, Math.hypot(tx - bx, ty - by) / 2 + 10, 12, ang, 0, Math.PI * 2);
    } else if (hoveredTarget.featureId === 'swordfish_squid') {
      ctx.ellipse(ep.schoolX - cameraX, sceneY(ep.schoolDepthM), width * 0.12, PXM * 7, 0, 0, Math.PI * 2);
    }
    ctx.stroke();
    endHeroInspect(ctx, haloInspect);
    ctx.setLineDash([]);
    ctx.restore();
  }

  ctx.restore();
}


function sfDrawTempPanel(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: SwordfishBulletTimeState,
  width: number,
  height: number
): void {
  const T_MIN = 5;
  const T_MAX = 30;
  const compact = width < 640;
  const { x: bx, y: by, w: boxW, h: boxH } = swordfishTempPanelRect(width, height);
  const tubeH = boxH - 118;
  ctx.save();
  ctx.fillStyle = 'rgba(8, 8, 28, 0.84)';
  rctx.roundRect(ctx, bx, by, boxW, boxH, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(200, 210, 255, 0.22)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = '#b4bddb';
  ctx.font = '800 10px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('TEMPERATURE', bx + boxW / 2, by + 18);

  const tw = 18;
  const ty = by + 28;
  const tubes: readonly (readonly [string, number, number])[] = [
    ['Water', ep.waterTempC, bx + boxW * 0.3],
    ['Eye', ep.eyeTempC, bx + boxW * 0.7],
  ];
  for (const [name, T, cx] of tubes) {
    const tx = cx - tw / 2;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    rctx.roundRect(ctx, tx, ty, tw, tubeH, 9);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.stroke();
    const frac = sfClamp01((T - T_MIN) / (T_MAX - T_MIN));
    const fillH = Math.max(4, (tubeH - 4) * frac);
    const fg = ctx.createLinearGradient(0, ty + tubeH, 0, ty + tubeH - fillH);
    fg.addColorStop(0, sfThermal(T - 4));
    fg.addColorStop(1, sfThermal(T));
    ctx.fillStyle = fg;
    rctx.roundRect(ctx, tx + 2, ty + tubeH - 2 - fillH, tw - 4, fillH, 7);
    ctx.fill();
    ctx.fillStyle = '#b4bddb';
    ctx.font = '700 10px system-ui, -apple-system, sans-serif';
    ctx.fillText(name, cx, ty + tubeH + 14);
    ctx.fillStyle = sfThermal(T);
    ctx.font = `800 ${compact ? 12 : 13}px system-ui, -apple-system, sans-serif`;
    ctx.fillText(`${T.toFixed(1)}°`, cx, ty + tubeH + 30);
  }
  ctx.fillStyle = '#fbbf24';
  ctx.font = '800 12px system-ui, -apple-system, sans-serif';
  ctx.fillText(`Eye +${Math.round(ep.eyeTempC - ep.waterTempC)}°C`, bx + boxW / 2, ty + tubeH + 50);
  const vision = ep.visionMode === 'cold_eye' ? 'Cold eye (what if?)' : ep.visionMode === 'bullet_time' ? 'Bullet-time' : 'Warm eye';
  ctx.fillStyle = ep.visionMode === 'cold_eye' ? '#93c5fd' : '#e0e7ff';
  ctx.font = '700 10px system-ui, -apple-system, sans-serif';
  ctx.fillText(vision, bx + boxW / 2, ty + tubeH + 68);
  const fps = ep.snapshotsPerSec;
  ctx.fillStyle = '#b4bddb';
  ctx.fillText(`~${fps < 10 ? fps.toFixed(0) : Math.round(fps / 5) * 5} snapshots/s*`, bx + boxW / 2, ty + tubeH + 83);
  ctx.restore();
}


function drawHammerheadTelemetryCard(
  ctx: CanvasRenderingContext2D,
  ep: HammerheadBreathHoldState,
  w: number,
  h: number
): void {
  const rect = hammerheadTelemetryCardRect(w, h);
  if (!rect) return;
  const { x, y, w: cw, h: chH } = rect;
  const isSealed = ep.gillOpenAmount < 0.35;
  const isChill = ep.chillDip > 0.25;

  ctx.save();
  ctx.fillStyle = 'rgba(4, 12, 28, 0.82)';
  ctx.strokeStyle = 'rgba(138, 232, 255, 0.32)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(x, y, cw, chH, 14);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#8ae8ff';
  ctx.font = '800 10px Outfit, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('THERMAL THERMOS', x + 12, y + 20);

  const dTNum = ep.coreTempC - ep.waterTempC;
  const dT = `${dTNum >= 0 ? '+' : ''}${dTNum.toFixed(1)}`;
  ctx.font = '800 13px Nunito, sans-serif';
  ctx.fillStyle = isChill ? '#7dd3fc' : '#fb7185';
  ctx.fillText(`Core  ${ep.coreTempC.toFixed(1)}°C`, x + 12, y + 42);
  ctx.fillStyle = '#38bdf8';
  ctx.fillText(`Water ${ep.waterTempC.toFixed(1)}°C`, x + 12, y + 60);
  ctx.fillStyle = '#ffd166';
  ctx.font = '700 11px Nunito, sans-serif';
  ctx.fillText(`ΔT ${dT}°C · ${Math.round(ep.depthM)} m`, x + 12, y + 79);

  // Gill state badge
  const gillText = isSealed ? 'GILLS: SEALED' : isChill ? 'GILLS: OPEN (CHILL)' : 'GILLS: OPEN';
  const gillCol = isSealed ? '#ffd166' : isChill ? '#38bdf8' : '#fb7185';
  ctx.fillStyle = isSealed
    ? 'rgba(255, 209, 102, 0.16)'
    : isChill
      ? 'rgba(56, 189, 248, 0.20)'
      : 'rgba(251, 113, 133, 0.18)';
  ctx.strokeStyle = gillCol;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x + 12, y + 90, cw - 24, 22, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f8fbff';
  ctx.font = '800 10px Nunito, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(gillText, x + cw / 2, y + 104.5);

  // O2 reserve bar
  ctx.textAlign = 'left';
  ctx.fillStyle = '#bae6fd';
  ctx.font = '700 10px Nunito, sans-serif';
  ctx.fillText(`O₂ Reserve · ${Math.round(ep.oxygenPct)}%`, x + 12, y + 130);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.beginPath();
  ctx.roundRect(x + 12, y + 136, cw - 24, 8, 4);
  ctx.fill();
  ctx.fillStyle = ep.oxygenPct < 30 ? '#fb7185' : '#38e8ff';
  ctx.beginPath();
  ctx.roundRect(x + 12, y + 136, (cw - 24) * Math.max(0.03, ep.oxygenPct / 100), 8, 4);
  ctx.fill();

  // Mini Core-Temp Sparkline (flat warm hold + 290 m ascent chill dip)
  ctx.fillStyle = '#94a3b8';
  ctx.font = '700 9.5px Nunito, sans-serif';
  ctx.fillText('CORE TEMP PROFILE', x + 12, y + 162);
  const gx = x + 12;
  const gy = y + 170;
  const gw = cw - 24;
  const gh = 42;
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
  ctx.strokeRect(gx, gy, gw, gh);

  const sparkSamples = 25;
  ctx.strokeStyle = '#fb7185';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < sparkSamples; i++) {
    const px = i / (sparkSamples - 1);
    const sampleT = px * HAMMERHEAD_DURATION_SEC;
    const sampleCore = evaluateHammerheadState(sampleT).coreTempC;
    const py = 1 - Math.max(0, Math.min(1, (sampleCore - 21.0) / 6.0));
    if (i === 0) ctx.moveTo(gx + px * gw, gy + py * gh);
    else ctx.lineTo(gx + px * gw, gy + py * gh);
  }
  ctx.stroke();

  const storyFrac = Math.max(0, Math.min(1, getEpisodeStoryTime(ep) / HAMMERHEAD_DURATION_SEC));
  const markerY = 1 - Math.max(0, Math.min(1, (ep.coreTempC - 21.0) / 6.0));
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(gx + storyFrac * gw, gy + markerY * gh, 3.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}


function drawHammerheadTopDownInset(
  ctx: CanvasRenderingContext2D,
  ep: HammerheadBreathHoldState,
  time: number,
  xrayAlpha: number,
  w: number,
  h: number
): void {
  const baseAlpha = ctx.globalAlpha; // callers fade insets during the 2× Inspect Zoom
  const rect = hammerheadTopDownInsetRect(w, h);
  if (!rect) return;
  const { x, y, w: cw, h: chH } = rect;
  const sway = Math.sin(time * 2.8) * 0.045;
  const isSealed = ep.gillOpenAmount < 0.35;
  const isChill = ep.chillDip > 0.25;

  ctx.save();
  ctx.fillStyle = 'rgba(4, 12, 28, 0.82)';
  ctx.strokeStyle = 'rgba(138, 232, 255, 0.32)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(x, y, cw, chH, 14);
  ctx.fill();
  ctx.stroke();
  ctx.clip();

  ctx.fillStyle = '#8ae8ff';
  ctx.font = '800 9.5px Outfit, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('TOP-DOWN DORSAL SYNC', x + 10, y + 18);

  const scx = x + cw * 0.5;
  const scy = y + 96;
  const L = 76;
  ctx.translate(scx, scy);
  ctx.rotate(-Math.PI / 2 + ep.yawSweepRad * 1.4);

  const traceDorsal = (): void => {
    ctx.beginPath();
    ctx.moveTo(L * 0.42, -L * 0.25);
    ctx.quadraticCurveTo(L * 0.46, -L * 0.12, L * 0.44, 0);
    ctx.quadraticCurveTo(L * 0.46, L * 0.12, L * 0.42, L * 0.25);
    ctx.lineTo(L * 0.33, L * 0.23);
    ctx.quadraticCurveTo(L * 0.32, L * 0.09, L * 0.24, L * 0.08);
    ctx.lineTo(L * 0.08, L * 0.24);
    ctx.lineTo(-L * 0.02, L * 0.07);
    ctx.lineTo(-L * 0.46, sway * L * 0.5 + L * 0.02);
    ctx.lineTo(-L * 0.58, sway * L * 0.7);
    ctx.lineTo(-L * 0.46, sway * L * 0.5 - L * 0.02);
    ctx.lineTo(-L * 0.02, -L * 0.07);
    ctx.lineTo(L * 0.08, -L * 0.24);
    ctx.lineTo(L * 0.24, -L * 0.08);
    ctx.quadraticCurveTo(L * 0.32, -L * 0.09, L * 0.33, -L * 0.23);
    ctx.closePath();
  };

  // ~42 deg forward binocular cone & <1 m electro-lock in Ch 3
  if (ep.squidBiolum > 0.05) {
    ctx.save();
    ctx.globalAlpha = baseAlpha * ep.squidBiolum;
    ctx.fillStyle = 'rgba(56, 232, 255, 0.12)';
    ctx.beginPath();
    ctx.moveTo(L * 0.42, 0);
    ctx.arc(L * 0.42, 0, 56, -0.37, 0.37);
    ctx.closePath();
    ctx.fill();

    if (ep.electroSweepAmp > 0.05) {
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.75)';
      ctx.lineWidth = 1.1;
      ctx.setLineDash([3, 3]);
      for (let r = 1; r <= 2; r++) {
        ctx.beginPath();
        ctx.arc(L * 0.44, 0, 12 * r, -0.8, 0.8);
        ctx.stroke();
      }
      ctx.setLineDash([]);
    }
    if (ep.squidCaptured < 0.85) {
      ctx.fillStyle = '#c4b5fd';
      ctx.beginPath();
      ctx.arc(L * 0.65, Math.sin(time * 2.5) * 6, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.save();
  ctx.globalAlpha = baseAlpha * (1 - xrayAlpha * 0.74);
  traceDorsal();
  ctx.fillStyle = '#627374';
  ctx.fill();
  ctx.fillStyle = '#09131c';
  ctx.beginPath();
  ctx.arc(L * 0.39, -L * 0.22, 2, 0, Math.PI * 2);
  ctx.arc(L * 0.39, L * 0.22, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (xrayAlpha > 0.02) {
    ctx.save();
    ctx.globalAlpha = baseAlpha * xrayAlpha;
    traceDorsal();
    ctx.fillStyle = 'rgba(72, 124, 166, 0.24)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(138, 232, 255, 0.78)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // T-bar cartilage + spine
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.58)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(L * 0.39, -L * 0.20);
    ctx.lineTo(L * 0.39, L * 0.20);
    ctx.moveTo(L * 0.39, 0);
    ctx.lineTo(-L * 0.48, sway * L * 0.5);
    ctx.stroke();

    // Bilateral 5-gill banks (left & right simultaneously)
    ctx.strokeStyle = isSealed ? '#ffd166' : isChill ? '#38bdf8' : '#fb7185';
    ctx.lineWidth = 1.6;
    for (let g = 0; g < 5; g++) {
      const gx = L * (0.21 - g * 0.02);
      ctx.beginPath();
      ctx.moveTo(gx, -L * 0.075);
      ctx.lineTo(gx - 2, -L * 0.045);
      ctx.moveTo(gx, L * 0.075);
      ctx.lineTo(gx - 2, L * 0.045);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();
}


export function drawHammerheadBreathHoldEpisode(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: HammerheadBreathHoldState,
  w: number,
  h: number,
  time: number,
  xrayAlpha: number,
  hoveredFeature: string | null
): void {
  const layout = computeHammerheadActorScreenCoords(ep, w, h);
  const L = layout.L;
  const sway = Math.sin(time * 2.8) * 0.04;
  const depthFrac = Math.max(0, Math.min(1, (ep.depthM - 18) / 782));
  const isSealed = ep.gillOpenAmount < 0.35;
  const isChill = ep.chillDip > 0.25;

  // 1. Smooth continuous depth-responsive Oahu Seamount -> Abyssal Midnight ocean gradient
  const lerpRgb = (
    a: readonly [number, number, number],
    b: readonly [number, number, number],
    t: number
  ): string => {
    const u = Math.max(0, Math.min(1, t));
    return `rgb(${Math.round(a[0] + (b[0] - a[0]) * u)}, ${Math.round(a[1] + (b[1] - a[1]) * u)}, ${Math.round(a[2] + (b[2] - a[2]) * u)})`;
  };
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  if (depthFrac < 0.45) {
    const t = depthFrac / 0.45;
    bg.addColorStop(0, lerpRgb([14, 107, 138], [7, 42, 74], t));
    bg.addColorStop(0.55, lerpRgb([7, 60, 88], [3, 21, 42], t));
    bg.addColorStop(1, lerpRgb([4, 29, 49], [2, 9, 22], t));
  } else {
    const t = (depthFrac - 0.45) / 0.55;
    bg.addColorStop(0, lerpRgb([7, 42, 74], [2, 9, 22], t));
    bg.addColorStop(0.55, lerpRgb([3, 21, 42], [2, 7, 18], t));
    bg.addColorStop(1, lerpRgb([2, 9, 22], [1, 4, 11], t));
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  const hhPreset = hammerheadWaterPreset(ep.depthM);
  drawEpisodeWaterColumn25d(ctx, rctx, {
    width: w,
    height: h,
    time,
    pass: 'bg',
    preset: hhPreset,
    xrayAlpha,
    cameraDepth: ep.depthM,
  });

  // Sunlit shafts + seamount school (Ch 1 & Ch 4 surface, time-driven)
  if (ep.schoolAlpha > 0.02 || depthFrac < 0.18) {
    const alpha = Math.max(ep.schoolAlpha, Math.max(0, 1 - depthFrac / 0.18));
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(255, 224, 150, 0.07)';
    for (let i = 0; i < 4; i++) {
      const shift = Math.sin(time * 0.4 + i) * 14;
      ctx.beginPath();
      ctx.moveTo(w * (0.10 + i * 0.18) + shift, 0);
      ctx.lineTo(w * (0.17 + i * 0.18) + shift, 0);
      ctx.lineTo(w * (0.29 + i * 0.18) + shift, h * 0.75);
      ctx.lineTo(w * (0.19 + i * 0.18) + shift, h * 0.75);
      ctx.fill();
    }
    // Compact far-left Oahu volcanic island-slope drop-off (Ch 1 shelf -> glides & fades on Ch 2 descent)
    const cliffAlpha = Math.max(0, Math.min(1, 1 - Math.max(0, ep.depthM - 35) / 145));
    if (cliffAlpha > 0.02) {
      const cliffW = Math.min(w * 0.20, 220);
      const cliffTopY = h * 0.34 - Math.max(0, ep.depthM - 15) * 1.4;
      ctx.save();
      ctx.globalAlpha = cliffAlpha;
      ctx.fillStyle = '#0a2538';
      ctx.beginPath();
      ctx.moveTo(0, cliffTopY);
      ctx.lineTo(cliffW * 0.56, cliffTopY + 10);
      ctx.lineTo(cliffW * 0.64, cliffTopY + h * 0.20);
      ctx.lineTo(cliffW * 0.80, cliffTopY + h * 0.22);
      ctx.lineTo(cliffW * 0.86, cliffTopY + h * 0.42);
      ctx.lineTo(cliffW * 0.96, cliffTopY + h * 0.45);
      ctx.lineTo(cliffW * 1.05, h + 12);
      ctx.lineTo(0, h + 12);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = 'rgba(21, 60, 86, 0.85)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, cliffTopY);
      ctx.lineTo(cliffW * 0.56, cliffTopY + 10);
      ctx.lineTo(cliffW * 0.64, cliffTopY + h * 0.20);
      ctx.lineTo(cliffW * 0.80, cliffTopY + h * 0.22);
      ctx.lineTo(cliffW * 0.86, cliffTopY + h * 0.42);
      ctx.lineTo(cliffW * 0.96, cliffTopY + h * 0.45);
      ctx.lineTo(cliffW * 1.05, h + 12);
      ctx.stroke();
      ctx.restore();
    }

    if (ep.schoolAlpha > 0.04) {
      for (let s = 0; s < 5; s++) {
        const sDepth = computeEpisodeActorDepth('hammerhead_breath_hold', s, 44, 'support');
        const sx = ((w * (0.20 + s * 0.14) + time * 18 * sDepth.scale) % (w + 120)) - 60;
        const sy = h * (0.19 + (s % 3) * 0.06);
        const sc = (0.72 + (s % 3) * 0.18) * sDepth.scale;
        ctx.save();
        ctx.translate(sx, sy);
        ctx.scale(sc, sc);
        ctx.fillStyle = `rgba(8, 28, 44, ${(0.46 * ep.schoolAlpha * sDepth.alpha).toFixed(3)})`;
        ctx.beginPath();
        // Scalloped hammerhead school silhouette (cephalofoil + dorsal + forked tail)
        ctx.moveTo(28, 0);
        ctx.quadraticCurveTo(30, -3.5, 22, -4.5);
        ctx.quadraticCurveTo(10, -7, 4, -5.5);
        ctx.lineTo(0, -15);
        ctx.lineTo(-5, -5);
        ctx.lineTo(-22, -2);
        ctx.lineTo(-32, -13);
        ctx.lineTo(-27, 0);
        ctx.lineTo(-30, 7);
        ctx.lineTo(-22, 2);
        ctx.quadraticCurveTo(-4, 5.5, 14, 5);
        ctx.lineTo(10, 10);
        ctx.lineTo(18, 4.5);
        ctx.quadraticCurveTo(26, 3.5, 28, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }
    ctx.restore();
  }

  // Depth-coupled thermocline shimmer ribbon (scrolls past as shark crosses 100..240 m)
  if (ep.thermoclineAlpha > 0.02) {
    const thermoBaseY = h * 0.5 + (160 - ep.depthM) * 3.5;
    ctx.save();
    ctx.strokeStyle = `rgba(56, 224, 255, ${0.32 * ep.thermoclineAlpha})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 24) {
      const y = thermoBaseY + Math.sin(x * 0.015 + time * 2) * 8;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
  }

  // Depth-coupled water-column parallax: scrolling depth bands, multi-plane marine snow, and vertical flow streaks
  const pxPerM = 4.2;
  const pitchSin = Math.sin(ep.pitchRad);
  const verticalIntensity = Math.min(1, Math.abs(pitchSin) / 0.45);

  // Subtle horizontal depth-band markers every 80 m so vertical travel is unmistakable
  ctx.save();
  ctx.strokeStyle = `rgba(125, 211, 252, ${0.04 + verticalIntensity * 0.04})`;
  ctx.lineWidth = 1;
  const bandSpacingPx = 80 * pxPerM;
  const bandOffset = ((-ep.depthM * pxPerM) % bandSpacingPx + bandSpacingPx) % bandSpacingPx;
  for (let by = bandOffset; by < h; by += bandSpacingPx) {
    ctx.beginPath();
    ctx.moveTo(0, by);
    ctx.lineTo(w * 0.82, by);
    ctx.stroke();
  }
  ctx.restore();

  // Multi-plane marine snow coupled to ep.depthM (rushes up on dive, down on ascent)
  const planeSpeeds = [0.35, 0.78, 1.35] as const;
  for (let i = 0; i < 72; i++) {
    const plane = i % 3;
    const speedY = planeSpeeds[plane];
    const mx = ((i * 97 + time * (8 + (i % 5) * 3) + Math.sin(time * 0.6 + i) * 6) % w + w) % w;
    const my =
      ((i * 67 - ep.depthM * pxPerM * speedY - time * (4 + (i % 4) * 1.5)) % h + h) % h;
    const r = (1.0 + (i % 2) * 0.6) * (0.75 + plane * 0.25);
    const alpha = (0.12 + plane * 0.08) * (1 - depthFrac * 0.25);
    ctx.fillStyle = `rgba(186, 230, 253, ${alpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(mx, my, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Vertical water-column flow streaks during steep dive / ascent (C0-scaled by pitchSin)
  if (verticalIntensity > 0.15) {
    const streakLen = 18 + verticalIntensity * 28;
    const streakAlpha = (verticalIntensity - 0.15) * 0.16;
    ctx.save();
    ctx.strokeStyle = `rgba(148, 226, 255, ${streakAlpha.toFixed(3)})`;
    ctx.lineWidth = 1.1;
    for (let i = 0; i < 22; i++) {
      const sx = ((i * 137 + 43) % Math.max(200, w - 160));
      const sy = ((i * 89 - ep.depthM * pxPerM * 1.65) % h + h) % h;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx, sy + (pitchSin > 0 ? streakLen : -streakLen));
      ctx.stroke();
    }
    ctx.restore();
  }

  const sharkCy = layout.sharkY + Math.sin(time * 1.4) * 6;
  const sharkAngle = ep.pitchRad + sway * 0.3;
  const cosS = Math.cos(sharkAngle);
  const sinS = Math.sin(sharkAngle);
  const mouthLocalX = L * 0.38;
  const mouthLocalY = L * 0.038;
  const mouthX = layout.sharkX + mouthLocalX * cosS - mouthLocalY * sinS;
  const mouthY = sharkCy + mouthLocalX * sinS + mouthLocalY * cosS;
  const storyT = getEpisodeStoryTime(ep);
  const capU = ep.chapter === 2 ? Math.max(0, Math.min(1, ep.squidCaptured)) : 0;
  const biteOpen =
    capU > 0.03 && capU < 0.92
      ? Math.sin(Math.min(1, capU * 1.12) * Math.PI)
      : 0;

  // Ch 3 Deep-Sea Jewel Squid (Histioteuthis) — jet-evasion burst, defensive ink puff & mouth capture
  if (ep.squidBiolum > 0.02 && capU < 0.98) {
    const evadeBurst = capU > 0.04 && capU < 0.58 ? Math.sin(((capU - 0.04) / 0.54) * Math.PI) : 0;
    const hoverX = layout.squidX + Math.sin(time * 2.2) * 8 * (1 - capU) + evadeBurst * 18;
    const hoverY = layout.squidY + Math.cos(time * 2.6) * 6 * (1 - capU) - evadeBurst * 12;
    const pull = capU * (0.4 + 0.6 * capU);
    const qx = hoverX + (mouthX - hoverX) * pull;
    const qy = hoverY + (mouthY - hoverY) * pull;
    const squidScale = 1 - 0.62 * pull;
    const swallowFade = 1 - Math.max(0, (capU - 0.78) / 0.22);
    const pulse = 0.5 + 0.5 * Math.sin(time * 5);

    // Defensive bioluminescent ink/mucus puff when startled by the hammerhead's approach
    if (capU > 0.06 && capU < 0.78) {
      const inkPuffs = computeBurstPlumePuffs(layout.squidX + 8, layout.squidY, 0.06, capU, 8, 44, 0.75, 7);
      ctx.save();
      for (const p of inkPuffs) {
        ctx.fillStyle = `rgba(92, 225, 255, ${(0.34 * p.alpha).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.save();
    ctx.globalAlpha = ep.squidBiolum * swallowFade;
    ctx.translate(qx, qy);
    ctx.rotate(capU * 0.22);
    ctx.scale(squidScale, squidScale);

    const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 44);
    glow.addColorStop(0, `rgba(92, 225, 255, ${0.42 + pulse * 0.25})`);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 44, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#c4b5fd';
    ctx.beginPath();
    ctx.ellipse(0, 0, 19, 8.5, -0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 1.5;
    for (let k = -2; k <= 2; k++) {
      ctx.beginPath();
      ctx.moveTo(15, k * 2.5);
      ctx.lineTo(36, k * 5 + Math.sin(time * 6 + k) * 3);
      ctx.stroke();
    }
    ctx.restore();

    if (hoveredFeature === 'hammerhead_squid' && capU < 0.2) {
      ctx.save();
      ctx.strokeStyle = 'rgba(167, 139, 250, 0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(qx, qy, 34, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Steep-plunge hydrodynamic slipstream lines + dark-zone (400–800 m) bioluminescent tail wake
  if (verticalIntensity > 0.18) {
    ctx.save();
    ctx.strokeStyle = `rgba(186, 240, 255, ${(0.28 * verticalIntensity).toFixed(3)})`;
    ctx.lineWidth = 1.3;
    for (const side of [-1, 1]) {
      const lx0 = L * 0.42;
      const ly0 = side * L * 0.08;
      const lx1 = -L * 0.55;
      const ly1 = side * L * 0.18;
      ctx.beginPath();
      ctx.moveTo(layout.sharkX + lx0 * cosS - ly0 * sinS, sharkCy + lx0 * sinS + ly0 * cosS);
      ctx.lineTo(layout.sharkX + lx1 * cosS - ly1 * sinS, sharkCy + lx1 * sinS + ly1 * cosS);
      ctx.stroke();
    }
    ctx.restore();
  }
  if (ep.depthM > 360) {
    const bioAlpha = Math.min(1, (ep.depthM - 360) / 180);
    const tailTipX = layout.sharkX - cosS * L * 0.56;
    const tailTipY = sharkCy - sinS * L * 0.56;
    const bioWake = computeWakeTrailPoints(
      (st) => {
        const dt = time - st;
        return {
          x: tailTipX - cosS * dt * 66 + Math.sin(st * 5.2) * 8,
          y: tailTipY - sinS * dt * 66 + Math.cos(st * 5.2) * 6,
          radius: 1.8 + dt * 2.2,
          intensity: bioAlpha * 0.78,
        };
      },
      time,
      9,
      0.1
    );
    ctx.save();
    for (const pt of bioWake) {
      ctx.fillStyle = `rgba(56, 232, 255, ${(0.62 * pt.alpha).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 2. Hero Scalloped Hammerhead — True Side Profile (2× X-Ray Inspect Zoom through its hover rings)
  const hammerheadInspect = beginHeroInspect(ctx, rctx);
  ctx.save();
  ctx.translate(layout.sharkX, sharkCy);
  ctx.rotate(sharkAngle);

  const traceBody = (): void => {
    ctx.beginPath();
    ctx.moveTo(L * 0.47, -L * 0.012);
    ctx.quadraticCurveTo(L * 0.48, -L * 0.036, L * 0.37, -L * 0.052);
    ctx.quadraticCurveTo(L * 0.18, -L * 0.125, -L * 0.10, -L * 0.08);
    ctx.lineTo(-L * 0.46, -L * 0.02 + sway * L * 0.5);
    ctx.lineTo(-L * 0.62, -L * 0.20 + sway * L * 0.7);
    ctx.lineTo(-L * 0.52, sway * L * 0.5);
    ctx.lineTo(-L * 0.58, L * 0.11 + sway * L * 0.6);
    ctx.lineTo(-L * 0.46, L * 0.03 + sway * L * 0.5);
    ctx.quadraticCurveTo(-L * 0.08, L * 0.10, L * 0.24, L * 0.095);
    ctx.quadraticCurveTo(L * 0.35, L * 0.075, L * 0.39, L * 0.038);
    ctx.quadraticCurveTo(L * 0.46, L * 0.030, L * 0.47, -L * 0.012);
    ctx.closePath();
  };

  // Layer 1: Natural coat (fades 1 - 0.74 * xrayAlpha)
  ctx.save();
  ctx.globalAlpha = 1 - xrayAlpha * 0.74;
  // Tall falcate first dorsal fin
  ctx.fillStyle = '#536260';
  ctx.beginPath();
  ctx.moveTo(L * 0.04, -L * 0.09);
  ctx.quadraticCurveTo(-L * 0.02, -L * 0.30, -L * 0.11, -L * 0.26);
  ctx.quadraticCurveTo(-L * 0.07, -L * 0.14, -L * 0.12, -L * 0.08);
  ctx.closePath();
  ctx.fill();
  // Pectoral fin
  ctx.fillStyle = '#627374';
  ctx.beginPath();
  ctx.moveTo(L * 0.12, L * 0.06);
  ctx.lineTo(-L * 0.04, L * 0.22);
  ctx.lineTo(-L * 0.08, L * 0.07);
  ctx.closePath();
  ctx.fill();

  const bodyGrad = ctx.createLinearGradient(0, -L * 0.12, 0, L * 0.12);
  bodyGrad.addColorStop(0, '#5a6b68');
  bodyGrad.addColorStop(0.55, '#7c8e90');
  bodyGrad.addColorStop(1, '#dce6ea');
  traceBody();
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  // Horizontal cephalofoil edge + near-lobe eye
  ctx.strokeStyle = 'rgba(220, 232, 236, 0.38)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(L * 0.46, -L * 0.004);
  ctx.lineTo(L * 0.34, L * 0.015);
  ctx.stroke();
  ctx.fillStyle = '#09131c';
  ctx.beginPath();
  ctx.arc(L * 0.425, -L * 0.008, 3.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#94a3b8';
  ctx.beginPath();
  ctx.arc(L * 0.427, -L * 0.010, 1.1, 0, Math.PI * 2);
  ctx.fill();

  // 5 Flank gill slits (open coral vs clamped shut)
  for (let g = 0; g < 5; g++) {
    const gx = L * (0.20 - g * 0.022);
    ctx.strokeStyle = isSealed ? 'rgba(18, 32, 42, 0.85)' : isChill ? '#38bdf8' : '#e11d48';
    ctx.lineWidth = isSealed ? 1.2 : 2.3;
    ctx.beginPath();
    ctx.moveTo(gx, -L * 0.03);
    ctx.lineTo(gx - 2, L * 0.045);
    ctx.stroke();
  }

  // Ventral jaw gape during Ch 3 squid strike
  if (biteOpen > 0.02) {
    const jawDrop = biteOpen * L * 0.036;
    ctx.fillStyle = '#060c14';
    ctx.beginPath();
    ctx.moveTo(L * 0.43, L * 0.028);
    ctx.quadraticCurveTo(L * 0.38, L * 0.032, L * 0.33, L * 0.046);
    ctx.quadraticCurveTo(L * 0.38, L * 0.042 + jawDrop, L * 0.43, L * 0.028);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }
  ctx.restore();

  // 5-Layer Radiographic X-Ray Stack
  if (xrayAlpha > 0.02) {
    ctx.save();
    ctx.globalAlpha = xrayAlpha;
    // L1: Cyan glass shell + rim (body + falcate dorsal fin + pectoral fin)
    ctx.fillStyle = 'rgba(72, 124, 166, 0.24)';
    ctx.strokeStyle = 'rgba(138, 232, 255, 0.78)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(L * 0.04, -L * 0.09);
    ctx.quadraticCurveTo(-L * 0.02, -L * 0.30, -L * 0.11, -L * 0.26);
    ctx.quadraticCurveTo(-L * 0.07, -L * 0.14, -L * 0.12, -L * 0.08);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(L * 0.12, L * 0.06);
    ctx.lineTo(-L * 0.04, L * 0.22);
    ctx.lineTo(-L * 0.08, L * 0.07);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    traceBody();
    ctx.fillStyle = 'rgba(72, 124, 166, 0.24)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(138, 232, 255, 0.78)';
    ctx.lineWidth = 1.9;
    ctx.stroke();

    // L2: Low-alpha inner core thermal wash (<= 0.25 alpha)
    const coreGrad = ctx.createRadialGradient(L * 0.04, 0, L * 0.02, L * 0.04, 0, L * 0.24);
    coreGrad.addColorStop(0, isChill ? 'rgba(96, 178, 255, 0.25)' : 'rgba(255, 110, 86, 0.25)');
    coreGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.ellipse(L * 0.04, 0, L * 0.24, L * 0.09, 0, 0, Math.PI * 2);
    ctx.fill();

    // L3: Articulated cartilaginous spine + chondrocranium/jaw + fin radials
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.60)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 3]);
    ctx.beginPath();
    ctx.moveTo(L * 0.36, -L * 0.01);
    ctx.quadraticCurveTo(0, -L * 0.01, -L * 0.50, sway * L * 0.5);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(L * 0.36, -L * 0.01);
    ctx.lineTo(L * 0.45, -L * 0.012);
    ctx.stroke();
    // Chondrocranium & articulated jaw contour
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.54)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.ellipse(L * 0.39, -L * 0.004, L * 0.052, L * 0.022, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(L * 0.42, L * 0.022);
    ctx.lineTo(L * 0.34, L * 0.036);
    ctx.stroke();
    // Fin radials (dorsal + pectoral)
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.42)';
    ctx.lineWidth = 1.1;
    for (let r = 0; r < 3; r++) {
      ctx.beginPath();
      ctx.moveTo(L * (0.01 - r * 0.03), -L * 0.09);
      ctx.lineTo(L * (-0.03 - r * 0.025), -L * (0.21 - r * 0.03));
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(L * (0.08 - r * 0.035), L * 0.07);
      ctx.lineTo(L * (0.00 - r * 0.02), L * (0.17 - r * 0.02));
      ctx.stroke();
    }

    // L4: Myoglobin red-muscle band, brain, dorsal aorta, iconic beating heart, 5 gill arches, oily liver, ampullae pores
    ctx.fillStyle = isChill ? 'rgba(125, 45, 92, 0.48)' : 'rgba(159, 18, 57, 0.55)';
    ctx.beginPath();
    ctx.ellipse(-L * 0.05, -L * 0.005, L * 0.18, L * 0.024, 0, 0, Math.PI * 2);
    ctx.fill();

    // Brain (#f472b6)
    ctx.fillStyle = '#f472b6';
    ctx.beginPath();
    ctx.ellipse(L * 0.39, -L * 0.006, L * 0.024, L * 0.012, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = isChill ? 'rgba(96, 190, 255, 0.85)' : 'rgba(244, 63, 94, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(L * 0.22, L * 0.02);
    ctx.lineTo(-L * 0.18, 0);
    ctx.stroke();

    const hb = 1 + 0.16 * Math.pow(Math.max(0, Math.sin(ep.heartPhase)), 4);
    const hx = L * 0.17;
    const hy = L * 0.035;
    const hs = L * 0.024 * hb;
    ctx.save();
    rctx.drawGlowSprite(ctx, hx, hy, hs * 1.9, hs * 1.9, 'heart_glow_rose', 255, 59, 92, 0.55);
    ctx.fillStyle = '#ff3b5c';
    ctx.beginPath();
    ctx.moveTo(hx, hy + hs * 0.85);
    ctx.bezierCurveTo(hx - hs * 1.35, hy + hs * 0.05, hx - hs * 1.1, hy - hs * 0.95, hx, hy - hs * 0.35);
    ctx.bezierCurveTo(hx + hs * 1.1, hy - hs * 0.95, hx + hs * 1.35, hy + hs * 0.05, hx, hy + hs * 0.85);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = isSealed ? '#ffd166' : isChill ? '#38bdf8' : '#fb7185';
    ctx.lineWidth = 2.2;
    for (let g = 0; g < 5; g++) {
      const gx = L * (0.21 - g * 0.018);
      ctx.beginPath();
      ctx.moveTo(gx, -L * 0.035);
      ctx.quadraticCurveTo(gx + 3, 0, gx - 2, L * 0.045);
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(250, 204, 21, 0.34)';
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(-L * 0.03, L * 0.03, L * 0.11, L * 0.034, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#38e8ff';
    for (let p = 0; p < 5; p++) {
      ctx.beginPath();
      ctx.arc(L * (0.37 + p * 0.022), L * (0.012 - p * 0.004), 1.9, 0, Math.PI * 2);
      ctx.fill();
    }

    // Swallowed jewel squid bolus sliding down the throat in X-Ray mode
    if (storyT >= 67.2 && storyT < 71.8) {
      const swallowU = Math.max(0, Math.min(1, (storyT - 67.2) / 3.2));
      const bolusAlpha = swallowU < 0.15 ? swallowU / 0.15 : 1 - Math.max(0, (storyT - 70.6) / 1.2);
      const bx = L * (0.35 - swallowU * 0.25);
      const by = L * (0.032 - swallowU * 0.008);
      ctx.save();
      ctx.globalAlpha = xrayAlpha * Math.max(0, bolusAlpha) * 0.85;
      ctx.fillStyle = '#c4b5fd';
      ctx.beginPath();
      ctx.ellipse(bx, by, L * 0.024, L * 0.011, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  // Close-range (<1 m) electro-sweep field arcs in Ch 3
  if (ep.electroSweepAmp > 0.05 && ep.squidDistM < 1.0) {
    ctx.save();
    ctx.globalAlpha = ep.electroSweepAmp;
    ctx.strokeStyle = xrayAlpha > 0.3 ? 'rgba(250, 204, 21, 0.78)' : 'rgba(56, 232, 255, 0.58)';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([4, 4]);
    for (let r = 1; r <= 3; r++) {
      ctx.beginPath();
      ctx.arc(L * 0.47, ep.yawSweepRad * L * 0.14, L * 0.08 * r, -0.65, 0.65);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();

  // Hover rings for clickable hero targets
  if (hoveredFeature === 'hammerhead_cephalofoil') {
    ctx.save();
    ctx.strokeStyle = 'rgba(56, 232, 255, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(layout.cephalofoilX, layout.cephalofoilY, Math.max(24, L * 0.11), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  } else if (hoveredFeature === 'hammerhead_gills') {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(layout.gillX, layout.gillY, Math.max(24, L * 0.11), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  } else if (hoveredFeature === 'hammerhead_hero') {
    ctx.save();
    ctx.strokeStyle = 'rgba(251, 113, 133, 0.75)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(layout.sharkX, sharkCy, Math.max(46, L * 0.28), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  endHeroInspect(ctx, hammerheadInspect);
  if (ep.depthM < 65) {
    const causticA = Math.max(0, 1 - ep.depthM / 65) * 0.28 * (1 - 0.74 * xrayAlpha);
    if (causticA > 0.02) {
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(layout.sharkX, sharkCy, L * 0.36, L * 0.10, ep.pitchRad, 0, Math.PI * 2);
      ctx.clip();
      drawDorsalCaustics(ctx, time, layout.sharkX - L * 0.36, layout.sharkX + L * 0.36, sharkCy - L * 0.12, sharkCy + L * 0.08, causticA, 2.0);
      ctx.restore();
    }
  }
  if (ep.depthM > 250) {
    drawBioBloomLayer(ctx, HAMMERHEAD_BIO_CLOUD, layout.squidX, layout.squidY, 34, time, 'front', 0.42 * (1 - 0.55 * xrayAlpha));
  }
  drawEpisodeWaterColumn25d(ctx, rctx, {
    width: w,
    height: h,
    time,
    pass: 'fg',
    preset: hhPreset,
    xrayAlpha,
    cameraDepth: ep.depthM,
  });

  // Layer 5: Upright Museum-Diagram Organ Pills (HUD-clamped; Tier 4 column passed as rect exclusions)
  if (xrayAlpha > 0.04) {
    const cos = Math.cos(ep.pitchRad);
    const sin = Math.sin(ep.pitchRad);
    const toScr = (lx: number, ly: number): { x: number; y: number } => ({
      x: layout.sharkX + lx * cos - ly * sin,
      y: sharkCy + lx * sin + ly * cos,
    });
    const gOrg = toScr(L * 0.18, -L * 0.02);
    const hOrg = toScr(L * 0.17, L * 0.04);
    const lOrg = toScr(-L * 0.03, L * 0.03);
    const eOrg = toScr(L * 0.43, -L * 0.01);
    const gillLbl = isSealed
      ? 'Gills: SEALED • Thermos'
      : isChill
        ? `Gills: OPEN • ${ep.waterTempC.toFixed(1)}°C Chill!`
        : `Gills: OPEN • ${ep.waterTempC.toFixed(1)}°C`;
    const gillCol = isSealed ? '#ffd166' : isChill ? '#38bdf8' : '#fb7185';
    drawXrayOrganPills(
      ctx,
      rctx,
      [
        { organ: gOrg, slot: { x: gOrg.x - 32, y: gOrg.y - 68 }, text: gillLbl, color: gillCol },
        {
          organ: hOrg,
          slot: { x: hOrg.x + 22, y: hOrg.y + 68 },
          text: `♥ ${ep.bpm} bpm • Core ${ep.coreTempC.toFixed(1)}°C`,
          color: '#ff3b5c',
        },
        { organ: lOrg, slot: { x: lOrg.x - 72, y: lOrg.y + 62 }, text: 'Oily Liver (No Lungs)', color: '#facc15' },
        { organ: eOrg, slot: { x: eOrg.x + 56, y: eOrg.y - 54 }, text: 'Electro-Pores (<1 m)', color: '#38e8ff' },
      ],
      w,
      h,
      xrayAlpha,
      {
        exclusions: [hammerheadTelemetryCardRect(w, h), hammerheadTopDownInsetRect(w, h)].filter(
          (r): r is HudRect => r !== null
        ),
        onHero: true,
      }
    );
  }

  // Tier 3 Transient Kinetic Badges
  const badgeCenterX = Math.min(w * 0.44, (w - (w >= 700 && h >= 620 ? 314 : 168)) * 0.5);
  if (storyT >= 27.5 && storyT < 33.5) {
    drawCuttlefishKineticBadge(ctx, rctx, badgeCenterX, 112, 'GILLS SEALED • THERMOS LOCKED', '#ffd166', w, h);
  } else if (storyT >= 56.0 && storyT < 62.5) {
    drawCuttlefishKineticBadge(ctx, rctx, badgeCenterX, 112, '< 1 m ELECTRO-LOCK', '#38e8ff', w, h);
  } else if (isChill && storyT >= 81.5 && storyT < 87.5) {
    drawCuttlefishKineticBadge(ctx, rctx, badgeCenterX, 112, '290 m ASCENT CHILL: -2.8°C!', '#38bdf8', w, h);
  }

  // Tier 4 Stacked Right-Edge Column (Thermos + Synchronized Top-Down Dorsal Inset)
  drawHammerheadTelemetryCard(ctx, ep, w, h);
  // The top-down inset fades while the hero is magnified (Decision 4).
  const insetFade = 1 - heroInspectT(rctx);
  if (insetFade > 0.02) {
    ctx.save();
    ctx.globalAlpha *= insetFade;
    drawHammerheadTopDownInset(ctx, ep, time, xrayAlpha, w, h);
    ctx.restore();
  }
}


// ============================================================================
// Episode 20: Sailfish — "The Invisible Sword"
// ============================================================================

let _cachedSardineSprite: HTMLCanvasElement | null = null;


function getSailfishSardineSprite(): HTMLCanvasElement | null {
  if (_cachedSardineSprite) return _cachedSardineSprite;
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 28;
  const g = c.getContext('2d');
  if (!g) return null;
  g.translate(32, 14);
  const grad = g.createLinearGradient(0, -8, 0, 8);
  grad.addColorStop(0, '#334155');
  grad.addColorStop(0.35, '#94a3b8');
  grad.addColorStop(0.65, '#f8fafc');
  grad.addColorStop(1, '#cbd5e1');
  g.fillStyle = grad;
  g.beginPath();
  g.moveTo(22, 0);
  g.bezierCurveTo(12, -7, -12, -6, -18, 0);
  g.bezierCurveTo(-12, 6, 12, 7, 22, 0);
  g.fill();
  // Tail fork
  g.fillStyle = '#475569';
  g.beginPath();
  g.moveTo(-17, 0);
  g.lineTo(-26, -7);
  g.lineTo(-23, 0);
  g.lineTo(-26, 7);
  g.closePath();
  g.fill();
  // Dark dorsal edge + eye specular
  g.strokeStyle = '#1e293b';
  g.lineWidth = 1.2;
  g.beginPath();
  g.moveTo(-15, -2.5);
  g.quadraticCurveTo(0, -6.5, 19, -1.5);
  g.stroke();
  g.fillStyle = '#020617';
  g.beginPath();
  g.arc(16, -1.2, 1.7, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#ffffff';
  g.beginPath();
  g.arc(16.5, -1.7, 0.6, 0, Math.PI * 2);
  g.fill();
  _cachedSardineSprite = c;
  return _cachedSardineSprite;
}


interface SailfishPaths {
  farPec: Path2D;
  tail: Path2D;
  sail: Path2D;
  body: Path2D;
  rays: Path2D;
  hi: Path2D;
  bars: Path2D;
  pelv: Path2D;
  sailRim: Path2D;
  rim: Path2D;
  nearPec: Path2D;
}


let _sfPaths: SailfishPaths | null = null;


function getSailfishPaths(): SailfishPaths {
  if (_sfPaths) return _sfPaths;
  _sfPaths = {
    farPec: new Path2D('M10 6 L-2 16 L14 7 Z'),
    tail: new Path2D('M-50 0 L-64 -15 L-58 0 L-64 15 Z'),
    sail: new Path2D('M-22 -5 C-14 -36 28 -38 46 -5 Z'),
    body: new Path2D(
      'M-52 0 C-40 -5 -30 -9 -16 -10 C10 -11 40 -8 62 -1 L62 1 C40 8 10 10 -16 9 C-30 8 -40 5 -52 0 Z'
    ),
    rays: new Path2D(
      'M-14 -5 L-10 -24 M-4 -5 L0 -29 M6 -5 L10 -31 M16 -5 L20 -30 M26 -5 L30 -25 M36 -5 L38 -15 M-18 -5 L-15 -18 M2 -5 L5 -30 M11 -5 L15 -31 M21 -5 L25 -28 M31 -5 L34 -21 M40 -5 L42 -11'
    ),
    hi: new Path2D('M-30 -6 C-6 -9 26 -8 54 -3'),
    bars: new Path2D(
      'M-28 -6 q2 5 0 11 M-16 -8 q2.5 7 0 15 M-4 -9 q3 8 0 17 M8 -9 q3 8 0 17 M20 -8 q2.5 7 0 15 M32 -6 q2 5 0 11'
    ),
    pelv: new Path2D('M18 3 L30 14 L24 3 Z'),
    sailRim: new Path2D('M-22 -5 C-14 -36 28 -38 46 -5'),
    // Upper body contour: rim light from the sun overhead (Tier A, dimensional-rendering-spec)
    rim: new Path2D('M-50 -1 C-40 -5 -30 -9 -16 -10 C10 -11 40 -8 61 -1.5'),
    // Near pectoral: overlaps the body, lighter than the far one
    nearPec: new Path2D('M40 3 L27 12 L43 5 Z'),
  };
  return _sfPaths;
}


interface SailfishDrawOpts {
  dark?: number;
  sail?: number;
  yaw?: number;
  xa?: number;
  phase?: number;
  stomachFill?: number;
  heartPhase?: number;
  motionBlur?: number;
}


function drawSailfishActor(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  L: number,
  dir: 1 | -1,
  pitch: number,
  time: number,
  opts: SailfishDrawOpts = {}
): {
  sail: { x: number; y: number };
  teeth: { x: number; y: number };
  heart: { x: number; y: number };
  gills: { x: number; y: number };
  stomach: { x: number; y: number };
  tip: { x: number; y: number };
} {
  const sf = getSailfishPaths();
  const k = L / 166;
  const px = 1 / k;
  const dark = Math.max(0, Math.min(1, opts.dark ?? 0));
  const sail = Math.max(0, Math.min(1, opts.sail ?? 1));
  const yaw = opts.yaw ?? 0;
  const xa = Math.max(0, Math.min(1, opts.xa ?? 0));
  const ph = opts.phase ?? 0;
  const stomachFill = Math.max(0, Math.min(1, opts.stomachFill ?? 0));
  const heartPhase = opts.heartPhase ?? time * 7;
  const motionBlur = opts.motionBlur ?? 0;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(pitch);
  ctx.scale(dir * k, k);
  ctx.lineCap = 'round';

  const baseAlpha = ctx.globalAlpha;
  const skinAlpha = baseAlpha * (1 - 0.74 * xa);
  ctx.globalAlpha = skinAlpha;

  // Far pectoral (behind, darker — Tier A/B near/far cue)
  ctx.fillStyle = dark > 0.5 ? '#020617' : '#0b1220';
  ctx.fill(sf.farPec);

  // Tail beat driven by state.time
  ctx.save();
  ctx.translate(-50, 0);
  ctx.rotate(Math.sin(time * 5.2 + ph) * 0.12);
  ctx.translate(50, 0);
  ctx.fillStyle = dark > 0.5 ? '#020617' : '#0b1220';
  ctx.fill(sf.tail);
  ctx.restore();

  // Backlit translucent dorsal sail (Layer 1 natural)
  ctx.save();
  ctx.translate(0, -5);
  ctx.scale(1, 0.25 + 0.75 * sail);
  ctx.translate(0, 5);
  const sg = ctx.createLinearGradient(0, -5, 0, -36);
  sg.addColorStop(0, '#0b1220');
  sg.addColorStop(0.7, '#1e3a8a');
  sg.addColorStop(1, '#3b5bab');
  ctx.globalAlpha = skinAlpha * 0.93;
  ctx.fillStyle = sg;
  ctx.fill(sf.sail);
  ctx.globalAlpha = skinAlpha;
  ctx.strokeStyle = 'rgba(147, 197, 253, 0.45)';
  ctx.lineWidth = 0.8;
  ctx.stroke(sf.rays);
  ctx.strokeStyle = '#bfdbfe';
  ctx.lineWidth = 1.2;
  ctx.stroke(sf.sailRim);
  ctx.fillStyle = '#020617';
  for (const [sx, sy] of [[-2, -17], [12, -21], [26, -17]] as const) {
    ctx.beginPath();
    ctx.arc(sx, sy, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Countershaded body gradient (blends smoothly into dark attack flash, C4)
  const bg = ctx.createLinearGradient(0, -10, 0, 10);
  if (dark > 0.45) {
    bg.addColorStop(0, '#020617');
    bg.addColorStop(0.5, '#111827');
    bg.addColorStop(0.85, '#334155');
    bg.addColorStop(1, '#1e293b');
  } else {
    bg.addColorStop(0, '#0b1220');
    bg.addColorStop(0.32, '#1e293b');
    bg.addColorStop(0.46, '#94a3b8');
    bg.addColorStop(0.62, '#e2e8f0');
    bg.addColorStop(0.85, '#f8fafc');
    bg.addColorStop(1, '#94a3b8');
  }
  ctx.fillStyle = bg;
  ctx.fill(sf.body);

  // Rim light along the back + sun highlight & wrapping flank bars (one light source: the sun overhead)
  ctx.strokeStyle = 'rgba(147, 197, 253, 0.7)';
  ctx.lineWidth = 0.9;
  ctx.stroke(sf.rim);
  ctx.strokeStyle = dark > 0.45 ? 'rgba(147, 197, 253, 0.45)' : 'rgba(255, 255, 255, 0.4)';
  ctx.lineWidth = 1.3;
  ctx.stroke(sf.hi);
  ctx.strokeStyle = '#60a5fa';
  ctx.lineWidth = dark > 0.45 ? 1.6 : 1.3;
  ctx.setLineDash(dark > 0.45 ? [] : [1.6, 1.6]);
  ctx.stroke(sf.bars);
  ctx.setLineDash([]);

  // C4 attack orange spots
  if (dark > 0.2) {
    ctx.globalAlpha = skinAlpha * dark;
    ctx.fillStyle = '#fb923c';
    for (const [ox, oy] of [[-22, 2], [-10, -1], [2, 2], [14, -1]] as const) {
      ctx.beginPath();
      ctx.arc(ox, oy, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = skinAlpha;
  }

  // Near pelvic fin
  ctx.fillStyle = dark > 0.45 ? '#334155' : '#cbd5e1';
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 0.5;
  ctx.fill(sf.pelv);
  ctx.stroke(sf.pelv);
  // Near pectoral fin (over the body, lighter than the far one)
  ctx.fillStyle = dark > 0.45 ? '#475569' : '#e2e8f0';
  ctx.fill(sf.nearPec);
  ctx.stroke(sf.nearPec);

  // Bill (sideways slash foreshortens horizontally and traces flattened ellipse vertically)
  const bl = 40 * Math.cos(yaw);
  const by = 7 * Math.sin(yaw);
  if (motionBlur > 0.05) {
    ctx.save();
    ctx.globalAlpha = skinAlpha * motionBlur * 0.45;
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(62, 0);
    ctx.lineTo(62 + bl, by - 4);
    ctx.moveTo(62, 0);
    ctx.lineTo(62 + bl, by + 4);
    ctx.stroke();
    ctx.restore();
  }
  ctx.strokeStyle = dark > 0.45 ? '#020617' : '#0b1220';
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.moveTo(62, 0);
  ctx.lineTo(62 + bl, by);
  ctx.stroke();
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 0.5;
  ctx.beginPath();
  ctx.moveTo(64, -0.6);
  ctx.lineTo(60 + bl, by - 0.6);
  ctx.stroke();

  // Eye + specular dot
  ctx.fillStyle = dark > 0.45 ? '#fde047' : '#020617';
  ctx.beginPath();
  ctx.arc(54, -2, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(54 + 0.8 * dir, -2.8, 0.8, 0, Math.PI * 2);
  ctx.fill();

  // 5-Layer Radiographic X-Ray (x-ray-spec.md)
  if (xa > 0.02) {
    ctx.globalAlpha = baseAlpha * xa;
    // Layer 1: Glass hull + cyan rim
    ctx.fillStyle = 'rgba(92, 132, 172, 0.26)';
    ctx.fill(sf.body);
    ctx.strokeStyle = 'rgba(138, 232, 255, 0.78)';
    ctx.lineWidth = 2 * px;
    ctx.stroke(sf.body);

    ctx.save();
    ctx.translate(0, -5);
    ctx.scale(1, 0.25 + 0.75 * sail);
    ctx.translate(0, 5);
    ctx.fillStyle = 'rgba(66, 114, 158, 0.40)';
    ctx.fill(sf.sail);
    ctx.stroke(sf.sailRim);
    // Layer 3: Sail fin rays
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.62)';
    ctx.lineWidth = 1.2 * px;
    ctx.stroke(sf.rays);
    ctx.restore();

    // Layer 4: Sail erector-muscle & dorsal red-muscle bands
    ctx.strokeStyle = 'rgba(159, 18, 57, 0.75)';
    ctx.lineWidth = 2.4 * px;
    ctx.beginPath();
    ctx.moveTo(-20, -6);
    ctx.lineTo(44, -6);
    ctx.stroke();
    ctx.lineWidth = 2.0 * px;
    ctx.beginPath();
    ctx.moveTo(-36, -3);
    ctx.lineTo(28, -4);
    ctx.stroke();

    // Layer 3: Segmented spine, 7 ribs, skull, pelvic rays, rostrum + one-side-worn micro-teeth
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.60)';
    ctx.lineWidth = 1.9 * px;
    ctx.setLineDash([3 * px, 1.5 * px]);
    ctx.beginPath();
    ctx.moveTo(50, -1);
    ctx.quadraticCurveTo(0, -3, -52, Math.sin(time * 5.2 + ph) * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.lineWidth = 1.4 * px;
    for (let i = 0; i < 7; i++) {
      const rx = 34 - i * 7;
      ctx.beginPath();
      ctx.moveTo(rx, -2);
      ctx.quadraticCurveTo(rx - 3, 3, rx - 2, 7);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.ellipse(53, -1, 7, 5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.50)';
    ctx.stroke(sf.pelv);

    // Rostrum (brighter bone) + micro-teeth (full on right/top, worn shorter on left/bottom for lefty hero)
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.82)';
    ctx.lineWidth = 1.6 * px;
    ctx.beginPath();
    ctx.moveTo(60, 0);
    ctx.lineTo(62 + bl, by);
    ctx.stroke();
    for (let q = 4; q < bl - 2; q += 3.2) {
      const bx = 62 + q;
      const byy = (by * q) / Math.max(1, bl);
      ctx.beginPath();
      ctx.moveTo(bx, byy - 0.6);
      ctx.lineTo(bx + 0.6, byy - 2.2);
      ctx.moveTo(bx, byy + 0.6);
      ctx.lineTo(bx + 0.3, byy + 1.0);
      ctx.stroke();
    }

    // Layer 4: Gills (warm coral #fb7185), aorta, iconic beating heart, brain, stomach
    ctx.strokeStyle = '#fb7185';
    ctx.lineWidth = 1.3 * px;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(46 - i * 1.8, 2, 4.5, 1.1, 2.7);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.82)';
    ctx.lineWidth = 1.8 * px;
    ctx.beginPath();
    ctx.moveTo(38, 4);
    ctx.quadraticCurveTo(30, -2, -40, -2);
    ctx.stroke();

    const beat = 0.5 + 0.5 * Math.sin(heartPhase);
    ctx.fillStyle = `rgba(255, 59, 92, ${0.35 + beat * 0.3})`;
    ctx.beginPath();
    ctx.arc(38, 4, 4 + beat, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff3b5c';
    ctx.beginPath();
    ctx.moveTo(38, 6.5);
    ctx.bezierCurveTo(34, 3, 35.5, 0.8, 38, 2.6);
    ctx.bezierCurveTo(40.5, 0.8, 42, 3, 38, 6.5);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 130, 160, 0.85)';
    ctx.beginPath();
    ctx.arc(54, -4, 1.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 1.2 * px;
    ctx.beginPath();
    ctx.ellipse(18, 3, 7, 3, 0, 0, Math.PI * 2);
    ctx.stroke();
    if (stomachFill > 0.04) {
      ctx.fillStyle = `rgba(74, 222, 128, ${0.35 * stomachFill})`;
      ctx.beginPath();
      ctx.ellipse(18, 3, 6.5 * stomachFill, 2.6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();

  const cos = Math.cos(pitch);
  const sin = Math.sin(pitch);
  const toScreen = (u: number, v: number) => ({
    x: x + dir * (u * cos - v * sin) * k,
    y: y + (dir * u * sin + v * cos) * k,
  });

  return {
    sail: toScreen(10, -5 - 26 * (0.25 + 0.75 * sail)),
    teeth: toScreen(62 + bl * 0.6, by * 0.6),
    heart: toScreen(38, 4),
    gills: toScreen(45, 2),
    stomach: toScreen(18, 3),
    tip: toScreen(62 + bl, by),
  };
}


function drawSailfishSardineBall(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  count: number,
  time: number,
  opts: { calm?: boolean; woundFrac?: number; haze?: number; repulsors?: readonly RepulsorActor[] } = {}
): void {
  const sprite = getSailfishSardineSprite();
  const haze = opts.haze ?? 1;
  const speed = opts.calm ? 0.12 : 0.45;
  const woundStep = opts.woundFrac && opts.woundFrac > 0 ? Math.max(2, Math.round(1 / opts.woundFrac)) : 0;
  const repulsors = opts.repulsors ?? [];

  ctx.save();
  // Two passes so the dimmer, smaller back layer always sits behind the crisp front layer (Tier B)
  for (let pass = 0; pass < 2; pass++)
  for (let i = pass === 0 ? 0 : 1; i < count; i += 2) {
    const a = i * 2.399 + time * speed;
    const rr = r * Math.sqrt((i + 0.5) / count);
    let sx = cx + Math.cos(a) * rr;
    let sy = cy + Math.sin(a) * rr * 0.72;
    if (repulsors.length > 0 && !opts.calm) {
      const rep = computeBodyRepulsionOffset(sx, sy, repulsors, 1.0);
      sx += rep.dx;
      sy += rep.dy;
    }
    const isWounded = woundStep > 0 && i % woundStep === 0;
    if (isWounded) {
      sx += Math.sin(time * 8.5 + i * 1.7) * 2.4;
      sy += Math.cos(time * 7.2 + i * 1.3) * 1.8;
    }
    const back = i % 2 === 0;
    ctx.globalAlpha = (back ? 0.45 : 1) * haze;
    const s = back ? r * 0.18 : r * 0.26;
    const dir = Math.sin(a) > 0 ? 1 : -1;
    if (sprite) {
      ctx.save();
      ctx.translate(sx, sy);
      ctx.scale(dir, 1);
      ctx.drawImage(sprite, -s * 0.5, -s * 0.22, s, s * 0.44);
      ctx.restore();
    } else {
      ctx.fillStyle = back ? '#64748b' : '#f8fafc';
      ctx.beginPath();
      ctx.ellipse(sx, sy, s * 0.45, s * 0.16, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Mirror peeled silver scales onto main-view clipped sardines
    if (isWounded && !back) {
      ctx.save();
      ctx.fillStyle = `rgba(240, 249, 255, ${(0.72 * haze).toFixed(3)})`;
      for (let sc = 0; sc < 2; sc++) {
        const scPhase = (time * 0.9 + i * 0.23 + sc * 0.5) % 1;
        ctx.beginPath();
        ctx.ellipse(
          sx + Math.cos(i + sc * 2) * (6 + scPhase * 14),
          sy + scPhase * 12,
          1.7,
          0.85,
          time * 3 + sc,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
      ctx.restore();
    }
    if (!back && woundStep > 0 && i % woundStep === 1) {
      ctx.fillStyle = '#fb7185';
      ctx.beginPath();
      ctx.ellipse(sx, sy, s * 0.14, s * 0.06, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}


function drawSailfishTopViewInset(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: SailfishInvisibleSwordState,
  w: number,
  h: number
): void {
  if (ep.topViewAlpha <= 0.04) return;
  const rect = sailfishTopViewRect(w, h);
  const slash = evaluateSailfishSlash(ep.strikeU);
  const px = rect.x + rect.w * 0.36;
  const py = rect.y + rect.h * 0.5;
  const bl = rect.w * 0.3;
  const a = slash.topViewAngleRad * 0.62;

  ctx.save();
  ctx.globalAlpha *= ep.topViewAlpha;
  const panelGrad = ctx.createLinearGradient(rect.x, rect.y, rect.x, rect.y + rect.h);
  panelGrad.addColorStop(0, '#136075');
  panelGrad.addColorStop(1, '#092f42');
  ctx.fillStyle = panelGrad;
  ctx.strokeStyle = 'rgba(138, 232, 255, 0.62)';
  ctx.lineWidth = 1.4;
  rctx.roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 14);
  ctx.fill();
  ctx.stroke();

  ctx.save();
  ctx.beginPath();
  rctx.roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 14);
  ctx.clip();

  // Subtle inner rim highlight
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.10)';
  ctx.lineWidth = 1;
  rctx.roundRect(ctx, rect.x + 1.5, rect.y + 1.5, rect.w - 3, rect.h - 3, 12.5);
  ctx.stroke();

  // Sardines from above (two hit sardines turn pink #fb7185 on slash contact)
  const cx = px + bl * 0.95;
  const cy = py;
  for (let i = 0; i < 26; i++) {
    const q = i * 2.399;
    const rr = rect.h * 0.3 * Math.sqrt((i + 0.5) / 26);
    const sx = cx + Math.cos(q) * rr;
    const sy = cy + Math.sin(q) * rr;
    const hit1 = i === 3 && slash.contact1;
    const hit2 = i === 14 && slash.contact2;
    ctx.fillStyle = hit1 || hit2 ? '#fb7185' : '#f8fafc';
    ctx.beginPath();
    ctx.ellipse(sx, sy, 3.4, 1.2, q, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sweep arc + 6 motion ghosts
  ctx.strokeStyle = 'rgba(254, 249, 195, 0.9)';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.arc(px, py, bl, -0.72, 0.72);
  ctx.stroke();
  ctx.setLineDash([]);

  for (let g = 6; g >= 1; g--) {
    ctx.strokeStyle = `rgba(248, 250, 252, ${0.09 * (7 - g)})`;
    ctx.lineWidth = 2;
    const ga = a - g * 0.07;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px + Math.cos(ga) * bl, py + Math.sin(ga) * bl);
    ctx.stroke();
  }

  // Dorsal sailfish body + folded sail edge-on + tail + pectorals + sweeping bill
  ctx.fillStyle = '#111827';
  ctx.beginPath();
  ctx.ellipse(px - rect.w * 0.17, py, rect.w * 0.18, rect.h * 0.055, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1e3a8a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(px - rect.w * 0.3, py);
  ctx.lineTo(px - rect.w * 0.04, py);
  ctx.stroke();
  ctx.fillStyle = '#0b1220';
  ctx.beginPath();
  ctx.moveTo(px - rect.w * 0.33, py);
  ctx.lineTo(px - rect.w * 0.4, py - rect.h * 0.1);
  ctx.lineTo(px - rect.w * 0.37, py);
  ctx.lineTo(px - rect.w * 0.4, py + rect.h * 0.1);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(px - rect.w * 0.08, py - rect.h * 0.03);
  ctx.lineTo(px - rect.w * 0.13, py - rect.h * 0.12);
  ctx.lineTo(px - rect.w * 0.1, py - rect.h * 0.03);
  ctx.moveTo(px - rect.w * 0.08, py + rect.h * 0.03);
  ctx.lineTo(px - rect.w * 0.13, py + rect.h * 0.12);
  ctx.lineTo(px - rect.w * 0.1, py + rect.h * 0.03);
  ctx.fill();

  ctx.strokeStyle = '#020617';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(px, py);
  ctx.lineTo(px + Math.cos(a) * bl, py + Math.sin(a) * bl);
  ctx.stroke();

  // Polished header pill inside Top-View Inset
  const hdrLabel = w < 700 ? 'TOP VIEW' : 'TOP VIEW • ±40° SLASH';
  ctx.font = '800 9.5px Nunito, Outfit, sans-serif';
  const hdrW = ctx.measureText(hdrLabel).width + 14;
  ctx.fillStyle = 'rgba(4, 12, 28, 0.78)';
  ctx.strokeStyle = 'rgba(92, 225, 255, 0.55)';
  ctx.lineWidth = 1;
  rctx.roundRect(ctx, rect.x + 8, rect.y + 8, hdrW, 18, 9);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#8ae8ff';
  ctx.textAlign = 'left';
  ctx.fillText(hdrLabel, rect.x + 15, rect.y + 20);
  ctx.restore();
  ctx.restore();
}


function drawSailfishHuntCard(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: SailfishInvisibleSwordState,
  w: number,
  h: number
): void {
  const rect = sailfishHuntCardRect(w, h);
  const { x, y, w: cw, h: ch } = rect;
  const compact = w < 700 || isLandscapePhone(w, h);
  const cardAlpha = sailfishHuntCardAlpha(ep.topViewAlpha, w, h);
  if (cardAlpha <= 0.02) return;

  ctx.save();
  ctx.globalAlpha *= cardAlpha;
  const cardGrad = ctx.createLinearGradient(x, y, x, y + ch);
  cardGrad.addColorStop(0, 'rgba(7, 20, 42, 0.88)');
  cardGrad.addColorStop(1, 'rgba(4, 12, 28, 0.84)');
  ctx.fillStyle = cardGrad;
  ctx.strokeStyle = 'rgba(138, 232, 255, 0.36)';
  ctx.lineWidth = 1.2;
  rctx.roundRect(ctx, x, y, cw, ch, 14);
  ctx.fill();
  ctx.stroke();

  // Accent header strip
  const accent =
    ep.chapter === 0 ? '#5ce1ff' : ep.chapter === 1 ? '#fde047' : ep.chapter === 2 ? '#fb7185' : '#4ade80';
  ctx.fillStyle = accent;
  rctx.roundRect(ctx, x + 10, y + 8, cw - 20, 2.5, 1.25);
  ctx.fill();

  const pad = compact ? 8 : 11;
  const header =
    ep.chapter === 0 ? 'PACK HUNT' : ep.chapter === 1 ? 'STEALTH BILL' : ep.chapter === 2 ? 'BILL TIP' : 'TEAM HUNT';
  const primary =
    ep.chapter === 0
      ? '6 Hunters'
      : ep.chapter === 1
        ? '0 Flinch'
        : ep.chapter === 2
          ? '~6 m/s'
          : `${ep.attacksCount} Attacks`;
  const secondary =
    ep.chapter === 0
      ? '0–5 m Surface'
      : ep.chapter === 1
        ? 'Inside School'
        : ep.chapter === 2
          ? '~13 g (peak)'
          : `${ep.catchesCount} Catch (~1/4)`;
  const badgeText =
    ep.chapter === 0
      ? 'SAILS UP'
      : ep.chapter === 1
        ? 'NO PANIC'
        : ep.chapter === 2
          ? '±40° SLASH'
          : ep.mythBadgeAlpha > 0.4
            ? 'MYTH: 110'
            : 'TURN-TAKING';

  ctx.fillStyle = '#8ae8ff';
  ctx.font = compact ? '800 9px Outfit, sans-serif' : '800 10px Outfit, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(header, x + pad, y + 24);

  ctx.fillStyle = '#f8fbff';
  ctx.font = compact ? '800 12px Nunito, sans-serif' : '800 14px Nunito, sans-serif';
  ctx.fillText(primary, x + pad, y + (compact ? 42 : 46));

  ctx.fillStyle = '#cbd5e1';
  ctx.font = compact ? '700 10px Nunito, sans-serif' : '700 11px Nunito, sans-serif';
  ctx.fillText(secondary, x + pad, y + (compact ? 57 : 64));

  // Status pill badge
  const pillY = y + (compact ? 66 : 74);
  const pillH = compact ? 18 : 21;
  ctx.fillStyle = `${accent}26`;
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1;
  rctx.roundRect(ctx, x + pad, pillY, cw - pad * 2, pillH, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f8fbff';
  ctx.font = compact ? '800 8.5px Nunito, sans-serif' : '800 9.5px Nunito, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(badgeText, x + cw / 2, pillY + (compact ? 12 : 14));

  // Bottom visual indicator (pack dots / stealth bar / acceleration bar / 1-in-4 catch dots)
  const meterY = y + (compact ? 94 : 112);
  if (ep.chapter === 0) {
    const count = 6;
    const gap = (cw - pad * 2) / count;
    for (let i = 0; i < count; i++) {
      ctx.fillStyle = i === 0 ? '#fde047' : '#5ce1ff';
      ctx.beginPath();
      ctx.arc(x + pad + gap * (i + 0.5), meterY + 4, compact ? 3 : 3.8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (ep.chapter === 3) {
    const slots = 4;
    const gap = (cw - pad * 2) / slots;
    for (let i = 0; i < slots; i++) {
      const done = i < ep.attacksCount;
      const caught = i === 3 && ep.catchesCount >= 1;
      ctx.fillStyle = caught ? '#4ade80' : done ? '#fb7185' : 'rgba(148, 163, 184, 0.28)';
      ctx.beginPath();
      ctx.arc(x + pad + gap * (i + 0.5), meterY + 4, compact ? 3.5 : 4.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    const fillFrac = ep.chapter === 1 ? 0.12 : 0.92;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    rctx.roundRect(ctx, x + pad, meterY, cw - pad * 2, 7, 3.5);
    ctx.fill();
    ctx.fillStyle = accent;
    rctx.roundRect(ctx, x + pad, meterY, (cw - pad * 2) * fillFrac, 7, 3.5);
    ctx.fill();
  }
  ctx.restore();
}


/**
 * Tier 2 environmental callout for Episode 20: a dotted leader from the label to its anchor plus a
 * boxed label (≤ 32 chars) clamped to the live-HUD band and pushed clear of the canvas exclusions.
 */
function drawSailfishEnvLabel(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  labelX: number,
  labelY: number,
  anchorX: number,
  anchorY: number,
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
  let bx = Math.max(14, Math.min(w - 14 - bw, labelX - bw / 2));
  let by = Math.max(96, Math.min(h - 170 - bh, labelY - bh / 2));
  for (const r of exclusions) {
    const hit = bx < r.x + r.w + 8 && bx + bw > r.x - 8 && by < r.y + r.h + 8 && by + bh > r.y - 8;
    if (hit) bx = Math.max(14, r.x - 8 - bw);
  }
  const cx = bx + bw / 2;
  const cy = by + bh / 2;
  drawDottedCalloutLeader(ctx, cx, cy, anchorX, anchorY, `${color}99`, color);
  ctx.fillStyle = 'rgba(4, 12, 26, 0.86)';
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.2;
  rctx.roundRect(ctx, bx, by, bw, bh, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f8fbff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, cx, cy + 0.5);
  ctx.restore();
  return { x: bx, y: by, w: bw, h: bh };
}


/**
 * Renders Episode 20: Sailfish — "The Invisible Sword"
 * (Mexican Caribbean sunlit surface stage, 6-hunter pack, cached Tier B sardine ball,
 * 4-beat forensic slash replay + Top-View Inset, Lefties & Righties, 5-layer X-Ray).
 */
export function drawSailfishInvisibleSwordEpisode(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: SailfishInvisibleSwordState,
  w: number,
  h: number,
  time: number,
  xrayAlpha: number,
  hoveredFeature: string | null
): void {
  // Keep the sim's spotlight resolver in sync with the live canvas size (resize, rotation, mobile).
  ep.sceneWidthPx = Math.max(320, w);
  ep.sceneHeightPx = Math.max(320, h);

  const sY = Math.max(58, h * 0.12);
  const wv = (x: number) =>
    sY + Math.sin(x * 0.011 + time * 1.35) * 6 + Math.sin(x * 0.024 - time * 0.95) * 3 + Math.cos(x * 0.006 + time * 0.55) * 2.2;
  const bw = (x: number) =>
    sY - 4 + Math.sin(x * 0.009 - time * 0.85 + 1.4) * 4.8 + Math.cos(x * 0.02 + time * 0.65) * 2.2;

  // Approved v6 sky & waterline reflection band
  const skyGrad = ctx.createLinearGradient(0, 0, 0, sY + 18);
  skyGrad.addColorStop(0, '#4986b0');
  skyGrad.addColorStop(0.42, '#82c1de');
  skyGrad.addColorStop(0.78, '#cfeaf4');
  skyGrad.addColorStop(1, '#efeede');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, sY + 28);

  const traceWave = (fn: (x: number) => number) => {
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w + 24; x += 24) ctx.lineTo(x, fn(x));
    ctx.lineTo(w, h);
    ctx.closePath();
  };
  ctx.fillStyle = 'rgba(14, 120, 142, 0.56)';
  traceWave(bw);
  ctx.fill();

  ctx.save();
  traceWave(wv);
  ctx.clip();
  const waterGrad = ctx.createLinearGradient(0, sY - 10, 0, h);
  waterGrad.addColorStop(0, '#38a3b6');
  waterGrad.addColorStop(0.06, '#2695a8');
  waterGrad.addColorStop(0.14, '#1c8ca0');
  waterGrad.addColorStop(0.45, '#1a7d93');
  waterGrad.addColorStop(0.75, '#16697e');
  waterGrad.addColorStop(1, '#14556b');
  ctx.fillStyle = waterGrad;
  ctx.fillRect(0, sY - 20, w, h);

  drawEpisodeWaterColumn25d(ctx, rctx, {
    width: w,
    height: h,
    time,
    pass: 'bg',
    preset: 'pelagicSunlit',
    xrayAlpha,
    surfaceY: sY,
  });

  // Snell waterline reflection band
  ctx.fillStyle = 'rgba(178, 244, 252, 0.20)';
  ctx.beginPath();
  for (let x = 0; x <= w + 24; x += 24) ctx.lineTo(x, wv(x));
  for (let x = w + 24; x >= 0; x -= 24) ctx.lineTo(x, wv(x) + 17 + Math.sin(x * 0.018 - time * 1.6) * 5);
  ctx.fill();

  // Production sun shafts (driven by state.time)
  ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < 9; i++) {
    const bx = w * (0.04 + i * 0.115) + Math.sin(time * 0.55 + i * 1.6) * 22;
    const top = wv(bx);
    const b = 42 + (i % 3) * 26;
    const k = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(time * 0.42 + i * 1.9));
    const warm = i % 3 === 1;
    const g = ctx.createLinearGradient(bx, top, bx - 68, h * 0.88);
    g.addColorStop(0, warm ? `rgba(254, 243, 199, ${0.22 * k})` : `rgba(154, 242, 244, ${0.24 * k})`);
    g.addColorStop(0.55, warm ? `rgba(253, 224, 71, ${0.06 * k})` : `rgba(56, 210, 220, ${0.08 * k})`);
    g.addColorStop(1, 'rgba(56, 210, 220, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(bx - b * 0.42, top);
    ctx.lineTo(bx + b * 0.58, top);
    ctx.lineTo(bx + b * 1.25 - 74, h * 0.88);
    ctx.lineTo(bx - b * 0.9 - 74, h * 0.88);
    ctx.fill();
  }
  ctx.restore();

  // Surface meniscus
  ctx.strokeStyle = 'rgba(240, 253, 255, 0.78)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x <= w + 24; x += 24) ctx.lineTo(x, wv(x));
  ctx.stroke();

  // Tier C Frigatebirds circling above (never dive or float, C16)
  ctx.save();
  ctx.globalAlpha = 0.7;
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 3; i++) {
    const fx = w * (0.3 + i * 0.2) + Math.sin(time * 0.3 + i * 2) * w * 0.06;
    const fy = sY - 14 - i * 5 + Math.sin(time * 0.8 + i) * 3;
    const fs = 7 - i;
    ctx.beginPath();
    ctx.moveTo(fx - 2 * fs, fy);
    ctx.quadraticCurveTo(fx - fs, fy - fs, fx, fy);
    ctx.quadraticCurveTo(fx + fs, fy - fs, fx + 2 * fs, fy);
    ctx.stroke();
  }
  ctx.restore();

  const layout = computeSailfishActorScreenCoords(ep, w, h);
  const L = layout.L;
  const ballR = layout.ballR;

  // Ch 1: Tier C hazed parent school + 5 pack hunters
  if (ep.chapter === 0) {
    drawSailfishSardineBall(ctx, layout.ballX + ballR * 3.2, layout.ballY + ballR * 3.4, ballR * 1.45, 28, time * 0.7, { haze: 0.35 });
    const packList = [
      { x: layout.ballX - ballR * 4.4, y: layout.ballY + ballR * 1.6, l: L * 0.45, dir: 1 as const, haze: 0.5, p: 0, ph: 1 },
      { x: layout.ballX + ballR * 4.2, y: layout.ballY + ballR * 1.8, l: L * 0.45, dir: -1 as const, haze: 0.5, p: 0, ph: 2 },
      { x: layout.ballX - ballR * 1.5, y: layout.ballY + ballR * 2.3, l: L * 0.62, dir: 1 as const, p: -0.28, haze: 0.75, ph: 3 },
      { x: layout.ballX + ballR * 1.9, y: layout.ballY + ballR * 2.4, l: L * 0.62, dir: -1 as const, p: 0.28, haze: 0.75, ph: 4 },
      { x: layout.packX, y: layout.packY, l: L * 0.85, dir: -1 as const, p: 0, haze: 0.9, ph: 5 },
    ];
    for (const f of packList) {
      ctx.save();
      ctx.globalAlpha = f.haze;
      drawSailfishActor(ctx, f.x, f.y, f.l, f.dir, f.p, time, { sail: ep.sailRaise, phase: f.ph });
      ctx.restore();
    }
  } else if (ep.chapter === 1) {
    // Distant hazed partner
    ctx.save();
    ctx.globalAlpha = 0.45;
    drawSailfishActor(ctx, w * 0.66, h * 0.38, L * 0.28, -1, 0, time, { sail: 1, phase: 2 });
    ctx.restore();
  }

  // Herded Tier B sardine ball (with Ch 3 slash & Ch 4 active-attacker repulsion; Ch 2 stealth stays calm)
  const ballCount = ep.chapter === 0 ? 44 : ep.chapter === 1 ? 66 : ep.chapter === 2 ? 56 : 26;
  const woundFrac = ep.chapter === 2 ? (ep.strikeU > 0.36 ? 0.15 : 0) : ep.chapter === 3 ? 0.3 : 0;
  const sailfishRepulsors: RepulsorActor[] = [];
  if (ep.chapter === 2 && ep.strikeU > 0.28) {
    const slashRamp = Math.max(0, Math.min(1, (ep.strikeU - 0.28) / 0.14));
    const smoothRamp = slashRamp * slashRamp * (3 - 2 * slashRamp);
    sailfishRepulsors.push({ x: layout.billTipX, y: layout.billTipY, rx: ballR * 0.65, ry: ballR * 0.55, strength: 28 * smoothRamp });
  } else if (ep.chapter === 3) {
    sailfishRepulsors.push({ x: layout.heroX + L * 0.18, y: layout.heroY, rx: ballR * 0.72, ry: ballR * 0.5, strength: 24 });
  }
  drawSailfishSardineBall(ctx, layout.ballX, layout.ballY, ballR, ballCount, time, {
    calm: ep.chapter === 1,
    woundFrac,
    repulsors: sailfishRepulsors,
  });

  // Bill-tip vortex streaks during Ch 3 ±40° slash + subtle hero tail wake
  if (ep.chapter === 2 && ep.strikeU > 0.16 && ep.strikeU < 0.88) {
    const slashIntensity = Math.sin(((ep.strikeU - 0.16) / 0.72) * Math.PI);
    ctx.save();
    for (let v = 0; v < 3; v++) {
      const vo = (v - 1) * 7;
      ctx.strokeStyle = `rgba(224, 247, 255, ${(0.55 * slashIntensity).toFixed(3)})`;
      ctx.lineWidth = 1.6 - v * 0.3;
      ctx.beginPath();
      ctx.moveTo(layout.billTipX - 36, layout.billTipY + vo - 10 * slashIntensity);
      ctx.quadraticCurveTo(layout.billTipX - 12, layout.billTipY + vo + 8 * slashIntensity, layout.billTipX + 8, layout.billTipY + vo);
      ctx.stroke();
    }
    ctx.restore();
  }
  const sfTailWake = computeWakeTrailPoints(
    (st) => {
      const dt = time - st;
      return {
        x: layout.heroX - L * 0.42 - dt * 52,
        y: layout.heroY + Math.sin(st * 7) * 5,
        radius: 2.2 + dt * 2.6,
        intensity: 0.32,
      };
    },
    time,
    6,
    0.1
  );
  ctx.save();
  for (const pt of sfTailWake) {
    ctx.strokeStyle = `rgba(207, 250, 254, ${(0.36 * pt.alpha).toFixed(3)})`;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.radius, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  // Ch 4 pack rotation & wounded straggler
  let deferredCh4Badge: { x: number; y: number; text: string; color: string } | null = null;
  if (ep.chapter === 3) {
    // Wounded straggler
    const sprite = getSailfishSardineSprite();
    if (sprite) {
      ctx.drawImage(sprite, layout.stragglerX - ballR * 0.16, layout.stragglerY - ballR * 0.08, ballR * 0.32, ballR * 0.15);
    }
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.arc(layout.stragglerX, layout.stragglerY, 2.2, 0, Math.PI * 2);
    ctx.fill();

    // The other 5 pack members (hero = index 0 is drawn below). Indices 4–5 hold back, hazed by distance.
    const ch4Hunters = [
      { x: layout.ballX - ballR * 5.4, y: layout.ballY - ballR * 0.8, dir: 1 as const, p: 0, idx: 4, scale: 0.6, haze: 0.7 },
      { x: layout.ballX + ballR * 6.6, y: layout.ballY + ballR * 2.4, dir: -1 as const, p: 0, idx: 5, scale: 0.6, haze: 0.7 },
      { x: layout.ballX + ballR * 5.0, y: layout.ballY - ballR * 0.4, dir: -1 as const, p: 0, idx: 1, scale: 0.95, haze: 1 },
      { x: layout.ballX - ballR * 3.0, y: layout.ballY + ballR * 4.0, dir: 1 as const, p: -0.22, idx: 2, scale: 0.78, haze: 1 },
      { x: layout.ballX + ballR * 3.4, y: layout.ballY + ballR * 4.2, dir: -1 as const, p: 0.22, idx: 3, scale: 0.78, haze: 1 },
    ];
    let ch4ActiveBadge: { x: number; y: number; text: string; color: string } | null = null;
    for (const f of ch4Hunters) {
      const act = ep.activeAttackerIndex === f.idx;
      const side = SAILFISH_PACK_SIDES[f.idx] ?? 'L';
      const hx = f.x + (act ? f.dir * ballR * 1.1 : 0);
      ctx.save();
      ctx.globalAlpha = act ? 1 : f.haze;
      drawSailfishActor(ctx, hx, f.y, L * f.scale, f.dir, f.p, time, {
        dark: act ? 0.9 : 0,
        sail: 1,
        phase: f.idx,
      });
      ctx.restore();
      if (act && ep.attackerBadgeAlpha > 0.04) {
        ch4ActiveBadge = {
          x: hx,
          y: f.y - L * 0.28,
          text: side === 'L' ? 'LEFTY' : 'RIGHTY',
          color: side === 'L' ? '#fde047' : '#5ce1ff',
        };
      }
    }
    if (ch4ActiveBadge) {
      deferredCh4Badge = ch4ActiveBadge;
    }
  }

  // Tier A Hero Sailfish (Lefty)
  const heroMotionBlur = ep.ch3Beat === 'real_speed' && ep.strikeU > 0.05 && ep.strikeU < 0.95 ? 1 : 0;
  // Ch 4: the hero is the 4th attacker; it flashes dark like the other attackers, fading as it feeds.
  const heroAttackDark = ep.chapter === 3 && ep.activeAttackerIndex === 0 ? 0.9 * (1 - ep.stomachFill) : 0;
  const sailfishInspect = beginHeroInspect(ctx, rctx);
  const heroOrgans = drawSailfishActor(ctx, layout.heroX, layout.heroY, L, 1, ep.heroPitchRad, time, {
    dark: Math.max(ep.darkFlash, heroAttackDark),
    sail: ep.sailRaise,
    yaw: ep.billYawRad,
    xa: xrayAlpha,
    stomachFill: ep.stomachFill,
    heartPhase: ep.heartPhase,
    motionBlur: heroMotionBlur,
  });
  endHeroInspect(ctx, sailfishInspect);
  // Labels pointing at the bill tip follow it under the 2× zoom (the labels themselves stay 1×).
  const heroTip = applyHeroInspect(heroInspectFor(rctx), heroOrgans.tip.x, heroOrgans.tip.y);

  if (ep.chapter === 3 && ep.activeAttackerIndex === 0 && ep.attackerBadgeAlpha > 0.04) {
    deferredCh4Badge = { x: layout.heroX, y: layout.heroY - L * 0.28, text: 'LEFTY', color: '#fde047' };
  }

  // Ch 3 slash arc, scale spray, slow-mo vignette, and rewind flash
  if (ep.chapter === 2) {
    if (ep.ch3Beat === 'slow_mo' || ep.ch3Beat === 'real_speed') {
      const slashInspect = beginHeroInspect(ctx, rctx, false);
      ctx.save();
      ctx.strokeStyle = 'rgba(254, 249, 195, 0.85)';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      const k = L / 166;
      ctx.beginPath();
      ctx.ellipse(layout.heroX + 62 * k, layout.heroY, 40 * k, 7 * k, 0, -1.2, 1.2);
      ctx.stroke();
      ctx.restore();

      const slash = evaluateSailfishSlash(ep.strikeU);
      if (slash.scaleSprayAmp > 0.04) {
        ctx.save();
        for (let i = 0; i < 14; i++) {
          const a = i * 1.7 + time * 0.3;
          const d = ((time * 18 + i * 9) % 40) * slash.scaleSprayAmp;
          ctx.fillStyle = i % 3 ? '#f8fafc' : '#fde047';
          ctx.globalAlpha = (1 - d / 40) * slash.scaleSprayAmp;
          ctx.beginPath();
          ctx.arc(heroOrgans.tip.x + Math.cos(a) * d, heroOrgans.tip.y + Math.sin(a) * d * 0.6, 1.4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      endHeroInspect(ctx, slashInspect);
    }
    if (ep.slowMoBlend > 0.02) {
      const vg = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.max(w, h) * 0.75);
      vg.addColorStop(0, 'rgba(2, 6, 23, 0)');
      vg.addColorStop(1, `rgba(2, 6, 23, ${0.48 * ep.slowMoBlend})`);
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, w, h);
    }
    if (ep.rewindFlash > 0.02) {
      ctx.fillStyle = `rgba(56, 232, 255, ${0.18 * ep.rewindFlash})`;
      ctx.fillRect(0, 0, w, h);
    }
  }

  // Hover highlights for the 4 clickable targets
  const drawHoverRing = (hx: number, hy: number, rad: number, color: string) => {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.arc(hx, hy, rad, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  };
  if (hoveredFeature === 'sailfish_sail' || hoveredFeature === 'sailfish_bill') {
    const ringInspect = beginHeroInspect(ctx, rctx, false);
    if (hoveredFeature === 'sailfish_sail') drawHoverRing(layout.sailX, layout.sailY, Math.max(24, L * 0.16), '#60a5fa');
    else drawHoverRing(layout.billTipX, layout.billTipY, Math.max(22, L * 0.12), '#fde047');
    endHeroInspect(ctx, ringInspect);
  }
  if (hoveredFeature === 'sailfish_pack') drawHoverRing(layout.packX, layout.packY, Math.max(28, L * 0.18), '#5ce1ff');
  if (hoveredFeature === 'sailfish_sardines') drawHoverRing(layout.ballX, layout.ballY, Math.max(26, ballR * 1.05), '#f8fafc');

  drawEpisodeWaterColumn25d(ctx, rctx, {
    width: w,
    height: h,
    time,
    pass: 'fg',
    preset: 'pelagicSunlit',
    xrayAlpha,
    surfaceY: sY,
  });

  if (deferredCh4Badge) {
    ctx.save();
    ctx.globalAlpha = ep.attackerBadgeAlpha;
    drawCuttlefishKineticBadge(ctx, rctx, deferredCh4Badge.x, deferredCh4Badge.y, deferredCh4Badge.text, deferredCh4Badge.color, w, h);
    ctx.restore();
  }

  // Tier 2 Environmental Callouts (DESIGN.md §9), clear of the Hunt Card / Top-View Inset rects
  // Same rects the spotlight badges avoid (Hunt Card while visible, Top-View Inset while visible)
  const calloutExclusions: HudRect[] = getEpisodeCanvasExclusions(ep, w, h);
  // Tier 2 label boxes become pill exclusions so X-Ray organ pills never land on them
  const envLabelRects: HudRect[] = [];
  if (ep.chapter === 0) {
    envLabelRects.push(drawSailfishEnvLabel(ctx, rctx, layout.ballX - ballR * 2.1, layout.ballY - ballR * 1.4, layout.ballX - ballR * 0.7, layout.ballY - ballR * 0.5, 'Small school • split off', '#5ce1ff', w, h, calloutExclusions));
    const bigX = layout.ballX + ballR * 3.2;
    const bigY = layout.ballY + ballR * 3.4;
    envLabelRects.push(drawSailfishEnvLabel(ctx, rctx, bigX + ballR * 1.9, bigY + ballR * 1.6, bigX + ballR * 0.9, bigY + ballR * 0.8, 'Big school', '#94a3b8', w, h, calloutExclusions));
  } else if (ep.chapter === 1) {
    drawDottedCalloutLeader(ctx, heroTip.x, Math.max(120, heroTip.y - ballR - 22), heroTip.x, heroTip.y, '#fde04799', '#fde047');
    drawCuttlefishKineticBadge(ctx, rctx, heroTip.x, heroTip.y - ballR - 26, 'NO FLINCH', '#fde047', w, h);
    envLabelRects.push(drawSailfishEnvLabel(ctx, rctx, heroTip.x - ballR * 0.4, heroTip.y + ballR + 24, heroTip.x, heroTip.y + 4, 'Bill tip • inside school', '#fde047', w, h, calloutExclusions));
  } else if (ep.chapter === 3) {
    envLabelRects.push(drawSailfishEnvLabel(ctx, rctx, layout.stragglerX + 70, layout.stragglerY + 30, layout.stragglerX, layout.stragglerY, 'Wounded sardine', '#fb7185', w, h, calloutExclusions));
  }

  // Tier 3 Replay & Myth-Bust Badges
  const topBadgeY = w < 700 ? 122 : 106;
  const centerX = Math.min(w * 0.48, (w - (w >= 700 ? 156 : 112)) * 0.52);
  if (ep.chapter === 2) {
    if (ep.ch3Beat === 'real_speed' && ep.strikeU > 0.5) {
      drawCuttlefishKineticBadge(ctx, rctx, centerX, topBadgeY, '1.0× REAL SPEED • SLASH', '#fde047', w, h);
    } else if (ep.ch3Beat === 'rewind') {
      drawCuttlefishKineticBadge(ctx, rctx, centerX, topBadgeY, '↺ REWIND', '#38e8ff', w, h);
    } else if (ep.ch3Beat === 'slow_mo') {
      drawCuttlefishKineticBadge(ctx, rctx, centerX, topBadgeY, '↺  SLOW-MO REPLAY', '#5ce1ff', w, h);
      if (evaluateSailfishSlash(ep.strikeU).hitCount >= 2) {
        drawCuttlefishKineticBadge(ctx, rctx, heroTip.x, Math.max(140, topBadgeY + 34), 'HIT ×2', '#fb7185', w, h);
      }
    }
  } else if (ep.chapter === 3 && ep.mythBadgeAlpha > 0.05) {
    ctx.save();
    ctx.globalAlpha = ep.mythBadgeAlpha;
    drawCuttlefishKineticBadge(ctx, rctx, centerX, topBadgeY, '110 km/h? MYTH', '#fb923c', w, h);
    ctx.restore();
  }

  // Tier 4 Hunt Card & Ch 3 Top-View Inset (passed as exclusions to layoutXrayOrganPills)
  drawSailfishHuntCard(ctx, rctx, ep, w, h);
  // The top-view inset fades while the hero is magnified (Decision 4).
  const insetFade = 1 - heroInspectT(rctx);
  if (insetFade > 0.02) {
    ctx.save();
    ctx.globalAlpha *= insetFade;
    drawSailfishTopViewInset(ctx, rctx, ep, w, h);
    ctx.restore();
  }

  // Layer 5: 5 Upright Museum-Diagram Organ Pills (<= 32 chars, HUD-safe via layoutXrayOrganPills)
  if (xrayAlpha > 0.04) {
    const exclusions: HudRect[] = [...calloutExclusions, ...envLabelRects];
    const stomachText = ep.stomachFill >= 0.5 ? 'Stomach • 1 sardine' : 'Stomach • 0 sardines';
    drawXrayOrganPills(
      ctx,
      rctx,
      [
        { organ: heroOrgans.sail, slot: { x: heroOrgans.sail.x - 30, y: heroOrgans.sail.y - 54 }, text: 'Sail • may steady the bill', color: '#e2f4ff' },
        { organ: heroOrgans.teeth, slot: { x: heroOrgans.teeth.x + 36, y: heroOrgans.teeth.y - 52 }, text: 'Bill teeth • worn on left', color: '#e2f4ff' },
        { organ: heroOrgans.heart, slot: { x: heroOrgans.heart.x + 28, y: heroOrgans.heart.y + 62 }, text: '♥ Heart', color: '#ff5c7c' },
        { organ: heroOrgans.gills, slot: { x: heroOrgans.gills.x + 68, y: heroOrgans.gills.y + 38 }, text: 'Gills • warm water', color: '#fb7185' },
        { organ: heroOrgans.stomach, slot: { x: heroOrgans.stomach.x - 48, y: heroOrgans.stomach.y + 66 }, text: stomachText, color: '#4ade80' },
      ],
      w,
      h,
      xrayAlpha,
      { exclusions, onHero: true }
    );
  }
}
