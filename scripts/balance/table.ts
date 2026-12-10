import {
  createSimulation,
  heroStatsAtLevel,
  TICKS_PER_SECOND,
} from '../../src/sim/index';
import type { CombatConfig, MobConfig, SimEvent } from '../../src/sim/index';

/**
 * Monta a tabela de balanceamento: mob × nível do herói.
 *
 * Usa a mesma simulação do jogo (`createSimulation` de `src/sim`), sem
 * duplicar lógica de combate. Tudo é determinístico: a mesma semente gera
 * exatamente a mesma tabela.
 */

/** Lutas por célula (combinação mob × nível). */
export const FIGHTS_PER_CELL = 300;

/** Níveis do herói mostrados na tabela. */
export const HERO_LEVELS: readonly number[] = [1, 3, 5, 7, 10];

/** Uma célula da tabela: um mob contra um herói de um nível. */
export interface BalanceCell {
  /** Id do mob. */
  readonly mobId: string;
  /** Nível do herói. */
  readonly heroLevel: number;
  /** Taxa de vitória no intervalo [0, 1]. */
  readonly winRate: number;
  /** Duração média da luta, em segundos. */
  readonly avgSeconds: number;
}

/** Resultado de uma luta. */
export interface FightResult {
  readonly win: boolean;
  readonly ticks: number;
}

/** Monta a configuração de uma célula: herói de um nível contra um único mob. */
export function configForCell(
  base: CombatConfig,
  mob: MobConfig,
  heroLevel: number,
  seed: number,
): CombatConfig {
  return {
    ...base,
    seed,
    hero: heroStatsAtLevel(base.hero, base.heroGrowth, heroLevel),
    mobs: [{ ...mob, weight: 1 }],
  };
}

/** Roda uma luta até o primeiro desfecho (mob morta = vitória, herói morto = derrota). */
export function runFight(config: CombatConfig): FightResult {
  const sim = createSimulation(config);
  let ticks = 0;
  let win = false;

  while (ticks < config.maxTicksPerFight) {
    const events = sim.step();
    ticks += 1;
    if (events.some((event: SimEvent) => event.type === 'mobDeath')) {
      win = true;
      break;
    }
    if (events.some((event: SimEvent) => event.type === 'heroDeath')) {
      win = false;
      break;
    }
  }

  return { win, ticks };
}

/** Semente da célula: derivada da semente base, do nível e do mob. */
export function seedForCell(
  base: CombatConfig,
  mob: MobConfig,
  heroLevel: number,
): number {
  return base.seed + heroLevel * 10_007 + mob.id.length * 101;
}

/**
 * Roda todas as lutas e devolve a tabela de balanceamento.
 *
 * Determinística: a mesma configuração e a mesma semente devolvem a mesma
 * tabela, célula por célula.
 */
export function buildBalanceTable(
  base: CombatConfig,
  heroLevels: readonly number[] = HERO_LEVELS,
  fightsPerCell: number = FIGHTS_PER_CELL,
): BalanceCell[] {
  const cells: BalanceCell[] = [];

  for (const mob of base.mobs) {
    for (const heroLevel of heroLevels) {
      let wins = 0;
      let totalTicks = 0;

      for (let i = 0; i < fightsPerCell; i += 1) {
        const seed = seedForCell(base, mob, heroLevel) + i * 7919;
        const result = runFight(configForCell(base, mob, heroLevel, seed));
        if (result.win) wins += 1;
        totalTicks += result.ticks;
      }

      cells.push({
        mobId: mob.id,
        heroLevel,
        winRate: wins / fightsPerCell,
        avgSeconds: totalTicks / fightsPerCell / TICKS_PER_SECOND,
      });
    }
  }

  return cells;
}
