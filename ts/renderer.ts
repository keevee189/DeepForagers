/**
 * @fileoverview Procedural HTML5 Canvas 2D renderer for DeepForagers.
 * Draws the entire polar ocean world in painter’s order:
 *   1. Ocean depth gradient & polar sky (Antarctic icebergs / Arctic Aurora Borealis + pack ice)
 *   2. Sunbeams, depth ruler lines, and drifting marine snow
 *   3. Contiguous continental-slope seafloor & Rare Ocean Episodes (Brinicle, Black Smokers, Whale Fall)
 *   4. Polar wildlife sprites, target prey, hero diver + live X-Ray physiology organs & callout pills
 *   5. Sonar/coda rings, bubbles/particles, floating popups, and abyssal vignette
 *
 * Coordinate spaces: `worldX` in horizontal px, `depth` in meters (mapped via `depthToY`),
 * and hero organs in rotated local diver space (projected via `_projectDiverPoint`).
 */

import {
  PREY_CATALOG,
  WILDLIFE_CATALOG,
  computeBathymetryBaseDepthAtX,
  computeBurglarAlarmPhase,
  computeCounterIlluminationIntensity,
  computeIcefishXrayAlpha,
  computeSeafloorRidgeOffsetPx,
} from './data.js';
import type {
  BathymetryNode,
  BrinicleState,
  BurglarAlarmPhase,
  CreatureInstance,
  DiverSpecies,
  HoveredTarget,
  HydrothermalState,
  Particle,
  PopupCallout,
  PreyInstance,
  RgbColor,
  SimulationState,
  SonarWave,
  WhaleFallState,
  WhaleState,
} from './types.js';

export type PortraitTarget =
  | { kind: 'diver'; diver: DiverSpecies }
  | { kind: 'prey'; preyId: string }
  | { kind: 'creature'; creatureId: string }
  | { kind: 'episode_feature'; featureId: 'brinicle_chimney' | 'black_smoker' | 'whalefall_reef' };

interface Snowflake {
  x: number;
  y: number;
  r: number;
  speed: number;
  drift: number;
}

interface MarineSnowParticle {
  x: number;
  y: number;
  r: number;
  alpha: number;
  hue: number;
  glow: boolean;
  phase: number;
  plane: 0 | 1 | 2;
}

interface Iceberg {
  x: number;
  width: number;
  above: number;
  below: number;
  tint: string;
}

interface SkyBird {
  x: number;
  y: number;
  speed: number;
  wingPhase: number;
  scale: number;
}

/** Linearly interpolates between `a` and `b` by `t` in `[0, 1]`. */
export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * Math.max(0, Math.min(1, t));
}

/** Linearly blends two RGB tuples into an `rgb(r, g, b)` CSS color string. */
export function lerpColor(c1: RgbColor, c2: RgbColor, t: number): string {
  const k = Math.max(0, Math.min(1, t));
  const r = Math.round(lerp(c1[0], c2[0], k));
  const g = Math.round(lerp(c1[1], c2[1], k));
  const b = Math.round(lerp(c1[2], c2[2], k));
  return `rgb(${r},${g},${b})`;
}

/** Pure ocean depth-to-gradient helper: vibrant blue (0–200m) -> twilight dark (200–1000m) -> pitch black (1000m+). */
export function computeOceanColors(cameraDepth: number): { topColor: string; botColor: string } {
  if (cameraDepth < 200) {
    const t = Math.max(0, cameraDepth) / 200;
    return {
      topColor: lerpColor([26, 182, 228], [10, 42, 92], t),
      botColor: lerpColor([10, 104, 178], [5, 18, 48], t),
    };
  }
  if (cameraDepth < 1000) {
    const t = (cameraDepth - 200) / 800;
    const eased = Math.pow(t, 0.85);
    return {
      topColor: lerpColor([10, 34, 76], [0, 0, 0], eased),
      botColor: lerpColor([4, 14, 38], [0, 0, 0], eased),
    };
  }
  return { topColor: 'rgb(0,0,0)', botColor: 'rgb(0,0,0)' };
}

/** Pure helper: depth-aware documentary lens vignette intensity (0.14 surface -> 0.52 Midnight Zone). */
export function computeVignetteAlpha(cameraDepth: number): number {
  const t = Math.max(0, Math.min(1, cameraDepth / 1000));
  return Number((0.14 + t * 0.38).toFixed(3));
}

/**
 * Ensures a head-up (angle < 0) Sperm Whale stays cleanly submerged beneath the surface wave line
 * during vertical drift sleep and its entry/exit transitions, preventing snout overhang above water.
 */
export function computeSubmergedWhaleY(
  rawWhaleY: number,
  surfaceY: number,
  angle: number,
  scale: number,
  minClearancePx = 28
): number {
  if (angle >= -0.02 || minClearancePx <= 0) return rawWhaleY;
  const sinUp = Math.max(0, -Math.sin(angle));
  const cosTilt = Math.max(0, Math.cos(angle));
  const headTopPx =
    Math.max(
      112 * sinUp + 10 * cosTilt,
      106 * sinUp + 24 * cosTilt,
      96 * sinUp + 37 * cosTilt
    ) * scale;
  const blend = Math.min(1, sinUp * 1.35);
  const minCenterY = surfaceY + blend * (headTopPx + minClearancePx);
  return Math.max(rawWhaleY, minCenterY);
}

export function depthToScreenY(
  depthMeters: number,
  cameraDepth: number,
  pxPerMeter: number,
  viewportHeight: number
): number {
  const surfaceScreenY = viewportHeight * 0.44 - cameraDepth * pxPerMeter;
  return surfaceScreenY + depthMeters * pxPerMeter;
}

/** Pure projection of the hero diver's rendered screen position (including vertical sleep submergence and 2× X-Ray zoom). */
export function computeHeroScreenPosition(
  state: SimulationState,
  viewportWidth: number,
  viewportHeight: number
): { x: number; y: number; surfaceY: number } {
  const { cameraX, cameraDepth, pxPerMeter, whale } = state;
  const surfaceY = depthToScreenY(0, cameraDepth, pxPerMeter, viewportHeight);
  const rawDiverX = whale.x - cameraX;
  const rawDiverY = depthToScreenY(whale.depth, cameraDepth, pxPerMeter, viewportHeight);

  let diverY = rawDiverY;
  if (state.diver === 'whale') {
    const inSleepColumn =
      state.isSleepDive &&
      (state.phase === 'DESCENDING' || state.phase === 'SLEEPING' || state.phase === 'ASCENDING');
    if (inSleepColumn) {
      const clearance =
        state.phase === 'ASCENDING'
          ? Math.min(1, Math.max(0, (whale.depth - 2.0) / 5.0)) * 28
          : 28;
      diverY = computeSubmergedWhaleY(rawDiverY, surfaceY, whale.angle, whale.scale || 1, clearance);
    }
  }

  let diverX = rawDiverX;
  const zoom = Math.max(1, state.heroInspectZoom ?? 1);
  if (zoom > 1.001 && viewportWidth > 0 && viewportHeight > 0) {
    const zoomT = Math.min(1, zoom - 1);
    const minX = Math.min(viewportWidth * 0.5, 250);
    const maxX = Math.max(viewportWidth * 0.5, viewportWidth - 250);
    const minY = Math.min(viewportHeight * 0.5, 165);
    const maxY = Math.max(viewportHeight * 0.5, viewportHeight - 190);
    const safeX = Math.max(minX, Math.min(maxX, diverX));
    const safeY = Math.max(minY, Math.min(maxY, diverY));
    diverX = diverX + (safeX - diverX) * zoomT;
    diverY = diverY + (safeY - diverY) * zoomT;
  }

  return { x: diverX, y: diverY, surfaceY };
}

/** Pure canvas hit-tester matching rendered screen geometry (prey, wildlife, episode features, and rotated/zoomed hero). */
export function hitTestScene(
  state: SimulationState,
  cx: number,
  cy: number,
  viewportWidth: number,
  viewportHeight: number
): HoveredTarget | null {
  const worldX = cx + state.cameraX;
  const { cameraDepth, pxPerMeter } = state;

  if (state.prey && state.prey.visible) {
    const py = depthToScreenY(state.prey.depth, cameraDepth, pxPerMeter, viewportHeight);
    if (Math.hypot(worldX - state.prey.x, cy - py) < 72 * state.prey.data.size) {
      return { kind: 'prey' };
    }
  }

  for (const c of state.creatures) {
    const sy = depthToScreenY(c.depth, cameraDepth, pxPerMeter, viewportHeight);
    if (Math.hypot(worldX - c.x, cy - sy) < Math.max(40, c.data.size + 14)) {
      return { kind: 'creature', creatureId: c.data.id };
    }
  }

  if (state.episode?.kind === 'brinicle') {
    const ep = state.episode;
    const ceilY = depthToScreenY(ep.ceilingDepth, cameraDepth, pxPerMeter, viewportHeight);
    const tipY = depthToScreenY(ep.tipDepth, cameraDepth, pxPerMeter, viewportHeight);
    if (
      Math.abs(worldX - ep.anchorX) < ep.chimneyRadiusPx + 30 &&
      cy >= Math.min(ceilY, tipY) - 18 &&
      cy <= Math.max(ceilY, tipY) + 26
    ) {
      return { kind: 'episode_feature', featureId: 'brinicle_chimney' };
    }
  } else if (state.episode?.kind === 'hydrothermal') {
    const ep = state.episode;
    const floorY = depthToScreenY(ep.seafloorDepth, cameraDepth, pxPerMeter, viewportHeight);
    if (Math.abs(worldX - ep.anchorX) < 64 && cy >= floorY - 165 && cy <= floorY + 24) {
      return { kind: 'episode_feature', featureId: 'black_smoker' };
    }
  } else if (state.episode?.kind === 'whalefall') {
    const ep = state.episode;
    const centerY =
      ep.chapter === 0
        ? depthToScreenY(ep.carcassDepth, cameraDepth, pxPerMeter, viewportHeight)
        : depthToScreenY(ep.seafloorDepth, cameraDepth, pxPerMeter, viewportHeight) - 24;
    const dxEp = (worldX - ep.anchorX) / 148;
    const dyEp = (cy - centerY) / 56;
    if (dxEp * dxEp + dyEp * dyEp <= 1) {
      return { kind: 'episode_feature', featureId: 'whalefall_reef' };
    }
  }

  // Check active hero diver in rotated local body coordinates
  const { x: hx, y: hy } = computeHeroScreenPosition(state, viewportWidth, viewportHeight);
  const dx = cx - hx;
  const dy = cy - hy;
  const cos = Math.cos(-state.whale.angle);
  const sin = Math.sin(-state.whale.angle);
  const lx = dx * cos - dy * sin;
  const ly = dx * sin + dy * cos;
  const scale = (state.whale.scale || 1) * Math.max(1, state.heroInspectZoom ?? 1);
  const rx =
    (state.diver === 'whale' ? 126 : state.diver === 'narwhal' ? 120 : state.diver === 'weddell' ? 78 : 86) *
    scale;
  const ry = (state.diver === 'seal' || state.diver === 'weddell' ? 38 : 48) * scale;
  if ((lx * lx) / (rx * rx) + (ly * ly) / (ry * ry) <= 1) {
    return { kind: 'hero' };
  }

  return null;
}

/** Inverse-scales stroke widths under `heroInspectZoom` so 2× X-Ray contours stay crisp. */
export function computeInspectStrokeWidth(baseWidth: number, inspectZoom: number): number {
  return baseWidth / Math.max(1, inspectZoom);
}

/** Computes the screen Y of the `X-RAY INSPECT • 2×` badge below the lowest organ pill. */
export function computeInspectBadgeY(
  diverY: number,
  zoomT: number,
  viewportHeight: number
): number {
  return Math.max(84, Math.min(viewportHeight - 108, diverY + 148 * zoomT + 28));
}

export class OceanRenderer {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  public width: number;
  public height: number;
  private dpr: number;

  private readonly snowflakes: Snowflake[];
  private readonly marineSnow: MarineSnowParticle[];
  private readonly icebergs: Iceberg[];
  private readonly birds: SkyBird[];
  private xrayAlpha = 1;
  private lastRenderTime = 0;
  private activeInspectZoom = 1;
  private readonly glowSpriteCache = new Map<string, HTMLCanvasElement>();
  private readonly localGradCache = new Map<string, CanvasGradient>();
  private readonly parsedRgbCache = new Map<string, readonly [number, number, number]>();
  private cachedOceanGrad: CanvasGradient | null = null;
  private cachedOceanGradKey = '';
  private cachedSkyGrad: CanvasGradient | null = null;
  private cachedSkyGradKey = '';
  private cachedVignetteGrad: CanvasGradient | null = null;
  private cachedVignetteGradKey = '';
  private cachedZoneLineGrad: CanvasGradient | null = null;
  private cachedZoneLineWidth = -1;

