import type { Rng } from './rng';

/** Curva de XP por nível. */
export interface XpCurveEntry {
  /** Nível a que a entrada se refere (1..maxLevel). */
  readonly level: number;
  /** XP necessário para sair deste nível. `0` no nível máximo. */
  readonly xpToNext: number;
}

/** Curva de XP completa, já validada e ordenada por nível. */
export interface XpCurve {
  readonly maxLevel: number;
  readonly levels: readonly XpCurveEntry[];
}

/** Estado de progressão do herói. */
export interface ProgressionState {
  readonly level: number;
  readonly xp: number;
  /** XP acumulado dentro do nível atual (já descontado do total gasto). */
  readonly xpInLevel: number;
}

/** Resultado de aplicar XP, com os níveis ganhos. */
export interface ProgressionResult {
  readonly state: ProgressionState;
  /** Níveis Conquistados, em ordem crescente. */
  readonly levelsGained: readonly number[];
}

/** Curva de XP padrão: `xpParaProximo(nivel) = round(30 * nivel^1.5)`. */
export function defaultXpCurve(maxLevel = 10): XpCurve {
  const levels: XpCurveEntry[] = [];
  for (let level = 1; level <= maxLevel; level += 1) {
    levels.push({
      level,
      xpToNext: level === maxLevel ? 0 : Math.round(30 * level ** 1.5),
    });
  }
  return { maxLevel, levels };
}

/** Estado inicial: nível 1, zero XP. */
export function createProgressionState(): ProgressionState {
  return { level: 1, xp: 0, xpInLevel: 0 };
}

/** XP necessário para o próximo nível. `0` quando o nível é o máximo. */
export function xpToNextLevel(curve: XpCurve, level: number): number {
  const entry = curve.levels.find((candidate) => candidate.level === level);
  if (entry === undefined) {
    throw new Error(`Nível ${level} não existe na curva de XP.`);
  }
  return entry.xpToNext;
}

/**
 * Aplica XP acumulado e devolve o novo estado.
 *
 * Sobe de nível enquanto houver XP suficiente; no nível máximo o XP extra
 * é ignorado. Não consome RNG.
 */
export function applyXp(
  curve: XpCurve,
  state: ProgressionState,
  amount: number,
): ProgressionResult {
  if (!Number.isFinite(amount) || amount < 0) {
    throw new Error('amount de XP deve ser >= 0 e finito.');
  }

  let { level } = state;
  let xpInLevel = state.xpInLevel + Math.floor(amount);
  const levelsGained: number[] = [];

  while (level < curve.maxLevel) {
    const needed = xpToNextLevel(curve, level);
    if (xpInLevel < needed) {
      break;
    }
    xpInLevel -= needed;
    level += 1;
    levelsGained.push(level);
  }

  if (level >= curve.maxLevel) {
    // No nível máximo o XP excedente não acumula.
    xpInLevel = 0;
  }

  return { state: { level, xp: state.xp + Math.floor(amount), xpInLevel }, levelsGained };
}

/**
 * Sorteia o XP de uma mob derrotada.
 *
 * O valor vem da própria mob, com uma variação pequena e determinística:
 * consome exatamente um valor do RNG.
 */
export function rollMobXp(baseXp: number, rng: Rng, variation = 0.1): number {
  if (!Number.isFinite(baseXp) || baseXp < 0) {
    throw new Error('baseXp deve ser >= 0 e finito.');
  }

  const factor = 1 - variation + rng() * variation * 2;
  return Math.max(0, Math.round(baseXp * factor));
}
