/**
 * @fileoverview Procedural HTML5 Canvas 2D renderer for Living Ocean Atlas.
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

import type { HudLayout, HudRect } from './render/hudLayout.js';
import { HUD_FALLBACK_TOP_INSET, hudFallbackBottomInset, placePopupCallouts, placeSpotlightBadge, usableHudLayout } from './render/hudLayout.js';
import {
  THERMOCLINE_CENTER_DEPTH_M,
  THERMOCLINE_HALF_BAND_M,
  computeBathymetryBaseDepthAtX,
  computeSeafloorRidgeOffsetPx,
  computeSpotlightEnvelope,
  depthToScreenY,
} from './data.js';
import type { HeroInspectTransform } from './data.js';
export { depthToScreenY } from './data.js';
import { DIVER_SPECS } from './divers.js';
import { getEpisodeCanvasExclusions } from './episodes.js';
import {
  bluefinEngineCardRect,
  drawBeakedWhale,
  drawBluefinTuna,
  drawElephantSeal,
  drawEmperorPenguin,
  drawLeatherbackTurtle,
  drawNarwhal,
  drawSpermWhale,
  drawWeddellSeal,
  projectDiverPoint,
  type DiverRenderContext,
} from './render/divers.js';
import {
  drawCreature,
  drawPrey,
  type CreatureRenderContext,
} from './render/creatures.js';
import {
  computeAcousticEchoIntensity,
  computeAtmosphericWaterTint,
  computeBiolumBounceIntensity,
  computeBoyleBubbleWobblePx,
  computeSonarRingRadii,
  createBioCloudParticles,
  createDepthSnowField,
  drawBioBloomLayer,
  drawDepthSnowPass,
  drawDorsalCaustics,
  drawFarParallaxHorizon,
  drawIceCeilingCaustics,
  drawSeafloorContactShadow,
  drawVolumetricSonarCone,
  type BioCloudParticle,
  type DepthSnowParticle,
} from './render/depth25d.js';
import {
  episodeDrawers,
  ensureEpisodeChunk,
  type EpisodeRenderContext,
} from './render/episodes.js';
import type {
  BathymetryNode,
  CreatureInstance,
  DiverSpecies,
  Particle,
  PhenomenonSpotlight,
  PopupCallout,
  SimulationState,
  SonarWave,
  HeroState,
} from './types.js';

import {
  INSPECT_BADGE_FONT,
  computeEpisodeHeroInspectTransform,
  computeEpisodeInspectBadgeY,
  computeHeroScreenPosition,
  computeInspectBadgeX,
  computeInspectBadgeY,
  computeInspectStrokeWidth,
  computeOceanColors,
  computeSubmergedWhaleY,
  computeVignetteAlpha,
  depthMarkerLabels,
  getViewportHeroScale,
  is25dScene,
  lerp,
  lerpColor,
  projectCreature25d,
  resolveSpotlightScreenPos,
} from './render/sceneMath.js';
export {
  computeEpisodeHeroInspectTransform,
  computeEpisodeInspectBadgeY,
  computeHeroScreenPosition,
  computeInspectBadgeX,
  computeInspectBadgeY,
  computeInspectStrokeWidth,
  computeOceanColors,
  computeSubmergedWhaleY,
  computeVignetteAlpha,
  depthMarkerLabels,
  getViewportHeroScale,
  is25dScene,
  lerp,
  lerpColor,
  projectCreature25d,
  resolveSpotlightScreenPos,
} from './render/sceneMath.js';
export { hitTestScene } from './render/hitTest.js';
import {
  renderEntityPortrait as renderEntityPortraitImpl,
  type PortraitRenderDeps,
  type PortraitTarget,
} from './render/portrait.js';
export type { PortraitTarget } from './render/portrait.js';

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

export class OceanRenderer {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  public width: number;
  public height: number;
  private dpr: number;

  private readonly snowflakes: Snowflake[];
  private readonly marineSnow: MarineSnowParticle[];
  private readonly depthSnow: DepthSnowParticle[];
  private readonly bioCloud: BioCloudParticle[];
  private readonly icebergs: Iceberg[];
  private readonly birds: SkyBird[];
  private xrayAlpha = 1;
  private lastRenderTime = 0;
  private activeInspectZoom = 1;
  private activeXrayPillOpacity = 1;
  private cinemaMode = false;
  private prefersReducedMotion: boolean;
  /** Touch-only screen (`hover: none`): the inspect badge says "Tap" instead of "Move Away". */
  private readonly touchOnly: boolean;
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
  private readonly diverRenderCtx: DiverRenderContext;
  private _prevHeroAngle = 0;
  private _prevHeroTime = 0;
  private _smoothedTurnRateRad = 0;
  private readonly creatureRenderCtx: CreatureRenderContext;
  private readonly episodeRenderCtx: EpisodeRenderContext;
  /** Live HUD clearance for X-Ray pills, pushed by the UI layer via `setHudLayout()`. */
  private _hudLayout: HudLayout | null = null;
  private _lastSpotlightRect: HudRect | null = null;
  private _placedXrayPillRects: HudRect[] = [];
  /** This frame's episode-hero 2× Inspect Zoom transform (`null` at 1× or outside zoomable episodes). */
  private _episodeInspect: HeroInspectTransform | null = null;
  /** Where this frame's episode 2× badge goes (pills avoid it), or `null` while it is hidden. */
  private _episodeInspectBadge: HudRect | null = null;
  private onEpisodeChunkLoaded: (() => void) | null = null;

  /** Registers a callback invoked when a lazy-loaded episode renderer chunk finishes loading. */
  public setOnEpisodeChunkLoaded(cb: (() => void) | null): void {
    this.onEpisodeChunkLoaded = cb;
  }

  /** Updates the cached reduced-motion preference when the OS setting changes mid-session. */
  public setPrefersReducedMotion(reduced: boolean): void {
    this.prefersReducedMotion = reduced;
  }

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
    this.prefersReducedMotion =
      typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
        : false;
    this.touchOnly =
      typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        ? window.matchMedia('(hover: none)').matches
        : false;

    const self = this;
    // Getter-backed render contexts avoid allocating closure objects every frame at 60 FPS
    // while reflecting transient xrayAlpha / viewport dimension changes dynamically.
    this.diverRenderCtx = {
      get width(): number {
        return self.width;
      },
      get height(): number {
        return self.height;
      },
      get xrayAlpha(): number {
        return self.xrayAlpha;
      },
      get xrayPillOpacity(): number {
        return self.activeXrayPillOpacity;
      },
      get hudLayout(): HudLayout | null {
        return self._hudLayout;
      },
      recordXrayPillRect: (rect) => {
        self._placedXrayPillRects.push(rect);
      },
      zoomStroke: (baseWidth) => self._zoomStroke(baseWidth),
      getCachedGradient: (key, factory) => self._getCachedGradient(key, factory),
      drawGlowSprite: (ctx, x, y, rx, ry, key, r, g, b, alpha) =>
        self._drawGlowSprite(ctx, x, y, rx, ry, key, r, g, b, alpha),
      roundRect: (ctx, x, y, w, h, r) => self._roundRect(ctx, x, y, w, h, r),
      lerp,
      lerpColor,
    };
    this.creatureRenderCtx = {
      getCachedGradient: (key, factory) => self._getCachedGradient(key, factory),
      drawGlowSprite: (ctx, x, y, rx, ry, key, r, g, b, alpha) =>
        self._drawGlowSprite(ctx, x, y, rx, ry, key, r, g, b, alpha),
    };
    this.episodeRenderCtx = {
      get hudLayout(): HudLayout | null {
        return self._hudLayout;
      },
      recordXrayPillRect: (rect) => {
        self._placedXrayPillRects.push(rect);
      },
      get heroInspect(): HeroInspectTransform | null {
        return self._episodeInspect;
      },
      get heroInspectBadge(): HudRect | null {
        return self._episodeInspectBadge;
      },
      get dpr(): number {
        return self.dpr;
      },
      get depthSnow(): readonly DepthSnowParticle[] {
        return self.depthSnow;
      },
      depthToY: (d, camD, pxPerM) => self.depthToY(d, camD, pxPerM),
      drawGlowSprite: (ctx, x, y, rx, ry, key, r, g, b, alpha) =>
        self._drawGlowSprite(ctx, x, y, rx, ry, key, r, g, b, alpha),
      roundRect: (ctx, x, y, w, h, r) => self._roundRect(ctx, x, y, w, h, r),
      getCachedGradient: (key, factory) => self._getCachedGradient(key, factory),
    };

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

    this.depthSnow = createDepthSnowField(115, 0.15);
    this.bioCloud = createBioCloudParticles(38);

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

  /** Current HUD clearance layout (`null` until the UI layer has measured the HUD). */
  public get hudLayout(): HudLayout | null {
    return this._hudLayout;
  }

  /** Stores the measured HUD clearance used to keep X-Ray pills off HUD chrome. */
  public setHudLayout(layout: HudLayout | null): void {
    this._hudLayout = layout;
  }

  /** Resizes the backing canvas to match CSS viewport dimensions scaled by `devicePixelRatio` (capped at 2). */
  public resize(): void {
    this.setExplicitSize(window.innerWidth, window.innerHeight, Math.min(window.devicePixelRatio || 1, 2));
  }

  /** Resizes the backing canvas to an explicit CSS size and DPR (used by offscreen snapshots). */
  public setExplicitSize(width: number, height: number, dpr = Math.min(window.devicePixelRatio || 1, 2)): void {
    this.width = width;
    this.height = height;
    this.dpr = dpr;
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
      if (this.localGradCache.size >= 512) {
        this.localGradCache.clear();
      }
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

  /** Sets whether distraction-free Cinema Mode is active (suppressing canvas spotlight balloons). */
  public setCinemaMode(enabled: boolean): void {
    this.cinemaMode = enabled;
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
    this._episodeInspect = computeEpisodeHeroInspectTransform(state, this.width, this.height, this._hudLayout);
    const xf = this._episodeInspect;
    const hud = xf ? usableHudLayout(this._hudLayout, this.width, this.height) : null;
    const obstacles = hud ? hud.obstacles : [];
    let badgeY = 0;
    this._episodeInspectBadge = null;
    if (xf && xf.t > 0.25) {
      badgeY = computeEpisodeInspectBadgeY(
        xf.dy,
        xf.t,
        this.height,
        hud ? hud.topInset : HUD_FALLBACK_TOP_INSET,
        hud ? hud.bottomInset : hudFallbackBottomInset(this.width, this.height)
      );
      // Known before the episode draws, so its X-Ray pills can keep clear of the badge.
      this._episodeInspectBadge = this._inspectBadgeRect(this.ctx, xf.dx, badgeY, this.width, obstacles);
    }
    this._renderFrame(state);
    if (xf && this._episodeInspectBadge) {
      this.ctx.save();
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      this._drawInspectBadge(this.ctx, xf.dx, badgeY, xf.t, this.width, obstacles);
      this.ctx.restore();
    }
  }

  private _renderFrame(state: SimulationState): void {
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
    this._placedXrayPillRects.length = 0;

    // Smooth X-Ray crossfade (~0.32 s transition)
    const nowMs = typeof performance !== 'undefined' ? performance.now() : time * 1000;
    const renderDt = this.lastRenderTime > 0 ? Math.min(0.08, Math.max(0.008, (nowMs - this.lastRenderTime) / 1000)) : 0.016;
    this.lastRenderTime = nowMs;
    const xrayTarget = state.xrayMode ? 1 : 0;
    this.xrayAlpha += (xrayTarget - this.xrayAlpha) * Math.min(1, renderDt * 10);
    if (Math.abs(this.xrayAlpha - xrayTarget) < 0.005) {
      this.xrayAlpha = xrayTarget;
    }

    if (state.episode) {
      ensureEpisodeChunk(state.episode.kind, () => this.onEpisodeChunkLoaded?.());
    }

    // Dedicated ~75° tilted aerial camera pipeline for Episode 6 (Antarctic Orca Wave-Washing)
    if (state.episode?.kind === 'orca_wave_wash') {
      episodeDrawers.drawOrcaWaveWashEpisode?.(
        ctx,
        this.episodeRenderCtx,
        state.episode,
        state.hoveredTarget,
        cameraX,
        width,
        height,
        time,
        this.xrayAlpha,
        this.cinemaMode
      );
      this._drawParticles(ctx, particles, cameraX, cameraDepth, pxPerMeter);
      this._drawAtmosphericVignette(ctx, width, height, 40);
      const { x: heroX, y: heroY } = this.getHeroScreenPosition(state);
      this._drawPhenomenonSpotlight(ctx, state, heroX, heroY, this._episodeInspect?.t ?? 0, time);
      this._drawPopups(
      ctx,
      popups,
      cameraX,
      cameraDepth,
      pxPerMeter,
      [
        ...(state.diver === 'bluefin_tuna' ? [bluefinEngineCardRect(width, height, this._hudLayout)] : []),
        ...(this._lastSpotlightRect ? [this._lastSpotlightRect] : []),
      ]
    );
      return;
    }

    // Dedicated close-up reef pipeline for Episode 15 (Giant Australian Cuttlefish)
    if (state.episode?.kind === 'cuttlefish_hypnosis') {
      episodeDrawers.drawCuttlefishHypnosisEpisode?.(
        ctx,
        this.episodeRenderCtx,
        state.episode,
        state.hoveredTarget,
        cameraX,
        cameraDepth,
        pxPerMeter,
        time,
        width,
        height,
        this.xrayAlpha
      );
      this._drawAtmosphericVignette(ctx, width, height, 28);
      const { x: heroX, y: heroY } = this.getHeroScreenPosition(state);
      this._drawPhenomenonSpotlight(ctx, state, heroX, heroY, this._episodeInspect?.t ?? 0, time);
      this._drawPopups(
      ctx,
      popups,
      cameraX,
      cameraDepth,
      pxPerMeter,
      [
        ...(state.diver === 'bluefin_tuna' ? [bluefinEngineCardRect(width, height, this._hudLayout)] : []),
        ...(this._lastSpotlightRect ? [this._lastSpotlightRect] : []),
      ]
    );
      return;
    }

    // Dedicated close-up Coral Sea stage pipeline for Episode 16 (Peacock Mantis Shrimp)
    if (state.episode?.kind === 'mantis_shrimp_strike') {
      episodeDrawers.drawMantisShrimpStrikeEpisode?.(
        ctx,
        this.episodeRenderCtx,
        state.episode,
        state.hoveredTarget,
        cameraX,
        cameraDepth,
        pxPerMeter,
        time,
        width,
        height,
        this.xrayAlpha
      );
      this._drawAtmosphericVignette(ctx, width, height, 24);
      const { x: heroX, y: heroY } = this.getHeroScreenPosition(state);
      this._drawPhenomenonSpotlight(ctx, state, heroX, heroY, this._episodeInspect?.t ?? 0, time);
      this._drawPopups(
      ctx,
      popups,
      cameraX,
      cameraDepth,
      pxPerMeter,
      [
        ...(state.diver === 'bluefin_tuna' ? [bluefinEngineCardRect(width, height, this._hudLayout)] : []),
        ...(this._lastSpotlightRect ? [this._lastSpotlightRect] : []),
      ]
    );
      return;
    }

    // Dedicated Tropical Indian Ocean stage pipeline for Episode 17 (Reef Manta Ray — Hanifaru Bay)
    if (state.episode?.kind === 'manta_ricochet') {
      episodeDrawers.drawMantaRicochetEpisode?.(
        ctx,
        this.episodeRenderCtx,
        state.episode,
        state.hoveredTarget,
        cameraX,
        cameraDepth,
        pxPerMeter,
        time,
        width,
        height,
        this.xrayAlpha
      );
      this._drawAtmosphericVignette(ctx, width, height, 20);
      const { x: heroX, y: heroY } = this.getHeroScreenPosition(state);
      this._drawPhenomenonSpotlight(ctx, state, heroX, heroY, this._episodeInspect?.t ?? 0, time);
      this._drawPopups(
      ctx,
      popups,
      cameraX,
      cameraDepth,
      pxPerMeter,
      [
        ...(state.diver === 'bluefin_tuna' ? [bluefinEngineCardRect(width, height, this._hudLayout)] : []),
        ...(this._lastSpotlightRect ? [this._lastSpotlightRect] : []),
      ]
    );
      return;
    }

    // Dedicated Sicilian Mediterranean seabed stage for Episode 18 (Marbled Electric Ray)
    if (state.episode?.kind === 'electric_ray_battery') {
      const hoveredFeature =
        state.hoveredTarget?.kind === 'episode_feature' ? state.hoveredTarget.featureId : null;
      episodeDrawers.drawElectricRayBatteryEpisode?.(
        ctx,
        this.episodeRenderCtx,
        state.episode,
        width,
        height,
        time,
        this.xrayAlpha,
        hoveredFeature
      );
      this._drawAtmosphericVignette(ctx, width, height, 22);
      const { x: heroX, y: heroY } = this.getHeroScreenPosition(state);
      this._drawPhenomenonSpotlight(ctx, state, heroX, heroY, this._episodeInspect?.t ?? 0, time);
      this._drawPopups(
      ctx,
      popups,
      cameraX,
      cameraDepth,
      pxPerMeter,
      [
        ...(state.diver === 'bluefin_tuna' ? [bluefinEngineCardRect(width, height, this._hudLayout)] : []),
        ...(this._lastSpotlightRect ? [this._lastSpotlightRect] : []),
      ]
    );
      return;
    }

    // Dedicated Oahu Seamounts -> 800 m Midnight stage for Episode 19 (Scalloped Hammerhead)
    if (state.episode?.kind === 'hammerhead_breath_hold') {
      const hoveredFeature =
        state.hoveredTarget?.kind === 'episode_feature' ? state.hoveredTarget.featureId : null;
      episodeDrawers.drawHammerheadBreathHoldEpisode?.(
        ctx,
        this.episodeRenderCtx,
        state.episode,
        width,
        height,
        time,
        this.xrayAlpha,
        hoveredFeature
      );
      this._drawAtmosphericVignette(ctx, width, height, 22);
      const { x: heroX, y: heroY } = this.getHeroScreenPosition(state);
      this._drawPhenomenonSpotlight(ctx, state, heroX, heroY, this._episodeInspect?.t ?? 0, time);
      this._drawPopups(
      ctx,
      popups,
      cameraX,
      cameraDepth,
      pxPerMeter,
      [
        ...(state.diver === 'bluefin_tuna' ? [bluefinEngineCardRect(width, height, this._hudLayout)] : []),
        ...(this._lastSpotlightRect ? [this._lastSpotlightRect] : []),
      ]
    );
      return;
    }

    // Dedicated Monterey Bay midwater stage for Episode 10 (Giant Larvacean)
    if (state.episode?.kind === 'larvacean_mucus_palace') {
      const hoveredFeature =
        state.hoveredTarget?.kind === 'episode_feature' ? state.hoveredTarget.featureId : null;
      episodeDrawers.drawLarvaceanEpisode?.(ctx, this.episodeRenderCtx, state.episode, width, height, time, this.xrayAlpha, hoveredFeature);
      this._drawAtmosphericVignette(ctx, width, height, 22);
      const { x: heroX, y: heroY } = this.getHeroScreenPosition(state);
      this._drawPhenomenonSpotlight(ctx, state, heroX, heroY, this._episodeInspect?.t ?? 0, time);
      this._drawPopups(
      ctx,
      popups,
      cameraX,
      cameraDepth,
      pxPerMeter,
      [
        ...(state.diver === 'bluefin_tuna' ? [bluefinEngineCardRect(width, height, this._hudLayout)] : []),
        ...(this._lastSpotlightRect ? [this._lastSpotlightRect] : []),
      ]
    );
      return;
    }

    // Dedicated Salish Sea reef / den / moonlit stage for Episode 21 (Giant Pacific Octopus)
    if (state.episode?.kind === 'octopus_long_watch') {
      const hoveredFeature =
        state.hoveredTarget?.kind === 'episode_feature' ? state.hoveredTarget.featureId : null;
      episodeDrawers.drawOctopusLongWatchEpisode?.(
        ctx,
        this.episodeRenderCtx,
        state.episode,
        width,
        height,
        time,
        this.xrayAlpha,
        hoveredFeature
      );
      this._drawAtmosphericVignette(ctx, width, height, 22);
      const { x: heroX, y: heroY } = this.getHeroScreenPosition(state);
      this._drawPhenomenonSpotlight(ctx, state, heroX, heroY, this._episodeInspect?.t ?? 0, time);
      this._drawPopups(
      ctx,
      popups,
      cameraX,
      cameraDepth,
      pxPerMeter,
      [
        ...(state.diver === 'bluefin_tuna' ? [bluefinEngineCardRect(width, height, this._hudLayout)] : []),
        ...(this._lastSpotlightRect ? [this._lastSpotlightRect] : []),
      ]
    );
      return;
    }

    // Dedicated Mexican Caribbean sunlit surface stage for Episode 20 (Sailfish)
    if (state.episode?.kind === 'sailfish_invisible_sword') {
      const hoveredFeature =
        state.hoveredTarget?.kind === 'episode_feature' ? state.hoveredTarget.featureId : null;
      episodeDrawers.drawSailfishInvisibleSwordEpisode?.(
        ctx,
        this.episodeRenderCtx,
        state.episode,
        width,
        height,
        time,
        this.xrayAlpha,
        hoveredFeature
      );
      this._drawAtmosphericVignette(ctx, width, height, 22);
      const { x: heroX, y: heroY } = this.getHeroScreenPosition(state);
      this._drawPhenomenonSpotlight(ctx, state, heroX, heroY, this._episodeInspect?.t ?? 0, time);
      this._drawPopups(
      ctx,
      popups,
      cameraX,
      cameraDepth,
      pxPerMeter,
      [
        ...(state.diver === 'bluefin_tuna' ? [bluefinEngineCardRect(width, height, this._hudLayout)] : []),
        ...(this._lastSpotlightRect ? [this._lastSpotlightRect] : []),
      ]
    );
      return;
    }

    // Dedicated Gulf of California two-world stage for Episode 22 (Humboldt Squid)
    if (state.episode?.kind === 'humboldt_squid_double_life') {
      const hoveredFeature =
        state.hoveredTarget?.kind === 'episode_feature' ? state.hoveredTarget.featureId : null;
      episodeDrawers.drawHumboldtSquidEpisode?.(
        ctx,
        this.episodeRenderCtx,
        state.episode,
        width,
        height,
        time,
        this.xrayAlpha,
        hoveredFeature
      );
      this._drawAtmosphericVignette(ctx, width, height, 22);
      const { x: heroX, y: heroY } = this.getHeroScreenPosition(state);
      this._drawPhenomenonSpotlight(ctx, state, heroX, heroY, this._episodeInspect?.t ?? 0, time);
      this._drawPopups(
      ctx,
      popups,
      cameraX,
      cameraDepth,
      pxPerMeter,
      [
        ...(state.diver === 'bluefin_tuna' ? [bluefinEngineCardRect(width, height, this._hudLayout)] : []),
        ...(this._lastSpotlightRect ? [this._lastSpotlightRect] : []),
      ]
    );
      return;
    }

    // Dedicated Great Barrier Reef moonlit stage for Episode 23 (Coral Spawning)
    if (state.episode?.kind === 'coral_spawning') {
      const hoveredFeature =
        state.hoveredTarget?.kind === 'episode_feature' ? state.hoveredTarget.featureId : null;
      episodeDrawers.drawCoralSpawningEpisode?.(
        ctx,
        this.episodeRenderCtx,
        state.episode,
        width,
        height,
        time,
        this.xrayAlpha,
        hoveredFeature
      );
      this._drawAtmosphericVignette(ctx, width, height, 22);
      const { x: heroX, y: heroY } = this.getHeroScreenPosition(state);
      this._drawPhenomenonSpotlight(ctx, state, heroX, heroY, this._episodeInspect?.t ?? 0, time);
      this._drawPopups(
      ctx,
      popups,
      cameraX,
      cameraDepth,
      pxPerMeter,
      [
        ...(state.diver === 'bluefin_tuna' ? [bluefinEngineCardRect(width, height, this._hudLayout)] : []),
        ...(this._lastSpotlightRect ? [this._lastSpotlightRect] : []),
      ]
    );
      return;
    }

    // Dedicated Florida Bay carbonate mud-bank stage for Episode 24 (Bottlenose Dolphin)
    if (state.episode?.kind === 'dolphin_mud_ring') {
      const hoveredFeature =
        state.hoveredTarget?.kind === 'episode_feature' ? state.hoveredTarget.featureId : null;
      episodeDrawers.drawDolphinMudRingEpisode?.(
        ctx,
        this.episodeRenderCtx,
        state.episode,
        width,
        height,
        time,
        this.xrayAlpha,
        hoveredFeature
      );
      this._drawAtmosphericVignette(ctx, width, height, 18);
      const { x: heroX, y: heroY } = this.getHeroScreenPosition(state);
      this._drawPhenomenonSpotlight(ctx, state, heroX, heroY, this._episodeInspect?.t ?? 0, time);
      this._drawPopups(
        ctx,
        popups,
        cameraX,
        cameraDepth,
        pxPerMeter,
        [
          ...(this._lastSpotlightRect ? [this._lastSpotlightRect] : []),
        ]
      );
      return;
    }

    // Dedicated vertical-tracking close-up pipeline for Episode 14 (Cape Gannet — 100 km/h Plunge-Dive)
    if (state.episode?.kind === 'gannet_plunge_dive') {
      episodeDrawers.drawGannetPlungeEpisode?.(
        ctx,
        this.episodeRenderCtx,
        state.episode,
        state.hoveredTarget,
        cameraX,
        cameraDepth,
        pxPerMeter,
        time,
        width,
        height,
        this.xrayAlpha
      );
      this._drawAtmosphericVignette(ctx, width, height, 32);
      const { x: heroX, y: heroY } = this.getHeroScreenPosition(state);
      this._drawPhenomenonSpotlight(ctx, state, heroX, heroY, this._episodeInspect?.t ?? 0, time);
      this._drawPopups(
      ctx,
      popups,
      cameraX,
      cameraDepth,
      pxPerMeter,
      [
        ...(state.diver === 'bluefin_tuna' ? [bluefinEngineCardRect(width, height, this._hudLayout)] : []),
        ...(this._lastSpotlightRect ? [this._lastSpotlightRect] : []),
      ]
    );
      return;
    }

    // Dedicated vertical-tracking close-up pipeline for Episode 13 (Swordfish — Bullet-Time at Midnight)
    if (state.episode?.kind === 'swordfish_bullet_time') {
      episodeDrawers.drawSwordfishBulletTimeEpisode?.(
        ctx,
        this.episodeRenderCtx,
        state.episode,
        state.hoveredTarget,
        cameraX,
        cameraDepth,
        pxPerMeter,
        time,
        width,
        height,
        this.xrayAlpha
      );
      this._drawAtmosphericVignette(ctx, width, height, 40);
      const { x: heroX, y: heroY } = this.getHeroScreenPosition(state);
      this._drawPhenomenonSpotlight(ctx, state, heroX, heroY, this._episodeInspect?.t ?? 0, time);
      this._drawPopups(
      ctx,
      popups,
      cameraX,
      cameraDepth,
      pxPerMeter,
      [
        ...(state.diver === 'bluefin_tuna' ? [bluefinEngineCardRect(width, height, this._hudLayout)] : []),
        ...(this._lastSpotlightRect ? [this._lastSpotlightRect] : []),
      ]
    );
      return;
    }

    // Dedicated split-waterline close-up pipeline for Episode 12 (Galápagos Marine Iguana)
    if (state.episode?.kind === 'iguana_cold_dive') {
      episodeDrawers.drawIguanaColdDiveEpisode?.(
        ctx,
        this.episodeRenderCtx,
        state.episode,
        state.hoveredTarget,
        cameraX,
        cameraDepth,
        pxPerMeter,
        time,
        width,
        height,
        this.xrayAlpha
      );
      this._drawParticles(ctx, particles, cameraX, cameraDepth, pxPerMeter);
      this._drawAtmosphericVignette(ctx, width, height, 40);
      const { x: heroX, y: heroY } = this.getHeroScreenPosition(state);
      this._drawPhenomenonSpotlight(ctx, state, heroX, heroY, this._episodeInspect?.t ?? 0, time);
      this._drawPopups(
      ctx,
      popups,
      cameraX,
      cameraDepth,
      pxPerMeter,
      [
        ...(state.diver === 'bluefin_tuna' ? [bluefinEngineCardRect(width, height, this._hudLayout)] : []),
        ...(this._lastSpotlightRect ? [this._lastSpotlightRect] : []),
      ]
    );
      return;
    }

    const surfaceY = this.depthToY(0, cameraDepth, pxPerMeter);

    // 1. Ocean background gradient (depth-aware!)
    this._drawOceanBackground(ctx, width, height, cameraDepth, surfaceY);

    // 2. Sky, Aurora, Mountains, Birds, Icebergs (when surface is visible)
    const diverSpec = DIVER_SPECS[state.diver];
    const dvmTwilight =
      state.episode?.kind === 'dvm'
        ? {
            solarElevationDeg: state.episode.solarElevationDeg,
            twilightFactor: state.episode.twilightFactor,
            chapter: state.episode.chapter,
          }
        : undefined;
    // The thresher's close-up lens puts the real surface ~3,400 px above frame, so no sky is drawn.
    const isTemperateSky =
      state.episode?.kind === 'blue_whale_gulp' ||
      diverSpec.region === 'north_atlantic' ||
      diverSpec.region === 'north_pacific';
    if (surfaceY > -220 && state.episode?.kind !== 'thresher_whip') {
      this._drawSkyAndSurface(
        ctx,
        width,
        surfaceY,
        time,
        diverSpec.hasAuroraSky,
        dvmTwilight,
        isTemperateSky,
        cameraX
      );
    }

    // 3. Sunlight God-Rays (0 – 160 m photic zone; fade out cleanly before Twilight & under Polar Midnight)
    if (cameraDepth < 160 && (!dvmTwilight || dvmTwilight.twilightFactor < 0.82)) {
      ctx.save();
      if (dvmTwilight) {
        ctx.globalAlpha = Math.max(0, 1 - dvmTwilight.twilightFactor * 1.15);
      }
      this._drawGodRays(ctx, width, height, surfaceY, cameraDepth, time, cameraX);
      ctx.restore();
    }

    // 4. Subtle Depth Milestone Lines in background
    this._drawDepthMarkers(ctx, width, height, cameraDepth, pxPerMeter, state.episode ? null : state.diver);

    // 4.5 Polar Thermocline / Halocline Shimmer (200–260 m density boundary; polar waters only)
    if (diverSpec.region === 'antarctic' || diverSpec.region === 'arctic') {
      this._drawThermoclineBand(ctx, width, height, cameraX, cameraDepth, pxPerMeter, time);
    }

    // 5. Marine Snow & Bioluminescent Plankton (3D Z-parallax across all 8 Hero Divers + 2.5D episodes)
    const is25d = is25dScene(state);
    if (is25d && !state.episode) {
      drawFarParallaxHorizon(
        ctx,
        width,
        height,
        cameraX,
        cameraDepth,
        surfaceY,
        this.xrayAlpha,
        diverSpec.region === 'antarctic' || diverSpec.region === 'arctic'
      );
    }
    if (is25d) {
      drawDepthSnowPass(ctx, this.depthSnow, {
        width,
        height,
        cameraX,
        cameraDepth,
        pxPerMeter,
        surfaceY,
        thermoclineY: this.depthToY(THERMOCLINE_CENTER_DEPTH_M, cameraDepth, pxPerMeter),
        time,
        pass: 'bg',
        xrayAlpha: this.xrayAlpha,
      });
    } else {
      this._drawMarineSnow(ctx, width, height, cameraX, cameraDepth, pxPerMeter, surfaceY, time);
    }

    // 6. Expanding Sonar Waves & Midnight Zone Acoustic / 5° Laser Cone
    this._drawSonarWaves(ctx, sonarWaves, cameraX, cameraDepth, pxPerMeter);
    if (!state.episode && state.diver === 'whale' && whale.depth > 240 && whale.sonarFlash > 0.02) {
      const heroPos = this.getHeroScreenPosition(state);
      const isBuzz = state.phase === 'HUNTING';
      this._drawSonarCone(ctx, whale, heroPos.x, heroPos.y, isBuzz, time);
    } else if (!state.episode && state.diver === 'narwhal' && whale.depth > 140 && whale.sonarFlash > 0.02) {
      const heroPos = this.getHeroScreenPosition(state);
      const isBuzz = state.phase === 'HUNTING';
      this._drawNarwhalLaserCone(ctx, whale, heroPos.x, heroPos.y, isBuzz, time);
    } else if (!state.episode && state.diver === 'beaked_whale' && whale.sonarActive && whale.sonarFlash > 0.02) {
      const heroPos = this.getHeroScreenPosition(state);
      const isBuzz = state.phase === 'HUNTING';
      this._drawBeakedSonarCone(ctx, whale, heroPos.x, heroPos.y, isBuzz, time);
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

    // 6.75 Rare Ocean Phenomenon Staging (Brinicle Ice Chimney, Black Smokers, or Abyssal Whale Fall)
    if (state.episode?.kind === 'brinicle') {
      episodeDrawers.drawBrinicleEpisode?.(
        ctx,
        this.episodeRenderCtx,
        state.episode,
        state.hoveredTarget,
        cameraX,
        cameraDepth,
        pxPerMeter,
        time
      );
    } else if (state.episode?.kind === 'hydrothermal') {
      episodeDrawers.drawHydrothermalEpisode?.(
        ctx,
        this.episodeRenderCtx,
        state.episode,
        state.hoveredTarget,
        cameraX,
        cameraDepth,
        pxPerMeter,
        time
      );
    } else if (state.episode?.kind === 'whalefall') {
      episodeDrawers.drawWhaleFallEpisode?.(
        ctx,
        this.episodeRenderCtx,
        state.episode,
        state.hoveredTarget,
        cameraX,
        cameraDepth,
        pxPerMeter,
        time
      );
    } else if (state.episode?.kind === 'dvm') {
      episodeDrawers.drawDvmEpisode?.(
        ctx,
        this.episodeRenderCtx,
        state.episode,
        state.hoveredTarget,
        cameraX,
        cameraDepth,
        pxPerMeter,
        time,
        width
      );
    } else if (state.episode?.kind === 'bubble_net') {
      episodeDrawers.drawBubbleNetEpisode?.(
        ctx,
        this.episodeRenderCtx,
        state.episode,
        state.hoveredTarget,
        cameraX,
        cameraDepth,
        pxPerMeter,
        time,
        width,
        this.xrayAlpha
      );
    } else if (state.episode?.kind === 'brine_pool') {
      episodeDrawers.drawBrinePoolEpisode?.(
        ctx,
        this.episodeRenderCtx,
        state.episode,
        state.hoveredTarget,
        cameraX,
        cameraDepth,
        pxPerMeter,
        time,
        width,
        height,
        this.xrayAlpha
      );
    } else if (state.episode?.kind === 'barreleye_thief') {
      episodeDrawers.drawBarreleyeEpisode?.(
        ctx,
        this.episodeRenderCtx,
        state.episode,
        state.hoveredTarget,
        cameraX,
        cameraDepth,
        pxPerMeter,
        time,
        width,
        height,
        this.xrayAlpha
      );
    } else if (state.episode?.kind === 'thresher_whip') {
      episodeDrawers.drawThresherWhipEpisode?.(
        ctx,
        this.episodeRenderCtx,
        state.episode,
        state.hoveredTarget,
        time,
        width,
        height,
        this.xrayAlpha
      );
    } else if (state.episode?.kind === 'blue_whale_gulp') {
      episodeDrawers.drawBlueWhaleGulpEpisode?.(
        ctx,
        this.episodeRenderCtx,
        state.episode,
        state.hoveredTarget,
        cameraX,
        cameraDepth,
        pxPerMeter,
        time,
        width,
        height,
        this.xrayAlpha
      );
    }

    // 7. Wildlife Creatures (sorted 3D Z-planes with haze across all 8 Hero Divers)
    const heroSx = whale.x - cameraX;
    const heroSy = this.depthToY(whale.depth, cameraDepth, pxPerMeter);
    const foregroundCreatures: Array<{
      c: CreatureInstance;
      sx: number;
      sy: number;
      scale: number;
      alpha: number;
      heroDistPx: number;
    }> = [];

    if (is25d) {
      const bgCreatures: Array<{
        c: CreatureInstance;
        sx: number;
        sy: number;
        z: number;
        scale: number;
        alpha: number;
        heroDistPx: number;
      }> = [];

      for (const c of creatures) {
        const { depthInfo, sx } = projectCreature25d(c, cameraX, width);
        const sy = this.depthToY(c.depth, cameraDepth, pxPerMeter);
        if (sy < -120 || sy > height + 120 || sx < -140 || sx > width + 140) continue;
        const heroDistPx = Math.hypot(sx - heroSx, sy - heroSy);
        if (depthInfo.foreground) {
          foregroundCreatures.push({ c, sx, sy, scale: depthInfo.scale, alpha: depthInfo.alpha, heroDistPx });
        } else {
          bgCreatures.push({ c, sx, sy, z: depthInfo.z, scale: depthInfo.scale, alpha: depthInfo.alpha, heroDistPx });
        }
      }

      bgCreatures.sort((a, b) => b.z - a.z);
      for (const item of bgCreatures) {
        if (state.hoveredTarget?.kind === 'creature' && state.hoveredTarget.creatureId === item.c.data.id) {
          const r = Math.max(24, (item.c.data.size + 10) * item.scale);
          this._drawHoverHalo(ctx, item.sx, item.sy, r, r * 0.72, 0, time);
        }
        const atmo = computeAtmosphericWaterTint(item.z, cameraDepth);
        ctx.save();
        ctx.globalAlpha = item.alpha * (1 - atmo.tintMix * 0.35);
        ctx.translate(item.sx, item.sy);
        ctx.scale(item.scale, item.scale);
        drawCreature(ctx, this.creatureRenderCtx, item.c, 0, 0, time, pxPerMeter, state.xrayMode, item.heroDistPx);
        ctx.restore();
      }
    } else {
      for (const c of creatures) {
        const sx = c.x - cameraX;
        const sy = this.depthToY(c.depth, cameraDepth, pxPerMeter);
        if (sy < -120 || sy > height + 120 || sx < -120 || sx > width + 120) continue;
        if (state.hoveredTarget?.kind === 'creature' && state.hoveredTarget.creatureId === c.data.id) {
          const r = Math.max(28, c.data.size + 10);
          this._drawHoverHalo(ctx, sx, sy, r, r * 0.72, 0, time);
        }
        const heroDistPx = Math.hypot(sx - heroSx, sy - heroSy);
        drawCreature(ctx, this.creatureRenderCtx, c, sx, sy, time, pxPerMeter, state.xrayMode, heroDistPx);
      }
    }

    // 7.5 Patrolling / Lunging Leopard Seal for Emperor Penguin Ascent Dodge & Shelf Micro-Naps
    if (state.diver === 'penguin' && state.penguinLeopardDodge?.active && state.episode === null) {
      const dodge = state.penguinLeopardDodge;
      const lx = dodge.x - cameraX;
      const ly = this.depthToY(dodge.depth, cameraDepth, pxPerMeter);
      if (ly > -120 && ly < height + 140 && lx > -180 && lx < width + 180) {
        if (state.hoveredTarget?.kind === 'creature' && state.hoveredTarget.creatureId === 'leopard_seal') {
          this._drawHoverHalo(ctx, lx, ly, 78, 30, dodge.angle, time);
        }
        this._drawPenguinLeopardSeal(ctx, lx, ly, dodge.angle, dodge.jawOpen, time);
      }
    }

    // 8 & 9. Target Prey + Active Diver (with optional ~2.5s eased suction close-up on Beaked Whale head/mouth)
    const hideHeroForEpisode = state.episode !== null;
    if (!hideHeroForEpisode && state.diver === 'bluefin_tuna') {
      this._drawBluefinSchoolmates(ctx, width, height, cameraX, cameraDepth, pxPerMeter, whale.depth, time);
    }
    const { x: rawDiverX, y: rawDiverY } = this.getHeroScreenPosition(state);
    const inspectZoom = Math.max(1, state.heroInspectZoom ?? 1);
    const zoomT = hideHeroForEpisode ? 0 : Math.min(1, inspectZoom - 1);
    const baseWhaleScale = whale.scale || 1;
    const renderHeroScale = getViewportHeroScale(diverSpec, width, baseWhaleScale, inspectZoom);
    const baseDrawHero: HeroState =
      Math.abs(renderHeroScale - baseWhaleScale) > 0.001 ? { ...whale, scale: renderHeroScale } : whale;

    const suctionRaw =
      state.diver === 'beaked_whale' && !hideHeroForEpisode && inspectZoom <= 1.01
        ? Math.max(0, Math.min(1, whale.suctionProgress ?? 0))
        : 0;
    const suctionEase = suctionRaw * suctionRaw * (3 - 2 * suctionRaw);
    const suctionZoom = 1 + suctionEase * 1.05;
    let diverX = rawDiverX;
    let diverY = rawDiverY;
    let drawHero = baseDrawHero;
    let suctionPivotX = rawDiverX;
    let suctionPivotY = rawDiverY;
    if (suctionZoom > 1.005) {
      const mouthPt = projectDiverPoint(baseDrawHero, rawDiverX, rawDiverY, 76, 4);
      suctionPivotX = Math.max(width * 0.34, Math.min(width * 0.68, mouthPt.x));
      suctionPivotY = Math.max(height * 0.24, Math.min(height * 0.68, mouthPt.y));
      diverX = suctionPivotX + (rawDiverX - suctionPivotX) * suctionZoom;
      diverY = suctionPivotY + (rawDiverY - suctionPivotY) * suctionZoom;
      drawHero = { ...baseDrawHero, scale: baseDrawHero.scale * suctionZoom };
    }

    // 8. Target Prey (when spawned and not yet eaten)
    if (prey && prey.visible) {
      const rawPx = prey.x - cameraX;
      const rawPy = this.depthToY(prey.depth, cameraDepth, pxPerMeter);
      const px = suctionZoom > 1.005 ? suctionPivotX + (rawPx - suctionPivotX) * suctionZoom : rawPx;
      const py = suctionZoom > 1.005 ? suctionPivotY + (rawPy - suctionPivotY) * suctionZoom : rawPy;
      const revealAlpha = prey.revealAlpha ?? 1;
      if (py > -180 && py < height + 180 && revealAlpha > 0.01) {
        ctx.save();
        if (revealAlpha < 0.999) {
          ctx.globalAlpha = Math.max(0, Math.min(1, revealAlpha));
        }
        if (state.hoveredTarget?.kind === 'prey') {
          const r = 52 * prey.data.size * suctionZoom;
          this._drawHoverHalo(ctx, px, py, r, r * 0.72, 0, time);
        }
        if (suctionZoom > 1.005) {
          ctx.translate(px, py);
          ctx.scale(suctionZoom, suctionZoom);
          ctx.translate(-px, -py);
        }
        const bioProfile = !is25d
          ? null
          : prey.data.id === 'colossal_squid'
            ? { radius: 92 * prey.data.size, strength: 1.0 }
            : (prey.data.id === 'warty_squid' ||
                  prey.data.id === 'hatteras_squid' ||
                  prey.data.id === 'japanese_flying_squid' ||
                  prey.data.id === 'glass_squid') &&
                prey.depth > 300
              ? { radius: 62 * prey.data.size, strength: 0.56 }
              : prey.data.id === 'pyrosome' || prey.data.id === 'antarctic_lanternfish'
                ? { radius: 54 * prey.data.size, strength: 0.60 }
                : null;
        const bioAlpha = bioProfile ? revealAlpha * bioProfile.strength * (1 - 0.55 * this.xrayAlpha) : 0;
        if (bioProfile && bioAlpha > 0.02) {
          drawBioBloomLayer(ctx, this.bioCloud, px, py, bioProfile.radius, time, 'back', bioAlpha);
        }
        drawPrey(ctx, this.creatureRenderCtx, prey, px, py, time);
        if (
          !hideHeroForEpisode &&
          (state.diver === 'whale' || state.diver === 'narwhal' || state.diver === 'beaked_whale')
        ) {
          const echoIntensity =
            computeAcousticEchoIntensity(prey.x, prey.depth, sonarWaves, pxPerMeter) *
            (1 - 0.55 * this.xrayAlpha);
          if (echoIntensity > 0.04) {
            this._drawPreyAcousticEcho(ctx, px, py, prey.data.size, echoIntensity, time);
          }
        }
        if (bioProfile && bioAlpha > 0.02) {
          drawBioBloomLayer(ctx, this.bioCloud, px, py, bioProfile.radius, time, 'front', bioAlpha);
        }
        ctx.restore();
      }
    }

    // 9. Active Diver (Sperm Whale, Elephant Seal, Weddell Seal, Arctic Narwhal, Emperor Penguin, Leatherback, or Cuvier's Beaked Whale)
    // Hide the X-Ray Hero Diver during Rare Ocean Episodes so each rare phenomenon owns the full viewport cleanly!

    if (!hideHeroForEpisode) {
      if (
        state.activeSpotlight?.anchor.kind === 'hero_part' &&
        !this.cinemaMode &&
        zoomT <= 0.35
      ) {
        const spEnv = computeSpotlightEnvelope(
          state.activeSpotlight.elapsedSec,
          state.activeSpotlight.durationSec
        );
        this.activeXrayPillOpacity = 1 - 0.8 * spEnv.opacity;
      } else {
        this.activeXrayPillOpacity = 1;
      }

      if (zoomT > 0.02) {
        const zoomStep = Math.round(zoomT * 20);
        const spotAlpha = zoomStep / 20;
        ctx.save();
        ctx.translate(diverX, diverY);
        const spot = this._getCachedGradient(`zoom_spot_${zoomStep}`, () => {
          const g = ctx.createRadialGradient(0, 0, 36, 0, 0, 340);
          g.addColorStop(0, `rgba(2, 12, 28, ${0.56 * spotAlpha})`);
          g.addColorStop(0.65, `rgba(2, 10, 24, ${0.34 * spotAlpha})`);
          g.addColorStop(1, 'rgba(2, 10, 24, 0)');
          return g;
        });
        ctx.fillStyle = spot;
        ctx.beginPath();
        ctx.arc(0, 0, 340, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      if (!hideHeroForEpisode) {
        const dtTurn = time - this._prevHeroTime;
        if (dtTurn > 0 && dtTurn < 0.25) {
          let dAngle = drawHero.angle - this._prevHeroAngle;
          if (dAngle > Math.PI) dAngle -= Math.PI * 2;
          else if (dAngle < -Math.PI) dAngle += Math.PI * 2;
          const rawRate = dAngle / dtTurn;
          this._smoothedTurnRateRad = this._smoothedTurnRateRad * 0.78 + rawRate * 0.22;
        } else if (dtTurn < 0 || dtTurn >= 0.25) {
          this._smoothedTurnRateRad = 0;
        }
        this._prevHeroAngle = drawHero.angle;
        this._prevHeroTime = time;
        this.diverRenderCtx.turnRateRad = this._smoothedTurnRateRad;
        this.diverRenderCtx.surfaceY = surfaceY;
        const bounce = computeBiolumBounceIntensity(drawHero.x, drawHero.depth, creatures, pxPerMeter);
        this.diverRenderCtx.biolumBounce = bounce.intensity;
        this.diverRenderCtx.biolumFromBelow = bounce.fromBelow;

        if (state.seafloorDepth !== null || (state.bathymetry && state.bathymetry.length > 0)) {
          const baseFloor = state.seafloorDepth ?? state.bathymetry![0]!.depth;
          const localFloorDepth = computeBathymetryBaseDepthAtX(state.bathymetry, baseFloor, drawHero.x);
          drawSeafloorContactShadow(
            ctx,
            diverX,
            this.depthToY(localFloorDepth, cameraDepth, pxPerMeter),
            localFloorDepth - drawHero.depth,
            diverSpec.hoverHalo.rx * 1.9 * renderHeroScale,
            this.xrayAlpha
          );
        }
      }
      if (state.hoveredTarget?.kind === 'hero') {
        const scale = drawHero.scale || 1;
        const rx = diverSpec.hoverHalo.rx * scale;
        const ry = diverSpec.hoverHalo.ry * scale;
        this._drawHoverHalo(ctx, diverX, diverY, rx, ry, drawHero.angle, time);
      }
      if (state.diver === 'seal') {
        this.activeInspectZoom = inspectZoom;
        drawElephantSeal(ctx, this.diverRenderCtx, drawHero, diverX, diverY, time, state.xrayMode, state.phase === 'SLEEPING', inspectZoom);
        this.activeInspectZoom = 1;
      } else if (state.diver === 'weddell') {
        this.activeInspectZoom = inspectZoom;
        drawWeddellSeal(ctx, this.diverRenderCtx, drawHero, diverX, diverY, time, state.xrayMode, state.phase === 'SLEEPING', inspectZoom);
        this.activeInspectZoom = 1;
      } else if (state.diver === 'narwhal') {
        this.activeInspectZoom = inspectZoom;
        drawNarwhal(ctx, this.diverRenderCtx, drawHero, diverX, diverY, time, state.xrayMode, state.phase === 'SLEEPING', inspectZoom);
        this.activeInspectZoom = 1;
      } else if (state.diver === 'penguin') {
        if ((drawHero.microBubbleBoost ?? 0) > 0.05) {
          this._drawPenguinMicroBubbleRibbons(ctx, diverX, diverY, drawHero.angle, drawHero.microBubbleBoost!, time);
        }
        this.activeInspectZoom = inspectZoom;
        drawEmperorPenguin(ctx, this.diverRenderCtx, drawHero, diverX, diverY, time, state.xrayMode, state.phase === 'SLEEPING', inspectZoom);
        this.activeInspectZoom = 1;
      } else if (state.diver === 'leatherback') {
        this.activeInspectZoom = inspectZoom;
        drawLeatherbackTurtle(ctx, this.diverRenderCtx, drawHero, diverX, diverY, time, state.xrayMode, state.phase === 'SLEEPING', inspectZoom);
        this.activeInspectZoom = 1;
        this._drawLeatherbackHudCallouts(ctx, state, width, height);
      } else if (state.diver === 'beaked_whale') {
        const labelZoom = suctionZoom > 1.005 ? Math.max(inspectZoom, suctionZoom) : inspectZoom;
        this.activeInspectZoom = labelZoom;
        drawBeakedWhale(ctx, this.diverRenderCtx, drawHero, diverX, diverY, time, state.xrayMode, state.phase === 'SLEEPING', labelZoom);
        this.activeInspectZoom = 1;
      } else if (state.diver === 'bluefin_tuna') {
        this.activeInspectZoom = inspectZoom;
        drawBluefinTuna(ctx, this.diverRenderCtx, drawHero, diverX, diverY, time, state.xrayMode, state.phase === 'SLEEPING', inspectZoom);
        this.activeInspectZoom = 1;
        if (inspectZoom <= 1.05) {
          this._drawBluefinThermalEngineCard(ctx, state, width, height);
        }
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
        drawSpermWhale(ctx, this.diverRenderCtx, drawHero, diverX, diverY, time, state.xrayMode, isWhaleSleeping, inspectZoom);
        this.activeInspectZoom = 1;
      }
      this.activeXrayPillOpacity = 1;
    }

    if (zoomT > 0.25) {
      this._drawInspectBadge(ctx, diverX, computeInspectBadgeY(diverY, zoomT, height), zoomT, width);
    }

    // 10. Animated Water Surface Wave Crest (plus Frozen Fast-Ice Ceiling / Arctic Ice Lead)
    // The thresher's close-up lens puts the real surface far above frame: no waterline.
    if (surfaceY > -60 && surfaceY < height + 60 && state.episode?.kind !== 'thresher_whip') {
      const isTemperatePelagic =
        state.episode === null &&
        (state.diver === 'bluefin_tuna' || state.diver === 'leatherback' || state.diver === 'beaked_whale');
      this._drawSurfaceWaves(ctx, width, surfaceY, time, cameraX, isTemperatePelagic);
    }
    if ((diverSpec.hasFastIceCeiling || state.episode?.kind === 'brinicle') && surfaceY > -220 && surfaceY < height + 120) {
      const holeCenterX = state.diver === 'penguin' && state.episode === null ? width * 0.5 : diverX;
      this._drawFastIceCeiling(ctx, width, surfaceY, holeCenterX, time);
    }

    // 11. Particles (blowhole mist, bubbles, splashes, bioluminescent ink, sparkles)
    this._drawParticles(ctx, particles, cameraX, cameraDepth, pxPerMeter);

    // 11.2 Foreground Small Wildlife & Through-the-Lens Soft Bokeh (in front of hero and prey)
    if (is25d) {
      const fgCreatureFade = 1 - 0.45 * this.xrayAlpha;
      for (const item of foregroundCreatures) {
        if (state.hoveredTarget?.kind === 'creature' && state.hoveredTarget.creatureId === item.c.data.id) {
          const r = Math.max(26, (item.c.data.size + 10) * item.scale);
          this._drawHoverHalo(ctx, item.sx, item.sy, r, r * 0.72, 0, time);
        }
        ctx.save();
        ctx.globalAlpha = item.alpha * fgCreatureFade;
        ctx.translate(item.sx, item.sy);
        ctx.scale(item.scale, item.scale);
        drawCreature(ctx, this.creatureRenderCtx, item.c, 0, 0, time, pxPerMeter, state.xrayMode, item.heroDistPx);
        ctx.restore();
      }
      drawDepthSnowPass(ctx, this.depthSnow, {
        width,
        height,
        cameraX,
        cameraDepth,
        pxPerMeter,
        surfaceY,
        thermoclineY: this.depthToY(THERMOCLINE_CENTER_DEPTH_M, cameraDepth, pxPerMeter),
        time,
        pass: 'fg',
        xrayAlpha: this.xrayAlpha,
      });
    }

    // 11.5 Depth-Aware Documentary Lens Vignette
    this._drawAtmosphericVignette(ctx, width, height, cameraDepth);

    // 11.75 Synchronized Phenomenon Spotlight Balloon (Canvas Focus Halo + Corner Badge)
    // Hero Diver zoom or episode-hero zoom: spotlights step aside past zoomT 0.35 either way.
    this._drawPhenomenonSpotlight(ctx, state, diverX, diverY, Math.max(zoomT, this._episodeInspect?.t ?? 0), time);

    // 12. Floating Interaction Callouts
    this._drawPopups(
      ctx,
      popups,
      cameraX,
      cameraDepth,
      pxPerMeter,
      [
        ...(state.diver === 'bluefin_tuna' ? [bluefinEngineCardRect(width, height, this._hudLayout)] : []),
        ...(this._lastSpotlightRect ? [this._lastSpotlightRect] : []),
      ]
    );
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

  /** Renders the polar sky, volumetric aurora curtains, multiplane parallax mountains/icebergs/clouds, and shaded seabirds above `0 m`. */
  private _drawSkyAndSurface(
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
    if (!this.cachedSkyGrad || this.cachedSkyGradKey !== skyKey) {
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
      this.cachedSkyGrad = skyGrad;
      this.cachedSkyGradKey = skyKey;
    }
    ctx.fillStyle = this.cachedSkyGrad;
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
        const auroraGrad = this._getCachedGradient(isVioletPlane ? 'aurora_curtain_1' : 'aurora_curtain_0', () => {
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
      this._drawGlowSprite(ctx, sunX, sunY, 120, 120, 'sun_halo', 255, 224, 150, 0.75 * sunAlpha);
      this._drawGlowSprite(ctx, sunX, sunY, 34, 34, 'sun_core', 255, 247, 210, 0.95 * sunAlpha);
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
      for (const berg of this.icebergs) {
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
    for (const b of this.birds) {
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
      for (const s of this.snowflakes) {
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
  private _drawSurfaceWaves(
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
    drawIceCeilingCaustics(ctx, width, surfaceY, holeX, holeHalfW, time, this.xrayAlpha);

    ctx.restore();
  }

  /** Renders 2-plane parallax sunlight shafts with feathered edges, fading out cleanly by ~160 m. */
  private _drawGodRays(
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

  /** Draws subtle horizontal depth grid lines and meter labels scrolling vertically with `cameraDepth`. */
  private _drawDepthMarkers(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    cameraDepth: number,
    pxPerMeter: number,
    diver: DiverSpecies | null = 'whale'
  ): void {
    const markers = depthMarkerLabels(diver);

    ctx.save();
    ctx.font = '600 12.5px "Outfit", "Plus Jakarta Sans", sans-serif';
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
    const thermY = this.depthToY(THERMOCLINE_CENTER_DEPTH_M, cameraDepth, pxPerMeter);
    const parallaxX = [0.22, 0.52, 0.92] as const;
    const parallaxY = [0.24, 0.48, 0.82] as const;

    ctx.save();
    for (const p of this.marineSnow) {
      const speedX = parallaxX[p.plane];
      const speedY = parallaxY[p.plane];
      const sway = (p.plane + 1) * 6;
      const scrollY = (p.y * height * 2 - cameraDepth * pxPerMeter * speedY) % height;
      const py = (scrollY + height) % height;
      if (py < surfaceY + 6) continue;

      // Sideways current shear as sinking marine snow crosses the 200–260 m halocline
      const shearT = Math.min(1, Math.max(0, (py - (thermY - 35)) / 70));
      const shearDrift = shearT * (time * (14 + p.plane * 5) + Math.sin(time * 0.7 + p.phase) * 12);
      const px =
        (((p.x * width - cameraX * speedX + shearDrift + Math.sin(time * (0.35 + p.plane * 0.15) + p.phase) * sway) % width) + width) %
        width;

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

  /** Draws the hero diver’s forward 3D volumetric echolocation sonar cone. */
  private _drawSonarCone(
    ctx: CanvasRenderingContext2D,
    whale: HeroState,
    x: number,
    y: number,
    isBuzz: boolean,
    time: number
  ): void {
    const intensity = Math.min(1, whale.sonarFlash) * (isBuzz ? 0.22 : 0.15);
    if (intensity <= 0.005) return;

    const scale = whale.scale || 1;
    const coneLen = (isBuzz ? 320 : 400) * scale;
    const halfSpread = isBuzz ? 0.34 : 0.46;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(whale.angle);
    if (whale.facing < 0) ctx.scale(-1, 1);
    if (whale.upsideDown) ctx.scale(1, -1);

    drawVolumetricSonarCone(ctx, 104 * scale, -6 * scale, coneLen, halfSpread, time, intensity, isBuzz, this.xrayAlpha);
    ctx.restore();
  }

  /** Razor-narrow (~5°) surgical cyan laser-beam echolocation cone for the Arctic Narwhal. */
  private _drawLeatherbackHudCallouts(
    ctx: CanvasRenderingContext2D,
    state: SimulationState,
    width: number,
    height: number
  ): void {
    const hud = usableHudLayout(this._hudLayout, width, height);
    const topInset = hud?.topInset ?? HUD_FALLBACK_TOP_INSET;
    const bottomInset = hud?.bottomInset ?? hudFallbackBottomInset(width, height);
    const obstacles = hud?.obstacles ?? [];
    const drawPill = (cx: number, cy: number, text: string, accent: string, bold = false): void => {
      ctx.save();
      ctx.font = `${bold ? 800 : 700} 11px Nunito, sans-serif`;
      const bw = ctx.measureText(text).width + 18;
      const bh = 22;
      let clampedX = Math.max(bw * 0.5 + 12, Math.min(width - bw * 0.5 - 12, cx));
      let clampedY = Math.max(topInset + bh * 0.5 + 8, Math.min(height - bottomInset - bh * 0.5 - 8, cy));
      for (const obs of obstacles) {
        const left = clampedX - bw * 0.5;
        const right = clampedX + bw * 0.5;
        const top = clampedY - bh * 0.5;
        const bottom = clampedY + bh * 0.5;
        if (right > obs.x - 8 && left < obs.x + obs.w + 8 && bottom > obs.y - 8 && top < obs.y + obs.h + 8) {
          clampedY = Math.min(height - bottomInset - bh * 0.5 - 8, obs.y + obs.h + bh * 0.5 + 8);
        }
      }
      ctx.fillStyle = 'rgba(4, 14, 32, 0.84)';
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(clampedX - bw * 0.5, clampedY - bh * 0.5, bw, bh, 11);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#e8f6ff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, clampedX, clampedY + 0.5);
      ctx.restore();
    };

    const isDeep = !state.isSleepDive && state.targetDepth >= 500;
    const regionLabel = isDeep ? 'Open Atlantic • on migration' : 'Nova Scotia shelf';
    const hasThermalPill = state.whale.depth >= 10 && !state.isSleepDive;
    const hasBeatBadge = (state.whale.gulpProgress ?? 0) > 0.1 || state.phase === 'SLEEPING';
    const caughtCount = state.caughtPreyThisTrip.length;

    // Top-center lane clears both side HUD cards and Tier 1 X-Ray organ pills
    let nextTopY = topInset + 18;
    if (hasBeatBadge) {
      const beatText = state.phase === 'SLEEPING' ? 'Resting drift' : 'Spiky throat locks it!';
      const beatColor = state.phase === 'SLEEPING' ? '#a5f3fc' : '#ffd166';
      drawPill(width * 0.5, nextTopY, beatText, beatColor, true);
      nextTopY += 26;
    }
    drawPill(width * 0.5, nextTopY, regionLabel, '#38e8ff');
    nextTopY += 26;
    if (hasThermalPill) {
      drawPill(width * 0.5, nextTopY, 'Core up to +18°C vs sea', '#fb7185');
      nextTopY += 26;
    }
    if (!state.isSleepDive && caughtCount > 0) {
      drawPill(width * 0.5, nextTopY, `Jellies today: ${caughtCount} of ~200`, '#ffd166');
    }
  }

  /** Tier 4 right-edge Thermal Engine telemetry card for Pacific Bluefin Tuna (matches `bluefinEngineCardRect`). */
  private _drawBluefinThermalEngineCard(
    ctx: CanvasRenderingContext2D,
    state: SimulationState,
    width: number,
    height: number
  ): void {
    const rect = bluefinEngineCardRect(width, height, this._hudLayout);
    const w = state.whale;
    const heartTemp = w.heartTempC ?? 18;
    const isChilled = heartTemp < 14;
    const isRewarming = !isChilled && state.phase === 'ASCENDING';
    const heartStatus = isChilled ? 'chilling' : isRewarming ? 'rewarming' : 'steady';
    const heartColor = isChilled ? '#38bdf8' : isRewarming ? '#fbbf24' : '#5bf5c8';
    const finLocked = (w.finLockProgress ?? 0) > 0.35;

    ctx.save();
    ctx.fillStyle = 'rgba(4, 14, 32, 0.84)';
    ctx.strokeStyle = 'rgba(138, 232, 255, 0.38)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 12);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = '800 9.5px Outfit, sans-serif';
    ctx.fillStyle = '#8ae8ff';
    ctx.fillText('THERMAL ENGINE', rect.x + 10, rect.y + 9);

    ctx.font = '700 10.5px Nunito, sans-serif';
    ctx.fillStyle = '#ff6b35';
    ctx.fillText('Muscle: +10–20°C', rect.x + 10, rect.y + 27);

    ctx.fillStyle = heartColor;
    ctx.fillText(`Heart: ${heartStatus}`, rect.x + 10, rect.y + 44);

    ctx.fillStyle = finLocked ? '#38e8ff' : '#cbd5e1';
    ctx.fillText(`2nd Dorsal: ${finLocked ? 'LOCKED' : 'CRUISE'}`, rect.x + 10, rect.y + 61);

    ctx.fillStyle = '#e2e8f0';
    ctx.fillText('Swim: 24/7 Ram', rect.x + 10, rect.y + 78);
    ctx.restore();
  }

  /** Razor-narrow (~5°) surgical cyan 3D volumetric laser-beam echolocation cone for the Arctic Narwhal. */
  private _drawNarwhalLaserCone(
    ctx: CanvasRenderingContext2D,
    whale: HeroState,
    x: number,
    y: number,
    isBuzz: boolean,
    time: number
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

    drawVolumetricSonarCone(ctx, 78 * scale, -6 * scale, coneLen, halfSpread, time, intensity, isBuzz, this.xrayAlpha);
    ctx.restore();
  }

  /** Forward 3D volumetric echolocation sonar cone for Cuvier's Beaked Whale (active strictly below ~475 m). */
  private _drawBeakedSonarCone(
    ctx: CanvasRenderingContext2D,
    whale: HeroState,
    x: number,
    y: number,
    isBuzz: boolean,
    time: number
  ): void {
    const intensity = Math.min(1, whale.sonarFlash) * (isBuzz ? 0.24 : 0.16);
    if (intensity <= 0.005) return;

    const scale = whale.scale || 1;
    const coneLen = (isBuzz ? 290 : 360) * scale;
    const halfSpread = isBuzz ? 0.22 : 0.28;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(whale.angle);
    if (whale.facing < 0) ctx.scale(-1, 1);
    if (whale.upsideDown) ctx.scale(1, -1);

    drawVolumetricSonarCone(ctx, 96 * scale, -5 * scale, coneLen, halfSpread, time, intensity, isBuzz, this.xrayAlpha);
    ctx.restore();
  }

  /** Renders back/front depth-layered shimmering micro-bubble ribbons trailing the Emperor Penguin during 2× turbo boost. */
  private _drawPenguinMicroBubbleRibbons(
    ctx: CanvasRenderingContext2D,
    px: number,
    py: number,
    angle: number,
    intensity: number,
    time: number
  ): void {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    ctx.save();
    // Back layer (smaller, dimmer bubbles) then front layer (crisp bubbles with specular glints)
    for (const layer of ['back', 'front'] as const) {
      for (let i = 0; i < 48; i++) {
        const isFront = i % 3 !== 0;
        if ((layer === 'front') !== isFront) continue;
        const prog = ((i / 48) + time * 1.15) % 1;
        const lane = i % 2 === 0 ? -1 : 1;
        const spread = (((i * 37) % 15) - 7) * (0.4 + prog * 0.9);
        const backDist = 36 + prog * 230;
        const lat = lane * (6 + prog * 15) + spread;
        const bx = px - cos * backDist - sin * lat;
        const by = py - sin * backDist + cos * lat;
        const layerScale = isFront ? 1.05 : 0.72;
        const layerAlpha = isFront ? 0.85 : 0.44;
        const r = (1.2 + (i % 3) * 0.55) * (0.65 + prog * 0.7) * layerScale;
        const alpha = (1 - prog) * layerAlpha * intensity;
        ctx.fillStyle = isFront
          ? `rgba(224, 245, 255, ${alpha.toFixed(2)})`
          : `rgba(148, 212, 242, ${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(bx, by, r, 0, Math.PI * 2);
        ctx.fill();
        if (isFront && i % 4 === 1 && r > 1.3) {
          ctx.fillStyle = `rgba(255, 255, 255, ${(alpha * 0.75).toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(bx - r * 0.3, by - r * 0.3, r * 0.34, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.restore();
  }

  /** Renders the Tier B 2.5D spotted Leopard Seal patrolling beneath fast ice or lunging during Emperor Penguin ascent. */
  private _drawPenguinLeopardSeal(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    angle: number,
    jawOpen: number,
    time: number
  ): void {
    const kick = Math.sin(time * 7.5) * 8;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    if (Math.cos(angle) < 0) {
      ctx.scale(1, -1);
    }

    // Far darkened pectoral flipper behind torso
    ctx.fillStyle = '#152030';
    ctx.beginPath();
    ctx.moveTo(22, 7);
    ctx.lineTo(1, 24 + kick * 0.35);
    ctx.lineTo(-8, 9);
    ctx.closePath();
    ctx.fill();

    // Shaded hind flippers
    const tailGrad = ctx.createLinearGradient(-94, -14, -66, 14);
    tailGrad.addColorStop(0, '#1e293b');
    tailGrad.addColorStop(0.5, '#475569');
    tailGrad.addColorStop(1, '#1e293b');
    ctx.fillStyle = tailGrad;
    ctx.beginPath();
    ctx.moveTo(-68, 0);
    ctx.lineTo(-94, -12 + kick * 0.5);
    ctx.lineTo(-86, 0);
    ctx.lineTo(-94, 12 + kick * 0.5);
    ctx.closePath();
    ctx.fill();

    // Cylindrical countershaded torso
    const bodyGrad = ctx.createLinearGradient(0, -21, 0, 21);
    bodyGrad.addColorStop(0, '#273549');
    bodyGrad.addColorStop(0.36, '#52647a');
    bodyGrad.addColorStop(0.68, '#cbd5e1');
    bodyGrad.addColorStop(1, '#7a8a9c');
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, 74, 20, 0, 0, Math.PI * 2);
    ctx.fill();

    // Dorsal sunlit rim light
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.38)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(0, -1, 68, 18.5, 0, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();

    // Body-wrapping leopard spots
    for (const [sx, sy, sr, sa] of [
      [-42, 0, 3.0, 0.54],
      [-28, 4, 2.7, 0.48],
      [-12, 6, 2.5, 0.52],
      [6, 1, 3.2, 0.58],
      [24, 6, 2.4, 0.46],
      [38, 1, 2.9, 0.56],
      [16, -6, 2.2, 0.42],
    ] as const) {
      ctx.fillStyle = `rgba(15, 23, 42, ${sa})`;
      ctx.beginPath();
      ctx.ellipse(sx, sy, sr * 1.15, sr * 0.85, -0.1, 0, Math.PI * 2);
      ctx.fill();
    }

    // Sculpted reptilian head
    const headGrad = ctx.createRadialGradient(66, -6, 2, 70, -2, 22);
    headGrad.addColorStop(0, '#5a6d82');
    headGrad.addColorStop(0.6, '#334155');
    headGrad.addColorStop(1, '#1e293b');
    ctx.fillStyle = headGrad;
    ctx.beginPath();
    ctx.ellipse(70, -2, 22, 12, 0.08, 0, Math.PI * 2);
    ctx.fill();

    if (jawOpen > 0.05) {
      ctx.fillStyle = '#7f1d1d';
      ctx.beginPath();
      ctx.moveTo(72, 1);
      ctx.lineTo(92, -4 * jawOpen);
      ctx.lineTo(90, 9 * jawOpen);
      ctx.closePath();
      ctx.fill();
      // Sharp leopard seal canines
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.moveTo(82, 0.5 - jawOpen * 1.2);
      ctx.lineTo(84.5, 3.2);
      ctx.lineTo(86.5, 0.5 - jawOpen * 1.2);
      ctx.closePath();
      ctx.fill();
    }

    // Eye + specular dot
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(78, -5.5, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(78.9, -6.3, 0.9, 0, Math.PI * 2);
    ctx.fill();

    // Near lit pectoral flipper with rim
    const finGrad = ctx.createLinearGradient(14, 5, -6, 26);
    finGrad.addColorStop(0, '#3e4f63');
    finGrad.addColorStop(1, '#1e293b');
    ctx.fillStyle = finGrad;
    ctx.beginPath();
    ctx.moveTo(22, 5);
    ctx.lineTo(-3, 25 + kick * 0.4);
    ctx.lineTo(-10, 7);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.4)';
    ctx.lineWidth = 1.1;
    ctx.stroke();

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

  /** Renders the 2.5D undulating refractive "glass lens" optical shimmer across the 200–260 m thermocline/halocline. */
  private _drawThermoclineBand(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    cameraX: number,
    cameraDepth: number,
    pxPerMeter: number,
    time: number
  ): void {
    const topY = this.depthToY(THERMOCLINE_CENTER_DEPTH_M - THERMOCLINE_HALF_BAND_M, cameraDepth, pxPerMeter);
    const botY = this.depthToY(THERMOCLINE_CENTER_DEPTH_M + THERMOCLINE_HALF_BAND_M, cameraDepth, pxPerMeter);
    if (botY < -20 || topY > height + 20) return;

    const midY = (topY + botY) * 0.5;
    const bandH = Math.max(24, botY - topY);
    const xrayFade = Math.max(0.25, 1 - 0.65 * this.xrayAlpha);

    ctx.save();
    ctx.globalAlpha *= xrayFade;
    const qBandH = Math.max(24, Math.round(bandH / 8) * 8);
    ctx.translate(0, topY);
    const grad = this._getCachedGradient(`thermocline_band_${qBandH}`, () => {
      const g = ctx.createLinearGradient(0, 0, 0, qBandH);
      g.addColorStop(0, 'rgba(56, 232, 255, 0)');
      g.addColorStop(0.45, 'rgba(92, 225, 255, 0.11)');
      g.addColorStop(0.55, 'rgba(129, 140, 248, 0.12)');
      g.addColorStop(1, 'rgba(129, 140, 248, 0)');
      return g;
    });
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, bandH);
    ctx.translate(0, -topY);

    // Subtle schlieren-like undulating glass-lens caustic ribbons & prismatic top/bottom edges
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const lensSpan = width + 240;
    const lensCount = width <= 640 ? 5 : 8;
    for (let i = 0; i < lensCount; i++) {
      const lx =
        ((((i * 195 + time * 16 - cameraX * 0.62) % lensSpan) + lensSpan) % lensSpan) - 120;
      const ly = midY + Math.sin(time * 1.15 + i * 1.7) * (bandH * 0.18);
      const lw = 56 + (i % 3) * 28;
      const lh = 4.2 + (i % 2) * 2.2;
      const pulse = 0.08 + 0.08 * Math.sin(time * 2.2 + i * 1.3);
      ctx.fillStyle = `rgba(165, 243, 252, ${pulse.toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(lx, ly, lw, lh, Math.sin(time * 0.8 + i) * 0.03, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(165, 180, 252, ${(pulse * 0.72).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(lx + 8, ly + 3.2, lw * 0.82, lh * 0.75, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 3 parallaxed density-shear filaments with faint cyan/indigo chromatic highlights
    const shearPlanes: ReadonlyArray<{ dy: number; parallax: number; stroke: string; lw: number }> = [
      { dy: -bandH * 0.18, parallax: 0.4, stroke: 'rgba(125, 211, 252, 0.22)', lw: 1.1 },
      { dy: 0, parallax: 0.7, stroke: 'rgba(186, 246, 255, 0.26)', lw: 1.35 },
      { dy: bandH * 0.18, parallax: 1.0, stroke: 'rgba(165, 180, 252, 0.20)', lw: 1.15 },
    ];
    for (let layer = 0; layer < shearPlanes.length; layer++) {
      const sp = shearPlanes[layer]!;
      const yBase = midY + sp.dy;
      ctx.strokeStyle = sp.stroke;
      ctx.lineWidth = sp.lw;
      ctx.beginPath();
      const step = 32;
      for (let x = 0; x <= width + step; x += step) {
        const wave =
          Math.sin((x + cameraX * sp.parallax) * 0.011 + time * 1.1 + layer * 2.1) * 4.5 +
          Math.cos((x + cameraX * (sp.parallax * 0.55)) * 0.023 - time * 0.7) * 2.0;
        if (x === 0) ctx.moveTo(x, yBase + wave);
        else ctx.lineTo(x, yBase + wave);
      }
      ctx.stroke();
    }

    ctx.font = '600 10.5px "Space Grotesk", system-ui, sans-serif';
    ctx.fillStyle = 'rgba(165, 232, 255, 0.52)';
    ctx.textAlign = 'right';
    ctx.fillText('Thermocline / Halocline • -1.3°C → +0.7°C', width - 24, midY - 10);
    ctx.restore();
  }

  /** Renders expanding 2.5D foreshortened echolocation wavefront ellipses and golden Sperm Whale coda dialect rings. */
  private _drawSonarWaves(
    ctx: CanvasRenderingContext2D,
    sonarWaves: readonly SonarWave[],
    cameraX: number,
    cameraDepth: number,
    pxPerMeter: number
  ): void {
    const thermY = this.depthToY(THERMOCLINE_CENTER_DEPTH_M, cameraDepth, pxPerMeter);
    ctx.save();
    for (const w of sonarWaves) {
      const wx = w.x - cameraX;
      const wy = this.depthToY(w.depth, cameraDepth, pxPerMeter);
      const alpha = Math.max(0, 1 - w.radius / w.maxRadius);
      const span = w.isCoda ? 0.62 : 0.52;
      const { rx, ry } = computeSonarRingRadii(w.radius, span);
      const cx = wx + Math.cos(w.angle) * w.radius;
      const cy = wy + Math.sin(w.angle) * w.radius;

      if (w.isCoda) {
        ctx.strokeStyle = `rgba(251, 191, 36, ${alpha * 0.28})`;
        ctx.lineWidth = 8.5;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, w.angle, -Math.PI * 0.54, Math.PI * 0.54);
        ctx.stroke();
      }

      // Bright front arc of the 3D foreshortened acoustic wavefront
      ctx.strokeStyle = w.isCoda
        ? `rgba(251, 191, 36, ${alpha * 0.88})`
        : w.isBuzz
          ? `rgba(255, 209, 102, ${alpha * 0.85})`
          : `rgba(56, 232, 255, ${alpha * 0.72})`;
      ctx.lineWidth = w.isCoda ? 3.5 : w.isBuzz ? 2.8 : 2.3;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, w.angle, -Math.PI * 0.54, Math.PI * 0.54);
      ctx.stroke();

      // Subtle back arc for volumetric 3D beam cylinder depth
      ctx.strokeStyle = w.isCoda
        ? `rgba(251, 191, 36, ${alpha * 0.22})`
        : w.isBuzz
          ? `rgba(255, 209, 102, ${alpha * 0.22})`
          : `rgba(56, 189, 248, ${alpha * 0.22})`;
      ctx.lineWidth = Math.max(0.9, (w.isCoda ? 2.2 : 1.4) * (1 - w.radius / (w.maxRadius * 1.6)));
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, w.angle, Math.PI * 0.54, Math.PI * 1.46);
      ctx.stroke();

      // Subtle Snell's-Law acoustic refraction shimmer where sonar crosses the 230 m thermocline
      if (!w.isCoda && Math.abs(wy - thermY) < w.radius) {
        const refractDir = wy < thermY ? 1 : -1;
        const bend = refractDir * 0.11;
        ctx.strokeStyle = `rgba(165, 180, 252, ${alpha * 0.42})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(
          cx,
          cy + refractDir * 4,
          rx * 1.03,
          ry * 1.03,
          w.angle + bend,
          -Math.PI * 0.44,
          Math.PI * 0.44
        );
        ctx.stroke();
      }

      if (w.isCoda && w.radius > 10) {
        ctx.strokeStyle = `rgba(254, 243, 199, ${alpha * 0.94})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(cx, cy, Math.max(1, rx - 1.5), Math.max(2, ry - 2), w.angle, -Math.PI * 0.44, Math.PI * 0.44);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // ==================== EFFECTS, SEAFLOOR & RARE EPISODES ====================

  /** Renders refractive 3D bubbles, volumetric blowhole mist plumes, splashes, silt clouds, and bioluminescent sparkles. */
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
      if (p.boyleSurfaceRadius !== undefined || p.gravity < 0) {
        const wobbleX = computeBoyleBubbleWobblePx(p.r, p.maxLife - p.life, p.x * 0.17 + p.r * 2.3);
        const bx = px + wobbleX;
        const isLarge = p.r > 2.8;
        const rx = isLarge ? p.r * 1.14 : p.r;
        const ry = isLarge ? p.r * 0.88 : p.r;
        ctx.globalAlpha = effectiveAlpha;
        ctx.fillStyle = 'rgba(186, 242, 255, 0.20)';
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        ctx.ellipse(bx, py, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        if (p.r >= 1.8) {
          // Curved refractive specular crescent on upper-left bubble wall
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
          ctx.lineWidth = Math.max(0.85, p.r * 0.22);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.ellipse(bx, py, rx * 0.68, ry * 0.68, 0, Math.PI * 1.12, Math.PI * 1.56);
          ctx.stroke();
          // Subtle soft bottom refraction bounce
          ctx.strokeStyle = 'rgba(165, 243, 252, 0.45)';
          ctx.lineWidth = 0.7;
          ctx.beginPath();
          ctx.ellipse(bx, py, rx * 0.72, ry * 0.72, 0, Math.PI * 0.18, Math.PI * 0.48);
          ctx.stroke();
        }
        continue;
      }
      if (!p.glow && p.gravity > 0 && p.r >= 3.5) {
        // Volumetric blowhole mist & surface splash puffs (soft expanding vapor sprites)
        const expand = 1 + (1 - alpha) * 0.85;
        const [r, g, b] = this._parseColorRgb(p.color);
        const puffR = p.r * expand;
        this._drawGlowSprite(ctx, px, py, puffR * 1.65, puffR * 1.35, `mist_${p.color}`, r, g, b, effectiveAlpha * 0.52);
        ctx.globalAlpha = effectiveAlpha * 0.36;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(px, py, puffR * 0.52, 0, Math.PI * 2);
        ctx.fill();
        continue;
      }
      ctx.globalAlpha = effectiveAlpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(px, py, p.r, 0, Math.PI * 2);
      ctx.fill();
      if (p.glow && p.r >= 1.5) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
        ctx.beginPath();
        ctx.arc(px - p.r * 0.28, py - p.r * 0.28, p.r * 0.32, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  /** Renders subtle Tier C hazy distant Pacific Bluefin Tuna schoolmates cruising in the background depth plane. */
  private _drawBluefinSchoolmates(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    cameraX: number,
    cameraDepth: number,
    pxPerMeter: number,
    heroDepth: number,
    time: number
  ): void {
    const fade = Math.max(0.05, 1 - 0.85 * this.xrayAlpha);
    const school: ReadonlyArray<readonly [number, number, number, number]> = [
      [-160, -18, 0.42, 0.0],
      [-70, -34, 0.36, 1.4],
      [95, -26, 0.45, 2.6],
      [185, 22, 0.38, 3.8],
      [-115, 28, 0.40, 5.1],
    ];
    const span = width + 360;
    ctx.save();
    for (let i = 0; i < school.length; i++) {
      const [baseOffsetX, depthOff, sc, phaseOff] = school[i]!;
      const sy = this.depthToY(Math.max(4, heroDepth + depthOff), cameraDepth, pxPerMeter);
      if (sy < 12 || sy > height - 20) continue;
      const sx =
        ((((width * 0.5 + baseOffsetX - cameraX * 0.38 + time * (18 + i * 2.5)) % span) + span) % span) - 180;
      const tail = Math.sin(time * 5.2 + phaseOff) * 5;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.scale(sc, sc);
      ctx.globalAlpha = 0.26 * fade;
      ctx.fillStyle = '#5f8cb8';
      ctx.beginPath();
      ctx.moveTo(-78, -2 + tail * 0.6);
      ctx.lineTo(-96, -20 + tail);
      ctx.quadraticCurveTo(-84, -2 + tail * 0.4, -96, 20 + tail);
      ctx.lineTo(-78, 3 + tail * 0.6);
      ctx.bezierCurveTo(-40, 15, 12, 18, 66, 2);
      ctx.quadraticCurveTo(34, -18, -78, -2 + tail * 0.6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  /** Renders B2 #1: brief golden-cyan 3D contour echo-return shimmer on prey when a toothed-whale sonar pulse strikes it. */
  private _drawPreyAcousticEcho(
    ctx: CanvasRenderingContext2D,
    px: number,
    py: number,
    preySize: number,
    echoIntensity: number,
    time: number
  ): void {
    const r = Math.max(24, 38 * preySize);
    const pulse = 0.88 + 0.12 * Math.sin(time * 12);
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    this._drawGlowSprite(ctx, px, py, r * 1.45, r * 1.05, 'echo_shimmer', 103, 232, 249, echoIntensity * 0.42);
    ctx.strokeStyle = `rgba(254, 224, 130, ${(echoIntensity * 0.72 * pulse).toFixed(3)})`;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(px, py, r * 1.08, r * 0.66, 0, -Math.PI * 0.78, Math.PI * 0.78);
    ctx.stroke();
    ctx.strokeStyle = `rgba(56, 232, 255, ${(echoIntensity * 0.56 * pulse).toFixed(3)})`;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.ellipse(px, py, r * 1.24, r * 0.78, 0, Math.PI * 0.55, Math.PI * 1.45);
    ctx.stroke();
    ctx.restore();
  }

  /** Draws floating educational callout text labels anchored in world space that drift upward and fade. */
  private _resolveSpotlightScreenPos(
    state: SimulationState,
    spotlight: PhenomenonSpotlight,
    diverX: number,
    diverY: number
  ): { x: number; y: number; visibilityAlpha: number } {
    return resolveSpotlightScreenPos(
      state,
      spotlight,
      diverX,
      diverY,
      this.width,
      this.height,
      this._smoothedTurnRateRad
    );
  }

  private _drawPhenomenonSpotlight(
    ctx: CanvasRenderingContext2D,
    state: SimulationState,
    diverX: number,
    diverY: number,
    zoomT: number,
    time: number
  ): void {
    this._lastSpotlightRect = null;
    const sp = state.activeSpotlight;
    if (
      !sp ||
      (state.episode !== null && sp.storyMode !== 'chapter_sync') ||
      this.cinemaMode ||
      zoomT > 0.35
    ) {
      return;
    }

    const env = computeSpotlightEnvelope(sp.elapsedSec, sp.durationSec);
    if (env.opacity <= 0.01) return;

    const pos = this._resolveSpotlightScreenPos(state, sp, diverX, diverY);
    const alpha = env.opacity * pos.visibilityAlpha;
    if (alpha <= 0.01) return;

    const { width, height } = this;
    const [cr, cg, cb] = this._parseColorRgb(sp.accent);
    const viewportScale = width < 640 ? 0.76 : 1;
    const breathe = this.prefersReducedMotion ? 1 : 1 + Math.sin(time * 3.2) * 0.025;
    const radius = Math.max(36, sp.radiusPx * viewportScale * env.scale * breathe);

    ctx.save();
    ctx.globalAlpha = alpha;

    // 1. Soft outer bloom via cached glow sprite
    this._drawGlowSprite(
      ctx,
      pos.x,
      pos.y,
      radius * 1.48,
      radius * 1.48,
      `spotlight_${sp.accent}`,
      cr,
      cg,
      cb,
      0.26 * alpha
    );

    // 2. Crisp "magnifying lens" radial tint (~8-10% center thickening toward the rim)
    const qRadius = Math.max(36, Math.round(radius / 4) * 4);
    ctx.save();
    ctx.translate(pos.x, pos.y);
    const lensGrad = this._getCachedGradient(`spotlight_lens_${sp.accent}_${qRadius}`, () => {
      const g = ctx.createRadialGradient(0, 0, qRadius * 0.08, 0, 0, qRadius);
      g.addColorStop(0, `rgba(${cr}, ${cg}, ${cb}, 0.08)`);
      g.addColorStop(0.68, `rgba(${cr}, ${cg}, ${cb}, 0.11)`);
      g.addColorStop(1, `rgba(${cr}, ${cg}, ${cb}, 0.21)`);
      return g;
    });
    ctx.fillStyle = lensGrad;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 3. Slowly rotating dashed outer focus ring
    ctx.save();
    ctx.translate(pos.x, pos.y);
    if (!this.prefersReducedMotion) {
      ctx.rotate(time * 0.45);
    }
    ctx.strokeStyle = `rgba(${cr}, ${cg}, ${cb}, 0.88)`;
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // 4. Crisp thin inner accent ring
    ctx.strokeStyle = `rgba(${cr}, ${cg}, ${cb}, 0.45)`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, radius * 0.88, 0, Math.PI * 2);
    ctx.stroke();

    // 5. Auto-flipped 45-deg leader line + frosted-glass corner badge clamped clear of HUD & Story Dock
    ctx.font = '700 11.5px "Outfit", system-ui, sans-serif';
    const textW = ctx.measureText(sp.badgeText).width;
    const badgeW = textW + 20;
    const badgeH = 24;
    const spotlightExclusions = [
      ...getEpisodeCanvasExclusions(state.episode, width, height),
      ...(!state.episode && state.diver === 'bluefin_tuna' ? [bluefinEngineCardRect(width, height, this._hudLayout)] : []),
      ...this._placedXrayPillRects,
    ];
    const placed = placeSpotlightBadge({
      anchorX: pos.x,
      anchorY: pos.y,
      radius,
      badgeW,
      badgeH,
      viewportWidth: width,
      viewportHeight: height,
      hud: this._hudLayout,
      exclusions: spotlightExclusions,
    });
    const { startX, startY, elbowX, badgeCx, badgeCy, badgeEdgeX } = placed;
    this._lastSpotlightRect = placed.rect;

    ctx.strokeStyle = `rgba(${cr}, ${cg}, ${cb}, 0.85)`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(elbowX, badgeCy);
    ctx.lineTo(badgeEdgeX, badgeCy);
    ctx.stroke();

    ctx.fillStyle = `rgb(${cr}, ${cg}, ${cb})`;
    ctx.beginPath();
    ctx.arc(startX, startY, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(4, 15, 34, 0.88)';
    ctx.strokeStyle = `rgba(${cr}, ${cg}, ${cb}, 0.85)`;
    ctx.lineWidth = 1.25;
    this._roundRect(ctx, badgeCx - badgeW * 0.5, badgeCy - badgeH * 0.5, badgeW, badgeH, 12);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f8fbff';
    ctx.fillText(sp.badgeText, badgeCx, badgeCy + 0.5);

    ctx.restore();
  }

  private _drawPopups(
    ctx: CanvasRenderingContext2D,
    popups: readonly PopupCallout[],
    cameraX: number,
    cameraDepth: number,
    pxPerMeter: number,
    avoidRectOrList?: HudRect | readonly HudRect[]
  ): void {
    const avoidRects: readonly HudRect[] = !avoidRectOrList
      ? []
      : Array.isArray(avoidRectOrList)
        ? avoidRectOrList
        : [avoidRectOrList];
    ctx.save();
    ctx.font = '700 13px Fredoka, sans-serif';
    ctx.textAlign = 'center';
    const layoutInputs = popups.map((pop) => {
      const textWidth = ctx.measureText(pop.text).width;
      return {
        rawX: pop.x - cameraX,
        rawY: this.depthToY(pop.depth, cameraDepth, pxPerMeter),
        boxW: textWidth + 20,
        boxH: 26,
      };
    });
    const placedPopups = placePopupCallouts(layoutInputs, this.width, this.height, {
      hud: this._hudLayout,
      exclusions: [
        ...avoidRects,
        ...(this._lastSpotlightRect ? [this._lastSpotlightRect] : []),
        ...this._placedXrayPillRects,
      ],
    });
    for (let i = 0; i < popups.length; i++) {
      const pop = popups[i]!;
      const placed = placedPopups[i];
      if (!placed) continue;
      const alpha = Math.min(1, pop.life / 0.6);
      ctx.globalAlpha = Math.max(0, alpha);

      const { cx: px, cy: py, w: boxW, h: boxH } = placed;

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

    // ---- LAYER 1: Far Background Canyon Ridge (0.55x parallax, atmospheric depth haze) ----
    const farCameraX = cameraX * 0.55;
    ctx.beginPath();
    ctx.moveTo(0, height);
    for (let sx = 0; sx <= width + 32; sx += 32) {
      const fx = farCameraX + sx;
      const farWave =
        Math.sin(fx * 0.0042 + 1.1) * 18 +
        Math.cos(fx * 0.0095 - 0.6) * 9;
      const fy = floorYAt(cameraX + sx) - 24 + farWave;
      ctx.lineTo(sx, fy);
    }
    ctx.lineTo(width, height);
    ctx.closePath();
    ctx.fillStyle = isHydrothermal ? 'rgba(20, 15, 26, 0.72)' : 'rgba(13, 24, 44, 0.72)';
    ctx.fill();

    // Soft hazy rim on the far ridge
    ctx.strokeStyle = isHydrothermal ? 'rgba(249, 115, 22, 0.12)' : 'rgba(125, 185, 232, 0.14)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let sx = 0; sx <= width + 32; sx += 32) {
      const fx = farCameraX + sx;
      const farWave = Math.sin(fx * 0.0042 + 1.1) * 18 + Math.cos(fx * 0.0095 - 0.6) * 9;
      const fy = floorYAt(cameraX + sx) - 24 + farWave;
      if (sx === 0) ctx.moveTo(sx, fy);
      else ctx.lineTo(sx, fy);
    }
    ctx.stroke();

    // ---- LAYER 2: Main Hero Seabed (1.0x parallax; exact physics contour untouched) ----
    const traceMainFloor = (offsetY = 0): void => {
      ctx.beginPath();
      ctx.moveTo(0, height);
      for (let sx = 0; sx <= width + 24; sx += 24) {
        const worldX = cameraX + sx;
        const ridge = computeSeafloorRidgeOffsetPx(worldX);
        ctx.lineTo(sx, floorYAt(worldX) + ridge + offsetY);
      }
      ctx.lineTo(width, height);
      ctx.closePath();
    };

    traceMainFloor(0);

    const gradTopY = Math.min(minFloorY, floorY) - 18;
    const gradH = Math.max(140, Math.round((Math.max(gradTopY + 140, height) - gradTopY) / 16) * 16);
    ctx.save();
    ctx.translate(0, gradTopY);
    const bedGrad = this._getCachedGradient(`seafloor_bed_25d_${isHydrothermal ? 'hydro' : 'std'}_${gradH}`, () => {
      const g = ctx.createLinearGradient(0, 0, 0, gradH);
      if (isHydrothermal) {
        g.addColorStop(0, '#261d2c');
        g.addColorStop(0.28, '#16111c');
        g.addColorStop(1, '#060509');
      } else {
        g.addColorStop(0, '#233654');
        g.addColorStop(0.26, '#152238');
        g.addColorStop(0.65, '#0d1626');
        g.addColorStop(1, '#060b14');
      }
      return g;
    });
    ctx.fillStyle = bedGrad;
    ctx.fill();
    ctx.restore();

    // Perspective-foreshortened bathymetric contour ripples & sediment bands receding down the slope
    ctx.save();
    traceMainFloor(0);
    ctx.clip();
    const contourOffsets = [10, 26, 48, 78, 118] as const;
    for (let cIdx = 0; cIdx < contourOffsets.length; cIdx++) {
      const dy = contourOffsets[cIdx]!;
      const alpha = Math.max(0.04, 0.16 - cIdx * 0.025);
      ctx.strokeStyle = isHydrothermal
        ? `rgba(251, 146, 60, ${(alpha * 0.85).toFixed(3)})`
        : `rgba(148, 205, 245, ${alpha.toFixed(3)})`;
      ctx.lineWidth = cIdx < 2 ? 1.2 : 1.0;
      ctx.beginPath();
      for (let sx = 0; sx <= width + 24; sx += 24) {
        const worldX = cameraX + sx;
        const ridge = computeSeafloorRidgeOffsetPx(worldX);
        const ripple = Math.sin(worldX * (0.018 - cIdx * 0.002) + cIdx * 1.9) * (3.2 + cIdx * 1.1);
        const y = floorYAt(worldX) + ridge + dy + ripple;
        if (sx === 0) ctx.moveTo(sx, y);
        else ctx.lineTo(sx, y);
      }
      ctx.stroke();
    }

    // Subtle cross-slope sediment texture ticks (organic micro-contours, never a rigid wireframe)
    const pebbleSpacing = 88;
    const pFirst = Math.floor((cameraX - 40) / pebbleSpacing);
    const pLast = Math.ceil((cameraX + width + 40) / pebbleSpacing);
    for (let p = pFirst; p <= pLast; p++) {
      const h1 = Math.abs(Math.sin(p * 37.13) * 43758.5453) % 1;
      const h2 = Math.abs(Math.sin(p * 91.77) * 43758.5453) % 1;
      const wx = p * pebbleSpacing + (h1 - 0.5) * 46;
      const sx = wx - cameraX;
      const baseSy = floorYAt(wx) + computeSeafloorRidgeOffsetPx(wx);
      const sy = baseSy + 14 + h2 * 72;
      if (sy > height + 10 || sy < -20) continue;

      const rx = 5 + h1 * 10;
      const ry = 2.4 + h2 * 4.2;
      // Soft underside shadow + faceted sunlit/ambient top rim (glacial dropstone)
      ctx.fillStyle = 'rgba(4, 8, 16, 0.45)';
      ctx.beginPath();
      ctx.ellipse(sx + 2, sy + ry * 0.7, rx * 1.1, ry * 0.65, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = isHydrothermal ? '#2a2130' : h1 > 0.5 ? '#263a57' : '#1d2d45';
      ctx.beginPath();
      ctx.ellipse(sx, sy, rx, ry, (h2 - 0.5) * 0.25, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = isHydrothermal ? 'rgba(251, 146, 60, 0.22)' : 'rgba(176, 220, 250, 0.24)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(sx, sy - 0.5, rx * 0.85, ry * 0.72, (h2 - 0.5) * 0.25, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    }
    ctx.restore();

    // Soft benthic nepheloid silt haze & pale rim light along shelf sediment crest
    ctx.strokeStyle = isHydrothermal ? 'rgba(251, 146, 60, 0.30)' : 'rgba(156, 210, 245, 0.30)';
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

    // ---- 2.5D Benthic Garden: Sponges, Sea Pens, Soft Corals, Anemones & Brittle Stars ----
    const spacing = 145;
    const firstTile = Math.floor((cameraX - 80) / spacing);
    const lastTile = Math.ceil((cameraX + width + 80) / spacing);
    for (let tile = firstTile; tile <= lastTile; tile++) {
      const h1 = Math.abs(Math.sin(tile * 41.3 + 1.7) * 43758.5453) % 1;
      const h2 = Math.abs(Math.sin(tile * 83.9 + 5.2) * 43758.5453) % 1;
      const worldX = tile * spacing + (h1 - 0.5) * 64;
      const sx = worldX - cameraX;
      const ridge = computeSeafloorRidgeOffsetPx(worldX);
      // Slight slope offset so organisms sit across the 3D shelf, not on a single flat line
      const slopeY = 4 + h2 * 18;
      const sy = floorYAt(worldX) + ridge + slopeY;
      if (sy < -40 || sy > height + 26) continue;

      const kind = Math.abs(tile) % 5;
      const depthScale = 0.84 + h2 * 0.28; // slightly larger lower/closer on the slope

      // Soft contact shadow grounding each organism to the sediment
      ctx.fillStyle = 'rgba(4, 8, 16, 0.42)';
      ctx.beginPath();
      ctx.ellipse(sx, sy + 1.5, 9 * depthScale, 3 * depthScale, 0, 0, Math.PI * 2);
      ctx.fill();

      if (kind === 0) {
        // 3D Cylindrical Glass Sponge Chimney with glowing osculum rim
        const h = (24 + h1 * 16) * depthScale;
        const w = 6.2 * depthScale;
        const spGrad = ctx.createLinearGradient(sx - w, sy, sx + w, sy);
        spGrad.addColorStop(0, 'rgba(100, 175, 225, 0.22)');
        spGrad.addColorStop(0.42, 'rgba(210, 244, 255, 0.44)');
        spGrad.addColorStop(1, 'rgba(72, 138, 192, 0.20)');
        ctx.fillStyle = spGrad;
        ctx.strokeStyle = 'rgba(148, 224, 255, 0.58)';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(sx - w, sy);
        ctx.quadraticCurveTo(sx - w * 1.4, sy - h * 0.55, sx - w * 0.78, sy - h);
        ctx.lineTo(sx + w * 0.78, sy - h);
        ctx.quadraticCurveTo(sx + w * 1.4, sy - h * 0.55, sx + w, sy);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Top osculum opening
        ctx.fillStyle = 'rgba(15, 35, 58, 0.55)';
        ctx.beginPath();
        ctx.ellipse(sx, sy - h, w * 0.78, 2.3 * depthScale, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (kind === 1) {
        // Swaying Deep-Sea Sea Pen (gentle current motion)
        const sway = Math.sin(time * 1.4 + tile) * 4.5;
        const h = (26 + h1 * 12) * depthScale;
        ctx.strokeStyle = 'rgba(251, 146, 60, 0.78)';
        ctx.lineWidth = 1.8 * depthScale;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.quadraticCurveTo(sx + sway * 0.5, sy - h * 0.5, sx + sway, sy - h);
        ctx.stroke();
        // Delicate lateral polyp plumes
        ctx.strokeStyle = 'rgba(254, 215, 170, 0.62)';
        ctx.lineWidth = 1.2 * depthScale;
        for (let b = 2; b <= 6; b++) {
          const u = b / 7;
          const bx = sx + sway * u * u;
          const by = sy - h * u;
          const span = (1 - Math.abs(u - 0.6) * 1.4) * 7.5 * depthScale;
          ctx.beginPath();
          ctx.moveTo(bx - span, by - 2);
          ctx.lineTo(bx, by);
          ctx.lineTo(bx + span, by - 2);
          ctx.stroke();
        }
      } else if (kind === 2) {
        // Branching Deep-Sea Soft Coral / Gorgonian Fan
        const sway = Math.sin(time * 1.15 + tile * 1.7) * 3.5;
        const h = (22 + h1 * 11) * depthScale;
        ctx.strokeStyle = 'rgba(244, 114, 182, 0.68)';
        ctx.lineWidth = 1.7 * depthScale;
        ctx.lineCap = 'round';
        for (const dir of [-1, 0, 1]) {
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.quadraticCurveTo(
            sx + dir * 6 * depthScale + sway * 0.4,
            sy - h * 0.55,
            sx + dir * 13 * depthScale + sway,
            sy - h * (dir === 0 ? 1.05 : 0.85)
          );
          ctx.stroke();
        }
      } else if (kind === 3) {
        // Sculpted Deep-Sea Anemone (fleshy stalk + pulsing tentacles)
        const pulse = Math.sin(time * 2.1 + tile) * 1.4;
        const r = 6.5 * depthScale;
        ctx.fillStyle = 'rgba(190, 90, 130, 0.65)';
        ctx.beginPath();
        ctx.ellipse(sx, sy - 3 * depthScale, r * 0.85, 4.2 * depthScale, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(253, 186, 204, 0.78)';
        ctx.lineWidth = 1.5 * depthScale;
        for (let a = 0; a < 7; a++) {
          const ang = -Math.PI + (a / 6) * Math.PI;
          ctx.beginPath();
          ctx.moveTo(sx + Math.cos(ang) * r * 0.4, sy - 4 * depthScale);
          ctx.lineTo(sx + Math.cos(ang) * (r * 1.65 + pulse), sy - 5 * depthScale + Math.sin(ang) * (6.5 * depthScale));
          ctx.stroke();
        }
      } else {
        // 5-Armed Brittle Star hugging the sediment slope
        const pulse = Math.sin(time * 1.9 + tile) * 1.1;
        ctx.strokeStyle = 'rgba(253, 164, 175, 0.72)';
        ctx.lineWidth = 1.8 * depthScale;
        ctx.lineCap = 'round';
        for (let a = 0; a < 5; a++) {
          const ang = -Math.PI + (a / 4) * Math.PI;
          const len = (10 + pulse) * depthScale;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.quadraticCurveTo(
            sx + Math.cos(ang) * len * 0.5,
            sy + Math.sin(ang) * len * 0.25 - 1.5,
            sx + Math.cos(ang) * len,
            sy + Math.sin(ang) * len * 0.45
          );
          ctx.stroke();
        }
        ctx.fillStyle = 'rgba(254, 205, 211, 0.82)';
        ctx.beginPath();
        ctx.ellipse(sx, sy, 2.8 * depthScale, 1.8 * depthScale, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // ---- LAYER 3: Foreground Silhouette Shelf Lip (1.22x parallax near bottom edge) ----
    if (minFloorY < height - 55) {
      const fgCameraX = cameraX * 1.22;
      ctx.fillStyle = 'rgba(4, 8, 16, 0.72)';
      ctx.beginPath();
      ctx.moveTo(0, height);
      for (let sx = 0; sx <= width + 32; sx += 32) {
        const fx = fgCameraX + sx;
        const swell = Math.sin(fx * 0.007 + 2.4) * 14 + Math.cos(fx * 0.015) * 6;
        const fy = Math.max(height - 36, floorYAt(cameraX + sx) + 88) + swell;
        ctx.lineTo(sx, fy);
      }
      ctx.lineTo(width, height);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
  }

  /** Renders vertical nose-up Sperm Whale pod companions during a Logging Sleep Dive. */
  private _drawLoggingPodCompanions(
    ctx: CanvasRenderingContext2D,
    hero: HeroState,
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
    const motionScale = this.prefersReducedMotion ? 0 : 1;
    ctx.save();
    for (const o of offsets) {
      const cx = hero.x + o.dx - cameraX;
      const bobPx = Math.sin(time * 0.45 + o.phase) * 3.5 * motionScale;
      const compAngle = o.tilt + Math.sin(time * 0.35 + o.phase) * 0.04 * motionScale;
      const rawCy = heroVisualY + o.dDepth * pxPerMeter + bobPx;
      const cy = computeSubmergedWhaleY(rawCy, surfaceY, compAngle, o.scale, o.clearance);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(compAngle);
      ctx.scale(o.scale, o.scale);
      ctx.globalAlpha = o.alpha * podFade;

      // Companion vertical drift-sleep 2.5D body (nose cleanly underwater, motionless flukes)
      const traceCompanion = (): void => {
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
      };

      // Depth-graded cylindrical shading (farther companions blend more into sunlit teal haze)
      const nearness = Math.min(1, Math.max(0, (o.scale - 0.52) / 0.28));
      const bodyGrad = ctx.createLinearGradient(0, -34, 0, 26);
      bodyGrad.addColorStop(0, nearness > 0.45 ? '#1b3554' : '#134366');
      bodyGrad.addColorStop(0.36, nearness > 0.45 ? '#355c82' : '#1e5b7d');
      bodyGrad.addColorStop(0.76, nearness > 0.45 ? '#1f3b5c' : '#134263');
      bodyGrad.addColorStop(1, '#0d263e');
      ctx.fillStyle = bodyGrad;
      traceCompanion();
      ctx.fill();

      // Subtle sunlit caustics on the two nearer companions
      if (nearness > 0.3) {
        ctx.save();
        traceCompanion();
        ctx.clip();
        drawDorsalCaustics(ctx, time + o.phase, -90, 108, -34, 12, 0.24 * nearness, 2.2);
        ctx.restore();
      }

      // Sunlit crown & dorsal rim highlight (from water surface above nose)
      ctx.strokeStyle = `rgba(186, 240, 255, ${0.26 + nearness * 0.24})`;
      ctx.lineWidth = 1.9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(104, -24);
      ctx.quadraticCurveTo(45, -32, -24, -26);
      ctx.quadraticCurveTo(-68, -22, -96, -12);
      ctx.stroke();

      // Subtle sunlit nose-top sheen
      ctx.strokeStyle = `rgba(210, 248, 255, ${0.22 + nearness * 0.22})`;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(105, -22);
      ctx.quadraticCurveTo(108, 2, 95, 18);
      ctx.stroke();

      // Relaxed pectoral flipper + peacefully closed eye on nearer companions
      if (nearness > 0.25) {
        ctx.fillStyle = nearness > 0.55 ? '#2e5173' : '#1d4b6e';
        ctx.beginPath();
        ctx.moveTo(14, 15);
        ctx.quadraticCurveTo(6, 33, -10, 38);
        ctx.quadraticCurveTo(-12, 23, 2, 13);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = 'rgba(12, 24, 40, 0.72)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(46, 4, 3.6, 0.15, Math.PI - 0.15);
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  /** Touch-only screens can't "move away": the next tap (or Play) resumes there. */
  private _inspectBadgeText(): string {
    return this.touchOnly
      ? 'X-RAY INSPECT • 2× • Tap or Play to Resume'
      : 'X-RAY INSPECT • 2× • Move Away or Play to Resume';
  }

  /** Screen rect of the 2× Inspect badge centred near `anchorX` at `by` (shared by drawing and pill exclusion). */
  private _inspectBadgeRect(
    ctx: CanvasRenderingContext2D,
    anchorX: number,
    by: number,
    width: number,
    obstacles: ReadonlyArray<HudRect>
  ): HudRect {
    ctx.save();
    ctx.font = INSPECT_BADGE_FONT;
    const bw = ctx.measureText(this._inspectBadgeText()).width + 22;
    ctx.restore();
    const bh = 22;
    const bx = computeInspectBadgeX(anchorX, by, bw, bh, width, obstacles);
    return { x: bx - bw * 0.5, y: by - bh * 0.5, w: bw, h: bh };
  }

  /** Draws the `X-RAY INSPECT • 2×` badge near the inspected hero (Hero Divers and episode heroes). */
  private _drawInspectBadge(
    ctx: CanvasRenderingContext2D,
    anchorX: number,
    by: number,
    zoomT: number,
    width: number,
    obstacles: ReadonlyArray<HudRect> = []
  ): void {
    ctx.save();
    ctx.globalAlpha = Math.min(1, (zoomT - 0.25) / 0.55);
    const badgeText = this._inspectBadgeText();
    ctx.font = INSPECT_BADGE_FONT;
    const { x: left, w: bw, h: bh } = this._inspectBadgeRect(ctx, anchorX, by, width, obstacles);
    const bx = left + bw * 0.5;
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

  private _portraitDeps(): PortraitRenderDeps {
    const self = this;
    return {
      creatureRenderCtx: this.creatureRenderCtx,
      diverRenderCtx: this.diverRenderCtx,
      get xrayAlpha(): number {
        return self.xrayAlpha;
      },
      set xrayAlpha(v: number) {
        self.xrayAlpha = v;
      },
      roundRect: (ctx, x, y, w, h, r) => this._roundRect(ctx, x, y, w, h, r),
    };
  }

  /** Renders a crisp procedural thumbnail of the clicked diver, prey, creature, or phenomenon into a mini-canvas. */
  public renderEntityPortrait(
    canvas: HTMLCanvasElement,
    target: PortraitTarget,
    displaySize?: { width: number; height: number }
  ): void {
    renderEntityPortraitImpl(this._portraitDeps(), canvas, target, displaySize);
  }
}
