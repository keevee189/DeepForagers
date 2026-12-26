import {
  EpisodeRenderContext,
  drawIconicXrayHeart,
} from "../../episodesShared.js";
import {
  AERIAL_TILT_Y_SCALE,
} from "../../../episodes.js";
import { drawDorsalCaustics } from "../../depth25d.js";
import { canvasPanelCadence } from "../../../ui/panelCadence.js";
import { isLandscapePhone } from "../../hudLayout.js";
import type {
  EpisodeFeatureId,
  OrcaAgentState,
  OrcaWaveWashState,
} from "../../../types.js";

// ==================== EPISODE 6: ANTARCTIC ORCA WAVE-WASHING (~75° AERIAL) ====================

/** Deterministic 0..1 hash helper for organic Antarctic terrain & sunlit sea glints. */
export function orcaSceneHash(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}


/** Draws a single Type B1 Antarctic Orca from the ~75° tilted aerial perspective. */
export function drawAerialOrca(
  ctx: CanvasRenderingContext2D,
  orca: OrcaAgentState,
  sx: number,
  sy: number,
  time: number,
  options: { xraySubIce?: boolean; xrayAlpha?: number; callPulse?: number } = {}
): void {
  const depthAbs = Math.max(0, -orca.z);
  const submergeT = Math.min(1, Math.max(0, depthAbs / 3.5));
  const flukeSwing = Math.sin(orca.flukePhase) * (3.6 + orca.speedNorm * 3.8);
  const xa = options.xraySubIce ? 1 : (options.xrayAlpha ?? 0);

  ctx.save();
  ctx.translate(sx, sy);

  // Dramatic 3/4-tilted Spy-Hop emergence with foaming collar, cascading droplets & pulsed calls
  if (!options.xraySubIce && orca.spyHop > 0.08) {
    const hop = orca.spyHop;
    for (let r = 0; r < 3; r++) {
      const phase = (time * 0.65 + r * 0.33) % 1;
      const rippleR = 20 + phase * 76;
      ctx.strokeStyle = `rgba(125, 232, 255, ${Math.max(0, (1 - phase) * 0.55 * hop)})`;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, 5, rippleR * 1.18, rippleR * 0.84, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    if ((options.callPulse ?? 0) > 0.05) {
      const cp = options.callPulse!;
      for (let arc = 0; arc < 2; arc++) {
        ctx.strokeStyle = `rgba(246, 229, 179, ${(0.72 - arc * 0.25) * cp})`;
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.arc(0, 0, 28 + (1 - cp) * 48 + arc * 18, -0.88, 0.88);
        ctx.stroke();
      }
    }

    ctx.save();
    ctx.scale(1.68, 1.68);
    // Foaming white water collar splash
    ctx.fillStyle = `rgba(235, 250, 255, ${0.78 * hop})`;
    ctx.beginPath();
    ctx.ellipse(0, 5, 14 * hop, 8.2 * hop, 0, 0, Math.PI * 2);
    ctx.fill();

    // Subtle cast shadow toward nearby ice
    ctx.fillStyle = `rgba(5, 22, 42, ${0.28 * hop})`;
    ctx.beginPath();
    ctx.ellipse(10, -4, 9.5, 4.8, -0.28, 0, Math.PI * 2);
    ctx.fill();

    // Angled 3/4 vertical rostrum & head rising cleanly out of the water
    const rise = 24 * (0.45 + hop * 0.55);
    ctx.fillStyle = '#07111e';
    ctx.beginPath();
    ctx.moveTo(-8.5, 5);
    ctx.quadraticCurveTo(-9.5, -rise * 0.65, -1.8, -rise);
    ctx.quadraticCurveTo(7.5, -rise * 0.92, 9.2, 3.5);
    ctx.closePath();
    ctx.fill();

    // Warm diatom-cream chin/throat patch
    ctx.fillStyle = '#f6e5b3';
    ctx.beginPath();
    ctx.ellipse(2.6, -rise * 0.38, 4.1, 7.2, 0.14, 0, Math.PI * 2);
    ctx.fill();

    // Large slanted Type B1 diatom-gold eye patch
    ctx.fillStyle = '#f8ebc2';
    ctx.beginPath();
    ctx.ellipse(-3.8, -rise * 0.56, 2.5, 5.4, -0.35, 0, Math.PI * 2);
    ctx.fill();

    // Wet specular highlight along dorsal/rostrum edge
    ctx.strokeStyle = 'rgba(255, 248, 228, 0.72)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-5.8, -rise * 0.25);
    ctx.quadraticCurveTo(-5.0, -rise * 0.74, -0.8, -rise * 0.94);
    ctx.stroke();

    // Cascading water droplets off the rising head
    ctx.fillStyle = 'rgba(224, 247, 255, 0.85)';
    for (let d = 0; d < 6; d++) {
      const dropT = (time * 1.85 + d * 0.17) % 1;
      const dx = -6 + d * 2.5;
      const dy = -rise * 0.55 + dropT * rise * 0.72;
      ctx.beginPath();
      ctx.arc(dx, dy, 1.15, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    ctx.restore();
    return;
  }

  // Glassy fluke-print rings trailing behind active swimming tail beats
  if (!options.xraySubIce && orca.speedNorm > 0.35 && submergeT < 0.55) {
    for (let k = 1; k <= 3; k++) {
      const dist = 54 + k * 28 + ((time * 28) % 16);
      const fx = -Math.cos(orca.headingRad) * dist;
      const fy = -Math.sin(orca.headingRad) * dist * AERIAL_TILT_Y_SCALE;
      ctx.strokeStyle = `rgba(186, 242, 255, ${(0.30 - k * 0.08) * orca.speedNorm})`;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.ellipse(fx, fy, 7 + k * 4.2, (5 + k * 3.0) * AERIAL_TILT_Y_SCALE, orca.headingRad, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  ctx.rotate(orca.headingRad);
  const scale = 1.66 + Math.min(0.18, Math.max(-0.14, orca.z * 0.02));
  ctx.scale(scale, scale);

  // Sleek ~4.3:1 torpedo body + narrow peduncle + broad curved center-notched horizontal whale flukes
  const traceBodyAndFlukes = (): void => {
    ctx.beginPath();
    ctx.moveTo(40, 0);
    ctx.bezierCurveTo(36, -9.2, 18, -11.6, -3, -8.4);
    ctx.bezierCurveTo(-18, -5.8, -28, -2.9, -32, -1.9 + flukeSwing * 0.45);
    ctx.bezierCurveTo(-35, -8.4 + flukeSwing * 0.7, -40, -13.2 + flukeSwing * 0.9, -44, -13.8 + flukeSwing);
    ctx.quadraticCurveTo(-40, -5.2 + flukeSwing * 0.85, -36.8, flukeSwing * 0.8);
    ctx.quadraticCurveTo(-40, 5.2 + flukeSwing * 0.85, -44, 13.8 + flukeSwing);
    ctx.bezierCurveTo(-40, 13.2 + flukeSwing * 0.9, -35, 8.4 + flukeSwing * 0.7, -32, 1.9 + flukeSwing * 0.45);
    ctx.bezierCurveTo(-28, 2.9, -18, 5.8, -3, 8.4);
    ctx.bezierCurveTo(18, 11.6, 36, 9.2, 40, 0);
    ctx.closePath();
  };

  // Broad, rounded, swept-back orca pectoral paddles merged seamlessly into shoulders
  const drawSweptPectorals = (fillStyle: string | null, strokeStyle: string | null): void => {
    for (const side of [-1, 1] as const) {
      ctx.beginPath();
      ctx.moveTo(16.8, side * 8.0);
      ctx.bezierCurveTo(12.0, side * 17.2, 2.4, side * 18.8, -1.6, side * 14.0);
      ctx.bezierCurveTo(-3.2, side * 10.8, 1.6, side * 8.0, 5.6, side * 7.6);
      ctx.closePath();
      if (fillStyle) {
        ctx.fillStyle = fillStyle;
        ctx.fill();
      }
      if (strokeStyle) {
        ctx.strokeStyle = strokeStyle;
        ctx.stroke();
      }
    }
  };

  // Natural Type B1 Exterior (fades smoothly 1 - 0.74 * xa when X-Ray is enabled)
  if (!options.xraySubIce) {
    ctx.save();
    ctx.globalAlpha = (1 - xa * 0.74) * (1 - submergeT * 0.14);

    // Flipped underwater contrast: crisp charcoal-ink silhouette against sunlit glacial-teal sea
    const bodyColor = submergeT > 0.35 ? '#061524' : '#08121e';
    drawSweptPectorals(bodyColor, null);
    traceBodyAndFlukes();
    ctx.fillStyle = bodyColor;
    ctx.fill();

    // Clip Type B1 markings cleanly inside the body silhouette
    ctx.save();
    traceBodyAndFlukes();
    ctx.clip();

    // Subtle two-tone charcoal-slate dorsal cape
    ctx.fillStyle = 'rgba(38, 60, 82, 0.48)';
    ctx.beginPath();
    ctx.moveTo(19, 0);
    ctx.bezierCurveTo(11, -7.6, -14, -6.0, -29, 0);
    ctx.bezierCurveTo(-14, 6.0, 11, 7.6, 19, 0);
    ctx.closePath();
    ctx.fill();

    // Authentic Type B1 sleek elongated slanted diatom-gold eye patches
    ctx.fillStyle = submergeT > 0.45 ? 'rgba(245, 228, 178, 0.76)' : '#f5e4b2';
    for (const side of [-1, 1] as const) {
      ctx.beginPath();
      ctx.ellipse(21.6, side * 5.8, 6.6, 1.8, -side * 0.14, 0, Math.PI * 2);
      ctx.fill();
    }

    // Swept-back chevron saddle patch behind the dorsal fin
    ctx.fillStyle = submergeT > 0.45 ? 'rgba(232, 224, 198, 0.30)' : 'rgba(238, 228, 200, 0.50)';
    ctx.beginPath();
    ctx.moveTo(-2.4, 0);
    ctx.quadraticCurveTo(-6.4, -6.8, -16.0, -4.6);
    ctx.quadraticCurveTo(-9.6, -1.8, -10.4, 0);
    ctx.quadraticCurveTo(-9.6, 1.8, -16.0, 4.6);
    ctx.quadraticCurveTo(-6.4, 6.8, -2.4, 0);
    ctx.closePath();
    ctx.fill();

    // Soft glacial-teal water-column veil & dappled caustic shimmer when submerged
    if (submergeT > 0.32) {
      ctx.fillStyle = `rgba(18, 138, 172, ${0.24 * submergeT})`;
      ctx.fillRect(-48, -24, 96, 48);

      const shimmerX = Math.sin(time * 1.8 + orca.id * 1.7) * 9.5;
      const caustGrad = ctx.createRadialGradient(shimmerX, -1.5, 1.5, shimmerX, -1.5, 22);
      caustGrad.addColorStop(0, `rgba(125, 232, 255, ${0.22 * submergeT})`);
      caustGrad.addColorStop(1, 'rgba(125, 232, 255, 0)');
      ctx.fillStyle = caustGrad;
      ctx.fillRect(-42, -18, 84, 36);
    }
    ctx.restore();

    // 3/4 Aerial Falcate Dorsal Fin + subtle cast shadow & wet leading-edge highlight
    const finLean = -4.6;
    ctx.fillStyle = 'rgba(2, 8, 16, 0.32)';
    ctx.beginPath();
    ctx.moveTo(4.8, 1.2);
    ctx.quadraticCurveTo(-2.4, 5.2, -9.6, 2.4);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#040b14';
    ctx.beginPath();
    ctx.moveTo(6.4, 0);
    ctx.quadraticCurveTo(-1.6, finLean * 1.35, -8.8, finLean * 0.95);
    ctx.quadraticCurveTo(-4.0, finLean * 0.25, -5.6, 0.4);
    ctx.closePath();
    ctx.fill();

    if (submergeT < 0.35) {
      ctx.strokeStyle = 'rgba(255, 246, 222, 0.58)';
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.moveTo(28.8, -1.8);
      ctx.quadraticCurveTo(14.4, -3.0, 4.8, -0.6);
      ctx.moveTo(5.6, -0.4);
      ctx.quadraticCurveTo(-0.8, finLean * 1.12, -7.6, finLean * 0.9);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Radiographic Glass X-Ray Layers (Layers 1, 3, 4 per x-ray-spec.md)
  if (xa > 0.03) {
    ctx.save();
    ctx.globalAlpha = options.xraySubIce ? 0.88 : xa;

    ctx.lineWidth = 1.05;
    drawSweptPectorals('rgba(34, 211, 238, 0.18)', 'rgba(138, 232, 255, 0.72)');

    ctx.fillStyle = 'rgba(34, 211, 238, 0.22)';
    ctx.strokeStyle = 'rgba(138, 232, 255, 0.85)';
    ctx.lineWidth = 1.3;
    traceBodyAndFlukes();
    ctx.fill();
    ctx.stroke();

    // Articulated dashed vertebral spine + flexing ribs
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.65)';
    ctx.lineWidth = 1.25;
    ctx.setLineDash([2.8, 2.4]);
    ctx.beginPath();
    ctx.moveTo(27, 0);
    ctx.quadraticCurveTo(-4, flukeSwing * 0.25, -35, flukeSwing * 0.75);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.lineWidth = 0.85;
    for (let r = 0; r < 5; r++) {
      const rx = 16 - r * 5.6;
      ctx.beginPath();
      ctx.moveTo(rx, -6.5);
      ctx.quadraticCurveTo(rx - 1.5, 0, rx, 6.5);
      ctx.stroke();
    }

    // Connected beating iconic heart + dorsal aorta
    const pulse = 1 + 0.22 * Math.sin(time * 5.2 + orca.id);
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.82)';
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(14.5, 0);
    ctx.lineTo(-13, 0);
    ctx.stroke();

    ctx.fillStyle = '#ff3b5c';
    ctx.beginPath();
    ctx.arc(13, 0, 2.4 * pulse, 0, Math.PI * 2);
    ctx.fill();

    // Forward hydrodynamic thrust vector arrow
    if (options.xraySubIce || orca.speedNorm > 0.35) {
      ctx.strokeStyle = 'rgba(165, 243, 252, 0.92)';
      ctx.lineWidth = 1.35;
      ctx.beginPath();
      ctx.moveTo(43, 0);
      ctx.lineTo(61, 0);
      ctx.lineTo(55, -3.8);
      ctx.moveTo(61, 0);
      ctx.lineTo(55, 3.8);
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.restore();
}


/** Draws the Weddell Seal from above (on floe, sliding, agile S-turn swimming, or hauled out). */
export function drawAerialWeddellSeal(
  ctx: CanvasRenderingContext2D,
  ep: OrcaWaveWashState,
  sx: number,
  sy: number,
  time: number,
  xrayAlpha = 0
): void {
  if (ep.sealState === 'captured' && ep.captureProgress >= 0.14) {
    return;
  }

  ctx.save();
  if (ep.sealState === 'captured') {
    ctx.globalAlpha = Math.max(0, 1 - ep.captureProgress / 0.14);
  }
  ctx.translate(sx, sy);

  const isSwimming = ep.sealState === 'swimming';

  ctx.rotate(ep.sealHeadingRad);

  // Energetic frothy V-wake & rapid bubble trail behind fast-swimming Weddell Seal
  if (isSwimming) {
    ctx.save();
    const wakeFade = Math.max(0, 1 - xrayAlpha * 0.65);
    // Animated V-arm bubble streams: dense close to the seal, diminishing in density & opacity with distance
    if (wakeFade > 0.02) {
      for (const side of [-1, 1] as const) {
        for (let k = 0; k < 14; k++) {
          const t = (time * 1.15 + k / 14) % 1;
          if (t > 0.68 && k % 2 === 1) continue;
          const d = Math.pow(t, 1.55);
          const bx = 4 - d * 60;
          const by = side * (9 + d * 17) + Math.sin(time * 5.5 + k * 2.3 + side) * (0.9 + d * 2.8);
          const r = Math.max(0.85, (2.3 - t * 1.15) * (0.8 + (k % 3) * 0.16));
          const a = Math.pow(1 - t, 1.6) * 0.66 * wakeFade;
          ctx.fillStyle = `rgba(224, 248, 255, ${a.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(bx, by, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Soft trailing curved foam ripple arcs behind the sculling hind flippers
      for (let r = 0; r < 2; r++) {
        const rx = -34 - r * 12;
        const ra = (0.24 - r * 0.08) * wakeFade;
        ctx.strokeStyle = `rgba(224, 248, 255, ${ra.toFixed(3)})`;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.arc(rx, 0, 7 + r * 3.5, Math.PI * 0.65, Math.PI * 1.35);
        ctx.stroke();
      }
    }

    // Rapid churning bubble stream from sculling hind flippers
    for (let i = 1; i <= 7; i++) {
      const drift = ((time * 42 + i * 11) % 56);
      const alpha = Math.max(0, 0.72 - drift / 64);
      ctx.fillStyle = `rgba(214, 246, 255, ${alpha})`;
      ctx.beginPath();
      ctx.arc(
        -22 - drift,
        Math.sin(time * 16 + i * 1.4) * (3.5 + drift * 0.1),
        Math.max(1.1, 3.6 - drift * 0.04),
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
    ctx.restore();
  }

  // Sleek streamlined swimming posture vs plump hauled-out posture
  ctx.scale(isSwimming ? 1.74 : 1.66, isSwimming ? 1.48 : 1.66);
  const wiggle = isSwimming ? Math.sin(time * 16) * 5.2 : 0;

  // Soft contact shadow on snow
  if (!isSwimming) {
    ctx.fillStyle = 'rgba(65, 105, 145, 0.28)';
    ctx.beginPath();
    ctx.ellipse(1.5, 3, 19, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Dark mottled dorsal silhouette (never belly-up!) + swept fore-flippers + sculling hind flippers
  ctx.save();
  ctx.globalAlpha *= 1 - xrayAlpha * 0.7;

  // Swept-back fore-flippers (tucked for speed while swimming)
  ctx.fillStyle = isSwimming ? '#2b3a4a' : '#3d4c5c';
  for (const side of [-1, 1] as const) {
    ctx.beginPath();
    ctx.moveTo(7, side * 5.2);
    ctx.quadraticCurveTo(2, side * (isSwimming ? 11.2 : 9.4), -4, side * (isSwimming ? 8.8 : 7.8));
    ctx.quadraticCurveTo(0, side * 6.0, 2, side * 5.2);
    ctx.closePath();
    ctx.fill();
  }

  // Dorsal body gradient: deep charcoal-slate along spine -> softer silver-gray flanks
  const bodyGrad = ctx.createLinearGradient(0, -8, 0, 8);
  bodyGrad.addColorStop(0, isSwimming ? '#55687a' : '#647789');
  bodyGrad.addColorStop(0.45, isSwimming ? '#2c3c4c' : '#3a4a5a');
  bodyGrad.addColorStop(0.55, isSwimming ? '#263544' : '#354555');
  bodyGrad.addColorStop(1, isSwimming ? '#55687a' : '#647789');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(17, 0);
  ctx.quadraticCurveTo(10, -7.8, -6, -5.8);
  ctx.lineTo(-20.5, wiggle - 5.4);
  ctx.lineTo(-16.5, wiggle);
  ctx.lineTo(-20.5, wiggle + 5.4);
  ctx.lineTo(-6, 5.8);
  ctx.quadraticCurveTo(10, 7.8, 17, 0);
  ctx.closePath();
  ctx.fill();

  // Subtle Weddell silver-gray mottling along flanks (keeps dark dorsal spine clearly right-side-up)
  ctx.fillStyle = isSwimming ? 'rgba(186, 206, 224, 0.36)' : 'rgba(203, 218, 232, 0.44)';
  for (const [mx, my, rx, ry] of [
    [-4, -4.1, 2.8, 1.2],
    [3, -4.4, 2.4, 1.1],
    [-2, 4.2, 2.7, 1.2],
    [4, 4.0, 2.2, 1.0],
    [-8, -2.8, 2.0, 1.0],
    [-7, 3.0, 2.1, 1.0],
  ] as const) {
    ctx.beginPath();
    ctx.ellipse(mx, my, rx, ry, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Wet glistening dorsal highlight when cutting through the water
  if (isSwimming) {
    ctx.strokeStyle = 'rgba(235, 248, 255, 0.24)';
    ctx.lineWidth = 0.85;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(10, -1.6);
    ctx.quadraticCurveTo(1, -2.5, -8, -1.2);
    ctx.stroke();
  }

  // Rounded dark-backed head & alert eyes
  ctx.fillStyle = isSwimming ? '#314152' : '#3f4f60';
  ctx.beginPath();
  ctx.arc(14.5, 0, 4.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0a121e';
  ctx.beginPath();
  ctx.arc(16.2, -1.9, 1.0, 0, Math.PI * 2);
  ctx.arc(16.2, 1.9, 1.0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Radiographic Glass X-Ray inside Weddell Seal
  if (xrayAlpha > 0.04) {
    ctx.save();
    ctx.globalAlpha = xrayAlpha;
    ctx.fillStyle = 'rgba(34, 211, 238, 0.22)';
    ctx.strokeStyle = 'rgba(138, 232, 255, 0.85)';
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.ellipse(0, 0, 15, 6.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const sealRate = ep.sealState === 'swimming' ? 8.2 : 3.8;
    const hb = 1 + 0.24 * Math.sin(time * sealRate);
    ctx.fillStyle = '#ff3b5c';
    ctx.beginPath();
    ctx.arc(4.5, 0, 2.3 * hb, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Soft frosty breath-mist puff in cold -1.8°C Antarctic air while on ice
  if (ep.sealState !== 'swimming') {
    const puff = (time * 0.45) % 1;
    if (puff < 0.65) {
      const pa = Math.sin((puff / 0.65) * Math.PI) * 0.46;
      ctx.fillStyle = `rgba(240, 249, 255, ${pa})`;
      ctx.beginPath();
      ctx.arc(20 + puff * 12, -puff * 4.5, 2.0 + puff * 4.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}


/** Draws the Ch 2–3 Left-Docked Side-Profile X-Ray Wave-Lift inset cleanly below the Mission Card. */
export function drawSideProfileWaveInset(
  ctx: CanvasRenderingContext2D,
  rctx: EpisodeRenderContext,
  ep: OrcaWaveWashState,
  viewportWidth: number,
  viewportHeight: number,
  xrayAlpha: number
): void {
  const baseAlpha = ctx.globalAlpha; // callers fade insets during the 2× Inspect Zoom
  const insetW = 248;
  const insetH = 118;
  const x = 16;
  const y = isLandscapePhone(viewportWidth, viewportHeight) ? 54 : Math.min(302, Math.max(250, viewportHeight - 280));

  ctx.save();
  ctx.globalAlpha = baseAlpha * 0.96;

  ctx.fillStyle = 'rgba(4, 15, 34, 0.88)';
  ctx.strokeStyle = xrayAlpha > 0.12 ? 'rgba(56, 232, 255, 0.78)' : 'rgba(125, 226, 248, 0.45)';
  ctx.lineWidth = 1.25;
  rctx.roundRect(ctx, x, y, insetW, insetH, 14);
  ctx.fill();
  ctx.stroke();

  // Header label
  ctx.font = '700 9.5px "Outfit", Plus Jakarta Sans, sans-serif';
  ctx.fillStyle = xrayAlpha > 0.12 ? '#38e8ff' : '#93e6ff';
  ctx.textAlign = 'left';
  ctx.fillText(
    xrayAlpha > 0.12 ? 'SIDE-VIEW X-RAY • WAVE LIFT' : 'SIDE-VIEW • WAVE LIFT',
    x + 11,
    y + 16
  );

  const waterY = y + 60;
  const leftX = x + 12;
  const rightX = x + insetW - 12;

  // Water fill below surface line
  ctx.fillStyle = 'rgba(14, 116, 144, 0.24)';
  ctx.fillRect(leftX, waterY, rightX - leftX, y + insetH - waterY - 10);

  // Constructive wave profile curve
  const waveNormX = Math.max(0.15, Math.min(0.85, (ep.waveCrestX + 260) / 480));
  const crestScreenX = leftX + waveNormX * (rightX - leftX);
  const ampPx = ep.waveActive ? Math.min(22, ep.waveAmplitudeM * 8.5) : 2;
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let px = leftX; px <= rightX; px += 4) {
    const dist = (px - crestScreenX) / 22;
    const wy = waterY - ampPx * Math.exp(-dist * dist);
    if (px === leftX) ctx.moveTo(px, wy);
    else ctx.lineTo(px, wy);
  }
  ctx.stroke();

  // Miniature tilting & shrinking tabular floe in cross-section
  const floeCenterX = x + insetW * 0.68;
  const floeW = Math.max(30, 68 * (ep.floeRemainingPct / 100));
  const tiltRad = (ep.floeTiltDeg * Math.PI) / 180;
  ctx.save();
  ctx.translate(floeCenterX, waterY - 2);
  ctx.rotate(-tiltRad * 0.65);
  ctx.fillStyle = '#0891b2';
  ctx.fillRect(-floeW * 0.5, 0, floeW, 11);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(-floeW * 0.5, -5, floeW, 6);
  if (ep.sealState !== 'swimming' && ep.sealState !== 'escaped') {
    ctx.fillStyle = '#64748b';
    ctx.beginPath();
    ctx.ellipse(2, -8, 6.5, 3, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Diving sub-ice orca silhouette in the inset
  const leadZ = ep.pod[0]?.z ?? -1.5;
  const orcaX = leftX + Math.max(0.12, Math.min(0.82, ((ep.pod[0]?.x ?? -120) + 310) / 520)) * (rightX - leftX);
  const orcaY = waterY + Math.min(34, Math.max(6, -leadZ * 3.5));
  ctx.fillStyle = '#22d3ee';
  ctx.beginPath();
  ctx.ellipse(orcaX, orcaY, 13, 4.2, leadZ < -3 ? 0.25 : 0, 0, Math.PI * 2);
  ctx.fill();

  // Footer metric readout (throttled to ≤ 2 Hz per Q8 / M4)
  const footerNowSec = rctx.sceneTimeSec ?? 0;
  const footerCtxKey = rctx.sceneCtxKey ?? ep.kind;
  const footerRaw = `Crest +${ep.waveAmplitudeM.toFixed(1)} m  •  Tilt ${Math.round(ep.floeTiltDeg)}°  •  Floe ${Math.round(ep.floeRemainingPct)}%`;
  const footerText = canvasPanelCadence.sample(`${footerCtxKey}|orca:wave`, footerRaw, footerNowSec, footerCtxKey);
  ctx.font = '600 9.5px Plus Jakarta Sans, sans-serif';
  ctx.fillStyle = '#e0f2fe';
  ctx.fillText(footerText, x + 11, y + insetH - 12);

  ctx.restore();
}


/** Traces a closed polygon path from `(x, y)` vertices with optional translation offsets. */
export function tracePolygon(
  ctx: CanvasRenderingContext2D,
  pts: ReadonlyArray<{ x: number; y: number }>,
  offsetX = 0,
  offsetY = 0
): void {
  if (pts.length === 0) return;
  ctx.beginPath();
  ctx.moveTo(pts[0]!.x + offsetX, pts[0]!.y + offsetY);
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(pts[i]!.x + offsetX, pts[i]!.y + offsetY);
  }
  ctx.closePath();
}


/** Draws an organic undulating Antarctic Peninsula shoreline, sastrugi fast ice, continuous mountain massif & Adélie penguins. */
export function drawOrganicAntarcticCoast(
  ctx: CanvasRenderingContext2D,
  coastBaseX: number,
  viewportWidth: number,
  viewportHeight: number,
  seed: number,
  time: number
): void {
  const pts: Array<{ x: number; y: number; ny: number }> = [];
  const steps = 34;
  for (let i = 0; i <= steps; i++) {
    const ny = i / steps;
    const coves =
      Math.sin(ny * 6.8 + 0.7 + seed * 0.01) * 24 +
      Math.sin(ny * 15.5 + 2.3) * 10 +
      Math.sin(ny * 31.0 + 4.1) * 4.2;
    pts.push({ x: coastBaseX + coves, y: -28 + ny * (viewportHeight + 56), ny });
  }

  const traceSmoothCoast = (oxFn: (pt: { x: number; y: number; ny: number }) => number, oy = 0): void => {
    ctx.beginPath();
    ctx.moveTo(pts[0]!.x + oxFn(pts[0]!), pts[0]!.y + oy);
    for (let i = 1; i < pts.length - 1; i++) {
      const p1 = pts[i]!;
      const p2 = pts[i + 1]!;
      const x1 = p1.x + oxFn(p1);
      const y1 = p1.y + oy;
      const mx = (x1 + p2.x + oxFn(p2)) * 0.5;
      const my = (y1 + p2.y + oy) * 0.5;
      ctx.quadraticCurveTo(x1, y1, mx, my);
    }
    const last = pts[pts.length - 1]!;
    ctx.lineTo(last.x + oxFn(last), last.y + oy);
    ctx.lineTo(viewportWidth + 48, viewportHeight + 48);
    ctx.lineTo(viewportWidth + 48, -48);
    ctx.closePath();
  };

  // 2-tier organic underwater turquoise shelves (wider in sheltered coves, tighter at headlands)
  ctx.fillStyle = 'rgba(14, 165, 233, 0.22)';
  traceSmoothCoast((pt) => -28 - Math.sin(pt.ny * 9.5 + 1.2) * 10, 9);
  ctx.fill();

  ctx.fillStyle = 'rgba(34, 211, 238, 0.36)';
  traceSmoothCoast((pt) => -13 - Math.sin(pt.ny * 11.2 + 0.4) * 5, 4);
  ctx.fill();

  // Subtle shoreline foam rim
  ctx.strokeStyle = `rgba(224, 247, 255, ${0.34 + Math.sin(time * 2.1) * 0.08})`;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(pts[0]!.x - 7, pts[0]!.y + 2);
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i]!.x + pts[i + 1]!.x) * 0.5 - 7;
    const my = (pts[i]!.y + pts[i + 1]!.y) * 0.5 + 2;
    ctx.quadraticCurveTo(pts[i]!.x - 7, pts[i]!.y + 2, mx, my);
  }
  ctx.stroke();

  // ~75° icy-blue glacial cliff freeboard
  ctx.fillStyle = '#79bddf';
  traceSmoothCoast(() => -3, 7);
  ctx.fill();

  // Sunlit warm-to-cool undulating fast-ice plateau
  const landGrad = ctx.createLinearGradient(coastBaseX - 18, 0, viewportWidth, viewportHeight * 0.72);
  landGrad.addColorStop(0, '#fffaf0');
  landGrad.addColorStop(0.28, '#e6f2fc');
  landGrad.addColorStop(0.68, '#c9e0f4');
  landGrad.addColorStop(1, '#aacae8');
  ctx.fillStyle = landGrad;
  traceSmoothCoast(() => 0, 0);
  ctx.fill();

  // Clip inside fast-ice plateau for sastrugi snowdrifts, glacial crevasses & continuous mountain massif
  ctx.save();
  traceSmoothCoast(() => 0, 0);
  ctx.clip();

  // Sweeping wind-carved snowdrifts across the coastal shelf
  for (let d = 0; d < 7; d++) {
    const dy = viewportHeight * (0.06 + d * 0.145);
    const driftGrad = ctx.createLinearGradient(coastBaseX, dy - 24, coastBaseX + 170, dy + 32);
    driftGrad.addColorStop(0, 'rgba(255, 250, 240, 0.48)');
    driftGrad.addColorStop(0.55, 'rgba(165, 198, 230, 0.20)');
    driftGrad.addColorStop(1, 'rgba(128, 168, 210, 0)');
    ctx.fillStyle = driftGrad;
    ctx.beginPath();
    ctx.moveTo(coastBaseX - 24, dy);
    ctx.bezierCurveTo(
      coastBaseX + 42,
      dy - 20 + Math.sin(d * 2.1) * 10,
      coastBaseX + 120,
      dy + 22 + Math.cos(d * 1.7) * 10,
      viewportWidth + 20,
      dy - 8
    );
    ctx.lineTo(viewportWidth + 20, dy + 34);
    ctx.bezierCurveTo(
      coastBaseX + 115,
      dy + 50,
      coastBaseX + 44,
      dy + 14,
      coastBaseX - 24,
      dy + 26
    );
    ctx.closePath();
    ctx.fill();
  }

  // Subtle curved glacial crevasse seams near the calving edge
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.30)';
  ctx.lineWidth = 1.4;
  for (let c = 0; c < 5; c++) {
    const cy = viewportHeight * (0.14 + c * 0.18);
    const cx0 = coastBaseX + 16 + (c % 2) * 14;
    ctx.beginPath();
    ctx.moveTo(cx0, cy - 20);
    ctx.quadraticCurveTo(cx0 + 13, cy, cx0 + 4, cy + 26);
    ctx.stroke();
  }

  // Continuous undulating Antarctic Peninsula mountain massif (flowing organic ridges)
  const drawOrganicMassif = (
    baseX: number,
    cy: number,
    spanY: number,
    reliefX: number,
    mSeed: number
  ): void => {
    const crest: Array<{ x: number; y: number; arch: number }> = [];
    const nSeg = 9;
    for (let i = 0; i <= nSeg; i++) {
      const u = i / nSeg;
      const arch = Math.sin(u * Math.PI);
      const skew = Math.sin(u * Math.PI * 2 + mSeed) * 0.18;
      const jag = (orcaSceneHash(mSeed * 37 + i * 11) - 0.5) * 15;
      const px = baseX - arch * reliefX * (0.85 + skew) + jag * 0.5;
      const py = cy + (u - 0.5) * spanY + jag * 0.35;
      crest.push({ x: px, y: py, arch });
    }
    const cLast = crest[crest.length - 1]!;

    // Soft SE cast shadow onto the snow shelf
    ctx.fillStyle = 'rgba(72, 108, 150, 0.16)';
    ctx.beginPath();
    ctx.moveTo(crest[0]!.x + 12, crest[0]!.y + 8);
    for (let i = 1; i < crest.length; i++) {
      ctx.lineTo(crest[i]!.x + 26 + crest[i]!.arch * 24, crest[i]!.y + 16);
    }
    ctx.lineTo(viewportWidth + 40, cy + spanY * 0.62);
    ctx.lineTo(viewportWidth + 40, cy - spanY * 0.55);
    ctx.closePath();
    ctx.fill();

    // Sunlit NW snow-covered slope (warm golden-hour rose-cream blending softly into fast ice)
    const nwGrad = ctx.createLinearGradient(
      baseX - reliefX * 1.45,
      cy - spanY * 0.3,
      baseX + 10,
      cy + spanY * 0.25
    );
    nwGrad.addColorStop(0, 'rgba(234, 245, 255, 0.10)');
    nwGrad.addColorStop(0.35, '#fae7d4');
    nwGrad.addColorStop(0.78, '#fdecdb');
    nwGrad.addColorStop(1, '#f3d2b6');
    ctx.fillStyle = nwGrad;
    ctx.beginPath();
    ctx.moveTo(crest[0]!.x, crest[0]!.y);
    for (let i = 1; i < crest.length; i++) {
      const prev = crest[i - 1]!;
      const cur = crest[i]!;
      ctx.quadraticCurveTo(prev.x, prev.y, (prev.x + cur.x) * 0.5, (prev.y + cur.y) * 0.5);
    }
    ctx.lineTo(cLast.x, cLast.y);
    for (let i = crest.length - 1; i >= 0; i--) {
      const cur = crest[i]!;
      const footPush = cur.arch * (reliefX * 0.92) + 16 + Math.sin(i * 1.7 + mSeed) * 9;
      ctx.lineTo(cur.x - footPush, cur.y + (i === crest.length - 1 ? 12 : i === 0 ? -10 : 4));
    }
    ctx.closePath();
    ctx.fill();

    // Shadowed SE glacial face (cool slate-cobalt-indigo following the meandering ridge spine)
    const seGrad = ctx.createLinearGradient(
      baseX - reliefX,
      cy - spanY * 0.2,
      viewportWidth + 20,
      cy + spanY * 0.45
    );
    seGrad.addColorStop(0, '#5a7ea8');
    seGrad.addColorStop(0.45, '#42648c');
    seGrad.addColorStop(0.85, '#6d91b8');
    seGrad.addColorStop(1, '#9ab9d8');
    ctx.fillStyle = seGrad;
    ctx.beginPath();
    ctx.moveTo(crest[0]!.x, crest[0]!.y);
    for (let i = 1; i < crest.length; i++) {
      const prev = crest[i - 1]!;
      const cur = crest[i]!;
      ctx.quadraticCurveTo(prev.x, prev.y, (prev.x + cur.x) * 0.5, (prev.y + cur.y) * 0.5);
    }
    ctx.lineTo(cLast.x, cLast.y);
    for (let i = crest.length - 1; i >= 0; i--) {
      const cur = crest[i]!;
      const seSpread = 32 + cur.arch * (reliefX * 1.2) + Math.cos(i * 1.9 + mSeed) * 12;
      ctx.lineTo(cur.x + seSpread, cur.y + 10);
    }
    ctx.closePath();
    ctx.fill();

    // Exposed dark Antarctic basalt / granite nunatak rock ribs on wind-scoured faces
    for (let r = 2; r <= 6; r += 2) {
      const pt = crest[r];
      if (!pt || pt.arch < 0.45) continue;
      ctx.fillStyle = r === 4 ? '#2e4057' : '#3d536d';
      ctx.beginPath();
      ctx.moveTo(pt.x + 1, pt.y - 5);
      ctx.lineTo(pt.x + 12 + pt.arch * 11, pt.y + 4);
      ctx.lineTo(pt.x + 19 + pt.arch * 13, pt.y + 15);
      ctx.lineTo(pt.x + 7, pt.y + 11);
      ctx.lineTo(pt.x + 2, pt.y + 3);
      ctx.closePath();
      ctx.fill();
    }

    // Crisp warm sunlit rim along the meandering ridge crest
    ctx.strokeStyle = 'rgba(255, 249, 238, 0.72)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(crest[0]!.x, crest[0]!.y);
    for (let i = 1; i < crest.length; i++) {
      const prev = crest[i - 1]!;
      const cur = crest[i]!;
      ctx.quadraticCurveTo(prev.x, prev.y, (prev.x + cur.x) * 0.5, (prev.y + cur.y) * 0.5);
    }
    ctx.stroke();
  };

  const landStripW = Math.max(96, viewportWidth - coastBaseX);
  const ridgeAnchorX = Math.min(viewportWidth - 10, coastBaseX + Math.min(126, landStripW * 0.68));
  drawOrganicMassif(ridgeAnchorX + 10, viewportHeight * 0.14, viewportHeight * 0.36, Math.min(44, landStripW * 0.34), 1.4);
  drawOrganicMassif(ridgeAnchorX - 4, viewportHeight * 0.48, viewportHeight * 0.44, Math.min(54, landStripW * 0.40), 3.7);
  drawOrganicMassif(ridgeAnchorX + 8, viewportHeight * 0.84, viewportHeight * 0.38, Math.min(46, landStripW * 0.35), 6.2);

  ctx.restore();

  // Crisp sunlit calving-edge highlight along the organic shoreline
  ctx.strokeStyle = 'rgba(255, 249, 235, 0.90)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(pts[0]!.x, pts[0]!.y);
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i]!.x + pts[i + 1]!.x) * 0.5;
    const my = (pts[i]!.y + pts[i + 1]!.y) * 0.5;
    ctx.quadraticCurveTo(pts[i]!.x, pts[i]!.y, mx, my);
  }
  ctx.stroke();

  // Tiny Adélie penguins watching safely from sheltered coves on the coastal fast ice
  const penguinSpots: ReadonlyArray<readonly [number, number, number]> = [
    [coastBaseX + 34, viewportHeight * 0.25, 0.4],
    [coastBaseX + 46, viewportHeight * 0.28, 2.1],
    [coastBaseX + 36, viewportHeight * 0.72, 3.7],
  ];
  for (const [px, py, phase] of penguinSpots) {
    if (px > viewportWidth - 20) continue;
    const waddle = Math.sin(time * 2.2 + phase) * 0.14;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(waddle);
    ctx.fillStyle = 'rgba(65, 105, 145, 0.35)';
    ctx.beginPath();
    ctx.ellipse(3, 3, 4.8, 2.1, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.ellipse(0, 0, 3.1, 5.0, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.ellipse(-1.0, 0.5, 1.7, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}


/** The orca episode's two inspect heroes (`EPISODE_INSPECT_GROUPS`): the lead orca and the Weddell seal. */
export const ORCA_POD_HERO: readonly EpisodeFeatureId[] = ['orca_wave_pod'];

export const ORCA_SEAL_HERO: readonly EpisodeFeatureId[] = ['orca_wave_seal'];

export function drawSideProfileOrca(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  lengthPx: number,
  pitchRad: number,
  time: number,
  xrayAlpha: number,
  tier: 'A' | 'B',
  alpha = 1,
  surfaceY?: number
): {
  melon: { x: number; y: number };
  skull: { x: number; y: number };
  heart: { x: number; y: number };
  spine: { x: number; y: number };
} {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(pitchRad);
  ctx.scale(lengthPx, lengthPx);
  ctx.globalAlpha *= alpha;

  const px = 1 / Math.max(1, lengthPx);
  const sw = Math.sin(time * 3.2) * 0.028;

  // Authentic side-profile orca silhouette: blunt rounded melon + lower jaw,
  // tall curved falcate dorsal fin, tapered peduncle, and 3/4-side horizontal flukes
  const traceBody = (): void => {
    ctx.beginPath();
    ctx.moveTo(0.45, 0.045);
    ctx.bezierCurveTo(0.495, 0.015, 0.49, -0.065, 0.4, -0.105);
    ctx.bezierCurveTo(0.28, -0.155, 0.12, -0.175, 0.01, -0.165);
    ctx.bezierCurveTo(-0.025, -0.255, -0.07, -0.345, -0.115, -0.355);
    ctx.bezierCurveTo(-0.13, -0.285, -0.125, -0.2, -0.145, -0.145);
    ctx.bezierCurveTo(-0.25, -0.11, -0.37, -0.065, -0.455, -0.022 + sw * 0.55);
    ctx.bezierCurveTo(-0.485, -0.062 + sw * 0.8, -0.525, -0.088 + sw, -0.555, -0.082 + sw);
    ctx.quadraticCurveTo(-0.525, -0.032 + sw * 0.85, -0.495, sw * 0.85);
    ctx.quadraticCurveTo(-0.525, 0.048 + sw * 0.9, -0.545, 0.095 + sw);
    ctx.bezierCurveTo(-0.505, 0.088 + sw * 0.85, -0.475, 0.052 + sw * 0.65, -0.45, 0.022 + sw * 0.55);
    ctx.bezierCurveTo(-0.34, 0.075, -0.18, 0.135, 0.02, 0.145);
    ctx.bezierCurveTo(0.2, 0.15, 0.36, 0.115, 0.45, 0.045);
    ctx.closePath();
  };

  const skinAlpha = tier === 'A' ? 1 - 0.74 * xrayAlpha : 1 - 0.65 * xrayAlpha;
  if (skinAlpha > 0.02) {
    ctx.save();
    ctx.globalAlpha *= skinAlpha;

    // Far swept-back paddle pectoral flipper (darker, behind body)
    ctx.fillStyle = '#050c16';
    ctx.beginPath();
    ctx.moveTo(0.22, 0.08);
    ctx.bezierCurveTo(0.2, 0.18, 0.11, 0.22, 0.06, 0.18);
    ctx.bezierCurveTo(0.03, 0.15, 0.08, 0.1, 0.14, 0.08);
    ctx.closePath();
    ctx.fill();

    // Base charcoal-ink body silhouette matching drawAerialOrca
    ctx.fillStyle = tier === 'A' ? '#08121e' : '#061524';
    traceBody();
    ctx.fill();

    // Body-clipped Type B1 Antarctic Orca markings & waterline shading
    ctx.save();
    traceBody();
    ctx.clip();

    // Subtle two-tone charcoal-slate dorsal cape
    ctx.fillStyle = 'rgba(38, 60, 82, 0.48)';
    ctx.beginPath();
    ctx.moveTo(0.38, -0.1);
    ctx.bezierCurveTo(0.2, -0.16, -0.05, -0.16, -0.38, -0.05);
    ctx.quadraticCurveTo(-0.18, -0.015, -0.1, -0.02);
    ctx.quadraticCurveTo(0.12, -0.015, 0.28, -0.02);
    ctx.closePath();
    ctx.fill();

    // Crisp ventral diatom-cream patch (chin -> throat -> swept-up rear flank lobe)
    ctx.fillStyle = tier === 'A' ? '#f5ebd0' : 'rgba(235, 226, 198, 0.52)';
    ctx.beginPath();
    ctx.moveTo(0.45, 0.045);
    ctx.quadraticCurveTo(0.35, 0.055, 0.26, 0.065);
    ctx.quadraticCurveTo(0.2, 0.085, 0.14, 0.095);
    ctx.quadraticCurveTo(0.03, 0.092, -0.08, 0.085);
    ctx.bezierCurveTo(-0.18, 0.04, -0.26, -0.01, -0.31, 0.015);
    ctx.quadraticCurveTo(-0.25, 0.08, -0.18, 0.125);
    ctx.bezierCurveTo(-0.02, 0.15, 0.2, 0.155, 0.45, 0.045);
    ctx.closePath();
    ctx.fill();

    // Subtle lower-edge countershading rim for 3D cylindrical roundness
    ctx.fillStyle = 'rgba(12, 32, 54, 0.24)';
    ctx.beginPath();
    ctx.moveTo(0.45, 0.045);
    ctx.bezierCurveTo(0.22, 0.145, -0.1, 0.145, -0.36, 0.06);
    ctx.lineTo(-0.36, 0.18);
    ctx.lineTo(0.5, 0.18);
    ctx.closePath();
    ctx.fill();

    // Subtle mouthline
    ctx.strokeStyle = 'rgba(4, 10, 18, 0.65)';
    ctx.lineWidth = 1.15 * px;
    ctx.beginPath();
    ctx.moveTo(0.45, 0.042);
    ctx.quadraticCurveTo(0.37, 0.048, 0.29, 0.05);
    ctx.stroke();

    // Type B1 elongated slanted diatom-gold eye patch
    ctx.fillStyle = tier === 'A' ? '#f5e4b2' : 'rgba(245, 228, 178, 0.62)';
    ctx.beginPath();
    ctx.ellipse(0.285, -0.042, 0.072, 0.024, -0.22, 0, Math.PI * 2);
    ctx.fill();

    if (tier === 'A') {
      // Small dark eye + specular dot tucked ahead/below the eye patch
      ctx.fillStyle = '#020617';
      ctx.beginPath();
      ctx.arc(0.365, 0.015, 0.01, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0.368, 0.011, 0.0038, 0, Math.PI * 2);
      ctx.fill();
    }

    // Swept-back chevron saddle patch behind the dorsal fin
    ctx.fillStyle = tier === 'A' ? 'rgba(238, 228, 200, 0.50)' : 'rgba(238, 228, 200, 0.28)';
    ctx.beginPath();
    ctx.moveTo(-0.125, -0.14);
    ctx.quadraticCurveTo(-0.19, -0.125, -0.26, -0.09);
    ctx.quadraticCurveTo(-0.225, -0.07, -0.2, -0.055);
    ctx.quadraticCurveTo(-0.24, -0.04, -0.28, -0.025);
    ctx.quadraticCurveTo(-0.205, -0.022, -0.155, -0.03);
    ctx.quadraticCurveTo(-0.14, -0.085, -0.125, -0.14);
    ctx.closePath();
    ctx.fill();

    // Submerged underwater glacial-teal veil & caustic shimmer below surfaceY (Tier A)
    if (tier === 'A' && surfaceY !== undefined) {
      ctx.save();
      ctx.scale(1 / lengthPx, 1 / lengthPx);
      ctx.rotate(-pitchRad);
      ctx.translate(-x, -y);
      ctx.beginPath();
      ctx.rect(x - lengthPx * 0.7, surfaceY, lengthPx * 1.4, lengthPx * 1.2);
      ctx.clip();
      ctx.fillStyle = 'rgba(14, 116, 144, 0.30)';
      ctx.fillRect(x - lengthPx * 0.7, surfaceY, lengthPx * 1.4, lengthPx * 1.2);
      drawDorsalCaustics(
        ctx,
        time,
        x - lengthPx * 0.5,
        x + lengthPx * 0.5,
        surfaceY,
        y + lengthPx * 0.55,
        0.28,
        2.0
      );
      ctx.restore();
    } else if (tier === 'B') {
      // Water-column depth-haze wash for submerged companion pod members
      ctx.fillStyle = 'rgba(7, 67, 99, 0.34)';
      ctx.fillRect(-0.6, -0.4, 1.2, 0.8);
    }

    ctx.restore();

    // Wet sunlit dorsal/rostrum rim highlight (top-left low golden sun)
    if (tier === 'A') {
      ctx.strokeStyle = 'rgba(255, 246, 222, 0.55)';
      ctx.lineWidth = 1.4 * px;
      ctx.beginPath();
      ctx.moveTo(0.455, -0.02);
      ctx.bezierCurveTo(0.35, -0.125, 0.16, -0.165, 0.01, -0.162);
      ctx.bezierCurveTo(-0.025, -0.245, -0.068, -0.33, -0.11, -0.348);
      ctx.stroke();
    }

    // Near swept-back paddle pectoral flipper (lighter than far, merged into shoulder)
    ctx.fillStyle = tier === 'A' ? '#08121e' : '#061524';
    ctx.beginPath();
    ctx.moveTo(0.21, 0.065);
    ctx.bezierCurveTo(0.18, 0.185, 0.06, 0.225, 0.005, 0.175);
    ctx.bezierCurveTo(-0.025, 0.14, 0.035, 0.085, 0.115, 0.06);
    ctx.closePath();
    ctx.fill();

    if (tier === 'A') {
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.35)';
      ctx.lineWidth = 1.15 * px;
      ctx.beginPath();
      ctx.moveTo(0.205, 0.072);
      ctx.bezierCurveTo(0.17, 0.172, 0.07, 0.21, 0.015, 0.172);
      ctx.stroke();
    }

    ctx.restore();
  }

  // 5-Layer Radiographic X-Ray (Tier A hero)
  if (tier === 'A' && xrayAlpha > 0.02) {
    ctx.save();
    ctx.globalAlpha *= xrayAlpha;
    ctx.fillStyle = 'rgba(92, 132, 172, 0.26)';
    traceBody();
    ctx.fill();
    ctx.strokeStyle = 'rgba(138, 232, 255, 0.82)';
    ctx.lineWidth = 2.0 * px;
    ctx.stroke();

    // Articulated spine & rib cage
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.68)';
    ctx.lineWidth = 1.9 * px;
    ctx.setLineDash([4 * px, 2 * px]);
    ctx.beginPath();
    ctx.moveTo(0.32, -0.02);
    ctx.quadraticCurveTo(0, -0.04, -0.48, sw);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.lineWidth = 1.4 * px;
    for (let i = 0; i < 6; i++) {
      const rx = 0.18 - i * 0.055;
      ctx.beginPath();
      ctx.moveTo(rx, -0.03);
      ctx.quadraticCurveTo(rx - 0.02, 0.05, rx - 0.01, 0.09);
      ctx.stroke();
    }

    // Skull & echolocation melon
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.78)';
    ctx.beginPath();
    ctx.ellipse(0.36, 0, 0.1, 0.065, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(56, 232, 255, 0.48)';
    ctx.beginPath();
    ctx.ellipse(0.4, -0.035, 0.05, 0.035, -0.15, 0, Math.PI * 2);
    ctx.fill();

    // Lungs & trachea
    ctx.strokeStyle = 'rgba(167, 139, 250, 0.72)';
    ctx.lineWidth = 1.6 * px;
    ctx.beginPath();
    ctx.moveTo(0.28, -0.01);
    ctx.lineTo(0.14, 0.01);
    ctx.stroke();
    ctx.fillStyle = 'rgba(167, 139, 250, 0.36)';
    ctx.beginPath();
    ctx.ellipse(0.08, 0.01, 0.09, 0.045, -0.08, 0, Math.PI * 2);
    ctx.fill();

    // Dorsal/cranial aorta connecting Heart -> Brain & Spine
    ctx.strokeStyle = 'rgba(255, 92, 124, 0.72)';
    ctx.lineWidth = 1.5 * px;
    ctx.beginPath();
    ctx.moveTo(0.35, -0.01);
    ctx.quadraticCurveTo(0.27, 0.02, 0.2, 0.04);
    ctx.quadraticCurveTo(0.05, -0.01, -0.25, -0.03);
    ctx.stroke();

    // Pulsing iconic heart (beatPulse in [0, 1])
    const heartBeat = 0.5 + 0.5 * Math.sin(time * 6);
    drawIconicXrayHeart(ctx, 0.2, 0.04, 0.022, heartBeat, px);
    ctx.restore();
  }

  ctx.restore();

  const cos = Math.cos(pitchRad);
  const sin = Math.sin(pitchRad);
  const toScreen = (u: number, v: number): { x: number; y: number } => ({
    x: x + (u * cos - v * sin) * lengthPx,
    y: y + (u * sin + v * cos) * lengthPx,
  });

  return {
    melon: toScreen(0.4, -0.04),
    skull: toScreen(0.35, 0),
    heart: toScreen(0.2, 0.04),
    spine: toScreen(-0.12, -0.03),
  };
}

export function drawSideProfileSeal(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scalePx: number,
  alertness: number,
  time: number,
  xrayAlpha: number
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scalePx, scalePx);

  const px = 1 / Math.max(1, scalePx);
  const lift = alertness * 0.18;
  const skinAlpha = 1 - 0.74 * xrayAlpha;

  if (skinAlpha > 0.02) {
    ctx.save();
    ctx.globalAlpha *= skinAlpha;
    const sealGrad = ctx.createLinearGradient(0, -0.2, 0, 0.15);
    sealGrad.addColorStop(0, '#475569');
    sealGrad.addColorStop(0.55, '#64748b');
    sealGrad.addColorStop(1, '#cbd5e1');
    ctx.fillStyle = sealGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, 0.48, 0.16, 0, 0, Math.PI * 2);
    ctx.fill();

    // Raised head & snout looking left toward the spy-hopping orca
    ctx.save();
    ctx.translate(-0.36, -0.08 - lift * 0.35);
    ctx.rotate(-lift);
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.ellipse(-0.06, 0, 0.16, 0.11, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#020617';
    ctx.beginPath();
    ctx.arc(-0.12, -0.02, 0.024, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-0.125, -0.027, 0.008, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Mottled Weddell coat spots
    ctx.fillStyle = 'rgba(226, 244, 255, 0.45)';
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.arc(i * 0.11, -0.04 + (i % 2) * 0.05, 0.03, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  if (xrayAlpha > 0.02) {
    ctx.save();
    ctx.globalAlpha *= xrayAlpha;
    ctx.fillStyle = 'rgba(92, 132, 172, 0.24)';
    ctx.strokeStyle = 'rgba(138, 232, 255, 0.78)';
    ctx.lineWidth = 1.8 * px;
    ctx.beginPath();
    ctx.ellipse(0, 0, 0.48, 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Articulated skull
    ctx.save();
    ctx.translate(-0.36, -0.08 - lift * 0.35);
    ctx.rotate(-lift);
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.78)';
    ctx.lineWidth = 1.5 * px;
    ctx.beginPath();
    ctx.ellipse(-0.05, 0, 0.12, 0.075, 0.1, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Spine & rib cage
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.68)';
    ctx.lineWidth = 1.7 * px;
    ctx.setLineDash([4 * px, 2 * px]);
    ctx.beginPath();
    ctx.moveTo(-0.32, -0.07 - lift * 0.25);
    ctx.quadraticCurveTo(0, -0.04, 0.42, 0.02);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.lineWidth = 1.3 * px;
    for (let i = 0; i < 5; i++) {
      const rx = -0.18 + i * 0.065;
      ctx.beginPath();
      ctx.moveTo(rx, -0.04);
      ctx.quadraticCurveTo(rx + 0.015, 0.04, rx, 0.09);
      ctx.stroke();
    }

    // Lungs
    ctx.fillStyle = 'rgba(167, 139, 250, 0.36)';
    ctx.beginPath();
    ctx.ellipse(0.04, 0.01, 0.11, 0.05, 0, 0, Math.PI * 2);
    ctx.fill();

    // Dorsal/cranial aorta connecting Heart -> Skull & Spine
    ctx.strokeStyle = 'rgba(255, 92, 124, 0.72)';
    ctx.lineWidth = 1.4 * px;
    ctx.beginPath();
    ctx.moveTo(-0.34, -0.05);
    ctx.quadraticCurveTo(-0.22, 0, -0.1, 0.02);
    ctx.quadraticCurveTo(0.08, -0.01, 0.28, 0.01);
    ctx.stroke();

    // Pulsing iconic heart
    const sealBeat = 0.5 + 0.5 * Math.sin(time * 2.6);
    drawIconicXrayHeart(ctx, -0.1, 0.02, 0.026, sealBeat, px);
    ctx.restore();
  }

  ctx.restore();
}
