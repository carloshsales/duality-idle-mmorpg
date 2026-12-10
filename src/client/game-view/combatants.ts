import { roundedRectPath } from './shapes';
import { GROUND_Y, type Rect } from './stage';

/**
 * Desenha um combatente (herói ou mob): sombra, corpo, brilho e flash de dano.
 *
 * @param offsetX deslocamento horizontal vindo do juice (investida/recuo).
 * @param flashIntensity intensidade do flash branco em [0, 1].
 * @param faded deixa o combatente esmaecido (usado quando o herói morreu).
 */
export function drawCombatant(
  ctx: CanvasRenderingContext2D,
  rect: Rect,
  offsetX: number,
  color: string,
  flashIntensity: number,
  faded: boolean,
): void {
  ctx.save();

  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(
    rect.x + rect.width / 2,
    GROUND_Y + 6,
    rect.width * 0.58,
    9,
    0,
    0,
    Math.PI * 2,
  );
  ctx.fill();

  ctx.globalAlpha = faded ? 0.35 : 1;

  const x = rect.x + offsetX;
  roundedRectPath(ctx, x, rect.y, rect.width, rect.height, 14);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.stroke();

  roundedRectPath(ctx, x + 12, rect.y + 12, rect.width - 24, 14, 7);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.fill();

  if (flashIntensity > 0) {
    roundedRectPath(ctx, x, rect.y, rect.width, rect.height, 14);
    ctx.globalAlpha = flashIntensity;
    ctx.fillStyle = '#ffffff';
    ctx.fill();
  }

  ctx.restore();
}
