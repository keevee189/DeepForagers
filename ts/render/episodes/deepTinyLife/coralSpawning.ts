import { drawSideCard, sideCardRect } from "../../sideCards.js";
import {
  EpisodeRenderContext,
  beginHeroInspect,
  endHeroInspect,
  drawXrayOrganPills,
} from "../../episodesShared.js";
import {
  computeCoralSpawningActorScreenCoords,
  coralSpawningCardRect,
} from "../../../episodes.js";
import { drawEpisodeWaterColumn25d } from "../../depth25d.js";
import { isLandscapePhone, type HudRect } from "../../hudLayout.js";
import {
  computeBodyRepulsionOffset,
  type RepulsorActor,
} from "../../../episodePhysics.js";
import type {
  EpisodeFeatureId,
  CoralSpawningState,
} from "../../../types.js";
import { drawOctopusEnvLabel, drawOctopusBadge } from "./shared.js";

// ============================================================================
// Episode 23: Great Barrier Reef Mass Coral Spawning — "The Inverted Lunar Snowstorm"
// ============================================================================

let coralBundleSprite: HTMLCanvasElement | null = null;

function getCoralBundleSprite(): HTMLCanvasElement | null {
  if (coralBundleSprite) return coralBundleSprite;
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 24;
  c.height = 24;
  const g = c.getContext('2d');
  if (!g) return null;
  const grad = g.createRadialGradient(12, 12, 1, 12, 12, 11);
  grad.addColorStop(0, 'rgba(255, 232, 163, 0.96)');
  grad.addColorStop(0.45, 'rgba(251, 113, 133, 0.85)');
  grad.addColorStop(1, 'rgba(251, 113, 133, 0)');
  g.fillStyle = grad;
  g.beginPath();
  g.arc(12, 12, 11, 0, Math.PI * 2);
  g.fill();
  coralBundleSprite = c;
  return coralBundleSprite;
}


function drawCoralSpawningCard(
  ctx: CanvasRenderingContext2D,
  _rctx: EpisodeRenderContext,
  ep: CoralSpawningState,
  w: number,
  h: number
): void {
  const rect = coralSpawningCardRect(w, h);
  const mob = w < 700 || isLandscapePhone(w, h);
  ctx.save();
  ctx.fillStyle = 'rgba(4, 13, 33, 0.78)';
  ctx.strokeStyle = 'rgba(251, 113, 133, 0.48)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 10);
  ctx.fill();
  ctx.stroke();

  const pad = mob ? 8 : 11;
  ctx.fillStyle = '#fda4af';
  ctx.font = `700 ${mob ? 9 : 10}px Nunito, system-ui, sans-serif`;
  ctx.fillText('LUNAR & SPAWN', rect.x + pad, rect.y + (mob ? 17 : 20));

  const row = (y: number, k: string, v: string, color: string) => {
    ctx.fillStyle = 'rgba(203, 213, 225, 0.75)';
    ctx.font = `600 ${mob ? 9 : 10}px Nunito, system-ui, sans-serif`;
    ctx.fillText(k, rect.x + pad, y);
    ctx.fillStyle = color;
    ctx.font = `700 ${mob ? 11 : 12.5}px Nunito, system-ui, sans-serif`;
    ctx.fillText(v, rect.x + pad, y + (mob ? 13 : 15));
  };
  const dy = mob ? 28 : 32;
  row(rect.y + (mob ? 34 : 40), 'Spring water', '~27°C', '#fbbf24');
  row(rect.y + (mob ? 34 : 40) + dy, 'Ascent speed', '~0.5 cm/s', '#ffd166');
  row(rect.y + (mob ? 34 : 40) + dy * 2, 'Lunar window', 'Nights 1–6', '#7dd3fc');

  ctx.fillStyle = 'rgba(226, 232, 240, 0.86)';
  ctx.font = `600 ${mob ? 8.5 : 9.5}px Nunito, system-ui, sans-serif`;
  ctx.fillText(ep.phaseLabel, rect.x + pad, rect.y + rect.h - (mob ? 8 : 10), rect.w - pad * 2);
  ctx.restore();
}


