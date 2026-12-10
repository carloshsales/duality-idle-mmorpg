import { xpToNextLevel, type SimState, type XpCurve } from '../sim';

/** Duração do cronômetro de teste (10 minutos). */
export const STOPWATCH_DURATION_MS = 10 * 60 * 1000;

/** Elementos do cronômetro controlados pelo cliente. */
export interface StopwatchElements {
  readonly root: HTMLElement;
  readonly time: HTMLElement;
  readonly result: HTMLElement;
}

/** Opções do cronômetro. */
export interface StopwatchOptions {
  readonly xpCurve: XpCurve;
}

/** Cronômetro de teste: conta 10 minutos e mostra o nível alcançado. */
export interface Stopwatch {
  /** Avança o cronômetro com o delta do frame, em milissegundos. */
  tick(deltaMs: number): void;
  /** Atualiza o texto exibido a partir do estado da simulação. */
  render(state: SimState): void;
}

function formatTime(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

/** Markup do painel de cronômetro. */
export function stopwatchMarkup(): string {
  return `
      <div class="stopwatch" id="stopwatch" aria-live="polite">
        <span class="stopwatch__label">Cronômetro (teste)</span>
        <strong class="stopwatch__time" id="stopwatch-time">00:00 / 10:00</strong>
        <span class="stopwatch__result" id="stopwatch-result">Iniciando no nível 1 (0 XP)...</span>
      </div>`;
}

export function createStopwatch(
  elements: StopwatchElements,
  options: StopwatchOptions,
): Stopwatch {
  let elapsedMs = 0;
  let done = false;

  function render(state: SimState): void {
    const limitLabel = formatTime(STOPWATCH_DURATION_MS);
    elements.time.textContent = `${formatTime(elapsedMs)} / ${limitLabel}`;
    if (!done) {
      elements.result.textContent = 'Contando... (início: nível 1, 0 XP)';
      return;
    }

    const { level, xpInLevel } = state.progression;
    const xpNeeded = xpToNextLevel(options.xpCurve, level);
    const pct =
      xpNeeded <= 0 ? 100 : Math.max(0, Math.min(100, (xpInLevel / xpNeeded) * 100));
    const pctLabel = pct.toLocaleString('pt-BR', {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    });
    elements.result.textContent =
      xpNeeded <= 0
        ? `Resultado (10 min): nível ${level} (máximo)`
        : `Resultado (10 min): nível ${level} com ${pctLabel}% do XP (${xpInLevel}/${xpNeeded})`;
  }

  return {
    tick(deltaMs: number): void {
      if (done) {
        return;
      }
      elapsedMs = Math.min(STOPWATCH_DURATION_MS, elapsedMs + deltaMs);
      if (elapsedMs >= STOPWATCH_DURATION_MS) {
        done = true;
        elapsedMs = STOPWATCH_DURATION_MS;
        elements.root.dataset.done = 'true';
      }
    },
    render,
  };
}
