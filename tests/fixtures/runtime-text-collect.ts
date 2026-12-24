/**
 * Headless collector for the runtime text catalog: drives every Hero Diver and Rare Ocean Episode through each
 * step or chapter and gathers the text the app would show there (raw numbers kept). Shared by
 * `tests/runtime-text.test.ts` (catalog + guard) and `tests/tools/text-review.ts` (per-episode text review).
 */
import { buildSystemInstruction, getStarterChips } from '../../ts/chatContext.js';
import { pickRandomTrip } from '../../ts/data.js';
import { DIVER_ORDER } from '../../ts/divers.js';
import { EPISODE_CATALOG, getEpisodeChapterStartSec } from '../../ts/episodes.js';
import { depthMarkerLabels } from '../../ts/renderer.js';
import {
  createDiveTripState,
  createEpisodeTripState,
  createSimRuntime,
  seekDiverToStep,
  seekEpisodeToChapter,
  stepSimulation,
  stepSpotlight,
  type SimEnv,
  type SimEvent,
} from '../../ts/simEngine.js';
import type { DiverSpecies, RareEpisodeId, SimulationState } from '../../ts/types.js';
import { buildBrandText, buildHudIdentityText } from '../../ts/ui/hudText.js';
import { buildChatSnapshot, buildLiveSceneFactData } from '../../ts/ui/sceneText.js';
import { experienceId, type ExperienceId } from './text-guard.js';

/** Simulated seconds sampled after each seek; text is read every `SAMPLE_DT` seconds. */
const DIVER_STEP_SEC = 6;
const SAMPLE_DT = 0.5;

/** One stop: an experience at one chapter or dive step, with every text line seen there. */
export interface TextStop {
  experience: ExperienceId;
  stop: string;
  lines: Set<string>;
}

function seededRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function add(lines: Set<string>, source: string, text: string | null | undefined): void {
  if (!text) return;
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (line.length > 0) lines.add(`${source}: ${line}`);
  }
}

function collectEvents(lines: Set<string>, events: readonly SimEvent[]): void {
  for (const ev of events) {
    if (ev.kind === 'story') {
      add(lines, 'story.title', ev.title);
      add(lines, 'story.text', ev.text);
      add(lines, 'story.phase', ev.phase);
    }
  }
}

/** Reads the text the app shows for `s` right now (only what is visible in this mode). */
function collectFrame(lines: Set<string>, s: SimulationState): void {
  const sp = s.activeSpotlight;
  if (sp) {
    add(lines, 'spotlight.badge', sp.badgeText);
    add(lines, 'spotlight.title', sp.storyTitle);
    add(lines, 'spotlight.text', sp.storyText);
  }
  for (const p of s.popups) add(lines, 'popup', p.text);

  const hud = buildHudIdentityText(s);
  add(lines, 'hud.zone', `${hud.zoneName} • ${hud.zoneRange} • ${hud.zoneLightLabel}`);
  add(lines, 'hud.mobileZone', hud.shortZone);
  if (s.episode) {
    // Episodes hide the left vitals HUD (`#app.is-rare-episode .hud-left`); only the env strip shows numbers.
    if (hud.showEnvStrip) {
      add(lines, 'hud.env', `${hud.depthText ?? `${hud.depthM} m`} • ${hud.pressureText} • ${hud.tempText}`);
    }
  } else {
    add(lines, 'hud.heartRate', hud.heartRate);
    add(lines, 'hud.lungs', `${hud.lungsLabel}: ${hud.lungs}`);
    add(lines, 'hud.temp', hud.tempText);
    add(lines, 'hud.sonar', hud.sonar);
    if (hud.glide) {
      add(lines, 'hud.glide', hud.glide.effort);
      add(lines, 'hud.glide.title', hud.glide.tooltipTitle);
      add(lines, 'hud.glide.body', hud.glide.tooltipBody);
    }
  }

  const brand = buildBrandText(s.diver, s.episode?.kind ?? null);
  add(lines, 'brand', `${brand.title} • ${brand.subtitle}`);
  if (!s.episode) add(lines, 'hud.sense', brand.senseLabel);
}

/** Gemini: the scene card header, starter chips and the full system prompt for the live scene. */
function collectGemini(lines: Set<string>, s: SimulationState): void {
  const scene = buildLiveSceneFactData(s);
  add(lines, 'gemini.name', scene.name);
  add(lines, 'gemini.depthLabel', scene.depthLabel);
  add(lines, 'gemini.desc', scene.desc);
  const snapshot = buildChatSnapshot(s, scene);
  for (const chip of getStarterChips(snapshot)) add(lines, 'gemini.chip', chip);
  add(lines, 'gemini.prompt', buildSystemInstruction(snapshot));
}

