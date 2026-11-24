#!/usr/bin/env node
/**
 * Batch-generates studio-quality documentary naturalist voiceover clips into
 * `audio/narration/<cueId>.wav` using the official `gemini-api tts` CLI.
 *
 * Usage:
 *   npm run build
 *   GEMINI_API_KEY="your-key" npm run generate:narration
 *   npm run generate:narration -- --dry-run
 *   npm run generate:narration -- --only=brinicle_ch0 --voice=voice_n2e77lfd8ruo --language=en-AU
 *   npm run generate:narration -- --delay=6000 --skip-existing
 */

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');
const outDir = resolve(rootDir, 'audio/narration');

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const skipExisting = args.includes('--skip-existing');
const onlyArg = args.find((a) => a.startsWith('--only='))?.slice('--only='.length) ?? null;
const voice =
  args.find((a) => a.startsWith('--voice='))?.slice('--voice='.length) ??
  process.env.GEMINI_TTS_VOICE ??
  'voice_n2e77lfd8ruo';
const language =
  args.find((a) => a.startsWith('--language='))?.slice('--language='.length) ??
  process.env.GEMINI_TTS_LANGUAGE ??
  'en-AU';
const model = args.find((a) => a.startsWith('--model='))?.slice('--model='.length) ?? 'gemini-3.8-flash-tts';
const delayMsRaw = args.find((a) => a.startsWith('--delay='))?.slice('--delay='.length);
const delayMs = delayMsRaw !== undefined ? Math.max(0, Number(delayMsRaw) || 0) : 5500;
const style =
  args.find((a) => a.startsWith('--style='))?.slice('--style='.length) ??
  'warm, hushed, unhurried nature-documentary naturalist tone with gentle wonder';

const narratorModulePath = resolve(rootDir, 'dist/narrator.js');
if (!existsSync(narratorModulePath)) {
  console.error('Compiled dist/narrator.js not found. Run `npm run build` first.');
  process.exit(1);
}

const { NARRATION_CUES } = await import(narratorModulePath);
const cues = Object.values(NARRATION_CUES).filter((c) => !onlyArg || c.id === onlyArg);

if (cues.length === 0) {
  console.error(`No narration cue matched --only=${onlyArg}`);
  process.exit(1);
}

if (!dryRun) {
  mkdirSync(outDir, { recursive: true });
}

console.log(
  `[generate-narration] ${dryRun ? 'DRY RUN — ' : ''}${cues.length} cue(s), model=${model}, voice=${voice}${language ? `, language=${language}` : ''}, delay=${delayMs}ms${skipExisting ? ', skip-existing' : ''}, style="${style}"`
);

let generatedCount = 0;

for (let i = 0; i < cues.length; i++) {
  const cue = cues[i];
  const outPath = resolve(rootDir, cue.clipPath);
  const progress = `[${i + 1}/${cues.length}]`;

  if (skipExisting && existsSync(outPath)) {
    console.log(`  • ${progress} Skipping existing ${cue.id} (${cue.clipPath})`);
    continue;
  }

  const cliArgs = [
    'tts',
    cue.text,
    '--style',
    style,
    ...(language ? ['--language', language] : []),
    '-m',
    model,
    '-v',
    voice,
    '--out',
    outPath,
  ];

  if (dryRun) {
    console.log(`  • ${progress} ${cue.id} -> ${cue.clipPath}`);
    console.log(`    verbatim: "${cue.text}"`);
    continue;
  }

  if (generatedCount > 0 && delayMs > 0) {
    console.log(`    Waiting ${(delayMs / 1000).toFixed(1)}s to stay under 10 RPM...`);
    await delay(delayMs);
  }

  console.log(`  • ${progress} Generating ${cue.id} -> ${cue.clipPath} ...`);
  try {
    execFileSync('gemini-api', cliArgs, { stdio: 'inherit' });
  } catch {
    console.log(`    Rate limit / transient error on ${cue.id} — waiting 15s and retrying once...`);
    await delay(15000);
    execFileSync('gemini-api', cliArgs, { stdio: 'inherit' });
  }
  generatedCount += 1;
}

console.log(`[generate-narration] Done (${generatedCount} generated).`);
