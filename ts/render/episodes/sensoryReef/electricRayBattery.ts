import { drawSideCard, hudBelowSideCard, sideCardRect } from "../../sideCards.js";
import {
  EpisodeRenderContext,
  beginHeroInspect,
  endHeroInspect,
  drawXrayOrganPills,
  drawCuttlefishKineticBadge,
  realSpeedBadgeY,
  drawReplayPill,
  REWIND_PILL_STYLE,
  SLOW_MO_PILL_STYLE,
  electricRayTelemetryCardRect,
  type XrayOrganPillInput,
} from "../../episodesShared.js";
import {
  computeElectricRayActorScreenCoords,
  getEpisodeStoryTime,
} from "../../../episodes.js";
import {
  drawDorsalCaustics,
  drawEpisodeWaterColumn25d,
} from "../../depth25d.js";
import {
  replayBadgeY,
} from "../../hudLayout.js";
import {
  computeBurstPlumePuffs,
  computeFluidBendImpulse,
  computeTurbulentPlumePuffs,
  type FluidImpulseSource,
} from "../../../episodePhysics.js";
import type {
  ElectricRayBatteryState,
} from "../../../types.js";

// ============================================================================
// Episode 18: Marbled Electric Ray — "The 200-Volt Living Battery" (Sicily)
// ============================================================================

const RAY_SAND_PARTICLES = Array.from({ length: 28 }, (_, i) => ({
  angle: ((i * 137.5) % 360) * (Math.PI / 180),
  dist: 0.25 + ((i * 29) % 100) / 115,
  size: 1.8 + (i % 4) * 0.9,
  phase: ((i * 41) % 100) / 100,
}));


const RAY_ROSETTE_SPOTS: ReadonlyArray<{ x: number; y: number; r: number }> = [
  { x: 0.08, y: -0.055, r: 0.032 },
  { x: -0.04, y: -0.042, r: 0.038 },
  { x: -0.14, y: -0.025, r: 0.03 },
  { x: 0.16, y: -0.028, r: 0.028 },
  { x: 0.02, y: 0.012, r: 0.036 },
  { x: -0.09, y: 0.024, r: 0.033 },
  { x: 0.22, y: 0.008, r: 0.024 },
  { x: -0.2, y: 0.005, r: 0.026 },
  { x: 0.11, y: 0.045, r: 0.029 },
  { x: -0.01, y: 0.058, r: 0.027 },
];


