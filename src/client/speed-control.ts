/**
 * Controle de velocidade da simulação (dev-only).
 *
 * Altera quantos ticks lógicos rodam por frame sem tocar na simulação:
 * a mesma semente produz os mesmos eventos em qualquer velocidade.
 */

export const SPEED_OPTIONS = [1, 2, 4] as const;
export type Speed = (typeof SPEED_OPTIONS)[number];

export interface SpeedControlElements {
  readonly root: HTMLElement;
  readonly buttons: readonly HTMLButtonElement[];
}

export interface SpeedControl {
  /** Multiplicador atual de ticks por passo de tempo real. */
  readonly speed: Speed;
}

export function speedControlMarkup(): string {
  const buttons = SPEED_OPTIONS.map(
    (value) =>
      `<button type="button" class="speed__btn${value === 1 ? ' speed__btn--active' : ''}" data-speed="${value}" aria-pressed="${value === 1}">x${value}</button>`,
  ).join('');
  return `
      <div class="speed" id="speed-control" aria-label="Velocidade da simulação">
        <span class="speed__label">Velocidade</span>
        <div class="speed__buttons" role="group" aria-label="Multiplicador de velocidade">${buttons}</div>
      </div>`;
}

export function createSpeedControl(elements: SpeedControlElements): SpeedControl {
  let current: Speed = 1;

  function setSpeed(value: Speed): void {
    current = value;
    for (const button of elements.buttons) {
      const active = Number(button.dataset.speed) === value;
      button.classList.toggle('speed__btn--active', active);
      button.setAttribute('aria-pressed', String(active));
    }
  }

  for (const button of elements.buttons) {
    button.addEventListener('click', () => {
      const value = Number(button.dataset.speed);
      if (value === 1 || value === 2 || value === 4) {
        setSpeed(value);
      }
    });
  }

  return {
    get speed(): Speed {
      return current;
    },
  };
}
