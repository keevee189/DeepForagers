export function drawCuttlefishHeartShape(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  fill: string,
  glow: string
): void {
  ctx.save();
  ctx.translate(x, y);
  const g = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r * 2.4);
  g.addColorStop(0, glow);
  g.addColorStop(1, 'rgba(255,59,92,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, r * 2.4, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(0, r * 0.85);
  ctx.bezierCurveTo(-r * 1.25, r * 0.1, -r * 1.15, -r * 1.05, 0, -r * 0.35);
  ctx.bezierCurveTo(r * 1.15, -r * 1.05, r * 1.25, r * 0.1, 0, r * 0.85);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