  /** Acquires the 2D canvas context, initializes ambient particle layers, and sizes the viewport. */
  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not acquire 2D rendering context for #ocean-canvas.');
    }
    this.ctx = context;
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.snowflakes = Array.from({ length: 55 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 1.2 + Math.random() * 2.4,
      speed: 14 + Math.random() * 26,
      drift: (Math.random() - 0.5) * 18,
    }));

    this.marineSnow = Array.from({ length: 135 }, (_, idx) => {
      const plane: 0 | 1 | 2 = idx % 3 === 0 ? 0 : idx % 3 === 1 ? 1 : 2;
      const baseR = plane === 0 ? 0.65 : plane === 1 ? 1.15 : 1.75;
      return {
        x: Math.random(),
        y: Math.random(),
        r: baseR + Math.random() * (plane === 2 ? 1.35 : 0.9),
        alpha: (plane === 0 ? 0.14 : plane === 1 ? 0.24 : 0.36) + Math.random() * 0.28,
        hue: Math.random() < 0.38 ? (Math.random() < 0.55 ? 188 : 280) : 200,
        glow: Math.random() < (plane === 2 ? 0.36 : 0.24),
        phase: Math.random() * Math.PI * 2,
        plane,
      };
    });

    this.icebergs = [
      { x: 0.12, width: 175, above: 72, below: 110, tint: '#d8f6ff' },
      { x: 0.44, width: 130, above: 54, below: 82, tint: '#c5eeff' },
      { x: 0.82, width: 215, above: 92, below: 145, tint: '#e4faff' },
    ];

    this.birds = Array.from({ length: 6 }, (_, i) => ({
      x: (i / 6) * 1.2,
      y: 0.14 + Math.random() * 0.2,
      speed: 0.02 + Math.random() * 0.015,
      wingPhase: Math.random() * Math.PI * 2,
      scale: 0.7 + Math.random() * 0.5,
    }));

    this.resize();
  }

  /** Resizes the backing canvas to match CSS viewport dimensions scaled by `devicePixelRatio` (capped at 2). */
  public resize(): void {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.cachedOceanGrad = null;
    this.cachedOceanGradKey = '';
    this.cachedSkyGrad = null;
    this.cachedSkyGradKey = '';
    this.cachedVignetteGrad = null;
    this.cachedVignetteGradKey = '';
    this.cachedZoneLineGrad = null;
    this.cachedZoneLineWidth = -1;
  }

  /** Returns a cached static local-space CanvasGradient created on demand. */
  private _getCachedGradient(key: string, factory: () => CanvasGradient): CanvasGradient {
    let grad = this.localGradCache.get(key);
    if (!grad) {
      grad = factory();
      this.localGradCache.set(key, grad);
    }
    return grad;
  }

  /** Inverse-scales local diver/organ line widths during `heroInspectZoom` to keep 2× contours sharp. */
  private _zoomStroke(baseWidth: number): number {
    return computeInspectStrokeWidth(baseWidth, this.activeInspectZoom);
  }

  /** Lazily renders and caches a 128x128 offscreen radial glow sprite for fast 2x HiDPI compositing. */
  private _getGlowSprite(colorKey: string, r: number, g: number, b: number): HTMLCanvasElement | null {
    let sprite = this.glowSpriteCache.get(colorKey);
    if (sprite) return sprite;
    const doc = this.canvas.ownerDocument ?? (typeof document !== 'undefined' ? document : null);
    if (!doc) return null;

    sprite = doc.createElement('canvas');
    sprite.width = 128;
    sprite.height = 128;
    const sctx = sprite.getContext('2d');
    if (!sctx) return null;

    const grad = sctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 1)`);
    grad.addColorStop(0.38, `rgba(${r}, ${g}, ${b}, 0.44)`);
    grad.addColorStop(0.72, `rgba(${r}, ${g}, ${b}, 0.12)`);
    grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
    sctx.fillStyle = grad;
    sctx.fillRect(0, 0, 128, 128);

    this.glowSpriteCache.set(colorKey, sprite);
    return sprite;
  }

  /** Draws a pre-rendered elliptical glow sprite centered at `(x, y)` without shadowBlur overhead. */
  private _drawGlowSprite(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    radiusX: number,
    radiusY: number,
    colorKey: string,
    r: number,
    g: number,
    b: number,
    alpha = 1
  ): void {
    if (alpha <= 0.004 || radiusX <= 0 || radiusY <= 0) return;
    const sprite = this._getGlowSprite(colorKey, r, g, b);
    if (!sprite) return;
    const tighten =
      this.activeInspectZoom > 1.001 ? 1 / (1 + (this.activeInspectZoom - 1) * 0.45) : 1;
    const rx = radiusX * tighten;
    const ry = radiusY * tighten;
    const prevAlpha = ctx.globalAlpha;
    ctx.globalAlpha = prevAlpha * Math.min(1, alpha);
    ctx.drawImage(sprite, x - rx, y - ry, rx * 2, ry * 2);
    ctx.globalAlpha = prevAlpha;
  }

  /** Parses and caches `#hex` or `rgb(...)` color strings into `[r, g, b]` tuples for glow sprites. */
  private _parseColorRgb(color: string): readonly [number, number, number] {
    const cached = this.parsedRgbCache.get(color);
    if (cached) return cached;

    let rgb: readonly [number, number, number] = [126, 249, 255];
    if (color.startsWith('#')) {
      const hex = color.slice(1);
      if (hex.length === 3) {
        rgb = [
          parseInt(hex[0]! + hex[0]!, 16),
          parseInt(hex[1]! + hex[1]!, 16),
          parseInt(hex[2]! + hex[2]!, 16),
        ];
      } else if (hex.length >= 6) {
        rgb = [
          parseInt(hex.slice(0, 2), 16),
          parseInt(hex.slice(2, 4), 16),
          parseInt(hex.slice(4, 6), 16),
        ];
      }
    } else {
      const m = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i.exec(color);
      if (m) {
        rgb = [Number(m[1]), Number(m[2]), Number(m[3])];
      }
    }
    this.parsedRgbCache.set(color, rgb);
    return rgb;
  }

  /** Convert world depth (meters) to screen Y given cameraDepth (meters). */
  public depthToY(depthMeters: number, cameraDepth: number, pxPerMeter: number): number {
    return depthToScreenY(depthMeters, cameraDepth, pxPerMeter, this.height);
  }

  /** Returns true while visual crossfades (such as X-Ray opacity) are still easing toward their target. */
  public isTransitioning(state: SimulationState): boolean {
    const xrayTarget = state.xrayMode ? 1 : 0;
    return Math.abs(this.xrayAlpha - xrayTarget) > 0.005;
  }

  /** Returns the rendered screen coordinates of the hero diver (accounting for sleep submergence and 2x X-Ray inspect framing). */
  public getHeroScreenPosition(state: SimulationState): {
    x: number;
    y: number;
    surfaceY: number;
  } {
    return computeHeroScreenPosition(state, this.width, this.height);
  }

  // ==================== MAIN FRAME RENDER PIPELINE ====================

  /** Renders one complete animation frame of the polar ocean, creatures, hero diver, and HUD overlays. */
  public render(state: SimulationState): void {
    const { ctx, width, height } = this;
    const {
      time,
      cameraX,
      cameraDepth,
      pxPerMeter,
      whale,
      prey,
      creatures,
      sonarWaves,
      particles,
      popups,
    } = state;

    ctx.clearRect(0, 0, width, height);

    // Smooth X-Ray crossfade (~0.32 s transition)
    const nowMs = typeof performance !== 'undefined' ? performance.now() : time * 1000;
    const renderDt = this.lastRenderTime > 0 ? Math.min(0.08, Math.max(0.008, (nowMs - this.lastRenderTime) / 1000)) : 0.016;
    this.lastRenderTime = nowMs;
    const xrayTarget = state.xrayMode ? 1 : 0;
    this.xrayAlpha += (xrayTarget - this.xrayAlpha) * Math.min(1, renderDt * 10);
    if (Math.abs(this.xrayAlpha - xrayTarget) < 0.005) {
      this.xrayAlpha = xrayTarget;
    }

    const surfaceY = this.depthToY(0, cameraDepth, pxPerMeter);

    // 1. Ocean background gradient (depth-aware!)
    this._drawOceanBackground(ctx, width, height, cameraDepth, surfaceY);

    // 2. Sky, Aurora, Mountains, Birds, Icebergs (when surface is visible)
    if (surfaceY > -220) {
      this._drawSkyAndSurface(ctx, width, surfaceY, time, state.diver === 'narwhal');
    }

    // 3. Sunlight God-Rays (0 – 260m)
    if (cameraDepth < 280) {
      this._drawGodRays(ctx, width, height, surfaceY, cameraDepth, time);
    }

    // 4. Subtle Depth Milestone Lines in background
    this._drawDepthMarkers(ctx, width, height, cameraDepth, pxPerMeter);

    // 5. Marine Snow & Bioluminescent Plankton
    this._drawMarineSnow(ctx, width, height, cameraX, cameraDepth, pxPerMeter, surfaceY, time);

    // 6. Expanding Sonar Waves & Midnight Zone Acoustic / 5° Laser Cone
    this._drawSonarWaves(ctx, sonarWaves, cameraX, cameraDepth, pxPerMeter);
    if (state.diver === 'whale' && whale.depth > 240 && whale.sonarFlash > 0.02) {
      const heroPos = this.getHeroScreenPosition(state);
      const isBuzz = state.phase === 'HUNTING';
      this._drawSonarCone(ctx, whale, heroPos.x, heroPos.y, isBuzz);
    } else if (state.diver === 'narwhal' && whale.depth > 140 && whale.sonarFlash > 0.02) {
      const heroPos = this.getHeroScreenPosition(state);
      const isBuzz = state.phase === 'HUNTING';
      this._drawNarwhalLaserCone(ctx, whale, heroPos.x, heroPos.y, isBuzz);
    }

    // 6.5 Antarctic Continental-Shelf Seafloor (when hunting benthic prey or exploring bottom episodes)
    if (state.seafloorDepth !== null || (state.bathymetry && state.bathymetry.length > 0)) {
      this._drawSeafloor(
        ctx,
        width,
        height,
        state.seafloorDepth ?? state.bathymetry![0]!.depth,
        cameraX,
        cameraDepth,
        pxPerMeter,
        time,
        state.episode?.kind === 'hydrothermal',
        state.bathymetry
      );
    }

    // 6.75 Rare Ocean Phenomenon Staging (Brinicle Ice Chimney or Hydrothermal Black Smokers)
    if (state.episode?.kind === 'brinicle') {
      this._drawBrinicleEpisode(
        ctx,
        state.episode,
        state.hoveredTarget,
        cameraX,
        cameraDepth,
        pxPerMeter,
        time
      );
    } else if (state.episode?.kind === 'hydrothermal') {
      this._drawHydrothermalEpisode(
        ctx,
        state.episode,
        state.hoveredTarget,
        cameraX,
        cameraDepth,
        pxPerMeter,
        time
      );
    } else if (state.episode?.kind === 'whalefall') {
      this._drawWhaleFallEpisode(
        ctx,
        state.episode,
        state.hoveredTarget,
        cameraX,
        cameraDepth,
        pxPerMeter,
        time
      );
    }

    // 7. Wildlife Creatures
    const heroSx = whale.x - cameraX;
    const heroSy = this.depthToY(whale.depth, cameraDepth, pxPerMeter);
    for (const c of creatures) {
      const sx = c.x - cameraX;
      const sy = this.depthToY(c.depth, cameraDepth, pxPerMeter);
      if (sy < -120 || sy > height + 120 || sx < -120 || sx > width + 120) continue;
      if (state.hoveredTarget?.kind === 'creature' && state.hoveredTarget.creatureId === c.data.id) {
        const r = Math.max(28, c.data.size + 10);
        this._drawHoverHalo(ctx, sx, sy, r, r * 0.72, 0, time);
      }
      const heroDistPx = Math.hypot(sx - heroSx, sy - heroSy);
      this._drawCreature(ctx, c, sx, sy, time, pxPerMeter, state.xrayMode, heroDistPx);
    }

    // 8. Target Prey (when spawned and not yet eaten)
    if (prey && prey.visible) {
      const px = prey.x - cameraX;
      const py = this.depthToY(prey.depth, cameraDepth, pxPerMeter);
      if (py > -180 && py < height + 180) {
        if (state.hoveredTarget?.kind === 'prey') {
          const r = 52 * prey.data.size;
          this._drawHoverHalo(ctx, px, py, r, r * 0.72, 0, time);
        }
        this._drawPrey(ctx, prey, px, py, time);
      }
    }

    // 9. Active Diver (Sperm Whale, Elephant Seal, Weddell Seal, or Arctic Narwhal)
    const { x: diverX, y: diverY } = this.getHeroScreenPosition(state);
    const inspectZoom = Math.max(1, state.heroInspectZoom ?? 1);
    const zoomT = Math.min(1, inspectZoom - 1);
    const drawHero: WhaleState =
      inspectZoom > 1.001 ? { ...whale, scale: (whale.scale || 1) * inspectZoom } : whale;

    if (zoomT > 0.02) {
      ctx.save();
      const spot = ctx.createRadialGradient(diverX, diverY, 36, diverX, diverY, 340);
      spot.addColorStop(0, `rgba(2, 12, 28, ${0.56 * zoomT})`);
      spot.addColorStop(0.65, `rgba(2, 10, 24, ${0.34 * zoomT})`);
      spot.addColorStop(1, 'rgba(2, 10, 24, 0)');
      ctx.fillStyle = spot;
      ctx.beginPath();
      ctx.arc(diverX, diverY, 340, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    if (state.hoveredTarget?.kind === 'hero') {
      const scale = drawHero.scale || 1;
      const rx =
        (state.diver === 'whale' ? 124 : state.diver === 'narwhal' ? 118 : state.diver === 'weddell' ? 76 : 84) * scale;
      const ry = (state.diver === 'whale' ? 44 : state.diver === 'weddell' ? 32 : 36) * scale;
      this._drawHoverHalo(ctx, diverX, diverY, rx, ry, drawHero.angle, time);
    }
    if (state.diver === 'seal') {
      this.activeInspectZoom = inspectZoom;
      this._drawElephantSeal(ctx, drawHero, diverX, diverY, time, state.xrayMode, state.phase === 'SLEEPING', inspectZoom);
      this.activeInspectZoom = 1;
    } else if (state.diver === 'weddell') {
      this.activeInspectZoom = inspectZoom;
      this._drawWeddellSeal(ctx, drawHero, diverX, diverY, time, state.xrayMode, state.phase === 'SLEEPING', inspectZoom);
      this.activeInspectZoom = 1;
    } else if (state.diver === 'narwhal') {
      this.activeInspectZoom = inspectZoom;
      this._drawNarwhal(ctx, drawHero, diverX, diverY, time, state.xrayMode, state.phase === 'SLEEPING', inspectZoom);
      this.activeInspectZoom = 1;
    } else {
      const isWhaleSleeping = state.phase === 'SLEEPING';
      const inSleepColumn =
        state.isSleepDive &&
        (state.phase === 'DESCENDING' || state.phase === 'SLEEPING' || state.phase === 'ASCENDING');

      if (inSleepColumn && whale.angle < -0.25) {
        const podFade = isWhaleSleeping
          ? 1
          : Math.min(1, Math.max(0, (-whale.angle - 0.25) / 1.0));
        this._drawLoggingPodCompanions(ctx, whale, diverY, surfaceY, cameraX, cameraDepth, pxPerMeter, time, podFade);
      }
      this.activeInspectZoom = inspectZoom;
      this._drawSpermWhale(ctx, drawHero, diverX, diverY, time, state.xrayMode, isWhaleSleeping, inspectZoom);
      this.activeInspectZoom = 1;
    }

    if (zoomT > 0.25) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, (zoomT - 0.25) / 0.55);
      const badgeText = 'X-RAY INSPECT • 2× • Move Away or Play to Resume';
      ctx.font = '700 10.5px "Outfit", system-ui, sans-serif';
      const bw = ctx.measureText(badgeText).width + 22;
      const bh = 22;
      const bx = Math.max(bw * 0.5 + 12, Math.min(width - bw * 0.5 - 12, diverX));
      const by = computeInspectBadgeY(diverY, zoomT, height);
      ctx.fillStyle = 'rgba(4, 15, 34, 0.86)';
      ctx.strokeStyle = 'rgba(56, 232, 255, 0.72)';
      ctx.lineWidth = 1.2;
      this._roundRect(ctx, bx - bw * 0.5, by - bh * 0.5, bw, bh, bh * 0.5);
      ctx.fill();
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#a5f3fc';
      ctx.fillText(badgeText, bx, by + 3.5);
      ctx.restore();
    }

    // 10. Animated Water Surface Wave Crest (plus Frozen Fast-Ice Ceiling / Arctic Ice Lead)
    if (surfaceY > -60 && surfaceY < height + 60) {
      this._drawSurfaceWaves(ctx, width, surfaceY, time);
    }
    if ((state.diver === 'weddell' || state.diver === 'narwhal' || state.episode?.kind === 'brinicle') && surfaceY > -220 && surfaceY < height + 120) {
      this._drawFastIceCeiling(ctx, width, surfaceY, diverX, time);
    }

    // 11. Particles (blowhole mist, bubbles, splashes, bioluminescent ink, sparkles)
    this._drawParticles(ctx, particles, cameraX, cameraDepth, pxPerMeter);

    // 11.5 Depth-Aware Documentary Lens Vignette
    this._drawAtmosphericVignette(ctx, width, height, cameraDepth);

    // 12. Floating Interaction Callouts
    this._drawPopups(ctx, popups, cameraX, cameraDepth, pxPerMeter);
  }

  // ==================== BACKDROP, SKY, ICE & ATMOSPHERE ====================

  /** Paints the vertical depth-responsive ocean water gradient from Sunlight to Midnight Zone. */
  private _drawOceanBackground(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    cameraDepth: number,
    surfaceY: number
  ): void {
    const { topColor, botColor } = computeOceanColors(cameraDepth);
    const waterTop = Math.round(Math.max(0, surfaceY - 12));
    const key = `${waterTop}|${height}|${topColor}|${botColor}`;
    if (!this.cachedOceanGrad || this.cachedOceanGradKey !== key) {
      const grad = ctx.createLinearGradient(0, waterTop, 0, height);
      grad.addColorStop(0, topColor);
      grad.addColorStop(1, botColor);
      this.cachedOceanGrad = grad;
      this.cachedOceanGradKey = key;
    }
    ctx.fillStyle = this.cachedOceanGrad;
    ctx.fillRect(0, 0, width, height);
  }

  /** Renders the polar sky, drifting snow, distant mountains/icebergs, and Arctic Aurora Borealis above `0 m`. */
  private _drawSkyAndSurface(
    ctx: CanvasRenderingContext2D,
    width: number,
    surfaceY: number,
    time: number,
    isArctic = false
  ): void {
    const skyH = Math.round(Math.max(20, surfaceY));
    const skyKey = `${skyH}|${isArctic ? 1 : 0}`;
    if (!this.cachedSkyGrad || this.cachedSkyGradKey !== skyKey) {
      const skyGrad = ctx.createLinearGradient(0, 0, 0, skyH);
      if (isArctic) {
        // Deep Arctic winter twilight sky under vibrant Northern Lights (Aurora Borealis)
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
      this.cachedSkyGrad = skyGrad;
      this.cachedSkyGradKey = skyKey;
    }
    ctx.fillStyle = this.cachedSkyGrad;
    ctx.fillRect(0, 0, width, Math.max(0, surfaceY + 4));

    // Aurora ribbons (vivid emerald/violet Aurora Borealis for Arctic Narwhal; soft Australis for Antarctica)
    ctx.save();
    const ribbonCount = isArctic ? 3 : 2;
    for (let i = 0; i < ribbonCount; i++) {
      ctx.beginPath();
      const baseY = surfaceY * (isArctic ? 0.2 + i * 0.14 : 0.24 + i * 0.14);
      ctx.moveTo(0, baseY);
      for (let x = 0; x <= width; x += 40) {
        const y = baseY + Math.sin(x * 0.0065 + time * (0.65 + i * 0.25) + i * 2) * (isArctic ? 22 : 18);
        ctx.lineTo(x, y);
      }
      ctx.lineWidth = isArctic ? 30 : 26;
      ctx.strokeStyle = isArctic
        ? (i === 0 ? 'rgba(64, 248, 178, 0.34)' : i === 1 ? 'rgba(56, 232, 255, 0.24)' : 'rgba(167, 139, 250, 0.24)')
        : (i === 0 ? 'rgba(91, 245, 200, 0.16)' : 'rgba(192, 132, 252, 0.14)');
      ctx.lineCap = 'round';
      ctx.stroke();
    }
    ctx.restore();

    // Crisp low Antarctic sun glow (pre-rendered sprite)
    const sunX = width * 0.72;
    const sunY = surfaceY - 76;
    this._drawGlowSprite(ctx, sunX, sunY, 120, 120, 'sun_halo', 255, 224, 150, 0.75);
    this._drawGlowSprite(ctx, sunX, sunY, 34, 34, 'sun_core', 255, 247, 210, 0.95);

    // Distant snowy Antarctic peaks
    ctx.fillStyle = 'rgba(218, 242, 255, 0.45)';
    ctx.beginPath();
    ctx.moveTo(0, surfaceY);
    const peaks = [0.0, 0.12, 0.24, 0.38, 0.52, 0.67, 0.81, 0.93, 1.0];
    const heights = [20, 58, 28, 72, 34, 62, 25, 50, 18];
    for (let i = 0; i < peaks.length; i++) {
      ctx.lineTo(peaks[i] * width, surfaceY - heights[i]);
    }
    ctx.lineTo(width, surfaceY);
    ctx.closePath();
    ctx.fill();

    // Floating Icebergs (above & underwater glowing keel!)
    for (const berg of this.icebergs) {
      const bx = berg.x * width + Math.sin(time * 0.4 + berg.x * 10) * 6;
      const bw = berg.width;

      ctx.save();
      const keelGrad = ctx.createLinearGradient(bx, surfaceY, bx, surfaceY + berg.below);
      keelGrad.addColorStop(0, 'rgba(130, 232, 255, 0.55)');
      keelGrad.addColorStop(1, 'rgba(32, 130, 195, 0.12)');
      ctx.fillStyle = keelGrad;
      ctx.beginPath();
      ctx.moveTo(bx - bw * 0.48, surfaceY);
      ctx.lineTo(bx - bw * 0.36, surfaceY + berg.below * 0.72);
      ctx.lineTo(bx - bw * 0.05, surfaceY + berg.below);
      ctx.lineTo(bx + bw * 0.34, surfaceY + berg.below * 0.68);
      ctx.lineTo(bx + bw * 0.48, surfaceY);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = berg.tint;
      ctx.beginPath();
      ctx.moveTo(bx - bw * 0.5, surfaceY + 2);
      ctx.lineTo(bx - bw * 0.32, surfaceY - berg.above * 0.72);
      ctx.lineTo(bx - bw * 0.08, surfaceY - berg.above);
      ctx.lineTo(bx + bw * 0.22, surfaceY - berg.above * 0.62);
      ctx.lineTo(bx + bw * 0.5, surfaceY + 2);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = 'rgba(120, 198, 240, 0.45)';
      ctx.beginPath();
      ctx.moveTo(bx - bw * 0.08, surfaceY - berg.above);
      ctx.lineTo(bx + bw * 0.05, surfaceY + 2);
      ctx.lineTo(bx + bw * 0.5, surfaceY + 2);
      ctx.lineTo(bx + bw * 0.22, surfaceY - berg.above * 0.62);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Snow Petrels wheeling in the sky
    ctx.save();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    for (const b of this.birds) {
      const bx = (((b.x + time * b.speed) % 1.15) - 0.08) * width;
      const by = surfaceY * b.y + Math.sin(time * 2 + b.wingPhase) * 6;
      const flap = Math.sin(time * 7 + b.wingPhase) * 5 * b.scale;
      ctx.beginPath();
      ctx.moveTo(bx - 10 * b.scale, by - flap);
      ctx.quadraticCurveTo(bx - 4 * b.scale, by - 5 * b.scale, bx, by);
      ctx.quadraticCurveTo(bx + 4 * b.scale, by - 5 * b.scale, bx + 10 * b.scale, by - flap);
      ctx.stroke();
    }
    ctx.restore();

    // Gentle Antarctic snow flurries above water
    ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
    for (const s of this.snowflakes) {
      const sx = (((s.x * width + time * s.drift) % width) + width) % width;
      const sy = (s.y * Math.max(120, surfaceY) + time * s.speed) % Math.max(120, surfaceY);
      if (sy < surfaceY - 4) {
        ctx.beginPath();
        ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  /** Draws animated polar surface swells, sea-ice floes, fast-ice breathing holes, and Arctic ice leads. */
  private _drawSurfaceWaves(
    ctx: CanvasRenderingContext2D,
    width: number,
    surfaceY: number,
    time: number
  ): void {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, surfaceY);
    for (let x = 0; x <= width; x += 24) {
      const y =
        surfaceY +
        Math.sin(x * 0.018 + time * 2.4) * 5 +
        Math.cos(x * 0.032 - time * 1.6) * 2.5;
      ctx.lineTo(x, y);
    }
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(210, 248, 255, 0.85)';
    ctx.stroke();
    ctx.restore();
  }

  /** Sculpted Antarctic fast-ice ceiling with a glowing turquoise breathing hole for the Weddell Seal. */
  private _drawFastIceCeiling(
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

      // Crisp glacial rim highlight
      ctx.strokeStyle = 'rgba(220, 252, 255, 0.72)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    };

    drawIceSlab(0, holeX - holeHalfW, true);
    drawIceSlab(holeX + holeHalfW, width, false);

    // Subtle glowing turquoise ring at the breathing hole rim
    const pulse = 0.72 + 0.28 * Math.sin(time * 2.4);
    ctx.strokeStyle = `rgba(92, 245, 255, ${0.55 * pulse})`;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(holeX, surfaceY + 2, holeHalfW * 0.96, 8, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
  }

  /** Renders angled sunlight shafts piercing the upper Sunlight Zone (fading out cleanly by ~180 m). */
  private _drawGodRays(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    surfaceY: number,
    cameraDepth: number,
    time: number
  ): void {
    const intensity = Math.max(0, 1 - cameraDepth / 220) * 0.17;
    if (intensity <= 0.005) return;

    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const topY = Math.max(-40, surfaceY);
    for (let i = 0; i < 7; i++) {
      const shimmer = 0.72 + 0.28 * Math.sin(time * 0.9 + i * 1.4);
      const rx = width * (0.08 + i * 0.145) + Math.sin(time * 0.45 + i * 0.9) * 32;
      const spread = 54 + (i % 3) * 34;
      const alpha = intensity * shimmer;
      const grad = ctx.createLinearGradient(rx, topY, rx + 75, height * 0.92);
      grad.addColorStop(0, `rgba(180, 248, 255, ${alpha})`);
      grad.addColorStop(0.55, `rgba(110, 224, 255, ${alpha * 0.42})`);
      grad.addColorStop(1, 'rgba(110, 224, 255, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(rx - spread * 0.32, topY);
      ctx.lineTo(rx + spread * 0.32, topY);
      ctx.lineTo(rx + spread * 1.55, height);
      ctx.lineTo(rx - spread * 0.58, height);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  /** Draws subtle horizontal depth grid lines and meter labels scrolling vertically with `cameraDepth`. */
  private _drawDepthMarkers(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    cameraDepth: number,
    pxPerMeter: number
  ): void {
    const markers = [
      { depth: 200, label: '200 m — Twilight Zone Begins (Sunlight Fades)' },
      { depth: 500, label: '500 m — Typical Sperm Whale Hunting Grounds' },
      { depth: 1000, label: '1,000 m — Midnight Zone Begins (Total Darkness)' },
      { depth: 1500, label: '1,500 m — Extreme Pressure (151 Atmospheres)' },
      { depth: 2000, label: '2,000 m+ — Abyssal Zone (Seal Record: 2,388 m)' },
    ];

    ctx.save();
    ctx.font = '600 11px Outfit, sans-serif';
    ctx.textAlign = 'center';
    const margin = Math.min(240, width * 0.16);
    if (!this.cachedZoneLineGrad || this.cachedZoneLineWidth !== width) {
      const lineGrad = ctx.createLinearGradient(margin, 0, width - margin, 0);
      lineGrad.addColorStop(0, 'rgba(176, 224, 255, 0)');
      lineGrad.addColorStop(0.2, 'rgba(176, 224, 255, 0.18)');
      lineGrad.addColorStop(0.8, 'rgba(176, 224, 255, 0.18)');
      lineGrad.addColorStop(1, 'rgba(176, 224, 255, 0)');
      this.cachedZoneLineGrad = lineGrad;
      this.cachedZoneLineWidth = width;
    }
    const lineGrad = this.cachedZoneLineGrad;

    for (const m of markers) {
      const y = this.depthToY(m.depth, cameraDepth, pxPerMeter);
      if (y < -20 || y > height + 20) continue;
      ctx.strokeStyle = lineGrad;
      ctx.setLineDash([5, 8]);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(margin, y);
      ctx.lineTo(width - margin, y);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = 'rgba(186, 232, 255, 0.44)';
      ctx.fillText(m.label, width * 0.5, y - 6);
    }
    ctx.restore();
  }

  /** Draws parallax organic marine-snow flecks (and deep bioluminescent bokeh) drifting through the water column. */
  private _drawMarineSnow(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    cameraX: number,
    cameraDepth: number,
    pxPerMeter: number,
    surfaceY: number,
    time: number
  ): void {
    const deepFactor = Math.min(1, Math.max(0, (cameraDepth - 220) / 700));
    const parallaxX = [0.22, 0.52, 0.92] as const;
    const parallaxY = [0.24, 0.48, 0.82] as const;

    ctx.save();
    for (const p of this.marineSnow) {
      const speedX = parallaxX[p.plane];
      const speedY = parallaxY[p.plane];
      const sway = (p.plane + 1) * 6;
      const px =
        (((p.x * width - cameraX * speedX + Math.sin(time * (0.35 + p.plane * 0.15) + p.phase) * sway) % width) + width) %
        width;
      const scrollY = (p.y * height * 2 - cameraDepth * pxPerMeter * speedY) % height;
      const py = (scrollY + height) % height;
      if (py < surfaceY + 6) continue;

      if (p.glow && deepFactor > 0.12) {
        const pulse = 0.42 + 0.58 * Math.sin(time * 2.2 + p.phase);
        const a = p.alpha * deepFactor * pulse;
        // Soft bokeh halo (fast radial approximation without shadowBlur overhead)
        ctx.fillStyle = `hsla(${p.hue}, 100%, 68%, ${a * 0.24})`;
        ctx.beginPath();
        ctx.arc(px, py, p.r * 3.1, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `hsla(${p.hue}, 100%, 78%, ${a})`;
        ctx.beginPath();
        ctx.arc(px, py, p.r, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = `rgba(204, 238, 255, ${p.alpha * (p.plane === 0 ? 0.32 : 0.46)})`;
        ctx.beginPath();
        ctx.arc(px, py, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  /** Draws the hero diver’s forward acoustic echolocation or narrow 5° Narwhal laser-sonar beam cone. */
  private _drawSonarCone(
    ctx: CanvasRenderingContext2D,
    whale: WhaleState,
    x: number,
    y: number,
    isBuzz: boolean
  ): void {
    const intensity = Math.min(1, whale.sonarFlash) * (isBuzz ? 0.22 : 0.15);
    if (intensity <= 0.005) return;

    const scale = whale.scale || 1;
    const coneLen = (isBuzz ? 310 : 390) * scale;
    const halfSpread = isBuzz ? 0.34 : 0.46;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(whale.angle);
    if (whale.facing < 0) ctx.scale(-1, 1);
    if (whale.upsideDown) ctx.scale(1, -1);

    const originX = 104 * scale;
    const originY = -6 * scale;
    const grad = ctx.createRadialGradient(originX, originY, 8, originX, originY, coneLen);
    if (isBuzz) {
      grad.addColorStop(0, `rgba(245, 185, 66, ${intensity})`);
      grad.addColorStop(0.55, `rgba(56, 232, 255, ${intensity * 0.35})`);
      grad.addColorStop(1, 'rgba(56, 232, 255, 0)');
    } else {
      grad.addColorStop(0, `rgba(56, 232, 255, ${intensity})`);
      grad.addColorStop(0.55, `rgba(56, 232, 255, ${intensity * 0.32})`);
      grad.addColorStop(1, 'rgba(56, 232, 255, 0)');
    }

    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(originX, originY);
    ctx.arc(originX, originY, coneLen, -halfSpread, halfSpread);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  /** Razor-narrow (~5°) surgical cyan laser-beam echolocation cone for the Arctic Narwhal. */
  private _drawNarwhalLaserCone(
    ctx: CanvasRenderingContext2D,
    whale: WhaleState,
    x: number,
    y: number,
    isBuzz: boolean
  ): void {
    const intensity = Math.min(1, whale.sonarFlash) * (isBuzz ? 0.34 : 0.24);
    if (intensity <= 0.005) return;

    const scale = whale.scale || 1;
    const coneLen = (isBuzz ? 360 : 440) * scale;
    const halfSpread = isBuzz ? 0.085 : 0.105; // ultra-narrow ~5°–6° beam!

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(whale.angle);
    if (whale.facing < 0) ctx.scale(-1, 1);
    if (whale.upsideDown) ctx.scale(1, -1);

    const originX = 78 * scale;
    const originY = -6 * scale;
    const grad = ctx.createRadialGradient(originX, originY, 6, originX, originY, coneLen);
    grad.addColorStop(0, `rgba(120, 248, 255, ${intensity})`);
    grad.addColorStop(0.55, `rgba(56, 232, 255, ${intensity * 0.48})`);
    grad.addColorStop(1, 'rgba(56, 232, 255, 0)');

    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(originX, originY);
    ctx.arc(originX, originY, coneLen, -halfSpread, halfSpread);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  /** Applies a radial darkness vignette that intensifies smoothly in the Twilight and Midnight Zones. */
  private _drawAtmosphericVignette(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    cameraDepth: number
  ): void {
    const edgeAlpha = computeVignetteAlpha(cameraDepth);
    const quantizedAlpha = Math.round(edgeAlpha * 100);
    const vigKey = `${width}|${height}|${quantizedAlpha}`;

    if (!this.cachedVignetteGrad || this.cachedVignetteGradKey !== vigKey) {
      const cx = width * 0.5;
      const cy = height * 0.5;
      const innerR = Math.min(width, height) * 0.34;
      const outerR = Math.hypot(cx, cy) * 1.04;
      const a = quantizedAlpha / 100;
      const grad = ctx.createRadialGradient(cx, cy, innerR, cx, cy, outerR);
      grad.addColorStop(0, 'rgba(1, 6, 16, 0)');
      grad.addColorStop(0.68, `rgba(1, 6, 16, ${a * 0.38})`);
      grad.addColorStop(1, `rgba(1, 6, 16, ${a})`);
      this.cachedVignetteGrad = grad;
      this.cachedVignetteGradKey = vigKey;
    }

    ctx.fillStyle = this.cachedVignetteGrad;
    ctx.fillRect(0, 0, width, height);
  }

  /** Renders expanding echolocation click arcs and golden Sperm Whale coda dialect rings. */
  private _drawSonarWaves(
    ctx: CanvasRenderingContext2D,
    sonarWaves: readonly SonarWave[],
    cameraX: number,
    cameraDepth: number,
    pxPerMeter: number
  ): void {
    ctx.save();
    for (const w of sonarWaves) {
      const wx = w.x - cameraX;
      const wy = this.depthToY(w.depth, cameraDepth, pxPerMeter);
      const alpha = Math.max(0, 1 - w.radius / w.maxRadius);
      const span = w.isCoda ? 0.62 : 0.52;

      if (w.isCoda) {
        ctx.strokeStyle = `rgba(251, 191, 36, ${alpha * 0.28})`;
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.arc(wx, wy, w.radius, w.angle - span, w.angle + span);
        ctx.stroke();
      }

      ctx.strokeStyle = w.isCoda
        ? `rgba(251, 191, 36, ${alpha * 0.88})`
        : w.isBuzz
          ? `rgba(255, 209, 102, ${alpha * 0.85})`
          : `rgba(56, 232, 255, ${alpha * 0.72})`;
      ctx.lineWidth = w.isCoda ? 4 : w.isBuzz ? 3 : 2.5;
      ctx.beginPath();
      ctx.arc(wx, wy, w.radius, w.angle - span, w.angle + span);
      ctx.stroke();

      if (w.isCoda && w.radius > 10) {
        ctx.strokeStyle = `rgba(254, 243, 199, ${alpha * 0.94})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(wx, wy, w.radius - 2, w.angle - 0.5, w.angle + 0.5);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // ==================== HERO DIVERS & X-RAY PHYSIOLOGY ====================

  /** Renders the Bull Sperm Whale body, undulating flukes, hinged jaw, and optional X-Ray internal organs. */
  private _drawSpermWhale(
    ctx: CanvasRenderingContext2D,
    whale: WhaleState,
    x: number,
    y: number,
    time: number,
    xrayMode = true,
    isSleeping = false,
    inspectZoom = 1
  ): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(whale.angle);
    if (whale.facing < 0) ctx.scale(-1, 1);
    if (whale.upsideDown) ctx.scale(1, -1);

    const scale = whale.scale || 1;
    ctx.scale(scale, scale);

    const effort = isSleeping || whale.swimFreq === 0 ? 0 : Math.max(0, 1 - (whale.glideFactor ?? 0));
    const phase = whale.swimPhase ?? time * whale.swimFreq;
    const tailWag = Math.sin(phase) * 14 * effort;
    const finWag = 0.05 + (Math.sin(phase + 1.2) * 0.16 - 0.05) * effort;

    if (whale.depth > 220) {
      this._drawGlowSprite(
        ctx,
        14,
        -4,
        138,
        56,
        xrayMode ? 'hero_xray' : 'hero_whale',
        xrayMode ? 92 : 72,
        xrayMode ? 232 : 202,
        255,
        xrayMode ? 0.36 : 0.3
      );
    }

    // Tail peduncle & mighty triangular flukes
    ctx.save();
    ctx.translate(-74, 0);
    ctx.rotate(tailWag * 0.015);

    const bodyGrad = this._getCachedGradient(xrayMode ? 'whale_peduncle_xray' : 'whale_peduncle_ext', () => {
      const g = ctx.createLinearGradient(0, -34, 0, 34);
      if (xrayMode) {
        g.addColorStop(0, 'rgba(90, 140, 185, 0.36)');
        g.addColorStop(0.55, 'rgba(56, 94, 136, 0.28)');
        g.addColorStop(1, 'rgba(34, 62, 96, 0.36)');
      } else {
        g.addColorStop(0, '#3a4f6c');
        g.addColorStop(0.55, '#2a3a52');
        g.addColorStop(1, '#1b2638');
      }
      return g;
    });

    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.moveTo(18, -19);
    ctx.quadraticCurveTo(-24, -14, -64, -5 + tailWag * 0.3);
    ctx.lineTo(-64, 5 + tailWag * 0.3);
    ctx.quadraticCurveTo(-24, 15, 18, 17);
    ctx.closePath();
    ctx.fill();
    if (xrayMode) {
      ctx.strokeStyle = 'rgba(130, 224, 255, 0.55)';
      ctx.lineWidth = this._zoomStroke(1.4);
      ctx.stroke();
    }

    ctx.translate(-62, tailWag * 0.32);
    ctx.fillStyle = xrayMode ? 'rgba(66, 114, 158, 0.45)' : '#25354b';
    ctx.beginPath();
    ctx.moveTo(6, 0);
    ctx.quadraticCurveTo(-10, -28, -30, -38);
    ctx.quadraticCurveTo(-18, -12, -14, -2);
    ctx.lineTo(-10, 0);
    ctx.lineTo(-14, 2);
    ctx.quadraticCurveTo(-18, 12, -30, 38);
    ctx.quadraticCurveTo(-10, 28, 6, 0);
    ctx.closePath();
    ctx.fill();
    if (xrayMode) {
      ctx.strokeStyle = 'rgba(130, 224, 255, 0.55)';
      ctx.lineWidth = this._zoomStroke(1.3);
      ctx.stroke();
    }
    ctx.restore();

    // Main body & iconic boxy spermaceti head
    const mainGrad = this._getCachedGradient(xrayMode ? 'whale_main_xray' : 'whale_main_ext', () => {
      const g = ctx.createLinearGradient(-70, -40, 110, 36);
      if (xrayMode) {
        g.addColorStop(0, 'rgba(68, 112, 160, 0.28)');
        g.addColorStop(0.45, 'rgba(92, 148, 200, 0.22)');
        g.addColorStop(0.85, 'rgba(66, 114, 162, 0.26)');
        g.addColorStop(1, 'rgba(48, 84, 128, 0.32)');
      } else {
        g.addColorStop(0, '#374c69');
        g.addColorStop(0.45, '#4b6384');
        g.addColorStop(0.85, '#3b506e');
        g.addColorStop(1, '#293952');
      }
      return g;
    });

    ctx.fillStyle = mainGrad;
    ctx.beginPath();
    ctx.moveTo(106, -24);
    ctx.quadraticCurveTo(96, -37, 68, -36);
    ctx.quadraticCurveTo(14, -36, -18, -28);
    ctx.quadraticCurveTo(-34, -36, -48, -24);
    ctx.quadraticCurveTo(-60, -24, -72, -16);
    ctx.lineTo(-72, 16);
    ctx.quadraticCurveTo(-22, 29, 28, 26);
    ctx.quadraticCurveTo(56, 22, 74, 14);
    ctx.lineTo(104, 12);
    ctx.quadraticCurveTo(114, 6, 112, -10);
    ctx.quadraticCurveTo(112, -20, 106, -24);
    ctx.closePath();
    ctx.fill();

    if (xrayMode) {
      ctx.strokeStyle = 'rgba(138, 232, 255, 0.78)';
      ctx.lineWidth = this._zoomStroke(2);
      ctx.stroke();
    }

    if (this.xrayAlpha > 0.02) {
      ctx.save();
      ctx.globalAlpha = this.xrayAlpha;
      this._drawWhaleOrgans(ctx, whale, time);
      ctx.restore();
    }
    if (this.xrayAlpha < 0.98) {
      ctx.save();
      ctx.globalAlpha = 1 - this.xrayAlpha;
      ctx.fillStyle = 'rgba(176, 212, 240, 0.16)';
      ctx.beginPath();
      ctx.ellipse(2, 16, 56, 9, 0.05, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Wrinkly skin texture lines
    ctx.strokeStyle = xrayMode ? 'rgba(155, 226, 255, 0.16)' : 'rgba(20, 32, 50, 0.35)';
    ctx.lineWidth = this._zoomStroke(1.4);
    for (let i = 0; i < 6; i++) {
      const wx = -26 + i * 14;
      ctx.beginPath();
      ctx.moveTo(wx, -16);
      ctx.quadraticCurveTo(wx + 4, 0, wx - 2, 14);
      ctx.stroke();
    }

    // Colossal squid battle scars on head
    ctx.strokeStyle = 'rgba(215, 236, 255, 0.45)';
    ctx.lineWidth = this._zoomStroke(1.4);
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

    // Narrow underslung lower jaw
    ctx.save();
    ctx.translate(46, 15);
    ctx.rotate(whale.jawOpen * 0.45);
    ctx.fillStyle = xrayMode ? 'rgba(54, 92, 134, 0.55)' : '#25354c';
    ctx.beginPath();
    ctx.moveTo(0, -3);
    ctx.lineTo(54, -2);
    ctx.quadraticCurveTo(58, 4, 48, 7);
    ctx.lineTo(0, 8);
    ctx.closePath();
    ctx.fill();
    if (xrayMode) {
      ctx.strokeStyle = 'rgba(138, 232, 255, 0.6)';
      ctx.lineWidth = this._zoomStroke(1.2);
      ctx.stroke();
    }

    if (whale.jawOpen > 0.12) {
      ctx.fillStyle = '#f8fafc';
      for (let t = 12; t <= 48; t += 7) {
        ctx.beginPath();
        ctx.moveTo(t, -2);
        ctx.lineTo(t + 2.2, -7);
        ctx.lineTo(t + 4.4, -2);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();

    // Eye (peacefully closed curved lid during drift sleep)
    if (isSleeping) {
      ctx.strokeStyle = '#0d1524';
      ctx.lineWidth = this._zoomStroke(2.1);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(48, 5, 4.2, 0.15, Math.PI - 0.15);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#0d1524';
      ctx.beginPath();
      ctx.arc(48, 5, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(49.4, 3.6, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Blowhole (front-left top of boxy nose)
    ctx.fillStyle = '#142033';
    ctx.beginPath();
    ctx.ellipse(98, -28, 4.5, 2.2, -0.3, 0, Math.PI * 2);
    ctx.fill();

    // Pectoral fin
    ctx.save();
    ctx.translate(16, 17);
    ctx.rotate(0.45 + finWag);
    ctx.fillStyle = xrayMode ? 'rgba(66, 114, 158, 0.45)' : '#2d405b';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-8, 22, -24, 28);
    ctx.quadraticCurveTo(-28, 12, -12, -2);
    ctx.closePath();
    ctx.fill();
    if (xrayMode) {
      ctx.strokeStyle = 'rgba(138, 232, 255, 0.55)';
      ctx.lineWidth = this._zoomStroke(1.2);
      ctx.stroke();
    }
    ctx.restore();

    if (!isSleeping && (whale.glideFactor ?? 0) > 0.35) {
      this._drawGlideSlipstream(ctx, 96, 36, whale.glideFactor!, time);
    }

    ctx.restore();

    if (this.xrayAlpha > 0.05) {
      ctx.save();
      ctx.globalAlpha = this.xrayAlpha;
      this._drawOrganLabels(ctx, whale, x, y, inspectZoom);
      ctx.restore();
    }
  }

  /** Renders Sperm Whale X-Ray organs: spermaceti buoyancy organ, collapsible lungs, slow-beating heart, and myoglobin glow. */
  private _drawWhaleOrgans(ctx: CanvasRenderingContext2D, whale: WhaleState, time: number): void {
    const lungVol = whale.lungVolume ?? 1;
    const coolFactor = whale.spermacetiCool ?? 0;

    // 1. Myoglobin-rich dorsal muscle band
    const oxyAlpha = 0.22 + (whale.oxygen / 100) * 0.45;
    ctx.save();
    ctx.strokeStyle = `rgba(239, 68, 98, ${oxyAlpha})`;
    ctx.lineWidth = this._zoomStroke(6.5);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-58, -8);
    ctx.quadraticCurveTo(-18, -22, 28, -21);
    ctx.stroke();
    ctx.restore();

    // 2. Spermaceti organ (warm amber/gold -> cooled icy cyan)
    ctx.save();
    const spermFill = lerpColor([255, 196, 78], [76, 224, 255], coolFactor);
    if (coolFactor > 0.5) {
      this._drawGlowSprite(ctx, 76, -15, 42, 22, 'sperm_cool', 76, 224, 255, 0.48);
    } else {
      this._drawGlowSprite(ctx, 76, -15, 42, 22, 'sperm_warm', 255, 196, 78, 0.48);
    }
    ctx.fillStyle = spermFill;
    ctx.globalAlpha = 0.78;
    ctx.beginPath();
    ctx.ellipse(76, -15, 29, 13.5, -0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = this._zoomStroke(1.3);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = this._zoomStroke(1.2);
    ctx.beginPath();
    ctx.moveTo(54, -15);
    ctx.quadraticCurveTo(76, -21 + Math.sin(time * 3) * 3, 98, -15);
    ctx.stroke();

    // Acoustic "Junk" lenses below spermaceti
    ctx.fillStyle = 'rgba(126, 249, 255, 0.42)';
    for (let j = 0; j < 4; j++) {
      ctx.beginPath();
      ctx.ellipse(62 + j * 10, 2, 3.2, 6.5, 0.12, 0, Math.PI * 2);
      ctx.fill();
    }

    // Phonic lips sound generator
    const flash = whale.sonarFlash || 0;
    if (flash > 0.05) {
      this._drawGlowSprite(ctx, 103, -12, 16 + flash * 8, 16 + flash * 8, 'sonar_gold', 255, 209, 102, flash * 0.85);
    }
    ctx.fillStyle = flash > 0.05 ? '#ffe066' : 'rgba(180, 240, 255, 0.65)';
    ctx.beginPath();
    ctx.arc(103, -12, 3.8 + flash * 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 3. Lungs (visibly compress/collapse under pressure)
    ctx.save();
    const breathPulse = lungVol > 0.7 ? Math.sin(time * 2.8) * 1.4 : 0;
    const lungH = Math.max(3.2, 13.5 * lungVol + breathPulse);
    const lungW = 22 + (1 - lungVol) * 2.5;
    const lungY = -5 + (1 - lungVol) * 5;

    this._drawGlowSprite(ctx, 10, lungY, lungW + 10, lungH + 8, 'lung_pink', 255, 118, 152, 0.36);
    ctx.fillStyle = lungVol < 0.35 ? 'rgba(255, 130, 165, 0.9)' : 'rgba(255, 154, 182, 0.85)';
    ctx.beginPath();
    ctx.ellipse(10, lungY, lungW, lungH, -0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 228, 236, 0.9)';
    ctx.lineWidth = this._zoomStroke(1.2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = this._zoomStroke(1);
    ctx.beginPath();
    ctx.moveTo(30, lungY - 1);
    ctx.lineTo(0, lungY);
    ctx.stroke();
    ctx.restore();

    // 4. Flexible hinged ribcage
    ctx.save();
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.62)';
    ctx.lineWidth = this._zoomStroke(1.6);
    const ribFlex = (1 - lungVol) * 5.5;
    for (let r = 0; r < 6; r++) {
      const rx = -10 + r * 7.2;
      ctx.beginPath();
      ctx.moveTo(rx, -18 + ribFlex * 0.4);
      ctx.quadraticCurveTo(rx - 3, 0, rx + 1, 14 - ribFlex);
      ctx.stroke();
    }
    ctx.restore();

    // 5. Live beating heart
    ctx.save();
    const beatPulse = Math.pow(Math.max(0, Math.sin(whale.heartPhase || 0)), 6);
    const hScale = 1 + beatPulse * 0.36;
    ctx.translate(29, 7);
    ctx.scale(hScale, hScale);
    this._drawGlowSprite(ctx, 0, 0, 14 + beatPulse * 6, 14 + beatPulse * 6, 'heart_red', 255, 59, 92, 0.52 + beatPulse * 0.25);
    ctx.fillStyle = '#ff3b5c';
    ctx.beginPath();
    ctx.moveTo(0, 5);
    ctx.bezierCurveTo(-7, 1, -7, -6, 0, -3);
    ctx.bezierCurveTo(7, -6, 7, 1, 0, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  /** Projects a local diver-space offset `(lx, ly)` into viewport CSS coordinates for upright X-Ray callout pills. */
  private _projectDiverPoint(
    whale: WhaleState,
    wx: number,
    wy: number,
    lx: number,
    ly: number
  ): { x: number; y: number } {
    const s = whale.scale || 1;
    const cos = Math.cos(whale.angle);
    const sin = Math.sin(whale.angle);
    const f = whale.facing < 0 ? -1 : 1;
    const u = whale.upsideDown ? -1 : 1;
    const rx = lx * f * s;
    const ry = ly * u * s;
    return {
      x: wx + rx * cos - ry * sin,
      y: wy + rx * sin + ry * cos,
    };
  }

  /** Draws non-overlapping horizontal X-Ray organ callout pills with leader lines pointing to each organ. */
  private _renderLabelPills(
    ctx: CanvasRenderingContext2D,
    labels: ReadonlyArray<{ organ: { x: number; y: number }; slot: { x: number; y: number }; text: string; color: string }>,
    inspectZoom = 1,
    anchorX?: number,
    anchorY?: number
  ): void {
    const spread = 1 + (Math.max(1, inspectZoom) - 1) * 0.85;
    ctx.save();
    ctx.font = '700 10.5px Nunito, sans-serif';
    ctx.textAlign = 'center';
    for (const lbl of labels) {
      const rawX =
        anchorX !== undefined && inspectZoom > 1.001
          ? anchorX + (lbl.slot.x - anchorX) * spread
          : lbl.slot.x;
      const rawY =
        anchorY !== undefined && inspectZoom > 1.001
          ? anchorY + (lbl.slot.y - anchorY) * spread
          : lbl.slot.y;
      const tw = ctx.measureText(lbl.text).width;
      const bw = tw + 12;
      const bh = 18;
      const lx = Math.max(bw / 2 + 10, Math.min(this.width - bw / 2 - 10, rawX));
      const ly = Math.max(92, Math.min(this.height - 134, rawY));

      ctx.strokeStyle = `${lbl.color}88`;
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(lbl.organ.x, lbl.organ.y);
      ctx.lineTo(lx, ly);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = 'rgba(4, 12, 28, 0.82)';
      ctx.strokeStyle = lbl.color;
      ctx.lineWidth = 1;
      this._roundRect(ctx, lx - bw / 2, ly - bh / 2, bw, bh, 9);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#f8fbff';
      ctx.fillText(lbl.text, lx, ly + 3.5);
    }
    ctx.restore();
  }

  /** Computes and renders upright X-Ray physiology labels for the Bull Sperm Whale. */
  private _drawOrganLabels(
    ctx: CanvasRenderingContext2D,
    whale: WhaleState,
    wx: number,
    wy: number,
    inspectZoom = 1
  ): void {
    const lungPct = Math.round((whale.lungVolume ?? 1) * 100);
    const coolState = (whale.spermacetiCool ?? 0) > 0.5 ? 'Cooled (Dense)' : 'Warm (Buoyant)';
    const isVertical = Math.abs(Math.sin(whale.angle)) > 0.7;

    const labels = [
      {
        organ: this._projectDiverPoint(whale, wx, wy, 76, -15),
        slot: isVertical ? { x: wx + 112, y: wy - 84 } : { x: wx + 115, y: wy - 64 },
        text: `Spermaceti • ${coolState}`,
        color: (whale.spermacetiCool ?? 0) > 0.5 ? '#5ce1ff' : '#ffd166',
      },
      {
        organ: this._projectDiverPoint(whale, wx, wy, 10, -5),
        slot: isVertical ? { x: wx - 114, y: wy - 14 } : { x: wx - 105, y: wy - 64 },
        text: `Lungs ${lungPct}%${lungPct <= 25 ? ' (Flat)' : ''}`,
        color: '#ff9ab6',
      },
      {
        organ: this._projectDiverPoint(whale, wx, wy, 29, 7),
        slot: isVertical ? { x: wx + 110, y: wy + 24 } : { x: wx + 18, y: wy + 78 },
        text: `♥ ${Math.round(whale.bpm)} bpm`,
        color: '#ff5c7c',
      },
    ];

    this._renderLabelPills(ctx, labels, inspectZoom, wx, wy);
  }

  /** Renders the Bull Southern Elephant Seal, proboscis, beaded whiskers, flippers, and optional X-Ray organs. */
  private _drawElephantSeal(
    ctx: CanvasRenderingContext2D,
    seal: WhaleState,
    x: number,
    y: number,
    time: number,
    xrayMode: boolean,
    isSleeping: boolean,
    inspectZoom = 1
  ): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(seal.angle);
    if (seal.facing < 0) ctx.scale(-1, 1);
    if (seal.upsideDown) ctx.scale(1, -1);

    const scale = seal.scale || 1;
    ctx.scale(scale, scale);

    const effort = isSleeping || seal.swimFreq === 0 ? 0 : Math.max(0, 1 - (seal.glideFactor ?? 0));
    const phase = seal.swimPhase ?? time * seal.swimFreq;
    const kick = Math.sin(phase) * 12 * effort;
    const finBob = 0.06 + (Math.sin(phase + 1.0) * 0.14 - 0.06) * effort;

    if (seal.depth > 220) {
      this._drawGlowSprite(
        ctx,
        8,
        0,
        96,
        46,
        xrayMode ? 'hero_xray' : 'hero_seal',
        xrayMode ? 92 : 130,
        xrayMode ? 232 : 210,
        255,
        xrayMode ? 0.36 : 0.28
      );
    }

    // Rear twin flippers (side-to-side pinniped propulsion!)
    ctx.save();
    ctx.translate(-56, 0);
    ctx.fillStyle = xrayMode ? 'rgba(110, 148, 178, 0.42)' : '#5f5246';
    ctx.beginPath();
    ctx.moveTo(4, -7);
    ctx.quadraticCurveTo(-18, -19 + kick * 0.65, -36, -24 + kick);
    ctx.quadraticCurveTo(-22, -4 + kick * 0.4, -20, 0 + kick * 0.25);
    ctx.quadraticCurveTo(-22, 4 + kick * 0.4, -36, 24 + kick);
    ctx.quadraticCurveTo(-18, 19 + kick * 0.65, 4, 7);
    ctx.closePath();
    ctx.fill();
    if (xrayMode) {
      ctx.strokeStyle = 'rgba(130, 224, 255, 0.55)';
      ctx.lineWidth = this._zoomStroke(1.3);
      ctx.stroke();
    }
    ctx.restore();

    // Plump bull elephant seal body & bulbous proboscis nose
    const bodyGrad = this._getCachedGradient(xrayMode ? 'seal_body_xray' : 'seal_body_ext', () => {
      const g = ctx.createLinearGradient(-60, -28, 72, 28);
      if (xrayMode) {
        g.addColorStop(0, 'rgba(128, 114, 98, 0.24)');
        g.addColorStop(0.55, 'rgba(154, 140, 122, 0.20)');
        g.addColorStop(1, 'rgba(104, 92, 80, 0.28)');
      } else {
        g.addColorStop(0, '#6e6052');
        g.addColorStop(0.5, '#8a7967');
        g.addColorStop(1, '#5b4e42');
      }
      return g;
    });

    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.moveTo(64, -8);
    // Iconic bulbous bull proboscis (trunk-like snout!)
    ctx.quadraticCurveTo(78, -14, 78, -2);
    ctx.quadraticCurveTo(79, 8, 68, 10);
    // Lower jaw & thick neck/chest
    ctx.quadraticCurveTo(54, 14, 34, 22);
    ctx.quadraticCurveTo(-8, 30, -56, 10);
    ctx.lineTo(-56, -10);
    // Rounded back & shoulders
    ctx.quadraticCurveTo(-10, -28, 32, -22);
    ctx.quadraticCurveTo(48, -20, 64, -8);
    ctx.closePath();
    ctx.fill();

    if (xrayMode) {
      ctx.strokeStyle = 'rgba(138, 232, 255, 0.78)';
      ctx.lineWidth = this._zoomStroke(1.9);
      ctx.stroke();
    }

    if (this.xrayAlpha > 0.02) {
      ctx.save();
      ctx.globalAlpha = this.xrayAlpha;
      this._drawSealOrgans(ctx, seal, time);
      ctx.restore();
    }
    if (this.xrayAlpha < 0.98) {
      ctx.save();
      ctx.globalAlpha = 1 - this.xrayAlpha;
      ctx.fillStyle = 'rgba(232, 218, 198, 0.2)';
      ctx.beginPath();
      ctx.ellipse(-6, 14, 38, 9, 0.04, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Lower jaw opening during capture
    if (seal.jawOpen > 0.08) {
      ctx.save();
      ctx.translate(48, 8);
      ctx.rotate(seal.jawOpen * 0.42);
      ctx.fillStyle = xrayMode ? 'rgba(90, 82, 74, 0.55)' : '#5b4e42';
      ctx.beginPath();
      ctx.moveTo(0, -2);
      ctx.lineTo(22, 0);
      ctx.quadraticCurveTo(22, 6, 0, 6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Huge light-gathering night-vision eye (closed gently when sleeping!)
    if (isSleeping) {
      ctx.strokeStyle = '#111827';
      ctx.lineWidth = this._zoomStroke(2.2);
      ctx.beginPath();
      ctx.arc(49, -6, 4.5, 0.15, Math.PI - 0.15);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(49, -6, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#a5f3fc';
      ctx.beginPath();
      ctx.arc(50.8, -7.8, 1.9, 0, Math.PI * 2);
      ctx.fill();
    }

    // Ultra-sensitive bumpy whiskers (vibrissae) with wake-sensing glow!
    const wGlow = seal.whiskerGlow || 0;
    if (wGlow > 0.1) {
      this._drawGlowSprite(ctx, 74, 8, 20, 14, 'cyan_glow', 56, 232, 255, wGlow * 0.45);
    }
    ctx.strokeStyle = wGlow > 0.1 ? `rgba(94, 242, 255, ${0.45 + wGlow * 0.55})` : 'rgba(236, 244, 255, 0.68)';
    ctx.lineWidth = this._zoomStroke(wGlow > 0.1 ? 1.8 : 1.1);
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(64, 3 + i * 2.5);
      ctx.quadraticCurveTo(78, 7 + i * 5, 86, 12 + i * 6);
      ctx.stroke();
    }

    // Front pectoral flipper
    ctx.save();
    ctx.translate(16, 15);
    ctx.rotate(0.45 + finBob);
    ctx.fillStyle = xrayMode ? 'rgba(110, 148, 178, 0.45)' : '#574a3e';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-4, 18, -16, 22);
    ctx.quadraticCurveTo(-20, 10, -8, -2);
    ctx.closePath();
    ctx.fill();
    if (xrayMode) {
      ctx.strokeStyle = 'rgba(138, 232, 255, 0.55)';
      ctx.lineWidth = this._zoomStroke(1.2);
      ctx.stroke();
    }
    ctx.restore();

    if (!isSleeping && (seal.glideFactor ?? 0) > 0.35) {
      this._drawGlideSlipstream(ctx, 68, 28, seal.glideFactor!, time);
    }

    ctx.restore();

    if (this.xrayAlpha > 0.05) {
      ctx.save();
      ctx.globalAlpha = this.xrayAlpha;
      this._drawSealOrganLabels(ctx, seal, x, y, inspectZoom);
      ctx.restore();
    }
  }

  /** Renders the Weddell Seal (Leptonychotes weddellii) with mottled silver coat, X-Ray Spleen Turbo, and sci-fi trill rings. */
  private _drawWeddellSeal(
    ctx: CanvasRenderingContext2D,
    seal: WhaleState,
    x: number,
    y: number,
    time: number,
    xrayMode = true,
    isSleeping = false,
    inspectZoom = 1
  ): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(seal.angle);
    if (seal.facing < 0) ctx.scale(-1, 1);
    if (seal.upsideDown) ctx.scale(1, -1);

    const scale = seal.scale || 1;
    ctx.scale(scale, scale);

    const effort = isSleeping || seal.swimFreq === 0 ? 0 : Math.max(0, 1 - (seal.glideFactor ?? 0));
    const phase = seal.swimPhase ?? time * seal.swimFreq;
    const swim = Math.sin(phase) * 10 * effort;
    const finBob = 0.04 + (Math.sin(phase + 1.1) * 0.14 - 0.04) * effort;

    if (seal.depth > 180) {
      this._drawGlowSprite(
        ctx,
        4,
        0,
        86,
        42,
        xrayMode ? 'hero_xray' : 'hero_seal',
        xrayMode ? 92 : 130,
        xrayMode ? 232 : 214,
        255,
        xrayMode ? 0.34 : 0.28
      );
    }

    // Twin rear hind flippers
    ctx.save();
    ctx.translate(-56, 2);
    ctx.rotate(swim * 0.017);
    ctx.fillStyle = xrayMode ? 'rgba(116, 152, 184, 0.44)' : '#445261';
    ctx.beginPath();
    ctx.moveTo(0, -5);
    ctx.quadraticCurveTo(-17, -14, -30, -13);
    ctx.quadraticCurveTo(-22, -2, -13, 0);
    ctx.quadraticCurveTo(-22, 4, -29, 13);
    ctx.quadraticCurveTo(-16, 13, 0, 5);
    ctx.closePath();
    ctx.fill();
    if (xrayMode) {
      ctx.strokeStyle = 'rgba(138, 232, 255, 0.6)';
      ctx.lineWidth = this._zoomStroke(1.25);
      ctx.stroke();
    }
    ctx.restore();

    // Sleek fusiform Weddell Seal torso & rounded cat-like head
    const bodyGrad = this._getCachedGradient(xrayMode ? 'weddell_body_xray' : 'weddell_body_ext', () => {
      const g = ctx.createLinearGradient(0, -24, 0, 24);
      if (xrayMode) {
        g.addColorStop(0, 'rgba(118, 158, 192, 0.34)');
        g.addColorStop(0.55, 'rgba(84, 118, 152, 0.25)');
        g.addColorStop(1, 'rgba(164, 198, 224, 0.32)');
      } else {
        g.addColorStop(0, '#3a4654');
        g.addColorStop(0.52, '#5a6b7c');
        g.addColorStop(1, '#bccbd8');
      }
      return g;
    });

    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.moveTo(-58, 1);
    ctx.bezierCurveTo(-40, -18, -8, -24, 24, -19);
    ctx.bezierCurveTo(42, -16, 56, -13, 64, -7);
    ctx.quadraticCurveTo(72, -2, 70, 5);
    ctx.quadraticCurveTo(64, 11, 52, 12);
    ctx.bezierCurveTo(32, 20, -2, 23, -34, 15);
    ctx.quadraticCurveTo(-50, 10, -58, 1);
    ctx.closePath();
    ctx.fill();

    if (xrayMode) {
      ctx.strokeStyle = 'rgba(146, 234, 255, 0.8)';
      ctx.lineWidth = this._zoomStroke(1.85);
      ctx.stroke();
    }

    // Characteristic silvery-white mottled spots along flanks (subtle in X-Ray, vivid in Exterior)
    const spots: ReadonlyArray<readonly [number, number, number, number]> = [
      [-26, -6, 6, 3.2],
      [-10, -10, 7, 3.6],
      [8, -7, 6.5, 3.2],
      [24, -4, 5.5, 2.8],
      [-18, 6, 6, 3],
      [2, 8, 7, 3.2],
      [18, 7, 5.5, 2.6],
    ];
    ctx.fillStyle = xrayMode ? 'rgba(216, 242, 255, 0.14)' : 'rgba(226, 242, 255, 0.42)';
    for (const [sx, sy, rx, ry] of spots) {
      ctx.beginPath();
      ctx.ellipse(sx, sy, rx, ry, -0.15, 0, Math.PI * 2);
      ctx.fill();
    }

    // Smooth X-Ray internal organs (Lungs, Heart, Spleen Turbo, Aorta O2 Surge)
    if (this.xrayAlpha > 0.02) {
      ctx.save();
      ctx.globalAlpha = this.xrayAlpha;
      this._drawWeddellOrgans(ctx, seal, time);
      ctx.restore();
    }

    // Sci-Fi Underwater Trill wave rings radiating from throat
    const trill = seal.trillGlow ?? 0;
    if (trill > 0.04) {
      ctx.save();
      for (let i = 0; i < 3; i++) {
        const r = 14 + i * 11 + (1 - trill) * 18;
        ctx.strokeStyle = `rgba(182, 162, 255, ${trill * (0.65 - i * 0.18)})`;
        ctx.lineWidth = this._zoomStroke(1.7);
        ctx.beginPath();
        ctx.arc(54, 4, r, -0.7, 0.7);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Jaw opening + subtle protruding ice-reaming upper canine tooth
    if (seal.jawOpen > 0.08) {
      ctx.fillStyle = '#5a2232';
      ctx.beginPath();
      ctx.ellipse(63, 7, 6, 3.8 * seal.jawOpen, 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f8fbff';
      ctx.beginPath();
      ctx.moveTo(65, 4.2);
      ctx.lineTo(67.2, 7.6);
      ctx.lineTo(63.4, 5.2);
      ctx.closePath();
      ctx.fill();
    }

    // Big soulful dark low-light eye (closed peacefully during breathing-hole float nap)
    if (isSleeping) {
      ctx.strokeStyle = 'rgba(224, 246, 255, 0.85)';
      ctx.lineWidth = this._zoomStroke(1.9);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(55, -2.5, 4, 0.2, Math.PI - 0.2);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#080e1a';
      ctx.beginPath();
      ctx.arc(55, -2.5, 4.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(56.4, -4, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Fine cat-like whiskers
    ctx.strokeStyle = 'rgba(218, 242, 255, 0.62)';
    ctx.lineWidth = this._zoomStroke(1.05);
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(64, 2 + i * 2);
      ctx.quadraticCurveTo(74, 4 + i * 3.8, 81, 8 + i * 4.6);
      ctx.stroke();
    }

    // Front pectoral flipper
    ctx.save();
    ctx.translate(18, 13);
    ctx.rotate(0.42 + finBob);
    ctx.fillStyle = xrayMode ? 'rgba(116, 152, 184, 0.45)' : '#445261';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-4, 16, -15, 20);
    ctx.quadraticCurveTo(-18, 9, -7, -2);
    ctx.closePath();
    ctx.fill();
    if (xrayMode) {
      ctx.strokeStyle = 'rgba(138, 232, 255, 0.55)';
      ctx.lineWidth = this._zoomStroke(1.15);
      ctx.stroke();
    }
    ctx.restore();

    if (!isSleeping && (seal.glideFactor ?? 0) > 0.35) {
      this._drawGlideSlipstream(ctx, 64, 23, seal.glideFactor!, time);
    }

    ctx.restore();

    if (this.xrayAlpha > 0.05) {
      ctx.save();
      ctx.globalAlpha = this.xrayAlpha;
      this._drawWeddellOrganLabels(ctx, seal, x, y, inspectZoom);
      ctx.restore();
    }
  }

  /** Renders Weddell Seal X-Ray organs: contracting Spleen O₂ Turbo, exhaled lungs, and bradycardia heart. */
  private _drawWeddellOrgans(ctx: CanvasRenderingContext2D, seal: WhaleState, time: number): void {
    const lungVol = seal.lungVolume ?? 0.4;
    const spleenC = seal.spleenContraction ?? 0;

    // 1. Dorsal aorta carrying oxygen-rich red blood cells from spleen -> heart -> brain
    ctx.save();
    ctx.strokeStyle = `rgba(255, 92, 118, ${0.45 + spleenC * 0.45})`;
    ctx.lineWidth = this._zoomStroke(3.2 + spleenC * 1.4);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-22, 1);
    ctx.quadraticCurveTo(6, -9, 46, -4);
    ctx.stroke();

    // Animated O2-rich RBC pulse dots streaming forward when Spleen Turbo is active
    if (spleenC > 0.12) {
      for (let i = 0; i < 4; i++) {
        const t = ((time * 0.95 + i * 0.25) % 1);
        const px = lerp(-20, 42, t);
        const py = -5 * Math.sin(t * Math.PI);
        ctx.fillStyle = `rgba(255, 214, 110, ${0.45 + spleenC * 0.5})`;
        ctx.beginPath();
        ctx.arc(px, py, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // 2. Contracting Spleen ("Spleen Turbo" — visibly shrinks as it squeezes RBCs out!)
    ctx.save();
    const spleenRx = lerp(12.5, 6.8, spleenC);
    const spleenRy = lerp(6.8, 3.8, spleenC);
    const spleenGlow = 0.55 + spleenC * 0.45;
    if (spleenC > 0.3) {
      this._drawGlowSprite(ctx, -22, 2, spleenRx + 10, spleenRy + 8, 'spleen_amber', 255, 168, 76, 0.42 + spleenC * 0.25);
    } else {
      this._drawGlowSprite(ctx, -22, 2, spleenRx + 8, spleenRy + 7, 'spleen_red', 239, 68, 98, 0.35);
    }
    ctx.fillStyle = lerpColor([192, 48, 76], [255, 148, 76], spleenC);
    ctx.globalAlpha = spleenGlow;
    ctx.beginPath();
    ctx.ellipse(-22, 2, spleenRx, spleenRy, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 224, 150, 0.75)';
    ctx.lineWidth = this._zoomStroke(1.2);
    ctx.stroke();
    ctx.restore();

    // 3. Collapsible Lungs
    ctx.save();
    const lungH = Math.max(2.6, 10.5 * lungVol);
    ctx.fillStyle = `rgba(248, 165, 194, ${0.4 + lungVol * 0.35})`;
    ctx.strokeStyle = 'rgba(255, 215, 232, 0.78)';
    ctx.lineWidth = this._zoomStroke(1.25);
    ctx.beginPath();
    ctx.ellipse(5, -2, 16, lungH, -0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // 4. Beating Heart (75 bpm -> 12–14 bpm bradycardia)
    ctx.save();
    const beat = Math.pow(Math.max(0, Math.sin(seal.heartPhase || 0)), 4);
    const hScale = 1 + beat * 0.28;
    ctx.translate(22, 5);
    ctx.scale(hScale, hScale);
    this._drawGlowSprite(ctx, 0, -0.5, 12 + beat * 5, 12 + beat * 5, 'heart_red', 255, 59, 92, 0.48 + beat * 0.24);
    ctx.fillStyle = '#ff3b5c';
    ctx.beginPath();
    ctx.moveTo(0, 4.2);
    ctx.bezierCurveTo(-6, 0, -6.5, -5.2, -2.2, -5.2);
    ctx.bezierCurveTo(-0.4, -5.2, 0, -3.2, 0, -2.2);
    ctx.bezierCurveTo(0, -3.2, 0.4, -5.2, 2.2, -5.2);
    ctx.bezierCurveTo(6.5, -5.2, 6, 0, 0, 4.2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 5. Flexible Ribcage arcs
    ctx.save();
    ctx.strokeStyle = 'rgba(220, 245, 255, 0.42)';
    ctx.lineWidth = this._zoomStroke(1.15);
    for (let i = 0; i < 6; i++) {
      const rx = -8 + i * 5.2;
      const ribH = Math.max(4, 11.5 * (0.36 + 0.64 * lungVol));
      ctx.beginPath();
      ctx.moveTo(rx, -ribH);
      ctx.quadraticCurveTo(rx + 2, 0, rx - 1, ribH * 0.78);
      ctx.stroke();
    }
    ctx.restore();
  }

  /** Computes and renders upright X-Ray physiology labels for the Weddell Seal. */
  private _drawWeddellOrganLabels(
    ctx: CanvasRenderingContext2D,
    seal: WhaleState,
    x: number,
    y: number,
    inspectZoom = 1
  ): void {
    const lungPct = Math.round((seal.lungVolume ?? 0.4) * 100);
    const spleenPct = Math.round((seal.spleenContraction ?? 0) * 100);
    const bpm = Math.round(seal.bpm);

    const spleenPt = this._projectDiverPoint(seal, x, y, -22, 2);
    const lungPt = this._projectDiverPoint(seal, x, y, 5, -2);
    const heartPt = this._projectDiverPoint(seal, x, y, 22, 5);

    const spleenText =
      spleenPct >= 45
        ? `Spleen Turbo (${spleenPct}% • +O₂ Surge)`
        : 'Spleen Reserve (Ready)';
    const lungText =
      lungPct <= 22 ? `Lungs ${lungPct}% (Flat)` : `Lungs ${lungPct}% (Exhaled)`;

    this._renderLabelPills(
      ctx,
      [
        {
          organ: spleenPt,
          slot: { x: x - 92, y: y - 54 },
          text: spleenText,
          color: spleenPct >= 45 ? '#f5b942' : '#ff8fa3',
        },
        {
          organ: lungPt,
          slot: { x: x + 82, y: y - 54 },
          text: lungText,
          color: '#f8a5c2',
        },
        {
          organ: heartPt,
          slot: { x: x + 8, y: y + 66 },
          text: `♥ ${bpm} bpm`,
          color: '#ff6b81',
        },
      ],
      inspectZoom,
      x,
      y
    );
  }

  /** Renders the Arctic Narwhal (Monodon monoceros) with 3m spiraled sensory tusk, no dorsal fin, and X-Ray nerve canal + split-brain sleep. */
  private _drawNarwhal(
    ctx: CanvasRenderingContext2D,
    whale: WhaleState,
    x: number,
    y: number,
    time: number,
    xrayMode = true,
    isSleeping = false,
    inspectZoom = 1
  ): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(whale.angle);
    if (whale.facing < 0) ctx.scale(-1, 1);
    if (whale.upsideDown) ctx.scale(1, -1);

    const scale = whale.scale || 1;
    ctx.scale(scale, scale);

    const effort = isSleeping || whale.swimFreq === 0 ? 0 : Math.max(0, 1 - (whale.glideFactor ?? 0));
    const phase = whale.swimPhase ?? time * whale.swimFreq;
    const tailWag = Math.sin(phase) * 12 * effort;
    const finBob = 0.04 + (Math.sin(phase + 1.1) * 0.14 - 0.04) * effort;
    const tuskPulse = whale.tuskPulse ?? 0.35;

    if (whale.depth > 200) {
      this._drawGlowSprite(
        ctx,
        14,
        -2,
        108,
        44,
        xrayMode ? 'hero_xray' : 'hero_seal',
        xrayMode ? 92 : 130,
        xrayMode ? 232 : 224,
        255,
        xrayMode ? 0.36 : 0.3
      );
    }

    // Iconic 3-meter spiraled ivory tusk extending from upper-left lip
    ctx.save();
    const tuskLen = 96;
    const tuskGrad = this._getCachedGradient(xrayMode ? 'narwhal_tusk_xray' : 'narwhal_tusk_ext', () => {
      const g = ctx.createLinearGradient(74, -4, 74 + tuskLen, -8);
      if (xrayMode) {
        g.addColorStop(0, 'rgba(210, 240, 255, 0.52)');
        g.addColorStop(1, 'rgba(130, 232, 255, 0.32)');
      } else {
        g.addColorStop(0, '#e8e4d8');
        g.addColorStop(1, '#f8f6ee');
      }
      return g;
    });
    ctx.fillStyle = tuskGrad;
    ctx.beginPath();
    ctx.moveTo(74, -7.5);
    ctx.lineTo(74 + tuskLen, -6.2);
    ctx.lineTo(74, -1.5);
    ctx.closePath();
    ctx.fill();

    // Spiral grooves along the tusk
    ctx.strokeStyle = xrayMode ? 'rgba(146, 234, 255, 0.55)' : 'rgba(120, 114, 98, 0.45)';
    ctx.lineWidth = this._zoomStroke(1.05);
    for (let sx = 82; sx < 74 + tuskLen - 8; sx += 9) {
      const frac = (sx - 74) / tuskLen;
      const halfH = 3.0 * (1 - frac * 0.88);
      ctx.beginPath();
      ctx.moveTo(sx, -4.8 - halfH);
      ctx.lineTo(sx + 4.5, -4.8 + halfH);
      ctx.stroke();
    }

    // Glowing 10-Million-Nerve Pulp Canal inside the tusk in X-Ray mode!
    if (this.xrayAlpha > 0.02) {
      ctx.save();
      ctx.globalAlpha = this.xrayAlpha;
      const nerveGlow = 0.5 + 0.5 * Math.sin(time * 5.2) * Math.max(0.4, tuskPulse);
      ctx.strokeStyle = tuskPulse > 0.72 ? `rgba(245, 185, 66, ${0.26 + nerveGlow * 0.14})` : `rgba(56, 232, 255, ${0.24 + nerveGlow * 0.14})`;
      ctx.lineWidth = this._zoomStroke(5.5);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(64, -4.8);
      ctx.lineTo(74 + tuskLen * 0.92, -6.1);
      ctx.stroke();

      ctx.strokeStyle = tuskPulse > 0.72 ? `rgba(245, 185, 66, ${0.7 + nerveGlow * 0.3})` : `rgba(56, 232, 255, ${0.65 + nerveGlow * 0.35})`;
      ctx.lineWidth = this._zoomStroke(1.8);
      ctx.beginPath();
      ctx.moveTo(64, -4.8);
      ctx.lineTo(74 + tuskLen * 0.92, -6.1);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();

    // Sweeping horizontal tail flukes (distinctive convex trailing edge of Narwhals)
    ctx.save();
    ctx.translate(-68, 0);
    ctx.rotate(tailWag * 0.016);
    ctx.fillStyle = xrayMode ? 'rgba(116, 158, 194, 0.44)' : '#3d4f63';
    ctx.beginPath();
    ctx.moveTo(0, -5);
    ctx.quadraticCurveTo(-16, -24, -32, -26);
    ctx.quadraticCurveTo(-24, -8, -14, 0);
    ctx.quadraticCurveTo(-24, 8, -32, 26);
    ctx.quadraticCurveTo(-16, 24, 0, 5);
    ctx.closePath();
    ctx.fill();
    if (xrayMode) {
      ctx.strokeStyle = 'rgba(138, 232, 255, 0.6)';
      ctx.lineWidth = this._zoomStroke(1.25);
      ctx.stroke();
    }
    ctx.restore();

    // Rounded, dorsal-finless Narwhal torso & bulbous echolocation melon forehead
    const bodyGrad = this._getCachedGradient(xrayMode ? 'narwhal_body_xray' : 'narwhal_body_ext', () => {
      const g = ctx.createLinearGradient(0, -26, 0, 26);
      if (xrayMode) {
        g.addColorStop(0, 'rgba(104, 152, 192, 0.36)');
        g.addColorStop(0.55, 'rgba(72, 114, 152, 0.26)');
        g.addColorStop(1, 'rgba(180, 214, 238, 0.32)');
      } else {
        g.addColorStop(0, '#3a4b5e');
        g.addColorStop(0.48, '#6f859c');
        g.addColorStop(1, '#dce9f4');
      }
      return g;
    });

    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.moveTo(-70, 0);
    ctx.bezierCurveTo(-46, -22, -6, -26, 36, -22);
    ctx.bezierCurveTo(58, -20, 74, -15, 79, -5);
    ctx.quadraticCurveTo(81, 5, 70, 11);
    ctx.bezierCurveTo(46, 21, -2, 24, -44, 14);
    ctx.quadraticCurveTo(-60, 10, -70, 0);
    ctx.closePath();
    ctx.fill();

    if (xrayMode) {
      ctx.strokeStyle = 'rgba(146, 234, 255, 0.82)';
      ctx.lineWidth = this._zoomStroke(1.9);
      ctx.stroke();
    }

    // Characteristic mottled Arctic leopard-like grey-white dorsal speckling
    const mottles: ReadonlyArray<readonly [number, number, number, number]> = [
      [-32, -8, 6.5, 3],
      [-14, -12, 7.5, 3.2],
      [6, -11, 7, 3.4],
      [26, -9, 6.5, 3],
      [44, -7, 5.5, 2.6],
      [-20, 4, 6, 2.6],
      [8, 6, 7, 2.8],
    ];
    ctx.fillStyle = xrayMode ? 'rgba(220, 246, 255, 0.14)' : 'rgba(232, 244, 255, 0.48)';
    for (const [mx, my, rx, ry] of mottles) {
      ctx.beginPath();
      ctx.ellipse(mx, my, rx, ry, -0.1, 0, Math.PI * 2);
      ctx.fill();
    }

    // Smooth X-Ray internal organs (Melon, Split Brain in Sleep, Lungs, Heart, Myoglobin Muscle)
    if (this.xrayAlpha > 0.02) {
      ctx.save();
      ctx.globalAlpha = this.xrayAlpha;
      this._drawNarwhalOrgans(ctx, whale, time, isSleeping);
      ctx.restore();
    }

    // Eye (peacefully closed during half-brain rest, alert dark eye otherwise)
    if (isSleeping) {
      ctx.strokeStyle = 'rgba(224, 246, 255, 0.85)';
      ctx.lineWidth = this._zoomStroke(1.8);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(58, 1.5, 3.6, 0.2, Math.PI - 0.2);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#09111f';
      ctx.beginPath();
      ctx.arc(58, 1.5, 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(59.2, 0.3, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Pectoral flipper (short, upturned tip typical of Narwhals)
    ctx.save();
    ctx.translate(22, 14);
    ctx.rotate(0.45 + finBob);
    ctx.fillStyle = xrayMode ? 'rgba(116, 158, 194, 0.45)' : '#44586e';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-4, 17, -17, 21);
    ctx.quadraticCurveTo(-20, 10, -8, -2);
    ctx.closePath();
    ctx.fill();
    if (xrayMode) {
      ctx.strokeStyle = 'rgba(138, 232, 255, 0.55)';
      ctx.lineWidth = this._zoomStroke(1.15);
      ctx.stroke();
    }
    ctx.restore();

    if (!isSleeping && (whale.glideFactor ?? 0) > 0.35) {
      this._drawGlideSlipstream(ctx, 78, 26, whale.glideFactor!, time);
    }

    ctx.restore();

    if (this.xrayAlpha > 0.05) {
      ctx.save();
      ctx.globalAlpha = this.xrayAlpha;
      this._drawNarwhalOrganLabels(ctx, whale, x, y, isSleeping, inspectZoom);
      ctx.restore();
    }
  }

  /** Draws subtle laminar slipstream lines past the diver during passive negative-buoyancy Glide Mode. */
  private _drawGlideSlipstream(
    ctx: CanvasRenderingContext2D,
    halfLen: number,
    halfHeight: number,
    glideFactor: number,
    time: number
  ): void {
    const intensity = Math.max(0, Math.min(1, (glideFactor - 0.35) / 0.65));
    if (intensity <= 0.01) return;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineWidth = this._zoomStroke(1.25);
    const bands = [-1.18, 0.0, 1.18];
    for (let i = 0; i < bands.length; i++) {
      const yBase = bands[i]! * halfHeight;
      const phaseOffset = (time * 1.45 + i * 0.37) % 1;
      const startX = halfLen * (0.65 - phaseOffset * 0.45);
      const len = halfLen * (0.68 + (i === 1 ? 0.14 : 0));
      const endX = startX - len;
      const grad = ctx.createLinearGradient(startX, yBase, endX, yBase);
      const alpha = (i === 1 ? 0.24 : 0.34) * intensity * Math.sin(phaseOffset * Math.PI);
      grad.addColorStop(0, 'rgba(110, 255, 232, 0)');
      grad.addColorStop(0.45, `rgba(110, 255, 232, ${alpha.toFixed(3)})`);
      grad.addColorStop(1, 'rgba(110, 255, 232, 0)');
      ctx.strokeStyle = grad;
      ctx.beginPath();
      ctx.moveTo(startX, yBase);
      ctx.quadraticCurveTo((startX + endX) * 0.5, yBase + (i - 1) * 3.5, endX, yBase);
      ctx.stroke();
    }
    ctx.restore();
  }

  /** Renders Arctic Narwhal X-Ray organs: 10-million-nerve sensory tusk pulse, melon sonar lens, lungs, and heart. */
  private _drawNarwhalOrgans(
    ctx: CanvasRenderingContext2D,
    whale: WhaleState,
    _time: number,
    isSleeping: boolean
  ): void {
    const lungVol = whale.lungVolume ?? 1;

    // 1. High-myoglobin crimson dorsal muscle band
    const oxyAlpha = 0.26 + (whale.oxygen / 100) * 0.48;
    ctx.save();
    ctx.strokeStyle = `rgba(239, 68, 98, ${oxyAlpha})`;
    ctx.lineWidth = this._zoomStroke(5.5);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-48, -6);
    ctx.quadraticCurveTo(-12, -16, 28, -14);
    ctx.stroke();
    ctx.restore();

    // 2. Echolocation Melon (glows bright cyan when firing 5° laser sonar)
    ctx.save();
    const melonGlow = 0.38 + Math.min(0.62, whale.sonarFlash * 0.75);
    this._drawGlowSprite(ctx, 64, -10, 18 + whale.sonarFlash * 8, 12 + whale.sonarFlash * 5, 'cyan_glow', 56, 232, 255, 0.35 + whale.sonarFlash * 0.4);
    ctx.fillStyle = `rgba(56, 232, 255, ${melonGlow})`;
    ctx.beginPath();
    ctx.ellipse(64, -10, 10.5, 6.5, 0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 3. Unihemispheric Split Brain (highlighted during Half-Brain Ice-Lead Sleep!)
    if (isSleeping) {
      const leftAsleep = (whale.sleepHemisphere ?? 'left') === 'left';
      ctx.save();
      this._drawGlowSprite(
        ctx,
        47,
        -11,
        10,
        9,
        leftAsleep ? 'brain_indigo' : 'cyan_glow',
        leftAsleep ? 129 : 56,
        leftAsleep ? 140 : 232,
        leftAsleep ? 248 : 255,
        0.52
      );
      this._drawGlowSprite(
        ctx,
        54,
        -9,
        10,
        9,
        leftAsleep ? 'cyan_glow' : 'brain_indigo',
        leftAsleep ? 56 : 129,
        leftAsleep ? 232 : 140,
        leftAsleep ? 255 : 248,
        0.52
      );
      // Left lobe
      ctx.fillStyle = leftAsleep ? 'rgba(129, 140, 248, 0.85)' : 'rgba(56, 232, 255, 0.92)';
      ctx.beginPath();
      ctx.ellipse(47, -11, 5.2, 4.2, 0, 0, Math.PI * 2);
      ctx.fill();
      // Right lobe
      ctx.fillStyle = leftAsleep ? 'rgba(56, 232, 255, 0.92)' : 'rgba(129, 140, 248, 0.85)';
      ctx.beginPath();
      ctx.ellipse(54, -9, 5.2, 4.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 4. Collapsible Lungs
    ctx.save();
    const lungH = Math.max(2.6, 11.5 * lungVol);
    ctx.fillStyle = `rgba(248, 165, 194, ${0.4 + lungVol * 0.35})`;
    ctx.strokeStyle = 'rgba(255, 215, 232, 0.78)';
    ctx.lineWidth = this._zoomStroke(1.25);
    ctx.beginPath();
    ctx.ellipse(4, -2, 18, lungH, -0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // 5. Beating Heart (60 bpm -> 6 bpm deep-freeze bradycardia)
    ctx.save();
    const beat = Math.pow(Math.max(0, Math.sin(whale.heartPhase || 0)), 4);
    const hScale = 1 + beat * 0.28;
    ctx.translate(24, 5);
    ctx.scale(hScale, hScale);
    this._drawGlowSprite(ctx, 0, -0.5, 12 + beat * 5, 12 + beat * 5, 'heart_red', 255, 59, 92, 0.48 + beat * 0.24);
    ctx.fillStyle = '#ff3b5c';
    ctx.beginPath();
    ctx.moveTo(0, 4.4);
    ctx.bezierCurveTo(-6, 0, -6.5, -5.2, -2.2, -5.2);
    ctx.bezierCurveTo(-0.4, -5.2, 0, -3.2, 0, -2.2);
    ctx.bezierCurveTo(0, -3.2, 0.4, -5.2, 2.2, -5.2);
    ctx.bezierCurveTo(6.5, -5.2, 6, 0, 0, 4.4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  /** Computes and renders upright X-Ray physiology labels for the Arctic Narwhal. */
  private _drawNarwhalOrganLabels(
    ctx: CanvasRenderingContext2D,
    whale: WhaleState,
    x: number,
    y: number,
    isSleeping: boolean,
    inspectZoom = 1
  ): void {
    const lungPct = Math.round((whale.lungVolume ?? 1) * 100);
    const bpm = Math.round(whale.bpm);

    const tuskPt = this._projectDiverPoint(whale, x, y, 120, -6);
    const lungPt = this._projectDiverPoint(whale, x, y, 4, -2);
    const heartPt = this._projectDiverPoint(whale, x, y, 24, 5);
    const brainPt = this._projectDiverPoint(whale, x, y, 50, -10);

    const pills = [
      {
        organ: tuskPt,
        slot: { x: x + 128, y: y - 54 },
        text: (whale.tuskPulse ?? 0) > 0.72 ? 'Tusk-Tap Stun! ⚡' : 'Tusk • 10M Nerves',
        color: (whale.tuskPulse ?? 0) > 0.72 ? '#f5b942' : '#38e8ff',
      },
      {
        organ: isSleeping ? brainPt : lungPt,
        slot: { x: x - 86, y: y - 54 },
        text: isSleeping
          ? `Half-Brain Sleep (${(whale.sleepHemisphere ?? 'left') === 'left' ? 'L' : 'R'} Resting)`
          : lungPct <= 22
            ? `Lungs ${lungPct}% (Flat)`
            : `Lungs ${lungPct}%`,
        color: isSleeping ? '#a5b4fc' : '#f8a5c2',
      },
      {
        organ: heartPt,
        slot: { x: x + 8, y: y + 66 },
        text: `♥ ${bpm} bpm`,
        color: '#ff6b81',
      },
    ];

    this._renderLabelPills(ctx, pills, inspectZoom, x, y);
  }

  /** Renders Elephant Seal X-Ray organs: vasoconstricted core blood flow, exhaled lungs, and 6-bpm heart. */
  private _drawSealOrgans(ctx: CanvasRenderingContext2D, seal: WhaleState, time: number): void {
    const lungVol = seal.lungVolume ?? 0.38;
    const vaso = seal.vasoconstriction ?? 0;

    // 1. Peripheral Blood Flow (shifts from warm crimson -> icy cool blue when restricted!)
    const periphColor = lerpColor([239, 68, 98], [76, 175, 255], vaso);
    ctx.save();
    ctx.strokeStyle = periphColor;
    ctx.globalAlpha = 0.68;
    ctx.lineWidth = this._zoomStroke(2.6 - vaso * 1.1);
    ctx.beginPath();
    ctx.moveTo(20, 6);
    ctx.lineTo(10, 22); // to front flipper
    ctx.moveTo(-22, 4);
    ctx.lineTo(-56, 2); // to rear flippers
    ctx.stroke();
    ctx.restore();

    // 2. Core Oxygen-Rich Blood Tank (Heart -> Brain & Spine stays vivid crimson!)
    const oxyAlpha = 0.4 + (seal.oxygen / 100) * 0.5;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = `rgba(244, 63, 94, ${oxyAlpha * 0.24})`;
    ctx.lineWidth = this._zoomStroke(11);
    ctx.beginPath();
    ctx.moveTo(45, -10);
    ctx.quadraticCurveTo(28, -4, 18, 4);
    ctx.quadraticCurveTo(-6, -2, -26, -3);
    ctx.stroke();

    ctx.strokeStyle = `rgba(244, 63, 94, ${oxyAlpha})`;
    ctx.lineWidth = this._zoomStroke(5);
    ctx.beginPath();
    ctx.moveTo(45, -10);
    ctx.quadraticCurveTo(28, -4, 18, 4);
    ctx.quadraticCurveTo(-6, -2, -26, -3);
    ctx.stroke();

    // Brain highlight
    ctx.fillStyle = 'rgba(255, 130, 160, 0.88)';
    ctx.beginPath();
    ctx.ellipse(44, -11, 8, 5.5, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 3. Exhaled & Collapsing Lungs
    ctx.save();
    const breathPulse = lungVol > 0.5 ? Math.sin(time * 3.2) * 1.2 : 0;
    const lungH = Math.max(2.6, 11 * lungVol + breathPulse);
    const lungW = 16 + (1 - lungVol) * 2;
    const lungY = -4 + (1 - lungVol) * 4;
    this._drawGlowSprite(ctx, 4, lungY, lungW + 8, lungH + 7, 'lung_pink', 255, 118, 152, 0.35);
    ctx.fillStyle = 'rgba(255, 146, 176, 0.85)';
    ctx.beginPath();
    ctx.ellipse(4, lungY, lungW, lungH, -0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 228, 236, 0.9)';
    ctx.lineWidth = this._zoomStroke(1.2);
    ctx.stroke();
    ctx.restore();

    // 4. Hinged Ribcage flexing inward
    ctx.save();
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.58)';
    ctx.lineWidth = this._zoomStroke(1.4);
    const ribFlex = (1 - lungVol) * 4.5;
    for (let r = 0; r < 5; r++) {
      const rx = -10 + r * 6.5;
      ctx.beginPath();
      ctx.moveTo(rx, -15 + ribFlex * 0.35);
      ctx.quadraticCurveTo(rx - 2, 0, rx + 1, 12 - ribFlex);
      ctx.stroke();
    }
    ctx.restore();

    // 5. Live Beating Heart (drops from 100 bpm -> 6–8 bpm!)
    ctx.save();
    const beatPulse = Math.pow(Math.max(0, Math.sin(seal.heartPhase || 0)), 6);
    const hScale = 1 + beatPulse * 0.38;
    ctx.translate(22, 6);
    ctx.scale(hScale, hScale);
    this._drawGlowSprite(ctx, 0, -0.5, 13 + beatPulse * 6, 13 + beatPulse * 6, 'heart_red', 255, 59, 92, 0.5 + beatPulse * 0.25);
    ctx.fillStyle = '#ff3b5c';
    ctx.beginPath();
    ctx.moveTo(0, 4.5);
    ctx.bezierCurveTo(-6, 1, -6, -5.5, 0, -2.5);
    ctx.bezierCurveTo(6, -5.5, 6, 1, 0, 4.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  /** Computes and renders upright X-Ray physiology labels for the Southern Elephant Seal. */
  private _drawSealOrganLabels(
    ctx: CanvasRenderingContext2D,
    seal: WhaleState,
    sx: number,
    sy: number,
    inspectZoom = 1
  ): void {
    const lungPct = Math.round((seal.lungVolume ?? 0.38) * 100);
    const coreOnly = (seal.vasoconstriction ?? 0) > 0.55;
    const labels = [
      {
        organ: this._projectDiverPoint(seal, sx, sy, 44, -11),
        slot: { x: sx + 108, y: sy - 58 },
        text: coreOnly ? 'Core Blood (Restricted)' : 'Blood: Full Circulation',
        color: coreOnly ? '#5ce1ff' : '#fb7185',
      },
      {
        organ: this._projectDiverPoint(seal, sx, sy, 4, -4),
        slot: { x: sx - 96, y: sy - 58 },
        text: `Lungs ${lungPct}%${lungPct <= 20 ? ' (Exhaled/Flat)' : ''}`,
        color: '#ff9ab6',
      },
      {
        organ: this._projectDiverPoint(seal, sx, sy, 22, 6),
        slot: { x: sx + 14, y: sy + 68 },
        text: `♥ ${Math.round(seal.bpm)} bpm`,
        color: '#ff5c7c',
      },
    ];
    this._renderLabelPills(ctx, labels, inspectZoom, sx, sy);
  }

  // ==================== PREY & POLAR WILDLIFE SPRITES ====================

  /** Renders the active target prey (Colossal Squid, Toothfish, Lanternfish, Octopus, Halibut, etc.) with jet/escape motion. */
  private _drawPrey(
    ctx: CanvasRenderingContext2D,
    prey: PreyInstance,
    x: number,
    y: number,
    time: number
  ): void {
    ctx.save();
    ctx.translate(x, y);
    if (prey.facing < 0) ctx.scale(-1, 1);
    if (prey.angle) ctx.rotate(prey.angle);

    const bob = prey.data.habitat === 'benthic' ? 0 : Math.sin(time * 3.5) * 4;
    ctx.translate(0, bob);

    const deepBoost = prey.depth > 600 ? Math.min(1, (prey.depth - 600) / 500) : 0;
    const haloRadius = (68 + deepBoost * 24) * prey.data.size;
    const isColossalPrey = prey.data.type === 'colossal';
    this._drawGlowSprite(
      ctx,
      0,
      0,
      haloRadius,
      haloRadius,
      isColossalPrey ? 'prey_colossal' : 'prey_cyan',
      isColossalPrey ? 255 : 76,
      isColossalPrey ? 68 : 230,
      isColossalPrey ? 112 : 194,
      (isColossalPrey ? 0.38 : 0.3) + deepBoost * 0.16
    );

    const id = prey.data.id;
    const s = prey.data.size;
    ctx.scale(s, s);

    if (id === 'colossal_squid' || id === 'warty_squid' || id === 'glass_squid') {
      const isColossal = id === 'colossal_squid';
      const isGlass = id === 'glass_squid';
      // Mantle visibly swells during water-intake pause & narrows during jet push!
      const swell = 0.88 + (prey.mantleExpand ?? 0.5) * 0.3;

      ctx.strokeStyle = isGlass ? 'rgba(180, 252, 255, 0.72)' : prey.data.color;
      ctx.lineCap = 'round';
      for (let i = 0; i < (isColossal ? 8 : 6); i++) {
        const offset = (i - (isColossal ? 3.5 : 2.5)) * 2.5;
        const isFeedingTentacle = isColossal && (i === 1 || i === 6);
        const len = isFeedingTentacle ? 86 : isColossal ? 48 : 38;
        ctx.lineWidth = isFeedingTentacle ? 2.1 : isColossal ? 2.5 : 2.0;
        ctx.beginPath();
        ctx.moveTo(-14, offset);
        ctx.bezierCurveTo(
          -14 - len * 0.4,
          offset + Math.sin(time * 5 + i) * 9,
          -14 - len * 0.75,
          offset - Math.cos(time * 4.5 + i) * 11,
          -14 - len,
          offset + Math.sin(time * 6 + i * 1.3) * 8
        );
        ctx.stroke();

        if (isFeedingTentacle) {
          ctx.fillStyle = '#ffe066';
          ctx.beginPath();
          ctx.arc(-14 - len + 4, offset + Math.sin(time * 6 + i * 1.3) * 7, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Sleek triangular tail fins (mantle tip)
      ctx.fillStyle = isGlass ? 'rgba(130, 245, 255, 0.35)' : prey.data.accent;
      ctx.beginPath();
      ctx.moveTo(14, 0);
      ctx.lineTo(34, -14 * swell);
      ctx.lineTo(42, 0);
      ctx.lineTo(34, 14 * swell);
      ctx.closePath();
      ctx.fill();

      // Slim, muscular torpedo mantle (much less bulky than the sperm whale!)
      ctx.fillStyle = isGlass ? 'rgba(150, 250, 255, 0.38)' : prey.data.color;
      ctx.strokeStyle = isGlass ? 'rgba(255,255,255,0.75)' : 'rgba(255,255,255,0.28)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(40, 0);
      ctx.quadraticCurveTo(16, -12 * swell, -14, -8 * swell);
      ctx.lineTo(-14, 8 * swell);
      ctx.quadraticCurveTo(16, 12 * swell, 40, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Dinner-plate eye on Colossal Squid
      const eyeR = isColossal ? 6.2 : 4.2;
      this._drawGlowSprite(ctx, -8, -2.5, isColossal ? 15 : 8.5, isColossal ? 15 : 8.5, 'sonar_gold', 255, 209, 102, 0.65);
      ctx.fillStyle = '#fff59d';
      ctx.beginPath();
      ctx.arc(-8, -2.5, eyeR, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#111827';
      ctx.beginPath();
      ctx.arc(-9, -2.5, eyeR * 0.45, 0, Math.PI * 2);
      ctx.fill();
    } else if (id === 'starry_skate') {
      const flap = Math.sin(time * 4.5) * 6;
      ctx.fillStyle = prey.data.color;
      ctx.beginPath();
      ctx.moveTo(34, 0);
      ctx.quadraticCurveTo(6, -24 + flap, -16, -5);
      ctx.lineTo(-42, 0);
      ctx.lineTo(-16, 5);
      ctx.quadraticCurveTo(6, 24 - flap, 34, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = prey.data.accent;
      const spots: ReadonlyArray<readonly [number, number]> = [
        [-4, -7],
        [8, -5],
        [4, 6],
        [-6, 8],
        [14, 0],
      ];
      for (const [sx, sy] of spots) {
        ctx.beginPath();
        ctx.arc(sx, sy, 2.0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (id === 'deep_octopus') {
      if (prey.hopJetting) {
        // Sleek, streamlined jet-hop posture with trailing ripple arms behind
        ctx.strokeStyle = prey.data.color;
        ctx.lineWidth = 3.5;
        ctx.lineCap = 'round';
        for (let i = 0; i < 6; i++) {
          const yOff = (i - 2.5) * 3.2;
          const wave = Math.sin(time * 9 + i * 0.9) * 5;
          ctx.beginPath();
          ctx.moveTo(-10, yOff * 0.6);
          ctx.quadraticCurveTo(-24, yOff + wave, -40, yOff * 1.1 - wave * 0.8);
          ctx.stroke();
        }
        ctx.fillStyle = prey.data.color;
        ctx.beginPath();
        ctx.ellipse(4, 0, 21, 11.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(11, -4, 3.1, 0, Math.PI * 2);
        ctx.arc(11, 4, 3.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#111';
        ctx.beginPath();
        ctx.arc(11.8, -4, 1.6, 0, Math.PI * 2);
        ctx.arc(11.8, 4, 1.6, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Seabed crawl posture: subtly breathing rounded mantle & arms gripping silt
        const swell = 0.92 + (prey.mantleExpand ?? 0.7) * 0.16;
        ctx.strokeStyle = prey.data.color;
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        for (let i = 0; i < 6; i++) {
          const ang = (i / 5 - 0.5) * 1.4;
          ctx.beginPath();
          ctx.moveTo(-4, 6);
          ctx.quadraticCurveTo(
            -18 + Math.cos(ang) * 8,
            16 + Math.sin(time * 4.5 + i) * 4,
            -26 + i * 9.5,
            22 + Math.cos(time * 3.8 + i) * 3
          );
          ctx.stroke();
        }
        ctx.fillStyle = prey.data.color;
        ctx.beginPath();
        ctx.ellipse(0, -4, 17 * swell, 18 / Math.sqrt(swell), 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(-6, 0, 3.5, 0, Math.PI * 2);
        ctx.arc(6, 0, 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#111';
        ctx.beginPath();
        ctx.arc(-6, 0, 1.8, 0, Math.PI * 2);
        ctx.arc(6, 0, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (id === 'halibut') {
      // Benthic Arctic Greenland Halibut (diamond flatfish silhouette)
      const tail = Math.sin(time * 5.2) * 5;
      ctx.fillStyle = prey.data.color;
      ctx.beginPath();
      ctx.moveTo(32, 0);
      ctx.quadraticCurveTo(10, -20, -20, -6);
      ctx.lineTo(-34, -12 + tail);
      ctx.lineTo(-29, tail * 0.3);
      ctx.lineTo(-34, 12 + tail);
      ctx.lineTo(-20, 6);
      ctx.quadraticCurveTo(10, 20, 32, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = prey.data.accent;
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(20, -4, 2.2, 0, Math.PI * 2);
      ctx.arc(16, -7, 1.8, 0, Math.PI * 2);
      ctx.fill();
    } else if (id === 'arctic_cod' || id === 'silverfish') {
      const offsets: ReadonlyArray<readonly [number, number]> = [
        [0, 0],
        [-20, -14],
        [18, -11],
        [-14, 14],
        [14, 12],
      ];
      offsets.forEach(([ox, oy], idx) => {
        ctx.save();
        ctx.translate(ox, oy + Math.sin(time * 6.5 + idx * 1.1) * 3.5);
        const grad = ctx.createLinearGradient(-16, -6, 16, 6);
        grad.addColorStop(0, '#78b8d8');
        grad.addColorStop(0.5, '#e6f8ff');
        grad.addColorStop(1, '#9cd8f4');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(15, 0);
        ctx.quadraticCurveTo(4, -6.5, -14, -2);
        ctx.lineTo(-20, -5.5);
        ctx.lineTo(-17, 0);
        ctx.lineTo(-20, 5.5);
        ctx.lineTo(-14, 2);
        ctx.quadraticCurveTo(4, 6.5, 15, 0);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(9.5, -1.2, 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
    } else if (id === 'grenadier') {
      const offsets: ReadonlyArray<readonly [number, number]> = [
        [0, 0],
        [-22, -16],
        [18, -14],
        [-14, 16],
      ];
      offsets.forEach(([ox, oy], idx) => {
        ctx.save();
        ctx.translate(ox, oy + Math.sin(time * 5 + idx) * 4);
        ctx.fillStyle = prey.data.color;
        ctx.beginPath();
        ctx.moveTo(16, 0);
        ctx.quadraticCurveTo(4, -9, -22, 0);
        ctx.quadraticCurveTo(4, 9, 16, 0);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(9, -2, 2.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(9.5, -2, 1.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
    } else {
      const tail = Math.sin(time * 6) * 6;
      ctx.fillStyle = prey.data.color;
      ctx.beginPath();
      ctx.moveTo(34, 0);
      ctx.quadraticCurveTo(10, -18, -24, -7);
      ctx.lineTo(-38, -14 + tail);
      ctx.lineTo(-34, tail * 0.4);
      ctx.lineTo(-38, 14 + tail);
      ctx.lineTo(-24, 7);
      ctx.quadraticCurveTo(10, 18, 34, 0);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = prey.data.accent;
      ctx.beginPath();
      ctx.ellipse(4, 6, 18, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(20, -4, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(21, -4, 2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  /** Draws a spinning bioluminescent cyan/violet "burglar alarm" ring fired by startled Crown and Comb Jellies. */
  private _drawBurglarAlarmRing(
    ctx: CanvasRenderingContext2D,
    cy: number,
    alarm: BurglarAlarmPhase,
    flipUpright: boolean
  ): void {
    if (!alarm.active || alarm.intensity <= 0.02) return;
    ctx.save();
    ctx.translate(0, cy);

    // Expanding outer shock rings
    const ring1 = 20 * alarm.ringRadiusScale;
    const ring2Phase = (alarm.ringRadiusScale - 1 + 0.82) % 1.65;
    const ring2 = 16 * (1 + ring2Phase);
    ctx.strokeStyle = `rgba(34, 211, 238, ${0.72 * alarm.intensity})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, ring1, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = `rgba(192, 132, 252, ${0.58 * alarm.intensity})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, ring2, 0, Math.PI * 2);
    ctx.stroke();

    // Rotating 8-node coronal bioluminescent pinwheel
    const orbitR = 21;
    for (let i = 0; i < 8; i++) {
      const a = alarm.spinRad + (i * Math.PI * 2) / 8;
      const trail = a - 0.34;
      const isEven = i % 2 === 0;
      ctx.strokeStyle = isEven
        ? `rgba(56, 232, 255, ${0.9 * alarm.intensity})`
        : `rgba(216, 180, 254, ${0.86 * alarm.intensity})`;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 0, orbitR, trail, a);
      ctx.stroke();

      const nx = Math.cos(a) * orbitR;
      const ny = Math.sin(a) * orbitR;
      this._drawGlowSprite(
        ctx,
        nx,
        ny,
        8,
        8,
        isEven ? 'alarm_cyan' : 'alarm_purple',
        isEven ? 34 : 192,
        isEven ? 211 : 132,
        isEven ? 238 : 252,
        0.65 * alarm.intensity
      );
      ctx.fillStyle = `rgba(255, 255, 255, ${0.95 * alarm.intensity})`;
      ctx.beginPath();
      ctx.arc(nx, ny, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }

    if (alarm.intensity > 0.32) {
      ctx.save();
      if (flipUpright) ctx.scale(-1, 1);
      ctx.font = '700 9px "Outfit", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = `rgba(165, 243, 252, ${0.92 * alarm.intensity})`;
      ctx.fillText('BURGLAR ALARM', 0, -30);
      ctx.restore();
    }

    ctx.restore();
  }

  /** Renders any of the 29 polar wildlife neighbor sprites (including Icefish clear-blood X-Ray and Whale Fall species). */
  private _drawCreature(
    ctx: CanvasRenderingContext2D,
    c: CreatureInstance,
    x: number,
    y: number,
    time: number,
    pxPerMeter = 4.5,
    xrayMode = false,
    heroDistPx = Infinity
  ): void {
    ctx.save();
    ctx.translate(x, y);
    if (c.vx < 0) ctx.scale(-1, 1);

    const k = c.data.kind;
    const isUprightOrRadial =
      k === 'jellyfish' ||
      k === 'comb_jelly' ||
      k === 'sea_spider' ||
      k === 'krill' ||
      k === 'dumbo' ||
      k === 'sea_star' ||
      k === 'sea_urchin' ||
      k === 'yeti_crab' ||
      k === 'giant_isopod' ||
      k === 'osedax_worm';
    const pitch = isUprightOrRadial
      ? 0
      : c.visualPitch ??
        Math.max(
          -0.55,
          Math.min(0.55, Math.atan2(c.vy * pxPerMeter, Math.max(28, Math.abs(c.vx) * (c.yieldFactor ?? 1))))
        );
    if (Math.abs(pitch) > 0.005) {
      ctx.rotate(pitch);
    }

    const t = time + c.phase;

    if (c.flashTimer > 0) {
      ctx.strokeStyle = `rgba(91, 245, 200, ${c.flashTimer})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, c.data.size + 8, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (k === 'penguin') {
      const flap = Math.sin(t * 10) * 6;
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.ellipse(0, 0, 22, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.ellipse(0, 3.5, 17, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.ellipse(12, 1, 5, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.moveTo(21, -1);
      ctx.lineTo(29, 1);
      ctx.lineTo(21, 3);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.ellipse(2, 5 + flap * 0.35, 10, 3.5, 0.4, 0, Math.PI * 2);
      ctx.fill();
    } else if (k === 'krill') {
      for (let i = 0; i < 9; i++) {
        const kx = Math.cos(i * 1.7 + t) * 20;
        const ky = Math.sin(i * 2.1 + t * 1.4) * 12;
        ctx.fillStyle = i % 2 === 0 ? '#ff7b89' : '#ffb3b8';
        ctx.beginPath();
        ctx.ellipse(kx, ky, 5, 2.2, 0.15, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (k === 'seal') {
      const wag = Math.sin(t * 5) * 4;
      ctx.fillStyle = '#7c8ea6';
      ctx.beginPath();
      ctx.ellipse(0, 0, 26, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.arc(20, -2, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#64748b';
      ctx.beginPath();
      ctx.moveTo(-22, 0);
      ctx.lineTo(-34, -8 + wag);
      ctx.lineTo(-34, 8 + wag);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(23, -4, 2.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (k === 'orca') {
      const tail = Math.sin(t * 4.5) * 6;
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.ellipse(0, 0, 42, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-6, -14);
      ctx.lineTo(-14, -38);
      ctx.lineTo(8, -14);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-36, 0);
      ctx.lineTo(-54, -14 + tail);
      ctx.lineTo(-48, tail * 0.3);
      ctx.lineTo(-54, 14 + tail);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.ellipse(6, 8, 24, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(24, -4, 6, 3, -0.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (k === 'comb_jelly') {
      const hue = (t * 80) % 360;
      const hueIdx = Math.round(hue / 30) % 12;
      const COMB_GLOW_PALETTE: ReadonlyArray<readonly [number, number, number]> = [
        [255, 77, 77], [255, 166, 77], [255, 255, 77], [166, 255, 77],
        [77, 255, 77], [77, 255, 166], [77, 255, 255], [77, 166, 255],
        [77, 77, 255], [166, 77, 255], [255, 77, 255], [255, 77, 166],
      ];
      const [cr, cg, cb] = COMB_GLOW_PALETTE[hueIdx]!;
      this._drawGlowSprite(ctx, 0, 0, 24, 29, `comb_${hueIdx}`, cr, cg, cb, 0.46);
      ctx.fillStyle = 'rgba(190, 245, 255, 0.24)';
      ctx.strokeStyle = `hsla(${hue}, 100%, 72%, 0.85)`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 14, 19, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      for (let r = -1; r <= 1; r++) {
        ctx.strokeStyle = `hsla(${(hue + r * 70 + 360) % 360}, 100%, 70%, 0.9)`;
        ctx.beginPath();
        ctx.moveTo(r * 6, -14);
        ctx.lineTo(r * 6, 14);
        ctx.stroke();
      }
      const alarm = computeBurglarAlarmPhase(c.alarmTimer ?? 0);
      this._drawBurglarAlarmRing(ctx, 0, alarm, c.vx < 0);
    } else if (k === 'elephant_seal') {
      const wag = Math.sin(t * 4) * 5;
      ctx.fillStyle = '#8a7967';
      ctx.beginPath();
      ctx.ellipse(0, 0, 28, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#6e6052';
      ctx.beginPath();
      ctx.arc(24, -1, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-24, 0);
      ctx.lineTo(-38, -9 + wag);
      ctx.lineTo(-38, 9 + wag);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(27, -3, 2.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (k === 'sperm_whale') {
      const tail = Math.sin(t * 3) * 5;
      ctx.fillStyle = '#3b506e';
      ctx.beginPath();
      ctx.ellipse(0, 0, 52, 17, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(14, -17, 38, 28);
      // Low rounded dorsal hump
      ctx.beginPath();
      ctx.moveTo(-14, -15);
      ctx.quadraticCurveTo(-24, -22, -34, -13);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-48, 0);
      ctx.lineTo(-66, -15 + tail);
      ctx.lineTo(-60, tail * 0.4);
      ctx.lineTo(-66, 15 + tail);
      ctx.closePath();
      ctx.fill();
      // Pale lower jaw highlight & eye
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.72)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(16, 11);
      ctx.lineTo(48, 11);
      ctx.stroke();
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(28, 3, 2.2, 0, Math.PI * 2);
      ctx.fill();

      // Golden forehead acoustic glow during Sperm Whale clan coda exchange
      if (c.codaGlow && c.codaGlow > 0.02) {
        const gAlpha = Math.min(1, c.codaGlow);
        const rad = ctx.createRadialGradient(48, -5, 2, 48, -5, 24);
        rad.addColorStop(0, `rgba(254, 243, 199, ${gAlpha * 0.95})`);
        rad.addColorStop(0.45, `rgba(251, 191, 36, ${gAlpha * 0.7})`);
        rad.addColorStop(1, 'rgba(251, 191, 36, 0)');
        ctx.fillStyle = rad;
        ctx.beginPath();
        ctx.arc(48, -5, 24, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (k === 'beluga') {
      // Snowy-white Arctic Beluga Whale (rounded melon, no dorsal fin)
      const tail = Math.sin(t * 4) * 5;
      ctx.fillStyle = '#eef8ff';
      ctx.beginPath();
      ctx.ellipse(0, 0, 34, 12.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(27, -2, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-30, 0);
      ctx.lineTo(-46, -11 + tail);
      ctx.lineTo(-41, tail * 0.3);
      ctx.lineTo(-46, 11 + tail);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(29, -1, 2, 0, Math.PI * 2);
      ctx.fill();
    } else if (k === 'greenland_shark') {
      // Slow-gliding 400-year-old Arctic Greenland Shark
      const tail = Math.sin(t * 1.8) * 5;
      ctx.fillStyle = '#53606e';
      ctx.beginPath();
      ctx.ellipse(0, 0, 44, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-4, -11);
      ctx.lineTo(-14, -22);
      ctx.lineTo(-18, -10);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-40, 0);
      ctx.lineTo(-58, -14 + tail);
      ctx.lineTo(-50, 2 + tail * 0.4);
      ctx.lineTo(-55, 11 + tail);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.arc(32, -2, 2.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (k === 'ringed_seal') {
      // Small Arctic Ringed Seal
      const swim = Math.sin(t * 5) * 3.5;
      ctx.fillStyle = '#7b8a99';
      ctx.beginPath();
      ctx.ellipse(0, 0, 22, 8.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(20, -1, 6.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(226, 240, 252, 0.55)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(-4, -1, 3.2, 0, Math.PI * 2);
      ctx.arc(6, 1, 2.8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#5e6d7d';
      ctx.beginPath();
      ctx.moveTo(-20, 0);
      ctx.lineTo(-30, -5 + swim);
      ctx.lineTo(-30, 5 + swim);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(22, -2, 1.7, 0, Math.PI * 2);
      ctx.fill();
    } else if (k === 'lanternfish') {
      const ci = computeCounterIlluminationIntensity(c.depth);
      const boost = c.flashTimer > 0 ? Math.min(1, ci + c.flashTimer * 0.6) : ci;
      const pts: ReadonlyArray<readonly [number, number]> = [
        [0, 0],
        [-18, -10],
        [16, -9],
        [-10, 12],
      ];
      pts.forEach(([ox, oy], idx) => {
        ctx.save();
        ctx.translate(ox, oy + Math.sin(t * 6 + idx) * 3);

        // Downward counter-illumination twilight cloak matching overhead glow
        if (boost > 0.2) {
          const veil = ctx.createLinearGradient(0, 2, 0, 15);
          veil.addColorStop(0, `rgba(126, 249, 255, ${0.36 * boost})`);
          veil.addColorStop(1, 'rgba(56, 232, 255, 0)');
          ctx.fillStyle = veil;
          ctx.beginPath();
          ctx.ellipse(0, 8, 9.5, 6.5, 0, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.fillStyle = '#60a5fa';
        ctx.beginPath();
        ctx.ellipse(0, 0, 10, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();
        this._drawGlowSprite(ctx, -0.5, 3, 10, 5.5, 'cyan_glow', 56, 232, 255, 0.36 * (0.4 + 0.6 * boost));
        ctx.fillStyle = `rgba(126, 249, 255, ${0.35 + 0.65 * boost})`;
        for (let p = -5; p <= 4; p += 3) {
          ctx.beginPath();
          ctx.arc(p, 3, 1.15 + boost * 0.45, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      });
    } else if (k === 'icefish') {
      const xrayAlpha = computeIcefishXrayAlpha(xrayMode, heroDistPx);
      const bodyAlpha = xrayAlpha > 0 ? 0.22 : 0.48;
      ctx.fillStyle = `rgba(206, 242, 255, ${bodyAlpha})`;
      ctx.strokeStyle = `rgba(230, 250, 255, ${xrayAlpha > 0 ? 0.92 : 0.85})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(28, 0);
      ctx.quadraticCurveTo(4, -10, -24, -4);
      ctx.lineTo(-32, -10);
      ctx.lineTo(-32, 10);
      ctx.lineTo(-24, 4);
      ctx.quadraticCurveTo(4, 10, 28, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Delicate translucent dorsal & pectoral fins
      ctx.fillStyle = `rgba(224, 242, 254, ${xrayAlpha > 0 ? 0.28 : 0.36})`;
      ctx.beginPath();
      ctx.moveTo(2, -7);
      ctx.lineTo(-9, -15);
      ctx.lineTo(-14, -6);
      ctx.closePath();
      ctx.fill();

      if (xrayAlpha > 0) {
        // Translucent crystal spine & fine ribs
        ctx.strokeStyle = `rgba(224, 242, 254, ${0.72 * xrayAlpha})`;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(-25, 0);
        ctx.lineTo(14, -1);
        for (let rx = -14; rx <= 4; rx += 4.5) {
          ctx.moveTo(rx, -1);
          ctx.lineTo(rx - 1.5, 4.5);
          ctx.moveTo(rx, -1);
          ctx.lineTo(rx - 1.5, -5.5);
        }
        ctx.stroke();

        // Stark WHITE hemoglobin-free gill arches behind head (zero red pigment!)
        ctx.strokeStyle = `rgba(248, 250, 252, ${0.92 * xrayAlpha})`;
        ctx.lineWidth = 1.3;
        for (let g = 0; g < 3; g++) {
          ctx.beginPath();
          ctx.arc(10 - g * 2.2, 0, 4.2, -0.75, 0.75);
          ctx.stroke();
        }

        // Clear plasma dorsal/ventral vessels + pulsing plasma glints
        ctx.strokeStyle = `rgba(125, 211, 252, ${0.78 * xrayAlpha})`;
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        ctx.moveTo(4, 2.5);
        ctx.lineTo(-22, 1.5);
        ctx.stroke();

        // Crystal-clear icy-blue heart (zero hemoglobin, never red)
        const beat = 1 + 0.16 * Math.sin(t * 7.2);
        ctx.save();
        ctx.translate(4.5, 2.2);
        ctx.scale(beat, beat);
        this._drawGlowSprite(ctx, 0, 0, 9, 9, 'ice_heart', 186, 230, 253, 0.58 * xrayAlpha);
        ctx.fillStyle = `rgba(186, 230, 253, ${0.88 * xrayAlpha})`;
        ctx.strokeStyle = `rgba(240, 249, 255, ${0.95 * xrayAlpha})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(0, 0, 3.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = `rgba(255, 255, 255, ${0.92 * xrayAlpha})`;
        ctx.beginPath();
        ctx.arc(-0.9, -0.9, 1, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        if (heroDistPx <= 240) {
          ctx.save();
          if (Math.abs(pitch) > 0.005) ctx.rotate(-pitch);
          if (c.vx < 0) ctx.scale(-1, 1);
          ctx.font = '700 9px "Outfit", system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = `rgba(224, 242, 254, ${0.94 * xrayAlpha})`;
          ctx.fillText('Clear Blood • 0% Hemoglobin', 0, -18);
          ctx.restore();
        }
      }

      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath();
      ctx.arc(17, -2, 2.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (k === 'shark') {
      const wag = Math.sin(t * 2.5) * 6;
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.moveTo(46, 0);
      ctx.quadraticCurveTo(10, -18, -36, -6);
      ctx.lineTo(-56, -16 + wag);
      ctx.lineTo(-46, wag * 0.4);
      ctx.lineTo(-52, 12 + wag);
      ctx.lineTo(-36, 7);
      ctx.quadraticCurveTo(10, 16, 46, 0);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.lineTo(-10, -24);
      ctx.lineTo(-16, -12);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.arc(30, -3, 2.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (k === 'crabeater_seal') {
      const wag = Math.sin(t * 5.2) * 4;
      ctx.fillStyle = '#c8c3b8';
      ctx.beginPath();
      ctx.ellipse(0, 0, 26, 10.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e2ddd3';
      ctx.beginPath();
      ctx.ellipse(4, 3, 18, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#b4afa4';
      ctx.beginPath();
      ctx.arc(22, -2, 8.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-22, 0);
      ctx.lineTo(-34, -7 + wag);
      ctx.lineTo(-34, 7 + wag);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(25, -3.5, 2.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (k === 'leopard_seal') {
      const wag = Math.sin(t * 4.4) * 5;
      ctx.fillStyle = '#52606d';
      ctx.beginPath();
      ctx.ellipse(0, 0, 32, 11.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.ellipse(2, 4, 24, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
      // Spots
      ctx.fillStyle = '#334155';
      for (const [sx, sy] of [[-10, 2], [-2, 4], [8, 3], [16, 2]] as const) {
        ctx.beginPath();
        ctx.arc(sx, sy, 2.1, 0, Math.PI * 2);
        ctx.fill();
      }
      // Long reptilian predator snout
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.ellipse(30, -2, 12, 7.5, -0.05, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-28, 0);
      ctx.lineTo(-42, -9 + wag);
      ctx.lineTo(-42, 9 + wag);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(32, -4, 2.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (k === 'bottlenose_whale') {
      const tail = Math.sin(t * 3.5) * 5;
      ctx.fillStyle = '#5b728e';
      ctx.beginPath();
      ctx.ellipse(0, 0, 38, 13.5, 0, 0, Math.PI * 2);
      ctx.fill();
      // Bulbous melon forehead + slender beak
      ctx.beginPath();
      ctx.arc(24, -4, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(38, 1, 9, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();
      // Falcate dorsal fin
      ctx.beginPath();
      ctx.moveTo(-8, -11);
      ctx.lineTo(-18, -24);
      ctx.lineTo(-22, -10);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-34, 0);
      ctx.lineTo(-50, -12 + tail);
      ctx.lineTo(-45, tail * 0.3);
      ctx.lineTo(-50, 12 + tail);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(28, -2, 2.1, 0, Math.PI * 2);
      ctx.fill();
    } else if (k === 'dragonfish') {
      const swish = Math.sin(t * 5) * 3;
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(26, -2);
      ctx.quadraticCurveTo(0, -9, -32, -3);
      ctx.lineTo(-40, -9 + swish);
      ctx.lineTo(-37, swish * 0.4);
      ctx.lineTo(-40, 8 + swish);
      ctx.lineTo(-32, 3);
      ctx.quadraticCurveTo(0, 8, 26, 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Chin barbel lure
      ctx.strokeStyle = '#94a3b8';
      ctx.beginPath();
      ctx.moveTo(18, 4);
      ctx.quadraticCurveTo(26, 15, 32, 11);
      ctx.stroke();
      this._drawGlowSprite(ctx, 32, 11, 10, 10, 'dragon_barbel', 251, 113, 133, 0.72);
      ctx.fillStyle = '#fda4af';
      ctx.beginPath();
      ctx.arc(32, 11, 2.8, 0, Math.PI * 2);
      ctx.fill();
      // Deep-red stealth cheek photophore ("sniper flashlight")
      this._drawGlowSprite(ctx, 19, 1, 11, 11, 'dragon_cheek', 244, 63, 94, 0.78);
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.arc(19, 1, 2.8, 0, Math.PI * 2);
      ctx.fill();
    } else if (k === 'sea_spider') {
      const step = Math.sin(t * 2.8) * 3;
      ctx.strokeStyle = '#fda4af';
      ctx.lineWidth = 2.1;
      ctx.lineCap = 'round';
      for (let side = -1; side <= 1; side += 2) {
        for (let leg = 0; leg < 4; leg++) {
          const angleOffset = (leg - 1.5) * 0.42;
          const kneeX = Math.cos(angleOffset) * 14 * (leg < 2 ? 1 : -1);
          const kneeY = side * (10 + leg * 2) + (leg % 2 === 0 ? step : -step) * 0.4;
          const footX = kneeX * 1.9;
          const footY = side * (16 + Math.abs(leg - 1.5) * 3) + (leg % 2 === 0 ? -step : step);
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(kneeX, kneeY);
          ctx.lineTo(footX, footY);
          ctx.stroke();
        }
      }
      ctx.fillStyle = '#fecdd3';
      ctx.beginPath();
      ctx.ellipse(0, 0, 7, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (k === 'dumbo') {
      const flap = Math.sin(t * 5) * 6;
      ctx.fillStyle = '#f472b6';
      ctx.beginPath();
      ctx.ellipse(-12, -8 + flap * 0.4, 9, 4.5, -0.4, 0, Math.PI * 2);
      ctx.ellipse(12, -8 + flap * 0.4, 9, 4.5, 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, 0, 14, Math.PI, 0);
      ctx.lineTo(14, 10);
      ctx.quadraticCurveTo(7, 16, 0, 10);
      ctx.quadraticCurveTo(-7, 16, -14, 10);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(-5, 0, 2.2, 0, Math.PI * 2);
      ctx.arc(5, 0, 2.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (k === 'jellyfish') {
      const pulse = Math.sin(t * 4) * 3;
      this._drawGlowSprite(ctx, 0, 2, 24, 26, 'alarm_purple', 192, 132, 252, 0.42);
      ctx.fillStyle = 'rgba(192, 132, 252, 0.65)';
      ctx.beginPath();
      ctx.arc(0, -4, 15 + pulse * 0.4, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-15 - pulse * 0.4, -4);
      ctx.lineTo(15 + pulse * 0.4, -4);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(232, 121, 249, 0.72)';
      ctx.lineWidth = 1.6;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 5, -3);
        ctx.quadraticCurveTo(i * 5 + Math.sin(t * 4 + i) * 6, 12, i * 4, 24);
        ctx.stroke();
      }
      const alarm = computeBurglarAlarmPhase(c.alarmTimer ?? 0);
      this._drawBurglarAlarmRing(ctx, -4, alarm, c.vx < 0);
    } else if (k === 'sea_star') {
      // 5-armed Antarctic Coral-Red Sea Star + crystalline frost halo when reached by Brinicle
      const sway = Math.sin(t * 1.4) * 0.04;
      ctx.fillStyle = '#fb7185';
      ctx.strokeStyle = '#fda4af';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const ang = (i * Math.PI) / 5 - Math.PI / 2 + sway;
        const r = i % 2 === 0 ? 15 : 6.2;
        const px = Math.cos(ang) * r;
        const py = Math.sin(ang) * r * 0.56;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#fecdd3';
      ctx.beginPath();
      ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
      ctx.fill();

      const frozen = c.frozenProgress ?? 0;
      if (frozen > 0.05) {
        ctx.strokeStyle = `rgba(186, 246, 255, ${0.85 * frozen})`;
        ctx.fillStyle = `rgba(190, 246, 255, ${0.28 * frozen})`;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.ellipse(0, 0, 17, 10, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    } else if (k === 'sea_urchin') {
      // Spiny Antarctic Sea Urchin
      ctx.strokeStyle = '#e9d5ff';
      ctx.lineWidth = 1.3;
      for (let i = 0; i < 11; i++) {
        const ang = -Math.PI + (i / 10) * Math.PI;
        const len = 13 + (i % 2) * 3;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * 5, Math.sin(ang) * 3);
        ctx.lineTo(Math.cos(ang) * len, Math.sin(ang) * len * 0.72);
        ctx.stroke();
      }
      ctx.fillStyle = '#9333ea';
      ctx.beginPath();
      ctx.ellipse(0, 1, 7.5, 5.2, 0, Math.PI, 0);
      ctx.closePath();
      ctx.fill();

      const frozen = c.frozenProgress ?? 0;
      if (frozen > 0.05) {
        ctx.strokeStyle = `rgba(186, 246, 255, ${0.85 * frozen})`;
        ctx.fillStyle = `rgba(190, 246, 255, ${0.26 * frozen})`;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.ellipse(0, -1, 16, 10.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    } else if (k === 'yeti_crab') {
      // Fluffy Antarctic Yeti ("Hoff") Crab waving bacteria-farming hairy claws
      const wave = Math.sin(t * 4.2) * 3.5;
      // Legs
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1.8;
      for (let side = -1; side <= 1; side += 2) {
        for (let leg = 0; leg < 3; leg++) {
          ctx.beginPath();
          ctx.moveTo(side * 5, leg * 2 - 2);
          ctx.lineTo(side * 12, leg * 3 + 2);
          ctx.stroke();
        }
      }
      // Creamy fluffy carapace
      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = '#fde68a';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 8.5, 6.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Long feathery cheliped claws farming golden bacteria
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 2.6;
      for (let side = -1; side <= 1; side += 2) {
        ctx.beginPath();
        ctx.moveTo(side * 5, -3);
        ctx.quadraticCurveTo(side * 14, -9 + wave, side * 12, -16 - wave * 0.4);
        ctx.stroke();
        ctx.fillStyle = 'rgba(251, 191, 36, 0.72)';
        ctx.beginPath();
        ctx.arc(side * 12, -14 - wave * 0.3, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(-2.5, -2.5, 1.2, 0, Math.PI * 2);
      ctx.arc(2.5, -2.5, 1.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (k === 'vent_octopus') {
      // Pale Ghost Vent Octopus
      const pulse = Math.sin(t * 3.5) * 2.5;
      ctx.fillStyle = 'rgba(241, 245, 249, 0.84)';
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.75)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(6, -3, 12, 9, -0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      for (let arm = -1.5; arm <= 1.5; arm += 1) {
        ctx.beginPath();
        ctx.moveTo(-2, arm * 2.4);
        ctx.quadraticCurveTo(-14, arm * 4 + pulse * 0.4, -24, arm * 5 - pulse * 0.6);
        ctx.stroke();
      }
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(10, -4, 1.9, 0, Math.PI * 2);
      ctx.fill();
    } else if (k === 'vent_shrimp') {
      // Thermal Vent Shrimp with glowing dorsal heat-sensing organ
      const kick = Math.sin(t * 7) * 2.2;
      ctx.fillStyle = 'rgba(226, 232, 240, 0.78)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 12, 4.2, 0, 0, Math.PI * 2);
      ctx.fill();
      // Heat-sensing bright orange dorsal photoreceptor strip
      this._drawGlowSprite(ctx, 4, -2.1, 9, 6, 'vent_orange', 251, 146, 60, 0.62);
      ctx.fillStyle = '#fb923c';
      ctx.beginPath();
      ctx.ellipse(4, -2.1, 4.5, 1.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.7)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(11, -1);
      ctx.lineTo(20, -5 + kick * 0.4);
      ctx.moveTo(-11, 0);
      ctx.lineTo(-17, -4 + kick);
      ctx.lineTo(-17, 4 + kick);
      ctx.stroke();
    } else if (k === 'hagfish') {
      // Sinuous rosy-mauve Deep-Sea Hagfish with whisker barbels & faint slime shimmer
      ctx.strokeStyle = '#c08497';
      ctx.lineWidth = 6.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let i = 0; i <= 10; i++) {
        const px = -24 + i * 4.8;
        const py = Math.sin(t * 4.2 + i * 0.65) * 4.2;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.strokeStyle = 'rgba(244, 162, 184, 0.55)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (let i = 0; i <= 10; i++) {
        const px = -24 + i * 4.8;
        const py = Math.sin(t * 4.2 + i * 0.65) * 4.2 - 1.4;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      // Sensory mouth barbels
      const headY = Math.sin(t * 4.2 + 6.5) * 4.2;
      ctx.strokeStyle = '#fda4af';
      ctx.lineWidth = 1.1;
      for (let b = -1; b <= 1; b++) {
        ctx.beginPath();
        ctx.moveTo(24, headY);
        ctx.lineTo(30, headY + b * 3.2);
        ctx.stroke();
      }
    } else if (k === 'giant_isopod') {
      // Armored segmented Giant Deep-Sea Isopod scuttling along the abyssal mud
      const scuttle = Math.sin(t * 6.5) * 1.4;
      // 7 pairs of articulated legs
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1.4;
      for (let leg = -3; leg <= 3; leg++) {
        const lx = leg * 4.6;
        ctx.beginPath();
        ctx.moveTo(lx, 4);
        ctx.lineTo(lx - 1.5, 10 + (leg % 2 === 0 ? scuttle : -scuttle));
        ctx.stroke();
      }
      // Segmented slate-ivory carapace plates
      for (let seg = -3; seg <= 3; seg++) {
        const sx = seg * 4.4;
        const h = 8.5 - Math.abs(seg) * 0.75;
        ctx.fillStyle = seg % 2 === 0 ? '#cbd5e1' : '#94a3b8';
        ctx.beginPath();
        ctx.ellipse(sx, 0, 4.4, h, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(30, 41, 59, 0.55)';
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }
      // Compound dark eyes & sweeping antennae
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(14, -1.5, 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(16, 0);
      ctx.quadraticCurveTo(23, -5 + scuttle, 28, -2);
      ctx.moveTo(16, 1.5);
      ctx.quadraticCurveTo(22, 5 - scuttle, 26, 4);
      ctx.stroke();
    } else if (k === 'rattail_fish') {
      // Bulbous-headed Abyssal Rattail (Grenadier) with long undulating whip tail & chin barbel
      const wave = Math.sin(t * 4.6) * 4.5;
      const bodyGrad = this._getCachedGradient('rattail_body', () => {
        const g = ctx.createLinearGradient(-28, 0, 18, 0);
        g.addColorStop(0, '#475569');
        g.addColorStop(0.55, '#64748b');
        g.addColorStop(1, '#94a3b8');
        return g;
      });
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.moveTo(18, -1);
      ctx.quadraticCurveTo(14, -11, 2, -9);
      ctx.quadraticCurveTo(-12, -5, -34, wave);
      ctx.quadraticCurveTo(-12, 5, 4, 8);
      ctx.quadraticCurveTo(15, 7, 18, -1);
      ctx.closePath();
      ctx.fill();
      // Large dark-adapted abyssal eye & chin barbel
      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath();
      ctx.arc(10, -2.5, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(10.6, -2.5, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(13, 6);
      ctx.lineTo(15, 11);
      ctx.stroke();
    } else if (k === 'osedax_worm') {
      // Crimson feathery Osedax ("Bone-Eating Zombie Worm") with emerald symbiotic roots
      const sway = Math.sin(t * 2.4) * 3.5;
      // Green root base anchoring into bone
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 1.6;
      for (let r = -1; r <= 1; r++) {
        ctx.beginPath();
        ctx.moveTo(0, 6);
        ctx.quadraticCurveTo(r * 5, 10, r * 8, 13);
        ctx.stroke();
      }
      // Translucent stalk
      ctx.strokeStyle = 'rgba(253, 164, 175, 0.78)';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 6);
      ctx.quadraticCurveTo(sway * 0.5, -2, sway, -10);
      ctx.stroke();
      // 4 bright crimson feathery gill plumes
      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 2.1;
      for (let p = -1.5; p <= 1.5; p += 1) {
        ctx.beginPath();
        ctx.moveTo(sway, -10);
        ctx.quadraticCurveTo(sway + p * 6, -16, sway + p * 8.5, -21 + Math.abs(p) * 1.5);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  // ==================== EFFECTS, SEAFLOOR & RARE EPISODES ====================

  /** Renders active particles (spouts, splashes, bubbles, silt clouds, and bioluminescent sparkles). */
  private _drawParticles(
    ctx: CanvasRenderingContext2D,
    particles: readonly Particle[],
    cameraX: number,
    cameraDepth: number,
    pxPerMeter: number
  ): void {
    ctx.save();
    for (const p of particles) {
      const px = p.x - cameraX;
      const py = this.depthToY(p.depth, cameraDepth, pxPerMeter);
      const alpha = Math.max(0, p.life / p.maxLife);
      const effectiveAlpha = alpha * (p.opacity ?? 1);
      if (p.glow) {
        const [r, g, b] = this._parseColorRgb(p.color);
        this._drawGlowSprite(ctx, px, py, p.r * 3.2, p.r * 3.2, p.color, r, g, b, effectiveAlpha * 0.65);
      }
      ctx.globalAlpha = effectiveAlpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(px, py, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  /** Draws floating educational callout text labels anchored in world space that drift upward and fade. */
  private _drawPopups(
    ctx: CanvasRenderingContext2D,
    popups: readonly PopupCallout[],
    cameraX: number,
    cameraDepth: number,
    pxPerMeter: number
  ): void {
    ctx.save();
    ctx.font = '700 13px Fredoka, sans-serif';
    ctx.textAlign = 'center';
    for (const pop of popups) {
      const rawPx = pop.x - cameraX;
      const rawPy = this.depthToY(pop.depth, cameraDepth, pxPerMeter);
      const py = Math.max(98, Math.min(this.height - 142, rawPy));
      const alpha = Math.min(1, pop.life / 0.6);
      ctx.globalAlpha = Math.max(0, alpha);

      const textWidth = ctx.measureText(pop.text).width;
      const padX = 10;
      const boxW = textWidth + padX * 2;
      const boxH = 26;
      const px = Math.max(boxW / 2 + 12, Math.min(this.width - boxW / 2 - 12, rawPx));

      ctx.fillStyle = 'rgba(8, 22, 48, 0.85)';
      ctx.strokeStyle = pop.color || '#38e8ff';
      ctx.lineWidth = 1.5;

      this._roundRect(ctx, px - boxW / 2, py - boxH / 2, boxW, boxH, 12);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.fillText(pop.text, px, py + 4.5);
    }
    ctx.restore();
  }

  /** Renders the contiguous continental-slope seabed (or volcanic rift floor) with anchored sponges and brittle stars. */
  private _drawSeafloor(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    seafloorDepth: number,
    cameraX: number,
    cameraDepth: number,
    pxPerMeter: number,
    time: number,
    isHydrothermal = false,
    bathymetry?: readonly BathymetryNode[] | null
  ): void {
    const floorYAt = (worldX: number): number => {
      const localBaseDepth = computeBathymetryBaseDepthAtX(bathymetry, seafloorDepth, worldX);
      return this.depthToY(localBaseDepth, cameraDepth, pxPerMeter);
    };

    // Sample across viewport to find highest (shallowest) visible crest before culling
    let minFloorY = Infinity;
    for (let sx = 0; sx <= width + 24; sx += 96) {
      const y = floorYAt(cameraX + sx);
      if (y < minFloorY) minFloorY = y;
    }
    if (minFloorY > height + 40) return;

    const floorY = floorYAt(cameraX + width * 0.5);

    ctx.save();
    // Undulating continental-shelf silt bed (or volcanic basaltic rift floor during Hydrothermal episode)
    ctx.beginPath();
    ctx.moveTo(0, height);
    for (let sx = 0; sx <= width + 24; sx += 24) {
      const worldX = cameraX + sx;
      const ridge = computeSeafloorRidgeOffsetPx(worldX);
      ctx.lineTo(sx, floorYAt(worldX) + ridge);
    }
    ctx.lineTo(width, height);
    ctx.closePath();

    const gradTopY = Math.min(minFloorY, floorY) - 18;
    const bedGrad = ctx.createLinearGradient(0, gradTopY, 0, Math.max(gradTopY + 140, height));
    if (isHydrothermal) {
      bedGrad.addColorStop(0, '#201924');
      bedGrad.addColorStop(0.3, '#130f18');
      bedGrad.addColorStop(1, '#060509');
    } else {
      bedGrad.addColorStop(0, '#1e2c44');
      bedGrad.addColorStop(0.28, '#141e30');
      bedGrad.addColorStop(1, '#080e1a');
    }
    ctx.fillStyle = bedGrad;
    ctx.fill();

    // Soft pale rim light along shelf sediment
    ctx.strokeStyle = isHydrothermal ? 'rgba(251, 146, 60, 0.28)' : 'rgba(148, 197, 235, 0.26)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let sx = 0; sx <= width + 24; sx += 24) {
      const worldX = cameraX + sx;
      const ridge = computeSeafloorRidgeOffsetPx(worldX);
      const y = floorYAt(worldX) + ridge;
      if (sx === 0) ctx.moveTo(sx, y);
      else ctx.lineTo(sx, y);
    }
    ctx.stroke();

    if (isHydrothermal) {
      // Subtle geothermal orange fissures on basalt rift floor
      ctx.strokeStyle = `rgba(249, 115, 22, ${0.28 + 0.14 * Math.sin(time * 2.2)})`;
      ctx.lineWidth = 1.6;
      for (let f = -2; f <= 2; f++) {
        const fx = width * 0.5 + f * 115;
        ctx.beginPath();
        ctx.moveTo(fx - 26, floorY + 26 + (f % 2) * 8);
        ctx.lineTo(fx, floorY + 14);
        ctx.lineTo(fx + 22, floorY + 24);
        ctx.stroke();
      }
      ctx.restore();
      return;
    }

    // Glass sponges & brittle stars anchored along the Antarctic shelf
    const spacing = 190;
    const firstTile = Math.floor((cameraX - 80) / spacing);
    const lastTile = Math.ceil((cameraX + width + 80) / spacing);
    for (let tile = firstTile; tile <= lastTile; tile++) {
      const worldX = tile * spacing + ((Math.abs(tile * 97) % 70) - 35);
      const sx = worldX - cameraX;
      const ridge = computeSeafloorRidgeOffsetPx(worldX);
      const sy = floorYAt(worldX) + ridge + 6;
      if (sy > height + 30) continue;
      if (sy < -40 || sy > height + 20) continue;

      if (Math.abs(tile) % 2 === 0) {
        // Glass sponge chimney
        const h = 24 + (Math.abs(tile * 13) % 14);
        ctx.fillStyle = 'rgba(186, 230, 253, 0.28)';
        ctx.strokeStyle = 'rgba(125, 211, 252, 0.55)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(sx - 6, sy);
        ctx.quadraticCurveTo(sx - 9, sy - h * 0.6, sx - 5, sy - h);
        ctx.lineTo(sx + 5, sy - h);
        ctx.quadraticCurveTo(sx + 9, sy - h * 0.6, sx + 6, sy);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        // Tiny pink sea star / benthic anemone
        const pulse = Math.sin(time * 2 + tile) * 1.2;
        ctx.strokeStyle = 'rgba(253, 164, 175, 0.65)';
        ctx.lineWidth = 2;
        for (let a = 0; a < 5; a++) {
          const ang = -Math.PI + (a / 4) * Math.PI;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx + Math.cos(ang) * (9 + pulse), sy + Math.sin(ang) * 5);
          ctx.stroke();
        }
      }
    }
    ctx.restore();
  }

  /** Renders vertical nose-up Sperm Whale pod companions during a Logging Sleep Dive. */
  private _drawLoggingPodCompanions(
    ctx: CanvasRenderingContext2D,
    hero: WhaleState,
    heroVisualY: number,
    surfaceY: number,
    cameraX: number,
    _cameraDepth: number,
    pxPerMeter: number,
    time: number,
    podFade: number
  ): void {
    const offsets: ReadonlyArray<{
      dx: number;
      dDepth: number;
      scale: number;
      phase: number;
      tilt: number;
      clearance: number;
      alpha: number;
    }> = [
      { dx: -195, dDepth: 2.5, scale: 0.76, phase: 0.9, tilt: -1.44, clearance: 34, alpha: 0.48 },
      { dx: 195, dDepth: 3.5, scale: 0.68, phase: 2.3, tilt: -1.53, clearance: 42, alpha: 0.42 },
      { dx: -335, dDepth: 4.5, scale: 0.56, phase: 4.1, tilt: -1.41, clearance: 52, alpha: 0.30 },
    ];
    ctx.save();
    for (const o of offsets) {
      const cx = hero.x + o.dx - cameraX;
      const bobPx = Math.sin(time * 0.45 + o.phase) * 3.5;
      const compAngle = o.tilt + Math.sin(time * 0.35 + o.phase) * 0.04;
      const rawCy = heroVisualY + o.dDepth * pxPerMeter + bobPx;
      const cy = computeSubmergedWhaleY(rawCy, surfaceY, compAngle, o.scale, o.clearance);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(compAngle);
      ctx.scale(o.scale, o.scale);
      ctx.globalAlpha = o.alpha * podFade;

      // Companion vertical drift-sleep silhouette (nose cleanly underwater, motionless flukes)
      ctx.fillStyle = '#1e334f';
      ctx.beginPath();
      ctx.moveTo(106, -26);
      ctx.quadraticCurveTo(109, 8, 92, 22);
      ctx.quadraticCurveTo(38, 25, -45, 16);
      ctx.quadraticCurveTo(-96, 8, -118, 2);
      ctx.lineTo(-142, -18);
      ctx.lineTo(-132, 0);
      ctx.lineTo(-142, 18);
      ctx.lineTo(-118, -2);
      ctx.quadraticCurveTo(-84, -22, -25, -28);
      ctx.quadraticCurveTo(45, -34, 106, -26);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  /** Draws a pulsing dashed aqua selection halo around whichever creature, prey, or diver is hovered. */
  private _drawHoverHalo(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    rx: number,
    ry: number,
    angle: number,
    time: number
  ): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    const pulse = 1 + Math.sin(time * 5) * 0.03;
    ctx.scale(pulse, pulse);
    ctx.strokeStyle = 'rgba(56, 232, 255, 0.24)';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(91, 245, 200, 0.78)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  /** Renders Episode 1: Super-cold sinking brine plume, hollow ice chimney & spreading seabed frost web. */
  private _drawBrinicleEpisode(
    ctx: CanvasRenderingContext2D,
    ep: BrinicleState,
    hoveredTarget: HoveredTarget | null,
    cameraX: number,
    cameraDepth: number,
    pxPerMeter: number,
    time: number
  ): void {
    const cx = ep.anchorX - cameraX;
    const ceilY = this.depthToY(ep.ceilingDepth, cameraDepth, pxPerMeter);
    const tipY = this.depthToY(ep.tipDepth, cameraDepth, pxPerMeter);
    const floorY = this.depthToY(ep.shelfDepth, cameraDepth, pxPerMeter);
    const colH = Math.max(12, tipY - ceilY);
    const baseW = ep.chimneyRadiusPx;

    ctx.save();

    // 1. Seabed spreading frost web once chimney touches the 85m shelf
    if (ep.touchedDown && ep.webRadiusPx > 2) {
      const webR = ep.webRadiusPx;
      const webGrad = ctx.createRadialGradient(cx, floorY + 2, 6, cx, floorY + 2, webR);
      webGrad.addColorStop(0, 'rgba(226, 252, 255, 0.85)');
      webGrad.addColorStop(0.55, 'rgba(125, 226, 255, 0.42)');
      webGrad.addColorStop(1, 'rgba(56, 232, 255, 0)');
      ctx.fillStyle = webGrad;
      ctx.beginPath();
      ctx.ellipse(cx, floorY + 4, webR, 20, 0, 0, Math.PI * 2);
      ctx.fill();

      // Crystalline icy branching tendrils radiating out along seabed
      ctx.strokeStyle = 'rgba(220, 252, 255, 0.72)';
      ctx.lineWidth = 1.7;
      for (let side = -1; side <= 1; side += 2) {
        ctx.beginPath();
        ctx.moveTo(cx, floorY + 2);
        for (let s = 1; s <= 6; s++) {
          const dist = (webR * s) / 6;
          const jagY = floorY + 2 + Math.sin(s * 2.1 + side + time * 0.4) * 5;
          ctx.lineTo(cx + side * dist, jagY);
        }
        ctx.stroke();
      }
    }

    // 2. Refractive sinking super-cold brine stream descending inside the chimney core
    ctx.strokeStyle = 'rgba(116, 242, 255, 0.62)';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    const brineEndY = ep.touchedDown ? floorY + 4 : Math.min(floorY, tipY + 24);
    for (let py = ceilY; py <= brineEndY; py += 8) {
      const wave = Math.sin(py * 0.08 - time * 5.2) * 3.2;
      if (py === ceilY) ctx.moveTo(cx + wave, py);
      else ctx.lineTo(cx + wave, py);
    }
    ctx.stroke();

    // 3. Hollow jagged crystalline Brinicle ice sheath growing downward
    if (ep.chapter >= 1 || ep.tipDepth > 6) {
      const iceGrad = ctx.createLinearGradient(cx - baseW, ceilY, cx + baseW, tipY);
      iceGrad.addColorStop(0, 'rgba(224, 250, 255, 0.78)');
      iceGrad.addColorStop(0.5, 'rgba(146, 224, 248, 0.56)');
      iceGrad.addColorStop(1, 'rgba(204, 248, 255, 0.74)');
      ctx.fillStyle = iceGrad;
      ctx.strokeStyle = 'rgba(235, 253, 255, 0.88)';
      ctx.lineWidth = 1.6;

      const segs = 12;
      ctx.beginPath();
      ctx.moveTo(cx - baseW * 1.15, ceilY);
      for (let i = 1; i <= segs; i++) {
        const frac = i / segs;
        const wAt = baseW * (1 - frac * 0.55) + Math.sin(i * 2.7) * 3;
        ctx.lineTo(cx - wAt, ceilY + colH * frac);
      }
      ctx.lineTo(cx, tipY + (ep.touchedDown ? 2 : 7));
      for (let i = segs; i >= 1; i--) {
        const frac = i / segs;
        const wAt = baseW * (1 - frac * 0.55) + Math.cos(i * 2.3) * 3;
        ctx.lineTo(cx + wAt, ceilY + colH * frac);
      }
      ctx.lineTo(cx + baseW * 1.15, ceilY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Hover highlight when interactive cursor rests on the Brinicle column
    if (hoveredTarget?.kind === 'episode_feature' && hoveredTarget.featureId === 'brinicle_chimney') {
      ctx.strokeStyle = 'rgba(91, 245, 200, 0.88)';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.ellipse(cx, ceilY + colH * 0.5, baseW + 18, Math.max(40, colH * 0.52), 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Live crisp temperature & salinity physics badge
    const badgeY = Math.min(floorY - 24, ceilY + colH * 0.45);
    const labelText = `${ep.brineTempC.toFixed(1)}°C Brine • ${Math.round(ep.brineSalinityPsu)} PSU`;
    ctx.font = '700 11px Plus Jakarta Sans, sans-serif';
    const boxW = ctx.measureText(labelText).width + 18;
    const boxX = cx + baseW + 18;
    ctx.fillStyle = 'rgba(6, 20, 42, 0.86)';
    ctx.strokeStyle = 'rgba(116, 242, 255, 0.65)';
    ctx.lineWidth = 1.2;
    this._roundRect(ctx, boxX, badgeY - 12, boxW, 24, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e0faff';
    ctx.textAlign = 'left';
    ctx.fillText(labelText, boxX + 9, badgeY + 4);

    ctx.restore();
  }

  /** Renders Episode 2: 2,400m volcanic Black Smoker chimneys, buoyant sulfide plumes & golden chemosynthesis motes. */
  private _drawHydrothermalEpisode(
    ctx: CanvasRenderingContext2D,
    ep: HydrothermalState,
    hoveredTarget: HoveredTarget | null,
    cameraX: number,
    cameraDepth: number,
    pxPerMeter: number,
    time: number
  ): void {
    const baseScreenX = ep.anchorX - cameraX;
    const floorY = this.depthToY(ep.seafloorDepth, cameraDepth, pxPerMeter);

    ctx.save();

    for (let cIdx = 0; cIdx < ep.chimneys.length; cIdx++) {
      const ch = ep.chimneys[cIdx];
      const cx = baseScreenX + ch.dx;
      const topY = floorY - ch.heightPx;
      const halfBase = ch.baseWidthPx * 0.5;
      const halfTop = halfBase * 0.42;

      // 1. Turbulent buoyant black sulfide mineral plume + neutral-buoyancy umbrella
      const puffCount = 12;
      for (let p = 0; p < puffCount; p++) {
        const phase = ((time * 0.38 + p / puffCount + cIdx * 0.27) % 1);
        const rise = phase * ep.plumeHeightPx;
        const py = topY - rise;
        const sway = Math.sin(time * 2.1 + p * 1.4 + cIdx) * (6 + phase * 18);
        const spread = phase > 0.72 ? (phase - 0.72) * 85 * (p % 2 === 0 ? 1 : -1) : 0;
        const r = 10 + phase * 34;
        const alpha = (1 - phase) * (ch.isPrimary ? 0.62 : 0.45);
        ctx.fillStyle = `rgba(38, 44, 58, ${alpha})`;
        ctx.beginPath();
        ctx.arc(cx + sway + spread, py, r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2. Jagged sulfide mineral chimney silhouette
      const chGrad = ctx.createLinearGradient(cx, topY, cx, floorY + 12);
      chGrad.addColorStop(0, '#57534e');
      chGrad.addColorStop(0.5, '#332f3a');
      chGrad.addColorStop(1, '#1c1923');
      ctx.fillStyle = chGrad;
      ctx.strokeStyle = 'rgba(251, 146, 60, 0.35)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(cx - halfBase, floorY + 10);
      ctx.lineTo(cx - halfBase * 0.78, topY + ch.heightPx * 0.48);
      ctx.lineTo(cx - halfTop, topY);
      ctx.lineTo(cx + halfTop, topY);
      ctx.lineTo(cx + halfBase * 0.76, topY + ch.heightPx * 0.44);
      ctx.lineTo(cx + halfBase, floorY + 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Glowing 380°C volcanic orifice rim
      const glow = 0.65 + 0.35 * Math.sin(time * 4.5 + cIdx);
      ctx.fillStyle = `rgba(255, 138, 42, ${0.42 * glow})`;
      ctx.beginPath();
      ctx.ellipse(cx, topY + 1, halfTop * 1.15, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Warm golden chemosynthetic bacteria motes around the 20°C Yeti Crab terraces
    if (ep.bacteriaIntensity > 0.1) {
      const moteAlpha = 0.55 * ep.bacteriaIntensity;
      for (let m = 0; m < 18; m++) {
        const mx = baseScreenX + Math.sin(m * 1.9 + time * 0.7) * 145;
        const my = floorY - 12 - ((m * 17 + time * 14) % 92);
        ctx.fillStyle = `rgba(251, 191, 36, ${moteAlpha})`;
        ctx.beginPath();
        ctx.arc(mx, my, 1.8 + (m % 3) * 0.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Hover highlight when interactive cursor rests on the central Black Smoker chimney
    if (hoveredTarget?.kind === 'episode_feature' && hoveredTarget.featureId === 'black_smoker') {
      ctx.strokeStyle = 'rgba(91, 245, 200, 0.88)';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.ellipse(baseScreenX, floorY - 72, 54, 86, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Crisp pressure / non-boiling physics badge
    const badgeText = `${ep.orificeTempC}°C • ${ep.pressureAtm} atm (No Boil!)`;
    ctx.font = '700 11px Plus Jakarta Sans, sans-serif';
    const boxW = ctx.measureText(badgeText).width + 18;
    const boxX = baseScreenX + 52;
    const boxY = floorY - 135;
    ctx.fillStyle = 'rgba(20, 14, 24, 0.88)';
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.72)';
    ctx.lineWidth = 1.2;
    this._roundRect(ctx, boxX, boxY - 12, boxW, 24, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fde68a';
    ctx.textAlign = 'left';
    ctx.fillText(badgeText, boxX + 9, boxY + 4);

    ctx.restore();
  }

  /**
   * Renders Episode 5: Abyssal Whale Fall —
   * Ch 0: Surface epimeletic pod vigil (caring Orcas/False Killer Whales propping up a weakened elder) & serene descent
   * Ch 1–3: 5-year abyssal time-lapse (scent plume -> intact silhouette fading to ivory skeleton -> crimson Osedax plumes -> sulfophilic reef)
   */
  private _drawWhaleFallEpisode(
    ctx: CanvasRenderingContext2D,
    ep: WhaleFallState,
    hoveredTarget: HoveredTarget | null,
    cameraX: number,
    cameraDepth: number,
    pxPerMeter: number,
    time: number
  ): void {
    const baseScreenX = ep.anchorX - cameraX;
    const carcassY = this.depthToY(ep.carcassDepth, cameraDepth, pxPerMeter);
    const floorY = this.depthToY(ep.seafloorDepth, cameraDepth, pxPerMeter);

    ctx.save();

    // 1. Chapter 0 — Surface Epimeletic Pod Vigil & Serene Descent
    if (ep.chapter === 0 && ep.carcassDepth < ep.seafloorDepth - 10) {
      // Soft angled polar sunbeams illuminating the Sperm Whale pod near surface
      if (ep.carcassDepth < 50) {
        const beamAlpha = Math.max(0, 1 - Math.max(0, ep.carcassDepth - 6) / 44) * 0.13;
        if (beamAlpha > 0.005) {
          for (let ray = 0; ray < 4; ray++) {
            const rx = baseScreenX - 180 + ray * 115 + Math.sin(time * 0.4 + ray) * 14;
            const beamGrad = ctx.createLinearGradient(rx, carcassY - 95, rx + 65, carcassY + 135);
            beamGrad.addColorStop(0, `rgba(186, 244, 255, ${beamAlpha})`);
            beamGrad.addColorStop(0.6, `rgba(125, 211, 252, ${beamAlpha * 0.45})`);
            beamGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
            ctx.fillStyle = beamGrad;
            ctx.beginPath();
            ctx.moveTo(rx - 22, carcassY - 95);
            ctx.lineTo(rx + 22, carcassY - 95);
            ctx.lineTo(rx + 96, carcassY + 135);
            ctx.lineTo(rx + 28, carcassY + 135);
            ctx.closePath();
            ctx.fill();
          }
        }
      }

      // Subtle descent trail micro-bubbles once elder starts sinking
      if (ep.carcassDepth > 12) {
        for (let b = 0; b < 14; b++) {
          const bx = baseScreenX + Math.sin(b * 2.1 + time * 1.4) * 58;
          const by = carcassY - 14 - ((b * 19 + time * 26) % 130);
          const alpha = Math.max(0.08, 0.42 - ((carcassY - by) / 140) * 0.35);
          ctx.fillStyle = `rgba(186, 230, 253, ${alpha})`;
          ctx.beginPath();
          ctx.arc(bx, by, 1.5 + (b % 3) * 0.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Draw caring Sperm Whale pod companions (2 flanking gently below + 1 sentinel above-left)
      const podAlpha = Math.max(0, 1 - ep.podSeparation * 1.05);
      if (podAlpha > 0.03) {
        const sep = ep.podSeparation;
        const companions = [
          { dx: -92 - sep * 210, dy: 30 - sep * 52, scale: 0.72, phase: 0.0, tilt: -0.07 - sep * 0.14 },
          { dx: 72 + sep * 220, dy: 32 - sep * 44, scale: 0.74, phase: 1.8, tilt: -0.05 - sep * 0.12 },
          { dx: -152 - sep * 175, dy: -22 - sep * 38, scale: 0.64, phase: 3.1, tilt: 0.02 - sep * 0.1 },
        ];
        for (const mate of companions) {
          this._drawPodCompanion(
            ctx,
            baseScreenX + mate.dx,
            carcassY + mate.dy + Math.sin(time * 1.8 + mate.phase) * 3.5,
            mate.scale,
            time + mate.phase,
            podAlpha,
            mate.tilt
          );
        }
      }

      // Shimmering elliptical surface breath ripples above elder's blowhole during final breath
      if (ep.breathSpoutProgress > 0.05) {
        const sp = ep.breathSpoutProgress;
        for (let ring = 0; ring < 2; ring++) {
          const ringPhase = Math.min(1, sp * (ring === 0 ? 1.0 : 0.72));
          ctx.strokeStyle = `rgba(224, 248, 255, ${(1 - ringPhase * 0.65) * 0.42 * sp})`;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.ellipse(
            baseScreenX + 94,
            carcassY - 12,
            24 + ringPhase * 46,
            4.5 + ringPhase * 7.5,
            0,
            0,
            Math.PI * 2
          );
          ctx.stroke();
        }
      }

      // Draw the elder whale gently buoyed at the surface, then gliding nose-down into the abyss
      const sinkTilt = ep.carcassDepth > 12 ? Math.min(0.24, (ep.carcassDepth - 12) / 220) : -0.04;
      ctx.save();
      ctx.translate(baseScreenX, carcassY);
      ctx.rotate(sinkTilt);
      this._drawElderWhaleBody(ctx, 1, time, true);

      // Authentic 45-degree forward Sperm Whale blowhole mist plume + fine droplets
      if (ep.breathSpoutProgress > 0.05) {
        const sp = ep.breathSpoutProgress;
        const bx = 104;
        const by = -26;
        const mistGrad = ctx.createRadialGradient(
          bx + sp * 18,
          by - sp * 34,
          3,
          bx + sp * 18,
          by - sp * 34,
          28 + sp * 24
        );
        mistGrad.addColorStop(0, `rgba(240, 249, 255, ${0.65 * sp})`);
        mistGrad.addColorStop(0.55, `rgba(186, 230, 253, ${0.3 * sp})`);
        mistGrad.addColorStop(1, 'rgba(186, 230, 253, 0)');
        ctx.fillStyle = mistGrad;
        ctx.beginPath();
        ctx.ellipse(bx + sp * 18, by - sp * 34, 15 + sp * 20, 24 + sp * 26, 0.42, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `rgba(240, 249, 255, ${0.62 * sp})`;
        for (let d = 0; d < 6; d++) {
          const frac = (d + 1) / 6;
          ctx.beginPath();
          ctx.arc(
            bx + sp * (12 + frac * 22) + Math.sin(time * 5 + d) * 3,
            by - sp * (16 + frac * 38),
            1.4 + (1 - frac) * 1.4,
            0,
            Math.PI * 2
          );
          ctx.fill();
        }
      }
      ctx.restore();
    } else {
      // 2. Chapters 1–3 — Abyssal Seafloor Whale Fall (5-Year Living Time-Lapse at 2,200 m)
      const restY = floorY - 12;

      // 2a. Horizontal deep-current chemical scent plume ribbons drawing scavengers upstream
      if (ep.scentPlumeStrength > 0.04) {
        const sAlpha = ep.scentPlumeStrength * 0.24;
        for (let r = 0; r < 4; r++) {
          ctx.strokeStyle =
            r % 2 === 0
              ? `rgba(251, 191, 36, ${sAlpha * (1 - r * 0.16)})`
              : `rgba(94, 234, 212, ${sAlpha * (1 - r * 0.14)})`;
          ctx.lineWidth = 10 - r * 1.6;
          ctx.lineCap = 'round';
          ctx.beginPath();
          const startY = restY - 12 - r * 14;
          ctx.moveTo(baseScreenX - 60, startY);
          ctx.bezierCurveTo(
            baseScreenX + 90,
            startY - 18 + Math.sin(time * 0.9 + r) * 10,
            baseScreenX + 240,
            startY + 14 + Math.cos(time * 0.8 + r) * 12,
            baseScreenX + 410,
            startY - 6 + Math.sin(time * 0.7 + r * 1.4) * 14
          );
          ctx.stroke();
        }
      }

      // 2b. Nutrient-enriched sediment mound & sulfophilic glow halo on the abyssal mud
      const haloGrad = ctx.createRadialGradient(baseScreenX, floorY + 2, 14, baseScreenX, floorY + 2, 215);
      if (ep.sulfideMatGlow > 0.15) {
        haloGrad.addColorStop(0, `rgba(253, 224, 71, ${0.22 * ep.sulfideMatGlow})`);
        haloGrad.addColorStop(0.5, `rgba(45, 212, 191, ${0.14 * ep.sulfideMatGlow})`);
        haloGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
      } else {
        haloGrad.addColorStop(0, 'rgba(180, 120, 72, 0.22)');
        haloGrad.addColorStop(0.6, 'rgba(71, 85, 105, 0.12)');
        haloGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
      }
      ctx.fillStyle = haloGrad;
      ctx.beginPath();
      ctx.ellipse(baseScreenX, floorY + 2, 215, 34, 0, 0, Math.PI * 2);
      ctx.fill();

      // 2c. Layer A — Stylized intact whale silhouette (smoothly fades as scavengers strip tissue)
      if (ep.fleshAlpha > 0.02) {
        ctx.save();
        ctx.translate(baseScreenX, restY - 6);
        this._drawElderWhaleBody(ctx, ep.fleshAlpha, time, false);
        ctx.restore();
      }

      // 2d. Layer B — Articulated Ivory Whale Skeleton (cranium, mandible, 13 vertebrae, 11 arched ribs)
      if (ep.skeletonAlpha > 0.02) {
        ctx.save();
        ctx.globalAlpha = ep.skeletonAlpha;
        ctx.translate(baseScreenX, restY);

        // Soft glowing sulfophilic bacterial mat aura along the bones in Chapter 3
        if (ep.sulfideMatGlow > 0.08) {
          this._drawGlowSprite(ctx, -10, -4, 158, 46, 'sulfide_gold', 253, 224, 71, 0.34 * ep.sulfideMatGlow);
        }

        // Articulated vertebral column (from tail left x=-126 to neck right x=52)
        for (let v = 0; v < 13; v++) {
          const frac = v / 12;
          const vx = -124 + frac * 176;
          const vy = -6 - Math.sin(frac * Math.PI) * 14;
          const vw = 4.2 + frac * 4.5;
          const vh = 3.5 + frac * 4.8;
          ctx.fillStyle = ep.sulfideMatGlow > 0.35 ? '#fef9c3' : '#e2e8f0';
          ctx.strokeStyle = '#94a3b8';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.ellipse(vx, vy, vw, vh, 0.08, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }

        // 11 gracefully arched ivory ribs curving down into the abyssal mud
        ctx.lineCap = 'round';
        for (let r = 0; r < 11; r++) {
          const frac = r / 10;
          const rx = -58 + frac * 106;
          const archH = 26 + Math.sin(frac * Math.PI) * 20;
          ctx.strokeStyle = ep.sulfideMatGlow > 0.4 ? '#fef3c7' : '#f1f5f9';
          ctx.lineWidth = 4.4 - Math.abs(frac - 0.5) * 1.4;
          ctx.beginPath();
          ctx.moveTo(rx, -14 - Math.sin(frac * Math.PI) * 8);
          ctx.quadraticCurveTo(rx + 10, -16 - archH * 0.55, rx + 4, 8);
          ctx.stroke();
        }

        // Sculpted cranium, rostrum & curved lower jawbone (right side x=48..134)
        ctx.fillStyle = ep.sulfideMatGlow > 0.4 ? '#fef3c7' : '#f1f5f9';
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(48, -22);
        ctx.quadraticCurveTo(86, -34, 134, -10);
        ctx.quadraticCurveTo(100, -4, 52, -6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Lower mandible resting gently in the silt
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(54, 4);
        ctx.quadraticCurveTo(92, 11, 128, 3);
        ctx.stroke();

        // Eye socket recess
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.ellipse(72, -16, 6.5, 4.5, -0.15, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }

      // 2e. Layer C — Swaying Crimson Osedax ("Bone-Eating Zombie Worm") Plume Garden
      if (ep.osedaxBloom > 0.03) {
        const bloom = ep.osedaxBloom;
        const plumeAnchors = [
          { dx: -82, dy: -12, h: 16 },
          { dx: -54, dy: -24, h: 21 },
          { dx: -32, dy: -31, h: 24 },
          { dx: -10, dy: -34, h: 26 },
          { dx: 14, dy: -33, h: 24 },
          { dx: 36, dy: -28, h: 22 },
          { dx: 64, dy: -22, h: 18 },
          { dx: 96, dy: -14, h: 15 },
        ];
        for (let i = 0; i < plumeAnchors.length; i++) {
          const a = plumeAnchors[i]!;
          const px = baseScreenX + a.dx;
          const py = restY + a.dy;
          const h = a.h * bloom;
          const sway = Math.sin(time * 2.2 + i * 0.9) * (3.5 * bloom);

          // Tiny emerald acid-root glow at bone contact
          ctx.fillStyle = `rgba(52, 211, 153, ${0.55 * bloom})`;
          ctx.beginPath();
          ctx.arc(px, py + 1, 2.4 * bloom, 0, Math.PI * 2);
          ctx.fill();

          // Feathery crimson plumes
          ctx.strokeStyle = `rgba(244, 63, 94, ${0.92 * bloom})`;
          ctx.lineWidth = 1.9;
          ctx.lineCap = 'round';
          for (let f = -1.5; f <= 1.5; f += 1) {
            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.quadraticCurveTo(px + sway * 0.5 + f * 3.5, py - h * 0.6, px + sway + f * 6.5, py - h);
            ctx.stroke();
          }
        }
      }

      // 2f. Layer D — Sulfophilic Reef Stage (Year 2–5+ Clams, Golden Mats & Hydrogen Sulfide Shimmer)
      if (ep.sulfideMatGlow > 0.08) {
        const sg = ep.sulfideMatGlow;

        // Rising golden-teal chemosynthetic hydrogen sulfide shimmer wisps
        for (let w = 0; w < 14; w++) {
          const wx = baseScreenX - 95 + w * 15 + Math.sin(time * 1.3 + w) * 6;
          const wy = restY - 10 - ((w * 17 + time * 15) % 68);
          ctx.fillStyle =
            w % 2 === 0
              ? `rgba(253, 224, 71, ${0.42 * sg})`
              : `rgba(94, 234, 212, ${0.34 * sg})`;
          ctx.beginPath();
          ctx.arc(wx, wy, 1.7 + (w % 3) * 0.65, 0, Math.PI * 2);
          ctx.fill();
        }

        // Pale deep-sea vesicomyid clams nestled along the ribs & jawbone
        const clamSpots = [-78, -46, -18, 12, 42, 74, 108];
        for (let c = 0; c < clamSpots.length; c++) {
          const cx = baseScreenX + clamSpots[c]!;
          const cy = restY + 6 + (c % 2) * 3;
          ctx.fillStyle = `rgba(248, 250, 252, ${0.88 * sg})`;
          ctx.strokeStyle = `rgba(148, 163, 184, ${0.75 * sg})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.ellipse(cx, cy, 7.5, 4.2, (c % 2 === 0 ? -0.18 : 0.18), 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }

      // Hover highlight when interactive cursor rests on the Whale Fall reef
      if (hoveredTarget?.kind === 'episode_feature' && hoveredTarget.featureId === 'whalefall_reef') {
        ctx.strokeStyle = 'rgba(244, 114, 182, 0.9)';
        ctx.lineWidth = 2.4;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.ellipse(baseScreenX, restY - 12, 148, 52, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    // 3. On-Canvas Cinematic Time-Lapse & Biomass Pill Badge (follows the whale / reef)
    const badgeY = ep.chapter === 0 ? Math.max(92, carcassY - 82) : floorY - 122;
    const badgeText =
      ep.chapter === 0
        ? `🐋 ${ep.timeLapseLabel}`
        : `🦴 TIME-LAPSE • ${ep.timeLapseLabel} • ${ep.biomassRemainingPct}% Biomass`;
    ctx.font = '700 11px Plus Jakarta Sans, sans-serif';
    const boxW = ctx.measureText(badgeText).width + 20;
    const boxX = baseScreenX - boxW * 0.5;
    ctx.fillStyle = 'rgba(14, 12, 26, 0.88)';
    ctx.strokeStyle = ep.chapter === 3 ? 'rgba(253, 224, 71, 0.78)' : 'rgba(244, 114, 182, 0.74)';
    ctx.lineWidth = 1.25;
    this._roundRect(ctx, boxX, badgeY - 13, boxW, 26, 11);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = ep.chapter === 3 ? '#fef08a' : '#fbcfe8';
    ctx.textAlign = 'center';
    ctx.fillText(badgeText, baseScreenX, badgeY + 4);

    ctx.restore();
  }

  /** Renders a sleek caring Orca / False Killer Whale pod companion flanking the elder whale. */
  private _drawPodCompanion(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    scale: number,
    t: number,
    alpha: number,
    tilt = 0
  ): void {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(tilt);
    ctx.scale(scale, scale);

    const flukeWave = Math.sin(t * 2.8) * 6;
    // Matching Sperm Whale slate-blue-grey skin gradient
    const grad = ctx.createLinearGradient(-95, -24, 95, 20);
    grad.addColorStop(0, '#334155');
    grad.addColorStop(0.5, '#475569');
    grad.addColorStop(1, '#1e293b');
    ctx.fillStyle = grad;

    // Boxy spermaceti forehead, low rounded dorsal hump/knuckles, and sweeping flukes
    ctx.beginPath();
    ctx.moveTo(92, -3);
    ctx.quadraticCurveTo(91, -24, 58, -24);
    ctx.quadraticCurveTo(14, -22, -26, -15);
    ctx.quadraticCurveTo(-34, -19, -42, -14);
    ctx.quadraticCurveTo(-68, -9, -90, flukeWave * 0.4 - 2);
    ctx.lineTo(-104, flukeWave - 13);
    ctx.lineTo(-95, flukeWave);
    ctx.lineTo(-104, flukeWave + 13);
    ctx.lineTo(-90, flukeWave * 0.4 + 4);
    ctx.quadraticCurveTo(-52, 13, 12, 16);
    ctx.quadraticCurveTo(48, 16, 62, 8);
    ctx.quadraticCurveTo(80, 7, 92, -3);
    ctx.closePath();
    ctx.fill();

    // Sunlit dorsal rim & subtle corrugated skin sheen along the back
    ctx.strokeStyle = 'rgba(224, 248, 255, 0.24)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(76, -21);
    ctx.quadraticCurveTo(28, -24, -22, -16);
    ctx.stroke();

    ctx.fillStyle = 'rgba(148, 163, 184, 0.25)';
    ctx.beginPath();
    ctx.ellipse(24, -12, 44, 6.5, -0.05, 0, Math.PI * 2);
    ctx.fill();

    // Subtle Sperm Whale mid-back corrugated wrinkles
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
    ctx.lineWidth = 1;
    for (const cx of [-8, 8, 24, 40]) {
      ctx.beginPath();
      ctx.moveTo(cx, -12);
      ctx.quadraticCurveTo(cx - 2, -2, cx + 1, 7);
      ctx.stroke();
    }

    // Narrow lower jaw silhouette & pale jaw rim accent
    ctx.strokeStyle = 'rgba(203, 213, 225, 0.35)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(86, 4);
    ctx.quadraticCurveTo(68, 9, 50, 7);
    ctx.stroke();

    // Rounded stubby Sperm Whale pectoral flipper
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.moveTo(25, 9);
    ctx.quadraticCurveTo(10, 23, -2, 19);
    ctx.quadraticCurveTo(6, 12, 17, 7);
    ctx.closePath();
    ctx.fill();

    // Calm open companion eye set behind the boxy forehead
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.arc(58, -3, 2.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(58.5, -3, 1.0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  /** Renders the serene elder whale body (used at the surface vigil and fading cleanly on the abyssal seafloor). */
  private _drawElderWhaleBody(
    ctx: CanvasRenderingContext2D,
    alpha: number,
    time: number,
    gentleSwim: boolean
  ): void {
    ctx.save();
    ctx.globalAlpha = alpha;
    const fluke = gentleSwim ? Math.sin(time * 1.4) * 5 : 0;

    const grad = ctx.createLinearGradient(-130, -34, 130, 26);
    grad.addColorStop(0, '#334155');
    grad.addColorStop(0.5, '#475569');
    grad.addColorStop(1, '#1e293b');
    ctx.fillStyle = grad;

    ctx.beginPath();
    ctx.moveTo(128, -4);
    ctx.quadraticCurveTo(126, -32, 82, -32);
    ctx.quadraticCurveTo(18, -30, -48, -20);
    ctx.quadraticCurveTo(-96, -12, -124, fluke * 0.4 - 2);
    ctx.lineTo(-144, fluke - 18);
    ctx.lineTo(-132, fluke);
    ctx.lineTo(-144, fluke + 18);
    ctx.lineTo(-124, fluke * 0.4 + 6);
    ctx.quadraticCurveTo(-70, 18, 18, 22);
    ctx.quadraticCurveTo(96, 22, 128, -4);
    ctx.closePath();
    ctx.fill();

    // Sunlit dorsal rim highlight during surface vigil
    if (gentleSwim) {
      ctx.strokeStyle = 'rgba(224, 248, 255, 0.28)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(110, -28);
      ctx.quadraticCurveTo(44, -33, -38, -21);
      ctx.stroke();
    }

    // Soft silver-blue dorsal highlight & weathered corrugated skin creases
    ctx.fillStyle = 'rgba(148, 163, 184, 0.25)';
    ctx.beginPath();
    ctx.ellipse(32, -16, 62, 9, -0.05, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(15, 23, 42, 0.34)';
    ctx.lineWidth = 1.2;
    for (const cx of [-20, 4, 26, 48]) {
      ctx.beginPath();
      ctx.moveTo(cx, -18);
      ctx.quadraticCurveTo(cx - 3, -4, cx + 2, 11);
      ctx.stroke();
    }

    // Pale silver-white squid-sucker scars & deep-battle arcs distinguishing the ancient elder
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.38)';
    ctx.lineWidth = 1.1;
    for (const [sx, sy, ang] of [
      [104, -18, -0.35],
      [94, -12, 0.28],
      [112, -10, -0.15],
      [62, -10, 0.4],
    ] as const) {
      ctx.beginPath();
      ctx.arc(sx, sy, 3.6, ang, ang + 2.2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(sx + 4, sy + 2.5, 2.2, ang + 0.5, ang + 2.6);
      ctx.stroke();
    }

    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.moveTo(34, 12);
    ctx.quadraticCurveTo(12, 34, -8, 28);
    ctx.quadraticCurveTo(6, 16, 22, 10);
    ctx.closePath();
    ctx.fill();

    // Calm closed eye
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.55)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(82, -4, 3.5, 0.1, Math.PI - 0.1);
    ctx.stroke();

    ctx.restore();
  }

  /** Traces a rounded-rectangle subpath `(x, y, w, h, r)` on `ctx` without filling or stroking. */
  private _roundRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number
  ): void {
    const rad = Math.max(0, Math.min(r, w * 0.5, h * 0.5));
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  /** Renders a crisp procedural thumbnail of the clicked diver, prey, creature, or phenomenon into a mini-canvas. */
  public renderEntityPortrait(canvas: HTMLCanvasElement, target: PortraitTarget): void {
    const cssW = 96;
    const cssH = 64;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.round(cssW * dpr);
    const targetH = Math.round(cssH * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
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

    const syntheticWhale = (): WhaleState => ({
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
      const savedXrayAlpha = this.xrayAlpha;
      this.xrayAlpha = 0;
      try {
        const hero = syntheticWhale();
        const time = 1.1;
        if (target.diver === 'narwhal') {
          hero.scale = 0.29;
          this._drawNarwhal(ctx, hero, cssW * 0.39, cssH * 0.54, time, false, false);
        } else if (target.diver === 'whale') {
          hero.scale = 0.36;
          this._drawSpermWhale(ctx, hero, cssW * 0.51, cssH * 0.53, time, false, false);
        } else if (target.diver === 'weddell') {
          hero.scale = 0.44;
          this._drawWeddellSeal(ctx, hero, cssW * 0.54, cssH * 0.54, time, false, false);
        } else {
          hero.scale = 0.43;
          this._drawElephantSeal(ctx, hero, cssW * 0.54, cssH * 0.54, time, false, false);
        }
      } finally {
        this.xrayAlpha = savedXrayAlpha;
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
      this._drawPrey(ctx, prey, 0, 0, 1.2);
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
      this._drawCreature(ctx, creature, 0, 0, 1.4, 4.5, item.kind === 'icefish', 0);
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
}
