import type { Rng } from './rng';
import type { CombatantConfig, HeroState, MobConfig, MobState } from './types';

/**
 * Criação das entidades da simulação (herói e mobs).
 *
 * Separado de `combat.ts` para que aquele arquivo cuide só do loop de combate.
 */

/** Monta o estado inicial de um combatente a partir da sua configuração. */
export function combatantBase(config: CombatantConfig) {
  return {
    maxHp: config.maxHp,
    atk: config.atk,
    def: config.def,
    attackIntervalTicks: config.attackIntervalTicks,
    critChance: config.critChance,
    critMultiplier: config.critMultiplier,
    hp: config.maxHp,
    ticksUntilAttack: config.attackIntervalTicks,
  };
}

/** Cria o estado inicial do herói. */
export function createHero(config: CombatantConfig): HeroState {
  return { kind: 'hero', ...combatantBase(config) };
}

/** Cria o estado inicial de uma mob. */
export function createMob(config: MobConfig): MobState {
  return { kind: 'mob', mobId: config.id, level: config.level, ...combatantBase(config) };
}

/** Sorteia uma mob pelo peso de spawn, consumindo um valor do RNG. */
export function pickMob(mobs: readonly MobConfig[], rng: Rng): MobConfig {
  let totalWeight = 0;
  for (const mob of mobs) {
    totalWeight += mob.weight;
  }

  let roll = rng() * totalWeight;
  for (const mob of mobs) {
    roll -= mob.weight;
    if (roll < 0) {
      return mob;
    }
  }

  const lastMob = mobs[mobs.length - 1];
  if (lastMob === undefined) {
    throw new Error('O combate precisa de pelo menos um mob.');
  }
  return lastMob;
}
