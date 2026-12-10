import type { Rng } from './rng';
import type { CombatantConfig } from './types';

/** Faixa de variação aleatória aplicada ao ataque. */
export interface DamageVariation {
  readonly min: number;
  readonly max: number;
}

export interface DamageRoll {
  readonly amount: number;
  readonly crit: boolean;
}

/**
 * Calcula um ataque com variação aleatória e crítico.
 *
 * Consome exatamente dois valores do RNG, nesta ordem: variação e crítico.
 * O dano resultante é sempre >= 1.
 */
export function rollDamage(
  attacker: CombatantConfig,
  defenderDef: number,
  rng: Rng,
  variation: DamageVariation,
): DamageRoll {
  const variationFactor = variation.min + rng() * (variation.max - variation.min);
  const crit = rng() < attacker.critChance;

  let amount = Math.max(1, Math.round(attacker.atk * variationFactor - defenderDef));
  if (crit) {
    amount = Math.round(amount * attacker.critMultiplier);
  }

  return { amount, crit };
}
