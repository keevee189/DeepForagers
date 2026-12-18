/**
 * @fileoverview Extracted UI controllers for Living Ocean Atlas:
 *   - `HudController`: dirty-checked live telemetry HUD, cached dive-profile polyline, mission card,
 *     chapter progress bar, and 4-step dive phase stepper (avoiding redundant DOM writes at 60 FPS).
 *   - `OverlaysController`: Fact Card, Polar Field Guide (species & adaptation cards), and the
 *     Gemini Sidekick SSE streaming drawer + chunked Web Speech Read Aloud.
 */

export type { FactPopupData } from './sceneText.js';
export * from './controllers/domRefs.js';
export * from './controllers/hud.js';
export * from './controllers/overlays.js';
export * from './controllers/expeditionAtlas.js';
export * from './controllers/hudLayout.js';
