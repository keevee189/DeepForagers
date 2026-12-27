import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { PREGENERATED_STAMP_IDS, renderStampSvg } from '../ts/ui/stampArt.js';
import { STAMP_CACHE, isCurrentCacheName } from '../ts/pwa.js';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const STAMPS_DIR = path.join(REPO_ROOT, 'icons', 'stamps');
const TIERS = ['watched', 'bronze', 'silver', 'gold'] as const;
type StampFileTier = (typeof TIERS)[number];

const PAGE_BG = { r: 246, g: 250, b: 253 }; // #f6fafd passport page background

interface DecodedPng {
  width: number;
  height: number;
  rgba: Uint8Array;
}

function paethPredictor(a: number, b: number, c: number): number {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

function decodePng(buf: Buffer): DecodedPng {
  const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  for (let i = 0; i < sig.length; i++) {
    assert.equal(buf[i], sig[i], 'Valid PNG signature');
  }

  let offset = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  let palette: Buffer | null = null;
  let trns: Buffer | null = null;
  const idatChunks: Buffer[] = [];

  while (offset + 8 <= buf.length) {
    const length = buf.readUInt32BE(offset);
    const type = buf.subarray(offset + 4, offset + 8).toString('ascii');
    const data = buf.subarray(offset + 8, offset + 8 + length);
    offset += 12 + length;

    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8]!;
      colorType = data[9]!;
    } else if (type === 'PLTE') {
      palette = data;
    } else if (type === 'tRNS') {
      trns = data;
    } else if (type === 'IDAT') {
      idatChunks.push(data);
    } else if (type === 'IEND') {
      break;
    }
  }

  assert.equal(bitDepth, 8, `Expected 8-bit PNG, got ${bitDepth}`);
  const bpp = colorType === 6 ? 4 : colorType === 2 ? 3 : colorType === 3 ? 1 : 0;
  assert.ok(bpp > 0, `Unsupported PNG colorType ${colorType}`);

  const raw = zlib.inflateSync(Buffer.concat(idatChunks));
  const stride = width * bpp;
  const recon = new Uint8Array(height * stride);

  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)]!;
    const rowIn = y * (stride + 1) + 1;
    const rowOut = y * stride;
    for (let x = 0; x < stride; x++) {
      const val = raw[rowIn + x]!;
      const a = x >= bpp ? recon[rowOut + x - bpp]! : 0;
      const b = y > 0 ? recon[rowOut - stride + x]! : 0;
      const c = x >= bpp && y > 0 ? recon[rowOut - stride + x - bpp]! : 0;
      let out = val;
      if (filter === 1) out = (val + a) & 0xff;
      else if (filter === 2) out = (val + b) & 0xff;
      else if (filter === 3) out = (val + ((a + b) >> 1)) & 0xff;
      else if (filter === 4) out = (val + paethPredictor(a, b, c)) & 0xff;
      recon[rowOut + x] = out;
    }
  }

  const rgba = new Uint8Array(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    if (colorType === 6) {
      rgba[i * 4] = recon[i * 4]!;
      rgba[i * 4 + 1] = recon[i * 4 + 1]!;
      rgba[i * 4 + 2] = recon[i * 4 + 2]!;
      rgba[i * 4 + 3] = recon[i * 4 + 3]!;
    } else if (colorType === 2) {
      rgba[i * 4] = recon[i * 3]!;
      rgba[i * 4 + 1] = recon[i * 3 + 1]!;
      rgba[i * 4 + 2] = recon[i * 3 + 2]!;
      rgba[i * 4 + 3] = 255;
    } else if (colorType === 3 && palette) {
      const idx = recon[i]!;
      rgba[i * 4] = palette[idx * 3]!;
      rgba[i * 4 + 1] = palette[idx * 3 + 1]!;
      rgba[i * 4 + 2] = palette[idx * 3 + 2]!;
      rgba[i * 4 + 3] = trns && idx < trns.length ? trns[idx]! : 255;
    }
  }

  return { width, height, rgba };
}

