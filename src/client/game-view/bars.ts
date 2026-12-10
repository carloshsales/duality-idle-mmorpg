import { roundedRectPath } from './shapes';

/**
 * Barras de vida e rótulos do palco.
 *
 * A barra do herói é desenhada em destaque (mais alta, com moldura e número de
 * HP) porque é a informação que o jogador precisa monitorar sem esforço.
 */

/**
 * Desenha a barra de vida com a cor conforme o percentual restante:
 * verde acima de 50%, amarelo acima de 25% e vermelho abaixo disso.
 */
export function drawHpBar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  ratio: number,
): void {
  const clamped = Math.max(0, Math.min(1, ratio));

  roundedRectPath(ctx, x, y, width, height, height / 2);
  ctx.fillStyle = 'rgba(5, 8, 18, 0.75)';
  ctx.fill();

  if (clamped > 0) {
    const fillColor = clamped > 0.5 ? '#57d68a' : clamped > 0.25 ? '#e8c547' : '#ef5b5b';
    roundedRectPath(
      ctx,
      x + 2,
      y + 2,
      Math.max(0, (width - 4) * clamped),
      height - 4,
      (height - 4) / 2,
    );
    ctx.fillStyle = fillColor;
    ctx.fill();
  }

  roundedRectPath(ctx, x, y, width, height, height / 2);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.stroke();
}

/**
 * Desenha a barra de vida do herói em destaque.
 *
 * Além da barra, mostra o HP atual sobre o total e uma moldura que separa o
 * herói do mob na leitura rápida.
 */
export function drawHeroHpBar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  hp: number,
  maxHp: number,
): void {
  const ratio = maxHp > 0 ? hp / maxHp : 0;

  // Moldura externa: dá peso visual à barra do herói.
  roundedRectPath(ctx, x - 3, y - 3, width + 6, height + 6, (height + 6) / 2);
  ctx.fillStyle = 'rgba(8, 12, 26, 0.92)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(120, 165, 255, 0.65)';
  ctx.stroke();

  drawHpBar(ctx, x, y, width, height, ratio);

  const text = `${Math.max(0, Math.round(hp))} / ${Math.round(maxHp)}`;
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'bottom';
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.85)';
  ctx.strokeText(text, x + width, y - 4);
  ctx.fillStyle = '#dce6ff';
  ctx.fillText(text, x + width, y - 4);
}

/** Escreve um rótulo centralizado (nome do herói e do mob). */
export function drawLabel(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  color: string,
): void {
  ctx.font = '600 17px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

/**
 * Escreve o rótulo do mob: nome e nível.
 *
 * O nível vai entre parênteses, no mesmo rótulo, para o jogador ver quem é o
 * alvo e o quão perigoso ele é de relance.
 */
export function drawMobLabel(
  ctx: CanvasRenderingContext2D,
  name: string,
  level: number,
  x: number,
  y: number,
  color: string,
): void {
  drawLabel(ctx, `${name} · Nv ${level}`, x, y, color);
}
