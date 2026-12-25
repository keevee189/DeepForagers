import { drawSideCard, hudBelowSideCard, sideCardRect } from "../../sideCards.js";
import {
  EpisodeRenderContext,
  beginHeroInspect,
  endHeroInspect,
  drawDottedCalloutLeader,
  drawXrayOrganPills,
  drawIconicXrayHeart,
  drawCuttlefishKineticBadge,
  type XrayOrganPillInput,
} from "../../episodesShared.js";
import {
  computeDolphinMudRingActorScreenCoords,
  dolphinHuntCardRect,
  evaluateDolphinSnap,
  getEpisodeStoryTime,
} from "../../../episodes.js";
import { drawEpisodeWaterColumn25d } from "../../depth25d.js";
import {
  computeBodyRepulsionOffset,
  computeFluidBendImpulse,
  computeSplashCrown,
  computeTurbulentPlumePuffs,
  computeWakeTrailPoints,
  computeWaterlineSplashPacket,
  type FluidImpulseSource,
  type RepulsorActor,
  type WaterlineCrossEvent,
} from "../../../episodePhysics.js";
import type {
  DolphinMudRingState,
  EpisodeFeatureId,
} from "../../../types.js";

// ============================================================================
// Episode 24: Bottlenose Dolphin — "The Mud-Ring Net"
// ============================================================================

