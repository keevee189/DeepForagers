/** Renders a sleek caring Sperm Whale pod companion flanking the elder whale. */
export function drawPodCompanion(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  t: number,
  alpha: number,
  tilt = 0
): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(scale, scale);

  const flukeWave = Math.sin(t * 2.8) * 6;
  const grad = ctx.createLinearGradient(-95, -24, 95, 20);
  grad.addColorStop(0, '#334155');
  grad.addColorStop(0.5, '#475569');
  grad.addColorStop(1, '#1e293b');
  ctx.fillStyle = grad;

  ctx.beginPath();
  ctx.moveTo(92, -3);
  ctx.quadraticCurveTo(91, -24, 58, -24);
  ctx.quadraticCurveTo(14, -22, -26, -15);
  ctx.quadraticCurveTo(-34, -19, -42, -14);
  ctx.quadraticCurveTo(-68, -9, -90, flukeWave * 0.4 - 2);
  ctx.lineTo(-104, flukeWave - 13);
  ctx.lineTo(-95, flukeWave);
  ctx.lineTo(-104, flukeWave + 13);
  ctx.lineTo(-90, flukeWave * 0.4 + 4);
  ctx.quadraticCurveTo(-52, 13, 12, 16);
  ctx.quadraticCurveTo(48, 16, 62, 8);
  ctx.quadraticCurveTo(80, 7, 92, -3);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(224, 248, 255, 0.24)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(76, -21);
  ctx.quadraticCurveTo(28, -24, -22, -16);
  ctx.stroke();

  ctx.fillStyle = 'rgba(148, 163, 184, 0.25)';
  ctx.beginPath();
  ctx.ellipse(24, -12, 44, 6.5, -0.05, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
  ctx.lineWidth = 1;
  for (const cx of [-8, 8, 24, 40]) {
    ctx.beginPath();
    ctx.moveTo(cx, -12);
    ctx.quadraticCurveTo(cx - 2, -2, cx + 1, 7);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(203, 213, 225, 0.35)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(86, 4);
  ctx.quadraticCurveTo(68, 9, 50, 7);
  ctx.stroke();

  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.moveTo(25, 9);
  ctx.quadraticCurveTo(10, 23, -2, 19);
  ctx.quadraticCurveTo(6, 12, 17, 7);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.arc(58, -3, 2.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(58.5, -3, 1.0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}
