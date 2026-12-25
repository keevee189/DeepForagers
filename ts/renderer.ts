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
import { HUD_FALLBACK_TOP_INSET, hudFallbackBottomInset, isCompactCanvas, sideCardAlpha, pillHitsRect, usableHudLayout, xrayPillMetrics } from './render/hudLayout.js';
import {
  SceneLabelManager,
  labelEvictionPriority,
  type SceneLabelRequest,
} from './render/sceneLabels.js';
import {
  THERMOCLINE_CENTER_DEPTH_M,
  computeBathymetryBaseDepthAtX,
  computeSpotlightEnvelope,
  depthToScreenY,
} from './data.js';
import type { HeroInspectTransform } from './data.js';
export { depthToScreenY } from './data.js';
import { DIVER_SPECS } from './divers.js';
import { divePhonePanel, drawDivePhonePanel } from './render/divePanels.js';
import { drawPhoneOnlySmallCard, shownCanvasExclusions } from './render/sideCards.js';
import {
  bluefinEngineCardRects,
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
  createBioCloudParticles,
  createDepthSnowField,
  drawBioBloomLayer,
  drawDepthSnowPass,
  drawFarParallaxHorizon,
  drawSeafloorContactShadow,
  type BioCloudParticle,
  type DepthSnowParticle,
} from './render/depth25d.js';
import {
  episodeDrawers,
  ensureEpisodeChunk,
  mantaSpotlightExclusions,
  type EpisodeRenderContext,
} from './render/episodes.js';
import type {
  BathymetryNode,
  CreatureInstance,
  DiverSpecies,
  EpisodeFeatureId,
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
  computeVignetteAlpha,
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
import type { Iceberg, LayerDeps, MarineSnowParticle, SkyBird, Snowflake } from './render/layerDeps.js';
import {
  drawBeakedSonarCone,
  drawBluefinSchoolmates,
  drawBluefinThermalEngineCard,
  drawBluefinThermalEngineCardBody,
  drawLeatherbackHudCallouts,
  drawLoggingPodCompanions,
  drawNarwhalLaserCone,
  drawPenguinLeopardSeal,
  drawPenguinMicroBubbleRibbons,
  drawPreyAcousticEcho,
  drawSonarCone,
} from './render/heroOverlays.js';
import { drawSeafloor } from './render/seafloor.js';
import {
  drawDepthMarkers,
  drawMarineSnow,
  drawSonarWaves,
  drawThermoclineBand,
} from './render/waterColumn.js';
import {
  drawFastIceCeiling,
  drawGodRays,
  drawSkyAndSurface,
  drawSurfaceWaves,
} from './render/surfaceLayers.js';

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
  private readonly _layerDeps: LayerDeps;
  /** Live HUD clearance for X-Ray pills, pushed by the UI layer via `setHudLayout()`. */
  private _hudLayout: HudLayout | null = null;
  private _lastSpotlightRect: HudRect | null = null;
  private _placedXrayPillRects: HudRect[] = [];
  private readonly _sceneLabels = new SceneLabelManager();
  private _pendingSceneLabels: Array<{ req: SceneLabelRequest; alpha: number }> = [];
  private _pendingSceneExclusions: HudRect[] = [];
  private _activeSpeciesKey: string | null = null;
  private _activeSceneCtxKey = '';
  private _activeSceneTimeSec = 0;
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
      enqueueSceneLabel: (req, alpha, exclusions) => {
        self._enqueueSceneLabel(req, alpha, exclusions);
      },
      get speciesKey(): string | null {
        return self._activeSpeciesKey;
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
      enqueueSceneLabel: (req, alpha, exclusions) => {
        self._enqueueSceneLabel(req, alpha, exclusions);
      },
      get speciesKey(): string | null {
        return self._activeSpeciesKey;
      },
      get sceneTimeSec(): number {
        return self._activeSceneTimeSec;
      },
      get sceneCtxKey(): string {
        return self._activeSceneCtxKey;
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
      get reducedMotion(): boolean {
        return self.prefersReducedMotion;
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

    this._layerDeps = this._buildLayerDeps();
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

  /** Resizes the backing canvas to match `#app` dimensions scaled by `devicePixelRatio` (capped at 2). */
  public resize(): void {
    const appRect = this.canvas.parentElement?.getBoundingClientRect();
    const w = appRect && appRect.width > 0 ? Math.round(appRect.width) : window.innerWidth;
    const h = appRect && appRect.height > 0 ? Math.round(appRect.height) : window.innerHeight;
    this.setExplicitSize(w, h, Math.min(window.devicePixelRatio || 1, 2));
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

  /** Runs the shared early-return episode pipeline: episode drawer -> optional particles -> vignette -> spotlight -> popups. */
  private _drawEpisodePipeline(
    state: SimulationState,
    spec: {
      draw: (hoveredFeature: EpisodeFeatureId | null) => void;
      vignetteDepth: number;
      drawParticles?: boolean;
      omitBluefinCard?: boolean;
    }
  ): void {
    const { ctx, width, height } = this;
    const { time, cameraX, cameraDepth, pxPerMeter, particles, popups } = state;
    const hoveredFeature =
      state.hoveredTarget?.kind === 'episode_feature' ? state.hoveredTarget.featureId : null;
    spec.draw(hoveredFeature);
    if (spec.drawParticles) {
      this._drawParticles(ctx, particles, cameraX, cameraDepth, pxPerMeter);
    }
    if (state.episode && !this.cinemaMode) {
      drawPhoneOnlySmallCard(ctx, this.episodeRenderCtx, state.episode, this.xrayAlpha, width, height);
    }
    this._drawAtmosphericVignette(ctx, width, height, spec.vignetteDepth);
    const { x: heroX, y: heroY } = this.getHeroScreenPosition(state);
    this._drawPhenomenonSpotlight(ctx, state, heroX, heroY, this._episodeInspect?.t ?? 0, time);
    this._flushSceneLabels(ctx, state, heroX, heroY, this._episodeInspect?.s ?? 1);
    this._drawPopups(ctx, popups, cameraX, cameraDepth, pxPerMeter, [
      ...(spec.omitBluefinCard !== true && state.diver === 'bluefin_tuna'
        ? bluefinEngineCardRects(width, height, this._hudLayout, state.xrayMode)
        : []),
      ...(this._lastSpotlightRect ? [this._lastSpotlightRect] : []),
    ]);
  }

  /** Dispatches the 15 dedicated early-return episode pipelines; returns false for in-flow episodes. */
  private _renderEarlyReturnEpisode(state: SimulationState): boolean {
    const ep = state.episode;
    if (!ep) return false;
    const { ctx, width, height, episodeRenderCtx: erc, xrayAlpha } = this;
    const { time, cameraX, cameraDepth, pxPerMeter, hoveredTarget } = state;
    const run = (
      draw: (hoveredFeature: EpisodeFeatureId | null) => void,
      vignetteDepth: number,
      opts?: { drawParticles?: boolean; omitBluefinCard?: boolean }
    ): true => {
      this._drawEpisodePipeline(state, { draw, vignetteDepth, ...opts });
      return true;
    };
    switch (ep.kind) {
      case 'orca_wave_wash':
        return run(() => episodeDrawers.drawOrcaWaveWashEpisode?.(ctx, erc, ep, hoveredTarget, cameraX, width, height, time, xrayAlpha, this.cinemaMode), 40, { drawParticles: true });
      case 'cuttlefish_hypnosis':
        return run(() => episodeDrawers.drawCuttlefishHypnosisEpisode?.(ctx, erc, ep, hoveredTarget, cameraX, cameraDepth, pxPerMeter, time, width, height, xrayAlpha), 28);
      case 'mantis_shrimp_strike':
        return run(() => episodeDrawers.drawMantisShrimpStrikeEpisode?.(ctx, erc, ep, hoveredTarget, cameraX, cameraDepth, pxPerMeter, time, width, height, xrayAlpha), 24);
      case 'manta_ricochet':
        return run(() => episodeDrawers.drawMantaRicochetEpisode?.(ctx, erc, ep, hoveredTarget, cameraX, cameraDepth, pxPerMeter, time, width, height, xrayAlpha), 20);
      case 'electric_ray_battery':
        return run((hf) => episodeDrawers.drawElectricRayBatteryEpisode?.(ctx, erc, ep, width, height, time, xrayAlpha, hf), 22);
      case 'hammerhead_breath_hold':
        return run((hf) => episodeDrawers.drawHammerheadBreathHoldEpisode?.(ctx, erc, ep, width, height, time, xrayAlpha, hf), 22);
      case 'larvacean_mucus_palace':
        return run((hf) => episodeDrawers.drawLarvaceanEpisode?.(ctx, erc, ep, width, height, time, xrayAlpha, hf), 22);
      case 'octopus_long_watch':
        return run((hf) => episodeDrawers.drawOctopusLongWatchEpisode?.(ctx, erc, ep, width, height, time, xrayAlpha, hf), 22);
      case 'sailfish_invisible_sword':
        return run((hf) => episodeDrawers.drawSailfishInvisibleSwordEpisode?.(ctx, erc, ep, width, height, time, xrayAlpha, hf), 22);
      case 'humboldt_squid_double_life':
        return run((hf) => episodeDrawers.drawHumboldtSquidEpisode?.(ctx, erc, ep, width, height, time, xrayAlpha, hf), 22);
      case 'coral_spawning':
        return run((hf) => episodeDrawers.drawCoralSpawningEpisode?.(ctx, erc, ep, width, height, time, xrayAlpha, hf), 22);
      case 'dolphin_mud_ring':
        return run((hf) => episodeDrawers.drawDolphinMudRingEpisode?.(ctx, erc, ep, width, height, time, xrayAlpha, hf), 18, { omitBluefinCard: true });
      case 'gannet_plunge_dive':
        return run(() => episodeDrawers.drawGannetPlungeEpisode?.(ctx, erc, ep, hoveredTarget, cameraX, cameraDepth, pxPerMeter, time, width, height, xrayAlpha), 32);
      case 'swordfish_bullet_time':
        return run(() => episodeDrawers.drawSwordfishBulletTimeEpisode?.(ctx, erc, ep, hoveredTarget, cameraX, cameraDepth, pxPerMeter, time, width, height, xrayAlpha), 40);
      case 'iguana_cold_dive':
        return run(() => episodeDrawers.drawIguanaColdDiveEpisode?.(ctx, erc, ep, hoveredTarget, cameraX, cameraDepth, pxPerMeter, time, width, height, xrayAlpha), 40, { drawParticles: true });
      default:
        return false;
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
    this._pendingSceneLabels.length = 0;
    this._pendingSceneExclusions.length = 0;
    this._lastSpotlightRect = null;
    this._activeSpeciesKey = state.episode ? state.episode.kind : state.diver;
    this._activeSceneTimeSec = state.time;
    this._activeSceneCtxKey = state.episode
      ? `ep:${state.episode.kind}:ch${state.episode.chapter}|${width}x${height}|xray:${state.xrayMode ? 1 : 0}`
      : `diver:${state.diver}|${width}x${height}|xray:${state.xrayMode ? 1 : 0}`;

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

    if (state.episode && this._renderEarlyReturnEpisode(state)) {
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
    const depthMarkerExclusions = state.episode
      ? shownCanvasExclusions(state.episode, width, height, sideCardAlpha(this.xrayAlpha, width, height) > 0.02)
      : [];
    this._drawDepthMarkers(ctx, width, height, cameraDepth, pxPerMeter, state.episode ? null : state.diver, depthMarkerExclusions);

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
      episodeDrawers.drawDvmEpisode?.(ctx, this.episodeRenderCtx, state.episode, state.hoveredTarget, cameraX, cameraDepth, pxPerMeter, time, width, height, this.xrayAlpha);
    } else if (state.episode?.kind === 'bubble_net') {
      episodeDrawers.drawBubbleNetEpisode?.(ctx, this.episodeRenderCtx, state.episode, state.hoveredTarget, cameraX, cameraDepth, pxPerMeter, time, width, this.xrayAlpha);
    } else if (state.episode?.kind === 'brine_pool') {
      episodeDrawers.drawBrinePoolEpisode?.(ctx, this.episodeRenderCtx, state.episode, state.hoveredTarget, cameraX, cameraDepth, pxPerMeter, time, width, height, this.xrayAlpha);
    } else if (state.episode?.kind === 'barreleye_thief') {
      episodeDrawers.drawBarreleyeEpisode?.(ctx, this.episodeRenderCtx, state.episode, state.hoveredTarget, cameraX, cameraDepth, pxPerMeter, time, width, height, this.xrayAlpha);
    } else if (state.episode?.kind === 'thresher_whip') {
      episodeDrawers.drawThresherWhipEpisode?.(ctx, this.episodeRenderCtx, state.episode, state.hoveredTarget, time, width, height, this.xrayAlpha);
    } else if (state.episode?.kind === 'blue_whale_gulp') {
      episodeDrawers.drawBlueWhaleGulpEpisode?.(ctx, this.episodeRenderCtx, state.episode, state.hoveredTarget, cameraX, cameraDepth, pxPerMeter, time, width, height, this.xrayAlpha);
    }
    if (state.episode && !this.cinemaMode) {
      drawPhoneOnlySmallCard(ctx, this.episodeRenderCtx, state.episode, this.xrayAlpha, width, height);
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
        this.diverRenderCtx.ascending = state.phase === 'ASCENDING';
        const divePanel = !this.cinemaMode && state.phase !== 'IDLE' ? divePhonePanel(state, width, height) : null;
        this.diverRenderCtx.divePhonePanelRect = divePanel?.rect ?? null;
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
    this._flushSceneLabels(ctx, state, diverX, diverY, this.activeInspectZoom);

    const activeDivePanel = !state.episode && !this.cinemaMode && state.phase !== 'IDLE' ? divePhonePanel(state, width, height) : null;
    if (activeDivePanel && zoomT <= 0.05) {
      drawDivePhonePanel(ctx, this.episodeRenderCtx, state, width, height, (rect) =>
        drawBluefinThermalEngineCardBody(ctx, state, rect)
      );
    }

    // 12. Floating Interaction Callouts
    this._drawPopups(
      ctx,
      popups,
      cameraX,
      cameraDepth,
      pxPerMeter,
      [
        ...(state.diver === 'bluefin_tuna' ? bluefinEngineCardRects(width, height, this._hudLayout, state.xrayMode) : []),
        ...(activeDivePanel ? [activeDivePanel.rect] : []),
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
    drawSkyAndSurface(this._layerDeps, ctx, width, surfaceY, time, isArctic, dvmTwilight, isTemperatePacific, cameraX);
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
    drawSurfaceWaves(this._layerDeps, ctx, width, surfaceY, time, cameraX, isTemperatePelagic);
  }

  /** Sculpted Antarctic/Arctic fast-ice ceiling with 3D underside bevel, fracture planes, and floating platelet ice. */
  private _drawFastIceCeiling(
    ctx: CanvasRenderingContext2D,
    width: number,
    surfaceY: number,
    holeCenterX: number,
    time: number
  ): void {
    drawFastIceCeiling(this._layerDeps, ctx, width, surfaceY, holeCenterX, time);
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
    drawGodRays(this._layerDeps, ctx, width, height, surfaceY, cameraDepth, time, cameraX);
  }

  /** Draws subtle horizontal depth grid lines and meter labels scrolling vertically with `cameraDepth`. */
  private _drawDepthMarkers(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    cameraDepth: number,
    pxPerMeter: number,
    diver: DiverSpecies | null = 'whale',
    exclusions: readonly { x: number; y: number; w: number; h: number }[] = []
  ): void {
    drawDepthMarkers(this._layerDeps, ctx, width, height, cameraDepth, pxPerMeter, diver, exclusions);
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
    drawMarineSnow(this._layerDeps, ctx, width, height, cameraX, cameraDepth, pxPerMeter, surfaceY, time);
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
    drawSonarCone(this._layerDeps, ctx, whale, x, y, isBuzz, time);
  }

  /** Razor-narrow (~5°) surgical cyan laser-beam echolocation cone for the Arctic Narwhal. */
  private _drawLeatherbackHudCallouts(
    ctx: CanvasRenderingContext2D,
    state: SimulationState,
    width: number,
    height: number
  ): void {
    drawLeatherbackHudCallouts(this._layerDeps, ctx, state, width, height);
  }

  /** Tier 4 right-edge Thermal Engine telemetry card for Pacific Bluefin Tuna (matches `bluefinEngineCardRects`). */
  private _drawBluefinThermalEngineCard(
    ctx: CanvasRenderingContext2D,
    state: SimulationState,
    width: number,
    height: number
  ): void {
    drawBluefinThermalEngineCard(this._layerDeps, ctx, state, width, height);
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
    drawNarwhalLaserCone(this._layerDeps, ctx, whale, x, y, isBuzz, time);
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
    drawBeakedSonarCone(this._layerDeps, ctx, whale, x, y, isBuzz, time);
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
    drawPenguinMicroBubbleRibbons(this._layerDeps, ctx, px, py, angle, intensity, time);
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
    drawPenguinLeopardSeal(this._layerDeps, ctx, x, y, angle, jawOpen, time);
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
    drawThermoclineBand(this._layerDeps, ctx, width, height, cameraX, cameraDepth, pxPerMeter, time);
  }

  /** Renders expanding 2.5D foreshortened echolocation wavefront ellipses and golden Sperm Whale coda dialect rings. */
  private _drawSonarWaves(
    ctx: CanvasRenderingContext2D,
    sonarWaves: readonly SonarWave[],
    cameraX: number,
    cameraDepth: number,
    pxPerMeter: number
  ): void {
    drawSonarWaves(this._layerDeps, ctx, sonarWaves, cameraX, cameraDepth, pxPerMeter);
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
    drawBluefinSchoolmates(this._layerDeps, ctx, width, height, cameraX, cameraDepth, pxPerMeter, heroDepth, time);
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
    drawPreyAcousticEcho(this._layerDeps, ctx, px, py, preySize, echoIntensity, time);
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

    // Hold the spotlight's 4 s timer and ring together while all 4 label slots hold labels < 3 s old.
    if (sp.elapsedSec < 0.05 && !this._sceneLabels.canAcceptSpotlight(state.time)) {
      sp.elapsedSec = 0;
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

    if (sp.hideBadgeOnPhones && isCompactCanvas(width, height)) {
      ctx.restore();
      return;
    }

    // 5. Route spotlight badge through the centralized 4-slot SceneLabelManager (`plans/features/text-labels`).
    const metrics = xrayPillMetrics(width, height);
    ctx.font = metrics.font;
    const textW = ctx.measureText(sp.badgeText).width;
    const badgeW = textW + metrics.padX;
    const badgeH = metrics.height;
    const sideCard = sideCardAlpha(state.xrayMode ? 1 : 0, width, height) > 0;
    const activeDivePanel = !state.episode && !this.cinemaMode && state.phase !== 'IDLE' ? divePhonePanel(state, width, height) : null;
    const spotlightExclusions = [
      ...shownCanvasExclusions(state.episode, width, height, sideCard),
      ...(state.episode?.kind === 'manta_ricochet' ? mantaSpotlightExclusions(state.episode, width, height, sideCard) : []),
      ...(!state.episode && state.diver === 'bluefin_tuna' ? bluefinEngineCardRects(width, height, this._hudLayout, state.xrayMode) : []),
      ...(activeDivePanel ? [activeDivePanel.rect] : []),
    ];
    this._enqueueSceneLabel(
      {
        id: `spotlight:${sp.id}`,
        text: sp.badgeText,
        color: sp.accent,
        kind: 'spotlight',
        anchor: { x: pos.x, y: pos.y },
        bw: badgeW,
        bh: badgeH,
        ttlSec: sp.durationSec,
      },
      alpha,
      spotlightExclusions
    );
    ctx.restore();
  }

  private _enqueueSceneLabel(
    req: SceneLabelRequest,
    alpha: number,
    exclusions?: ReadonlyArray<HudRect>
  ): void {
    const priority = labelEvictionPriority(this._activeSpeciesKey, req.kind, req.text, req.priority);
    this._pendingSceneLabels.push({
      req: { ...req, priority },
      alpha,
    });
    if (exclusions && exclusions.length > 0) {
      for (const r of exclusions) {
        this._pendingSceneExclusions.push(r);
      }
    }
  }

  private _flushSceneLabels(
    ctx: CanvasRenderingContext2D,
    state: SimulationState,
    heroX: number,
    heroY: number,
    inspectZoom = 1
  ): void {
    const { width, height } = this;
    const sceneWide =
      state.episode !== null &&
      (state.episode.kind === 'brinicle' ||
        state.episode.kind === 'hydrothermal' ||
        state.episode.kind === 'whalefall' ||
        state.episode.kind === 'brine_pool' ||
        state.episode.kind === 'coral_spawning');
    const focal = sceneWide ? { x: width * 0.5, y: height * 0.45 } : { x: heroX, y: heroY };

    // Deduplicate requests by id (keeping highest priority / latest text).
    const dedup = new Map<string, { req: SceneLabelRequest; alpha: number }>();
    for (const item of this._pendingSceneLabels) {
      const prev = dedup.get(item.req.id);
      if (!prev || (item.req.priority ?? 0) >= (prev.req.priority ?? 0)) {
        dedup.set(item.req.id, item);
      }
    }
    const reqs = [...dedup.values()].map((x) => x.req);
    const alphaById = new Map<string, number>();
    for (const [id, x] of dedup.entries()) alphaById.set(id, x.alpha);

    const placed = this._sceneLabels.update(
      state.time,
      this._activeSceneCtxKey,
      focal,
      reqs,
      width,
      height,
      {
        hud: this._hudLayout,
        exclusions: this._pendingSceneExclusions,
        inspectZoom,
      }
    );
    if (placed.length === 0) return;

    const metrics = xrayPillMetrics(width, height);
    ctx.save();
    ctx.font = metrics.font;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';

    for (const lbl of placed) {
      const baseAlpha = lbl.fadingOut ? 1 : (alphaById.get(lbl.id) ?? 1);
      const drawAlpha = Math.max(0, Math.min(1, lbl.alpha * baseAlpha));
      if (drawAlpha <= 0.01) continue;

      const rect: HudRect = {
        x: lbl.lx - lbl.bw / 2,
        y: lbl.ly - lbl.bh / 2,
        w: lbl.bw,
        h: lbl.bh,
      };
      this._placedXrayPillRects.push(rect);
      if (lbl.kind === 'spotlight' && !lbl.fadingOut) {
        this._lastSpotlightRect = rect;
      }

      ctx.globalAlpha = drawAlpha;
      ctx.strokeStyle = `${lbl.color}99`;
      ctx.lineWidth = lbl.kind === 'spotlight' ? 1.4 : 1.15;
      ctx.setLineDash([3, 3.5]);
      ctx.beginPath();
      ctx.moveTo(lbl.anchor.x, lbl.anchor.y);
      ctx.lineTo(lbl.lx, lbl.ly);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = lbl.color;
      ctx.beginPath();
      ctx.arc(lbl.anchor.x, lbl.anchor.y, lbl.kind === 'spotlight' ? 3 : 2.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = lbl.kind === 'spotlight' ? 'rgba(4, 15, 34, 0.88)' : 'rgba(4, 12, 28, 0.84)';
      ctx.strokeStyle = lbl.color;
      ctx.lineWidth = lbl.kind === 'spotlight' ? 1.25 : 1;
      this._roundRect(ctx, rect.x, rect.y, rect.w, rect.h, metrics.radius);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#f8fbff';
      ctx.fillText(lbl.text, lbl.lx, lbl.ly + metrics.baselineOffset);
    }
    ctx.restore();
  }

  /**
   * Draws unified splash messages (`plans/features/text-labels` §4):
   *   - One message at a time (latest visible), ~1.0 s lifetime, never counted toward the 4 labels.
   *   - Font: Chewy (52 px desktop, 40 px phone), tilted 4° up to the right,
   *     vertical ice-blue gradient `#6fdcee -> #2fb4e6 -> #4a74e0`, dark edge & shadow `#071a33`, no pale edge.
   *   - Placement: tries above the anchor first; if blocked by HUD, a panel, or a label,
   *     tries one calm fallback spot (below the anchor); if still blocked, skips drawing.
   *   - Reduced motion: no bounce or scale pop-in.
   */
  private _drawPopups(
    ctx: CanvasRenderingContext2D,
    allPopups: readonly PopupCallout[],
    cameraX: number,
    cameraDepth: number,
    pxPerMeter: number,
    avoidRectOrList?: HudRect | readonly HudRect[]
  ): void {
    const compact = isCompactCanvas(this.width, this.height);
    const visible = compact ? allPopups.filter((pop) => !pop.hideOnPhones) : allPopups;
    if (visible.length === 0) return;

    const pop = visible[visible.length - 1]!;
    if (pop.life <= 0) return;

    const avoidRects: readonly HudRect[] = !avoidRectOrList
      ? []
      : Array.isArray(avoidRectOrList)
        ? avoidRectOrList
        : [avoidRectOrList];

    const hud = usableHudLayout(this._hudLayout, this.width, this.height);
    const topInset = hud ? hud.topInset : HUD_FALLBACK_TOP_INSET;
    const bottomInset = hud ? hud.bottomInset : hudFallbackBottomInset(this.width, this.height);
    const obstacles: HudRect[] = [
      ...(hud ? hud.obstacles : []),
      ...avoidRects,
      ...(this._lastSpotlightRect ? [this._lastSpotlightRect] : []),
      ...this._placedXrayPillRects,
    ];

    const fontPx = compact ? 40 : 52;
    const pad = 8;
    const minY = topInset + pad + fontPx * 0.6;
    const maxY = this.height - bottomInset - pad - fontPx * 0.6;
    if (maxY < minY) return;

    ctx.save();
    ctx.font = `400 ${fontPx}px Chewy, "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const textW = Math.min(this.width - 24, ctx.measureText(pop.text).width + 14);
    const boxH = fontPx * 1.15;
    const rawX = Math.max(12 + textW * 0.5, Math.min(this.width - 12 - textW * 0.5, pop.x - cameraX));
    const anchorY = this.depthToY(pop.depth, cameraDepth, pxPerMeter);

    // Preferred spot: above the animal; one calm fallback spot: below the animal.
    const candidates = [
      { cx: rawX, cy: anchorY - (compact ? 62 : 84) },
      { cx: rawX, cy: anchorY + (compact ? 62 : 84) },
    ];
    let chosen: { cx: number; cy: number } | null = null;
    for (const c of candidates) {
      if (c.cy < minY || c.cy > maxY) continue;
      if (!obstacles.some((r) => pillHitsRect(c.cx, c.cy, textW, boxH, r, pad))) {
        chosen = c;
        break;
      }
    }
    if (!chosen) {
      ctx.restore();
      return;
    }

    const lifeFrac = Math.max(0, Math.min(1, pop.life / 1.0));
    const fadeOut = Math.min(1, lifeFrac / 0.25);
    const ageFrac = 1 - lifeFrac;
    const scale = this.prefersReducedMotion ? 1 : ageFrac < 0.14 ? 0.88 + (ageFrac / 0.14) * 0.18 : ageFrac < 0.24 ? 1.06 - ((ageFrac - 0.14) / 0.1) * 0.06 : 1;

    ctx.translate(chosen.cx, chosen.cy);
    ctx.rotate((-4 * Math.PI) / 180);
    ctx.scale(scale, scale);
    ctx.globalAlpha = Math.max(0, fadeOut);

    const grad = ctx.createLinearGradient(0, -fontPx * 0.5, 0, fontPx * 0.5);
    grad.addColorStop(0, '#6fdcee');
    grad.addColorStop(0.5, '#2fb4e6');
    grad.addColorStop(1, '#4a74e0');

    ctx.shadowColor = 'rgba(7, 26, 51, 0.85)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 5;
    ctx.lineJoin = 'round';
    ctx.miterLimit = 2;
    ctx.strokeStyle = '#071a33';
    ctx.lineWidth = compact ? 7 : 9;
    ctx.strokeText(pop.text, 0, 0);

    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    ctx.fillStyle = grad;
    ctx.fillText(pop.text, 0, 0);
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
    drawSeafloor(this._layerDeps, ctx, width, height, seafloorDepth, cameraX, cameraDepth, pxPerMeter, time, isHydrothermal, bathymetry);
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
    drawLoggingPodCompanions(this._layerDeps, ctx, hero, heroVisualY, surfaceY, cameraX, _cameraDepth, pxPerMeter, time, podFade);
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

  private _buildLayerDeps(): LayerDeps {
    const self = this;
    return {
      get xrayAlpha(): number {
        return self.xrayAlpha;
      },
      get hudLayout(): HudLayout | null {
        return self._hudLayout;
      },
      get prefersReducedMotion(): boolean {
        return self.prefersReducedMotion;
      },
      get birds(): readonly SkyBird[] {
        return self.birds;
      },
      get icebergs(): readonly Iceberg[] {
        return self.icebergs;
      },
      get snowflakes(): readonly Snowflake[] {
        return self.snowflakes;
      },
      get marineSnow(): readonly MarineSnowParticle[] {
        return self.marineSnow;
      },
      get cachedSkyGrad(): CanvasGradient | null {
        return self.cachedSkyGrad;
      },
      set cachedSkyGrad(v: CanvasGradient | null) {
        self.cachedSkyGrad = v;
      },
      get cachedSkyGradKey(): string {
        return self.cachedSkyGradKey;
      },
      set cachedSkyGradKey(v: string) {
        self.cachedSkyGradKey = v;
      },
      get cachedZoneLineGrad(): CanvasGradient | null {
        return self.cachedZoneLineGrad;
      },
      set cachedZoneLineGrad(v: CanvasGradient | null) {
        self.cachedZoneLineGrad = v;
      },
      get cachedZoneLineWidth(): number {
        return self.cachedZoneLineWidth;
      },
      set cachedZoneLineWidth(v: number) {
        self.cachedZoneLineWidth = v;
      },
      depthToY: (d, camD, pxPerM) => self.depthToY(d, camD, pxPerM),
      getCachedGradient: (key, factory) => self._getCachedGradient(key, factory),
      drawGlowSprite: (ctx, x, y, rx, ry, key, r, g, b, alpha) =>
        self._drawGlowSprite(ctx, x, y, rx, ry, key, r, g, b, alpha),
    };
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
