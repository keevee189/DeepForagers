import { drawSideCard, shownCanvasExclusions } from "../../sideCards.js";
import {
  EpisodeRenderContext,
  REWIND_PILL_STYLE,
  SLOW_MO_PILL_STYLE,
  beginHeroInspect,
  endHeroInspect,
  drawFrameSplash,
  drawReplayPill,
  drawXrayOrganPills,
} from "../../episodesShared.js";
import {
  computeHumboldtActorScreenCoords,
  evaluateTentacleStrike,
  getEpisodeStoryTime,
  humboldtCardRect,
} from "../../../episodes.js";
import {
  computeEpisodeActorDepth,
  createBioCloudParticles,
  drawBioBloomLayer,
  drawDorsalCaustics,
  drawEpisodeWaterColumn25d,
  type CreatureDepthPlacement,
  type EpisodeWaterColumnPreset,
} from "../../depth25d.js";
import { type HudRect } from "../../hudLayout.js";
import {
  computeBodyRepulsionOffset,
  computeBurstPlumePuffs,
  computeWakeTrailPoints,
  type RepulsorActor,
} from "../../../episodePhysics.js";
import type {
  EpisodeFeatureId,
  HumboldtSquidState,
} from "../../../types.js";

// Episode 22: Humboldt Squid — "The Red Devil's Double Life"
// ============================================================================

let _lanternfishSprite: HTMLCanvasElement | null = null;

