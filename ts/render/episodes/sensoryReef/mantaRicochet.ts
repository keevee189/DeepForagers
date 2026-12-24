import {
  EpisodeRenderContext,
  beginHeroInspect,
  heroInspectT,
  endHeroInspect,
  drawXrayOrganPills,
  type XrayOrganPillInput,
  drawSideCard,
} from "../../episodesShared.js";
import type { HudRect } from "../../hudLayout.js";
import { isUprightPhone, mantaPanels, mantaXrayLabelExclusions, type ScenePanelBox } from "../../mantaPanels.js";
import {
  computeMantaActorScreenCoords,
} from "../../../episodes.js";
import {
  drawEpisodeWaterColumn25d,
} from "../../depth25d.js";
import {
  computeBodyRepulsionOffset,
  computeWakeTrailPoints,
  type RepulsorActor,
} from "../../../episodePhysics.js";
import type {
  HoveredTarget,
  MantaRicochetState,
} from "../../../types.js";

// ============================================================================
// Episode 17: Reef Manta Ray — "The Ricochet Cyclone" (Hanifaru Bay, Maldives)
// ============================================================================

const MANTA_AMBIENT_PLANKTON = Array.from({ length: 140 }, (_, i) => ({
  seed: i * 1.6180339,
  xFrac: (i * 0.0731) % 1,
  yOff: Math.sin(i * 12.9898) * 0.5,
  size: 1.4 + ((i * 17) % 10) * 0.22,
  hue: i % 3 === 0 ? '#ffd166' : i % 3 === 1 ? '#fde68a' : '#6ee7b7',
}));


const MANTA_MICRO_PARTICLES = Array.from({ length: 22 }, (_, i) => ({
  phase: i / 22,
  lane: (i % 5) / 4,
  size: 2.3 + (i % 3) * 0.7,
}));


