import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { EPISODE_CATALOG, EPISODE_STORY_CLOCKS, episodeElapsedForStory, episodeStoryTime, type EpisodeStoryClock } from '../ts/episodes.js';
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

/** Episodes whose chapters were stretched to fit their narration (EPISODE_STORY_CLOCKS) must keep real headroom. */
const STRICT_HEADROOM_SEC: Partial<Record<RareEpisodeId, number>> = {
  swordfish_bullet_time: 1.5,
  barreleye_thief: 1.5,
  bubble_net: 1.5,
  orca_wave_wash: 1.5,
  iguana_cold_dive: 1.5,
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

  it('Swordfish narration clips are all present', () => {
    for (const r of rows.filter((row) => row.id === 'swordfish_bullet_time')) assert.ok(fs.existsSync(r.file), r.cue);
  });
});
