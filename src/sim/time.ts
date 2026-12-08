/**
 * Duração de um tick lógico, em milissegundos.
 *
 * A simulação em `src/sim` é pura e determinística: sem I/O, sem relógio real,
 * sem aleatoriedade global.
 */
export const TICK_MS = 100;

/** Quantidade de ticks lógicos em um segundo. */
export const TICKS_PER_SECOND = 1000 / TICK_MS;

/** Converte segundos para ticks lógicos: `round(segundos * 10)`. */
export function secondsToTicks(seconds: number): number {
  return Math.round(seconds * TICKS_PER_SECOND);
}
