/**
 * Episode 15 (Giant Cuttlefish): the seabed and the limestone ledge, with ripples, pebbles, patches and cracks.
 * Painted once per screen size into its own picture; a frame only copies that picture.
 */

interface Painted {
  path: Path2D;
  style: string;
}

interface SeabedShapes {
  sand: Path2D;
  ripples: Painted[];
  pebbles: Painted[];
  rock: Path2D;
  patches: Painted[];
  cracks: Path2D;
}

/** Repeatable scatter, so that the seabed looks the same on every visit. */
function scatter(i: number, seed: number): number {
  const v = Math.sin(i * seed) * 43758.5453;
  return v - Math.floor(v);
}

function paths(styles: readonly string[]): Painted[] {
  return styles.map((style) => ({ path: new Path2D(), style }));
}

function addEllipse(path: Path2D, x: number, y: number, rx: number, ry: number, rot: number): void {
  path.moveTo(x + rx * Math.cos(rot), y + rx * Math.sin(rot));
  path.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
}

function buildShapes(w: number, h: number): SeabedShapes {
  const sand = new Path2D();
  sand.moveTo(-80, h * 0.77);
  sand.quadraticCurveTo(w * 0.35, h * 0.81, w * 0.68, h * 0.785);
  sand.quadraticCurveTo(w * 0.86, h * 0.77, w + 80, h * 0.8);
  sand.lineTo(w + 80, h + 80);
  sand.lineTo(-80, h + 80);
  sand.closePath();

  const ripples: Painted[] = [];
  for (let i = 0; i < 9; i++) {
    const y = h * (0.8 + i * 0.022);
    const path = new Path2D();
    for (let x = -80; x <= w + 80; x += 12) {
      const yy = y + Math.sin(x * 0.03 + i * 1.7) * 3 + Math.sin(x * 0.011 + i) * 4;
      if (x === -80) path.moveTo(x, yy);
      else path.lineTo(x, yy);
    }
    ripples.push({ path, style: `rgba(190, 215, 200, ${(0.17 - i * 0.012).toFixed(3)})` });
  }

  const pebbles = paths(['rgba(120, 128, 112, 0.75)', 'rgba(84, 98, 92, 0.8)', 'rgba(165, 160, 138, 0.6)', 'rgba(112, 82, 92, 0.6)']);
  const pebbleCount = Math.round(w / 9);
  for (let i = 0; i < pebbleCount; i++) {
    const near = scatter(i + 500, 127.1); // 0 = far (small), 1 = close to the viewer (large)
    const size = 1.5 + near * 4 + scatter(i + 900, 127.1) * 3;
    addEllipse(
      pebbles[i % 4]!.path,
      scatter(i, 127.1) * (w + 80) - 40,
      h * (0.8 + near * 0.2),
      size,
      size * 0.55,
      scatter(i + 77, 127.1) - 0.5
    );
  }

  // Left limestone ledge (the cuttlefish's camouflage rock)
  const rx = w * 0.255;
  const ry = h * 0.77;
  const rock = new Path2D();
  rock.moveTo(rx - w * 0.26 - 80, h + 80);
  rock.lineTo(rx - w * 0.26 - 80, ry + 8);
  rock.quadraticCurveTo(rx - 95, ry - 42, rx + 15, ry - 34);
  rock.quadraticCurveTo(rx + 95, ry - 26, rx + 128, ry + 4);
  rock.lineTo(rx + 141, ry + 9);
  rock.quadraticCurveTo(rx + 176, ry + 26, rx + 188, ry + 52);
  rock.quadraticCurveTo(rx + 232, ry + 74, rx + 262, h + 80);
  rock.closePath();

  const patches = paths(['rgba(30, 34, 32, 0.42)', 'rgba(134, 128, 110, 0.24)', 'rgba(98, 120, 62, 0.3)', 'rgba(140, 84, 92, 0.24)']);
  for (let i = 0; i < 46; i++) {
    const size = 7 + scatter(i + 80, 91.7) * 17;
    addEllipse(
      patches[i % 4]!.path,
      rx - 180 + scatter(i, 91.7) * 420,
      ry - 20 + scatter(i + 40, 91.7) * (h - ry + 30),
      size,
      size * 0.5,
      (scatter(i + 9, 91.7) - 0.5) * 0.9
    );
  }

  const cracks = new Path2D();
  for (let i = 0; i < 6; i++) {
    let x = rx - 130 + i * 58;
    let y = ry - 6 + scatter(i, 91.7) * 26;
    cracks.moveTo(x, y);
    for (let j = 0; j < 4; j++) {
      x += 8 + scatter(i * 9 + j, 91.7) * 18;
      y += 6 + scatter(i * 7 + j, 91.7) * 12;
      cracks.lineTo(x, y);
    }
  }
  return { sand, ripples, pebbles, rock, patches, cracks };
}

function paintSeabed(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const s = buildShapes(w, h);

  const sandGrad = ctx.createLinearGradient(0, h * 0.75, 0, h);
  sandGrad.addColorStop(0, '#4a6a66');
  sandGrad.addColorStop(0.35, '#2f4a4b');
  sandGrad.addColorStop(1, '#142a30');
  ctx.fillStyle = sandGrad;
  ctx.fill(s.sand);
  ctx.save();
  ctx.clip(s.sand);
  ctx.lineWidth = 1.4;
  for (const r of s.ripples) {
    ctx.strokeStyle = r.style;
    ctx.stroke(r.path);
  }
  for (const p of s.pebbles) {
    ctx.fillStyle = p.style;
    ctx.fill(p.path);
  }
  ctx.restore();

  const rx = w * 0.255;
  const ry = h * 0.77;
  const rockGrad = ctx.createLinearGradient(rx - 140, ry - 55, rx + 140, ry + 70);
  rockGrad.addColorStop(0, '#4d4a44');
  rockGrad.addColorStop(0.45, '#3b3c36');
  rockGrad.addColorStop(1, '#1d2426');
  ctx.fillStyle = rockGrad;
  ctx.fill(s.rock);
  ctx.save();
  ctx.clip(s.rock);
  for (const p of s.patches) {
    ctx.fillStyle = p.style;
    ctx.fill(p.path);
  }
  ctx.strokeStyle = 'rgba(12, 18, 18, 0.5)';
  ctx.lineWidth = 1.6;
  ctx.stroke(s.cracks);
  ctx.restore();
}

const EDGE = 80; // the scene is drawn this far past the screen, for the camera's zoom and shake
let picture: { w: number; h: number; scale: number; top: number; canvas: HTMLCanvasElement } | null = null;

export function drawCuttlefishSeabed(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const scale = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
  if (!picture || picture.w !== w || picture.h !== h || picture.scale !== scale) {
    const top = Math.floor(h * 0.77) - 50; // just above the highest point of the ledge
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil((w + EDGE * 2) * scale);
    canvas.height = Math.ceil((h + EDGE - top) * scale);
    const own = canvas.getContext('2d');
    if (!own) return;
    own.scale(scale, scale);
    own.translate(EDGE, -top);
    paintSeabed(own, w, h);
    picture = { w, h, scale, top, canvas };
  }
  ctx.drawImage(picture.canvas, -EDGE, picture.top, picture.canvas.width / scale, picture.canvas.height / scale);
}
