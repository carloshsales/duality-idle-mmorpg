/**
 * Números de dano flutuantes.
 *
 * Cada número sobe e desvanece depois de {@link FLOATER_MS}. O módulo guarda
 * o estado e o desenho, para que o `game-view` só orquestre. O tempo é lógico
 * (ms de simulação), não de frame.
 */

import { FLOATER_MS } from './fx-config';

export { FLOATER_MS };

/** Um número de dano em tela. */
export interface Floater {
  readonly text: string;
  readonly x: number;
  readonly y: number;
  readonly color: string;
  readonly size: number;
  age: number;
}

/** Coleção de números flutuantes. */
export interface Floaters {
  /** Adiciona um número já posicionado. */
  push(floater: Floater): void;
  /** Avança a animação e remove os números expirados. */
  update(deltaMs: number): void;
  /** Desenha os números vivos. */
  draw(ctx: CanvasRenderingContext2D): void;
}

/** Cria a coleção de números flutuantes. */
export function createFloaters(): Floaters {
  let floaters: Floater[] = [];

  return {
    push(floater) {
      floaters.push(floater);
    },
    update(deltaMs) {
      for (const floater of floaters) {
        floater.age += deltaMs;
      }
      floaters = floaters.filter((floater) => floater.age < FLOATER_MS);
    },
    draw(ctx) {
      for (const floater of floaters) {
        const progress = floater.age / FLOATER_MS;
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - progress);
        ctx.font = `800 ${floater.size}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 5;
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.8)';
        const y = floater.y - progress * 58;
        ctx.strokeText(floater.text, floater.x, y);
        ctx.fillStyle = floater.color;
        ctx.fillText(floater.text, floater.x, y);
        ctx.restore();
      }
    },
  };
}
