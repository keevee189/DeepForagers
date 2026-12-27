#!/usr/bin/env node
/**
 * Regenerates all 128 passport stamp PNGs in `icons/stamps/` from the original
 * artwork in git commit `1347826`, applying a non-shiny matte stamp-ink look
 * pressed onto high-grade tinted tissue paper.
 *
 * Outputs 256x256 indexed-RGBA PNGs (PLTE + tRNS, transparent outside the stamp)
 * so total file size stays well within the 6.5 MB budget with zero visible loss.
 *
 * Usage:
 *   node scripts/coin-stamps.mjs [--sheet <output-path.png>]
 */

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');
const STAMPS_DIR = path.join(REPO_ROOT, 'icons', 'stamps');
const SOURCE_COMMIT = '1347826';
const TIERS = ['watched', 'bronze', 'silver', 'gold'];

function parseArgs(argv) {
  let sheetPath = null;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--sheet' && argv[i + 1]) {
      sheetPath = path.resolve(argv[i + 1]);
      i++;
    }
  }
  return { sheetPath };
}

function listStampIds() {
  const out = execFileSync('git', ['ls-tree', '--name-only', SOURCE_COMMIT, 'icons/stamps/'], {
    cwd: REPO_ROOT,
    encoding: 'utf8',
  });
  const ids = new Set();
  for (const line of out.split(/\r?\n/)) {
    const base = path.basename(line.trim());
    const match = /^(.+)-(watched|bronze|silver|gold)\.png$/.exec(base);
    if (match) ids.add(match[1]);
  }
  return [...ids].sort();
}

function readOriginalPngDataUrl(filename) {
  const buf = execFileSync('git', ['show', `${SOURCE_COMMIT}:icons/stamps/${filename}`], {
    cwd: REPO_ROOT,
    maxBuffer: 4 * 1024 * 1024,
  });
  return `data:image/png;base64,${buf.toString('base64')}`;
}

// --- Pure-Node 256-color RGBA PNG encoder (median-cut + zlib level 9) ---

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([lenBuf, body, crcBuf]);
}

