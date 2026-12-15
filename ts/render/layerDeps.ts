/**
 * @fileoverview Shared live-accessor dependency interface for extracted `OceanRenderer` layer drawers.
 * Type-only module; `OceanRenderer` constructs a single getter-backed `LayerDeps` object in its
 * constructor so every layer reads live renderer state without per-frame allocations.
 */

import type { HudLayout } from './hudLayout.js';

export interface LayerDeps {
  readonly xrayAlpha: number;
  readonly hudLayout: HudLayout | null;
  readonly prefersReducedMotion: boolean;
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
