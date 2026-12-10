import { GROUND_Y, STAGE_HEIGHT, STAGE_WIDTH, STARS } from './stage';

/** Desenha o cenário: céu, estrelas, lua e chão. */
export function drawBackground(ctx: CanvasRenderingContext2D): void {
  const sky = ctx.createLinearGradient(0, 0, 0, STAGE_HEIGHT);
  sky.addColorStop(0, '#0b0f1e');
  sky.addColorStop(0.65, '#151c35');
  sky.addColorStop(1, '#20294a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, STAGE_WIDTH, STAGE_HEIGHT);

  ctx.fillStyle = 'rgba(150, 175, 255, 0.18)';
  for (const star of STARS) {
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = 'rgba(214, 226, 255, 0.1)';
  ctx.beginPath();
  ctx.arc(800, 105, 70, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#141b30';
  ctx.fillRect(0, GROUND_Y, STAGE_WIDTH, STAGE_HEIGHT - GROUND_Y);

  ctx.strokeStyle = 'rgba(120, 150, 255, 0.28)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  ctx.lineTo(STAGE_WIDTH, GROUND_Y);
  ctx.stroke();
}
