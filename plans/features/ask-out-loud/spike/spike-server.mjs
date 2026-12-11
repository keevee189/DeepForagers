#!/usr/bin/env node
/**
 * Standalone §5 Transcript & Voice Spike server for `ask-out-loud`.
 * Run from repo root:
 *   node --env-file-if-exists=.env plans/features/ask-out-loud/spike/spike-server.mjs
 */

import http from 'node:http';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '../../../..');
const port = Number(process.env.SPIKE_PORT || 8787);

const apiKey = (process.env.GEMINI_API_KEY || '').trim();
if (!apiKey) {
  console.warn('[spike] Warning: GEMINI_API_KEY is not set. /api/spike-token will return 503.');
}

const ai = apiKey ? new GoogleGenAI({ apiKey, httpOptions: { apiVersion: 'v1beta' } }) : null;

const spikeHtml = readFileSync(resolve(__dirname, 'spike.html'), 'utf8');
const genaiWebBundle = readFileSync(resolve(rootDir, 'node_modules/@google/genai/dist/web/index.mjs'), 'utf8');

const narrationDir = resolve(rootDir, 'audio/narration');
const firstWav = readdirSync(narrationDir).find((f) => f.endsWith('.wav'));
const sampleWav = firstWav ? readFileSync(resolve(narrationDir, firstWav)) : null;

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://localhost:${port}`);

  if (req.method === 'GET' && url.pathname === '/') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(spikeHtml);
    return;
  }

  if (req.method === 'GET' && url.pathname === '/genai.mjs') {
    res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8' });
    res.end(genaiWebBundle);
    return;
  }

  if (req.method === 'GET' && url.pathname === '/narrator-sample.wav') {
    if (!sampleWav) {
      res.writeHead(404);
      res.end('No sample wav found');
      return;
    }
    res.writeHead(200, { 'Content-Type': 'audio/wav' });
    res.end(sampleWav);
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/spike-token') {
    if (!ai) {
      res.writeHead(503, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'GEMINI_API_KEY is not set in environment/.env' }));
      return;
    }
    try {
      const expireTime = new Date(Date.now() + 30 * 60 * 1000).toISOString();
      const newSessionExpireTime = new Date(Date.now() + 2 * 60 * 1000).toISOString();
      const token = await ai.authTokens.create({
        config: {
          uses: 1,
          expireTime,
          newSessionExpireTime,
        },
      });
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ token: token.name, sampleFile: firstWav || null }));
    } catch (err) {
      console.error('[spike] authTokens.create failed:', err);
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: err instanceof Error ? err.message : String(err) }));
    }
    return;
  }

  res.writeHead(404);
  res.end('Not found');
});

server.listen(port, '127.0.0.1', () => {
  console.log(`[ask-out-loud spike] Open http://localhost:${port} in Chrome/Edge`);
});
