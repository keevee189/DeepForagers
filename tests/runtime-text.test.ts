/**
 * Runtime text catalog & cross-species / cross-place guard (`plans/fixes/runtime-text-guard`).
 *
 * Drives every Hero Diver and every Rare Ocean Episode through each step or chapter headlessly and collects
 * the text the app would show at that moment: Story Dock beats and spotlights, canvas popups, the visible HUD
 * lines, the brand line, the Gemini scene header, starter chips and system prompt.
 *
 * 1. Catalog: the collected text (numbers masked as `#`) must equal `tests/fixtures/runtime-text.catalog.txt`,
 *    so any shared-code change that alters what an older experience says shows up as a readable diff.
 *    Rewrite it with `npm run update:text-catalog` and read the diff before committing.
 * 2. Guard: identity tokens may appear only in the experiences on their allow list, and each experience's
 *    Cut / Refuted claims may never appear (`tests/fixtures/text-guard.ts`). This part blocks the build.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { buildSystemInstruction, getStarterChips } from '../ts/chatContext.js';
import { pickRandomTrip } from '../ts/data.js';
import { DIVER_ORDER } from '../ts/divers.js';
import { EPISODE_CATALOG, getEpisodeChapterStartSec } from '../ts/episodes.js';
import {
  createDiveTripState,
  createEpisodeTripState,
  createSimRuntime,
  seekDiverToStep,
  seekEpisodeToChapter,
  stepSimulation,
  type SimEnv,
  type SimEvent,
} from '../ts/simEngine.js';
import type { DiverSpecies, RareEpisodeId, SimulationState } from '../ts/types.js';
import { buildBrandText, buildHudIdentityText } from '../ts/ui/hudText.js';
import { buildChatSnapshot, buildLiveSceneFactData } from '../ts/ui/sceneText.js';
import { BANNED_CLAIMS, IDENTITY_TOKENS, KNOWN_LEAKS, experienceId, type ExperienceId } from './fixtures/text-guard.js';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const CATALOG_PATH = path.join(REPO_ROOT, 'tests', 'fixtures', 'runtime-text.catalog.txt');

/** Simulated seconds sampled after each seek; text is read every `SAMPLE_DT` seconds. */
const DIVER_STEP_SEC = 6;
const SAMPLE_DT = 0.5;

/** One stop: an experience at one chapter or dive step, with every text line seen there. */
interface TextStop {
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
  add(lines, 'brand', brand.subtitle);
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
    collectFrame(lines, state);
  }
  collectGemini(lines, state);
}

const DIVE_STEPS = ['surface', 'descent', 'hunt', 'ascent'] as const;

