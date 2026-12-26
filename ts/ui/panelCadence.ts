/**
 * Panel number cadence throttle (`plans/features/text-labels` Q8).
 *
 * Limits continuously changing numeric text inside panels (left card, side cards,
 * and mobile dive panels) to at most **2 Hz** (one update every `0.5 s`), while
 * **flushing immediately** on:
 *   - context / chapter / story switches (`ctxKey` change)
 *   - discrete word/status changes (non-numeric shape changed, e.g. `'CRUISE'` -> `'LOCKED'`)
 *   - `PK` peak lock transitions (entering or leaving a peak readout)
 *
 * Panel gauges, bars, and canvas drawings stay smooth at 60 FPS.
 */

export const PANEL_NUMBER_MIN_INTERVAL_SEC = 0.5;

/** Strips numeric runs so two strings match iff their discrete words/units match. */
export function panelTextShape(text: string): string {
  return text.replace(/-?\d[\d,]*(?:\.\d+)?/g, '#');
}

function isPeakText(text: string): boolean {
  return /\bPK\b/.test(text);
}

interface CachedEntry {
  value: string;
  shape: string;
  peak: boolean;
  updatedAtSec: number;
}

export class PanelCadenceThrottle {
  private _ctxKey = '';
  private _entries = new Map<string, CachedEntry>();

  reset(ctxKey = ''): void {
    this._ctxKey = ctxKey;
    this._entries.clear();
  }

  /**
   * Returns the displayed text for `key` at time `nowSec`.
   * Pass `ctxKey` (story/diver + chapter) so chapter switches flush immediately.
   */
  sample(key: string, nextValue: string, nowSec: number, ctxKey = this._ctxKey): string {
    if (ctxKey !== this._ctxKey) {
      this.reset(ctxKey);
    }
    const shape = panelTextShape(nextValue);
    const peak = isPeakText(nextValue);
    const prev = this._entries.get(key);

    if (
      !prev ||
      prev.shape !== shape ||
      prev.peak !== peak ||
      nowSec < prev.updatedAtSec ||
      nowSec - prev.updatedAtSec >= PANEL_NUMBER_MIN_INTERVAL_SEC
    ) {
      this._entries.set(key, { value: nextValue, shape, peak, updatedAtSec: nowSec });
      return nextValue;
    }

    return prev.value;
  }
}

/** Shared singleton for HUD text updates (left card, mobile telemetry bar). */
export const hudPanelCadence = new PanelCadenceThrottle();

/** Shared singleton for canvas side cards & phone dive panels. */
export const canvasPanelCadence = new PanelCadenceThrottle();
