import { PREY_CATALOG, WILDLIFE_CATALOG } from '../data.js';
import {
  drawBeakedWhale,
  drawBluefinTuna,
  drawElephantSeal,
  drawEmperorPenguin,
  drawLeatherbackTurtle,
  drawNarwhal,
  drawSpermWhale,
  drawWeddellSeal,
  type DiverRenderContext,
} from './divers.js';
import {
  drawCreature,
  drawPrey,
  type CreatureRenderContext,
} from './creatures.js';
import type {
  CreatureInstance,
  DiverSpecies,
  EpisodeFeatureId,
  HeroState,
  PreyInstance,
} from '../types.js';

export type PortraitTarget =
  | { kind: 'diver'; diver: DiverSpecies }
  | { kind: 'prey'; preyId: string }
  | { kind: 'creature'; creatureId: string }
  | { kind: 'episode_feature'; featureId: EpisodeFeatureId };

export interface PortraitRenderDeps {
  creatureRenderCtx: CreatureRenderContext;
  diverRenderCtx: DiverRenderContext;
  xrayAlpha: number;
  roundRect: (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number
  ) => void;
}

/** Renders a crisp procedural thumbnail of the clicked diver, prey, creature, or phenomenon into a mini-canvas. */
export function renderEntityPortrait(
  deps: PortraitRenderDeps,
  canvas: HTMLCanvasElement,
  target: PortraitTarget,
  displaySize?: { width: number; height: number }
): void {
  const cssW = 96;
  const cssH = 64;
  const outW = displaySize?.width ?? cssW;
  const outH = displaySize?.height ?? cssH;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const targetW = Math.round(outW * dpr);
  const targetH = Math.round(outH * dpr);
  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.save();
  ctx.setTransform((outW / cssW) * dpr, 0, 0, (outH / cssH) * dpr, 0, 0);
  ctx.clearRect(0, 0, cssW, cssH);

  // Rich marine backdrop (warm volcanic glow for black smokers, icy deep ocean otherwise)
  const isVent = target.kind === 'episode_feature' && target.featureId === 'black_smoker';
  const bg = ctx.createRadialGradient(cssW * 0.5, cssH * 0.45, 4, cssW * 0.5, cssH * 0.5, cssW * 0.72);
  if (isVent) {
    bg.addColorStop(0, '#361922');
    bg.addColorStop(0.6, '#131629');
    bg.addColorStop(1, '#060a14');
  } else {
    bg.addColorStop(0, '#0f446e');
    bg.addColorStop(0.62, '#082544');
    bg.addColorStop(1, '#041225');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, cssW, cssH);

  // Subtle specular water specks
  ctx.fillStyle = 'rgba(176, 232, 255, 0.25)';
  ctx.beginPath();
  ctx.arc(15, 13, 1.1, 0, Math.PI * 2);
  ctx.arc(79, 17, 1.3, 0, Math.PI * 2);
  ctx.arc(24, 51, 0.9, 0, Math.PI * 2);
  ctx.fill();

  const syntheticWhale = (): HeroState => ({
    x: 0,
    depth: 120,
    angle: 0,
    facing: 1,
    scale: 1,
    swimFreq: 0,
    jawOpen: 0,
    upsideDown: false,
    spermacetiCool: 0.4,
    vasoconstriction: 0,
    whiskerGlow: 0.65,
    spleenContraction: 0,
    trillGlow: 0.4,
    tuskPulse: 0.5,
    lungVolume: 1,
    heartPhase: 0,
    sonarFlash: 0,
    oxygen: 96,
    bpm: 36,
  });

  if (target.kind === 'diver') {
    const savedXrayAlpha = deps.xrayAlpha;
    deps.xrayAlpha = 0;
    try {
      const hero = syntheticWhale();
      const time = 1.1;
      if (target.diver === 'narwhal') {
        hero.scale = 0.29;
        drawNarwhal(ctx, deps.diverRenderCtx, hero, cssW * 0.39, cssH * 0.54, time, false, false);
      } else if (target.diver === 'whale') {
        hero.scale = 0.36;
        drawSpermWhale(ctx, deps.diverRenderCtx, hero, cssW * 0.51, cssH * 0.53, time, false, false);
      } else if (target.diver === 'weddell') {
        hero.scale = 0.44;
        drawWeddellSeal(ctx, deps.diverRenderCtx, hero, cssW * 0.54, cssH * 0.54, time, false, false);
      } else if (target.diver === 'penguin') {
        hero.scale = 0.48;
        hero.penguinPose = 'swim';
        drawEmperorPenguin(ctx, deps.diverRenderCtx, hero, cssW * 0.5, cssH * 0.54, time, false, false);
      } else if (target.diver === 'leatherback') {
        hero.scale = 0.46;
        drawLeatherbackTurtle(ctx, deps.diverRenderCtx, hero, cssW * 0.5, cssH * 0.54, time, false, false);
      } else if (target.diver === 'beaked_whale') {
        hero.scale = 0.36;
        drawBeakedWhale(ctx, deps.diverRenderCtx, hero, cssW * 0.5, cssH * 0.54, time, false, false);
      } else if (target.diver === 'bluefin_tuna') {
        hero.scale = 0.44;
        drawBluefinTuna(ctx, deps.diverRenderCtx, hero, cssW * 0.5, cssH * 0.54, time, false, false);
      } else {
        hero.scale = 0.43;
        drawElephantSeal(ctx, deps.diverRenderCtx, hero, cssW * 0.54, cssH * 0.54, time, false, false);
      }
    } finally {
      deps.xrayAlpha = savedXrayAlpha;
    }
    ctx.restore();
    return;
  }

  if (target.kind === 'prey') {
    const item = PREY_CATALOG.find((p) => p.id === target.preyId) ?? PREY_CATALOG[0]!;
    const prey: PreyInstance = {
      data: item,
      x: 0,
      depth: (item.minDepth + item.maxDepth) * 0.5,
      facing: 1,
      visible: true,
      caught: false,
      tugTimer: 0,
      inked: false,
      mantleExpand: 0.65,
      lastJetBurst: false,
      angle: 0,
    };
    const normScale = item.id.includes('squid')
      ? Math.min(0.68, 0.56 / Math.max(0.75, item.size))
      : Math.min(0.95, 0.78 / Math.max(0.6, item.size));
    ctx.save();
    ctx.translate(cssW * (item.id.includes('squid') ? 0.58 : 0.52), cssH * 0.52);
    ctx.scale(normScale, normScale);
    drawPrey(ctx, deps.creatureRenderCtx, prey, 0, 0, 1.2);
    ctx.restore();
    ctx.restore();
    return;
  }

  if (target.kind === 'creature') {
    const item = WILDLIFE_CATALOG.find((c) => c.id === target.creatureId) ?? WILDLIFE_CATALOG[0]!;
    const creature: CreatureInstance = {
      data: item,
      x: 0,
      depth: (item.minDepth + item.maxDepth) * 0.5,
      vx: Math.max(20, item.speed || 25),
      vy: 0,
      phase: 0.3,
      interacted: false,
      flashTimer: 0,
      visualPitch: 0,
    };
    const normScale = Math.max(0.55, Math.min(1.25, 22 / Math.max(12, item.size)));
    ctx.save();
    ctx.translate(cssW * 0.5, cssH * 0.52);
    ctx.scale(normScale, normScale);
    drawCreature(ctx, deps.creatureRenderCtx, creature, 0, 0, 1.4, 4.5, item.kind === 'icefish', 0);
    ctx.restore();
    ctx.restore();
    return;
  }

  // Episode feature thumbnails (Antarctic Brinicle or Hydrothermal Black Smoker)
  if (target.featureId === 'brinicle_chimney') {
    // Frozen sea-ice lid + descending translucent ice stalactite + seafloor star
    ctx.fillStyle = '#0c233a';
    ctx.fillRect(0, cssH - 12, cssW, 12);

    const iceRoof = ctx.createLinearGradient(0, 0, 0, 12);
    iceRoof.addColorStop(0, '#e8fbff');
    iceRoof.addColorStop(1, '#6ee7ff');
    ctx.fillStyle = iceRoof;
    ctx.fillRect(0, 0, cssW, 10);

    const chimneyGrad = ctx.createLinearGradient(cssW * 0.5 - 11, 10, cssW * 0.5 + 11, 10);
    chimneyGrad.addColorStop(0, 'rgba(116, 242, 255, 0.35)');
    chimneyGrad.addColorStop(0.5, 'rgba(224, 252, 255, 0.92)');
    chimneyGrad.addColorStop(1, 'rgba(56, 200, 245, 0.35)');
    ctx.fillStyle = chimneyGrad;
    ctx.beginPath();
    ctx.moveTo(cssW * 0.5 - 11, 10);
    ctx.lineTo(cssW * 0.5 - 5, cssH - 11);
    ctx.lineTo(cssW * 0.5 + 5, cssH - 11);
    ctx.lineTo(cssW * 0.5 + 11, 10);
    ctx.closePath();
    ctx.fill();

    // Frost web spread on seafloor
    const frost = ctx.createRadialGradient(cssW * 0.5, cssH - 11, 2, cssW * 0.5, cssH - 11, 26);
    frost.addColorStop(0, 'rgba(210, 250, 255, 0.85)');
    frost.addColorStop(1, 'rgba(110, 231, 255, 0)');
    ctx.fillStyle = frost;
    ctx.beginPath();
    ctx.ellipse(cssW * 0.5, cssH - 11, 26, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (
    target.featureId === 'brine_halocline' ||
    target.featureId === 'brine_eel' ||
    target.featureId === 'brine_mussels' ||
    target.featureId === 'brine_seep' ||
    target.featureId === 'brine_predator'
  ) {
    // Abyssal Brine Pool miniature portrait: dense emerald lake + glowing halocline meniscus + golden mussel rim
    const hy = cssH * 0.58;
    const lakeGrad = ctx.createLinearGradient(0, hy, 0, cssH);
    lakeGrad.addColorStop(0, '#0d423e');
    lakeGrad.addColorStop(1, '#142416');
    ctx.fillStyle = lakeGrad;
    ctx.fillRect(0, hy, cssW, cssH - hy);

    // Luminous two-liquid frontier wave
    ctx.strokeStyle = '#6ee7b7';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(4, hy);
    ctx.quadraticCurveTo(cssW * 0.3, hy - 3, cssW * 0.5, hy);
    ctx.quadraticCurveTo(cssW * 0.7, hy + 3, cssW - 4, hy);
    ctx.stroke();

    // Golden Bathymodiolus mussels along left/right rim
    ctx.fillStyle = '#b45309';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.ellipse(8 + i * 6, hy - 4 - i * 2, 4, 2.2, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(cssW - 8 - i * 6, hy - 4 - i * 2, 4, 2.2, 0.3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Rising CH₄ bubbles
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.85)';
    ctx.lineWidth = 1;
    for (const [bx, by, br] of [
      [cssW * 0.24, hy - 14, 2],
      [cssW * 0.76, hy - 18, 2.4],
      [cssW * 0.72, hy - 9, 1.5],
    ] as const) {
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (target.featureId === 'barreleye_dome' || target.featureId === 'barreleye_eyes') {
    // Barreleye miniature portrait: dark twilight fish, transparent fluid dome & glowing emerald tubular eyes
    ctx.save();
    ctx.translate(cssW * 0.44, cssH * 0.56);
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.ellipse(-8, 4, 24, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(56, 232, 255, 0.2)';
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.85)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(8, -4, 16, 13, 0, Math.PI, Math.PI * 2.1);
    ctx.lineTo(22, 4);
    ctx.lineTo(-8, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#064e3b';
    ctx.fillRect(4, -10, 8, 10);
    ctx.fillStyle = '#6ee7b7';
    ctx.beginPath();
    ctx.ellipse(8, -11, 5, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#020617';
    ctx.beginPath();
    ctx.arc(19, 3, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (target.featureId === 'barreleye_siphonophore') {
    // Colonial siphonophore miniature portrait: violet bells + trailing stinging filaments
    for (let i = 0; i < 6; i++) {
      const bx = 18 + i * 13;
      const by = 22 + Math.sin(i * 0.9) * 4;
      ctx.strokeStyle = 'rgba(244, 114, 182, 0.65)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.quadraticCurveTo(bx - 3, by + 18, bx + 2, by + 34);
      ctx.stroke();
      ctx.fillStyle = 'rgba(167, 139, 250, 0.68)';
      ctx.beginPath();
      ctx.ellipse(bx, by, 5.5, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (
    target.featureId === 'thresher_tail' ||
    target.featureId === 'thresher_pectorals' ||
    target.featureId === 'thresher_cavitation' ||
    target.featureId === 'thresher_baitball'
  ) {
    // Pelagic Thresher Shark & cavitation crescent miniature portrait
    ctx.save();
    ctx.translate(cssW * 0.46, cssH * 0.6);
    ctx.strokeStyle = 'rgba(236, 254, 255, 0.85)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(4, -6, 24, -Math.PI * 0.85, -Math.PI * 0.15);
    ctx.stroke();
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.ellipse(-2, 4, 20, 7, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-20, 0);
    ctx.quadraticCurveTo(-24, -22, 8, -24);
    ctx.stroke();
    ctx.fillStyle = '#38e8ff';
    ctx.beginPath();
    ctx.moveTo(2, 8);
    ctx.lineTo(-6, 22);
    ctx.lineTo(-10, 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  } else if (
    target.featureId === 'bluewhale_pouch' ||
    target.featureId === 'bluewhale_baleen' ||
    target.featureId === 'bluewhale_krill' ||
    target.featureId === 'bluewhale_heart'
  ) {
    // Blue whale lunge miniature portrait: open jaw, pink pouch, krill specks
    ctx.save();
    ctx.translate(cssW * 0.5, cssH * 0.52);
    ctx.fillStyle = '#5b7a99';
    ctx.beginPath();
    ctx.moveTo(-30, -2);
    ctx.quadraticCurveTo(-6, -12, 22, -6);
    ctx.lineTo(10, 0);
    ctx.lineTo(24, 12);
    ctx.quadraticCurveTo(6, 22, -8, 8);
    ctx.quadraticCurveTo(-20, 6, -30, 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f1d4d4';
    ctx.beginPath();
    ctx.moveTo(10, 2);
    ctx.lineTo(22, 12);
    ctx.quadraticCurveTo(6, 20, -6, 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fb7185';
    for (let i = 0; i < 7; i++) {
      ctx.fillRect(26 + (i % 3) * 5, -6 + i * 3, 3, 1.5);
    }
    if (target.featureId === 'bluewhale_heart') {
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(-4, 0, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  } else if (
    target.featureId === 'iguana_body' ||
    target.featureId === 'iguana_claws' ||
    target.featureId === 'iguana_salt_gland' ||
    target.featureId === 'iguana_algae'
  ) {
    // Marine iguana miniature portrait: charcoal lizard on black lava over emerald water
    ctx.fillStyle = '#0c5a52';
    ctx.fillRect(0, cssH * 0.62, cssW, cssH * 0.38);
    ctx.fillStyle = '#16181c';
    ctx.beginPath();
    ctx.moveTo(0, cssH * 0.58);
    ctx.lineTo(cssW * 0.75, cssH * 0.6);
    ctx.lineTo(cssW * 0.85, cssH);
    ctx.lineTo(0, cssH);
    ctx.closePath();
    ctx.fill();
    if (target.featureId === 'iguana_algae') {
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      for (let i = 0; i < 6; i++) {
        const bx = cssW * (0.6 + i * 0.05);
        ctx.beginPath();
        ctx.moveTo(bx, cssH * 0.95);
        ctx.quadraticCurveTo(bx + 3, cssH * 0.82, bx - 1, cssH * 0.7);
        ctx.stroke();
      }
    }
    ctx.save();
    ctx.translate(cssW * 0.42, cssH * 0.52);
    ctx.fillStyle = '#22262b';
    ctx.beginPath();
    ctx.moveTo(-32, 2);
    ctx.quadraticCurveTo(-12, -2, -6, -4);
    ctx.quadraticCurveTo(6, -9, 16, -6);
    ctx.quadraticCurveTo(24, -4, 23, 1);
    ctx.lineTo(10, 3);
    ctx.quadraticCurveTo(-6, 6, -32, 3);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#16191c';
    for (let i = 0; i < 8; i++) {
      const sx = -6 + i * 2.6;
      ctx.beginPath();
      ctx.moveTo(sx, -6 + Math.abs(i - 4) * 0.3);
      ctx.lineTo(sx - 1, -10);
      ctx.lineTo(sx - 2, -6);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(160, 64, 40, 0.6)';
    ctx.beginPath();
    ctx.ellipse(2, -2, 5, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e7c86a';
    ctx.beginPath();
    ctx.arc(18, -4, 1.4, 0, Math.PI * 2);
    ctx.fill();
    if (target.featureId === 'iguana_salt_gland') {
      ctx.fillStyle = '#f8fafc';
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.arc(28 + i * 3, -6 - (i % 2) * 3, 1.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (target.featureId === 'iguana_claws') {
      ctx.strokeStyle = '#d6d3d1';
      ctx.lineWidth = 1;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo(10 + i * 1.5, 4);
        ctx.quadraticCurveTo(12 + i * 1.5, 7, 14 + i * 1.5, 6);
        ctx.stroke();
      }
    }
    ctx.restore();
  } else if (
    target.featureId === 'swordfish_heater' ||
    target.featureId === 'swordfish_eye' ||
    target.featureId === 'swordfish_bill' ||
    target.featureId === 'swordfish_squid'
  ) {
    // Swordfish miniature portrait: dark twilight water, the fish or a glowing squid
    const bg = ctx.createLinearGradient(0, 0, 0, cssH);
    bg.addColorStop(0, '#1e1b4b');
    bg.addColorStop(1, '#05040f');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, cssW, cssH);
    ctx.save();
    ctx.translate(cssW * 0.5, cssH * 0.52);
    if (target.featureId === 'swordfish_squid') {
      ctx.rotate(-0.3);
      ctx.strokeStyle = 'rgba(251, 207, 232, 0.6)';
      ctx.lineWidth = 1.2;
      for (let k = 0; k < 5; k++) {
        ctx.beginPath();
        ctx.moveTo(-8, (k - 2) * 1.5);
        ctx.quadraticCurveTo(-16, (k - 2) * 2.5, -22, (k - 2) * 1.2);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(244, 114, 182, 0.6)';
      ctx.beginPath();
      ctx.ellipse(2, 0, 11, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      for (let k = 0; k < 4; k++) {
        ctx.fillStyle = 'rgba(34, 211, 238, 0.35)';
        ctx.beginPath();
        ctx.arc(-5 + k * 4.5, k % 2 ? -1.5 : 1.5, 2.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#cffafe';
        ctx.beginPath();
        ctx.arc(-5 + k * 4.5, k % 2 ? -1.5 : 1.5, 0.9, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      const zoom = target.featureId === 'swordfish_bill' ? 0.8 : 1.25;
      const shift = target.featureId === 'swordfish_bill' ? -6 : -12;
      ctx.translate(shift, 0);
      ctx.scale(zoom, zoom);
      ctx.fillStyle = '#4b4a63';
      ctx.beginPath();
      ctx.moveTo(14, -1.5);
      ctx.lineTo(44, 0);
      ctx.lineTo(14, 1);
      ctx.closePath();
      ctx.fill();
      const body = ctx.createLinearGradient(0, -8, 0, 7);
      body.addColorStop(0, '#2e1a45');
      body.addColorStop(0.5, '#6b5b8a');
      body.addColorStop(1, '#d9dceb');
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.moveTo(15, -1.5);
      ctx.bezierCurveTo(10, -7, -6, -8, -20, -4);
      ctx.lineTo(-30, -1);
      ctx.lineTo(-30, 1);
      ctx.bezierCurveTo(-18, 4, 4, 7, 15, 1.5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#3b2552';
      ctx.beginPath();
      ctx.moveTo(7, -6);
      ctx.quadraticCurveTo(5, -14, 0, -17);
      ctx.quadraticCurveTo(1, -10, -2, -7);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-29, 0);
      ctx.lineTo(-37, -10);
      ctx.lineTo(-33, 0);
      ctx.lineTo(-37, 10);
      ctx.closePath();
      ctx.fill();
      if (target.featureId === 'swordfish_heater') {
        const hg = ctx.createRadialGradient(9, -3, 0.5, 9, -3, 6);
        hg.addColorStop(0, '#fde047');
        hg.addColorStop(0.5, '#ef4444');
        hg.addColorStop(1, 'rgba(239, 68, 68, 0)');
        ctx.fillStyle = hg;
        ctx.beginPath();
        ctx.arc(9, -3, 6, 0, Math.PI * 2);
        ctx.fill();
      }
      if (target.featureId === 'swordfish_eye') {
        ctx.fillStyle = 'rgba(251, 191, 36, 0.35)';
        ctx.beginPath();
        ctx.arc(11.5, -1.5, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#c7d2fe';
      ctx.beginPath();
      ctx.arc(11.5, -1.5, 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1e3a8a';
      ctx.beginPath();
      ctx.arc(11.8, -1.5, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  } else if (
    target.featureId === 'gannet_airbags' ||
    target.featureId === 'gannet_beak_skull' ||
    target.featureId === 'gannet_wings' ||
    target.featureId === 'gannet_baitball'
  ) {
    // Cape Gannet & Sardine Run miniature portrait
    ctx.save();
    const skySea = ctx.createLinearGradient(0, 0, 0, cssH);
    skySea.addColorStop(0, '#1d6fa5');
    skySea.addColorStop(0.46, '#7dd3fc');
    skySea.addColorStop(0.5, '#0e7490');
    skySea.addColorStop(1, '#041d36');
    ctx.fillStyle = skySea;
    ctx.fillRect(0, 0, cssW, cssH);

    if (target.featureId === 'gannet_baitball') {
      for (let i = 0; i < 14; i++) {
        const ang = (i / 14) * Math.PI * 2;
        const sx = cssW * 0.5 + Math.cos(ang) * (10 + (i % 3) * 6);
        const sy = cssH * 0.56 + Math.sin(ang) * (6 + (i % 2) * 5);
        ctx.fillStyle = 'rgba(224, 242, 254, 0.92)';
        ctx.beginPath();
        ctx.ellipse(sx, sy, 6.5, 2.1, -0.2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      ctx.translate(cssW * 0.5, cssH * 0.5);
      ctx.rotate(target.featureId === 'gannet_wings' ? 0.25 : 0.72);
      // White fuselage
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.ellipse(0, 0, 19, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
      // Saffron-gold crown
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.ellipse(12, -0.5, 7, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      // Slate-blue conical spear beak
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath();
      ctx.moveTo(18, -3);
      ctx.lineTo(31, 0);
      ctx.lineTo(18, 3);
      ctx.closePath();
      ctx.fill();
      // Swept wings with black tips
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.moveTo(4, -2);
      ctx.lineTo(-14, -18);
      ctx.lineTo(-10, -2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.moveTo(-6, -11);
      ctx.lineTo(-14, -18);
      ctx.lineTo(-11, -9);
      ctx.closePath();
      ctx.fill();
      if (target.featureId === 'gannet_airbags') {
        ctx.fillStyle = 'rgba(56, 232, 255, 0.55)';
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(7, 3, 7, 3.6, 0.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }
    ctx.restore();
  } else if (target.featureId === 'barreleye_prey') {
    // Twilight copepod miniature portrait
    const pg = ctx.createRadialGradient(cssW * 0.5, cssH * 0.5, 2, cssW * 0.5, cssH * 0.5, 22);
    pg.addColorStop(0, 'rgba(110, 231, 183, 0.95)');
    pg.addColorStop(1, 'rgba(110, 231, 183, 0)');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.arc(cssW * 0.5, cssH * 0.5, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ecfdf5';
    ctx.beginPath();
    ctx.ellipse(cssW * 0.5, cssH * 0.5, 8, 4, -0.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (target.featureId === 'whalefall_reef') {
    // Abyssal Whale Fall Reef: pale ivory ribs, skull, crimson Osedax plumes & golden sulfide shimmer
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, cssH - 12, cssW, 12);

    // Golden chemosynthetic aura
    const reefGlow = ctx.createRadialGradient(cssW * 0.5, cssH - 16, 4, cssW * 0.5, cssH - 16, 36);
    reefGlow.addColorStop(0, 'rgba(253, 224, 71, 0.34)');
    reefGlow.addColorStop(1, 'rgba(253, 224, 71, 0)');
    ctx.fillStyle = reefGlow;
    ctx.beginPath();
    ctx.ellipse(cssW * 0.5, cssH - 16, 36, 16, 0, 0, Math.PI * 2);
    ctx.fill();

    // Ivory arched ribs & skull silhouette
    ctx.strokeStyle = '#f1f5f9';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const rx = 24 + i * 7;
      ctx.beginPath();
      ctx.moveTo(rx, cssH - 22);
      ctx.quadraticCurveTo(rx + 4, cssH - 32, rx + 2, cssH - 11);
      ctx.stroke();
    }
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.moveTo(64, cssH - 24);
    ctx.quadraticCurveTo(78, cssH - 28, 86, cssH - 16);
    ctx.quadraticCurveTo(76, cssH - 13, 64, cssH - 15);
    ctx.closePath();
    ctx.fill();

    // Crimson Osedax plumes blooming on top of ribs
    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = 1.6;
    for (const px of [30, 44, 56]) {
      ctx.beginPath();
      ctx.moveTo(px, cssH - 26);
      ctx.lineTo(px - 3, cssH - 36);
      ctx.moveTo(px, cssH - 26);
      ctx.lineTo(px + 3, cssH - 36);
      ctx.stroke();
    }
  } else if (target.featureId === 'dvm_layer') {
    // Great Diel Vertical Migration: starry polar sky, glowing lanternfish ribbon & Phantom Seafloor echo
    const sky = ctx.createLinearGradient(0, 0, 0, cssH);
    sky.addColorStop(0, '#04091e');
    sky.addColorStop(0.55, '#1e1b4b');
    sky.addColorStop(1, '#081a38');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, cssW, cssH);

    ctx.fillStyle = 'rgba(224, 242, 254, 0.85)';
    for (const [sx, sy] of [
      [14, 10],
      [32, 7],
      [58, 12],
      [76, 8],
      [88, 16],
    ] as const) {
      ctx.beginPath();
      ctx.arc(sx, sy, 1.2, 0, Math.PI * 2);
      ctx.fill();
    }

    const band = ctx.createLinearGradient(0, cssH * 0.4, 0, cssH * 0.8);
    band.addColorStop(0, 'rgba(129, 140, 248, 0)');
    band.addColorStop(0.5, 'rgba(56, 232, 255, 0.42)');
    band.addColorStop(1, 'rgba(129, 140, 248, 0)');
    ctx.fillStyle = band;
    ctx.fillRect(0, cssH * 0.4, cssW, cssH * 0.4);

    ctx.fillStyle = '#bae6fd';
    for (let i = 0; i < 8; i++) {
      ctx.beginPath();
      ctx.ellipse(14 + i * 11, cssH * 0.58 + (i % 2 === 0 ? -4 : 4), 4, 1.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = 'rgba(253, 224, 71, 0.85)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(10, cssH * 0.62);
    ctx.quadraticCurveTo(cssW * 0.5, cssH * 0.48, cssW - 10, cssH * 0.62);
    ctx.stroke();
  } else if (target.featureId === 'bubble_net_pod') {
    // Humpback Bubble-Net Feeding: spiral bubble columns, krill baitball & ascending baleen whale
    const waterGrad = ctx.createLinearGradient(0, 0, 0, cssH);
    waterGrad.addColorStop(0, '#072a4f');
    waterGrad.addColorStop(1, '#04142b');
    ctx.fillStyle = waterGrad;
    ctx.fillRect(0, 0, cssW, cssH);

    // Rising bubble curtain arcs
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.72)';
    ctx.lineWidth = 1.3;
    for (let i = 0; i < 6; i++) {
      const bx = 24 + i * 11;
      for (let lv = 0; lv < 3; lv++) {
        ctx.beginPath();
        ctx.arc(bx, 18 + lv * 15, 2.2 - lv * 0.35, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Krill core
    ctx.fillStyle = '#fb923c';
    for (const [kx, ky] of [
      [44, 24],
      [52, 22],
      [49, 28],
      [56, 27],
    ] as const) {
      ctx.beginPath();
      ctx.ellipse(kx, ky, 3, 1.3, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Ascending humpback fluke/body + white pectoral wing
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.ellipse(cssW * 0.52, cssH * 0.68, 22, 9, -0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.moveTo(cssW * 0.48, cssH * 0.69);
    ctx.lineTo(cssW * 0.32, cssH * 0.84);
    ctx.lineTo(cssW * 0.42, cssH * 0.74);
    ctx.closePath();
    ctx.fill();
  } else if (target.featureId === 'orca_wave_pod') {
    // Aerial Type B1 Antarctic Orca Pod swimming abreast
    const sea = ctx.createLinearGradient(0, 0, 0, cssH);
    sea.addColorStop(0, '#072442');
    sea.addColorStop(1, '#020e1e');
    ctx.fillStyle = sea;
    ctx.fillRect(0, 0, cssW, cssH);

    for (const oy of [15, 29, 43, 57] as const) {
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.ellipse(cssW * 0.54, oy, 18, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.ellipse(cssW * 0.64, oy - 2.4, 3.2, 1.2, 0.2, 0, Math.PI * 2);
      ctx.ellipse(cssW * 0.64, oy + 2.4, 3.2, 1.2, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.48)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cssW * 0.7, oy);
      ctx.lineTo(cssW * 0.36, oy - 7);
      ctx.moveTo(cssW * 0.7, oy);
      ctx.lineTo(cssW * 0.36, oy + 7);
      ctx.stroke();
    }
  } else if (target.featureId === 'orca_wave_seal') {
    // Aerial Weddell Seal resting on turquoise-rimmed pack-ice floe
    const sea = ctx.createLinearGradient(0, 0, 0, cssH);
    sea.addColorStop(0, '#072442');
    sea.addColorStop(1, '#03152c');
    ctx.fillStyle = sea;
    ctx.fillRect(0, 0, cssW, cssH);

    ctx.fillStyle = 'rgba(34, 211, 238, 0.38)';
    deps.roundRect(ctx, 18, 16, cssW - 36, cssH - 30, 12);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    deps.roundRect(ctx, 24, 18, cssW - 48, cssH - 36, 10);
    ctx.fill();

    ctx.fillStyle = '#64748b';
    ctx.beginPath();
    ctx.ellipse(cssW * 0.5, cssH * 0.48, 16, 7.5, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.ellipse(cssW * 0.52, cssH * 0.48, 8, 3.6, -0.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (target.featureId === 'orca_wave_crest') {
    // Constructive soliton wave crest surging from 4 merged Kelvin wakes
    const sea = ctx.createLinearGradient(0, 0, 0, cssH);
    sea.addColorStop(0, '#072442');
    sea.addColorStop(1, '#03152c');
    ctx.fillStyle = sea;
    ctx.fillRect(0, 0, cssW, cssH);

    ctx.strokeStyle = 'rgba(103, 232, 249, 0.55)';
    ctx.lineWidth = 1.4;
    for (const wy of [16, 30, 44, 58] as const) {
      ctx.beginPath();
      ctx.moveTo(12, wy);
      ctx.lineTo(cssW * 0.6, wy);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(186, 230, 253, 0.72)';
    ctx.beginPath();
    ctx.ellipse(cssW * 0.68, cssH * 0.5, 11, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(cssW * 0.66, 10);
    ctx.quadraticCurveTo(cssW * 0.84, cssH * 0.5, cssW * 0.66, cssH - 10);
    ctx.stroke();
  } else if (target.featureId === 'orca_wave_floe') {
    // Tabular ice floe with submerged turquoise apron & glowing fracture line
    const sea = ctx.createLinearGradient(0, 0, 0, cssH);
    sea.addColorStop(0, '#072442');
    sea.addColorStop(1, '#03152c');
    ctx.fillStyle = sea;
    ctx.fillRect(0, 0, cssW, cssH);

    ctx.fillStyle = 'rgba(34, 211, 238, 0.4)';
    deps.roundRect(ctx, 14, 15, cssW - 28, cssH - 28, 12);
    ctx.fill();
    ctx.fillStyle = '#67e8f9';
    deps.roundRect(ctx, 20, 20, cssW - 40, cssH - 34, 9);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    deps.roundRect(ctx, 20, 16, cssW - 40, cssH - 36, 9);
    ctx.fill();
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(cssW * 0.42, 17);
    ctx.lineTo(cssW * 0.48, 32);
    ctx.lineTo(cssW * 0.43, 44);
    ctx.lineTo(cssW * 0.51, cssH - 21);
    ctx.stroke();
  } else if (
    target.featureId === 'mantis_saddle_spring' ||
    target.featureId === 'mantis_dactyl_club' ||
    target.featureId === 'mantis_cavitation_flash' ||
    target.featureId === 'mantis_trinocular_eyes'
  ) {
    // Peacock Mantis Shrimp miniature reef portrait
    const reefBg = ctx.createLinearGradient(0, 0, 0, cssH);
    reefBg.addColorStop(0, '#1498ad');
    reefBg.addColorStop(1, '#062a42');
    ctx.fillStyle = reefBg;
    ctx.fillRect(0, 0, cssW, cssH);

    // Emerald segmented body
    ctx.fillStyle = '#10b981';
    ctx.beginPath();
    ctx.ellipse(cssW * 0.46, cssH * 0.56, 20, 7.5, -0.05, 0, Math.PI * 2);
    ctx.fill();

    // Cobalt uropods + crimson pleopods
    ctx.fillStyle = '#2563eb';
    ctx.beginPath();
    ctx.ellipse(cssW * 0.24, cssH * 0.58, 7, 3.2, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(cssW * 0.34 + i * 6, cssH * 0.62);
      ctx.lineTo(cssW * 0.32 + i * 6, cssH * 0.72);
      ctx.stroke();
    }

    // Stalked rose-gold eyes
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.arc(cssW * 0.64, cssH * 0.39, 3.6, 0, Math.PI * 2);
    ctx.arc(cssW * 0.69, cssH * 0.41, 3.4, 0, Math.PI * 2);
    ctx.fill();

    // Dactyl club + cavitation flash highlight
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cssW * 0.56, cssH * 0.58);
    ctx.lineTo(cssW * 0.49, cssH * 0.66);
    ctx.lineTo(cssW * 0.66, cssH * 0.65);
    ctx.stroke();
    ctx.fillStyle = '#f0fdf4';
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(cssW * 0.67, cssH * 0.64, 5.5, 3.8, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (target.featureId === 'mantis_cavitation_flash') {
      const fg = ctx.createRadialGradient(cssW * 0.75, cssH * 0.63, 1, cssW * 0.75, cssH * 0.63, 14);
      fg.addColorStop(0, '#ffffff');
      fg.addColorStop(0.4, '#fde047');
      fg.addColorStop(1, 'rgba(56, 232, 255, 0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(cssW * 0.75, cssH * 0.63, 14, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (
    target.featureId === 'manta_cephalic_lobes' ||
    target.featureId === 'manta_ricochet_lobes' ||
    target.featureId === 'manta_pectoral_wings' ||
    target.featureId === 'manta_plankton_bloom'
  ) {
    // Reef Manta Ray miniature Hanifaru Bay portrait
    const bayBg = ctx.createLinearGradient(0, 0, 0, cssH);
    bayBg.addColorStop(0, '#13a8be');
    bayBg.addColorStop(1, '#05314d');
    ctx.fillStyle = bayBg;
    ctx.fillRect(0, 0, cssW, cssH);

    // Golden plankton shimmer
    ctx.fillStyle = '#ffd166';
    for (let i = 0; i < 9; i++) {
      ctx.beginPath();
      ctx.arc(10 + ((i * 19) % (cssW - 20)), 14 + ((i * 13) % (cssH - 24)), 1.6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Diamond-winged Reef Manta silhouette
    ctx.fillStyle = '#18304d';
    ctx.beginPath();
    ctx.moveTo(cssW * 0.72, cssH * 0.48);
    ctx.quadraticCurveTo(cssW * 0.5, cssH * 0.14, cssW * 0.36, cssH * 0.24);
    ctx.quadraticCurveTo(cssW * 0.34, cssH * 0.45, cssW * 0.22, cssH * 0.52);
    ctx.lineTo(cssW * 0.08, cssH * 0.54);
    ctx.lineTo(cssW * 0.24, cssH * 0.57);
    ctx.quadraticCurveTo(cssW * 0.38, cssH * 0.84, cssW * 0.54, cssH * 0.72);
    ctx.quadraticCurveTo(cssW * 0.64, cssH * 0.6, cssW * 0.72, cssH * 0.56);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#38e8ff';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Unfurled cephalic horns
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cssW * 0.71, cssH * 0.47);
    ctx.lineTo(cssW * 0.84, cssH * 0.42);
    ctx.moveTo(cssW * 0.71, cssH * 0.57);
    ctx.lineTo(cssW * 0.84, cssH * 0.62);
    ctx.stroke();
  } else if (
    target.featureId === 'electric_ray_organs' ||
    target.featureId === 'electric_ray_lorenzini' ||
    target.featureId === 'electric_ray_dipole' ||
    target.featureId === 'electric_ray_spiracles'
  ) {
    // Marbled Electric Ray miniature Sicilian sand-flat portrait
    const medBg = ctx.createLinearGradient(0, 0, 0, cssH);
    medBg.addColorStop(0, '#1485a3');
    medBg.addColorStop(0.72, '#093852');
    medBg.addColorStop(1, '#b89258');
    ctx.fillStyle = medBg;
    ctx.fillRect(0, 0, cssW, cssH);

    // Electric dipole arc
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.72)';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.ellipse(cssW * 0.52, cssH * 0.62, cssW * 0.3, cssH * 0.24, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Circular marbled electric ray silhouette
    ctx.fillStyle = '#b58b52';
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(cssW * 0.54, cssH * 0.64, cssW * 0.24, cssH * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#9d7643';
    ctx.beginPath();
    ctx.moveTo(cssW * 0.32, cssH * 0.61);
    ctx.lineTo(cssW * 0.14, cssH * 0.63);
    ctx.lineTo(cssW * 0.14, cssH * 0.66);
    ctx.lineTo(cssW * 0.32, cssH * 0.67);
    ctx.closePath();
    ctx.fill();
  } else if (
    target.featureId === 'sailfish_sail' ||
    target.featureId === 'sailfish_bill' ||
    target.featureId === 'sailfish_pack' ||
    target.featureId === 'sailfish_sardines'
  ) {
    // Sailfish miniature Caribbean surface portrait
    const bg = ctx.createLinearGradient(0, 0, 0, cssH);
    bg.addColorStop(0, '#4986b0');
    bg.addColorStop(0.26, '#38a3b6');
    bg.addColorStop(1, '#14556b');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, cssW, cssH);

    // Tall backlit sail
    ctx.fillStyle = '#1e3a8a';
    ctx.strokeStyle = '#bfdbfe';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(cssW * 0.25, cssH * 0.56);
    ctx.bezierCurveTo(cssW * 0.30, cssH * 0.22, cssW * 0.52, cssH * 0.20, cssW * 0.62, cssH * 0.56);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Sleek countershaded body & long needle bill
    ctx.fillStyle = '#0b1220';
    ctx.beginPath();
    ctx.ellipse(cssW * 0.44, cssH * 0.60, cssW * 0.24, cssH * 0.08, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cssW * 0.66, cssH * 0.60);
    ctx.lineTo(cssW * 0.88, cssH * 0.60);
    ctx.stroke();
  } else if (
    target.featureId === 'octopus_mother' ||
    target.featureId === 'octopus_optic_glands' ||
    target.featureId === 'octopus_egg_strings' ||
    target.featureId === 'octopus_hatchlings'
  ) {
    // Octopus miniature: cold teal den with a red octopus mother and pearl egg strings
    const bg = ctx.createLinearGradient(0, 0, 0, cssH);
    bg.addColorStop(0, '#2f6f73');
    bg.addColorStop(0.5, '#1d4f57');
    bg.addColorStop(1, '#0a1f27');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, cssW, cssH);
    ctx.fillStyle = '#f4efe2';
    for (let i = 0; i < 6; i++) {
      for (let k = 0; k < 4; k++) {
        ctx.beginPath();
        ctx.ellipse(cssW * (0.18 + i * 0.13), cssH * (0.1 + k * 0.08), 2.2, 3.2, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.strokeStyle = '#9c3522';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    for (let i = 0; i < 8; i++) {
      const a = 0.25 + (i / 7) * 2.6;
      ctx.beginPath();
      ctx.moveTo(cssW * 0.5, cssH * 0.66);
      ctx.quadraticCurveTo(
        cssW * 0.5 + Math.cos(a) * cssW * 0.18,
        cssH * 0.66 + Math.sin(a) * cssH * 0.18,
        cssW * 0.5 + Math.cos(a + 0.5) * cssW * 0.3,
        cssH * 0.66 + Math.sin(a + 0.5) * cssH * 0.26
      );
      ctx.stroke();
    }
    const mg = ctx.createRadialGradient(cssW * 0.46, cssH * 0.38, 2, cssW * 0.5, cssH * 0.5, cssW * 0.16);
    mg.addColorStop(0, '#ef8a66');
    mg.addColorStop(1, '#7a2618');
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.ellipse(cssW * 0.5, cssH * 0.48, cssW * 0.12, cssH * 0.17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(cssW * 0.46, cssH * 0.6, 2.4, 0, Math.PI * 2);
    ctx.arc(cssW * 0.54, cssH * 0.6, 2.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (
    target.kind === 'episode_feature' &&
    (target.featureId === 'dolphin_ring_maker' ||
      target.featureId === 'dolphin_catcher' ||
      target.featureId === 'dolphin_leaping_mullet' ||
      target.featureId === 'dolphin_mud_curtain')
  ) {
    const bg = ctx.createLinearGradient(0, 0, 0, cssH);
    bg.addColorStop(0, '#38a3b6');
    bg.addColorStop(0.75, '#16697e');
    bg.addColorStop(1, '#e7dcc6');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, cssW, cssH);
    if (target.featureId === 'dolphin_leaping_mullet') {
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.ellipse(cssW * 0.5, cssH * 0.45, cssW * 0.24, cssH * 0.1, -0.35, 0, Math.PI * 2);
      ctx.fill();
    } else if (target.featureId === 'dolphin_mud_curtain') {
      ctx.fillStyle = 'rgba(243, 235, 217, 0.85)';
      ctx.beginPath();
      ctx.ellipse(cssW * 0.5, cssH * 0.62, cssW * 0.34, cssH * 0.22, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#3b4958';
      ctx.beginPath();
      ctx.ellipse(cssW * 0.48, cssH * 0.52, cssW * 0.28, cssH * 0.12, -0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#eef2f6';
      ctx.beginPath();
      ctx.ellipse(cssW * 0.5, cssH * 0.56, cssW * 0.22, cssH * 0.06, -0.1, 0, Math.PI);
      ctx.fill();
    }
  } else if (
    target.kind === 'episode_feature' &&
    (target.featureId === 'coral_polyp_colony' ||
      target.featureId === 'coral_cryptochrome' ||
      target.featureId === 'coral_egg_bundle' ||
      target.featureId === 'coral_planula')
  ) {
    // Moonlit Great Barrier Reef backdrop
    const bg = ctx.createLinearGradient(0, 0, 0, cssH);
    bg.addColorStop(0, '#0a224c');
    bg.addColorStop(1, '#040d21');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, cssW, cssH);
    // Full moon glow
    ctx.fillStyle = '#dbeafe';
    ctx.beginPath();
    ctx.arc(cssW * 0.78, cssH * 0.22, 7, 0, Math.PI * 2);
    ctx.fill();
    if (target.featureId === 'coral_egg_bundle') {
      // Rising rose-gold egg–sperm bundles
      for (const [bx, by, r] of [[0.35, 0.66, 6], [0.52, 0.46, 9], [0.66, 0.28, 5]] as const) {
        ctx.fillStyle = '#fb7185';
        ctx.beginPath();
        ctx.arc(cssW * bx, cssH * by, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffd166';
        ctx.beginPath();
        ctx.arc(cssW * bx - r * 0.25, cssH * by - r * 0.25, r * 0.42, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (target.featureId === 'coral_planula') {
      // Ciliated planula larva settling toward coralline rock
      ctx.fillStyle = '#3b1c47';
      ctx.beginPath();
      ctx.ellipse(cssW * 0.5, cssH * 0.86, cssW * 0.34, 8, 0, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#4ade80';
      ctx.beginPath();
      ctx.ellipse(cssW * 0.5, cssH * 0.48, 12, 7, Math.PI * 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([2, 3]);
      ctx.beginPath();
      ctx.ellipse(cssW * 0.5, cssH * 0.48, 16, 10, Math.PI * 0.4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    } else {
      // Acropora branches + glowing polyp / cryptochrome ring
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#682248';
      ctx.lineWidth = 7;
      for (const [x1, y1] of [[0.28, 0.38], [0.5, 0.28], [0.72, 0.42]] as const) {
        ctx.beginPath();
        ctx.moveTo(cssW * 0.5, cssH * 0.88);
        ctx.quadraticCurveTo(cssW * ((0.5 + x1) * 0.5), cssH * 0.65, cssW * x1, cssH * y1);
        ctx.stroke();
      }
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(cssW * 0.5, cssH * 0.3, 10, 4.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.arc(cssW * 0.5, cssH * 0.24, 3.6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Volcanic seabed, basalt chimney, glowing 380°C throat, dark mineral plume
    ctx.fillStyle = '#18141c';
    ctx.fillRect(0, cssH - 12, cssW, 12);

    // Rising mineral smoke plume
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = `rgba(38, 42, 56, ${0.65 - i * 0.12})`;
      ctx.beginPath();
      ctx.arc(cssW * 0.5 + Math.sin(i * 1.3) * 4, 24 - i * 6, 8 + i * 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Chimney rock spire
    ctx.fillStyle = '#2b2530';
    ctx.beginPath();
    ctx.moveTo(cssW * 0.5 - 15, cssH - 11);
    ctx.lineTo(cssW * 0.5 - 8, 28);
    ctx.lineTo(cssW * 0.5 + 8, 28);
    ctx.lineTo(cssW * 0.5 + 16, cssH - 11);
    ctx.closePath();
    ctx.fill();

    // Superheated 380°C vent throat glow
    const glow = ctx.createRadialGradient(cssW * 0.5, 29, 1, cssW * 0.5, 29, 12);
    glow.addColorStop(0, '#fef08a');
    glow.addColorStop(0.5, '#f97316');
    glow.addColorStop(1, 'rgba(249, 115, 22, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cssW * 0.5, 29, 12, 0, Math.PI * 2);
    ctx.fill();

    // Tiny pale Yeti Crab beside chimney base
    ctx.fillStyle = '#f1f5f9';
    ctx.beginPath();
    ctx.ellipse(cssW * 0.5 + 22, cssH - 13, 5, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}
