import { drawSideCard, sideCardRect } from "../../sideCards.js";
import {
  EpisodeRenderContext,
  beginHeroInspect,
  heroInspectFor,
  endHeroInspect,
  drawXrayOrganPills,
  drawIconicXrayHeart,
  sfClamp01,
  sfLerp,
  sfRamp,
  swordfishThermalRgb,
  swordfishTempPanelRect,
  type XrayOrganPillInput,
} from "../../episodesShared.js";
import {
  evaluateSwordfishSquid,
  swordfishBillTipLocal,
  SWORDFISH_BULLET_SEC,
  SWORDFISH_HIT_SEC,
} from "../../../episodes.js";
import type { SwordfishLayout } from "../../../episodes.js";
import { applyHeroInspect } from "../../../data.js";
import {
  computeEpisodeActorDepth,
  createBioCloudParticles,
  drawBioBloomLayer,
  drawDorsalCaustics,
  drawEpisodeWaterColumn25d,
  type EpisodeWaterColumnPreset,
} from "../../depth25d.js";
import {
  computeBodyRepulsionOffset,
  computeBurstPlumePuffs,
  type RepulsorActor,
} from "../../../episodePhysics.js";
import type {
  HoveredTarget,
  SwordfishBulletTimeState,
  SwordfishSquidSample,
} from "../../../types.js";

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
function swordfishWaterPreset(depthM: number): EpisodeWaterColumnPreset {
  if (depthM < 80) return 'pelagicSunlit';
  if (depthM < 350) return 'twilight';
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
      exclusions: [sideCardRect(ep, width, height)],
      onHero: true,
    });
  }

  // 12. Water vs Eye temperature panel (always visible)
  drawSideCard(ctx, rctx, ep, xa, width, height, () => sfDrawTempPanel(ctx, rctx, ep, width, height));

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