function drawBottlenoseDolphinActor(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  angle: number,
  facing: 1 | -1,
  time: number,
  flukePhase: number,
  jawOpen: number,
  stomachFill: number,
  xa: number,
  isHero: boolean,
  hovered: boolean,
  outPills?: XrayOrganPillInput[]
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(facing * scale, scale);

  const skinAlpha = 1 - 0.74 * xa;
  const flukeY = Math.sin(flukePhase) * 9;
  const gape = Math.max(0, Math.min(1, jawOpen));

  // Far pectoral flipper (Tier A/B depth separation)
  ctx.save();
  ctx.globalAlpha = skinAlpha * 0.85;
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.moveTo(14, 10);
  ctx.quadraticCurveTo(4, 24, -4, 26);
  ctx.quadraticCurveTo(-2, 16, 6, 10);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Main body silhouette (countershaded slate-gray back -> lighter flank -> cream-white belly)
  ctx.save();
  ctx.globalAlpha = skinAlpha;
  const bodyGrad = ctx.createLinearGradient(0, -24, 0, 22);
  bodyGrad.addColorStop(0, '#3b4958');
  bodyGrad.addColorStop(0.55, '#6b7c8d');
  bodyGrad.addColorStop(1, '#eef2f6');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(64, 1); // rostrum tip
  ctx.quadraticCurveTo(48, -4, 38, -11); // melon forehead
  ctx.quadraticCurveTo(18, -22, -4, -18); // dorsal arch
  // Falcate dorsal fin
  ctx.quadraticCurveTo(-12, -38, -20, -35);
  ctx.quadraticCurveTo(-14, -22, -16, -15);
  ctx.quadraticCurveTo(-46, -10, -72, -3 + flukeY * 0.45);
  // Tail flukes
  ctx.quadraticCurveTo(-88, -15 + flukeY, -96, -18 + flukeY);
  ctx.quadraticCurveTo(-86, -3 + flukeY * 0.6, -84, flukeY * 0.4);
  ctx.quadraticCurveTo(-88, 6 + flukeY * 0.6, -94, 17 + flukeY);
  ctx.quadraticCurveTo(-84, 12 + flukeY, -70, 3 + flukeY * 0.45);
  // Ventral belly
  ctx.quadraticCurveTo(-36, 13, 0, 16);
  ctx.quadraticCurveTo(28, 16, 40, 8);
  ctx.lineTo(62, 5 + gape * 12); // lower jaw tip
  ctx.quadraticCurveTo(44, 4 + gape * 4, 38, 3);
  ctx.lineTo(64, 1);
  ctx.closePath();
  ctx.fill();

  // Upper-flank sunlit highlight
  ctx.strokeStyle = 'rgba(224, 242, 254, 0.36)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(36, -10);
  ctx.quadraticCurveTo(10, -18, -26, -12);
  ctx.stroke();

  // Eye + specular glint
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(36, -2, 2.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(36.7, -2.7, 0.9, 0, Math.PI * 2);
  ctx.fill();

  // Conical teeth when mouth is open
  if (gape > 0.08) {
    ctx.fillStyle = '#f8fafc';
    for (let i = 0; i < 6; i++) {
      const tx = 43 + i * 3.1;
      ctx.beginPath();
      ctx.moveTo(tx, 2.5);
      ctx.lineTo(tx + 1.2, 5.2);
      ctx.lineTo(tx + 2.4, 2.5);
      ctx.fill();
    }
  }
  ctx.restore();

  // Near pectoral flipper
  ctx.save();
  ctx.globalAlpha = skinAlpha;
  ctx.fillStyle = '#475569';
  ctx.beginPath();
  ctx.moveTo(10, 10);
  ctx.quadraticCurveTo(-2, 26, -11, 29);
  ctx.quadraticCurveTo(-8, 16, 2, 10);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  if (hovered) {
    ctx.save();
    ctx.strokeStyle = 'rgba(56, 232, 255, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(-6, 0, 76, 24, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 5-Layer Radiographic X-Ray (when xa > 0.02)
  if (xa > 0.02) {
    ctx.save();
    ctx.globalAlpha = xa;

    // Layer 1 & 2: Translucent cyan-glass hull fill + cyan radiographic rim
    ctx.fillStyle = 'rgba(86, 148, 178, 0.24)';
    ctx.strokeStyle = 'rgba(138, 232, 255, 0.78)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(64, 1);
    ctx.quadraticCurveTo(48, -4, 38, -11);
    ctx.quadraticCurveTo(18, -22, -4, -18);
    ctx.quadraticCurveTo(-46, -10, -72, -3 + flukeY * 0.45);
    ctx.quadraticCurveTo(-36, 13, 0, 16);
    ctx.quadraticCurveTo(28, 16, 40, 8);
    ctx.lineTo(62, 5 + gape * 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Layer 3: Articulated cetacean skeleton (skull, rostrum, flexing spine, ribs, flipper)
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.82)';
    ctx.lineWidth = 1.5;
    // Cranium & rostrum
    ctx.beginPath();
    ctx.ellipse(34, -3, 12, 8, 0, 0, Math.PI * 2);
    ctx.moveTo(45, -1);
    ctx.lineTo(62, 1);
    ctx.moveTo(41, 4);
    ctx.lineTo(60, 5 + gape * 10);
    ctx.stroke();

    // Segmented vertebral column
    ctx.beginPath();
    for (let i = 0; i <= 14; i++) {
      const vx = 22 - i * 6.5;
      const vy = -4 + Math.sin(i * 0.28) * 1.5 + (i / 14) * flukeY * 0.42;
      if (i === 0) ctx.moveTo(vx, vy);
      else ctx.lineTo(vx, vy);
    }
    ctx.stroke();

    // Thoracic ribcage
    ctx.lineWidth = 1.1;
    for (let r = 0; r < 6; r++) {
      const rx = 18 - r * 5.2;
      ctx.beginPath();
      ctx.moveTo(rx, -4);
      ctx.quadraticCurveTo(rx - 2, 6, rx + 2, 11);
      ctx.stroke();
    }

    // Pentadactyl flipper bones
    ctx.beginPath();
    ctx.moveTo(7, 11);
    ctx.lineTo(-1, 20);
    ctx.lineTo(-7, 25);
    ctx.moveTo(-1, 20);
    ctx.lineTo(-4, 26);
    ctx.stroke();

    // Layer 4: Canonical Organs
    // Blowhole Nasal Plug (#a78bfa)
    ctx.fillStyle = '#a78bfa';
    ctx.beginPath();
    ctx.ellipse(31, -13, 3.6, 2.2, -0.2, 0, Math.PI * 2);
    ctx.fill();

    // Fatty Melon acoustic lens (#fbbf24)
    ctx.fillStyle = 'rgba(251, 191, 36, 0.85)';
    ctx.beginPath();
    ctx.ellipse(42, -5.5, 6.8, 4.2, 0.15, 0, Math.PI * 2);
    ctx.fill();

    // Mandibular Jaw Fats + Thin Pan Bone (#38bdf8)
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(35, 3.5);
    ctx.lineTo(54, 4.5 + gape * 7);
    ctx.stroke();

    // Lungs (#ff9ab6)
    ctx.fillStyle = 'rgba(255, 154, 182, 0.72)';
    ctx.beginPath();
    ctx.ellipse(6, -1.5, 12, 6.2, 0.08, 0, Math.PI * 2);
    ctx.fill();

    // Dorsal aorta (#f43f5e) + Iconic Heart (#ff3b5c)
    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(14, 3);
    ctx.lineTo(-22, -2);
    ctx.stroke();
    drawIconicXrayHeart(ctx, 13, 4.5, 0.28, time, 68);

    // Stomach (#4ade80) filling with caught mullet
    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 1.4;
    ctx.fillStyle = `rgba(74, 222, 128, ${0.22 + stomachFill * 0.58})`;
    ctx.beginPath();
    ctx.ellipse(-9, 5, 7.5, 4.5, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Record CSS screen-space pill anchors for Hero Ring-Maker Dolphin (never ctx.getTransform() which bakes DPR + 2x inspect)
    if (isHero && outPills) {
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);
      const pt = (lx: number, ly: number) => {
        const sx = lx * facing * scale;
        const sy = ly * scale;
        return {
          x: x + sx * cosA - sy * sinA,
          y: y + sx * sinA + sy * cosA,
        };
      };
      const pMelon = pt(42, -5.5);
      const pJaw = pt(45, 4.5 + gape * 5);
      const pPlug = pt(31, -13);
      const pHeart = pt(13, 4.5);
      const pLungs = pt(4, -2);
      outPills.push(
        { organ: pMelon, slot: { x: pMelon.x + 70, y: pMelon.y - 34 }, text: 'Melon • sound lens', color: '#fbbf24' },
        { organ: pJaw, slot: { x: pJaw.x + 70, y: pJaw.y + 30 }, text: 'Pan Bone + Jaw Fats', color: '#38bdf8' },
        { organ: pPlug, slot: { x: pPlug.x - 70, y: pPlug.y - 42 }, text: 'Blowhole Nasal Plug', color: '#a78bfa' },
        { organ: pHeart, slot: { x: pHeart.x - 70, y: pHeart.y + 34 }, text: 'Heart • steady', color: '#ff3b5c' },
        { organ: pLungs, slot: { x: pLungs.x - 70, y: pLungs.y - 12 }, text: 'Lungs • rapid breath', color: '#ff9ab6' }
      );
    }

    ctx.restore();
  }

  ctx.restore();
}

export function drawDolphinMudRingEpisode(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: DolphinMudRingState,
  w: number,
  h: number,
  time: number,
  xrayAlpha: number,
  hoveredFeature: EpisodeFeatureId | null
): void {
  ep.sceneHeightPx = Math.max(320, h);
  const layout = computeDolphinMudRingActorScreenCoords(ep, w, h);
  const short = h <= 500;
  const { k, waterlineY, seafloorY, ringX, ringY, ringRx, ringRy } = layout;
  const xa = Math.max(0, Math.min(1, xrayAlpha));
  const snap = evaluateDolphinSnap(ep.strikeU);

  // 1. Florida Bay Sky & Sunlit Turquoise Shallows
  const skyGrad = ctx.createLinearGradient(0, 0, 0, waterlineY);
  skyGrad.addColorStop(0, '#2f7fb8');
  skyGrad.addColorStop(0.65, '#8cc4e2');
  skyGrad.addColorStop(1, '#d3e8ea');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, waterlineY);

  const waterGrad = ctx.createLinearGradient(0, waterlineY, 0, h);
  waterGrad.addColorStop(0, '#25a9c4');
  waterGrad.addColorStop(0.42, '#0f86a6');
  waterGrad.addColorStop(1, '#0c5f7d');
  ctx.fillStyle = waterGrad;
  ctx.fillRect(0, waterlineY, w, h - waterlineY);

  drawEpisodeWaterColumn25d(ctx, rctx, {
    width: w,
    height: h,
    time,
    pass: 'bg',
    preset: 'turbidShallow',
    xrayAlpha: xa,
    surfaceY: waterlineY,
  });

  // Tier C distant mangrove / mud bank haze
  ctx.fillStyle = 'rgba(22, 105, 126, 0.32)';
  ctx.beginPath();
  ctx.ellipse(w * 0.22, waterlineY - 4, 90, 12, 0, Math.PI, Math.PI * 2);
  ctx.ellipse(w * 0.78, waterlineY - 3, 110, 10, 0, Math.PI, Math.PI * 2);
  ctx.fill();

  // Volumetric sunlit shafts (consistent top-left sun)
  ctx.save();
  for (let i = 0; i < 4; i++) {
    const sx = w * (0.14 + i * 0.22) + Math.sin(time * 0.4 + i) * 12;
    const shaft = ctx.createLinearGradient(sx, waterlineY, sx + 55, seafloorY);
    shaft.addColorStop(0, 'rgba(224, 247, 250, 0.18)');
    shaft.addColorStop(1, 'rgba(224, 247, 250, 0.0)');
    ctx.fillStyle = shaft;
    ctx.beginPath();
    ctx.moveTo(sx, waterlineY);
    ctx.lineTo(sx + 48, waterlineY);
    ctx.lineTo(sx + 108, seafloorY);
    ctx.lineTo(sx + 38, seafloorY);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Pale carbonate mud seafloor + swaying turtle-grass patches
  const floorGrad = ctx.createLinearGradient(0, seafloorY - 12, 0, h);
  floorGrad.addColorStop(0, '#ecdcb8');
  floorGrad.addColorStop(0.45, '#dbc698');
  floorGrad.addColorStop(1, '#b0935f');
  ctx.fillStyle = floorGrad;
  ctx.beginPath();
  ctx.moveTo(0, seafloorY);
  ctx.quadraticCurveTo(w * 0.5, seafloorY - 10, w, seafloorY + 4);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  // Turtle grass blades bent dynamically by ring-maker dolphin & expanding silt wave
  const dScale = (layout.mob ? 0.82 : 1.05) * k;
  const heroPitch = ep.ringSpin > 0.2 ? 0.14 : -0.05;
  const flukeTailX = layout.heroX - Math.cos(heroPitch) * 68 * dScale;
  const flukeTailY = layout.heroY - Math.sin(heroPitch) * 68 * dScale;
  const grassImpulses: FluidImpulseSource[] = [
    {
      x: layout.heroX,
      y: layout.heroY,
      vx: Math.cos(time * 0.9) * (32 + ep.ringSpin * 65),
      radius: 135 * dScale,
      strength: 0.42 + ep.ringSpin * 0.45,
    },
    {
      x: flukeTailX,
      y: flukeTailY,
      vx: -Math.cos(time * 0.9) * (24 + ep.ringSpin * 55),
      radius: 110 * dScale,
      strength: 0.35 + ep.ringSpin * 0.4,
    },
  ];
  if (ep.siltWall > 0.08) {
    grassImpulses.push({
      x: ringX,
      y: seafloorY,
      radius: ringRx * 1.45,
      strength: 0.28 * ep.siltWall,
    });
  }

  ctx.strokeStyle = '#5b8c5a';
  ctx.lineWidth = 2.2;
  for (let i = 0; i < 24; i++) {
    const gx = w * (0.04 + (i * 0.92) / 23);
    if (Math.abs(gx - ringX) < ringRx * 0.55) continue;
    const baseSway = Math.sin(time * 1.6 + i * 0.7) * 5;
    const imp = computeFluidBendImpulse(gx, grassImpulses, time, seafloorY);
    const bendOffset = imp.bendRad * 22 + imp.flutter * 3.5;
    const bladeH = (26 + (i % 3) * 4) * k;
    ctx.beginPath();
    ctx.moveTo(gx, seafloorY + 4);
    ctx.quadraticCurveTo(
      gx + baseSway + bendOffset * 0.55,
      seafloorY - bladeH * 0.52,
      gx + baseSway * 1.4 + bendOffset,
      seafloorY - bladeH + Math.abs(bendOffset) * 0.18
    );
    ctx.stroke();
  }

  // Waterline splash events (synced deterministically to Ch 3 strikeU for 1x / rewind / slow-mo parity)
  const splashEvents: WaterlineCrossEvent[] = [];
  const splashClock = ep.chapter === 2 && ep.ch3Beat !== 'none' ? ep.strikeU * 1.4 : time;
  if (ep.chapter === 2 && ep.ch3Beat !== 'none') {
    splashEvents.push(
      { x: ringX + ringRx * 0.16, tCross: 0.14 * 1.4, strength: 0.95, radius: 44 * k, direction: 'up' },
      { x: layout.catcherX - 22, tCross: 0.78 * 1.4, strength: 1.4, radius: 58 * k, direction: 'down' }
    );
  } else if (ep.siltWall > 0.45 && ep.chapter <= 2) {
    // Periodic startled mullet skims breaking the surface inside the shrinking ring
    const cycle = Math.floor(time / 2.2);
    for (let k = 0; k < 2; k++) {
      const c = cycle - k;
      if (c < 0) continue;
      const lx = ringX + Math.sin(c * 2.7) * ringRx * 0.45;
      splashEvents.push({ x: lx, tCross: c * 2.2 + 0.4, strength: 0.52, radius: 30 * k, direction: 'up' });
    }
  }

  // Waterline reflection band deformed by computeWaterlineSplashPacket
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.78)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  for (let sx = 0; sx <= w; sx += 12) {
    const pkt = computeWaterlineSplashPacket(sx, splashEvents, splashClock);
    const wy = waterlineY + Math.sin(time * 2.1 + sx * 0.025) * 2.2 + pkt.waveDy;
    if (sx === 0) ctx.moveTo(sx, wy);
    else ctx.lineTo(sx, wy);
  }
  ctx.stroke();

  // 2. Carbonate Silt Curtain (multi-layered turbulent silt puffs spawned directly behind ring-maker's flukes)
  if (ep.siltWall > 0.03) {
    ctx.save();
    const wallH = (seafloorY - waterlineY) * Math.min(1, ep.siltWall * 1.15);
    const ringAngularVel = 0.55 + ep.ringSpin * 0.95;

    // Turbulent fluke-shed puffs orbiting behind the ring-maker
    const flukePuffs = computeTurbulentPlumePuffs(
      (spawnT) => {
        const a = spawnT * ringAngularVel;
        const fx = ringX + Math.cos(a) * ringRx;
        const fy = seafloorY - 8 + Math.sin(a) * (ringRy * 0.28);
        return {
          x: fx,
          y: fy,
          vx: -Math.sin(a) * 14,
          vy: -wallH * 0.34,
          baseRadius: (14 + ep.siltWall * 10) * k,
          intensity: ep.siltWall,
        };
      },
      time,
      26,
      16,
      2.8
    );

    for (const p of flukePuffs) {
      const pyClamped = Math.max(waterlineY + 12, p.y);
      ctx.save();
      ctx.translate(p.x, pyClamped);
      ctx.rotate(p.rotation);
      ctx.fillStyle = `rgba(243, 235, 217, ${(0.38 * p.alpha).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.radius * 1.35, Math.max(12, p.radius * 0.88), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(217, 199, 163, ${(0.25 * p.alpha).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(p.radius * 0.22, p.radius * 0.14, p.radius * 0.95, Math.max(9, p.radius * 0.62), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Immediate swirling wake trail directly behind the hero's flukes
    const flukeWake = computeWakeTrailPoints(
      (st) => {
        const dt = time - st;
        const ang = dt * (1.2 + ep.ringSpin * 1.5);
        return {
          x: flukeTailX - Math.cos(heroPitch) * dt * 52 - Math.sin(ang) * 8,
          y: Math.min(seafloorY - 4, flukeTailY + Math.sin(ang * 2.4) * 6 + dt * 6),
          radius: (7 + ep.siltWall * 8) * k,
          intensity: Math.min(1, 0.35 + ep.ringSpin * 0.65),
        };
      },
      time,
      8,
      0.11
    );
    for (const pt of flukeWake) {
      ctx.fillStyle = `rgba(246, 239, 224, ${(0.36 * pt.alpha).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    if (hoveredFeature === 'dolphin_mud_curtain') {
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(layout.siltX, layout.siltY, 64 * k, 44 * k, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 3. Schooling Mullet (frantic schooling inside shrinking ring + body repulsion from dolphins)
  const mulletRepulsors: RepulsorActor[] = [
    { x: layout.heroX, y: layout.heroY, rx: 78 * dScale, ry: 32 * dScale, angle: heroPitch, strength: 36 },
    { x: layout.catcherX, y: layout.catcherY, rx: 64 * dScale, ry: 28 * dScale, angle: -0.3, strength: 32 },
  ];
  const panicBoost = 1 + ep.siltWall * 2.1;
  const tighten = 1 - ep.siltWall * 0.32;
  for (let i = 0; i < 10; i++) {
    const f1 = (1.4 + (i % 3) * 0.35) * panicBoost;
    const f2 = (1.9 + (i % 4) * 0.28) * panicBoost;
    const ph1 = time * f1 + i * 1.37;
    const ph2 = time * f2 + i * 0.93;
    const baseMx = ringX + Math.sin(ph1) * (ringRx * 0.42 * tighten);
    const baseMy = ringY + Math.cos(ph2) * (ringRy * 0.36 * tighten);
    const rep = computeBodyRepulsionOffset(baseMx, baseMy, mulletRepulsors, 1.0);
    const mx = baseMx + rep.dx;
    const my = Math.max(waterlineY + 10, Math.min(seafloorY - 10, baseMy + rep.dy));
    const vx = Math.cos(ph1) * f1 * ringRx * 0.42 * tighten + rep.dx * 2.2;
    const vy = -Math.sin(ph2) * f2 * ringRy * 0.36 * tighten + rep.dy * 2.2;
    const heading = Math.atan2(vy, vx);
    const tailWag = Math.sin(time * (14 + ep.siltWall * 18) + i * 2.1) * 2.4;

    ctx.save();
    ctx.translate(mx, my);
    ctx.scale(k, k);
    ctx.rotate(heading);
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.ellipse(0, 0, 10, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
    // Tail fin
    ctx.beginPath();
    ctx.moveTo(-9, 0);
    ctx.lineTo(-14, -3 + tailWag);
    ctx.lineTo(-14, 3 + tailWag);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.ellipse(0, -1.3, 9, 1.5, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Featured Leaping Mullet
  ctx.save();
  ctx.translate(layout.mulletX, layout.mulletY);
  ctx.scale(k, k);
  ctx.rotate(ep.chapter === 2 && ep.ch3Beat !== 'none' ? snap.mulletPitchRad : -0.06);
  // Beat A motion-blur streak during 1.0x Real Speed
  if (ep.ch3Beat === 'real_speed' && ep.strikeU > 0.05 && ep.strikeU < 0.92) {
    ctx.fillStyle = 'rgba(248, 250, 252, 0.35)';
    ctx.beginPath();
    ctx.ellipse(-20, 4, 24, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.ellipse(0, 0, 14, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.ellipse(0, -1.8, 13, 2, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  ctx.arc(7, -1, 1.3, 0, Math.PI * 2);
  ctx.fill();
  if (hoveredFeature === 'dolphin_leaping_mullet') {
    ctx.strokeStyle = 'rgba(56, 232, 255, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  // 4. Perimeter Catcher Podmates (2 supporting background catchers + 1 featured foreground catcher = 4-dolphin pod)
  const flukePhase = time * (2.6 + ep.ringSpin * 2.4);
  const storyT = getEpisodeStoryTime(ep);
  const replayBlend = Math.max(
    0,
    Math.min(
      1,
      Math.min(Math.max(0, (storyT - 80) / 2), 1) *
        (1 - Math.min(Math.max(0, (storyT - 113.5) / 4.5), 1))
    )
  );

  // Two supporting perimeter catchers (Tier B depth layering)
  ctx.save();
  ctx.globalAlpha = 0.82;
  drawBottlenoseDolphinActor(
    ctx,
    ringX + ringRx * 0.25,
    waterlineY + (seafloorY - waterlineY) * 0.24,
    (layout.mob ? 0.56 : 0.68) * k,
    -0.08,
    -1,
    time,
    flukePhase + 2.1,
    ep.catcherReady * 0.35,
    0,
    xa * 0.25,
    false,
    false
  );
  drawBottlenoseDolphinActor(
    ctx,
    ringX - ringRx * 0.18,
    waterlineY + (seafloorY - waterlineY) * 0.20,
    (layout.mob ? 0.52 : 0.64) * k,
    -0.05,
    1,
    time,
    flukePhase + 4.0,
    ep.catcherReady * 0.35,
    0,
    xa * 0.25,
    false,
    false
  );
  ctx.restore();

  const catcherJaw = (ep.catcherReady * 0.45) * (1 - replayBlend) + snap.jawOpen * replayBlend;
  const catcherPitch = -0.18 * (1 - replayBlend) + -0.52 * replayBlend;
  drawBottlenoseDolphinActor(
    ctx,
    layout.catcherX,
    layout.catcherY,
    (layout.mob ? 0.74 : 0.92) * k,
    catcherPitch,
    -1,
    time,
    flukePhase + 1.2,
    catcherJaw,
    ep.stomachFill,
    xa * 0.45,
    false,
    hoveredFeature === 'dolphin_catcher'
  );

  // Waterline splash crowns, expanding rings & ballistic droplets on every mullet leap & jaw snap
  for (const ev of splashEvents) {
    const crown = computeSplashCrown(ev, waterlineY, splashClock, 10);
    if (!crown.active) continue;
    ctx.save();
    if (crown.ringAlpha > 0.02) {
      ctx.strokeStyle = `rgba(240, 249, 255, ${crown.ringAlpha.toFixed(3)})`;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(ev.x, waterlineY + 1, crown.ringRadiusX, crown.ringRadiusY, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (crown.crownAlpha > 0.02 && crown.crownHeight > 1) {
      ctx.fillStyle = `rgba(248, 250, 252, ${(crown.crownAlpha * 0.72).toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(ev.x - crown.crownWidth * 0.5, waterlineY);
      ctx.quadraticCurveTo(ev.x - crown.crownWidth * 0.25, waterlineY - crown.crownHeight, ev.x, waterlineY - crown.crownHeight * 0.58);
      ctx.quadraticCurveTo(ev.x + crown.crownWidth * 0.25, waterlineY - crown.crownHeight, ev.x + crown.crownWidth * 0.5, waterlineY);
      ctx.closePath();
      ctx.fill();
    }
    for (const d of crown.droplets) {
      ctx.fillStyle = `rgba(248, 250, 252, ${d.alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 5. Tier A Hero Ring-Maker Dolphin (inside 2x Inspect Zoom block)
  const pillInputs: XrayOrganPillInput[] = [];
  const inspectPushed = beginHeroInspect(ctx, rctx, true, ['dolphin_ring_maker']);
  drawBottlenoseDolphinActor(
    ctx,
    layout.heroX,
    layout.heroY,
    dScale,
    heroPitch,
    1,
    time,
    flukePhase,
    0.05,
    ep.stomachFill,
    xa,
    true,
    hoveredFeature === 'dolphin_ring_maker',
    pillInputs
  );
  endHeroInspect(ctx, inspectPushed);

  // Beat C Slow-Mo subtle edge vignette
  if (ep.ch3Beat === 'slow_mo' && ep.slowMoBlend > 0.04) {
    ctx.save();
    const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.34, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
    vig.addColorStop(0, 'rgba(6, 20, 38, 0)');
    vig.addColorStop(1, `rgba(6, 20, 38, ${0.36 * ep.slowMoBlend})`);
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  // Rewind cyan flash in Beat B
  if (ep.rewindFlash > 0.02) {
    ctx.save();
    ctx.fillStyle = `rgba(56, 232, 255, ${0.14 * ep.rewindFlash})`;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  drawEpisodeWaterColumn25d(ctx, rctx, {
    width: w,
    height: h,
    time,
    pass: 'fg',
    preset: 'turbidShallow',
    xrayAlpha: xa,
    surfaceY: waterlineY,
  });

  // Tier 1 X-Ray Organ Pills (exclude HUD card + top-center spotlight/replay band so mobile/desktop never collide)
  const cardRect = sideCardRect(ep, w, h);
  const topBadgeBand = { x: Math.round(w * 0.5 - 140), y: 96, w: 280, h: 72 };
  if (xa > 0.08 && pillInputs.length > 0) {
    drawXrayOrganPills(ctx, rctx, pillInputs, w, h, xa, {
      onHero: true,
      exclusions: [cardRect, topBadgeBand],
    });
  }

  // Tier 2 Environmental Callouts (700 10.5px Nunito, hidden when X-Ray pills are active on mobile to prevent overlap)
  const drawTier2Pill = (lx: number, ly: number, text: string, color: string, alpha: number) => {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = '700 10.5px Nunito, sans-serif';
    const bw = Math.ceil(ctx.measureText(text).width) + 18;
    ctx.fillStyle = 'rgba(4, 12, 28, 0.78)';
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    rctx.roundRect(ctx, lx - bw / 2, ly - 9, bw, 18, 9);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f8fbff';
    ctx.textAlign = 'center';
    ctx.fillText(text, lx, ly + 3.5);
    ctx.restore();
  };

  if (ep.chapter <= 1 && (xa <= 0.25 || (short && !layout.mob))) {
    const sx = ringX - ringRx * 0.45;
    const lx = Math.max(108, sx);
    // Sideways phones: in the sand, because the water there is only as high as the pod.
    const ly = short ? seafloorY + 20 : seafloorY - 24;
    drawDottedCalloutLeader(ctx, lx, short ? ly - 9 : ly + 9, sx, seafloorY - 4, 'rgba(243, 235, 217, 0.72)', '#f3ebd9');
    drawTier2Pill(lx, ly, 'CARBONATE MUD BANK · 0.6 M', '#f3ebd9', 0.92);
  }
  if (ep.chapter === 1 && ep.siltWall > 0.2) {
    const ly = Math.max(waterlineY + 26, layout.siltY - 48);
    drawDottedCalloutLeader(ctx, layout.siltX, ly + 9, layout.siltX, layout.siltY - 16, 'rgba(253, 230, 138, 0.72)', '#fde68a');
    drawTier2Pill(layout.siltX, ly, '~8 M SILT RING', '#fde68a', Math.min(1, ep.siltWall * 1.4));
  }

  // Tier 3 Story-Beat Badges & Ch 3 Replay Header (replay header sits below spotlight badge band so they never overlap)
  // and below the small side card on upright phones, where no spotlight badge band is needed in between.
  const hud = hudBelowSideCard(rctx.hudLayout, ep, w, h);
  const top = hud?.topInset ?? 104;
  const topSafeY = Math.max(top + 20, short ? 0 : 124);
  // Sideways phones: right below the buttons, clear of the leaping mullet.
  const replayHeaderY = short ? topSafeY : Math.max(top + (hud === (rctx.hudLayout ?? null) ? 52 : 20), 156);
  if (ep.ch3Beat === 'real_speed') {
    drawCuttlefishKineticBadge(ctx, rctx, w * 0.5, replayHeaderY, '1.0× REAL SPEED', '#f8fafc', w, h);
  } else if (ep.ch3Beat === 'rewind') {
    drawCuttlefishKineticBadge(ctx, rctx, w * 0.5, replayHeaderY, '↺ REWIND', '#38e8ff', w, h);
  } else if (ep.ch3Beat === 'slow_mo') {
    ctx.save();
    ctx.globalAlpha = 0.5 + 0.5 * ep.slowMoBlend;
    drawCuttlefishKineticBadge(ctx, rctx, w * 0.5, replayHeaderY, '↺ SLOW-MO REPLAY', '#38bdf8', w, h);
    ctx.restore();
  } else if (ep.ringMakerBadgeAlpha > 0.04) {
    ctx.save();
    ctx.globalAlpha = ep.ringMakerBadgeAlpha;
    drawCuttlefishKineticBadge(ctx, rctx, w * 0.5, topSafeY, 'RING-MAKER CIRCLING', '#38bdf8', w, h);
    ctx.restore();
  } else if (ep.catcherReadyBadgeAlpha > 0.04) {
    ctx.save();
    ctx.globalAlpha = ep.catcherReadyBadgeAlpha;
    drawCuttlefishKineticBadge(ctx, rctx, w * 0.5, topSafeY, 'CATCHER JAWS READY', '#fde047', w, h);
    ctx.restore();
  } else if (ep.rareSkillBadgeAlpha > 0.04) {
    ctx.save();
    ctx.globalAlpha = ep.rareSkillBadgeAlpha;
    drawCuttlefishKineticBadge(ctx, rctx, w * 0.5, topSafeY, 'RARE LOCAL SKILL', '#e2f4ff', w, h);
    ctx.restore();
  }

  drawSideCard(ctx, rctx, ep, xa, w, h, () => drawDolphinHuntCard(ctx, rctx, ep, w, h, layout.mob));
}

/** Tier 4 MUD-RING HUNT card. */
function drawDolphinHuntCard(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: DolphinMudRingState,
  w: number,
  h: number,
  mob: boolean
): void {
  const cardRect = dolphinHuntCardRect(w, h);
  ctx.save();
  ctx.fillStyle = 'rgba(10, 26, 46, 0.84)';
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.42)';
  ctx.lineWidth = 1.2;
  rctx.roundRect(ctx, cardRect.x, cardRect.y, cardRect.w, cardRect.h, 10);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#38bdf8';
  ctx.font = '800 9.5px Outfit, sans-serif';
  ctx.fillText('MUD-RING HUNT', cardRect.x + 10, cardRect.y + 18);

  const tRows: [string, string][] = [
    ['Bank Depth', `${ep.depthM.toFixed(1)} m`],
    ['Ring Size', ep.ringStageLabel],
    ['Pod Role', ep.podRoleLabel],
    ['Mullet Caught', `${ep.mulletCaught}`],
  ];
  const rowStep = mob ? 26 : 28;
  let ty = cardRect.y + (mob ? 34 : 38);
  for (const [k, v] of tRows) {
    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 9.5px Nunito, sans-serif';
    ctx.fillText(k, cardRect.x + 10, ty);
    ctx.fillStyle = '#f8fafc';
    ctx.font = mob ? '800 9.5px Nunito, sans-serif' : '800 10px Nunito, sans-serif';
    ctx.fillText(v, cardRect.x + 10, ty + 12);
    ty += rowStep;
  }
  ctx.restore();
}