function getLanternfishSprite(): HTMLCanvasElement | null {
  if (_lanternfishSprite || typeof document === 'undefined') return _lanternfishSprite;
  const c = document.createElement('canvas');
  c.width = 48;
  c.height = 24;
  const g = c.getContext('2d');
  if (!g) return null;
  // Shaded body (lit top / darker belly)
  const bg = g.createLinearGradient(0, 5, 0, 19);
  bg.addColorStop(0, '#64748b');
  bg.addColorStop(1, '#1e293b');
  g.fillStyle = bg;
  g.beginPath();
  g.ellipse(22, 12, 14, 5.5, 0, 0, Math.PI * 2);
  g.fill();
  // Tail fork
  g.beginPath();
  g.moveTo(35, 12);
  g.lineTo(44, 6);
  g.lineTo(41, 12);
  g.lineTo(44, 18);
  g.closePath();
  g.fill();
  // Eye + specular
  g.fillStyle = '#0f172a';
  g.beginPath();
  g.arc(13, 11, 2.2, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#e0f2fe';
  g.beginPath();
  g.arc(12.4, 10.4, 0.7, 0, Math.PI * 2);
  g.fill();
  // Belly photophores
  g.fillStyle = '#7dd3fc';
  for (let i = 0; i < 4; i++) {
    g.beginPath();
    g.arc(15 + i * 4.5, 16, 1.1, 0, Math.PI * 2);
    g.fill();
  }
  _lanternfishSprite = c;
  return _lanternfishSprite;
}


function drawHumboldtSquidActor(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  cx: number,
  cy: number,
  L: number,
  pitchRad: number,
  time: number,
  mantlePulse: number,
  xrayAlpha: number,
  options: {
    isHero: boolean;
    backlitGlow: number;
    flicker: number;
    flashRedWhite: number;
    oxygenLevel: number;
    stomachFill: number;
    strikeU: number;
    beakGape: number;
    alpha?: number;
    hovered?: boolean;
  }
): {
  heart: { x: number; y: number };
  beak: { x: number; y: number };
  nerve: { x: number; y: number };
  photophores: { x: number; y: number };
} {
  const k = L / 180;
  const xa = Math.max(0, Math.min(1, xrayAlpha));
  const skinAlpha = (1 - 0.74 * xa) * (options.alpha ?? 1);
  const cos = Math.cos(pitchRad);
  const sin = Math.sin(pitchRad);
  const toScreen = (u: number, v: number) => ({
    x: cx + (u * cos - v * sin) * k,
    y: cy + (u * sin + v * cos) * k,
  });

  const strike = evaluateTentacleStrike(options.strikeU);
  const squeeze = 1 - 0.22 * mantlePulse;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(pitchRad);
  ctx.scale(k, k);

  if (options.hovered) {
    ctx.save();
    ctx.strokeStyle = 'rgba(248, 113, 113, 0.75)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(10, 0, 78, 30, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Far fin & far arms (Tier A near/far appendages)
  ctx.save();
  ctx.globalAlpha = skinAlpha * 0.72;
  ctx.fillStyle = '#7f1d1d';
  ctx.beginPath();
  ctx.moveTo(46, -6 * squeeze);
  ctx.quadraticCurveTo(72, -34, 86, -4);
  ctx.closePath();
  ctx.fill();
  for (let i = 0; i < 4; i++) {
    const wy = -8 + i * 5;
    const wave = Math.sin(time * 2.4 + i * 1.1) * 4;
    ctx.strokeStyle = '#7f1d1d';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-28, wy);
    ctx.quadraticCurveTo(-56, wy + wave, -82, wy - wave * 0.7);
    ctx.stroke();
  }
  ctx.restore();

  // Natural skin body (mantle + head)
  if (skinAlpha > 0.02) {
    ctx.save();
    ctx.globalAlpha = skinAlpha;

    // Backlit deep glow (Ch1)
    if (options.backlitGlow > 0.05) {
      rctx.drawGlowSprite(ctx, 22, 0, 68, 28, 'humboldt_backlit', 253, 164, 175, 0.28 * options.backlitGlow);
    }

    // Flashing red-white-red (Ch3) or crimson countershading
    const isWhiteFlash = options.flashRedWhite > 0.5 && Math.sin(time * 18) > 0;
    const mGrad = ctx.createLinearGradient(0, -24 * squeeze, 0, 24 * squeeze);
    if (isWhiteFlash) {
      mGrad.addColorStop(0, '#fde8e8');
      mGrad.addColorStop(0.55, '#fca5a5');
      mGrad.addColorStop(1, '#fecaca');
    } else {
      mGrad.addColorStop(0, '#dc2626');
      mGrad.addColorStop(0.5, '#991b1b');
      mGrad.addColorStop(1, '#450a0a');
    }

    // Torpedo mantle
    ctx.fillStyle = mGrad;
    ctx.beginPath();
    ctx.moveTo(-14, -18 * squeeze);
    ctx.quadraticCurveTo(36, -24 * squeeze, 84, 0);
    ctx.quadraticCurveTo(36, 24 * squeeze, -14, 18 * squeeze);
    ctx.closePath();
    ctx.fill();

    // Dorsal rim highlight (consistent top-down light)
    ctx.strokeStyle = 'rgba(254, 202, 202, 0.45)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-10, -16 * squeeze);
    ctx.quadraticCurveTo(34, -21 * squeeze, 78, -2);
    ctx.stroke();

    // Wrapping chromatophore speckle / Ch2 flicker waves
    ctx.fillStyle = isWhiteFlash ? 'rgba(220,38,38,0.35)' : 'rgba(254,226,226,0.22)';
    for (let i = 0; i < 8; i++) {
      const sx = -2 + i * 9;
      const sy = Math.sin(i * 1.9 + time * (options.flicker > 0.1 ? 6 : 0)) * 10 * squeeze;
      ctx.beginPath();
      ctx.ellipse(sx, sy, 2.2, 1.3, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Head & funnel
    ctx.fillStyle = isWhiteFlash ? '#fca5a5' : '#991b1b';
    ctx.beginPath();
    ctx.ellipse(-24, 0, 14, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    // Funnel tube
    ctx.fillStyle = '#7f1d1d';
    ctx.beginPath();
    ctx.moveTo(-12, 11);
    ctx.lineTo(-22, 18);
    ctx.lineTo(-4, 16);
    ctx.closePath();
    ctx.fill();

    // Intake ("suck") water streamlines into the mantle collar when mantle expands
    if (options.isHero && mantlePulse < -0.06) {
      const intakeA = Math.min(1, (-mantlePulse - 0.06) / 0.3) * 0.55;
      ctx.save();
      ctx.strokeStyle = `rgba(125, 211, 252, ${intakeA.toFixed(2)})`;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 3]);
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(-26, side * 28);
        ctx.quadraticCurveTo(-18, side * 24, -10, side * 16 * squeeze);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Squirt ("spit") jet plume & vortex ring shooting out of the funnel
    if (options.isHero && mantlePulse > 0.35) {
      const jetA = Math.min(1, (mantlePulse - 0.35) / 0.65);
      ctx.save();
      const jg = ctx.createLinearGradient(-18, 17, -64, 34);
      jg.addColorStop(0, `rgba(186, 230, 253, ${(0.55 * jetA).toFixed(2)})`);
      jg.addColorStop(1, 'rgba(56, 232, 255, 0)');
      ctx.fillStyle = jg;
      ctx.beginPath();
      ctx.moveTo(-16, 15);
      ctx.lineTo(-64 - 22 * jetA, 28 + 8 * jetA);
      ctx.lineTo(-56 - 20 * jetA, 40 + 10 * jetA);
      ctx.lineTo(-14, 19);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = `rgba(186, 230, 253, ${(0.45 * jetA).toFixed(2)})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(-44 - 16 * jetA, 29 + 5 * jetA, 4, 8, 0.35, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Near fin (translucent outer rim)
    ctx.fillStyle = isWhiteFlash ? 'rgba(254,202,202,0.85)' : 'rgba(185,28,28,0.88)';
    ctx.beginPath();
    ctx.moveTo(46, 5 * squeeze);
    ctx.quadraticCurveTo(72, 34, 86, 3);
    ctx.closePath();
    ctx.fill();

    // Eye + specular
    ctx.fillStyle = '#090d16';
    ctx.beginPath();
    ctx.arc(-24, -4, 4.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.arc(-25.5, -5.5, 1.4, 0, Math.PI * 2);
    ctx.fill();

    // Near arms
    for (let i = 0; i < 4; i++) {
      const wy = -7 + i * 4.8;
      const wave = Math.sin(time * 2.8 + i * 0.9) * 4.5;
      ctx.strokeStyle = isWhiteFlash ? '#fecaca' : '#b91c1c';
      ctx.lineWidth = 3.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-34, wy);
      ctx.quadraticCurveTo(-60, wy + wave, -86, wy + wave * 0.6);
      ctx.stroke();
    }

    // Shooting tentacles (Ch3 replay)
    if (strike.tentacleExt > 0.02) {
      const reach = -34 - 76 * strike.tentacleExt;
      for (const ty of [-3, 3]) {
        ctx.strokeStyle = '#fca5a5';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(-34, ty);
        ctx.lineTo(reach, ty * (1 - 0.5 * strike.clubGrip));
        ctx.stroke();
        // Club + toothed suckerin rings
        ctx.fillStyle = '#fecaca';
        ctx.beginPath();
        ctx.ellipse(reach, ty * (1 - 0.5 * strike.clubGrip), 7, 3.2, 0, 0, Math.PI * 2);
        ctx.fill();
        if (options.isHero && strike.clubGrip > 0.2) {
          ctx.fillStyle = '#fde047';
          for (let s = -4; s <= 4; s += 4) {
            ctx.beginPath();
            ctx.arc(reach + s, ty * (1 - 0.5 * strike.clubGrip), 1.1, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    }
    ctx.restore();
  }

  // Layers 2–4: 5-Layer Radiographic Glass X-Ray
  if (options.isHero && xa > 0.02) {
    ctx.save();
    ctx.globalAlpha = xa;

    // Optional O2 wash inside glass (<= 0.28)
    ctx.fillStyle = `rgba(129, 140, 248, ${(0.10 + 0.12 * options.oxygenLevel).toFixed(2)})`;
    ctx.beginPath();
    ctx.moveTo(-14, -18 * squeeze);
    ctx.quadraticCurveTo(36, -24 * squeeze, 84, 0);
    ctx.quadraticCurveTo(36, 24 * squeeze, -14, 18 * squeeze);
    ctx.closePath();
    ctx.fill();

    // Glass shell cyan rim
    ctx.strokeStyle = 'rgba(138, 232, 255, 0.78)';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Structural layer (gladius pen + cartilage cranium + beak + arm rods)
    ctx.strokeStyle = 'rgba(203, 213, 225, 0.72)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-10, -10 * squeeze);
    ctx.quadraticCurveTo(34, -12 * squeeze, 78, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-24, 0, 9.5, 0, Math.PI * 2);
    ctx.stroke();
    // Hard-to-soft beak
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(-33, -2 - 3 * options.beakGape);
    ctx.lineTo(-40, 0);
    ctx.lineTo(-33, 2 + 3 * options.beakGape);
    ctx.closePath();
    ctx.fill();

    // Violet-blue hemocyanin vessels (saturation tied to O2, C17)
    const vAlpha = 0.28 + 0.58 * options.oxygenLevel;
    ctx.strokeStyle = `rgba(129, 140, 248, ${vAlpha.toFixed(2)})`;
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(16, 2);
    ctx.lineTo(-18, 0);
    ctx.moveTo(16, 2);
    ctx.lineTo(54, 0);
    ctx.stroke();

    // Gills & 2 branchial hearts (#fb7185)
    ctx.fillStyle = '#fb7185';
    for (const gy of [-7, 7]) {
      ctx.beginPath();
      ctx.ellipse(8, gy, 8, 3, gy > 0 ? 0.25 : -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(13, gy * 0.7, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Systemic heart (#ff3b5c + glow)
    const hb = 1 + 0.14 * Math.sin(time * 5);
    rctx.drawGlowSprite(ctx, 18, 2, 14 * hb, 12 * hb, 'hb_heart', 255, 59, 92, 0.45);
    ctx.fillStyle = '#ff3b5c';
    ctx.beginPath();
    ctx.arc(18, 2, 4.2 * hb, 0, Math.PI * 2);
    ctx.fill();

    // Brain (#f472b6)
    ctx.fillStyle = '#f472b6';
    ctx.beginPath();
    ctx.ellipse(-24, 0, 4.5, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Stomach (#4ade80, fills after Ch3 catch)
    ctx.fillStyle = options.stomachFill > 0.3 ? '#4ade80' : 'rgba(74, 222, 128, 0.35)';
    ctx.beginPath();
    ctx.ellipse(38, 4, 8 + 4 * options.stomachFill, 4.2 + 2 * options.stomachFill, 0, 0, Math.PI * 2);
    ctx.fill();

    // Giant nerve fibres (#facc15, flash on jet pulse)
    const nerveGlow = 0.55 + 0.45 * mantlePulse;
    ctx.strokeStyle = `rgba(250, 204, 21, ${nerveGlow.toFixed(2)})`;
    ctx.lineWidth = 1.6 + 1.2 * mantlePulse;
    ctx.beginPath();
    ctx.moveTo(-18, -2);
    ctx.lineTo(14, -7 * squeeze);
    ctx.lineTo(54, -4 * squeeze);
    ctx.stroke();

    // Photophores (#fda4af)
    ctx.fillStyle = '#fda4af';
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.arc(12 + i * 10, (i % 2 === 0 ? -5 : 6) * squeeze, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  ctx.restore();
  return {
    heart: toScreen(18, 2),
    beak: toScreen(-35, 0),
    nerve: toScreen(24, -7),
    photophores: toScreen(42, 4),
  };
}


function drawHumboldtSquidCard(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: HumboldtSquidState,
  w: number,
  h: number
): void {
  const rect = humboldtCardRect(w, h);
  ctx.save();
  ctx.fillStyle = 'rgba(8, 22, 38, 0.78)';
  ctx.strokeStyle = 'rgba(248, 113, 113, 0.38)';
  ctx.lineWidth = 1;
  rctx.roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 10);
  ctx.fill();
  ctx.stroke();

  const pad = 10;
  ctx.font = '700 9.5px "Outfit", sans-serif';
  ctx.fillStyle = '#fda4af';
  ctx.fillText('OXYGEN (TREND)', rect.x + pad, rect.y + 18);

  // Qualitative trend bar (no %, C4)
  const barW = rect.w - pad * 2;
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  rctx.roundRect(ctx, rect.x + pad, rect.y + 24, barW, 7, 3.5);
  ctx.fill();
  ctx.fillStyle = ep.oxygenLevel < 0.35 ? '#818cf8' : '#38e8ff';
  rctx.roundRect(ctx, rect.x + pad, rect.y + 24, Math.max(6, barW * ep.oxygenLevel), 7, 3.5);
  ctx.fill();

  ctx.font = '600 10px "Nunito", sans-serif';
  ctx.fillStyle = '#e2f4ff';
  ctx.fillText(ep.oxygenLabel, rect.x + pad, rect.y + 44);

  ctx.font = '700 9.5px "Outfit", sans-serif';
  ctx.fillStyle = '#94a3b8';
  ctx.fillText('DEPTH BAND', rect.x + pad, rect.y + 64);
  ctx.font = '700 12px "Outfit", sans-serif';
  ctx.fillStyle = '#f8fafc';
  const depthBand =
    ep.chapter === 0
      ? '~300 m'
      : ep.chapter === 1
        ? '300 → 25 m'
        : ep.chapter === 2
          ? '~20 m'
          : '20 → 300 m';
  ctx.fillText(depthBand, rect.x + pad, rect.y + 80);

  ctx.font = '700 9.5px "Outfit", sans-serif';
  ctx.fillStyle = '#7dd3fc';
  ctx.fillText('LANTERNFISH', rect.x + pad, rect.y + 100);
  ctx.font = '700 13px "Outfit", sans-serif';
  ctx.fillStyle = '#e0f2fe';
  ctx.fillText(`${ep.catchesCount} / 1`, rect.x + pad, rect.y + 116);
  ctx.restore();
}


const HUMBOLDT_BIO_CLOUD = createBioCloudParticles(20);

function humboldtWaterPreset(ep: HumboldtSquidState): EpisodeWaterColumnPreset {
  if (ep.chapter === 0) return 'twilight';
  if (ep.chapter === 1) return ep.depthM > 90 ? 'twilight' : 'pelagicSunlit';
  if (ep.chapter === 2) return 'twilight';
  return ep.depthM < 85 ? 'pelagicSunlit' : 'twilight';
}

export function drawHumboldtSquidEpisode(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: HumboldtSquidState,
  w: number,
  h: number,
  time: number,
  xrayAlpha: number,
  hoveredFeature: EpisodeFeatureId | null
): void {
  ep.sceneHeightPx = Math.max(320, h);
  const coords = computeHumboldtActorScreenCoords(ep, w, h);
  const climbProgress = ep.chapter === 1 ? Math.max(0, Math.min(1, (295 - ep.depthM) / 270)) : 1;
  const targetSurfaceY = Math.max(58, h * 0.14);
  let waterTopY = 0;
  let surfaceShows = false;
  if (ep.chapter === 1) {
    if (climbProgress > 0.72) {
      surfaceShows = true;
      const u = (climbProgress - 0.72) / 0.28;
      waterTopY = targetSurfaceY * (u * u * (3 - 2 * u));
    }
  } else if (ep.chapter === 2 || ep.chapter === 3) {
    surfaceShows = true;
    waterTopY = targetSurfaceY;
  }

  // 1. Sky + Water column (depth gradient, light shafts / night stars, waterline meniscus)
  if (surfaceShows && waterTopY > 1) {
    const sky = ctx.createLinearGradient(0, 0, 0, waterTopY);
    if (ep.chapter === 1) {
      sky.addColorStop(0, '#1e293b');
      sky.addColorStop(1, '#d97706');
    } else if (ep.chapter === 2) {
      sky.addColorStop(0, '#070b14');
      sky.addColorStop(1, '#0b1220');
    } else {
      sky.addColorStop(0, '#64748b');
      sky.addColorStop(1, '#f3d9b1');
    }
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, waterTopY);

    // Stars above waterline in night chapter (Ch3)
    if (ep.chapter === 2) {
      ctx.fillStyle = 'rgba(226, 232, 240, 0.7)';
      for (let i = 0; i < 24; i++) {
        const sx = ((i * 193) % 97) * 0.01 * w;
        const sy = ((i * 71) % 85) * 0.01 * (waterTopY - 6);
        ctx.fillRect(sx, sy, 1.5, 1.5);
      }
    }
  }

  const wg = ctx.createLinearGradient(0, waterTopY, 0, h);
  if (ep.chapter === 0) {
    wg.addColorStop(0, '#0f2a3d');
    wg.addColorStop(0.55, '#0a1e2e');
    wg.addColorStop(1, '#06121d');
  } else if (ep.chapter === 1) {
    const lerp = (a: number, b: number) => Math.round(a + (b - a) * climbProgress);
    wg.addColorStop(0, `rgb(${lerp(15, 22)}, ${lerp(42, 74)}, ${lerp(61, 102)})`);
    wg.addColorStop(1, `rgb(${lerp(6, 10)}, ${lerp(18, 34)}, ${lerp(29, 54)})`);
  } else if (ep.chapter === 2) {
    wg.addColorStop(0, '#071a2b');
    wg.addColorStop(1, '#030c16');
  } else {
    wg.addColorStop(0, '#1a5d78');
    wg.addColorStop(0.5, '#0f2a3d');
    wg.addColorStop(1, '#06121d');
  }
  ctx.fillStyle = wg;
  ctx.fillRect(0, waterTopY, w, h - waterTopY);

  // Waterline reflection band + weak dusk/dawn shafts (Ch2 shafts fade in as squid nears surface)
  if (surfaceShows && waterTopY > 2) {
    ctx.strokeStyle = ep.chapter === 2 ? 'rgba(56, 232, 255, 0.35)' : 'rgba(253, 224, 171, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, waterTopY);
    for (let x = 0; x <= w; x += 24) {
      ctx.lineTo(x, waterTopY + Math.sin(x * 0.03 + time * 1.8) * 2.5);
    }
    ctx.stroke();
  }

  if ((ep.chapter === 1 && climbProgress > 0.45) || ep.chapter === 3) {
    const shaftA = ep.chapter === 1 ? Math.min(1, (climbProgress - 0.45) / 0.4) * 0.06 : 0.045;
    ctx.save();
    ctx.fillStyle = `rgba(253, 224, 171, ${shaftA.toFixed(3)})`;
    for (let i = 0; i < 4; i++) {
      const sx = w * (0.18 + i * 0.22);
      ctx.beginPath();
      ctx.moveTo(sx, waterTopY);
      ctx.lineTo(sx + 60, waterTopY);
      ctx.lineTo(sx - 20, h);
      ctx.lineTo(sx - 110, h);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // Ch2 scrolling depth ticks (250 m -> 50 m) sweeping downward at true climb speed
  if (ep.chapter === 1) {
    ctx.save();
    ctx.font = '600 10.5px "Outfit", sans-serif';
    for (const d of [250, 200, 150, 100, 50]) {
      const dy = h * 0.5 + (d - ep.depthM) * 4.5;
      if (dy > waterTopY + 12 && dy < h - 24) {
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
        ctx.lineWidth = 1;
        ctx.setLineDash([6, 8]);
        ctx.beginPath();
        ctx.moveTo(20, dy);
        ctx.lineTo(w - 20, dy);
        ctx.stroke();
        ctx.fillStyle = 'rgba(148, 163, 184, 0.55)';
        ctx.fillText(`${d} m`, 22, dy - 5);
      }
    }
    ctx.restore();
  }

  // Low-O2 gradient band in Ch1 & Ch4 (gradient, never a hard line, C15)
  const envLabelRects: HudRect[] = [];
  if (ep.chapter === 0 || ep.chapter === 3) {
    const o2Top = h * 0.50;
    const o2Grad = ctx.createLinearGradient(0, o2Top, 0, h);
    o2Grad.addColorStop(0, 'rgba(100, 116, 139, 0)');
    o2Grad.addColorStop(0.45, 'rgba(100, 116, 139, 0.14)');
    o2Grad.addColorStop(1, 'rgba(15, 23, 42, 0.26)');
    ctx.fillStyle = o2Grad;
    ctx.fillRect(0, o2Top, w, h - o2Top);

    ctx.save();
    ctx.font = '700 10.5px "Outfit", sans-serif';
    ctx.fillStyle = 'rgba(148, 163, 184, 0.85)';
    const lx = 18;
    const ly = o2Top + 14;
    ctx.fillText('LESS OXYGEN ↓', lx, ly);
    envLabelRects.push({ x: lx - 4, y: ly - 14, w: 112, h: 20 });
    ctx.restore();
  }

  // 2.5D Water-column suspended particles / marine snow (bg pass) + Ch2 fast downward water-rush parallax
  const waterPreset = humboldtWaterPreset(ep);
  drawEpisodeWaterColumn25d(ctx, rctx, {
    width: w,
    height: h,
    time,
    pass: 'bg',
    preset: waterPreset,
    xrayAlpha,
    surfaceY: waterTopY,
    cameraDepth: ep.depthM,
  });
  if (ep.chapter === 1) {
    const rushSpeed = 165 + 160 * Math.max(0, ep.mantlePulse);
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.24)';
    ctx.lineWidth = 1.3;
    for (let i = 0; i < 32; i++) {
      const sx = ((i * 151) % (w - 40)) + 20;
      const sy = ((i * 97 + time * rushSpeed) % (h - waterTopY)) + waterTopY;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx, Math.min(h, sy + 18 + 14 * Math.max(0, ep.mantlePulse)));
      ctx.stroke();
    }
  }

  // Pulsed funnel jet rings + bioluminescent wake synced to mantle contractions
  if (ep.mantlePulse > 0.12 || ep.chapter === 1 || ep.chapter === 3) {
    const jetPower = Math.max(0.25, ep.mantlePulse);
    const wakePts = computeWakeTrailPoints(
      (st) => {
        const dt = time - st;
        return {
          x: coords.heroX - Math.cos(ep.heroPitchRad) * (coords.L * 0.18 + dt * 62),
          y: coords.heroY - Math.sin(ep.heroPitchRad) * (coords.L * 0.18 + dt * 62) + Math.sin(st * 8) * 4,
          radius: 3.2 + dt * 7,
          intensity: jetPower * 0.65,
        };
      },
      time,
      7,
      0.1
    );
    ctx.save();
    for (let i = 0; i < wakePts.length; i++) {
      const pt = wakePts[i]!;
      ctx.strokeStyle = `rgba(125, 211, 252, ${(0.42 * pt.alpha).toFixed(3)})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(pt.x, pt.y, pt.radius * 0.6, pt.radius * 1.1, ep.heroPitchRad, 0, Math.PI * 2);
      ctx.stroke();
      // Bioluminescent plankton wake speck
      ctx.fillStyle = `rgba(56, 232, 255, ${(0.52 * pt.alpha).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(pt.x + Math.sin(i * 2.3) * 5, pt.y + Math.cos(i * 1.9) * 5, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Tier C: distant hazed squid shoal (deterministic 2.5D background planes)
  ctx.save();
  ctx.fillStyle = '#475569';
  for (let i = 0; i < 4; i++) {
    const d = computeEpisodeActorDepth('humboldt_squid_double_life', 100 + i, 18, 'background');
    const bx = w * (0.14 + i * 0.19) + Math.sin(time * 0.7 + i) * 14 * d.scale;
    const by = h * (0.28 + (i % 2) * 0.14);
    ctx.globalAlpha = d.alpha * 0.42;
    ctx.beginPath();
    ctx.ellipse(bx, by, 26 * d.scale, 7 * d.scale, -0.15, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Tier B: Neighbour squid (Ch1 backlit glow, Ch3 red-white-red flashing; large support -> behind hero)
  if (ep.chapter === 0 || ep.chapter === 2) {
    const nDepth = computeEpisodeActorDepth('humboldt_squid_double_life', 1, 42, 'support');
    drawHumboldtSquidActor(
      ctx,
      rctx,
      coords.neighbourX,
      coords.neighbourY,
      coords.L * 0.62 * nDepth.scale,
      0.08,
      time + 1.2,
      0.18,
      0,
      {
        isHero: false,
        backlitGlow: ep.chapter === 0 ? 1 : 0,
        flicker: 0,
        flashRedWhite: ep.chapter === 2 ? 1 : 0,
        oxygenLevel: ep.oxygenLevel,
        stomachFill: 0,
        strikeU: 0,
        beakGape: 0,
        alpha: 0.88 * nDepth.alpha,
      }
    );
  }

  // Tier B: Lanternfish column (> 20 cached sprites in Ch2 with depth-gated radial evasion scatter; target in Ch3)
  const lfSprite = getLanternfishSprite();
  const fgLanternfish: Array<{ fx: number; fy: number; depth: CreatureDepthPlacement }> = [];
  if (ep.chapter === 1 && lfSprite) {
    const squidRepulsor: RepulsorActor[] = [
      { x: coords.heroX, y: coords.heroY, rx: coords.L * 0.72, ry: coords.L * 0.38, angle: ep.heroPitchRad, strength: 46, z: 0 },
    ];
    const bgFish: Array<{ fx: number; fy: number; depth: CreatureDepthPlacement }> = [];
    for (let i = 0; i < 24; i++) {
      const depth = computeEpisodeActorDepth('humboldt_squid_double_life', 10 + i, 14, 'support');
      let fx = w * 0.16 + (i % 5) * 34 + Math.sin(time * 1.6 + i) * 8 * depth.scale;
      let fy = waterTopY + 60 + ((i * 22 + time * 18) % Math.max(120, h * 0.56));
      const rep = computeBodyRepulsionOffset(fx, fy, squidRepulsor, 1.0, depth.z);
      fx += rep.dx;
      fy += rep.dy;
      if (depth.foreground) {
        fgLanternfish.push({ fx, fy, depth });
      } else {
        bgFish.push({ fx, fy, depth });
      }
    }
    bgFish.sort((a, b) => b.depth.z - a.depth.z);
    ctx.save();
    for (const f of bgFish) {
      ctx.globalAlpha = f.depth.alpha;
      const fw = 48 * f.depth.scale;
      const fh = 24 * f.depth.scale;
      ctx.drawImage(lfSprite, f.fx - fw * 0.5, f.fy - fh * 0.5, fw, fh);
    }
    ctx.restore();
    ctx.save();
    ctx.font = '600 11px "Nunito", sans-serif';
    ctx.fillStyle = '#7dd3fc';
    ctx.fillText('Lanternfish rising', w * 0.14, Math.max(waterTopY + 38, h * 0.28));
    ctx.restore();
  } else if (ep.chapter === 2 && lfSprite && ep.catchesCount === 0) {
    const lfBioAlpha = 0.42 * (1 - 0.55 * xrayAlpha);
    drawBioBloomLayer(ctx, HUMBOLDT_BIO_CLOUD, coords.lanternfishX, coords.lanternfishY, 26, time, 'back', lfBioAlpha);
    ctx.save();
    if (hoveredFeature === 'humboldt_lanternfish') {
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.8)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(coords.lanternfishX, coords.lanternfishY, 24, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.drawImage(lfSprite, coords.lanternfishX - 24, coords.lanternfishY - 12);
    ctx.restore();
    drawBioBloomLayer(ctx, HUMBOLDT_BIO_CLOUD, coords.lanternfishX, coords.lanternfishY, 26, time, 'front', lfBioAlpha);
  }

  // Ch4: Tuna lingering higher (Tier B) + Sperm whale (Tier B, z=0 clickable target) + escape effects
  let fgInkPuffs: ReturnType<typeof computeBurstPlumePuffs> = [];
  if (ep.chapter === 3) {
    // Tuna higher up (large support -> behind hero, 2.5D fusiform silhouette)
    const tunaDepth = computeEpisodeActorDepth('humboldt_squid_double_life', 2, 38, 'support');
    const tunaWag = Math.sin(time * 5.2) * 3.5;
    ctx.save();
    ctx.translate(w * 0.24, h * 0.28);
    ctx.rotate(0.06);
    ctx.scale(tunaDepth.scale, tunaDepth.scale);
    ctx.globalAlpha = tunaDepth.alpha;
    const tunaGrad = rctx.getCachedGradient('humboldt_bg_tuna_25d', () => {
      const g = ctx.createLinearGradient(0, -14, 0, 14);
      g.addColorStop(0, '#0f172a');
      g.addColorStop(0.38, '#1e3a5f');
      g.addColorStop(0.72, '#64748b');
      g.addColorStop(1, '#cbd5e1');
      return g;
    });
    // Dorsal fin
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.moveTo(-4, -10);
    ctx.quadraticCurveTo(-14, -21, -18, -9);
    ctx.closePath();
    ctx.fill();
    // Crescent forked tail
    ctx.fillStyle = '#1e3a5f';
    ctx.beginPath();
    ctx.moveTo(-34, 0);
    ctx.quadraticCurveTo(-44, -12 + tunaWag * 0.5, -50, -16 + tunaWag);
    ctx.quadraticCurveTo(-42, -3 + tunaWag * 0.25, -40, 0);
    ctx.quadraticCurveTo(-42, 3 + tunaWag * 0.25, -50, 16 + tunaWag);
    ctx.quadraticCurveTo(-44, 12 + tunaWag * 0.5, -34, 0);
    ctx.closePath();
    ctx.fill();
    // Fusiform body
    ctx.fillStyle = tunaGrad;
    ctx.beginPath();
    ctx.moveTo(38, 0);
    ctx.quadraticCurveTo(18, -14, -10, -10);
    ctx.quadraticCurveTo(-28, -6, -36, 0);
    ctx.quadraticCurveTo(-28, 6, -10, 10);
    ctx.quadraticCurveTo(18, 13, 38, 0);
    ctx.closePath();
    ctx.fill();
    // Dorsal rim highlight + pectoral fin + eye specular
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.48)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-26, -6);
    ctx.quadraticCurveTo(6, -12, 32, -2);
    ctx.stroke();
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.moveTo(10, 2);
    ctx.quadraticCurveTo(-2, 12, -8, 14);
    ctx.quadraticCurveTo(-2, 6, 4, 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(24, -2, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(24.7, -2.6, 0.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Sperm whale (Tier B, z = 0 stage target — full 2.5D biological anatomy)
    if (ep.whaleApproach > 0.02) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, ep.whaleApproach * 1.6);
      const wx = coords.whaleX;
      const wy = coords.whaleY;
      ctx.translate(wx, wy);
      ctx.scale(-1.05, 1.05); // Face left toward the escaping squid (head at +x, tail at -x)

      const tailWag = Math.sin(time * 2.4) * 11;
      const finWag = 0.05 + Math.sin(time * 2.4 + 1.2) * 0.12;
      const skinFade = Math.max(0.26, 1 - 0.74 * xrayAlpha);

      // 1. Far pectoral flipper (behind body, darker)
      ctx.save();
      ctx.globalAlpha *= 0.9 * skinFade;
      ctx.translate(22, 19);
      ctx.rotate(0.62 + finWag * 0.75);
      ctx.fillStyle = '#111d2f';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-7, 20, -21, 25);
      ctx.quadraticCurveTo(-24, 11, -10, -2);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // 2. Articulated tail peduncle & horizontal triangular flukes
      ctx.save();
      ctx.translate(-74, 0);
      ctx.rotate(tailWag * 0.014);
      const peduncleGrad = rctx.getCachedGradient('humboldt_whale_peduncle_25d', () => {
        const g = ctx.createLinearGradient(0, -38, 0, 30);
        g.addColorStop(0, '#1e3452');
        g.addColorStop(0.32, '#43648a');
        g.addColorStop(0.72, '#2a415e');
        g.addColorStop(1, '#142134');
        return g;
      });
      ctx.fillStyle = peduncleGrad;
      ctx.beginPath();
      ctx.moveTo(28, -20);
      ctx.quadraticCurveTo(-20, -14, -64, -5 + tailWag * 0.3);
      ctx.lineTo(-64, 5 + tailWag * 0.3);
      ctx.quadraticCurveTo(-20, 15, 28, 18);
      ctx.closePath();
      ctx.fill();

      ctx.translate(-62, tailWag * 0.32);
      const flukePitch = Math.sin(time * 2.4) * 4.0;
      // Far fluke blade
      ctx.fillStyle = '#162436';
      ctx.beginPath();
      ctx.moveTo(6, -3);
      ctx.quadraticCurveTo(-4, -15 + flukePitch * 0.6, -24, -17 + flukePitch);
      ctx.quadraticCurveTo(-18, -7 + flukePitch * 0.4, -12, -1 + flukePitch * 0.2);
      ctx.closePath();
      ctx.fill();
      // Near fluke blade
      const flukeGrad = rctx.getCachedGradient('humboldt_whale_fluke_25d', () => {
        const g = ctx.createLinearGradient(6, -2, -26, 26);
        g.addColorStop(0, '#344f72');
        g.addColorStop(0.55, '#2a415e');
        g.addColorStop(1, '#172538');
        return g;
      });
      ctx.fillStyle = flukeGrad;
      ctx.beginPath();
      ctx.moveTo(7, -1);
      ctx.quadraticCurveTo(-6, 1 + flukePitch * 0.25, -11, 0 + flukePitch * 0.25);
      ctx.quadraticCurveTo(-18, 9 + flukePitch * 0.55, -30, 26 + flukePitch);
      ctx.quadraticCurveTo(-8, 20 + flukePitch * 0.5, 8, 5);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.28)';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(5, 0);
      ctx.quadraticCurveTo(-12, 10 + flukePitch * 0.5, -29, 25 + flukePitch);
      ctx.stroke();
      ctx.restore();

      // 3. Main body & iconic boxy spermaceti head (3D cylindrical countershading)
      const traceWhaleBody = (): void => {
        ctx.beginPath();
        ctx.moveTo(106, -24);
        ctx.quadraticCurveTo(96, -37, 68, -36);
        ctx.quadraticCurveTo(14, -36, -18, -28);
        ctx.quadraticCurveTo(-34, -36, -48, -24);
        ctx.quadraticCurveTo(-60, -23, -72, -14);
        ctx.quadraticCurveTo(-66, 0, -72, 14);
        ctx.quadraticCurveTo(-22, 29, 28, 26);
        ctx.quadraticCurveTo(56, 22, 74, 14);
        ctx.lineTo(104, 12);
        ctx.quadraticCurveTo(114, 6, 112, -10);
        ctx.quadraticCurveTo(112, -20, 106, -24);
        ctx.closePath();
      };
      const whaleBodyGrad = rctx.getCachedGradient('humboldt_whale_body_25d', () => {
        const g = ctx.createLinearGradient(0, -38, 0, 30);
        g.addColorStop(0, '#1e3452');
        g.addColorStop(0.32, '#43648a');
        g.addColorStop(0.72, '#2a415e');
        g.addColorStop(1, '#142134');
        return g;
      });
      ctx.fillStyle = whaleBodyGrad;
      traceWhaleBody();
      ctx.fill();

      // 4. Shallow dawn dorsal caustics ONLY when depth < 65 m
      if (ep.depthM < 65) {
        const causticA = Math.max(0, 1 - ep.depthM / 65) * 0.34 * skinFade;
        if (causticA > 0.02) {
          ctx.save();
          traceWhaleBody();
          ctx.clip();
          drawDorsalCaustics(ctx, time, -72, 114, -38, 4, causticA, 2.2);
          ctx.restore();
        }
      }

      // 5. Dorsal rim light, ventral sheen, corrugated skin wrinkles & squid-sucker scars
      ctx.strokeStyle = ep.depthM < 120 ? 'rgba(186, 238, 255, 0.56)' : 'rgba(125, 211, 252, 0.34)';
      ctx.lineWidth = 2.0;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(106, -22);
      ctx.quadraticCurveTo(95, -35, 68, -34);
      ctx.quadraticCurveTo(16, -34, -16, -26);
      ctx.quadraticCurveTo(-33, -33, -47, -23);
      ctx.stroke();

      ctx.fillStyle = 'rgba(176, 212, 240, 0.16)';
      ctx.beginPath();
      ctx.ellipse(2, 16, 56, 9, 0.05, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(20, 32, 50, 0.35)';
      ctx.lineWidth = 1.4;
      for (let i = 0; i < 6; i++) {
        const rx = -26 + i * 14;
        ctx.beginPath();
        ctx.moveTo(rx, -16);
        ctx.quadraticCurveTo(rx + 4, 0, rx - 2, 14);
        ctx.stroke();
      }

      ctx.strokeStyle = 'rgba(215, 236, 255, 0.45)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(88, -10, 5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(76, -20, 3.8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(92, 0);
      ctx.lineTo(103, -5);
      ctx.moveTo(89, 5);
      ctx.lineTo(101, 1);
      ctx.stroke();

      // 6. Articulated underslung lower jaw + conical teeth
      const jawOpen = ep.missedBadgeAlpha > 0.1 ? 0.38 : 0.08;
      ctx.save();
      ctx.translate(46, 15);
      ctx.rotate(jawOpen * 0.45);
      ctx.fillStyle = '#25354c';
      ctx.beginPath();
      ctx.moveTo(0, -3);
      ctx.lineTo(54, -2);
      ctx.quadraticCurveTo(58, 4, 48, 7);
      ctx.lineTo(0, 8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#e2f4ff';
      for (let tIdx = 0; tIdx < 5; tIdx++) {
        const tx = 14 + tIdx * 8;
        ctx.beginPath();
        ctx.moveTo(tx - 1.4, -2);
        ctx.lineTo(tx, -6.2);
        ctx.lineTo(tx + 1.4, -2);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // 7. Near pectoral flipper (lighter shaded + rim)
      ctx.save();
      ctx.translate(30, 17);
      ctx.rotate(0.54 + finWag);
      const nearFlipperGrad = rctx.getCachedGradient('humboldt_whale_flipper_25d', () => {
        const g = ctx.createLinearGradient(0, 0, -24, 24);
        g.addColorStop(0, '#3c5a80');
        g.addColorStop(1, '#1d2f49');
        return g;
      });
      ctx.fillStyle = nearFlipperGrad;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-8, 22, -24, 27);
      ctx.quadraticCurveTo(-27, 12, -12, -3);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.22)';
      ctx.lineWidth = 1.0;
      ctx.stroke();
      ctx.restore();

      // 8. Recessed dark eye + crisp white specular dot
      ctx.fillStyle = '#09111e';
      ctx.beginPath();
      ctx.arc(52, 4, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f8fbff';
      ctx.beginPath();
      ctx.arc(53, 2.8, 1.3, 0, Math.PI * 2);
      ctx.fill();

      // 9. Bow bioluminescent plankton sparkles (C24, visual only — soft cached glow sprites)
      for (let i = 0; i < 6; i++) {
        const px = 114 + Math.sin(time * 4.5 + i * 1.3) * 10;
        const py = -22 + i * 7.5 + Math.cos(time * 3.8 + i) * 3;
        rctx.drawGlowSprite(ctx, px, py, 6, 6, 'humboldt_whale_bio', 125, 211, 252, 0.42);
      }

      if (hoveredFeature === 'humboldt_sperm_whale') {
        ctx.strokeStyle = 'rgba(56, 232, 255, 0.72)';
        ctx.lineWidth = 2;
        ctx.strokeRect(-142, -42, 262, 84);
      }
      ctx.restore();
    }

    // Water-push ripple rings (C20, near-field only) + back half of escape ink puffs
    if (ep.waterPushAlpha > 0.02) {
      ctx.save();
      const inkPuffs = computeBurstPlumePuffs(coords.heroX + 24, coords.heroY, 0, (1 - ep.waterPushAlpha) * 1.5, 10, 48, 1.8, 12);
      const backPuffs: typeof inkPuffs = [];
      fgInkPuffs = [];
      for (let i = 0; i < inkPuffs.length; i++) {
        if (i % 2 === 0) backPuffs.push(inkPuffs[i]!);
        else fgInkPuffs.push(inkPuffs[i]!);
      }
      for (const p of backPuffs) {
        ctx.fillStyle = `rgba(12, 16, 30, ${(0.58 * p.alpha).toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, p.radius * 1.3, p.radius * 0.9, p.rotation, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = `rgba(56, 232, 255, ${(0.65 * ep.waterPushAlpha).toFixed(2)})`;
      ctx.lineWidth = 2;
      for (let r = 0; r < 3; r++) {
        ctx.beginPath();
        ctx.arc(coords.heroX + 26, coords.heroY, 22 + r * 18 + (1 - ep.waterPushAlpha) * 20, -0.8, 0.8);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Ink cloud (C22)
    if (ep.inkAlpha > 0.02) {
      ctx.save();
      ctx.globalAlpha = ep.inkAlpha * 0.82;
      ctx.fillStyle = '#090d16';
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.arc(
          coords.inkX + Math.sin(i * 1.7) * 24,
          coords.inkY + Math.cos(i * 2.1) * 16,
          24 + (i % 3) * 10,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
      ctx.restore();
    }
  }

  // Tier A Hero Humboldt Squid (z = 0 stage plane, with 2x Inspect Zoom; Ch4 dims & fades 17-24 s)
  const ch4Fade =
    ep.chapter === 3 ? Math.max(0.18, 1 - Math.max(0, getEpisodeStoryTime(ep) - 89) / 7) : 1;
  const heroBloomAlpha =
    (ep.chapter === 0 ? 0.36 : ep.chapter === 2 ? 0.48 : ep.chapter === 1 ? 0.24 : 0) *
    ch4Fade *
    (1 - 0.55 * xrayAlpha);
  if (heroBloomAlpha > 0.02) {
    drawBioBloomLayer(ctx, HUMBOLDT_BIO_CLOUD, coords.heroX, coords.heroY, coords.L * 0.52, time, 'back', heroBloomAlpha);
  }
  const heroGroupInspected = beginHeroInspect(ctx, rctx);
  const heroOrgans = drawHumboldtSquidActor(
    ctx,
    rctx,
    coords.heroX,
    coords.heroY,
    coords.L,
    ep.heroPitchRad,
    time,
    ep.mantlePulse,
    xrayAlpha,
    {
      isHero: true,
      backlitGlow: ep.chapter === 0 ? 1 : 0,
      flicker: ep.chapter === 1 ? 1 : 0,
      flashRedWhite: ep.chapter === 2 ? 1 : 0,
      oxygenLevel: ep.oxygenLevel,
      stomachFill: ep.stomachFill,
      strikeU: ep.chapter === 2 ? ep.strikeU : 0,
      beakGape: ep.beakGape,
      alpha: ch4Fade,
      hovered: hoveredFeature === 'humboldt_squid' || hoveredFeature === 'humboldt_beak',
    }
  );
  // Shallow dawn dorsal caustics ONLY in Ch4 dawn when depth < 65 m
  if (ep.chapter === 3 && ep.depthM < 65) {
    const causticA = Math.max(0, 1 - ep.depthM / 65) * 0.32 * ch4Fade * (1 - 0.74 * xrayAlpha);
    if (causticA > 0.02) {
      ctx.save();
      ctx.translate(coords.heroX, coords.heroY);
      ctx.rotate(ep.heroPitchRad);
      ctx.beginPath();
      ctx.ellipse(coords.L * 0.14, 0, coords.L * 0.36, coords.L * 0.12, 0, 0, Math.PI * 2);
      ctx.clip();
      drawDorsalCaustics(ctx, time, -coords.L * 0.24, coords.L * 0.5, -coords.L * 0.13, coords.L * 0.13, causticA, 2.2);
      ctx.restore();
    }
  }
  endHeroInspect(ctx, heroGroupInspected);
  if (heroBloomAlpha > 0.02) {
    drawBioBloomLayer(ctx, HUMBOLDT_BIO_CLOUD, coords.heroX, coords.heroY, coords.L * 0.52, time, 'front', heroBloomAlpha);
  }

  // Foreground actors & 2.5D bokeh (drawn after hero, before HUD badges/cards/pills)
  if (fgLanternfish.length > 0 && lfSprite) {
    const fgFishFade = 1 - 0.45 * xrayAlpha;
    if (fgFishFade > 0.02) {
      ctx.save();
      for (const f of fgLanternfish) {
        ctx.globalAlpha = f.depth.alpha * fgFishFade;
        const fw = 48 * f.depth.scale;
        const fh = 24 * f.depth.scale;
        ctx.drawImage(lfSprite, f.fx - fw * 0.5, f.fy - fh * 0.5, fw, fh);
      }
      ctx.restore();
    }
  }
  if (fgInkPuffs.length > 0) {
    const fgInkFade = 1 - 0.55 * xrayAlpha;
    if (fgInkFade > 0.02) {
      ctx.save();
      for (const p of fgInkPuffs) {
        ctx.fillStyle = `rgba(12, 16, 30, ${(0.56 * p.alpha * fgInkFade).toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, p.radius * 1.3, p.radius * 0.9, p.rotation, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }
  drawEpisodeWaterColumn25d(ctx, rctx, {
    width: w,
    height: h,
    time,
    pass: 'fg',
    preset: waterPreset,
    xrayAlpha,
    surfaceY: waterTopY,
    cameraDepth: ep.depthM,
  });

  // Ch3 Rewind cyan flash & Slow-Mo vignette
  if (ep.rewindFlash > 0.02) {
    ctx.save();
    ctx.fillStyle = `rgba(56, 232, 255, ${(0.18 * ep.rewindFlash).toFixed(2)})`;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }
  if (ep.slowMoBlend > 0.02) {
    ctx.save();
    ctx.strokeStyle = `rgba(56, 232, 255, ${(0.28 * ep.slowMoBlend).toFixed(2)})`;
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, w - 10, h - 10);
    ctx.restore();
  }

  // Mode / Playback Sign (bottom-center) & Ch 3 action cues (unified Chewy splash)
  if (ep.chapter === 2) {
    let modeText: string | null = null;
    if (ep.ch3Beat === 'real_speed') modeText = 'REAL SPEED';
    else if (ep.ch3Beat === 'rewind') modeText = '↺ REWIND';
    else if (ep.ch3Beat === 'slow_mo') modeText = '↺ SLOW-MO REPLAY';
    if (modeText) {
      drawReplayPill(
        ctx,
        rctx,
        modeText,
        w * 0.5,
        w,
        h,
        ep.ch3Beat === 'slow_mo'
          ? { ...SLOW_MO_PILL_STYLE, minW: 160 }
          : { ...REWIND_PILL_STYLE, minW: 120 }
      );
    }
  } else if (ep.chapter === 3) {
    let splashText: string | null = null;
    let splashAlpha = 0;
    if (ep.waterPushAlpha > 0.2) {
      splashText = 'Water push!';
      splashAlpha = ep.waterPushAlpha;
    } else if (ep.escapeJetAlpha > 0.2) {
      splashText = 'Ink + jet!';
      splashAlpha = ep.escapeJetAlpha;
    } else if (ep.missedBadgeAlpha > 0.2) {
      splashText = 'Missed!';
      splashAlpha = ep.missedBadgeAlpha;
    }
    if (splashText) {
      drawFrameSplash(ctx, splashText, w * 0.5, 100, splashAlpha, w, h, rctx.hudLayout, [], rctx.reducedMotion ?? false);
    }
  }

  // Tier 4 Squid Card (right edge)
  drawSideCard(ctx, rctx, ep, xrayAlpha, w, h, () => drawHumboldtSquidCard(ctx, rctx, ep, w, h));

  // Layer 5: 4 Upright Museum-Diagram Organ Pills (<= 32 chars, HUD-safe via layoutXrayOrganPills)
  if (xrayAlpha > 0.04) {
    const exclusions: HudRect[] = [...shownCanvasExclusions(ep, w, h), ...envLabelRects];
    drawXrayOrganPills(
      ctx,
      rctx,
      [
        { organ: heroOrgans.heart, slot: { x: heroOrgans.heart.x + 28, y: heroOrgans.heart.y + 60 }, text: '3 hearts • copper blood', color: '#ff5c7c' },
        { organ: heroOrgans.beak, slot: { x: heroOrgans.beak.x - 42, y: heroOrgans.beak.y + 58 }, text: 'Beak • hard tip, soft base', color: '#e2f4ff' },
        { organ: heroOrgans.nerve, slot: { x: heroOrgans.nerve.x + 22, y: heroOrgans.nerve.y - 56 }, text: 'Giant nerve • jet trigger', color: '#facc15' },
        { organ: heroOrgans.photophores, slot: { x: heroOrgans.photophores.x + 48, y: heroOrgans.photophores.y - 44 }, text: 'Light organs • glowing skin', color: '#fda4af' },
      ],
      w,
      h,
      xrayAlpha,
      { exclusions, onHero: true }
    );
  }
}