function rgbDist(a: { r: number; g: number; b: number }, b: { r: number; g: number; b: number }): number {
  return Math.hypot(a.r - b.r, a.g - b.g, a.b - b.b);
}

/**
 * Computes the representative matte field color inside the circular stamp
 * (median of the brighter half of opaque interior pixels, excluding dark ink lines).
 */
function measureStampFieldColor(png: DecodedPng): { r: number; g: number; b: number; lum: number } {
  const cx = (png.width - 1) / 2;
  const cy = (png.height - 1) / 2;
  const maxR = Math.min(png.width, png.height) * 0.42;
  const samples: Array<{ r: number; g: number; b: number; lum: number }> = [];

  for (let y = 0; y < png.height; y += 2) {
    for (let x = 0; x < png.width; x += 2) {
      if (Math.hypot(x - cx, y - cy) > maxR) continue;
      const idx = (y * png.width + x) * 4;
      const a = png.rgba[idx + 3]!;
      if (a < 220) continue;
      const r = png.rgba[idx]!;
      const g = png.rgba[idx + 1]!;
      const b = png.rgba[idx + 2]!;
      const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      samples.push({ r, g, b, lum });
    }
  }

  assert.ok(samples.length > 200, 'Expected opaque interior pixels inside stamp');
  samples.sort((p, q) => p.lum - q.lum);
  // 60th–85th percentile captures the inked paper background without dark lines or tiny white gaps
  const lo = Math.floor(samples.length * 0.6);
  const hi = Math.floor(samples.length * 0.85);
  let sr = 0;
  let sg = 0;
  let sb = 0;
  let slum = 0;
  const count = Math.max(1, hi - lo);
  for (let i = lo; i < hi; i++) {
    const s = samples[i]!;
    sr += s.r;
    sg += s.g;
    sb += s.b;
    slum += s.lum;
  }
  return { r: sr / count, g: sg / count, b: sb / count, lum: slum / count };
}