function runSamples(
  state: SimulationState,
  env: SimEnv,
  runtime: ReturnType<typeof createSimRuntime>,
  seconds: number,
  lines: Set<string>
): void {
  collectFrame(lines, state);
  collectGemini(lines, state);
  // Stop one tick short of `seconds` so a chapter's text never includes the next chapter's opening beat.
  for (let t = SAMPLE_DT; t < seconds && state.phase !== 'COMPLETE'; t += SAMPLE_DT) {
    collectEvents(lines, stepSimulation(state, SAMPLE_DT, env, runtime));
    // The app ages and expires spotlights each frame (`stepSpotlight` in `app.ts`); without it the first
    // spotlight of a chapter never ends and the next two never show.
    collectEvents(lines, stepSpotlight(state, SAMPLE_DT, runtime, env));
    collectFrame(lines, state);
  }
  collectGemini(lines, state);
}

const DIVE_STEPS = ['surface', 'descent', 'hunt', 'ascent'] as const;

export function collectDiver(diver: DiverSpecies, mode: 'deep' | 'sleep'): TextStop[] {
  const rng = seededRng(17);
  const env: SimEnv = { viewportWidth: 1280, viewportHeight: 800, pxPerMeter: 4.5, rng };
  const runtime = createSimRuntime(1, rng);
  const state = createDiveTripState(diver, mode, {
    viewportWidth: env.viewportWidth,
    pxPerMeter: env.pxPerMeter,
    tripPlan: pickRandomTrip(mode, diver, rng),
    xrayMode: true,
  });
  const stops: TextStop[] = [];
  for (const step of [0, 1, 2, 3] as const) {
    const lines = new Set<string>();
    collectEvents(lines, seekDiverToStep(state, step, env, runtime));
    runSamples(state, env, runtime, DIVER_STEP_SEC, lines);
    if (step === 1) {
      for (const m of depthMarkerLabels(diver)) add(lines, 'canvas.depthMarker', m.label);
    }
    if (mode === 'deep' && step === 1) {
      // Trigger the descent-to-foraging level-out beat (`beginForagingCurrentStop`) directly without
      // lengthening every diver's sample loop.
      const probe = createDiveTripState(diver, mode, {
        viewportWidth: env.viewportWidth,
        pxPerMeter: env.pxPerMeter,
        tripPlan: pickRandomTrip(mode, diver, seededRng(17)),
        xrayMode: true,
      });
      const probeRt = createSimRuntime(1, seededRng(17));
      probe.phase = 'DESCENDING';
      probe.whale.depth = Math.max(0, probe.targetDepth - 0.5);
      for (let i = 0; i < 40 && probe.phase === 'DESCENDING'; i++) {
        collectEvents(lines, stepSimulation(probe, 0.1, env, probeRt));
      }
    }
    const name = mode === 'sleep' && step === 2 ? 'sleep' : DIVE_STEPS[step];
    stops.push({ experience: experienceId('diver', diver), stop: `${mode} / ${name}`, lines });
  }
  return stops;
}

/**
 * Episodes take their hero from the diver the visitor last picked (`createEpisodeTripState` keeps `whale` or
 * `seal`, else falls back to `seal`), so each chapter is read once with each and the text merged.
 */
const EPISODE_ENTRY_DIVERS: readonly DiverSpecies[] = ['whale', 'seal'];

export function collectEpisode(id: RareEpisodeId): TextStop[] {
  const stops: TextStop[] = [0, 1, 2, 3].map((ch) => ({
    experience: experienceId('episode', id),
    stop: `ch${ch + 1} ${EPISODE_CATALOG[id].chapters[ch]}`,
    lines: new Set<string>(),
  }));
  for (const entry of EPISODE_ENTRY_DIVERS) {
    const rng = seededRng(23);
    const env: SimEnv = { viewportWidth: 1280, viewportHeight: 800, pxPerMeter: 4.5, rng };
    const runtime = createSimRuntime(1, rng);
    const state = createEpisodeTripState(id, entry, {
      viewportWidth: env.viewportWidth,
      pxPerMeter: env.pxPerMeter,
      xrayMode: true,
      rng,
    });
    for (const ch of [0, 1, 2, 3] as const) {
      const stop = stops[ch]!;
      collectEvents(stop.lines, seekEpisodeToChapter(state, ch, env, runtime));
      const start = getEpisodeChapterStartSec(id, ch);
      const end = ch < 3 ? getEpisodeChapterStartSec(id, (ch + 1) as 1 | 2 | 3) : start + 60;
      runSamples(state, env, runtime, end - start, stop.lines);
    }
  }
  return stops;
}

export function collectAll(): TextStop[] {
  const stops: TextStop[] = [];
  for (const diver of DIVER_ORDER) {
    stops.push(...collectDiver(diver, 'deep'), ...collectDiver(diver, 'sleep'));
  }
  for (const id of Object.keys(EPISODE_CATALOG) as RareEpisodeId[]) {
    stops.push(...collectEpisode(id));
  }
  return stops;
}