export function drawCoralSpawningEpisode(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: CoralSpawningState,
  w: number,
  h: number,
  time: number,
  xrayAlpha: number,
  hoveredFeature: EpisodeFeatureId | null
): void {
  const xa = Math.max(0, Math.min(1, xrayAlpha));
  const skinAlpha = 1 - 0.74 * xa;
  ep.sceneHeightPx = Math.max(320, h);
  const L = computeCoralSpawningActorScreenCoords(ep, w, h);
  const card = sideCardRect(ep, w, h);
  const exclusions: HudRect[] = [card];
  const labelRects: HudRect[] = [];

  // 1. Night sky + ocean water depth gradient (consistent top-right moonlight)
  const skyGrad = ctx.createLinearGradient(0, 0, 0, L.waterlineY);
  skyGrad.addColorStop(0, '#020617');
  skyGrad.addColorStop(1, '#081838');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, L.waterlineY);

  // Stars
  ctx.fillStyle = 'rgba(219, 234, 254, 0.55)';
  for (let i = 0; i < 18; i++) {
    const sx = ((i * 197 + 41) % 97) / 100 * w;
    const sy = ((i * 83 + 17) % 80) / 100 * (L.waterlineY - 12);
    const twinkle = 0.4 + 0.6 * Math.sin(time * 1.4 + i);
    ctx.globalAlpha = twinkle * 0.65;
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;

  // Full moon & glow
  const moonR = L.mob ? 18 : 26;
  const moonHalo = ctx.createRadialGradient(L.moonX, L.moonY, moonR * 0.4, L.moonX, L.moonY, moonR * 3.8);
  moonHalo.addColorStop(0, `rgba(147, 197, 253, ${0.38 * ep.moonGlow})`);
  moonHalo.addColorStop(1, 'rgba(147, 197, 253, 0)');
  ctx.fillStyle = moonHalo;
  ctx.beginPath();
  ctx.arc(L.moonX, L.moonY, moonR * 3.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#dbeafe';
  ctx.beginPath();
  ctx.arc(L.moonX, L.moonY, moonR, 0, Math.PI * 2);
  ctx.fill();

  // Ocean water column
  const waterGrad = ctx.createLinearGradient(0, L.waterlineY, 0, h);
  waterGrad.addColorStop(0, '#0c2d5e');
  waterGrad.addColorStop(0.55, '#071b3d');
  waterGrad.addColorStop(1, '#040d21');
  ctx.fillStyle = waterGrad;
  ctx.fillRect(0, L.waterlineY, w, h - L.waterlineY);

  drawEpisodeWaterColumn25d(ctx, rctx, {
    width: w,
    height: h,
    time,
    pass: 'bg',
    preset: 'twilight',
    xrayAlpha: xa,
    surfaceY: L.waterlineY,
  });

  // Diagonal 475 nm blue moonlight shafts
  ctx.save();
  ctx.globalAlpha = 0.08 + 0.14 * ep.moonGlow;
  for (let i = 0; i < 4; i++) {
    const sx = L.moonX - i * (L.mob ? 65 : 115);
    const shaft = ctx.createLinearGradient(sx, L.waterlineY, sx - 120, h * 0.85);
    shaft.addColorStop(0, 'rgba(56, 189, 248, 0.55)');
    shaft.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = shaft;
    ctx.beginPath();
    ctx.moveTo(sx - 18, L.waterlineY);
    ctx.lineTo(sx + 26, L.waterlineY);
    ctx.lineTo(sx - 95, h * 0.88);
    ctx.lineTo(sx - 175, h * 0.88);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Calm waterline reflection band
  ctx.save();
  ctx.strokeStyle = 'rgba(191, 219, 254, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x <= w; x += 18) {
    const wy = L.waterlineY + Math.sin(x * 0.03 + time * 1.6) * 2.2;
    if (x === 0) ctx.moveTo(x, wy);
    else ctx.lineTo(x, wy);
  }
  ctx.stroke();
  ctx.restore();

  // 2. Tier C background reef silhouettes (hazed)
  ctx.save();
  ctx.fillStyle = 'rgba(12, 31, 68, 0.42)';
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, L.colonyY + 28);
  ctx.quadraticCurveTo(w * 0.18, L.colonyY - 26, w * 0.34, L.colonyY + 18);
  ctx.quadraticCurveTo(w * 0.58, L.colonyY - 12, w * 0.78, L.colonyY + 24);
  ctx.lineTo(w, L.colonyY + 10);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 3. Tier B neighboring coral mounds & coralline algae settlement patch
  ctx.save();
  ctx.fillStyle = `rgba(38, 17, 53, ${0.85 * skinAlpha})`;
  ctx.beginPath();
  ctx.ellipse(L.colonyX - L.colonyRx * 1.05, L.colonyY + 24, L.colonyRx * 0.45, 34, 0, Math.PI, 0);
  ctx.fill();
  // Coralline algae rock on right flank (Ch 4 settlement)
  ctx.fillStyle = '#3b1c47';
  ctx.beginPath();
  ctx.ellipse(L.basalPlateX, L.basalPlateY + 8, 42, 16, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = 'rgba(244, 114, 182, 0.55)';
  ctx.beginPath();
  ctx.ellipse(L.basalPlateX, L.basalPlateY + 2, 26, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 4. Tier A Hero Acropora staghorn colony + zoomed polyp inside inspect transform
  const inspect = beginHeroInspect(ctx, rctx);
  const branches: readonly { dx: number; dy: number; tipX: number; tipY: number; w: number }[] = [
    { dx: -0.62, dy: 0.1, tipX: -0.82, tipY: -0.58, w: 15 },
    { dx: -0.28, dy: 0.06, tipX: -0.44, tipY: -0.84, w: 17 },
    { dx: 0.0, dy: 0.04, tipX: 0.14, tipY: -0.86, w: 19 },
    { dx: 0.32, dy: 0.08, tipX: 0.52, tipY: -0.72, w: 16 },
    { dx: 0.58, dy: 0.14, tipX: 0.78, tipY: -0.46, w: 14 },
  ];

  // Natural countershaded coral branches (fading in X-Ray)
  ctx.save();
  for (let i = 0; i < branches.length; i++) {
    const b = branches[i]!;
    const x0 = L.colonyX + b.dx * L.colonyRx;
    const y0 = L.colonyY + b.dy * L.colonyRy;
    const x1 = L.colonyX + b.tipX * L.colonyRx;
    const y1 = L.colonyY + b.tipY * L.colonyRy;
    ctx.lineCap = 'round';
    ctx.strokeStyle = `rgba(104, 34, 72, ${skinAlpha})`;
    ctx.lineWidth = b.w;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo((x0 + x1) * 0.5, (y0 + y1) * 0.5 + 14, x1, y1);
    ctx.stroke();

    // Moonlit top-right rim light
    ctx.strokeStyle = `rgba(251, 113, 133, ${0.42 * skinAlpha})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x0 + 3, y0 - 2);
    ctx.quadraticCurveTo((x0 + x1) * 0.5 + 3, (y0 + y1) * 0.5 + 11, x1 + 3, y1 - 2);
    ctx.stroke();

    // Translucent cyan glass shell rim in X-Ray
    if (xa > 0.02) {
      ctx.strokeStyle = `rgba(138, 232, 255, ${0.78 * xa})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo((x0 + x1) * 0.5, (y0 + y1) * 0.5 + 14, x1, y1);
      ctx.stroke();

      // Layer 3: Axial branch canal (dashed aragonite skeleton)
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = `rgba(226, 244, 255, ${0.55 * xa})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo((x0 + x1) * 0.5, (y0 + y1) * 0.5 + 14, x1, y1);
      ctx.stroke();
      ctx.restore();
    }

    // Small colony polyps along tips + rhythmic mouth contraction pulse on bundle detachment
    const sway = Math.sin(time * 1.4 + i * 1.1) * 2.5 * ep.polypExtend;
    const contract = ep.spawnSnow > 0.05 ? Math.max(0, Math.sin(time * 3.8 + i * 1.3)) * 0.26 * ep.spawnSnow : 0;
    ctx.fillStyle = `rgba(253, 164, 175, ${0.65 * skinAlpha})`;
    ctx.beginPath();
    ctx.arc(x1 + sway, y1, 4.5 * (1 - contract), 0, Math.PI * 2);
    ctx.fill();
    if (ep.bundleSet > 0.05) {
      ctx.fillStyle = `rgba(255, 209, 102, ${0.9 * ep.bundleSet})`;
      ctx.beginPath();
      ctx.arc(x1 + sway, y1 - 4 - contract * 4, 3.8 * ep.bundleSet, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Hero close-up Polyp at (L.polypX, L.polypY)
  const px = L.polypX;
  const py = L.polypY;
  const heroContract = ep.spawnSnow > 0.05 ? Math.max(0, Math.sin(time * 3.8)) * 0.22 * ep.spawnSnow : 0;
  const cupR = (L.mob ? 13 : 17) * (1 - heroContract * 0.45);

  // Tentacles (continuous state.time-driven sway + detachment contraction recoil)
  for (let t = 0; t < 8; t++) {
    const ang = -Math.PI + (t / 7) * Math.PI;
    const len = (10 + 11 * ep.polypExtend) * (1 - heroContract * 0.5) * (L.mob ? 0.85 : 1);
    const sw = Math.sin(time * 1.82 + t * 0.8) * 3.5;
    const tx = px + Math.cos(ang) * (cupR * 0.7) + sw;
    const ty = py + Math.sin(ang) * len - 6;
    ctx.strokeStyle = `rgba(${Math.round(253 + (138 - 253) * xa)}, ${Math.round(164 + (232 - 164) * xa)}, ${Math.round(175 + (255 - 175) * xa)}, ${0.85 - 0.1 * xa})`;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(px + Math.cos(ang) * (cupR * 0.45), py - 4);
    ctx.quadraticCurveTo(px + Math.cos(ang) * (cupR * 0.65), ty + 4, tx, ty);
    ctx.stroke();
  }

  // Natural polyp cup body
  ctx.fillStyle = `rgba(131, 24, 67, ${0.9 * skinAlpha})`;
  ctx.beginPath();
  ctx.ellipse(px, py + 6, cupR, cupR * 0.85, 0, 0, Math.PI * 2);
  ctx.fill();

  // X-Ray Layers 3 & 4 inside Hero Polyp
  if (xa > 0.02) {
    // Aragonite corallite cup & septa
    ctx.strokeStyle = `rgba(226, 244, 255, ${0.72 * xa})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(px, py + 6, cupR, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();

    // Gastrovascular cavity (#4ade80)
    ctx.fillStyle = `rgba(74, 222, 128, ${0.55 * xa})`;
    ctx.beginPath();
    ctx.ellipse(px, py + 6, cupR * 0.52, cupR * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cryptochrome blue-light sensor ring (#38bdf8)
    const pulse = 0.65 + 0.35 * Math.sin(time * 3.2);
    ctx.strokeStyle = `rgba(56, 189, 248, ${(0.55 + 0.4 * pulse) * ep.moonGlow * xa})`;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(px, py - 2, cupR * 0.72, 5.5, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Setting bundle at polyp mouth (Ch 2)
  if (ep.bundleSet > 0.05) {
    ctx.fillStyle = `rgba(251, 113, 133, ${0.92 * ep.bundleSet})`;
    ctx.beginPath();
    ctx.arc(px, py - 6, 7.5 * ep.bundleSet, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(255, 209, 102, ${0.92 * ep.bundleSet})`;
    ctx.beginPath();
    ctx.arc(px - 2, py - 8, 3.2 * ep.bundleSet, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  endHeroInspect(ctx, inspect);

  // Precompute darting nocturnal reef cardinalfish positions & repulsion envelopes once per frame (zero per-bundle allocs)
  const posMod = (v: number, m: number): number => ((v % m) + m) % m;
  const coralFishList =
    ep.fishSweep > 0.03
      ? [
          { x: L.fishX, y: L.fishY, sc: 1.0, dir: 1 },
          { x: posMod(L.fishX + w * 0.34, w), y: L.fishY - 46 + Math.sin(time * 2.4) * 8, sc: 0.82, dir: -1 },
          { x: posMod(L.fishX + w * 0.68, w), y: L.fishY + 38 + Math.cos(time * 2.1) * 7, sc: 0.78, dir: 1 },
        ]
      : [];
  const coralFishRepulsors: RepulsorActor[] = coralFishList.map((cf, idx) => ({
    x: cf.x,
    y: cf.y,
    rx: idx === 0 ? 38 : 32,
    ry: idx === 0 ? 22 : 18,
    strength: idx === 0 ? 22 : 18,
  }));

  // 5. Tier B Inverted Snowstorm (cached glow sprite for > 20 rising bundles!)
  const sprite = getCoralBundleSprite();
  if (ep.spawnSnow > 0.03) {
    const count = 48;
    const spanH = Math.max(80, L.colonyY - L.waterlineY);
    for (let i = 0; i < count; i++) {
      const seedX = ((i * 73 + 19) % 100) / 100;
      const bx = L.colonyX - L.colonyRx * 0.95 + seedX * (L.colonyRx * 1.9) + Math.sin(time * 0.9 + i) * 7;
      const cycle = ((i * 0.137 + time * 0.14) % 1);
      const by = L.colonyY - 12 - cycle * spanH;
      // Shallow-water oscillatory wave-surge sway + scatter eddies around darting reef fish
      const waveSurge = Math.sin(time * 1.35 + by * 0.015) * 14;
      let bxW = bx + waveSurge;
      let byW = by;
      if (coralFishRepulsors.length > 0) {
        const rep = computeBodyRepulsionOffset(bxW, byW, coralFishRepulsors, 1.0);
        bxW += rep.dx;
        byW += rep.dy;
      }
      const sz = 10 + (i % 3) * 4;
      ctx.globalAlpha = ep.spawnSnow * (0.55 + 0.45 * Math.sin(i + time * 2));
      if (sprite) {
        ctx.drawImage(sprite, bxW - sz / 2, byW - sz / 2, sz, sz);
      } else {
        ctx.fillStyle = '#fb7185';
        ctx.beginPath();
        ctx.arc(bxW, byW, sz * 0.28, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  // Featured inspectable bundle (clickable target `coral_egg_bundle`)
  if (ep.bundleSet > 0.1 || ep.spawnSnow > 0.1) {
    const bAlpha = Math.max(ep.bundleSet, ep.spawnSnow);
    ctx.save();
    ctx.globalAlpha = bAlpha;
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.arc(L.bundleX, L.bundleY, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(L.bundleX - 2.2, L.bundleY - 2.5, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 3 Darting Nocturnal Reef Cardinalfish snapping at rising bundles (Ch 3, Tier B shading)
  if (coralFishList.length > 0) {
    const fishGrad = rctx.getCachedGradient('ep_deepTinyLife_3041_fishGrad', () => {
      const g = ctx.createLinearGradient(0, -9, 0, 9);
      g.addColorStop(0, '#334155');
      g.addColorStop(0.55, '#64748b');
      g.addColorStop(1, '#94a3b8');
      return g;
    });
    for (const cf of coralFishList) {
      ctx.save();
      ctx.globalAlpha = ep.fishSweep;
      ctx.translate(cf.x, cf.y);
      ctx.scale(cf.dir * cf.sc, cf.sc);
      ctx.fillStyle = fishGrad;
      ctx.beginPath();
      ctx.ellipse(0, 0, 20, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.65)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.moveTo(18, 0);
      ctx.lineTo(28, -7);
      ctx.lineTo(28, 7);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.arc(-11, -2, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // 6. Chapter 4 Surface Pink Slick & Settling Planula Larva
  if (ep.surfaceSlick > 0.03) {
    ctx.save();
    const sg = ctx.createRadialGradient(L.slickX, L.slickY, 10, L.slickX, L.slickY, L.colonyRx * 1.1);
    sg.addColorStop(0, `rgba(251, 113, 133, ${0.55 * ep.surfaceSlick})`);
    sg.addColorStop(0.6, `rgba(253, 164, 175, ${0.28 * ep.surfaceSlick})`);
    sg.addColorStop(1, 'rgba(251, 113, 133, 0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.ellipse(L.slickX, L.slickY, L.colonyRx * 1.1, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  if (ep.planulaSettle > 0.03) {
    ctx.save();
    // Planula body (smoothly crossfades with X-Ray)
    ctx.fillStyle = `rgba(${Math.round(253 + (74 - 253) * xa)}, ${Math.round(164 + (222 - 164) * xa)}, ${Math.round(175 + (128 - 175) * xa)}, ${0.9 - 0.08 * xa})`;
    ctx.beginPath();
    ctx.ellipse(L.planulaX, L.planulaY, 9, 5, Math.PI * 0.45, 0, Math.PI * 2);
    ctx.fill();
    // Ciliated rim
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.8)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([2, 3]);
    ctx.beginPath();
    ctx.ellipse(L.planulaX, L.planulaY, 12, 8, Math.PI * 0.45, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    // Basal plate + primary polyp bud in X-Ray / late Ch 4
    if (ep.newPolypBud > 0.05) {
      ctx.fillStyle = `rgba(${Math.round(251 + (226 - 251) * xa)}, ${Math.round(113 + (244 - 113) * xa)}, ${Math.round(133 + (255 - 133) * xa)}, 0.92)`;
      ctx.beginPath();
      ctx.roundRect(L.basalPlateX - 10, L.basalPlateY - 4, 20, 6, 3);
      ctx.fill();
    }
    ctx.restore();
  }

  // Hover rings for the 4 clickable targets
  const drawHoverRing = (px: number, py: number, rad: number, color: string) => {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.arc(px, py, rad, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  };
  if (hoveredFeature === 'coral_polyp_colony') {
    const rInspect = beginHeroInspect(ctx, rctx, false);
    drawHoverRing(L.colonyX, L.colonyY - L.colonyRy * 0.35, Math.max(48, L.colonyRx * 0.68), '#fb7185');
    endHeroInspect(ctx, rInspect);
  }
  if (hoveredFeature === 'coral_cryptochrome') {
    const rInspect = beginHeroInspect(ctx, rctx, false);
    drawHoverRing(L.polypX, L.polypY, 26, '#38bdf8');
    endHeroInspect(ctx, rInspect);
  }
  if (hoveredFeature === 'coral_egg_bundle') {
    drawHoverRing(L.bundleX, L.bundleY, 22, '#ffd166');
  }
  if (hoveredFeature === 'coral_planula' && ep.planulaSettle > 0.05) {
    drawHoverRing(L.planulaX, L.planulaY, 22, '#4ade80');
  }

  // Tier 2 environmental callouts (DESIGN.md §9)
  if (ep.chapter === 0) {
    labelRects.push(
      drawOctopusEnvLabel(
        ctx,
        rctx,
        L.moonX - 130,
        L.waterlineY + 46,
        { x: L.moonX - 65, y: L.waterlineY + 74 },
        'Moonlight: 475 nm Blue',
        '#7dd3fc',
        w,
        h,
        exclusions
      )
    );
  } else if (ep.chapter === 1) {
    labelRects.push(
      drawOctopusEnvLabel(
        ctx,
        rctx,
        L.polypX - 95,
        L.polypY - 46,
        { x: L.polypX, y: L.polypY - 8 },
        'Setting: Polyp Mouth',
        '#fda4af',
        w,
        h,
        exclusions
      )
    );
  } else if (ep.chapter === 2) {
    labelRects.push(
      drawOctopusEnvLabel(
        ctx,
        rctx,
        L.bundleX - 90,
        L.bundleY - 36,
        { x: L.bundleX, y: L.bundleY },
        'F_buoy > F_grav (~0.5 cm/s)',
        '#ffd166',
        w,
        h,
        exclusions
      )
    );
  } else if (ep.chapter === 3 && ep.surfaceSlick > 0.15) {
    labelRects.push(
      drawOctopusEnvLabel(
        ctx,
        rctx,
        L.slickX - 60,
        L.slickY + 34,
        { x: L.slickX, y: L.slickY + 4 },
        'Surface Slick • Cross-Mix',
        '#fda4af',
        w,
        h,
        exclusions
      )
    );
  }

  // Tier 3 story-beat badges (≤ 5 words, < 3.5 s) + Ch 4 time-lapse pill
  const badgeEx = [...exclusions, ...labelRects];
  const badges: (HudRect | null)[] = [
    drawOctopusBadge(ctx, rctx, L.polypX, L.polypY - 64, 'LUNAR CUE', '#38bdf8', ep.lunarCueBadgeAlpha, w, h, badgeEx),
    drawOctopusBadge(ctx, rctx, L.polypX, L.polypY - 64, 'BUNDLES SET', '#fb7185', ep.bundlesSetBadgeAlpha, w, h, badgeEx),
    drawOctopusBadge(ctx, rctx, L.colonyX, L.waterlineY + 58, 'UPWARD SNOW!', '#ffd166', ep.upwardSnowBadgeAlpha, w, h, badgeEx),
    drawOctopusBadge(ctx, rctx, L.basalPlateX - 24, L.basalPlateY - 56, 'NEW REEF', '#4ade80', ep.newReefBadgeAlpha, w, h, badgeEx),
    drawOctopusBadge(ctx, rctx, w * 0.45, 0, '⏩ Time-lapse: days', '#cbd5e1', ep.timeLapseAlpha, w, h, badgeEx),
  ];
  for (const b of badges) if (b) labelRects.push(b);
  for (const r of labelRects) rctx.recordXrayPillRect?.(r);

  drawEpisodeWaterColumn25d(ctx, rctx, {
    width: w,
    height: h,
    time,
    pass: 'fg',
    preset: 'twilight',
    xrayAlpha: xa,
    surfaceY: L.waterlineY,
  });

  // Tier 4 Lunar & Spawn card
  drawSideCard(ctx, rctx, ep, xa, w, h, () => drawCoralSpawningCard(ctx, rctx, ep, w, h));

  // Layer 5: Upright museum pills (DESIGN.md §8) via drawXrayOrganPills
  if (xa > 0.04) {
    const heroF = ['coral_polyp_colony', 'coral_cryptochrome'] as const;
    const pills: { organ: { x: number; y: number }; slot: { x: number; y: number }; text: string; color: string }[] = [
      { organ: { x: L.polypX, y: L.polypY - 2 }, slot: { x: L.polypX - 135, y: L.polypY - 68 }, text: 'Cryptochrome Sensor', color: '#38bdf8' },
      { organ: { x: L.bundleX - 2, y: L.bundleY - 2 }, slot: { x: L.bundleX - 140, y: L.bundleY + 14 }, text: 'Lipid Buoyancy ↑', color: '#ffd166' },
      { organ: { x: L.bundleX + 2, y: L.bundleY + 2 }, slot: { x: L.bundleX + 112, y: L.bundleY + 8 }, text: 'Egg–Sperm Bundle', color: '#fb7185' },
      { organ: { x: L.polypX, y: L.polypY + 12 }, slot: { x: L.polypX - 120, y: L.polypY + 46 }, text: 'Aragonite Cup', color: '#e2f4ff' },
    ];
    const onHeroFlags: (readonly EpisodeFeatureId[] | null)[] = [heroF, null, null, heroF];
    if (ep.chapter === 3 && ep.planulaSettle > 0.15) {
      pills.push({
        organ: { x: L.planulaX, y: L.planulaY },
        slot: { x: L.planulaX + 125, y: L.planulaY + 14 },
        text: 'Planula Larva',
        color: '#4ade80',
      });
      onHeroFlags.push(null);
    }
    drawXrayOrganPills(ctx, rctx, pills, w, h, xa, {
      exclusions: [...exclusions, ...labelRects],
      onHero: onHeroFlags,
    });
  }
}
