/**
 * @fileoverview Shared live-accessor dependency interface for extracted `OceanRenderer` layer drawers.
 * Type-only module; `OceanRenderer` constructs a single getter-backed `LayerDeps` object in its
 * constructor so every layer reads live renderer state without per-frame allocations.
 */

import type { HudLayout } from './hudLayout.js';

export interface Snowflake {
  x: number;
  y: number;
  r: number;
  speed: number;
  drift: number;
}

export interface MarineSnowParticle {
  x: number;
  y: number;
  r: number;
  alpha: number;
  hue: number;
  glow: boolean;
  phase: number;
  plane: 0 | 1 | 2;
}

export interface Iceberg {
  x: number;
  width: number;
  above: number;
  below: number;
  tint: string;
}

export interface SkyBird {
  x: number;
  y: number;
  speed: number;
  wingPhase: number;
  scale: number;
}

export interface LayerDeps {
  readonly xrayAlpha: number;
  readonly hudLayout: HudLayout | null;
  readonly prefersReducedMotion: boolean;
  readonly birds: readonly SkyBird[];
  readonly icebergs: readonly Iceberg[];
  readonly snowflakes: readonly Snowflake[];
  readonly marineSnow: readonly MarineSnowParticle[];
  cachedSkyGrad: CanvasGradient | null;
  cachedSkyGradKey: string;
  cachedZoneLineGrad: CanvasGradient | null;
  cachedZoneLineWidth: number;
  depthToY: (depthMeters: number, cameraDepth: number, pxPerMeter: number) => number;
  getCachedGradient: (key: string, factory: () => CanvasGradient) => CanvasGradient;
  drawGlowSprite: (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    radiusX: number,
    radiusY: number,
    colorKey: string,
    r: number,
    g: number,
    b: number,
    alpha?: number
  ) => void;
}