describe('Passport stamp PNG files & matte ink coloration', () => {
  it('has all 128 stamps at 256x256 with transparent corners and total size within 10% of 6.5 MB', () => {
    const ids = [...PREGENERATED_STAMP_IDS];
    assert.equal(ids.length, 32, 'Expected 32 pregenerated stamp experiences');
    let totalBytes = 0;

    for (const id of ids) {
      for (const tier of TIERS) {
        const filePath = path.join(STAMPS_DIR, `${id}-${tier}.png`);
        assert.ok(fs.existsSync(filePath), `Missing stamp file ${id}-${tier}.png`);
        const buf = fs.readFileSync(filePath);
        totalBytes += buf.length;
        const png = decodePng(buf);
        assert.equal(png.width, 256, `${id}-${tier}.png width should be 256`);
        assert.equal(png.height, 256, `${id}-${tier}.png height should be 256`);

        const corners = [
          [0, 0],
          [255, 0],
          [0, 255],
          [255, 255],
        ] as const;
        for (const [x, y] of corners) {
          const alpha = png.rgba[(y * 256 + x) * 4 + 3]!;
          assert.equal(alpha, 0, `${id}-${tier}.png corner (${x},${y}) should be transparent`);
        }
      }
    }

    assert.ok(
      totalBytes <= 7_150_000,
      `Total size of 128 stamps (${(totalBytes / 1024 / 1024).toFixed(2)} MB) exceeds 6.5 MB + 10% budget`
    );
  });

  it('gives all four tiers distinct, richer matte ink coloration clearly darker than the passport page background', () => {
    const ids = [...PREGENERATED_STAMP_IDS];
    const tierSums: Record<StampFileTier, { r: number; g: number; b: number; n: number }> = {
      watched: { r: 0, g: 0, b: 0, n: 0 },
      bronze: { r: 0, g: 0, b: 0, n: 0 },
      silver: { r: 0, g: 0, b: 0, n: 0 },
      gold: { r: 0, g: 0, b: 0, n: 0 },
    };

    const failures: string[] = [];

    for (const id of ids) {
      for (const tier of TIERS) {
        const buf = fs.readFileSync(path.join(STAMPS_DIR, `${id}-${tier}.png`));
        const png = decodePng(buf);
        const field = measureStampFieldColor(png);
        const distFromBg = rgbDist(field, PAGE_BG);

        tierSums[tier].r += field.r;
        tierSums[tier].g += field.g;
        tierSums[tier].b += field.b;
        tierSums[tier].n += 1;

        if (distFromBg < 32 || field.lum > 0.87) {
          failures.push(
            `${id}-${tier}.png is too pale/washed out (rgb=${field.r.toFixed(0)},${field.g.toFixed(0)},${field.b.toFixed(0)}, lum=${field.lum.toFixed(2)}, dist=${distFromBg.toFixed(1)})`
          );
        }

        if (tier === 'watched' && !(field.b > field.r + 18 && field.g > field.r + 8)) {
          failures.push(
            `${id}-watched.png should read clearly blue/teal (rgb=${field.r.toFixed(0)},${field.g.toFixed(0)},${field.b.toFixed(0)})`
          );
        } else if (tier === 'bronze' && !(field.r > field.g + 22 && field.g > field.b + 12)) {
          failures.push(
            `${id}-bronze.png should read clearly warm bronze (rgb=${field.r.toFixed(0)},${field.g.toFixed(0)},${field.b.toFixed(0)})`
          );
        } else if (tier === 'silver' && !(field.b >= field.r + 2 && Math.abs(field.r - field.g) <= 14)) {
          failures.push(
            `${id}-silver.png should read cool slate silver (rgb=${field.r.toFixed(0)},${field.g.toFixed(0)},${field.b.toFixed(0)})`
          );
        } else if (tier === 'gold' && !(field.r > field.g + 8 && field.g > field.b + 30)) {
          failures.push(
            `${id}-gold.png should read rich warm gold (rgb=${field.r.toFixed(0)},${field.g.toFixed(0)},${field.b.toFixed(0)})`
          );
        }
      }
    }

    assert.deepEqual(failures.slice(0, 10), [], `Stamp coloration failures (${failures.length} total)`);

    const tierMeans = Object.fromEntries(
      TIERS.map((t) => [
        t,
        {
          r: tierSums[t].r / tierSums[t].n,
          g: tierSums[t].g / tierSums[t].n,
          b: tierSums[t].b / tierSums[t].n,
        },
      ])
    ) as Record<StampFileTier, { r: number; g: number; b: number }>;

    for (let i = 0; i < TIERS.length; i++) {
      for (let j = i + 1; j < TIERS.length; j++) {
        const a = TIERS[i]!;
        const b = TIERS[j]!;
        const d = rgbDist(tierMeans[a], tierMeans[b]);
        assert.ok(
          d >= 35,
          `Tiers ${a} and ${b} are too close in color (dist=${d.toFixed(1)})`
        );
      }
    }
  });

  it('busts old browser and service-worker stamp caches after the update', () => {
    const html = renderStampSvg({
      id: 'penguin',
      name: 'Emperor Penguin',
      maxDepthLabel: '564m',
      tier: 'silver',
      score: 4,
    });
    assert.ok(
      html.includes('/icons/stamps/penguin-silver.png?v=3'),
      `Expected ?v=3 cache-buster on stamp image URL, got: ${html}`
    );
    const cacheMatch = /^deepforagers-stamps-v(\d+)$/.exec(STAMP_CACHE);
    assert.ok(cacheMatch && Number(cacheMatch[1]) >= 2, `Expected STAMP_CACHE >= v2, got ${STAMP_CACHE}`);
    assert.equal(isCurrentCacheName('deepforagers-stamps-v1', '100'), false, 'Old v1 stamp cache must be evicted');
  });
});