function collectDiver(diver: DiverSpecies, mode: 'deep' | 'sleep'): TextStop[] {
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

function collectEpisode(id: RareEpisodeId): TextStop[] {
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

function collectAll(): TextStop[] {
  const stops: TextStop[] = [];
  for (const diver of DIVER_ORDER) {
    stops.push(...collectDiver(diver, 'deep'), ...collectDiver(diver, 'sleep'));
  }
  for (const id of Object.keys(EPISODE_CATALOG) as RareEpisodeId[]) {
    stops.push(...collectEpisode(id));
  }
  return stops;
}

/** Masks numbers so physics tweaks don't churn the catalog; wording changes still show. */
function maskNumbers(line: string): string {
  return line.replace(/\d[\d,]*(\.\d+)?/g, '#');
}

/**
 * Renders the catalog. Lines seen at every stop of every experience go under `## shared`; lines seen at every
 * stop of one experience go under `## <experience> / all stops`; the rest go under their own stop.
 */
function renderCatalog(stops: readonly TextStop[]): string {
  const masked = stops.map((s) => ({ ...s, lines: new Set([...s.lines].map(maskNumbers)) }));
  const shared = new Set([...masked[0]!.lines].filter((l) => masked.every((s) => s.lines.has(l))));
  const out: string[] = [
    '# Runtime text catalog (generated by tests/runtime-text.test.ts; numbers masked as #)',
    '# Rewrite with `npm run update:text-catalog`, then read the diff: every change here is text a visitor sees.',
    '',
    '## shared (every experience, every stop)',
    ...[...shared].sort(),
  ];
  const experiences = [...new Set(masked.map((s) => s.experience))];
  for (const exp of experiences) {
    const own = masked.filter((s) => s.experience === exp);
    const common = new Set(
      [...own[0]!.lines].filter((l) => !shared.has(l) && own.every((s) => s.lines.has(l)))
    );
    out.push('', `## ${exp} / all stops`, ...[...common].sort());
    for (const s of own) {
      const rest = [...s.lines].filter((l) => !shared.has(l) && !common.has(l)).sort();
      out.push('', `## ${exp} / ${s.stop}`, ...rest);
    }
  }
  return `${out.join('\n')}\n`;
}

const STOPS = collectAll();

describe('Runtime text catalog (plans/fixes/runtime-text-guard)', () => {
  it('matches tests/fixtures/runtime-text.catalog.txt (run `npm run update:text-catalog` to accept changes)', () => {
    const actual = renderCatalog(STOPS);
    if (process.env.UPDATE_TEXT_CATALOG === '1') {
      fs.mkdirSync(path.dirname(CATALOG_PATH), { recursive: true });
      fs.writeFileSync(CATALOG_PATH, actual);
    }
    assert.ok(fs.existsSync(CATALOG_PATH), 'catalog missing: run `npm run update:text-catalog`');
    const expected = fs.readFileSync(CATALOG_PATH, 'utf8');
    if (actual !== expected) {
      const a = actual.split('\n');
      const e = expected.split('\n');
      const added = a.filter((l) => !e.includes(l)).slice(0, 15);
      const removed = e.filter((l) => !a.includes(l)).slice(0, 15);
      assert.fail(
        `Runtime text changed. Read the change, then run \`npm run update:text-catalog\` to accept it.\n` +
          `+ ${added.join('\n+ ')}\n- ${removed.join('\n- ')}`
      );
    }
  });

  it('is deterministic (same seeds give the same catalog)', () => {
    assert.equal(renderCatalog(collectAll()), renderCatalog(STOPS));
  });
});

describe('Cross-species / cross-place text guard (tests/fixtures/text-guard.ts)', () => {
  const byExperience = new Map<ExperienceId, Set<string>>();
  for (const s of STOPS) {
    const set = byExperience.get(s.experience) ?? new Set<string>();
    for (const l of s.lines) set.add(l);
    byExperience.set(s.experience, set);
  }

  /** Every identity leak as `<experience> | <token> | <masked line>` (see `KNOWN_LEAKS`). */
  const leaks = new Set<string>();
  for (const [exp, lines] of byExperience) {
    for (const line of lines) {
      const text = line.slice(line.indexOf(': ') + 2);
      for (const tok of IDENTITY_TOKENS) {
        if (!tok.allowed.includes(exp) && tok.pattern.test(text)) {
          leaks.add(`${exp} | ${tok.label} | ${maskNumbers(line)}`);
        }
      }
    }
  }

  it('shows identity tokens only in the experiences allowed to show them', () => {
    const known = new Set(KNOWN_LEAKS);
    const fresh = [...leaks].filter((l) => !known.has(l)).sort();
    const why = new Map(IDENTITY_TOKENS.map((t) => [t.label, t.why]));
    assert.deepEqual(
      fresh,
      [],
      `New identity leaks (token → allowed in):\n${fresh.map((l) => `${l}\n    (${why.get(l.split(' | ')[1]!) ?? ''})`).join('\n')}`
    );
  });

  it('lists no fixed leak in KNOWN_LEAKS (delete entries once their text is gone)', () => {
    const stale = KNOWN_LEAKS.filter((l) => !leaks.has(l));
    assert.deepEqual(stale, [], `These KNOWN_LEAKS no longer occur; delete them:\n${stale.join('\n')}`);
  });

  it("never shows an experience's Cut or Refuted claims", () => {
    const hits: string[] = [];
    for (const [exp, claims] of Object.entries(BANNED_CLAIMS) as [ExperienceId, readonly string[]][]) {
      const lines = byExperience.get(exp);
      assert.ok(lines, `text-guard lists unknown experience ${exp}`);
      for (const claim of claims) {
        const hit = [...lines].find((l) => l.toLowerCase().includes(claim.toLowerCase()));
        if (hit) hits.push(`${exp}: banned "${claim}" in → ${hit.slice(0, 180)}`);
      }
    }
    assert.deepEqual(hits, [], `Banned claims on screen:\n${hits.join('\n')}`);
  });
});
