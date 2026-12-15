/**
 * @fileoverview Sky, surface waves, fast-ice ceiling, and god-rays layers extracted from `OceanRenderer`.
 */

import { drawIceCeilingCaustics } from './depth25d.js';
import type { LayerDeps } from './layerDeps.js';

/** Renders the polar sky, volumetric aurora curtains, multiplane parallax mountains/icebergs/clouds, and shaded seabirds above `0 m`. */
export function drawSkyAndSurface(
  deps: LayerDeps,
  ctx: CanvasRenderingContext2D,
  width: number,
  surfaceY: number,
  time: number,
  isArctic = false,
  dvmTwilight?: { solarElevationDeg: number; twilightFactor: number; chapter: number },
  isTemperatePacific = false,
  cameraX = 0
): void {
  const skyH = Math.round(Math.max(20, surfaceY));
  const twBucket = dvmTwilight ? Math.round(dvmTwilight.twilightFactor * 20) : -1;
  const skyKey = `${skyH}|${isArctic ? 1 : 0}|${twBucket}|${dvmTwilight?.chapter ?? -1}|${isTemperatePacific ? 1 : 0}`;
  if (!deps.cachedSkyGrad || deps.cachedSkyGradKey !== skyKey) {
    const skyGrad = ctx.createLinearGradient(0, 0, 0, skyH);
    if (dvmTwilight) {
      const tf = dvmTwilight.twilightFactor;
      if (tf >= 0.72) {
        skyGrad.addColorStop(0, '#020512');
        skyGrad.addColorStop(0.5, '#09142c');
        skyGrad.addColorStop(0.85, '#172554');
        skyGrad.addColorStop(1, '#312e81');
      } else if (dvmTwilight.chapter === 3) {
        skyGrad.addColorStop(0, '#0b1938');
        skyGrad.addColorStop(0.45, '#1e3a6d');
        skyGrad.addColorStop(0.8, '#818cf8');
        skyGrad.addColorStop(1, '#fde68a');
      } else {
        skyGrad.addColorStop(0, '#09112b');
        skyGrad.addColorStop(0.45, '#312e81');
        skyGrad.addColorStop(0.8, '#be185d');
        skyGrad.addColorStop(1, '#fb923c');
      }
    } else if (isTemperatePacific) {
      skyGrad.addColorStop(0, '#1e6fb8');
      skyGrad.addColorStop(0.46, '#48b8f0');
      skyGrad.addColorStop(0.82, '#a5e8ff');
      skyGrad.addColorStop(1, '#eefaff');
    } else if (isArctic) {
      skyGrad.addColorStop(0, '#040b1d');
      skyGrad.addColorStop(0.45, '#0c2444');
      skyGrad.addColorStop(0.84, '#1b4e74');
      skyGrad.addColorStop(1, '#58b4cc');
    } else {
      skyGrad.addColorStop(0, '#0c234d');
      skyGrad.addColorStop(0.45, '#2b6cb0');
      skyGrad.addColorStop(0.82, '#8ae1fc');
      skyGrad.addColorStop(1, '#ffd6e0');
    }
    deps.cachedSkyGrad = skyGrad;
    deps.cachedSkyGradKey = skyKey;
  }
  ctx.fillStyle = deps.cachedSkyGrad;
  ctx.fillRect(0, 0, width, Math.max(0, surfaceY + 4));

  const wrapX = (raw: number, span: number, pad = 0): number => (((raw % span) + span) % span) - pad;

  // Twinkling polar stars & crescent moon during DVM twilight/midnight
  if (dvmTwilight && dvmTwilight.twilightFactor > 0.35 && surfaceY > 30) {
    const starAlpha = Math.min(1, (dvmTwilight.twilightFactor - 0.35) / 0.55);
    ctx.save();
    for (let i = 0; i < 48; i++) {
      const sx = wrapX((i * 197.3) % 1000 / 1000 * width - cameraX * 0.02, width);
      const sy = ((i * 83.7) % 1000) / 1000 * Math.max(20, surfaceY - 26);
      const twinkle = 0.5 + 0.5 * Math.sin(time * (1.8 + (i % 4) * 0.7) + i * 2.1);
      ctx.fillStyle = `rgba(224, 242, 254, ${(starAlpha * twinkle * 0.88).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, i % 7 === 0 ? 1.8 : 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
    const moonX = width * 0.22;
    const moonY = Math.max(28, surfaceY * 0.28);
    ctx.globalAlpha = starAlpha * 0.9;
    ctx.fillStyle = '#fef9c3';
    ctx.beginPath();
    ctx.arc(moonX, moonY, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#09142c';
    ctx.beginPath();
    ctx.arc(moonX + 5.5, moonY - 2, 11.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Volumetric 2-plane Polar Aurora curtains (cached normalized gradients; zero per-column allocations)
  if (!isTemperatePacific && surfaceY > 28) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const planeCount = isArctic ? 2 : 1;
    for (let plane = 0; plane < planeCount; plane++) {
      const isVioletPlane = isArctic && plane === 1;
      const auroraGrad = deps.getCachedGradient(isVioletPlane ? 'aurora_curtain_1' : 'aurora_curtain_0', () => {
        const g = ctx.createLinearGradient(0, 1, 0, 0);
        if (isVioletPlane) {
          g.addColorStop(0, 'rgba(56, 232, 255, 1)');
          g.addColorStop(0.55, 'rgba(167, 139, 250, 0.58)');
          g.addColorStop(1, 'rgba(167, 139, 250, 0)');
        } else {
          g.addColorStop(0, 'rgba(64, 248, 178, 1)');
          g.addColorStop(0.5, 'rgba(56, 232, 255, 0.55)');
          g.addColorStop(1, 'rgba(167, 139, 250, 0)');
        }
        return g;
      });
      ctx.fillStyle = auroraGrad;
      const curtainStep = width <= 640 ? 28 : 20;
      const baseY = surfaceY * (plane === 0 ? 0.42 : 0.30);
      const rayHeight = Math.min(surfaceY * 0.45, plane === 0 ? 78 : 56);
      const pFactor = plane === 0 ? 0.06 : 0.03;
      for (let sx = -10; sx <= width + 10; sx += curtainStep) {
        const wx = sx + cameraX * pFactor;
        const fold = Math.sin(wx * 0.009 + time * (0.45 + plane * 0.15) + plane * 1.7);
        const rayTop = Math.max(4, baseY - rayHeight + fold * 16);
        const rayBot = Math.min(surfaceY - 8, baseY + fold * 14);
        const spanY = rayBot - rayTop;
        if (spanY <= 6) continue;
        const shimmer = 0.45 + 0.55 * Math.sin(wx * 0.031 - time * 1.4 + plane * 2.3);
        const intensity = (isArctic ? (plane === 0 ? 0.28 : 0.19) : 0.15) * shimmer;
        ctx.save();
        ctx.translate(sx, rayTop);
        ctx.scale(1, spanY);
        ctx.globalAlpha = intensity;
        ctx.beginPath();
        ctx.moveTo(-curtainStep * 0.42, 1);
        ctx.lineTo(curtainStep * 0.42, 1);
        ctx.lineTo(curtainStep * 0.25 + fold * 5, 0);
        ctx.lineTo(-curtainStep * 0.25 + fold * 5, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }
    ctx.restore();
  }

  // Crisp low sun glow (dips below horizon during DVM Starlight Midnight!)
  const sunVisible = !dvmTwilight || dvmTwilight.solarElevationDeg > -4;
  if (sunVisible) {
    const sunX = width * 0.72;
    const sunOffset = dvmTwilight
      ? Math.max(-18, (dvmTwilight.solarElevationDeg + 2) * 10)
      : 76;
    const sunY = surfaceY - sunOffset;
    const sunAlpha = dvmTwilight ? Math.max(0.15, 1 - dvmTwilight.twilightFactor) : 1;
    deps.drawGlowSprite(ctx, sunX, sunY, 120, 120, 'sun_halo', 255, 224, 150, 0.75 * sunAlpha);
    deps.drawGlowSprite(ctx, sunX, sunY, 34, 34, 'sun_core', 255, 247, 210, 0.95 * sunAlpha);
  }

  if (isTemperatePacific && surfaceY > 36) {
    // Distant hazy horizon cloud bank (0.10× cameraX parallax)
    ctx.save();
    ctx.fillStyle = 'rgba(210, 240, 255, 0.30)';
    const farClouds = [
      { x: 0.08, y: 0.56, w: 96, h: 16, speed: 1.6 },
      { x: 0.38, y: 0.50, w: 120, h: 20, speed: 1.9 },
      { x: 0.72, y: 0.58, w: 110, h: 18, speed: 1.4 },
    ] as const;
    const farSpan = width + 240;
    for (const fc of farClouds) {
      const fx = wrapX(fc.x * farSpan + time * fc.speed - cameraX * 0.1, farSpan, 120);
      const fy = Math.min(surfaceY - 12, Math.max(20, surfaceY * fc.y));
      ctx.beginPath();
      ctx.ellipse(fx, fy, fc.w * 0.65, fc.h, 0, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Volumetric sunlit coastal cumulus clouds (0.22× cameraX parallax; warm sunlit tops + cool slate undersides)
    ctx.save();
    const clouds = [
      { x: 0.16, y: 0.34, scale: 1.0, speed: 4.5 },
      { x: 0.46, y: 0.24, scale: 0.82, speed: 3.2 },
      { x: 0.78, y: 0.42, scale: 1.12, speed: 5.1 },
      { x: 0.94, y: 0.28, scale: 0.76, speed: 3.8 },
    ] as const;
    const span = width + 260;
    for (const cloud of clouds) {
      const cx = wrapX(cloud.x * span + time * cloud.speed - cameraX * 0.22, span, 130);
      const cy = Math.min(surfaceY - 34, Math.max(24, surfaceY * cloud.y));
      if (cy < 14 || cy > surfaceY - 22) continue;
      const sc = cloud.scale;

      // Cool slate underside shadow band
      ctx.fillStyle = 'rgba(148, 188, 224, 0.42)';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 9 * sc, 54 * sc, 12 * sc, 0, 0, Math.PI * 2);
      ctx.fill();

      const puffGrad = ctx.createLinearGradient(cx, cy - 22 * sc, cx, cy + 16 * sc);
      puffGrad.addColorStop(0, 'rgba(255, 253, 245, 0.90)');
      puffGrad.addColorStop(0.65, 'rgba(235, 246, 255, 0.82)');
      puffGrad.addColorStop(1, 'rgba(182, 212, 238, 0.70)');
      ctx.fillStyle = puffGrad;
      for (const [ox, oy, rx, ry] of [
        [-26, 2, 24, 15],
        [-4, -6, 30, 20],
        [22, 0, 26, 16],
        [40, 4, 17, 11],
      ] as const) {
        ctx.beginPath();
        ctx.ellipse(cx + ox * sc, cy + oy * sc, rx * sc, ry * sc, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  if (!isTemperatePacific) {
    // Distant snowy polar mountain ranges (0.08× cameraX seamless wrapping parallax)
    const ridgeSpan = Math.max(width, 1200);
    const ridgeShift = -((cameraX * 0.08) % ridgeSpan + ridgeSpan) % ridgeSpan;
    const peaks = [0.0, 0.12, 0.24, 0.38, 0.52, 0.67, 0.81, 0.93, 1.0];
    const heights = [20, 58, 28, 72, 34, 62, 25, 50, 18];
    const mtnGrad = ctx.createLinearGradient(0, surfaceY - 76, 0, surfaceY);
    mtnGrad.addColorStop(0, 'rgba(232, 248, 255, 0.52)');
    mtnGrad.addColorStop(1, 'rgba(148, 198, 230, 0.26)');
    ctx.fillStyle = mtnGrad;
    for (let tile = 0; tile <= 1; tile++) {
      const ox = ridgeShift + tile * ridgeSpan;
      ctx.beginPath();
      ctx.moveTo(ox, surfaceY);
      for (let i = 0; i < peaks.length; i++) {
        ctx.lineTo(ox + peaks[i]! * ridgeSpan, surfaceY - heights[i]!);
      }
      ctx.lineTo(ox + ridgeSpan, surfaceY);
      ctx.closePath();
      ctx.fill();
    }

    // Distant hazy multiplane iceberg silhouettes (0.18× cameraX parallax)
    ctx.save();
    ctx.fillStyle = 'rgba(196, 228, 248, 0.36)';
    const farBergSpan = width + 280;
    const farBergs: readonly (readonly [number, number, number])[] = [
      [0.06, 95, 36],
      [0.29, 130, 52],
      [0.62, 115, 44],
      [0.92, 105, 38],
    ];
    for (const [fx, fw, fh] of farBergs) {
      const bx = wrapX(fx * farBergSpan + Math.sin(time * 0.22 + fx * 8) * 3 - cameraX * 0.18, farBergSpan, 140);
      ctx.beginPath();
      ctx.moveTo(bx - fw * 0.5, surfaceY + 1);
      ctx.lineTo(bx - fw * 0.24, surfaceY - fh * 0.78);
      ctx.lineTo(bx + fw * 0.05, surfaceY - fh);
      ctx.lineTo(bx + fw * 0.36, surfaceY - fh * 0.55);
      ctx.lineTo(bx + fw * 0.5, surfaceY + 1);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Foreground faceted Icebergs (0.32× cameraX parallax, glowing turquoise keels, wave-cut collar, crystalline bevels)
    const bergSpan = width + 320;
    for (const berg of deps.icebergs) {
      const bx = wrapX(berg.x * bergSpan + Math.sin(time * 0.4 + berg.x * 10) * 6 - cameraX * 0.32, bergSpan, 160);
      const bw = berg.width;

      ctx.save();
      // Glowing turquoise submerged keel
      const keelGrad = ctx.createLinearGradient(bx, surfaceY, bx, surfaceY + berg.below);
      keelGrad.addColorStop(0, 'rgba(130, 232, 255, 0.58)');
      keelGrad.addColorStop(0.5, 'rgba(56, 189, 248, 0.34)');
      keelGrad.addColorStop(1, 'rgba(32, 130, 195, 0.10)');
      ctx.fillStyle = keelGrad;
      ctx.beginPath();
      ctx.moveTo(bx - bw * 0.44, surfaceY + 2);
      ctx.lineTo(bx - bw * 0.36, surfaceY + berg.below * 0.72);
      ctx.lineTo(bx - bw * 0.05, surfaceY + berg.below);
      ctx.lineTo(bx + bw * 0.34, surfaceY + berg.below * 0.68);
      ctx.lineTo(bx + bw * 0.44, surfaceY + 2);
      ctx.closePath();
      ctx.fill();

      // Main sunlit faceted berg + wave-cut waterline notch
      ctx.fillStyle = berg.tint;
      ctx.beginPath();
      ctx.moveTo(bx - bw * 0.46, surfaceY + 2);
      ctx.lineTo(bx - bw * 0.5, surfaceY - 5);
      ctx.lineTo(bx - bw * 0.32, surfaceY - berg.above * 0.72);
      ctx.lineTo(bx - bw * 0.08, surfaceY - berg.above);
      ctx.lineTo(bx + bw * 0.22, surfaceY - berg.above * 0.62);
      ctx.lineTo(bx + bw * 0.5, surfaceY - 5);
      ctx.lineTo(bx + bw * 0.45, surfaceY + 2);
      ctx.closePath();
      ctx.fill();

      // Shaded right facet + mid crystalline bevel facet
      ctx.fillStyle = 'rgba(120, 198, 240, 0.45)';
      ctx.beginPath();
      ctx.moveTo(bx - bw * 0.08, surfaceY - berg.above);
      ctx.lineTo(bx + bw * 0.05, surfaceY + 2);
      ctx.lineTo(bx + bw * 0.45, surfaceY + 2);
      ctx.lineTo(bx + bw * 0.5, surfaceY - 5);
      ctx.lineTo(bx + bw * 0.22, surfaceY - berg.above * 0.62);
      ctx.closePath();
      ctx.fill();

      // Crystalline ridge bevel & wave-cut turquoise waterline collar
      ctx.strokeStyle = 'rgba(240, 253, 255, 0.72)';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(bx - bw * 0.32, surfaceY - berg.above * 0.72);
      ctx.lineTo(bx - bw * 0.08, surfaceY - berg.above);
      ctx.lineTo(bx + bw * 0.05, surfaceY - 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(165, 243, 252, 0.55)';
      ctx.fillRect(bx - bw * 0.45, surfaceY - 1, bw * 0.9, 3.5);
      ctx.restore();
    }
  }

  // Shaded banking seabirds wheeling in the sky (0.14× cameraX parallax)
  ctx.save();
  for (const b of deps.birds) {
    const bx = wrapX(b.x * width + time * b.speed * width - cameraX * 0.14, width * 1.15, width * 0.08);
    const by = surfaceY * b.y + Math.sin(time * 2 + b.wingPhase) * 6;
    const flap = Math.sin(time * 7 + b.wingPhase) * 5 * b.scale;
    const sc = b.scale;
    ctx.fillStyle = 'rgba(226, 240, 255, 0.9)';
    ctx.beginPath();
    ctx.moveTo(bx - 10 * sc, by - flap);
    ctx.quadraticCurveTo(bx - 4 * sc, by - 5.5 * sc, bx, by - 0.8 * sc);
    ctx.quadraticCurveTo(bx + 4 * sc, by - 5.5 * sc, bx + 10 * sc, by - flap);
    ctx.quadraticCurveTo(bx + 4 * sc, by - 2.2 * sc, bx, by + 1.5 * sc);
    ctx.quadraticCurveTo(bx - 4 * sc, by - 2.2 * sc, bx - 10 * sc, by - flap);
    ctx.closePath();
    ctx.fill();
    // Subtle slate underside wing shadow
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.55)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(bx - 8 * sc, by - flap * 0.85);
    ctx.quadraticCurveTo(bx, by + 1.5 * sc, bx + 8 * sc, by - flap * 0.85);
    ctx.stroke();
  }
  ctx.restore();

  // Gentle polar snow flurries & fine wind-blown spindrift mist off wave crests
  if (!isTemperatePacific) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
    for (const s of deps.snowflakes) {
      const sx = wrapX(s.x * width + time * s.drift - cameraX * 0.12, width);
      const sy = (s.y * Math.max(120, surfaceY) + time * s.speed) % Math.max(120, surfaceY);
      if (sy < surfaceY - 4) {
        ctx.beginPath();
        ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Subtle wind spindrift wisps skimming just above polar swells
    ctx.save();
    ctx.strokeStyle = 'rgba(224, 247, 255, 0.24)';
    ctx.lineWidth = 1.4;
    ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const sx = wrapX((i * 0.19) * (width + 120) + time * (26 + (i % 3) * 8) - cameraX * 0.55, width + 120, 60);
      const sy = surfaceY - 4 - (i % 3) * 3;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(sx + 14, sy - 3, sx + 28, sy - 1);
      ctx.stroke();
    }
    ctx.restore();
  }
}

/** Renders 3-plane parallax waterline, shimmering Snell's Window underside mirror, and habitat surface texture. */
export function drawSurfaceWaves(
  _deps: LayerDeps,
  ctx: CanvasRenderingContext2D,
  width: number,
  surfaceY: number,
  time: number,
  cameraX = 0,
  isTemperatePelagic = false
): void {
  ctx.save();

  // 1. Snell's Window & shimmering silver-cyan underside ceiling (total internal reflection beneath 0 m)
  const mirrorGrad = ctx.createLinearGradient(0, surfaceY - 2, 0, surfaceY + 26);
  mirrorGrad.addColorStop(0, 'rgba(186, 246, 255, 0.42)');
  mirrorGrad.addColorStop(0.45, 'rgba(103, 232, 249, 0.18)');
  mirrorGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = mirrorGrad;
  ctx.beginPath();
  ctx.moveTo(0, surfaceY + 24);
  for (let x = 0; x <= width; x += 28) {
    const y =
      surfaceY +
      Math.sin((x + cameraX * 0.55) * 0.014 + time * 1.9) * 3.5 +
      Math.cos((x + cameraX * 0.3) * 0.028 - time * 1.4) * 2;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(width, surfaceY + 24);
  ctx.closePath();
  ctx.fill();

  // Sunlit golden-white underside glitter dancing just beneath the waves
  const glitterCount = width <= 640 ? 9 : 14;
  for (let i = 0; i < glitterCount; i++) {
    const gx = (((i * 173 + cameraX * -0.45 + Math.sin(time * 1.3 + i) * 18) % width) + width) % width;
    const gy = surfaceY + 5 + (i % 4) * 3.5 + Math.sin(time * 2.6 + i * 1.9) * 1.5;
    const gw = 10 + (i % 3) * 7;
    const gAlpha = (0.18 + 0.24 * Math.max(0, Math.sin(time * 3.4 + i * 2.1))).toFixed(3);
    ctx.fillStyle = `rgba(254, 249, 195, ${gAlpha})`;
    ctx.beginPath();
    ctx.ellipse(gx, gy, gw, 1.4, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2. Three parallax wave planes (far hazy swell 0.25×, mid translucent crest 0.55×, near foam/specular 1.0×)
  const planes: ReadonlyArray<{
    p: number;
    dy: number;
    amp1: number;
    amp2: number;
    freq1: number;
    freq2: number;
    spd: number;
    lw: number;
    stroke: string;
  }> = [
    { p: 0.25, dy: -2.5, amp1: 3.0, amp2: 1.5, freq1: 0.012, freq2: 0.024, spd: 1.5, lw: 2.0, stroke: 'rgba(186, 236, 255, 0.36)' },
    { p: 0.55, dy: 0, amp1: 4.2, amp2: 2.0, freq1: 0.015, freq2: 0.029, spd: 2.0, lw: 2.8, stroke: 'rgba(205, 246, 255, 0.62)' },
    { p: 1.0, dy: 1.8, amp1: 5.0, amp2: 2.5, freq1: 0.018, freq2: 0.032, spd: 2.4, lw: 3.4, stroke: 'rgba(232, 252, 255, 0.90)' },
  ];
  for (const pl of planes) {
    ctx.beginPath();
    for (let x = 0; x <= width; x += 22) {
      const wx = x + cameraX * pl.p;
      const y =
        surfaceY +
        pl.dy +
        Math.sin(wx * pl.freq1 + time * pl.spd) * pl.amp1 +
        Math.cos(wx * pl.freq2 - time * (pl.spd * 0.7)) * pl.amp2;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.lineWidth = pl.lw;
    ctx.strokeStyle = pl.stroke;
    ctx.stroke();
  }

  // 3. Habitat-accurate surface texture (kelp/Sargassum + baitfish glints vs. polar pancake/brash ice)
  const span = width + 220;
  const wrapSurfX = (raw: number): number => (((raw % span) + span) % span) - 110;
  if (isTemperatePelagic) {
    // Drifting kelp / Sargassum fronds near 0–8 m + sunlit surface baitfish glints
    for (let i = 0; i < 4; i++) {
      const kx = wrapSurfX(i * 340 - cameraX * 0.82 + Math.sin(time * 0.6 + i) * 14);
      const ky = surfaceY + 7 + (i % 2) * 8;
      ctx.strokeStyle = 'rgba(132, 169, 76, 0.42)';
      ctx.lineWidth = 2.1;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(kx, ky);
      ctx.quadraticCurveTo(kx + 12, ky + 6 + Math.sin(time * 1.8 + i) * 3, kx + 24, ky + 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(163, 200, 92, 0.48)';
      for (let f = 0; f < 3; f++) {
        ctx.beginPath();
        ctx.ellipse(kx + 5 + f * 7, ky + 3 + (f % 2) * 2, 3.2, 1.4, 0.35, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    for (let i = 0; i < 5; i++) {
      const fx = wrapSurfX(i * 260 + time * 18 - cameraX * 0.72);
      const fy = surfaceY + 12 + (i % 3) * 7;
      const glint = 0.25 + 0.35 * Math.max(0, Math.sin(time * 4.2 + i * 1.7));
      ctx.fillStyle = `rgba(224, 249, 255, ${glint.toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(fx, fy, 4.5, 1.3, -0.1, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Bobbing polar pancake / brash ice pieces along the swell
    for (let i = 0; i < 5; i++) {
      const ix = wrapSurfX(i * 290 - cameraX * 0.85 + Math.sin(time * 0.5 + i) * 8);
      const iy = surfaceY + 1 + Math.sin((ix + cameraX) * 0.018 + time * 2.4) * 4;
      const iw = 14 + (i % 3) * 7;
      ctx.fillStyle = 'rgba(218, 246, 255, 0.76)';
      ctx.beginPath();
      ctx.ellipse(ix, iy, iw, 3.2, Math.sin(time * 1.5 + i) * 0.06, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(92, 194, 232, 0.45)';
      ctx.beginPath();
      ctx.ellipse(ix, iy + 2.2, iw * 0.92, 2.0, 0, 0, Math.PI);
      ctx.fill();
    }
  }
  ctx.restore();
}

/** Sculpted Antarctic/Arctic fast-ice ceiling with 3D underside bevel, fracture planes, and floating platelet ice. */
export function drawFastIceCeiling(
  deps: LayerDeps,
  ctx: CanvasRenderingContext2D,
  width: number,
  surfaceY: number,
  holeCenterX: number,
  time: number
): void {
  const holeX = Math.max(150, Math.min(width - 150, holeCenterX));
  const holeHalfW = 72;
  const iceThickness = 26;

  ctx.save();

  // Distant hazy under-ice keel silhouettes behind main shelf (Tier C multiplane depth)
  ctx.fillStyle = 'rgba(74, 158, 198, 0.24)';
  ctx.beginPath();
  ctx.moveTo(0, surfaceY + 8);
  for (let x = 0; x <= width; x += 48) {
    const keel = Math.sin(x * 0.017 + 0.6) * 9 + Math.cos(x * 0.043) * 5;
    ctx.lineTo(x, surfaceY + iceThickness + 14 + keel);
  }
  ctx.lineTo(width, surfaceY + 8);
  ctx.closePath();
  ctx.fill();

  // Soft turquoise light shaft streaming downward through the breathing hole
  const shaftGrad = ctx.createLinearGradient(holeX, surfaceY - 4, holeX, surfaceY + 230);
  shaftGrad.addColorStop(0, 'rgba(96, 246, 255, 0.28)');
  shaftGrad.addColorStop(0.55, 'rgba(56, 232, 255, 0.08)');
  shaftGrad.addColorStop(1, 'rgba(56, 232, 255, 0)');
  ctx.fillStyle = shaftGrad;
  ctx.beginPath();
  ctx.moveTo(holeX - holeHalfW * 0.85, surfaceY + 2);
  ctx.lineTo(holeX + holeHalfW * 0.85, surfaceY + 2);
  ctx.lineTo(holeX + holeHalfW * 2.1, surfaceY + 230);
  ctx.lineTo(holeX - holeHalfW * 2.1, surfaceY + 230);
  ctx.closePath();
  ctx.fill();

  // Left & right fast-ice shelves framing the breathing hole
  const drawIceSlab = (x0: number, x1: number, isLeft: boolean): void => {
    if (x1 <= x0) return;
    const slabGrad = ctx.createLinearGradient(0, surfaceY - 10, 0, surfaceY + iceThickness + 8);
    slabGrad.addColorStop(0, 'rgba(232, 250, 255, 0.94)');
    slabGrad.addColorStop(0.45, 'rgba(164, 226, 248, 0.88)');
    slabGrad.addColorStop(1, 'rgba(72, 168, 212, 0.78)');
    ctx.fillStyle = slabGrad;
    ctx.beginPath();
    ctx.moveTo(x0, surfaceY - 10);
    ctx.lineTo(x1, surfaceY - 10);
    if (isLeft) {
      ctx.quadraticCurveTo(x1 + 10, surfaceY + 4, x1 - 4, surfaceY + iceThickness);
    } else {
      ctx.lineTo(x1, surfaceY + iceThickness);
    }
    // Subtle sculpted under-ice stalactite ripples
    const steps = Math.max(4, Math.floor((x1 - x0) / 55));
    for (let i = steps; i >= 0; i--) {
      const px = x0 + ((x1 - x0) * i) / steps;
      const undul = Math.sin(px * 0.035 + 1.2) * 5 + Math.cos(px * 0.08) * 2.5;
      ctx.lineTo(px, surfaceY + iceThickness + undul);
    }
    if (!isLeft) {
      ctx.quadraticCurveTo(x0 - 10, surfaceY + 4, x0, surfaceY - 10);
    }
    ctx.closePath();
    ctx.fill();

    // Perspective dark-blue underside shadow bevel
    ctx.strokeStyle = 'rgba(18, 66, 108, 0.55)';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const px = x0 + ((x1 - x0) * i) / steps;
      const undul = Math.sin(px * 0.035 + 1.2) * 5 + Math.cos(px * 0.08) * 2.5;
      if (i === 0) ctx.moveTo(px, surfaceY + iceThickness + undul + 1);
      else ctx.lineTo(px, surfaceY + iceThickness + undul + 1);
    }
    ctx.stroke();

    // Translucent turquoise fracture plane along breathing-hole wall
    ctx.fillStyle = 'rgba(103, 232, 249, 0.42)';
    ctx.beginPath();
    if (isLeft) {
      ctx.moveTo(x1 - 12, surfaceY - 8);
      ctx.lineTo(x1, surfaceY - 10);
      ctx.quadraticCurveTo(x1 + 10, surfaceY + 4, x1 - 4, surfaceY + iceThickness);
      ctx.lineTo(x1 - 14, surfaceY + iceThickness - 3);
    } else {
      ctx.moveTo(x0, surfaceY - 10);
      ctx.lineTo(x0 + 12, surfaceY - 8);
      ctx.lineTo(x0 + 14, surfaceY + iceThickness - 3);
      ctx.lineTo(x0, surfaceY + iceThickness);
      ctx.quadraticCurveTo(x0 - 10, surfaceY + 4, x0, surfaceY - 10);
    }
    ctx.closePath();
    ctx.fill();

    // Crisp glacial rim highlight
    ctx.strokeStyle = 'rgba(220, 252, 255, 0.72)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x0, surfaceY - 10);
    ctx.lineTo(x1, surfaceY - 10);
    ctx.stroke();
  };

  drawIceSlab(0, holeX - holeHalfW, true);
  drawIceSlab(holeX + holeHalfW, width, false);

  // Subtle glowing turquoise ring & brine-slush collar inside the breathing hole
  const pulse = 0.72 + 0.28 * Math.sin(time * 2.4);
  ctx.strokeStyle = `rgba(92, 245, 255, ${0.55 * pulse})`;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(holeX, surfaceY + 2, holeHalfW * 0.96, 8, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Floating platelet / brine-slush ice pieces bobbing inside the hole
  for (let i = 0; i < 5; i++) {
    const px = holeX + Math.sin(time * 0.7 + i * 1.45) * (holeHalfW * 0.65);
    const py = surfaceY + 1 + Math.cos(time * 1.6 + i * 2.1) * 2.2;
    ctx.fillStyle = 'rgba(224, 250, 255, 0.78)';
    ctx.beginPath();
    ctx.ellipse(px, py, 6.5 + (i % 2) * 3, 2.0, 0.1 * (i - 2), 0, Math.PI * 2);
    ctx.fill();
  }

  // Refracted under-ice caustic shafts + 2.5D drifting platelet ice crystals
  drawIceCeilingCaustics(ctx, width, surfaceY, holeX, holeHalfW, time, deps.xrayAlpha);

  ctx.restore();
}

/** Renders 2-plane parallax sunlight shafts with feathered edges, fading out cleanly by ~160 m. */
export function drawGodRays(
  _deps: LayerDeps,
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  surfaceY: number,
  cameraDepth: number,
  time: number,
  cameraX = 0
): void {
  const intensity = Math.max(0, 1 - cameraDepth / 160) * 0.17;
  if (intensity <= 0.005) return;

  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const topY = Math.max(-40, surfaceY);
  const span = width + 320;
  const planes: ReadonlyArray<{ count: number; parallax: number; alphaMul: number; spreadBase: number; spd: number }> = [
    { count: 4, parallax: 0.15, alphaMul: 0.68, spreadBase: 88, spd: 0.32 },
    { count: 5, parallax: 0.35, alphaMul: 1.0, spreadBase: 56, spd: 0.48 },
  ];
  for (const pl of planes) {
    for (let i = 0; i < pl.count; i++) {
      const shimmer = 0.72 + 0.28 * Math.sin(time * 0.9 + i * 1.4 + pl.parallax * 6);
      const baseFrac = (i + 0.5) / pl.count;
      const rx =
        ((((baseFrac * span - cameraX * pl.parallax + Math.sin(time * pl.spd + i * 0.9) * 28) % span) + span) %
          span) -
        160;
      const spread = pl.spreadBase + (i % 3) * 26;
      const alpha = intensity * pl.alphaMul * shimmer;
      // Soft lateral feathered edges combined with vertical photic attenuation
      const latGrad = ctx.createLinearGradient(rx - spread * 0.9, topY, rx + spread * 1.4, topY);
      latGrad.addColorStop(0, 'rgba(110, 224, 255, 0)');
      latGrad.addColorStop(0.5, `rgba(180, 248, 255, ${alpha})`);
      latGrad.addColorStop(1, 'rgba(110, 224, 255, 0)');

      ctx.save();
      ctx.fillStyle = latGrad;
      ctx.beginPath();
      ctx.moveTo(rx - spread * 0.45, topY);
      ctx.lineTo(rx + spread * 0.45, topY);
      ctx.lineTo(rx + spread * 1.65, height);
      ctx.lineTo(rx - spread * 0.65, height);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.restore();
}
