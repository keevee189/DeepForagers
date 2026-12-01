import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { EPISODE_CATALOG } from '../ts/episodes.js';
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
const KNOWN_NARRATION_OVERRUNS: ReadonlySet<string> = new Set([
  'barreleye_thief_ch0',
  'barreleye_thief_ch2',
  'bubble_net_ch3',
  'orca_wave_wash_ch0',
  'iguana_cold_dive_ch3',
]);

/** Episodes whose renderer has no ambient motion of its own must leave real headroom for narration start-up. */
const STRICT_HEADROOM_SEC: Partial<Record<RareEpisodeId, number>> = {
  swordfish_bullet_time: 1.5,
};

describe('Episode narration fits its chapter', () => {
  const rows = (Object.keys(EPISODE_CATALOG) as RareEpisodeId[]).flatMap((id) => {
    const ep = createEpisodeTripState(id, 'seal').episode;
    assert.ok(ep, `${id} creates an episode`);
    const bounds = [0, ...EPISODE_CATALOG[id].chapterBoundariesSec, ep.duration];
    return [0, 1, 2, 3].map((c) => {
      const cue = `${id}_ch${c}`;
      const file = path.join(REPO_ROOT, 'audio', 'narration', `${cue}.wav`);
      return { id, cue, file, chapterSec: bounds[c + 1]! - bounds[c]! };
    });
  });

  it('every chapter animation runs at least as long as its narration clip', () => {
    const over: string[] = [];
    for (const r of rows) {
      if (!fs.existsSync(r.file) || KNOWN_NARRATION_OVERRUNS.has(r.cue)) continue;
      const clip = wavDurationSec(r.file);
      const need = clip + (STRICT_HEADROOM_SEC[r.id] ?? 0);
      if (need > r.chapterSec) over.push(`${r.cue}: clip ${clip.toFixed(1)} s (+headroom) > chapter ${r.chapterSec} s`);
    }
    assert.deepEqual(over, []);
  });

  it('the known-overrun list only names chapters that still overrun', () => {
    for (const cue of KNOWN_NARRATION_OVERRUNS) {
      const r = rows.find((row) => row.cue === cue);
      assert.ok(r && fs.existsSync(r.file), `${cue} exists`);
      assert.ok(wavDurationSec(r.file) > r.chapterSec, `${cue} now fits its chapter: remove it from KNOWN_NARRATION_OVERRUNS`);
    }
  });

  it('Swordfish narration clips are all present', () => {
    for (const r of rows.filter((row) => row.id === 'swordfish_bullet_time')) assert.ok(fs.existsSync(r.file), r.cue);
  });
});