function drawElectricRayTelemetryCard(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: ElectricRayBatteryState,
  time: number,
  w: number,
  h: number
): void {
  const { x: bx, y: by, w: boxW, h: boxH } = electricRayTelemetryCardRect(w, h);

  ctx.save();
  rctx.roundRect(ctx, bx, by, boxW, boxH, 14);
  ctx.fillStyle = 'rgba(4, 12, 28, 0.82)';
  ctx.fill();
  ctx.strokeStyle =
    ep.voltageV > 40 ? 'rgba(253, 224, 71, 0.52)' : 'rgba(110, 231, 224, 0.28)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.font = '800 9.5px Outfit, sans-serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText('BIOELECTRIC SCOPE', bx + boxW * 0.5, by + 17);

  // Mini live oscilloscope trace driven by wall-clock `time` + live EOD voltage
  const sx = bx + 11;
  const sy = by + 24;
  const sw = boxW - 22;
  const sh = 38;
  ctx.save();
  rctx.roundRect(ctx, sx, sy, sw, sh, 8);
  ctx.clip();
  ctx.fillStyle = '#061422';
  ctx.fillRect(sx, sy, sw, sh);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(sx, sy + sh - 7);
  ctx.lineTo(sx + sw, sy + sh - 7);
  ctx.stroke();

  const amp = ep.voltageV / 200;
  ctx.strokeStyle = amp > 0.2 ? '#fde047' : '#38e8ff';
  ctx.lineWidth = 1.55;
  ctx.beginPath();
  for (let i = 0; i <= 44; i++) {
    const u = i / 44;
    const px = sx + u * sw;
    const wave =
      amp > 0.05
        ? Math.max(0, Math.sin(u * Math.PI * 16 - time * 18)) * amp * (sh - 13)
        : Math.sin(u * Math.PI * 5 - time * 4) * (ep.preyBioMicroV / 18) * 3.5;
    const py = sy + sh - 7 - Math.max(0, wave);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.restore();

  const rows: ReadonlyArray<{ label: string; val: string; color: string; frac: number }> = [
    {
      label: 'DISCHARGE VOLTAGE',
      val: `${Math.round(ep.voltageV)} V`,
      color: ep.voltageV > 40 ? '#fde047' : '#38e8ff',
      frac: ep.voltageV / 200,
    },
    {
      label: 'PULSE RATE (EOD)',
      val: `${Math.round(ep.eodFreqHz)} Hz`,
      color: '#38e8ff',
      frac: ep.eodFreqHz / 220,
    },
    {
      label: 'BATTERY CHARGE',
      val: `${Math.round(ep.chargePct)}%`,
      color: ep.chargePct > 65 ? '#4ade80' : '#fbbf24',
      frac: ep.chargePct / 100,
    },
    {
      label: 'PREY BIO-SIGNAL',
      val: `${ep.preyBioMicroV.toFixed(1)} µV`,
      color: '#f472b6',
      frac: ep.preyBioMicroV / 18,
    },
  ];

  // The label of the Lorenzini organs shows the last value too
  rows.slice(0, boxH < 200 ? -1 : undefined).forEach((r, idx) => {
    const ry = by + 79 + idx * 35.5;
    ctx.textAlign = 'left';
    ctx.font = '700 9.5px Outfit, sans-serif';
    ctx.fillStyle = '#94b8cf';
    ctx.fillText(r.label, bx + 12, ry);
    ctx.font = '800 11px Nunito, sans-serif';
    ctx.fillStyle = r.color;
    ctx.fillText(r.val, bx + 12, ry + 12.5);

    rctx.roundRect(ctx, bx + 12, ry + 16.5, boxW - 24, 4.2, 2.2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.09)';
    ctx.fill();
    rctx.roundRect(
      ctx,
      bx + 12,
      ry + 16.5,
      Math.max(4, (boxW - 24) * Math.max(0, Math.min(1, r.frac))),
      4.2,
      2.2
    );
    ctx.fillStyle = r.color;
    ctx.fill();
  });

  ctx.restore();
}


/**
 * Renders Episode 18: Marbled Electric Ray — "The 200-Volt Living Battery" (Sicily).
 * Continuous ambient motions (caustic sunbeams, Posidonia seagrass sway, sand motes,
 * breathing spiracles, Lorenzini pulse, heart beat, fin flutter) run on wall-clock `time`
 * so boundary holds while waiting for narration never freeze the seabed.
 */
export function drawElectricRayBatteryEpisode(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: ElectricRayBatteryState,
  w: number,
  h: number,
  time: number,
  xrayAlpha: number,
  hoveredFeature: string | null = null
): void {
  const xa = Math.max(0, Math.min(1, xrayAlpha));
  const storyT = getEpisodeStoryTime(ep);
  ep.sceneHeightPx = Math.max(320, h);
  const layout = computeElectricRayActorScreenCoords(ep, w, h);
  const L = layout.L;
  const px = 1 / L;
  const floorY = layout.floorY;

  // 1. Sunlit Mediterranean water column (Sicily Cyclops Coast • 12 m • 19°C)
  ctx.save();
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#1485a3');
  bg.addColorStop(0.45, '#0b4a69');
  bg.addColorStop(0.84, '#06263c');
  bg.addColorStop(1, '#041422');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  drawEpisodeWaterColumn25d(ctx, rctx, {
    width: w,
    height: h,
    time,
    pass: 'bg',
    preset: 'reefMacro',
    xrayAlpha: xa,
  });

  // Continuous sunlit caustic sunbeams driven by `time`
  for (let i = 0; i < 6; i++) {
    const sway = Math.sin(time * 0.55 + i * 1.15) * 28;
    const beamX = w * (0.08 + i * 0.16) + sway;
    const beamGrad = ctx.createLinearGradient(beamX, 0, beamX + 75, floorY);
    beamGrad.addColorStop(0, 'rgba(186, 244, 255, 0.12)');
    beamGrad.addColorStop(0.65, 'rgba(110, 224, 245, 0.04)');
    beamGrad.addColorStop(1, 'rgba(110, 224, 245, 0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(beamX - 24, 0);
    ctx.lineTo(beamX + 36, 0);
    ctx.lineTo(beamX + 120, floorY);
    ctx.lineTo(beamX + 18, floorY);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Camera zoom wrapper during 25x Slow-Mo Replay
  ctx.save();
  ctx.translate(layout.zoomPivotX, layout.zoomPivotY);
  ctx.scale(layout.zoom, layout.zoom);
  ctx.translate(-layout.zoomPivotX, -layout.zoomPivotY);

  // 2. Distant Sicilian basalt outcrops & swaying Posidonia oceanica seagrass
  ctx.save();
  ctx.fillStyle = '#0c2335';
  ctx.beginPath();
  ctx.moveTo(0, floorY + 10);
  ctx.lineTo(w * 0.08, floorY - L * 0.42);
  ctx.lineTo(w * 0.17, floorY - L * 0.3);
  ctx.lineTo(w * 0.26, floorY + 10);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(w * 0.72, floorY + 10);
  ctx.lineTo(w * 0.81, floorY - L * 0.36);
  ctx.lineTo(w * 0.91, floorY - L * 0.48);
  ctx.lineTo(w, floorY + 10);
  ctx.closePath();
  ctx.fill();

  const rayGrassSources: FluidImpulseSource[] = [];
  if (ep.sandBurst > 0.04 || ep.discArch > 0.08) {
    rayGrassSources.push({
      x: layout.rayX + 0.06 * L,
      y: floorY,
      radius: L * 0.95,
      strength: 0.65 * Math.max(ep.sandBurst, ep.discArch),
    });
  }
  if (ep.wrasseActive) {
    rayGrassSources.push({
      x: w * ep.wrasseX,
      y: h * ep.wrasseY,
      vx: ep.wrasseDir * 80,
      radius: L * 0.55,
      strength: 0.42,
    });
  }

  for (let c = 0; c < 14; c++) {
    const baseX = c < 7 ? w * (0.04 + c * 0.032) : w * (0.64 + (c - 7) * 0.04);
    const bladeH = L * (0.22 + (c % 3) * 0.07);
    const imp = computeFluidBendImpulse(baseX, rayGrassSources, time, floorY);
    const sway = Math.sin(time * 1.45 + c * 0.7) * 12 + imp.bendRad * 34 + imp.flutter * 5;
    ctx.strokeStyle = c % 2 === 0 ? 'rgba(22, 118, 96, 0.72)' : 'rgba(34, 148, 112, 0.62)';
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(baseX, floorY + 8);
    ctx.quadraticCurveTo(baseX + sway * 0.55, floorY - bladeH * 0.5, baseX + sway, floorY - bladeH);
    ctx.stroke();
  }
  ctx.restore();

  // 3. Golden-ochre Mediterranean sandy seabed with subtle ripple bands
  ctx.save();
  const sandGrad = ctx.createLinearGradient(0, floorY - 12, 0, h);
  sandGrad.addColorStop(0, '#c8a56d');
  sandGrad.addColorStop(0.28, '#9f7d4d');
  sandGrad.addColorStop(1, '#4b3822');
  ctx.fillStyle = sandGrad;
  ctx.beginPath();
  ctx.moveTo(0, floorY + 4);
  for (let sx = 0; sx <= w; sx += 48) {
    const ripple = Math.sin(sx * 0.025 + 1.2) * 3.5;
    ctx.lineTo(sx, floorY + ripple);
  }
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  // Drifting sand motes & ambient plankton
  for (let i = 0; i < 24; i++) {
    const mx = ((i * 97 + time * (10 + (i % 4) * 3)) % (w + 40)) - 20;
    const my = floorY - L * 0.05 - ((i * 53) % Math.max(80, floorY * 0.65)) + Math.sin(time * 1.3 + i) * 5;
    ctx.fillStyle = 'rgba(236, 224, 196, 0.22)';
    ctx.beginPath();
    ctx.arc(mx, my, 1.4 + (i % 3) * 0.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 4. Ch 1 Prey Bioelectric Field Ripples (15 µV) & Lorenzini Lock Beam
  if (ep.preyBioMicroV > 2.0 && ep.mulletSwallowed < 0.35) {
    ctx.save();
    const pulseCount = 3;
    for (let i = 0; i < pulseCount; i++) {
      const rp = (time * 1.15 + i / pulseCount) % 1;
      const rad = (14 + rp * 48) * (0.6 + 0.4 * (ep.preyBioMicroV / 16));
      ctx.strokeStyle = `rgba(244, 114, 182, ${(1 - rp) * 0.42 * (ep.preyBioMicroV / 16)})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(layout.mulletX + 0.03 * L, layout.mulletY, rad, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (ep.lorenziniGlow > 0.25) {
      ctx.strokeStyle = `rgba(56, 232, 255, ${0.46 * ep.lorenziniGlow})`;
      ctx.lineWidth = 1.3;
      ctx.setLineDash([4, 5]);
      ctx.beginPath();
      ctx.moveTo(layout.snoutX, layout.snoutY);
      ctx.quadraticCurveTo(
        (layout.snoutX + layout.mulletX) * 0.5,
        layout.snoutY - 0.06 * L,
        layout.mulletX,
        layout.mulletY
      );
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
  }

  // 5. Marbled Electric Ray (Torpedo marmorata) — Natural + 5-Layer Radiographic X-Ray
  // (ray, sand plume and its dipole field magnify together under the 2× X-Ray Inspect Zoom)
  const rayInspect = beginHeroInspect(ctx, rctx);
  const rx = layout.rayX;
  const ry = layout.rayY;
  const tailWag = Math.sin(time * 2.5) * 0.024 * (1 - ep.sandCloak * 0.75);
  const discRipple = Math.sin(time * 4.0) * 0.012 * (1 - ep.sandCloak * 0.6);
  const spiraclePulse = 0.5 + 0.5 * Math.sin(time * 3.1);
  const heartPulse = 1 + 0.16 * Math.pow(Math.max(0, Math.sin(time * (ep.bpm / 60) * Math.PI * 2)), 3);
  const archLift = ep.discArch * 0.075;

  // Motion-blur upward ambush ghost during Beat 3a real-speed snap
  if (ep.chapter === 2 && ep.ch3Beat === 'real_speed' && ep.strikeU > 0.05 && ep.strikeU < 0.9) {
    ctx.save();
    ctx.translate(rx, ry + 0.04 * L);
    ctx.scale(L, L);
    ctx.fillStyle = 'rgba(212, 180, 131, 0.22)';
    ctx.beginPath();
    ctx.ellipse(0.06, 0.02, 0.31, 0.11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.save();
  ctx.translate(rx, ry);
  ctx.rotate(ep.pitchRad);
  ctx.scale(L, L);

  const traceRayBody = (): void => {
    ctx.beginPath();
    ctx.moveTo(0.36, 0.004);
    ctx.bezierCurveTo(0.34, -0.095 - archLift, 0.16, -0.145 - archLift, -0.08, -0.105 - archLift * 0.4);
    ctx.quadraticCurveTo(-0.22, -0.065, -0.31, -0.032 + tailWag * 0.5);
    ctx.lineTo(-0.53, -0.022 + tailWag);
    ctx.quadraticCurveTo(-0.6, -0.06 + tailWag, -0.63, -0.015 + tailWag);
    ctx.quadraticCurveTo(-0.61, 0.045 + tailWag, -0.53, 0.025 + tailWag);
    ctx.lineTo(-0.31, 0.038 + tailWag * 0.5);
    ctx.quadraticCurveTo(-0.2, 0.072, -0.06, 0.085 + discRipple);
    ctx.bezierCurveTo(0.16, 0.098 + discRipple, 0.34, 0.068, 0.36, 0.004);
    ctx.closePath();
  };

  // Layer 1a: Natural Exterior (smoothly dims 1 - 0.74 * xa in X-Ray)
  ctx.save();
  ctx.globalAlpha = 1 - xa * 0.74;

  // Tail dorsal fins
  ctx.fillStyle = '#8b6233';
  ctx.beginPath();
  ctx.moveTo(-0.32, -0.03 + tailWag * 0.5);
  ctx.quadraticCurveTo(-0.35, -0.095 + tailWag * 0.7, -0.39, -0.028 + tailWag * 0.7);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-0.42, -0.025 + tailWag * 0.8);
  ctx.quadraticCurveTo(-0.45, -0.075 + tailWag * 0.9, -0.48, -0.022 + tailWag * 0.9);
  ctx.closePath();
  ctx.fill();

  traceRayBody();
  const bodyGrad = rctx.getCachedGradient('ep_sensoryReef_5499_bodyGrad', () => {
    const g = ctx.createLinearGradient(0, -0.14, 0, 0.09);
    g.addColorStop(0, '#c8a368');
    g.addColorStop(0.55, '#9d7643');
    g.addColorStop(1, '#e8dcc4');
    return g;
  });
  ctx.fillStyle = bodyGrad;
  ctx.fill();
  ctx.strokeStyle = '#6f4e28';
  ctx.lineWidth = 2.0 * px;
  ctx.stroke();

  // Marbled rosettes across dorsal pectoral disc
  ctx.save();
  traceRayBody();
  ctx.clip();
  for (const spot of RAY_ROSETTE_SPOTS) {
    ctx.fillStyle = 'rgba(84, 52, 24, 0.52)';
    ctx.beginPath();
    ctx.ellipse(spot.x, spot.y - archLift * 0.5, spot.r, spot.r * 0.55, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(232, 206, 162, 0.35)';
    ctx.beginPath();
    ctx.arc(spot.x + 0.008, spot.y - archLift * 0.5 - 0.003, spot.r * 0.34, 0, Math.PI * 2);
    ctx.fill();
  }
  // Shallow-reef sunlit dorsal caustics (~14 m depth, < 65 m daylight gate)
  const rayCausticA = Math.max(0, 1 - 14 / 65) * 0.28 * (1 - 0.74 * xa);
  if (rayCausticA > 0.02) {
    ctx.save();
    ctx.globalAlpha = 1;
    ctx.scale(1 / L, 1 / L);
    drawDorsalCaustics(ctx, time, -0.32 * L, 0.36 * L, -0.15 * L, 0.04 * L, rayCausticA, 2.2);
    ctx.restore();
  }
  ctx.restore();

  // Dorsal eyes + pulsing breathing spiracles
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.ellipse(0.245, -0.058 - archLift * 0.65, 0.018, 0.011, -0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.arc(0.25, -0.06 - archLift * 0.65, 0.004, 0, Math.PI * 2);
  ctx.fill();

  const spHover = hoveredFeature === 'electric_ray_spiracles';
  ctx.fillStyle = '#1c1917';
  ctx.strokeStyle = spHover ? '#38e8ff' : '#d6b47c';
  ctx.lineWidth = (spHover ? 2.6 : 1.5) * px;
  ctx.beginPath();
  ctx.ellipse(
    0.19,
    -0.064 - archLift * 0.65,
    0.018 * (0.85 + 0.25 * spiraclePulse),
    0.011 * (0.8 + 0.3 * spiraclePulse),
    0,
    0,
    Math.PI * 2
  );
  ctx.fill();
  ctx.stroke();

  // Camouflage Sand Cloak blanket when buried on seabed
  if (ep.sandCloak > 0.03) {
    ctx.save();
    ctx.globalAlpha = ep.sandCloak * (1 - xa * 0.78);
    ctx.fillStyle = '#c5a066';
    ctx.beginPath();
    ctx.moveTo(-0.36, 0.045);
    ctx.quadraticCurveTo(-0.08, -0.045, 0.16, -0.035);
    ctx.quadraticCurveTo(0.32, -0.025, 0.38, 0.035);
    ctx.lineTo(0.38, 0.11);
    ctx.lineTo(-0.38, 0.11);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore(); // end natural exterior

  // Layer 1b–4: 5-Layer Radiographic Glass X-Ray (`X`)
  if (xa > 0.02) {
    ctx.save();
    ctx.globalAlpha = xa;

    // Layer 1: Translucent Cyan Glass Hull + Bright Rim
    traceRayBody();
    ctx.fillStyle = 'rgba(72, 128, 168, 0.24)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(138, 232, 255, 0.78)';
    ctx.lineWidth = 2.0 * px;
    ctx.stroke();

    // Layer 2: Localized Low-Alpha Electric Charge Wash inside Paired Electric Organs
    const chargeGlowAlpha = (0.1 + 0.16 * (ep.chargePct / 100) + (ep.voltageV / 200) * 0.14) * xa;
    const drawKidneyShape = (ox: number, oy: number, rot: number) => {
      ctx.beginPath();
      ctx.ellipse(ox, oy, 0.095, 0.042, rot, 0, Math.PI * 2);
    };
    ctx.fillStyle =
      ep.voltageV > 40
        ? `rgba(253, 224, 71, ${Math.min(0.28, chargeGlowAlpha)})`
        : `rgba(251, 191, 36, ${chargeGlowAlpha})`;
    drawKidneyShape(0.14, -0.035 - archLift * 0.55, -0.14);
    ctx.fill();
    drawKidneyShape(0.13, 0.032, 0.12);
    ctx.fill();

    // Layer 3: Articulated Cartilaginous Skeleton (Chondrocranium, Spine, Pectoral Radials)
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.62)';
    ctx.lineWidth = 1.9 * px;
    ctx.beginPath();
    ctx.ellipse(0.22, -0.015 - archLift * 0.45, 0.055, 0.032, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Segmented vertebral spine into tail
    ctx.setLineDash([4 * px, 3 * px]);
    ctx.beginPath();
    ctx.moveTo(0.16, -0.01 - archLift * 0.35);
    ctx.quadraticCurveTo(-0.08, -0.005, -0.31, 0.003 + tailWag * 0.5);
    ctx.lineTo(-0.56, 0.002 + tailWag);
    ctx.stroke();
    ctx.setLineDash([]);

    // Radiating cartilaginous pectoral disc radials
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.45)';
    ctx.lineWidth = 1.2 * px;
    for (let r = 0; r < 9; r++) {
      const ang = -0.7 + r * 0.18;
      ctx.beginPath();
      ctx.moveTo(0.06, -0.015 - archLift * 0.3);
      ctx.lineTo(0.06 + Math.cos(ang) * 0.18, -0.02 - archLift * 0.65 - Math.abs(Math.sin(ang)) * 0.08);
      ctx.stroke();
    }

    // Layer 4a: Ampullae of Lorenzini Snout Electroreceptors (#38e8ff)
    const lorHover = hoveredFeature === 'electric_ray_lorenzini';
    ctx.fillStyle = lorHover || ep.lorenziniGlow > 0.2 ? '#38e8ff' : 'rgba(56, 232, 255, 0.72)';
    for (let p = 0; p < 8; p++) {
      const py = -0.045 + p * 0.013;
      const pxPos = 0.335 - Math.abs(p - 3.5) * 0.009;
      ctx.beginPath();
      ctx.arc(pxPos, py - archLift * 0.25, 2.2 * px, 0, Math.PI * 2);
      ctx.fill();
    }

    // Layer 4b: Fatty Brain Insulation Shield + Rose-Pink Electric Lobe (#f472b6)
    ctx.strokeStyle = 'rgba(244, 114, 182, 0.55)';
    ctx.lineWidth = 1.4 * px;
    ctx.setLineDash([2.5 * px, 2.5 * px]);
    ctx.beginPath();
    ctx.ellipse(0.215, -0.02 - archLift * 0.48, 0.042, 0.024, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#f472b6';
    ctx.beginPath();
    ctx.ellipse(0.215, -0.02 - archLift * 0.48, 0.024, 0.014, 0, 0, Math.PI * 2);
    ctx.fill();

    // 4 Paired Electromotor Nerves connecting Electric Lobe -> Paired Kidney Organs
    const nerveLit = ep.nerveWave > 0.05;
    ctx.strokeStyle = nerveLit ? '#fde047' : 'rgba(253, 224, 71, 0.62)';
    ctx.lineWidth = (nerveLit ? 2.2 : 1.3) * px;
    for (let n = 0; n < 4; n++) {
      const targetX = 0.09 + n * 0.032;
      ctx.beginPath();
      ctx.moveTo(0.205, -0.02 - archLift * 0.48);
      ctx.quadraticCurveTo(0.17, -0.055 - archLift * 0.5, targetX, -0.035 - archLift * 0.55);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0.205, -0.012 - archLift * 0.4);
      ctx.quadraticCurveTo(0.17, 0.018, targetX, 0.032);
      ctx.stroke();
    }

    // Layer 4c: Paired Kidney-Shaped Electric Organs (500 Stacked Electrocyte Columns)
    const orgHover = hoveredFeature === 'electric_ray_organs';
    const drawElectricOrgan = (ox: number, oy: number, rot: number) => {
      ctx.save();
      ctx.translate(ox, oy);
      ctx.rotate(rot);
      ctx.strokeStyle = orgHover || ep.voltageV > 40 ? '#fde047' : '#fbbf24';
      ctx.lineWidth = (orgHover ? 2.6 : 1.7) * px;
      ctx.beginPath();
      ctx.ellipse(0, 0, 0.095, 0.042, 0, 0, Math.PI * 2);
      ctx.stroke();
      // Stacked hexagonal electrocyte columns in series
      for (let col = -3; col <= 3; col++) {
        const cx = col * 0.022;
        const colH = 0.026 * Math.sqrt(Math.max(0.25, 1 - (col / 3.8) ** 2));
        ctx.strokeStyle =
          ep.voltageV > 40 ? 'rgba(254, 240, 138, 0.95)' : 'rgba(251, 191, 36, 0.72)';
        ctx.lineWidth = 1.15 * px;
        ctx.beginPath();
        ctx.moveTo(cx, -colH);
        ctx.lineTo(cx, colH);
        ctx.stroke();
        for (let wIdx = -2; wIdx <= 2; wIdx++) {
          const wy = (wIdx / 2.5) * colH;
          ctx.beginPath();
          ctx.moveTo(cx - 0.006, wy);
          ctx.lineTo(cx + 0.006, wy);
          ctx.stroke();
        }
      }
      ctx.restore();
    };
    drawElectricOrgan(0.14, -0.035 - archLift * 0.55, -0.14);
    drawElectricOrgan(0.13, 0.032, 0.12);

    // Layer 4d: 5 Gill Arches (#38bdf8) + Pulsing 2-Chambered Heart (#ff3b5c) + Aorta + Spiral Stomach (#4ade80)
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.5 * px;
    for (let g = 0; g < 5; g++) {
      const gx = 0.11 - g * 0.018;
      ctx.beginPath();
      ctx.arc(gx, 0.002, 0.016, -0.8, 0.8);
      ctx.stroke();
    }

    // Dorsal Aorta connecting Heart -> Brain & Spine
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.84)';
    ctx.lineWidth = 1.9 * px;
    ctx.beginPath();
    ctx.moveTo(0.205, -0.018 - archLift * 0.42);
    ctx.lineTo(0.06, 0.006);
    ctx.lineTo(-0.24, 0.004);
    ctx.stroke();

    // Iconic Heart silhouette
    ctx.save();
    ctx.translate(0.065, 0.008);
    ctx.scale(heartPulse, heartPulse);
    rctx.drawGlowSprite(ctx, 0, 0, 0.032, 0.032, 'heart_glow_rose', 255, 59, 92, 0.45);
    ctx.fillStyle = '#ff3b5c';
    ctx.beginPath();
    ctx.moveTo(0, 0.014);
    ctx.bezierCurveTo(-0.018, 0.002, -0.02, -0.014, -0.006, -0.014);
    ctx.bezierCurveTo(0, -0.014, 0, -0.006, 0, -0.006);
    ctx.bezierCurveTo(0, -0.006, 0, -0.014, 0.006, -0.014);
    ctx.bezierCurveTo(0.02, -0.014, 0.018, 0.002, 0, 0.014);
    ctx.fill();
    ctx.restore();

    // Spiral-valve stomach behind heart
    ctx.save();
    ctx.fillStyle = `rgba(74, 222, 128, ${0.18 + ep.stomachFill * 0.62})`;
    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 1.6 * px;
    ctx.beginPath();
    ctx.ellipse(-0.045, 0.012, 0.048, 0.024, -0.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.restore(); // end X-Ray stack
  }

  // Hover highlight halo for Lorenzini / Electric Organs
  if (hoveredFeature === 'electric_ray_organs' && xa <= 0.05) {
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.72)';
    ctx.lineWidth = 2.0 * px;
    ctx.beginPath();
    ctx.ellipse(0.14, -0.035 - archLift * 0.55, 0.095, 0.042, -0.14, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore(); // end ray local transform

  // 6. Explosive Ambush Sand Plume when sand cloak breaks in Ch 3 (replay-safe radial silt clouds)
  if (ep.sandBurst > 0.02) {
    ctx.save();
    const burstPuffs = computeBurstPlumePuffs(rx + 0.06 * L, floorY - 4, 0, ep.sandBurst * 1.5, 18, L * 0.34, 1.8, L * 0.055);
    for (const p of burstPuffs) {
      ctx.fillStyle = `rgba(216, 182, 124, ${(0.42 * p.alpha).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.radius * 1.35, p.radius * 0.78, p.rotation, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const sp of RAY_SAND_PARTICLES) {
      const r = L * (0.14 + sp.dist * 0.36 * ep.sandBurst);
      const sx = rx + 0.08 * L + Math.cos(sp.angle) * r;
      const sy = floorY - Math.abs(Math.sin(sp.angle)) * r * 0.55;
      ctx.fillStyle = `rgba(228, 198, 144, ${(1 - ep.sandBurst * 0.55) * 0.75})`;
      ctx.beginPath();
      ctx.arc(sx, sy, sp.size * (1 + ep.sandBurst * 0.55), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Ch 4 Wing-shimmer sand dusting as the ray settles back under its sand cloak
  if (ep.chapter === 3 && ep.sandCloak > 0.08 && ep.sandCloak < 0.94) {
    const dustPower = Math.sin(ep.sandCloak * Math.PI);
    const dustPuffs = computeTurbulentPlumePuffs(
      (st) => {
        const side = Math.sin(st * 11) > 0 ? 1 : -1;
        return {
          x: rx + side * 0.22 * L,
          y: floorY - 4,
          vx: -side * 24,
          vy: -14,
          baseRadius: L * 0.026,
          intensity: dustPower * 0.72,
        };
      },
      time,
      12,
      L * 0.09,
      1.35
    );
    ctx.save();
    for (const p of dustPuffs) {
      ctx.fillStyle = `rgba(214, 178, 120, ${(0.36 * p.alpha).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.radius * 1.2, p.radius * 0.72, p.rotation, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 7. 200-Volt Seawater Dipole Field (Ventral − → Dorsal +) & Crackling Arcs
  if (ep.dipoleAlpha > 0.02 || hoveredFeature === 'electric_ray_dipole') {
    const da = Math.max(ep.dipoleAlpha, hoveredFeature === 'electric_ray_dipole' ? 0.55 : 0);
    ctx.save();
    const dipX = rx + 0.14 * L;
    const dipY = ry - 0.015 * L;
    const loopCount = 4;
    for (let i = 1; i <= loopCount; i++) {
      const rxLoop = L * (0.12 + i * 0.085);
      const ryLoop = L * (0.08 + i * 0.068);
      ctx.strokeStyle =
        i % 2 === 0
          ? `rgba(253, 224, 71, ${da * (0.85 - i * 0.14)})`
          : `rgba(56, 232, 255, ${da * (0.85 - i * 0.14)})`;
      ctx.lineWidth = (2.4 - i * 0.35);
      ctx.setLineDash([7, 5]);
      ctx.lineDashOffset = -time * 42 * (i % 2 === 0 ? 1 : -1);
      ctx.beginPath();
      ctx.ellipse(dipX, dipY, rxLoop, ryLoop, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Crackling lightning arcs toward the stunned mullet
    if (ep.dipoleAlpha > 0.25) {
      ctx.strokeStyle = `rgba(254, 249, 195, ${ep.dipoleAlpha * 0.92})`;
      ctx.lineWidth = 2.0;
      for (let b = 0; b < 3; b++) {
        ctx.beginPath();
        ctx.moveTo(dipX + (b - 1) * 14, dipY - 8);
        const midX = (dipX + layout.mulletX) * 0.5 + Math.sin(time * 37 + b * 2.1) * 14;
        const midY = (dipY + layout.mulletY) * 0.5 + Math.cos(time * 43 + b * 1.7) * 12;
        ctx.lineTo(midX, midY);
        ctx.lineTo(layout.mulletX, layout.mulletY);
        ctx.stroke();
      }
    }

    // Polarity signs (+ dorsal / - ventral)
    ctx.font = '800 12px Outfit, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = `rgba(253, 224, 71, ${da})`;
    ctx.fillText('+', dipX, dipY - L * 0.14);
    ctx.fillStyle = `rgba(56, 232, 255, ${da})`;
    ctx.fillText('−', dipX, dipY + L * 0.15);
    ctx.restore();
  }
  endHeroInspect(ctx, rayInspect);

  // 8. Red Mullet Prey (Mullus barbatus) — swims, 200 Hz tetanic stun-twitch, physical mouth-suction swallow in Ch 4
  if (ep.mulletSwallowed < 0.96) {
    ctx.save();
    const mouthX = rx + 0.22 * L;
    const mouthY = ry + 0.045 * L;
    const swallowPull = ep.mulletSwallowed * ep.mulletSwallowed;
    const drawMx = layout.mulletX + (mouthX - layout.mulletX) * swallowPull;
    const drawMy = layout.mulletY + (mouthY - layout.mulletY) * swallowPull;
    const isShocked = ep.mulletStunned > 0.25 && ep.voltageV > 30;
    const stunJitterX = isShocked ? Math.sin(time * 92) * 3.2 : 0;
    const stunJitterY = isShocked ? Math.cos(time * 84) * 2.4 : 0;

    // Visible mouth-suction inflow streamlines pulling the stunned mullet under the ray's disc in Ch 4
    if (ep.mulletSwallowed > 0.04 && ep.mulletSwallowed < 0.9) {
      const sucA = Math.sin(ep.mulletSwallowed * Math.PI) * 0.55;
      ctx.strokeStyle = `rgba(186, 240, 255, ${sucA.toFixed(3)})`;
      ctx.lineWidth = 1.4;
      ctx.setLineDash([5, 4]);
      ctx.lineDashOffset = time * 36;
      for (const dy of [-8, 0, 8]) {
        ctx.beginPath();
        ctx.moveTo(drawMx, drawMy + dy);
        ctx.quadraticCurveTo((drawMx + mouthX) * 0.5, (drawMy + mouthY) * 0.5 + dy * 0.4, mouthX, mouthY);
        ctx.stroke();
      }
      ctx.setLineDash([]);
    }

    ctx.globalAlpha = Math.max(0, 1 - swallowPull * 0.96);
    ctx.translate(drawMx + stunJitterX, drawMy + stunJitterY);
    ctx.rotate(ep.mulletStunned * 0.26 + (isShocked ? Math.sin(time * 110) * 0.08 : 0));
    const swallowScale = 1 - swallowPull * 0.48;
    const mScale = L * 0.135 * swallowScale;
    const mTail = isShocked
      ? Math.sin(time * 95) * 0.14
      : Math.sin(time * 7.5) * 0.22 * (1 - ep.mulletStunned * 0.85);

    // Coral-crimson dorsal / silver-rose flank body (facing left toward ray)
    ctx.fillStyle = '#e11d48';
    ctx.beginPath();
    ctx.ellipse(0, 0, mScale, mScale * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fda4af';
    ctx.beginPath();
    ctx.ellipse(0, mScale * 0.08, mScale * 0.88, mScale * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Golden lateral stripe
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-mScale * 0.68, -mScale * 0.02);
    ctx.lineTo(mScale * 0.65, -mScale * 0.02);
    ctx.stroke();

    // Forked caudal tail
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.moveTo(mScale * 0.86, 0);
    ctx.lineTo(mScale * 1.24, -mScale * 0.3 + mTail * mScale);
    ctx.lineTo(mScale * 1.1, mTail * mScale * 0.4);
    ctx.lineTo(mScale * 1.24, mScale * 0.3 + mTail * mScale);
    ctx.closePath();
    ctx.fill();

    // Twin sand-sifting chin barbels
    const barbelWag = Math.sin(time * 9) * 3 * (1 - ep.mulletStunned);
    ctx.strokeStyle = '#fef3c7';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-mScale * 0.82, mScale * 0.18);
    ctx.quadraticCurveTo(-mScale * 0.92, mScale * 0.42 + barbelWag, -mScale * 0.78, mScale * 0.52 + barbelWag);
    ctx.stroke();

    // Eye (X-ed/wide when stunned)
    ctx.fillStyle = ep.mulletStunned > 0.5 ? '#fde047' : '#0f172a';
    ctx.beginPath();
    ctx.arc(-mScale * 0.56, -mScale * 0.08, mScale * 0.095, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 9. Ch 4 Mediterranean Rainbow Wrasse Cameo (Coris julis — 2.5D countershaded anatomy)
  if (ep.wrasseActive) {
    ctx.save();
    const wx = w * ep.wrasseX;
    const wy = h * ep.wrasseY;
    const wL = L * 0.24;
    const wag = Math.sin(time * 6.0) * 0.14;
    ctx.translate(wx, wy);
    ctx.scale(ep.wrasseDir < 0 ? 1 : -1, 1);

    // Translucent dorsal & anal fins
    ctx.fillStyle = 'rgba(56, 189, 248, 0.55)';
    ctx.beginPath();
    ctx.moveTo(-wL * 0.18, -wL * 0.13);
    ctx.quadraticCurveTo(wL * 0.08, -wL * 0.23, wL * 0.34, -wL * 0.09);
    ctx.lineTo(wL * 0.3, -wL * 0.06);
    ctx.lineTo(-wL * 0.18, -wL * 0.09);
    ctx.closePath();
    ctx.fill();

    // Articulated flexing caudal fin
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(wL * 0.44, 0);
    ctx.quadraticCurveTo(wL * 0.56, -wL * 0.09 + wag * wL * 0.5, wL * 0.68, -wL * 0.14 + wag * wL);
    ctx.quadraticCurveTo(wL * 0.61, wag * wL * 0.6, wL * 0.68, wL * 0.14 + wag * wL);
    ctx.quadraticCurveTo(wL * 0.56, wL * 0.09 + wag * wL * 0.5, wL * 0.44, 0);
    ctx.closePath();
    ctx.fill();

    // Countershaded fusiform wrasse body (teal-blue dorsum -> turquoise flank -> silver belly)
    const wrasseGrad = rctx.getCachedGradient('ep_electricRay_wrasseGrad', () => {
      const g = ctx.createLinearGradient(0, -0.16, 0, 0.16);
      g.addColorStop(0, '#0c4a6e');
      g.addColorStop(0.45, '#0ea5e9');
      g.addColorStop(0.75, '#7dd3fc');
      g.addColorStop(1, '#e0f2fe');
      return g;
    });
    ctx.save();
    ctx.scale(wL, wL);
    ctx.fillStyle = wrasseGrad;
    ctx.beginPath();
    ctx.moveTo(-0.52, 0.01);
    ctx.quadraticCurveTo(-0.34, -0.15, 0.0, -0.16);
    ctx.quadraticCurveTo(0.28, -0.14, 0.48, -0.03);
    ctx.lineTo(0.48, 0.03);
    ctx.quadraticCurveTo(0.28, 0.14, 0.0, 0.15);
    ctx.quadraticCurveTo(-0.34, 0.14, -0.52, 0.01);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Signature zigzag bright orange lateral band + dark opercular spot
    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = Math.max(2.2, wL * 0.055);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-wL * 0.34, -wL * 0.01);
    ctx.lineTo(-wL * 0.16, wL * 0.03);
    ctx.lineTo(wL * 0.02, -wL * 0.03);
    ctx.lineTo(wL * 0.2, wL * 0.02);
    ctx.lineTo(wL * 0.36, -wL * 0.01);
    ctx.stroke();

    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    ctx.beginPath();
    ctx.ellipse(-wL * 0.2, 0.01 * wL, wL * 0.05, wL * 0.032, 0, 0, Math.PI * 2);
    ctx.fill();

    // Pectoral fin
    ctx.fillStyle = 'rgba(224, 242, 254, 0.55)';
    ctx.beginPath();
    ctx.ellipse(-wL * 0.12, wL * 0.08, wL * 0.09, wL * 0.038, 0.45, 0, Math.PI * 2);
    ctx.fill();

    // Eye with iris ring and specular highlight
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(-wL * 0.33, -wL * 0.03, wL * 0.044, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#020617';
    ctx.beginPath();
    ctx.arc(-wL * 0.33, -wL * 0.03, wL * 0.028, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-wL * 0.34, -wL * 0.038, wL * 0.011, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore(); // end camera zoom wrapper
  drawEpisodeWaterColumn25d(ctx, rctx, {
    width: w,
    height: h,
    time,
    pass: 'fg',
    preset: 'reefMacro',
    xrayAlpha: xa,
  });

  // Layer 5: Upright Museum-Diagram Organ Pills (Tier 4 card passed as a rect exclusion)
  if (xa > 0.08) {
    const cosP = Math.cos(ep.pitchRad);
    const sinP = Math.sin(ep.pitchRad);
    const toScreen = (lx: number, ly: number) => ({
      x: rx + (lx * cosP - ly * sinP) * L,
      y: ry + (lx * sinP + ly * cosP) * L,
    });
    const lorWorld = toScreen(0.33, -0.01);
    const orgWorld = toScreen(0.14, -0.035 - archLift * 0.55);
    const brainWorld = toScreen(0.215, -0.02 - archLift * 0.48);
    const heartWorld = toScreen(0.065, 0.008);
    const stomWorld = toScreen(-0.045, 0.012);

    const pills: XrayOrganPillInput[] = [
      {
        organ: lorWorld,
        slot: { x: lorWorld.x + 56, y: lorWorld.y - 68 },
        color: '#38e8ff',
        text: `Lorenzini • ${ep.preyBioMicroV.toFixed(1)} µV`,
      },
      {
        organ: orgWorld,
        slot: { x: orgWorld.x - 16, y: orgWorld.y - 102 },
        color: '#fde047',
        text:
          ep.voltageV > 40
            ? `Electric Organs • ${Math.round(ep.voltageV)} V`
            : `Electric Organs • ${Math.round(ep.chargePct)}%`,
      },
      {
        organ: brainWorld,
        slot: { x: brainWorld.x + 62, y: brainWorld.y - 116 },
        color: '#f472b6',
        text: 'Brain • Fatty Insulated',
      },
      {
        organ: heartWorld,
        slot: { x: heartWorld.x - 68, y: heartWorld.y - 66 },
        color: '#ff5c7c',
        text: `♥ ${Math.round(ep.bpm)} bpm • 5 Gill Arches`,
      },
      {
        organ: stomWorld,
        slot: { x: stomWorld.x - 84, y: stomWorld.y + 52 },
        color: '#4ade80',
        text: `Stomach • ${Math.round(ep.stomachFill * 100)}%`,
      },
    ];
    drawXrayOrganPills(ctx, rctx, pills, w, h, xa, { exclusions: [sideCardRect(ep, w, h)], onHero: true });
  }

  // Subtle radial vignette during 25x Slow-Mo Instant Replay
  if (ep.replayActive && ep.bulletBlend > 0.02) {
    ctx.save();
    const vg = ctx.createRadialGradient(
      w * 0.46,
      h * 0.56,
      Math.min(w, h) * 0.24,
      w * 0.46,
      h * 0.56,
      Math.max(w, h) * 0.72
    );
    vg.addColorStop(0, 'rgba(3, 14, 28, 0)');
    vg.addColorStop(1, `rgba(2, 10, 22, ${0.38 * ep.bulletBlend})`);
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  // Translucent cyan Rewind flash during Beat 3b
  if (ep.rewindFlash > 0.01) {
    ctx.fillStyle = `rgba(214, 244, 255, ${ep.rewindFlash * 0.24})`;
    ctx.fillRect(0, 0, w, h);
  }

  // Top-center Documentary Replay Pill (high-speed-replay-spec.md + canvas-callouts-spec.md)
  const replayCenterX = Math.min(w * 0.48, w - 180 - 140);
  if (ep.chapter === 2 && ep.ch3Beat === 'rewind') {
    drawReplayPill(ctx, rctx, '↺  REWINDING 200 V STRIKE…', replayCenterX, w, h, {
      ...REWIND_PILL_STYLE,
      hud: hudBelowSideCard(rctx.hudLayout, ep, w, h),
      minW: 210,
    });
  } else if (ep.replayActive) {
    drawReplayPill(ctx, rctx, `↺  SLOW-MO REPLAY • 25× SLOWER  (${ep.strikeMs.toFixed(0)} ms)`, replayCenterX, w, h, {
      ...SLOW_MO_PILL_STYLE,
      hud: hudBelowSideCard(rctx.hudLayout, ep, w, h),
      minW: 280,
      stroke: 'rgba(253, 224, 71, 0.88)',
      pulseDot: { color: 'rgb(253, 224, 71)', phase: time * 5.2 },
    });
  }

  // Tier 3 Transient Kinetic Story-Beat Badges (stacked cleanly at y >= 138 under replay pill)
  if (ep.chapter === 2 && ep.ch3Beat === 'real_speed' && storyT >= 48.75 && storyT < 51.45) {
    drawCuttlefishKineticBadge(
      ctx,
      rctx,
      replayCenterX,
      realSpeedBadgeY(hudBelowSideCard(rctx.hudLayout, ep, w, h)),
      '1.0× REAL SPEED • 200 V AMBUSH!',
      '#38e8ff',
      w,
      h
    );
  } else if (ep.replayActive && ep.voltageV > 100) {
    drawCuttlefishKineticBadge(
      ctx,
      rctx,
      replayCenterX,
      replayBadgeY(hudBelowSideCard(rctx.hudLayout, ep, w, h), w, h),
      '200 V • 200 Hz TETANIC VOLLEY',
      '#fde047',
      w,
      h
    );
  } else if (ep.replayActive && ep.nerveWave > 0.2 && ep.strikeU < 0.25) {
    drawCuttlefishKineticBadge(
      ctx,
      rctx,
      replayCenterX,
      replayBadgeY(hudBelowSideCard(rctx.hudLayout, ep, w, h), w, h),
      'SYNC ELECTRIC LOBE COMMAND',
      '#f472b6',
      w,
      h
    );
  } else if (ep.lorenziniGlow > 0.65 && storyT >= 11 && storyT < 22) {
    drawCuttlefishKineticBadge(
      ctx,
      rctx,
      layout.mulletX,
      layout.mulletY - 58,
      '15 µV PREY HEARTBEAT LOCKED',
      '#38e8ff',
      w,
      h
    );
  }

  // Tier 4 Persistent Right-Edge Bioelectric Oscilloscope Card
  drawSideCard(ctx, rctx, ep, xa, w, h, () => drawElectricRayTelemetryCard(ctx, rctx, ep, time, w, h));
}
