import { TICK_MS } from '../sim';

/**
 * Monta o cliente mínimo. Sem lógica de jogo: só prova que o Vite serve a página.
 */
export function mountApp(root: HTMLElement): void {
  root.innerHTML = `
    <h1>Duality Idle MMO</h1>
    <p>Marco 1 — estrutura pronta (tick de ${TICK_MS} ms).</p>
    <canvas id="game" width="640" height="360"></canvas>
  `;
}
