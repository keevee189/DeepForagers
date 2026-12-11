// Headless sound-event audit: steps every Rare Ocean Episode (and a sperm-whale dive)
// through the real simEngine and records every sound / narrate event with its sim time.
// Usage: node sound-audit.mjs <repo-root>
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const root = process.argv[2];
const sim = await import(pathToFileURL(path.join(root, 'dist-test/ts/simEngine.js')).href);

const EPISODES = [
  'brinicle', 'hydrothermal', 'whalefall', 'dvm', 'bubble_net', 'orca_wave_wash', 'brine_pool',
  'barreleye_thief', 'thresher_whip', 'blue_whale_gulp', 'iguana_cold_dive', 'swordfish_bullet_time',
  'gannet_plunge_dive', 'cuttlefish_hypnosis', 'mantis_shrimp_strike', 'manta_ricochet',
  'electric_ray_battery', 'hammerhead_breath_hold', 'sailfish_invisible_sword',
];

// Deterministic RNG so runs are reproducible.
function mulberry32(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const DT = 1 / 30;
const env = (rng) => ({ viewportWidth: 1280, viewportHeight: 800, pxPerMeter: 4.5, rng });

function soundLabel(ev) {
  if (ev.kind === 'sound') return ev.sound;
  if (ev.kind === 'sound_sonar_click') return ev.isBuzz ? 'sonar_buzz' : 'sonar_click';
  if (ev.kind === 'sound_coda_click') return 'coda_click';
  if (ev.kind === 'sound_narwhal_click') return 'narwhal_click';
  return null;
}

function run(state, rng, maxSec) {
  const runtime = sim.createSimRuntime(0, rng);
  const sounds = [];
  let t = 0;
  let duration = null;
  while (t < maxSec) {
    const evs = sim.stepSimulation(state, DT, env(rng), runtime);
    t += DT;
    for (const ev of evs) {
      const l = soundLabel(ev);
      if (l) sounds.push({ t, l });
      if (ev.kind === 'announce_episode_chapter' && state.__stingers) sounds.push({ t, l: 'APP_chapter_stinger' });
      if (ev.kind === 'experience_complete' && duration === null) duration = t;
    }
    if (duration !== null) break;
  }
  return { sounds, duration: duration ?? t };
}

function summarize(id, { sounds, duration }) {
  const counts = {};
  for (const s of sounds) counts[s.l] = (counts[s.l] ?? 0) + 1;
  // Silent gaps: intervals with no SFX at all (narration not counted).
  const times = [0, ...sounds.map((s) => s.t), duration];
  let maxGap = 0, gapStart = 0, over5 = 0, silentSec = 0;
  for (let i = 1; i < times.length; i++) {
    const g = times[i] - times[i - 1];
    if (g > maxGap) { maxGap = g; gapStart = times[i - 1]; }
    if (g > 5) { over5++; silentSec += g; }
  }
  return {
    id,
    durationSec: +duration.toFixed(1),
    totalSfx: sounds.length,
    sfxPerMin: +((sounds.length / duration) * 60).toFixed(1),
    distinct: Object.keys(counts).length,
    maxGapSec: +maxGap.toFixed(1),
    maxGapAt: +gapStart.toFixed(1),
    gapsOver5s: over5,
    pctSilent: Math.round((silentSec / duration) * 100),
    counts,
  };
}

const out = [];
for (const id of EPISODES) {
  const rng = mulberry32(42);
  const state = sim.createEpisodeTripState(id, 'seal', { viewportWidth: 1280, pxPerMeter: 4.5, creatures: [], rng });
  const early = EPISODES.indexOf(id) < 8;
  state.__stingers = early;
  const r = run(state, rng, 600);
  if (early) r.sounds.unshift({ t: 0.01, l: 'APP_entry_sting' });
  out.push(summarize(id, r));
}
// Reference: sperm-whale deep dive (no spawned wildlife; app spawns extra creatures on top).
for (const seed of [1, 2, 3]) {
  const rng = mulberry32(seed);
  const origRandom = Math.random; Math.random = rng; // pickRandomTrip uses Math.random
  const state = sim.createDiveTripState('whale', 'deep', { viewportWidth: 1280, pxPerMeter: 4.5, creatures: [] });
  Math.random = origRandom;
  out.push(summarize(`REF whale deep seed${seed}`, run(state, rng, 1200)));
}
console.log(JSON.stringify(out, null, 1));