function quantizeOpaqueRgb(pixels, maxColors) {
  // Deduplicate exact RGB triples with weights
  const counts = new Map();
  for (let i = 0; i < pixels.length; i += 3) {
    const key = (pixels[i] << 16) | (pixels[i + 1] << 8) | pixels[i + 2];
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  const items = [];
  for (const [key, count] of counts) {
    items.push({
      r: (key >> 16) & 0xff,
      g: (key >> 8) & 0xff,
      b: key & 0xff,
      count,
    });
  }
  if (items.length <= maxColors) {
    return items.map((c) => [c.r, c.g, c.b]);
  }

  function boxStats(list) {
    let r0 = 255, r1 = 0, g0 = 255, g1 = 0, b0 = 255, b1 = 0, total = 0;
    for (const c of list) {
      if (c.r < r0) r0 = c.r;
      if (c.r > r1) r1 = c.r;
      if (c.g < g0) g0 = c.g;
      if (c.g > g1) g1 = c.g;
      if (c.b < b0) b0 = c.b;
      if (c.b > b1) b1 = c.b;
      total += c.count;
    }
    const dr = r1 - r0, dg = g1 - g0, db = b1 - b0;
    const axis = dr >= dg && dr >= db ? 'r' : dg >= db ? 'g' : 'b';
    const spread = Math.max(dr, dg, db);
    return { list, axis, spread, total };
  }

  const boxes = [boxStats(items)];
  while (boxes.length < maxColors) {
    // Pick the box with the largest spread (weighted by pixel count)
    let bestIdx = -1;
    let bestScore = -1;
    for (let i = 0; i < boxes.length; i++) {
      const b = boxes[i];
      if (b.list.length < 2 || b.spread === 0) continue;
      const score = b.spread * Math.sqrt(b.total);
      if (score > bestScore) {
        bestScore = score;
        bestIdx = i;
      }
    }
    if (bestIdx === -1) break;
    const box = boxes.splice(bestIdx, 1)[0];
    const ax = box.axis;
    box.list.sort((a, b) => a[ax] - b[ax]);
    let acc = 0;
    const half = box.total / 2;
    let split = 1;
    for (let i = 0; i < box.list.length - 1; i++) {
      acc += box.list[i].count;
      if (acc >= half) {
        split = i + 1;
        break;
      }
    }
    boxes.push(boxStats(box.list.slice(0, split)));
    boxes.push(boxStats(box.list.slice(split)));
  }

  return boxes.map((b) => {
    let sr = 0, sg = 0, sb = 0, w = 0;
    for (const c of b.list) {
      sr += c.r * c.count;
      sg += c.g * c.count;
      sb += c.b * c.count;
      w += c.count;
    }
    return [Math.round(sr / w), Math.round(sg / w), Math.round(sb / w)];
  });
}

function encodeIndexedPng(width, height, rgba) {
  const opaqueRgb = [];
  const edgeColors = [];
  for (let i = 0; i < width * height; i++) {
    const a = rgba[i * 4 + 3];
    if (a >= 250) {
      opaqueRgb.push(rgba[i * 4], rgba[i * 4 + 1], rgba[i * 4 + 2]);
    } else if (a > 5) {
      edgeColors.push([rgba[i * 4], rgba[i * 4 + 1], rgba[i * 4 + 2], a]);
    }
  }

  // Palette layout:
  // 0: fully transparent
  // 1..15: 15 semi-transparent anti-aliased edge steps using average edge RGB
  // 16..255: up to 240 opaque colors via median-cut
  const palette = [[0, 0, 0, 0]];
  let er = 0, eg = 0, eb = 0;
  if (edgeColors.length > 0) {
    for (const c of edgeColors) {
      er += c[0];
      eg += c[1];
      eb += c[2];
    }
    er = Math.round(er / edgeColors.length);
    eg = Math.round(eg / edgeColors.length);
    eb = Math.round(eb / edgeColors.length);
  }
  for (let s = 1; s <= 15; s++) {
    palette.push([er, eg, eb, Math.round((s / 16) * 255)]);
  }

  const opaquePalette = quantizeOpaqueRgb(opaqueRgb, 256 - palette.length);
  const opaqueOffset = palette.length;
  for (const [r, g, b] of opaquePalette) {
    palette.push([r, g, b, 255]);
  }

  // Fast cache for nearest opaque palette index
  const cache = new Map();
  function nearestOpaque(r, g, b) {
    const key = (r << 16) | (g << 8) | b;
    const hit = cache.get(key);
    if (hit !== undefined) return hit;
    let bestIdx = opaqueOffset;
    let bestD = Infinity;
    for (let j = 0; j < opaquePalette.length; j++) {
      const p = opaquePalette[j];
      const dr = r - p[0];
      const dg = g - p[1];
      const db = b - p[2];
      const d = dr * dr + dg * dg + db * db;
      if (d < bestD) {
        bestD = d;
        bestIdx = opaqueOffset + j;
        if (d === 0) break;
      }
    }
    cache.set(key, bestIdx);
    return bestIdx;
  }

  const raw = Buffer.alloc(height * (width + 1));
  for (let y = 0; y < height; y++) {
    const rowStart = y * (width + 1);
    raw[rowStart] = 0; // None filter compresses best on indexed palette data
    for (let x = 0; x < width; x++) {
      const p = (y * width + x) * 4;
      const a = rgba[p + 3];
      let idx;
      if (a <= 5) {
        idx = 0;
      } else if (a < 250) {
        idx = Math.max(1, Math.min(15, Math.round((a / 255) * 16)));
      } else {
        idx = nearestOpaque(rgba[p], rgba[p + 1], rgba[p + 2]);
      }
      raw[rowStart + 1 + x] = idx;
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 3; // color type: indexed
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const plte = Buffer.alloc(palette.length * 3);
  for (let i = 0; i < palette.length; i++) {
    plte[i * 3] = palette[i][0];
    plte[i * 3 + 1] = palette[i][1];
    plte[i * 3 + 2] = palette[i][2];
  }

  // Only emit tRNS up to the last non-255 alpha entry (indices 0..15)
  const trns = Buffer.alloc(opaqueOffset);
  for (let i = 0; i < opaqueOffset; i++) {
    trns[i] = palette[i][3];
  }

  const idat = zlib.deflateSync(raw, { level: 9 });
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return Buffer.concat([
    sig,
    pngChunk('IHDR', ihdr),
    pngChunk('PLTE', plte),
    pngChunk('tRNS', trns),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

async function main() {
  const { sheetPath } = parseArgs(process.argv.slice(2));
  const ids = listStampIds();
  if (ids.length === 0) {
    throw new Error(`No stamp files found in commit ${SOURCE_COMMIT}`);
  }

  const jobs = [];
  for (const id of ids) {
    for (const tier of TIERS) {
      const filename = `${id}-${tier}.png`;
      jobs.push({
        id,
        tier,
        filename,
        dataUrl: readOriginalPngDataUrl(filename),
      });
    }
  }

  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    const results = await page.evaluate(async ({ jobs }) => {
      // Matte stamp ink on high-grade tissue paper palettes:
      // paper = inner tissue tint, band = subtle deeper outer ring wash,
      // inkMid = pigmented midtone stamp ink, inkDark = deep saturated line/text ink.
      const PALETTES = {
        watched: {
          paper: [176, 220, 238],
          band: [158, 208, 230],
          inkMid: [22, 108, 148],
          inkDark: [10, 56, 86],
        },
        bronze: {
          paper: [230, 186, 152],
          band: [216, 168, 132],
          inkMid: [148, 70, 28],
          inkDark: [82, 34, 12],
        },
        silver: {
          paper: [198, 205, 214],
          band: [182, 191, 203],
          inkMid: [70, 84, 102],
          inkDark: [32, 42, 56],
        },
        gold: {
          paper: [244, 218, 126],
          band: [234, 202, 100],
          inkMid: [164, 110, 14],
          inkDark: [96, 58, 6],
        },
      };

      const clamp = (v, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
      const lerp = (a, b, t) => a + (b - a) * t;
      const smoothstep = (edge0, edge1, x) => {
        const t = clamp((x - edge0) / (edge1 - edge0));
        return t * t * (3 - 2 * t);
      };

      // Deterministic smooth value noise for subtle matte tissue paper fibers
      function hash2(ix, iy, seed) {
        let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041);
        n = (n ^ (n >>> 13)) >>> 0;
        n = Math.imul(n, 1274126177) >>> 0;
        return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
      }

      function valueNoise(x, y, seed) {
        const ix = Math.floor(x);
        const iy = Math.floor(y);
        const fx = x - ix;
        const fy = y - iy;
        const ux = fx * fx * (3 - 2 * fx);
        const uy = fy * fy * (3 - 2 * fy);
        const a = hash2(ix, iy, seed);
        const b = hash2(ix + 1, iy, seed);
        const c = hash2(ix, iy + 1, seed);
        const d = hash2(ix + 1, iy + 1, seed);
        return lerp(lerp(a, b, ux), lerp(c, d, ux), uy);
      }

      const WORK = 512;
      const OUT = 256;

      const workCanvas = document.createElement('canvas');
      workCanvas.width = WORK;
      workCanvas.height = WORK;
      const wctx = workCanvas.getContext('2d', { willReadFrequently: true });

      const outCanvas = document.createElement('canvas');
      outCanvas.width = OUT;
      outCanvas.height = OUT;
      const octx = outCanvas.getContext('2d', { willReadFrequently: true });

      const rendered = [];

      for (let idx = 0; idx < jobs.length; idx++) {
        const job = jobs[idx];
        const img = new Image();
        img.src = job.dataUrl;
        await img.decode();

        wctx.clearRect(0, 0, WORK, WORK);
        wctx.fillStyle = '#ffffff';
        wctx.fillRect(0, 0, WORK, WORK);
        wctx.imageSmoothingEnabled = true;
        wctx.imageSmoothingQuality = 'high';
        wctx.drawImage(img, 0, 0, WORK, WORK);

        const imgData = wctx.getImageData(0, 0, WORK, WORK);
        const data = imgData.data;

        // 1. Measure luminance and find the circular stamp bounds
        const lum = new Float32Array(WORK * WORK);
        let x0 = WORK;
        let x1 = 0;
        let y0 = WORK;
        let y1 = 0;

        for (let i = 0; i < WORK * WORK; i++) {
          const r = data[i * 4];
          const g = data[i * 4 + 1];
          const b = data[i * 4 + 2];
          const L = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
          lum[i] = L;
          if (L < 0.90) {
            const x = i % WORK;
            const y = (i / WORK) | 0;
            if (x < x0) x0 = x;
            if (x > x1) x1 = x;
            if (y < y0) y0 = y;
            if (y > y1) y1 = y;
          }
        }

        const cx = x1 > x0 ? (x0 + x1) / 2 : WORK / 2;
        const cy = y1 > y0 ? (y0 + y1) / 2 : WORK / 2;
        const R = x1 > x0 ? Math.max(x1 - x0, y1 - y0) / 2 : WORK * 0.48;

        // 2. Normalize ink range per stamp.
        //    `penguin-silver.png` has a baked-in radial metallic sunburst in its
        //    original background (L ~ 0.72..0.96); clamping hi to 0.70 flattens
        //    that metallic glare into matte tissue paper while keeping the penguin
        //    and lettering crisp.
        const interiorLums = [];
        for (let y = 0; y < WORK; y += 4) {
          for (let x = 0; x < WORK; x += 4) {
            const rNorm = Math.hypot((x - cx) / R, (y - cy) / R);
            if (rNorm <= 0.96) {
              interiorLums.push(lum[y * WORK + x]);
            }
          }
        }
        interiorLums.sort((a, b) => a - b);
        const p04 = interiorLums[Math.floor(interiorLums.length * 0.04)] ?? 0.25;
        const p84 = interiorLums[Math.floor(interiorLums.length * 0.84)] ?? 0.96;

        const hasMetallicGlare = job.filename === 'penguin-silver.png';
        const hi = hasMetallicGlare ? 0.69 : clamp(p84, 0.85, 0.965);
        const lo = hasMetallicGlare ? 0.30 : clamp(p04, 0.14, hi - 0.18);
        const invRange = 1 / Math.max(0.18, hi - lo);

        let seed = 17;
        for (let c = 0; c < job.filename.length; c++) {
          seed = (Math.imul(seed, 31) + job.filename.charCodeAt(c)) >>> 0;
        }

        const pal = PALETTES[job.tier];

        for (let y = 0; y < WORK; y++) {
          const dy = (y - cy) / R;
          for (let x = 0; x < WORK; x++) {
            const dx = (x - cx) / R;
            const rNorm = Math.hypot(dx, dy);
            const p = (y * WORK + x) * 4;

            const edgeAlpha = clamp((1.0 - rNorm) * R + 0.6, 0, 1);
            if (edgeAlpha <= 0) {
              data[p] = 0;
              data[p + 1] = 0;
              data[p + 2] = 0;
              data[p + 3] = 0;
              continue;
            }

            const L = lum[y * WORK + x];
            const rawInk = clamp((hi - L) * invRange, 0, 1);
            // Boost fine line drawings (e.g. gannet) so delicate strokes read cleanly
            const ink = Math.pow(rawInk, hasMetallicGlare ? 0.88 : 0.76);

            // Subtle flat tonal ring separation (no specular glare or 3D bevel)
            const bandMix = smoothstep(0.62, 0.66, rNorm);

            // Gentle tissue-paper fiber texture (crossed soft undulations, matte & flat)
            const f1 = valueNoise(x * 0.095, y * 0.042, seed);
            const f2 = valueNoise(x * 0.045, y * 0.105, seed + 7);
            const f3 = valueNoise(x * 0.022, y * 0.022, seed + 19);
            const paperGrain = (f1 * 0.45 + f2 * 0.35 + f3 * 0.2 - 0.5) * 14;
            const inkMottle = (f3 - 0.5) * 10 * ink;

            for (let ch = 0; ch < 3; ch++) {
              const basePaper = lerp(pal.paper[ch], pal.band[ch], bandMix);
              let inkColor;
              if (ink < 0.5) {
                inkColor = lerp(basePaper, pal.inkMid[ch], ink * 2);
              } else {
                inkColor = lerp(pal.inkMid[ch], pal.inkDark[ch], (ink - 0.5) * 2);
              }
              const val = inkColor + paperGrain * (1 - ink * 0.55) + inkMottle;
              data[p + ch] = clamp(Math.round(val), 0, 255);
            }
            data[p + 3] = Math.round(edgeAlpha * 255);
          }
        }

        wctx.putImageData(imgData, 0, 0);

        octx.clearRect(0, 0, OUT, OUT);
        octx.imageSmoothingEnabled = true;
        octx.imageSmoothingQuality = 'high';
        octx.drawImage(workCanvas, 0, 0, OUT, OUT);

        const outRgba = octx.getImageData(0, 0, OUT, OUT).data;
        // Pack RGBA bytes as base64 to transfer efficiently back to Node
        let bin = '';
        for (let i = 0; i < outRgba.length; i += 8192) {
          bin += String.fromCharCode(...outRgba.subarray(i, Math.min(i + 8192, outRgba.length)));
        }

        rendered.push({
          id: job.id,
          tier: job.tier,
          filename: job.filename,
          rgbaBase64: btoa(bin),
        });
      }

      return rendered;
    }, { jobs });

    let totalBytes = 0;
    const pngByKey = new Map();
    for (const item of results) {
      const rgba = Buffer.from(item.rgbaBase64, 'base64');
      const pngBuf = encodeIndexedPng(256, 256, rgba);
      totalBytes += pngBuf.length;
      fs.writeFileSync(path.join(STAMPS_DIR, item.filename), pngBuf);
      pngByKey.set(`${item.id}-${item.tier}`, pngBuf.toString('base64'));
    }

    console.log(
      `Generated ${results.length} matte stamps in icons/stamps/ (${(totalBytes / 1024 / 1024).toFixed(2)} MB total)`
    );

    if (sheetPath) {
      const sheetItems = [...pngByKey.entries()].map(([key, base64]) => ({ key, base64 }));
      const sheetBase64 = await page.evaluate(async ({ sheetItems, ids, tiers }) => {
        const STAMP_SZ = 150;
        const PAD = 12;
        const LABEL_W = 248;
        const GROUP_W = LABEL_W + tiers.length * (STAMP_SZ + PAD) + 20;
        const COLS = 2;
        const ROWS = Math.ceil(ids.length / COLS);
        const HEADER_H = 56;
        const ROW_H = STAMP_SZ + PAD * 2;
        const W = COLS * GROUP_W + PAD * 2;
        const H = HEADER_H + ROWS * ROW_H + PAD;

        const canvas = document.createElement('canvas');
        canvas.width = W;
        canvas.height = H;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#f6fafd';
        ctx.fillRect(0, 0, W, H);

        ctx.fillStyle = '#0e344c';
        ctx.font = 'bold 20px sans-serif';
        ctx.fillText(
          'DeepForagers — All 128 Matte Inked Tissue-Paper Stamps (Logged | Bronze | Silver | Gold)',
          16,
          34
        );

        const byKey = new Map(sheetItems.map((r) => [r.key, r.base64]));

        for (let i = 0; i < ids.length; i++) {
          const id = ids[i];
          const col = i % COLS;
          const row = Math.floor(i / COLS);
          const gx = PAD + col * GROUP_W;
          const gy = HEADER_H + row * ROW_H;

          ctx.fillStyle = row % 2 === 0 ? 'rgba(18, 72, 108, 0.03)' : 'rgba(18, 72, 108, 0.00)';
          ctx.fillRect(gx, gy, GROUP_W - 8, ROW_H - 4);

          ctx.fillStyle = '#1e3a52';
          ctx.font = 'bold 13px monospace';
          ctx.fillText(`${String(i + 1).padStart(2, '0')}. ${id}`, gx + 8, gy + ROW_H / 2 + 4);

          for (let t = 0; t < tiers.length; t++) {
            const tier = tiers[t];
            const b64 = byKey.get(`${id}-${tier}`);
            if (!b64) continue;
            const img = new Image();
            img.src = `data:image/png;base64,${b64}`;
            await img.decode();
            const sx = gx + LABEL_W + t * (STAMP_SZ + PAD);
            const sy = gy + PAD;
            ctx.drawImage(img, sx, sy, STAMP_SZ, STAMP_SZ);
          }
        }

        return canvas.toDataURL('image/png').split(',')[1];
      }, { sheetItems, ids, tiers: TIERS });

      fs.mkdirSync(path.dirname(sheetPath), { recursive: true });
      fs.writeFileSync(sheetPath, Buffer.from(sheetBase64, 'base64'));
      console.log(`Wrote 128-stamp contact sheet to ${sheetPath}`);
    }
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
