import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { createAppServer } from '../ts/server.js';
import { SlidingWindowRateLimiter } from '../ts/chatContext.js';
import {
  base64ToBytes,
  buildLiveWebSocketUrl,
  bytesToBase64,
  downsampleTo16kPcm,
} from '../ts/liveVoiceClient.js';

async function withServer(
  options: Parameters<typeof createAppServer>[0],
  fn: (baseUrl: string) => Promise<void>
): Promise<void> {
  const server = createAppServer(options);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const addr = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${addr.port}`;
  try {
    await fn(baseUrl);
  } finally {
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve()))
    );
  }
}

describe('ask-out-loud: /api/live-token', () => {
  it('returns 405 for non-POST methods', async () => {
    await withServer({ createLiveToken: async () => 'auth_tokens/test' }, async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/live-token`, { method: 'GET' });
      assert.equal(res.status, 405);
    });
  });

  it('returns 503 when Gemini API key is not configured', async () => {
    await withServer({ apiKey: '' }, async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/live-token`, { method: 'POST' });
      assert.equal(res.status, 503);
    });
  });

  it('mints an ephemeral v1beta token with Kore en-AU configuration', async () => {
    await withServer(
      {
        createLiveToken: async ({ expireTime, newSessionExpireTime }) => {
          assert.ok(Date.parse(expireTime) > Date.now());
          assert.ok(Date.parse(newSessionExpireTime) > Date.now());
          return 'auth_tokens/mock-123';
        },
      },
      async (baseUrl) => {
        const res = await fetch(`${baseUrl}/api/live-token`, { method: 'POST' });
        assert.equal(res.status, 200);
        const body = (await res.json()) as Record<string, unknown>;
        assert.equal(body.token, 'auth_tokens/mock-123');
        assert.equal(body.model, 'models/gemini-4-live');
        assert.equal(body.voiceName, 'Kore');
        assert.equal(body.languageCode, 'en-AU');
        assert.equal(typeof body.expiresAt, 'string');
      }
    );
  });

  it('enforces per-IP rate limiting (429)', async () => {
    const rateLimiter = new SlidingWindowRateLimiter(1, 60_000);
    await withServer(
      {
        rateLimiter,
        createLiveToken: async () => 'auth_tokens/mock-1',
      },
      async (baseUrl) => {
        const first = await fetch(`${baseUrl}/api/live-token`, { method: 'POST' });
        assert.equal(first.status, 200);
        const second = await fetch(`${baseUrl}/api/live-token`, { method: 'POST' });
        assert.equal(second.status, 429);
      }
    );
  });
});

describe('ask-out-loud: liveVoiceClient pure helpers', () => {
  it('downsamples 48 kHz float audio to 16 kHz Int16 PCM and measures RMS', () => {
    const input = new Float32Array(480);
    for (let i = 0; i < input.length; i++) {
      input[i] = Math.sin((2 * Math.PI * 440 * i) / 48_000) * 0.5;
    }
    const { pcm, rms } = downsampleTo16kPcm(input, 48_000);
    assert.equal(pcm.length, 160);
    assert.ok(rms > 0.3 && rms < 0.4);
  });

  it('round-trips bytes through base64', () => {
    const original = new Uint8Array([0, 1, 42, 127, 128, 255]);
    const encoded = bytesToBase64(original);
    const decoded = base64ToBytes(encoded);
    assert.deepEqual(Array.from(decoded), Array.from(original));
  });

  it('builds constrained v1beta WebSocket URL with encoded token', () => {
    const url = buildLiveWebSocketUrl('auth_tokens/abc+123');
    assert.ok(url.startsWith('wss://generativelanguage.googleapis.com/ws/'));
    assert.ok(url.includes('v1beta.GenerativeService.BidiGenerateContentConstrained'));
    assert.ok(url.includes('access_token=auth_tokens%2Fabc%2B123'));
  });
});
