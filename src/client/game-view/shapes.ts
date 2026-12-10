/** Primitivas de desenho compartilhadas entre os módulos de render. */

/**
 * Desenha o traçado de um retângulo de cantos arredondados.
 *
 * O raio é limitado pela metade da largura e da altura, para nunca inverter o
 * caminho quando a forma é pequena.
 */
export function roundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}