function drawReefMantaActor(
  ctx: CanvasRenderingContext2D,
  opts: {
    cx: number;
    cy: number;
    scale: number;
    pitch: number;
    facing: 1 | -1;
    wingPhase: number;
    lobeUnfurl: number;
    mouthGape: number;
    bellyFlash: number;
    xa: number;
    stomachFill: number;
    heartPhase: number;
    time: number;
    alpha: number;
    isHero: boolean;
    hoveredFeature: string | null;
  }
): void {
  const {
    cx,
    cy,
    scale,
    pitch,
    facing,
    wingPhase,
    lobeUnfurl,
    mouthGape,
    bellyFlash,
    xa,
    stomachFill,
    heartPhase,
    time,
    alpha,
    isHero,
    hoveredFeature,
  } = opts;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(cx, cy);
  ctx.rotate(pitch);
  // Smooth 3D barrel-roll foreshortening as the manta turns edge-on mid-loop (zero instant flip)
  const bf = Math.max(0, Math.min(1, bellyFlash));
  const bellyBlend = bf * bf * (3 - 2 * bf);
  const edgeOn = Math.sin(bf * Math.PI);
  const rollSpanScale = 1 - 0.34 * edgeOn * edgeOn;
  ctx.scale(facing * scale, scale * rollSpanScale);

  const flap = Math.sin(wingPhase);
  const wingLift = flap * 26;
  const tipLag = Math.sin(wingPhase - 0.85) * 18;
  const skinAlpha = isHero ? 1 - xa * 0.74 : 1;

  const traceSilhouette = (): void => {
    ctx.beginPath();
    ctx.moveTo(76, -8 - mouthGape * 6);
    ctx.bezierCurveTo(46, -24, 16, -68 + wingLift * 0.6, -22, -92 + wingLift + tipLag);
    ctx.bezierCurveTo(-36, -62 + wingLift * 0.4, -38, -28, -68, -11);
    ctx.lineTo(-148, -2 + Math.sin(wingPhase - 1.4) * 7);
    ctx.lineTo(-68, 7);
    ctx.bezierCurveTo(-38, 22, -34, 54 - wingLift * 0.35, -18, 78 - wingLift * 0.85 - tipLag * 0.7);
    ctx.bezierCurveTo(18, 56 - wingLift * 0.5, 48, 24, 74, 10 + mouthGape * 8);
    ctx.closePath();
  };

  const lerpRgb = (a: [number, number, number], b: [number, number, number], k: number): string => {
    const r = Math.round(a[0] + (b[0] - a[0]) * k);
    const g = Math.round(a[1] + (b[1] - a[1]) * k);
    const bl = Math.round(a[2] + (b[2] - a[2]) * k);
    return `rgb(${r}, ${g}, ${bl})`;
  };

  // 1. Natural exterior Reef Manta rendering (smooth continuous dorsal <-> ventral roll blend)
  ctx.save();
  ctx.globalAlpha = alpha * skinAlpha;
  traceSilhouette();
  const bodyGrad = ctx.createLinearGradient(0, -85, 0, 75);
  bodyGrad.addColorStop(0, lerpRgb([15, 29, 50], [200, 228, 242], bellyBlend));
  bodyGrad.addColorStop(0.48, lerpRgb([29, 54, 87], [236, 248, 255], bellyBlend));
  bodyGrad.addColorStop(0.76, lerpRgb([43, 77, 115], [212, 234, 246], bellyBlend));
  bodyGrad.addColorStop(1, lerpRgb([217, 238, 248], [159, 195, 217], bellyBlend));
  ctx.fillStyle = bodyGrad;
  ctx.fill();
  ctx.strokeStyle =
    isHero && hoveredFeature === 'manta_pectoral_wings'
      ? 'rgba(56, 232, 255, 0.92)'
      : `rgba(${Math.round(130 + 60 * edgeOn)}, ${Math.round(210 + 35 * edgeOn)}, 245, ${(0.36 + 0.24 * edgeOn).toFixed(2)})`;
  ctx.lineWidth = isHero && hoveredFeature === 'manta_pectoral_wings' ? 2.4 / scale : 1.4 / scale;
  ctx.stroke();

  // Iconic pale Reef Manta dorsal shoulder chevrons (fade out smoothly as belly turns toward camera)
  const chevronAlpha = 0.42 * (1 - bellyBlend);
  if (chevronAlpha > 0.02) {
    ctx.fillStyle = `rgba(216, 238, 250, ${chevronAlpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.moveTo(46, -12);
    ctx.quadraticCurveTo(22, -32, 4, -22);
    ctx.quadraticCurveTo(20, -14, 38, -6);
    ctx.closePath();
    ctx.fill();
  }

  // 5 paired ventral gill slits (smoothly intensify as the pale belly rolls into view)
  const gillAlpha = 0.34 + 0.48 * bellyBlend;
  ctx.strokeStyle = `rgba(${Math.round(15 + 15 * bellyBlend)}, ${Math.round(34 + 28 * bellyBlend)}, ${Math.round(56 + 36 * bellyBlend)}, ${gillAlpha.toFixed(3)})`;
  ctx.lineWidth = 2.0 / scale;
  for (let g = 0; g < 5; g++) {
    const gx = 36 - g * 9.5;
    ctx.beginPath();
    ctx.moveTo(gx, 9 + g * 0.8);
    ctx.quadraticCurveTo(gx - 3, 18 + g * 0.6, gx + 1, 25 - g * 0.7);
    ctx.stroke();
  }

  // Terminal mouth cavity
  if (mouthGape > 0.05) {
    ctx.fillStyle = '#071b2d';
    ctx.beginPath();
    ctx.ellipse(73, 1, 9 + mouthGape * 5, 6 + mouthGape * 9, 0, 0, Math.PI * 2);
    ctx.fill();
    if (isHero && hoveredFeature === 'manta_ricochet_lobes') {
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 2.2 / scale;
      ctx.stroke();
    }
  }

  // Unfurling Cephalic Lobes ("devil horns")
  const lobeLen = 22 + lobeUnfurl * 20;
  const lobeSpread = 8 + lobeUnfurl * 16;
  ctx.strokeStyle =
    isHero && hoveredFeature === 'manta_cephalic_lobes' ? '#38e8ff' : '#1d385a';
  ctx.fillStyle = '#2c537d';
  ctx.lineWidth = isHero && hoveredFeature === 'manta_cephalic_lobes' ? 2.2 / scale : 1.5 / scale;
  ctx.beginPath();
  ctx.moveTo(72, -10);
  ctx.quadraticCurveTo(
    72 + lobeLen * 0.6,
    -10 - lobeSpread * 0.7,
    72 + lobeLen,
    -8 - lobeSpread * (1 - lobeUnfurl * 0.35)
  );
  ctx.quadraticCurveTo(72 + lobeLen * 0.5, -5, 68, -4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(72, 10);
  ctx.quadraticCurveTo(
    72 + lobeLen * 0.6,
    10 + lobeSpread * 0.85,
    72 + lobeLen,
    9 + lobeSpread * (1 - lobeUnfurl * 0.35)
  );
  ctx.quadraticCurveTo(72 + lobeLen * 0.5, 5, 68, 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Lateral eye
  ctx.fillStyle = '#071320';
  ctx.beginPath();
  ctx.arc(63, -10, 3.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#bae6fd';
  ctx.beginPath();
  ctx.arc(64, -11, 1.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 2. Five-Layer Cartilaginous Radiographic X-Ray (strictly per x-ray-spec.md)
  if (isHero && xa > 0.02) {
    ctx.save();
    ctx.globalAlpha = alpha * xa;

    // Layer 1: Translucent cyan glass hull + bright cyan contour rim
    traceSilhouette();
    ctx.fillStyle = 'rgba(68, 126, 166, 0.25)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(138, 232, 255, 0.82)';
    ctx.lineWidth = 2.0 / scale;
    ctx.stroke();

    // Layer 2: Soft buccal ram-inflow wash (<= 0.22 alpha)
    const flowWash = ctx.createLinearGradient(78, 0, -10, 0);
    flowWash.addColorStop(0, 'rgba(56, 232, 255, 0.22)');
    flowWash.addColorStop(0.55, 'rgba(255, 209, 102, 0.16)');
    flowWash.addColorStop(1, 'rgba(56, 232, 255, 0)');
    ctx.fillStyle = flowWash;
    ctx.beginPath();
    ctx.ellipse(34, 1, 44, 18, 0, 0, Math.PI * 2);
    ctx.fill();

    // Layer 3: Articulated Calcified Cartilage Skeleton (ice-white)
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.62)';
    ctx.lineWidth = 1.7 / scale;
    ctx.beginPath();
    ctx.moveTo(52, 0);
    ctx.quadraticCurveTo(-20, 0, -142, -2 + Math.sin(wingPhase - 1.4) * 7);
    ctx.stroke();
    for (let v = 42; v >= -110; v -= 10) {
      ctx.beginPath();
      ctx.moveTo(v, -3.5);
      ctx.lineTo(v, 3.5);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.78)';
    ctx.beginPath();
    ctx.ellipse(54, -1, 14, 9, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Radiating Pectoral Wing Radials (cartilaginous struts flexing with wingLift)
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.48)';
    ctx.lineWidth = 1.3 / scale;
    for (let r = 0; r < 9; r++) {
      const frac = r / 8;
      const bx = 38 + (-42 - 38) * frac;
      const tx = 18 + (-26 - 18) * frac;
      const bend = Math.sin(frac * Math.PI * 0.85 + 0.2);
      const tyUp = -24 + (-84 + wingLift + tipLag * frac - -24) * bend;
      const tyDn = 22 + (70 - wingLift * 0.85 - tipLag * 0.6 * frac - 22) * bend;
      ctx.beginPath();
      ctx.moveTo(bx, -5);
      ctx.quadraticCurveTo((bx + tx) * 0.5, tyUp * 0.55, tx, tyUp);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(bx, 5);
      ctx.quadraticCurveTo((bx + tx) * 0.5, tyDn * 0.55, tx, tyDn);
      ctx.stroke();
    }

    // Layer 4: Functional Organ Systems
    // 4a. Large Manta Brain (#f472b6)
    ctx.fillStyle = 'rgba(244, 114, 182, 0.85)';
    ctx.beginPath();
    ctx.ellipse(54, -4, 7.5, 4.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // 4b. 5 Paired Branchial Gill Arches (#38bdf8) + Angled Ricochet Filter Lobes (#ffd166)
    for (let g = 0; g < 5; g++) {
      const gx = 39 - g * 9.5;
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.1 / scale;
      ctx.beginPath();
      ctx.moveTo(gx, -11);
      ctx.quadraticCurveTo(gx - 5, 0, gx, 13);
      ctx.stroke();
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 2.3 / scale;
      ctx.beginPath();
      ctx.moveTo(gx + 3, -5);
      ctx.lineTo(gx - 3, 4);
      ctx.stroke();
    }

    // Live ricocheting golden plankton bouncing down the buccal throat
    for (let p = 0; p < 6; p++) {
      const u = (time * 0.9 + p / 6) % 1;
      const px = 70 + (-14 - 70) * u;
      const py = Math.abs(Math.sin(u * Math.PI * 5)) * -7 + 1;
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.arc(px, py, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4c. Dorsal Aorta (#f43f5e) connecting Heart -> Brain & Spine
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.85)';
    ctx.lineWidth = 2.0 / scale;
    ctx.beginPath();
    ctx.moveTo(50, -3);
    ctx.lineTo(-6, 5);
    ctx.lineTo(-56, 0);
    ctx.stroke();

    // 4d. Iconic 2-Chambered Elasmobranch Heart (#ff3b5c + radial glow)
    const pulse = 1 + 0.16 * Math.pow(Math.max(0, Math.sin(heartPhase)), 4);
    const hx = -6;
    const hy = 5;
    const hGlow = ctx.createRadialGradient(hx, hy, 1, hx, hy, 15 * pulse);
    hGlow.addColorStop(0, 'rgba(255, 59, 92, 0.55)');
    hGlow.addColorStop(1, 'rgba(255, 59, 92, 0)');
    ctx.fillStyle = hGlow;
    ctx.beginPath();
    ctx.arc(hx, hy, 15 * pulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(hx, hy);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = '#ff3b5c';
    ctx.beginPath();
    ctx.moveTo(0, 5);
    ctx.bezierCurveTo(-7, 0, -7, -6, 0, -2.5);
    ctx.bezierCurveTo(7, -6, 7, 0, 0, 5);
    ctx.fill();
    ctx.restore();

    // 4e. Spiral-Valve Stomach (#4ade80) filling live
    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 1.6 / scale;
    ctx.fillStyle = `rgba(74, 222, 128, ${0.18 + stomachFill * 0.55})`;
    ctx.beginPath();
    ctx.ellipse(-28, 2, 14, 8, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  ctx.restore();
}


function drawMantaRicochetLens(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  { rect: { x: lx, y: ly, w: boxW, h: boxH }, alpha: a }: ScenePanelBox,
  mouthX: number,
  mouthY: number,
  time: number,
  w: number,
  h: number
): void {
  const baseAlpha = ctx.globalAlpha; // callers fade insets during the 2× Inspect Zoom
  // On upright phones the lens sits above the manta, so the leader meets its bottom edge
  const lensAbove = isUprightPhone(w, h);

  ctx.save();
  ctx.globalAlpha = baseAlpha * a;

  // Dotted zoom leader from manta mouth to cutaway inset
  ctx.strokeStyle = 'rgba(255, 209, 102, 0.6)';
  ctx.lineWidth = 1.4;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(mouthX, mouthY);
  if (lensAbove) ctx.lineTo(lx + boxW * 0.8, ly + boxH);
  else ctx.lineTo(lx + boxW, ly + boxH * 0.55);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(mouthX, mouthY, 3.8, 0, Math.PI * 2);
  ctx.fill();

  // Glass frame
  rctx.roundRect(ctx, lx, ly, boxW, boxH, 16);
  ctx.fillStyle = 'rgba(4, 15, 28, 0.88)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(56, 232, 255, 0.65)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = '800 10.5px Outfit, sans-serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText('MICRO CROSS-SECTION • RICOCHET FILTER', lx + 12, ly + 19);
  // Narrower than this it prints over the title; the telemetry card shows the same value
  if (boxW >= 320) {
    ctx.textAlign = 'right';
    ctx.font = '700 10px Nunito, sans-serif';
    ctx.fillStyle = '#4ade80';
    ctx.fillText('0.0% CLOG', lx + boxW - 12, ly + 19);
  }

  ctx.save();
  rctx.roundRect(ctx, lx + 8, ly + 28, boxW - 16, boxH - 54, 10);
  ctx.clip();

  ctx.fillStyle = 'rgba(7, 36, 58, 0.88)';
  ctx.fillRect(lx + 8, ly + 28, boxW - 16, boxH - 54);

  const topY = ly + 36;
  const lobeY = ly + 106;
  const throatX = lx + boxW - 16;
  const lobeCount = 5;
  const lobeStartX = lx + 42;
  const lobeSpacing = (boxW - 96) / (lobeCount - 1);

  for (let i = 0; i < lobeCount; i++) {
    const gx = lobeStartX + i * lobeSpacing;
    // Diverging water streamlines: incoming flow splits around airfoil lobe and dives sharply out gill slits
    ctx.strokeStyle = 'rgba(56, 232, 255, 0.58)';
    ctx.lineWidth = 1.65;
    ctx.beginPath();
    ctx.moveTo(gx - 30, topY + 22 + i * 2.5);
    ctx.bezierCurveTo(gx - 6, lobeY - 22, gx + 10, lobeY - 8, gx + 16, lobeY + 34);
    ctx.stroke();

    // Secondary diverging bypass stream bending tightly through the inter-lobe gap
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.34)';
    ctx.lineWidth = 1.1;
    ctx.setLineDash([4, 4]);
    ctx.lineDashOffset = -time * 28;
    ctx.beginPath();
    ctx.moveTo(gx - 22, topY + 32 + i * 2);
    ctx.quadraticCurveTo(gx + 6, lobeY - 4, gx + 10, lobeY + 34);
    ctx.stroke();
    ctx.setLineDash([]);

    // Spinning inter-lobe micro-vortex
    const vx = gx + lobeSpacing * 0.44;
    const vy = lobeY + 6;
    const vRot = time * 5.6 + i;
    ctx.strokeStyle = 'rgba(138, 232, 255, 0.78)';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.arc(vx, vy, 7.2, vRot, vRot + Math.PI * 1.45);
    ctx.stroke();

    // Angled airfoil gill filter lobe
    ctx.save();
    ctx.translate(gx, lobeY);
    ctx.rotate(-0.55);
    ctx.fillStyle = '#ffd166';
    ctx.strokeStyle = '#fff3c4';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.ellipse(0, 0, 13.5, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Asymmetric vortex-lift ricochet: steep inertia kick off each airfoil lobe followed by flatter forward glide
  for (const mp of MANTA_MICRO_PARTICLES) {
    const u = (mp.phase + time * 0.42) % 1;
    const px = lx + 14 + (throatX - (lx + 14)) * u;
    const lobePhase = (u * lobeCount) % 1;
    // Asymmetric lift curve: rapid rise (0..0.28) then gentle aerodynamic glide (0.28..1.0)
    const asymLift =
      lobePhase < 0.28
        ? Math.sin((lobePhase / 0.28) * (Math.PI * 0.5))
        : Math.pow(Math.cos(((lobePhase - 0.28) / 0.72) * (Math.PI * 0.5)), 0.72);
    const bounce = asymLift * (26 + mp.lane * 14);
    const py = lobeY - 12 - bounce * (1 - u * 0.28) - u * 10;
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(px, py, mp.size, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.textAlign = 'left';
  ctx.font = '700 9.5px Nunito, sans-serif';
  ctx.fillStyle = '#38e8ff';
  ctx.fillText('Water Out → Gill Slits', lx + 14, ly + boxH - 32);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#4ade80';
  ctx.fillText('Plankton → Throat', lx + boxW - 14, topY + 14);
  ctx.restore();

  ctx.textAlign = 'left';
  ctx.font = '700 9.5px Nunito, sans-serif';
  ctx.fillStyle = '#a9cbe0';
  ctx.fillText('0.5 mm gaps catch 0.2 mm prey via inertia bounce', lx + 12, ly + boxH - 9);
  if (lensAbove) drawCornerMark(ctx, lx + boxW, ly + boxH, true);
  ctx.restore();
}


function drawMantaTelemetryCard(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: MantaRicochetState,
  { x, y, w: cardW, h: cardH }: HudRect
): void {

  ctx.save();
  rctx.roundRect(ctx, x, y, cardW, cardH, 14);
  ctx.fillStyle = 'rgba(4, 12, 28, 0.80)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(110, 231, 224, 0.30)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = '800 9.5px Outfit, sans-serif';
  ctx.fillStyle = '#38e8ff';
  ctx.fillText('HANIFARU TELEMETRY', x + 12, y + 19);

  const rows: ReadonlyArray<{ label: string; val: string; color: string; frac: number }> = [
    { label: 'RAM SPEED', val: `${ep.ramSpeedMps.toFixed(2)} m/s`, color: '#38e8ff', frac: ep.ramSpeedMps / 2.0 },
    { label: 'BUCCAL FLOW', val: `${ep.buccalFlowLps} L/s`, color: '#60a5fa', frac: ep.buccalFlowLps / 300 },
    { label: 'RICOCHET CAPTURE', val: `${ep.capturePct}%`, color: '#ffd166', frac: ep.capturePct / 100 },
    { label: 'FILTER CLOG', val: '0.0% • CLEAN', color: '#4ade80', frac: 0.04 },
    { label: 'STOMACH FILL', val: `${Math.round(ep.stomachFill * 100)}%`, color: '#34d399', frac: ep.stomachFill },
  ];

  rows.forEach((r, idx) => {
    const ry = y + 39 + idx * 36.5;
    ctx.font = '700 9.5px Outfit, sans-serif';
    ctx.fillStyle = '#94b8cf';
    ctx.fillText(r.label, x + 12, ry);
    ctx.font = '800 11px Nunito, sans-serif';
    ctx.fillStyle = r.color;
    ctx.fillText(r.val, x + 12, ry + 13);

    rctx.roundRect(ctx, x + 12, ry + 17.5, cardW - 24, 4.5, 2.5);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.09)';
    ctx.fill();
    rctx.roundRect(
      ctx,
      x + 12,
      ry + 17.5,
      Math.max(4, (cardW - 24) * Math.max(0, Math.min(1, r.frac))),
      4.5,
      2.5
    );
    ctx.fillStyle = r.color;
    ctx.fill();
  });

  ctx.restore();
}


/** Small round mark on a panel's corner: arrows pointing apart open it, arrows pointing together shrink it. */
function drawCornerMark(ctx: CanvasRenderingContext2D, x: number, y: number, open: boolean): void {
  ctx.save();
  ctx.fillStyle = '#0b2740';
  ctx.strokeStyle = 'rgba(56, 232, 255, 0.75)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(x, y, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#e6f6ff';
  ctx.lineWidth = 1.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (const side of [1, -1]) {
    const tip = open ? 1.2 : 4.2;
    const back = open ? 4.2 : 1.2;
    ctx.moveTo(x + side * back, y - side * tip);
    ctx.lineTo(x + side * tip, y - side * tip);
    ctx.lineTo(x + side * tip, y - side * back);
  }
  ctx.stroke();
  ctx.restore();
}


/** Upright phones: `Speed`, `Caught` and `Clog`, the same values as in the full card. */
function drawMantaNumbers(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: MantaRicochetState,
  { rect: { x, y, w, h }, alpha }: ScenePanelBox
): void {
  ctx.save();
  ctx.globalAlpha *= alpha;
  rctx.roundRect(ctx, x, y, w, h, 12);
  ctx.fillStyle = 'rgba(4, 12, 28, 0.72)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(110, 231, 224, 0.30)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.textBaseline = 'alphabetic';
  const rows = [
    ['Speed', `${ep.ramSpeedMps.toFixed(2)} m/s`, '#38e8ff'],
    ['Caught', `${ep.capturePct}%`, '#ffd166'],
    ['Clog', '0.0%', '#4ade80'],
  ] as const;
  rows.forEach(([label, value, color], i) => {
    const rowY = y + 19 + i * 18.5;
    ctx.textAlign = 'left';
    ctx.font = '700 11.5px Nunito, sans-serif';
    ctx.fillStyle = '#a9cbe0';
    ctx.fillText(label, x + 12, rowY);
    ctx.textAlign = 'right';
    ctx.font = '800 12px Nunito, sans-serif';
    ctx.fillStyle = color;
    ctx.fillText(value, x + w - 12, rowY);
  });
  drawCornerMark(ctx, x, y + h, false);
  ctx.restore();
}


const ICON_PULSES = 4;
const ICON_PULSE_SEC = 1.1;

/** Upright phones: opens the filter close-up again. Its ring pulses four times, then rests. */
function drawPlanktonIcon(
  ctx: CanvasRenderingContext2D,
  { rect, alpha }: ScenePanelBox,
  shownSec: number,
  still: boolean
): void {
  const r = rect.w / 2;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(rect.x + r, rect.y + r);
  if (!still && shownSec < ICON_PULSES * ICON_PULSE_SEC) {
    const u = (shownSec / ICON_PULSE_SEC) % 1;
    ctx.strokeStyle = `rgba(255, 209, 102, ${0.85 * (1 - u)})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, r + u * 12, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(4, 15, 28, 0.88)';
  ctx.strokeStyle = 'rgba(56, 232, 255, 0.65)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, r - 1, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // A copepod: drop-shaped body, two long antennae, a forked tail
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 1.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -8);
  ctx.quadraticCurveTo(-9, -11, -13, -2);
  ctx.moveTo(0, -8);
  ctx.quadraticCurveTo(9, -11, 13, -2);
  ctx.moveTo(0, 7);
  ctx.lineTo(-3.5, 13);
  ctx.moveTo(0, 7);
  ctx.lineTo(3.5, 13);
  ctx.stroke();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.ellipse(0, -1, 4.6, 8.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7a3b00';
  ctx.beginPath();
  ctx.arc(0, -6, 1.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  drawCornerMark(ctx, rect.x + rect.w - 5, rect.y + rect.h - 5, false);
}


/**
 * Renders Episode 17: Reef Manta Ray — "The Ricochet Cyclone" (Hanifaru Bay, Maldives).
 * Continuous living motions (sunbeams, plankton drift, wingbeats, micro-vortices, heart pulse)
 * run on wall-clock `time` so chapter boundary narration holds never freeze the bay.
 */
export function drawMantaRicochetEpisode(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: MantaRicochetState,
  hoveredTarget: HoveredTarget | null,
  _cameraX: number,
  _cameraDepth: number,
  _pxPerMeter: number,
  time: number,
  w: number,
  h: number,
  xrayAlpha: number
): void {
  ep.sceneWidthPx = Math.max(320, w);
  ep.sceneHeightPx = Math.max(320, h);
  const xa = Math.max(0, Math.min(1, xrayAlpha));
  const hoveredFeature = hoveredTarget?.kind === 'episode_feature' ? hoveredTarget.featureId : null;

  // 1. Sunlit tropical Hanifaru Bay turquoise-to-indigo water column
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#13a8be');
  bg.addColorStop(0.24, '#0a7194');
  bg.addColorStop(0.62, '#063d5e');
  bg.addColorStop(1, '#031d32');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  drawEpisodeWaterColumn25d(ctx, rctx, {
    width: w,
    height: h,
    time,
    pass: 'bg',
    preset: 'pelagicSunlit',
    xrayAlpha: xa,
  });

  // Diagonal sunlit caustic shafts
  ctx.save();
  for (let i = 0; i < 6; i++) {
    const bx = w * (0.12 + i * 0.16) + Math.sin(time * 0.5 + i * 1.4) * 26;
    const bw = w * (0.06 + (i % 2) * 0.03);
    const grad = ctx.createLinearGradient(bx, 0, bx + 90, h * 0.85);
    grad.addColorStop(0, 'rgba(186, 250, 255, 0.16)');
    grad.addColorStop(0.55, 'rgba(125, 232, 245, 0.05)');
    grad.addColorStop(1, 'rgba(56, 232, 255, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(bx - bw * 0.5, 0);
    ctx.lineTo(bx + bw * 0.5, 0);
    ctx.lineTo(bx + bw * 1.6 + 90, h * 0.88);
    ctx.lineTo(bx - bw * 0.2 + 90, h * 0.88);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Outer coral reef lip (left) & sandy cul-de-sac floor
  ctx.save();
  const reefGrad = ctx.createLinearGradient(0, h * 0.68, 0, h);
  reefGrad.addColorStop(0, '#0a3d56');
  reefGrad.addColorStop(1, '#031626');
  ctx.fillStyle = reefGrad;
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, h * 0.72);
  ctx.quadraticCurveTo(w * 0.12, h * 0.66, w * 0.23, h * 0.82);
  ctx.quadraticCurveTo(w * 0.48, h * 0.94, w * 0.78, h * 0.86);
  ctx.quadraticCurveTo(w * 0.92, h * 0.76, w, h * 0.79);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(14, 72, 96, 0.65)';
  for (let i = 0; i < 7; i++) {
    const rx = w * (0.02 + i * 0.032);
    const ry = h * (0.72 + Math.sin(i * 1.3) * 0.025);
    ctx.beginPath();
    ctx.arc(rx, ry, 12 + (i % 3) * 6, Math.PI, 0);
    ctx.fill();
  }
  ctx.restore();

  // Spring-tide current streamlines pouring over reef lip
  ctx.save();
  ctx.strokeStyle = 'rgba(130, 240, 255, 0.14)';
  ctx.lineWidth = 1.6;
  for (let s = 0; s < 5; s++) {
    const y0 = h * (0.36 + s * 0.075);
    ctx.beginPath();
    for (let x = 0; x <= w * 0.88; x += 24) {
      const wave = Math.sin(x * 0.008 - time * 1.4 + s * 0.9) * 14;
      const dip = Math.sin((x / w) * Math.PI) * 18;
      const y = y0 + wave + dip;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();

  // Precompute hero & companion manta geometry so plankton physically respond to mouth intake, wing repulsion & cyclone swirl
  const layout = computeMantaActorScreenCoords(ep, w, h);
  const cosH = Math.cos(ep.pitchRad);
  const sinH = Math.sin(ep.pitchRad);
  const intakePower = ep.lobeUnfurl * ep.mouthGape;
  const mantaRepulsors: RepulsorActor[] = [
    {
      x: layout.cx - cosH * 18 * layout.scale,
      y: layout.cy - sinH * 18 * layout.scale,
      rx: 68 * layout.scale,
      ry: 46 * layout.scale,
      angle: ep.pitchRad,
      strength: 32 * layout.scale,
    },
  ];
  const companions: Array<{ cx: number; cy: number; cScale: number; theta: number; depthLayer: number; facing: 1 | -1 }> = [];
  if (ep.companionAlpha > 0.02) {
    for (let i = 1; i <= 6; i++) {
      const theta = ep.cycTheta + (i / 7) * Math.PI * 2;
      const depthLayer = Math.sin(theta);
      const cx = w * (0.46 + Math.cos(theta) * 0.24);
      const cy = h * (0.5 + depthLayer * 0.16 - 0.05 * Math.cos(theta * 0.5));
      const cScale = (0.55 + (depthLayer + 1) * 0.2) * (Math.min(w, h) / 760);
      const facing: 1 | -1 = Math.sin(theta) > 0 ? -1 : 1;
      companions.push({ cx, cy, cScale, theta, depthLayer, facing });
      mantaRepulsors.push({
        x: cx,
        y: cy,
        rx: 56 * cScale,
        ry: 34 * cScale,
        strength: 22 * cScale * ep.companionAlpha,
      });
    }
  }

  // 2. Luminous trapped zooplankton ribbon -> corralled cyclone column (coupled to mouth funnel, swirl & depleted gill wake)
  ctx.save();
  const centerX = w * 0.47;
  const centerY = h * 0.5;
  const cloudR = w * (0.28 - 0.07 * ep.cycloneBlend);
  const cloudGrad = ctx.createRadialGradient(centerX, centerY, 20, centerX, centerY, cloudR);
  cloudGrad.addColorStop(
    0,
    hoveredFeature === 'manta_plankton_bloom'
      ? 'rgba(255, 224, 120, 0.34)'
      : 'rgba(255, 214, 102, 0.22)'
  );
  cloudGrad.addColorStop(0.45, 'rgba(110, 231, 183, 0.11)');
  cloudGrad.addColorStop(1, 'rgba(56, 232, 255, 0)');
  ctx.fillStyle = cloudGrad;
  ctx.beginPath();
  ctx.arc(centerX, centerY, w * 0.3, 0, Math.PI * 2);
  ctx.fill();

  const funnelR = 135 * layout.scale;
  for (const p of MANTA_AMBIENT_PLANKTON) {
    const drift = (p.xFrac + time * 0.032) % 1;
    const ribX = w * (0.12 + drift * 0.72);
    const ribY =
      h * 0.49 + Math.sin(drift * Math.PI * 2.4 - time * 0.9 + p.seed) * 46 + p.yOff * 90;

    // Advect plankton swirl from barrel-roll & cyclone momentum
    const swirlBoost = 0.85 + ep.cycloneBlend * 0.9 + Math.abs(ep.pitchRad) * 0.25;
    const colAngle = p.seed * 3.1 + time * swirlBoost;
    const colR = (32 + (p.seed % 1) * 95) * (1 - 0.16 * ep.cycloneBlend);
    const colX = centerX + Math.cos(colAngle) * colR;
    const colY = centerY + Math.sin(colAngle) * (colR * 0.55) + Math.sin(time * 1.1 + p.seed) * 28;

    let px = ribX + (colX - ribX) * ep.cycloneBlend;
    let py = ribY + (colY - ribY) * ep.cycloneBlend;

    // Mouth-funnel suction field ahead of unfurled cephalic lobes + depleted gill wake behind
    const relMx = px - layout.mouthX;
    const relMy = py - layout.mouthY;
    const fwdDist = relMx * cosH + relMy * sinH;
    const latDist = -relMx * sinH + relMy * cosH;
    let wakeDepletion = 1;

    if (intakePower > 0.08 && fwdDist > -12 && fwdDist < funnelR && Math.abs(latDist) < funnelR * 0.58) {
      const pull = (1 - Math.max(0, fwdDist) / funnelR) * (1 - Math.abs(latDist) / (funnelR * 0.58)) * intakePower;
      px += (layout.mouthX - px) * pull * 0.58;
      py += (layout.mouthY - py) * pull * 0.58;
      if (fwdDist < 12 && Math.abs(latDist) < 22 * layout.scale) {
        wakeDepletion = 0.15;
      }
    } else if (intakePower > 0.08 && fwdDist < -16 && fwdDist > -140 * layout.scale && Math.abs(latDist) < 42 * layout.scale) {
      // Filtered plankton-depleted gill wake trailing behind the manta
      const wakeU = 1 - Math.abs(fwdDist + 16) / (124 * layout.scale);
      wakeDepletion = Math.max(0.08, 1 - wakeU * 0.88 * intakePower);
    }

    // Wing-body repulsion so plankton part around bodies instead of passing through
    const rep = computeBodyRepulsionOffset(px, py, mantaRepulsors, 0.92);
    px += rep.dx;
    py += rep.dy;

    const twinkle = 0.5 + 0.5 * Math.sin(time * 3.2 + p.seed * 7);
    ctx.globalAlpha = (0.35 + twinkle * 0.55) * wakeDepletion;
    ctx.fillStyle = p.hue;
    ctx.beginPath();
    ctx.arc(px, py, p.size, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle converging mouth-funnel intake streamlines + wingtip vortex wakes
  if (intakePower > 0.15) {
    ctx.globalAlpha = 0.34 * intakePower;
    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([6, 6]);
    ctx.lineDashOffset = time * 42;
    for (const side of [-1, 0, 1]) {
      const startX = layout.mouthX + (cosH * 92 - sinH * side * 34) * layout.scale;
      const startY = layout.mouthY + (sinH * 92 + cosH * side * 34) * layout.scale;
      const ctrlX = layout.mouthX + (cosH * 46 - sinH * side * 14) * layout.scale;
      const ctrlY = layout.mouthY + (sinH * 46 + cosH * side * 14) * layout.scale;
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.quadraticCurveTo(ctrlX, ctrlY, layout.mouthX, layout.mouthY);
      ctx.stroke();
    }
    ctx.setLineDash([]);
  }

  // Wingtip hydrodynamic wake ribbons (seek-safe backward sample)
  for (const wingSide of [-1, 1]) {
    const tipWake = computeWakeTrailPoints(
      (st) => {
        const dt = time - st;
        const wingFlap = Math.sin(st * 2.75) * 14 * layout.scale;
        const tipLx = -12 * layout.scale - dt * 52 * layout.scale;
        const tipLy = wingSide * (62 * layout.scale + wingFlap);
        return {
          x: layout.cx + tipLx * cosH - tipLy * sinH,
          y: layout.cy + tipLx * sinH + tipLy * cosH,
          radius: 2.2 * layout.scale,
          intensity: 0.36,
        };
      },
      time,
      8,
      0.11
    );
    if (tipWake.length > 1) {
      ctx.strokeStyle = 'rgba(186, 244, 255, 0.24)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      tipWake.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      });
      ctx.stroke();
    }
  }
  ctx.restore();

  // 3. Six Companion Cyclone Mantas (Ch 4 layered depth orbit)
  if (ep.companionAlpha > 0.02) {
    for (let i = 0; i < companions.length; i++) {
      const comp = companions[i];
      drawReefMantaActor(ctx, {
        cx: comp.cx,
        cy: comp.cy,
        scale: comp.cScale,
        pitch: Math.cos(comp.theta) * 0.15 * comp.facing,
        facing: comp.facing,
        wingPhase: time * 2.5 + (i + 1) * 1.1,
        lobeUnfurl: 1,
        mouthGape: 0.9,
        bellyFlash: 0,
        xa: 0,
        stomachFill: 0.5,
        heartPhase: 0,
        time,
        alpha: ep.companionAlpha * (0.55 + (comp.depthLayer + 1) * 0.22),
        isHero: false,
        hoveredFeature: null,
      });
    }
  }

  // 4. Hero Reef Manta Ray
  const heartPhase = time * (ep.bpm / 60) * Math.PI * 2;
  const mantaInspect = beginHeroInspect(ctx, rctx);
  drawReefMantaActor(ctx, {
    cx: layout.cx,
    cy: layout.cy,
    scale: layout.scale,
    pitch: ep.pitchRad,
    facing: 1,
    wingPhase: time * 2.75,
    lobeUnfurl: ep.lobeUnfurl,
    mouthGape: ep.mouthGape,
    bellyFlash: ep.bellyFlash,
    xa,
    stomachFill: ep.stomachFill,
    heartPhase,
    time,
    alpha: 1,
    isHero: true,
    hoveredFeature,
  });
  endHeroInspect(ctx, mantaInspect);
  drawEpisodeWaterColumn25d(ctx, rctx, {
    width: w,
    height: h,
    time,
    pass: 'fg',
    preset: 'pelagicSunlit',
    xrayAlpha: xa,
  });

  // 5. Chapter 3 Micro-Scale Ricochet Cross-Section Lens (an inset: fades while the hero is magnified)
  const lensFade = 1 - heroInspectT(rctx);
  const panels = mantaPanels(ep, w, h);
  if (lensFade > 0.02 && panels.lens) {
    ctx.save();
    ctx.globalAlpha *= lensFade;
    drawMantaRicochetLens(ctx, rctx, panels.lens, layout.mouthX, layout.mouthY, time, w, h);
    ctx.restore();
  }

  // 6. Tier 1 Upright Museum-Diagram Organ Pills (X-Ray ON)
  if (xa > 0.04) {
    const cosP = Math.cos(ep.pitchRad);
    const sinP = Math.sin(ep.pitchRad);
    const toScreen = (lx: number, ly: number) => ({
      x: layout.cx + (lx * cosP - ly * sinP) * layout.scale,
      y: layout.cy + (lx * sinP + ly * cosP) * layout.scale,
    });
    const heartPt = toScreen(-6, 5);
    const lobePt = toScreen(24, 0);
    const gillPt = toScreen(14, 10);
    const wingPt = toScreen(-8, -46);
    const stomachPt = toScreen(-28, 2);

    const pills: XrayOrganPillInput[] = [
      {
        organ: heartPt,
        slot: { x: heartPt.x - 20, y: heartPt.y + 78 },
        text: `♥ ${ep.bpm} bpm • Ram Ventilating`,
        color: '#ff5c7c',
      },
      {
        organ: lobePt,
        slot: { x: lobePt.x + 68, y: lobePt.y - 72 },
        text: 'Gill Lobes • 0% Clog (Ricochet)',
        color: '#ffd166',
      },
      {
        organ: gillPt,
        slot: { x: gillPt.x + 92, y: gillPt.y + 56 },
        text: `5 Gill Slits • ${ep.ramSpeedMps.toFixed(1)} m/s Flow`,
        color: '#38bdf8',
      },
      {
        organ: wingPt,
        slot: { x: wingPt.x - 72, y: wingPt.y - 82 },
        text: 'Pectoral Radials • Cartilage',
        color: '#e2f4ff',
      },
      {
        organ: stomachPt,
        slot: { x: stomachPt.x - 120, y: stomachPt.y + 34 },
        text: `Stomach • ${Math.round(ep.stomachFill * 100)}% Plankton`,
        color: '#4ade80',
      },
    ];
    const exclusions = mantaXrayLabelExclusions(ep, w, h);
    drawXrayOrganPills(ctx, rctx, pills, w, h, xa, { exclusions, onHero: true });
  }

  // 7. Tier 4 Right-Edge Hanifaru Telemetry Card; upright phones start with its three most important numbers
  if (panels.card) {
    const { rect } = panels.card;
    drawSideCard(ctx, xa, w, h, () => drawMantaTelemetryCard(ctx, rctx, ep, rect));
    if (isUprightPhone(w, h)) drawCornerMark(ctx, panels.card.rect.x, panels.card.rect.y + panels.card.rect.h, true);
  }
  if (panels.numbers) drawMantaNumbers(ctx, rctx, ep, panels.numbers);
  if (panels.icon) drawPlanktonIcon(ctx, panels.icon, ep.lensIconSec ?? 0, rctx.reducedMotion === true);
}
