import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { EPISODE_CATALOG, EPISODE_STORY_CLOCKS, episodeElapsedForStory, episodeStoryTime, type EpisodeStoryClock } from '../ts/episodes.js';
import { clampEpisodeDtForNarration } from '../ts/narrator.js';
import { createEpisodeTripState } from '../ts/simEngine.js';
import type { RareEpisodeId } from '../ts/types.js';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

/** Duration (s) of a PCM WAV file, read from its `fmt ` byte rate and `data` chunk size. */
function wavDurationSec(file: string): number {
  const b = fs.readFileSync(file);
  let byteRate = 0;
  for (let o = 12; o + 8 <= b.length; ) {
    const id = b.toString('ascii', o, o + 4);
    const size = b.readUInt32LE(o + 4);
    if (id === 'fmt ') byteRate = b.readUInt32LE(o + 16);
    if (id === 'data') return byteRate > 0 ? size / byteRate : NaN;
    o += 8 + size + (size % 2);
  }
  return NaN;
}

/**
 * Chapters whose voiceover is known to outlast the animation (the episode holds at the boundary until the
 * narrator finishes). Existing debt only: a new overrun fails the test, and an entry that has been fixed
 * must be removed so the list never goes stale.
 */
const KNOWN_NARRATION_OVERRUNS: ReadonlySet<string> = new Set<string>([]);

/**
 * Universal minimum headroom (s) enforced on EVERY chapter of EVERY episode (rules/standards/episode-pacing-and-continuity-spec.md).
 * Absorbs audio fetch/decode startup latency so animations never stall waiting for voiceover at 1× speed.
 */
const UNIVERSAL_MIN_HEADROOM_SEC = 1.5;

/** Newer & widened episodes enforce the full 3.0 s standard breathing room on every chapter. */
const STRICT_HEADROOM_SEC: Partial<Record<RareEpisodeId, number>> = {
  gannet_plunge_dive: 3.0,
  cuttlefish_hypnosis: 3.0,
  mantis_shrimp_strike: 3.0,
  manta_ricochet: 3.0,
  electric_ray_battery: 3.0,
  hammerhead_breath_hold: 3.0,
  sailfish_invisible_sword: 3.0,
  octopus_long_watch: 3.0,
  larvacean_mucus_palace: 3.0,
  humboldt_squid_double_life: 3.0,
  coral_spawning: 3.0,
  dolphin_mud_ring: 3.0,
};

describe('Episode narration fits its chapter', () => {
  const rows = (Object.keys(EPISODE_CATALOG) as RareEpisodeId[]).flatMap((id) => {
    const ep = createEpisodeTripState(id, 'seal').episode;
    assert.ok(ep, `${id} creates an episode`);
    const bounds = [0, ...EPISODE_CATALOG[id].chapterBoundariesSec, ep.duration];
    const cues = [0, 1, 2, 3].map((c) => ({ cue: `${id}_ch${c}`, c }));
    // Orca's capture ending swaps in an alternate Ch 4 line
    if (id === 'orca_wave_wash') cues.push({ cue: 'orca_wave_wash_ch3_capture', c: 3 });
    return cues.map(({ cue, c }) => {
      const file = path.join(REPO_ROOT, 'audio', 'narration', `${cue}.wav`);
      return { id, cue, file, chapterSec: bounds[c + 1]! - bounds[c]! };
    });
  });

  it('every chapter animation runs at least as long as its narration clip plus universal headroom', () => {
    const over: string[] = [];
    for (const r of rows) {
      if (!fs.existsSync(r.file) || KNOWN_NARRATION_OVERRUNS.has(r.cue)) continue;
      const clip = wavDurationSec(r.file);
      const minHeadroom = STRICT_HEADROOM_SEC[r.id] ?? UNIVERSAL_MIN_HEADROOM_SEC;
      const need = clip + minHeadroom;
      if (need > r.chapterSec) {
        over.push(`${r.cue}: clip ${clip.toFixed(1)} s + ${minHeadroom.toFixed(1)} s headroom > chapter ${r.chapterSec} s`);
      }
    }
    assert.deepEqual(over, []);
  });

  it('runs fluidly across every chapter boundary at 1× speed both with and without voice (including 1.0 s audio startup latency)', () => {
    const stalls: string[] = [];
    const dt = 0.25;
    const startupLatencySec = 1.0;

    for (const id of Object.keys(EPISODE_CATALOG) as RareEpisodeId[]) {
      const ep = createEpisodeTripState(id, 'seal').episode!;
      const bounds = EPISODE_CATALOG[id].chapterBoundariesSec;
      const clipDurs = [0, 1, 2, 3].map((c) => {
        const f = path.join(REPO_ROOT, 'audio', 'narration', `${id}_ch${c}.wav`);
        return fs.existsSync(f) ? wavDurationSec(f) : 0;
      });

      for (const voiceOn of [false, true]) {
        let elapsed = 0;
        let holdSec = 0;
        let chStartElapsed = 0;
        let ch = 0;
        for (let step = 0; step < 600 && elapsed < ep.duration; step++) {
          const chAge = elapsed - chStartElapsed;
          const narratorBusy = voiceOn && chAge < clipDurs[ch]! + startupLatencySec;
          const res = clampEpisodeDtForNarration({
            elapsed,
            duration: ep.duration,
            dt,
            chapterBoundariesSec: bounds,
            narratorBusy,
            holdSec,
            realDt: dt,
          });
          if (res.holding) {
            stalls.push(`${id} ch${ch} (voice=${voiceOn}) stalled at elapsed=${elapsed.toFixed(2)}s`);
            break;
          }
          holdSec = res.nextHoldSec;
          elapsed = Math.min(ep.duration, elapsed + res.effectiveDt);
          while (ch < 3 && elapsed >= bounds[ch]!) {
            ch++;
            chStartElapsed = elapsed;
          }
        }
      }
    }
    assert.deepEqual(stalls, []);
  });

  it('the known-overrun list only names chapters that still overrun', () => {
    for (const cue of KNOWN_NARRATION_OVERRUNS) {
      const r = rows.find((row) => row.cue === cue);
      assert.ok(r && fs.existsSync(r.file), `${cue} exists`);
      assert.ok(wavDurationSec(r.file) > r.chapterSec, `${cue} now fits its chapter: remove it from KNOWN_NARRATION_OVERRUNS`);
    }
  });

  it('every story clock matches its catalog chapters and is invertible', () => {
    for (const [id, clock] of Object.entries(EPISODE_STORY_CLOCKS) as [RareEpisodeId, EpisodeStoryClock][]) {
      const ep = createEpisodeTripState(id, 'seal').episode!;
      assert.deepEqual(clock.elapsedKnots, [0, ...EPISODE_CATALOG[id].chapterBoundariesSec, ep.duration], `${id} knots = catalog chapters`);
      let prev = -1;
      for (let t = 0; t <= ep.duration; t += 0.25) {
        const st = episodeStoryTime(clock, t);
        assert.ok(st > prev, `${id} story clock strictly increases`);
        assert.ok(Math.abs(episodeElapsedForStory(clock, st) - t) < 1e-9, `${id} round-trips at ${t}`);
        prev = st;
      }
    }
  });

  it('Octopus (Episode 21) narration clips are all present', () => {
    for (const r of rows.filter((row) => row.id === 'octopus_long_watch')) assert.ok(fs.existsSync(r.file), r.cue);
  });

  it('Swordfish narration clips are all present', () => {
    for (const r of rows.filter((row) => row.id === 'swordfish_bullet_time')) assert.ok(fs.existsSync(r.file), r.cue);
  });
});
