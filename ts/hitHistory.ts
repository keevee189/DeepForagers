/**
 * @fileoverview Pure, DOM-free screen-space click trail buffer for forgiving clicks on
 * fast-moving marine life. Coordinates (`sx`, `sy`, `cx`, `cy`, `radius`) are in CSS viewport
 * pixels so both swimming motion and vertical camera scrolling are captured automatically.
 */

export interface ClickTrailEntry<TPayload> {
  key: string;
  sx: number;
  sy: number;
  radius: number;
  payload: TPayload;
}

export interface ClickTrailHit<TPayload> {
  key: string;
  ageMs: number;
  dist: number;
  payload: TPayload;
}

interface TrailFrame<TPayload> {
  nowMs: number;
  entries: readonly ClickTrailEntry<TPayload>[];
  byKey: ReadonlyMap<string, ClickTrailEntry<TPayload>>;
}

/**
 * Computes shortest Euclidean distance from point (px, py) to segment (ax, ay)-(bx, by).
 */
export function pointToSegmentDistance(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number
): number {
  const abx = bx - ax;
  const aby = by - ay;
  const abLenSq = abx * abx + aby * aby;
  if (abLenSq <= 1e-9) {
    return Math.hypot(px - ax, py - ay);
  }
  const t = Math.max(0, Math.min(1, ((px - ax) * abx + (py - ay) * aby) / abLenSq));
  const closestX = ax + t * abx;
  const closestY = ay + t * aby;
  return Math.hypot(px - closestX, py - closestY);
}

/**
 * Bounded lookback trail buffer (~1 s at ~20 Hz) enabling swept-segment click forgiveness
 * when fast-moving prey or fish dart away or the camera scrolls during human reaction lag.
 */
export class ClickTrailBuffer<TPayload> {
  private readonly maxAgeMs: number;
  private readonly sampleIntervalMs: number;
  private frames: TrailFrame<TPayload>[] = [];
  private lastSampleMs = -Infinity;

  /** Creates a rolling hitbox history buffer retaining snapshots up to `maxAgeMs` at `sampleIntervalMs` cadence. */
  constructor(maxAgeMs = 1000, sampleIntervalMs = 50) {
    this.maxAgeMs = Math.max(0, maxAgeMs);
    this.sampleIntervalMs = Math.max(0, sampleIntervalMs);
  }

  /**
   * Appends a throttled snapshot of visible entity hitboxes (at most once per `sampleIntervalMs`)
   * and prunes frames older than `maxAgeMs`. Resets automatically if clock jumps backward.
   */
  public recordFrame(nowMs: number, entries: readonly ClickTrailEntry<TPayload>[]): void {
    if (!Number.isFinite(nowMs)) return;

    if (nowMs < this.lastSampleMs) {
      this.clear();
    }

    this._prune(nowMs);

    if (this.lastSampleMs > -Infinity && nowMs - this.lastSampleMs < this.sampleIntervalMs) {
      return;
    }

    this.lastSampleMs = nowMs;
    const copied = entries.map((e) => ({ ...e }));
    const byKey = new Map<string, ClickTrailEntry<TPayload>>();
    for (const entry of copied) {
      byKey.set(entry.key, entry);
    }

    this.frames.push({ nowMs, entries: copied, byKey });
  }

  /**
   * Walks recorded frames newest-to-oldest and tests swept point-to-segment overlap against
   * `(cx, cy)`. Returns the most recent matching entity or `null` for empty-water clicks.
   */
  public findRecentHit(cx: number, cy: number, nowMs: number): ClickTrailHit<TPayload> | null {
    if (!Number.isFinite(nowMs) || this.frames.length === 0) return null;

    this._prune(nowMs);
    if (this.frames.length === 0) return null;

    for (let i = this.frames.length - 1; i >= 0; i--) {
      const frame = this.frames[i];
      const prevFrame = i > 0 ? this.frames[i - 1] : null;
      const ageMs = Math.max(0, nowMs - frame.nowMs);

      let bestInFrame: ClickTrailHit<TPayload> | null = null;
      for (const entry of frame.entries) {
        const prevEntry = prevFrame?.byKey.get(entry.key);
        const dist = prevEntry
          ? pointToSegmentDistance(cx, cy, prevEntry.sx, prevEntry.sy, entry.sx, entry.sy)
          : Math.hypot(cx - entry.sx, cy - entry.sy);

        if (dist <= entry.radius) {
          if (!bestInFrame || dist < bestInFrame.dist) {
            bestInFrame = {
              key: entry.key,
              ageMs,
              dist,
              payload: entry.payload,
            };
          }
        }
      }

      if (bestInFrame) {
        return bestInFrame;
      }
    }

    return null;
  }

  /** Empties all buffered frames (called on new trips, diver switches, or episode starts). */
  public clear(): void {
    this.frames = [];
    this.lastSampleMs = -Infinity;
  }

  /** Drops trail frames older than `nowMs - maxAgeMs` from the front of the queue. */
  private _prune(nowMs: number): void {
    const cutoff = nowMs - this.maxAgeMs;
    while (this.frames.length > 0 && this.frames[0].nowMs < cutoff) {
      this.frames.shift();
    }
  }
}
