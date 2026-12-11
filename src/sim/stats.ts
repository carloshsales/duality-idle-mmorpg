import { secondsToTicks, TICKS_PER_SECOND } from './time';
import type { CombatantConfig, HeroGrowth } from './types';

/**
 * Camada de stats e modificadores.
 *
 * `computeStats` é pura e determinística: recebe os stats base e a lista de
 * modificadores e devolve os stats finais. Nenhum sistema altera stat
 * diretamente; todos emitem modificadores.
 */

/** Stats finais de um combatente. */
export interface Stats {
  readonly hp: number;
  readonly atk: number;
  readonly def: number;
  /** Ataques por segundo. */
  readonly attackSpeed: number;
  /** Chance de crítico, limitada a [0, 0.75]. */
  readonly critChance: number;
  /** Multiplicador aplicado ao dano quando o ataque é crítico. */
  readonly critMult: number;
}

/** Nome de um stat que pode receber modificadores. */
export type StatName = keyof Stats;

/**
 * Como o modificador combina com os demais.
 *
 * - `flat`: soma ao valor base.
 * - `increased`: soma com os outros `increased` (0.10 = +10%).
 * - `more`: multiplica com os outros `more` (0.20 = x1.20).
 */
export type ModifierType = 'flat' | 'increased' | 'more';

/** Um modificador de stat, com a fonte que o originou. */
export interface StatModifier {
  readonly stat: StatName;
  readonly type: ModifierType;
  readonly value: number;
  /** Origem do bônus (ex.: "tree:A1", "level"), usada no preview. */
  readonly source: string;
}

/** Menor velocidade de ataque permitida (ataques por segundo). */
export const MIN_ATTACK_SPEED = 0.2;
/** Menor chance de crítico permitida. */
export const MIN_CRIT_CHANCE = 0;
/** Maior chance de crítico permitida. */
export const MAX_CRIT_CHANCE = 0.75;
/** Menor defesa permitida. */
export const MIN_DEF = 0;
/** Menor HP permitido. */
export const MIN_HP = 1;
/** Menor ataque permitido. */
export const MIN_ATK = 1;

interface ModifierGroup {
  readonly flat: number[];
  readonly increased: number[];
  readonly more: number[];
}

function emptyGroup(): ModifierGroup {
  return { flat: [], increased: [], more: [] };
}

/**
 * Calcula os stats finais:
 *
 * `final = (base + Σflat) × (1 + Σincreased) × Π(1 + more)`
 *
 * A ordem dos modificadores não altera o resultado: os valores são ordenados
 * antes de somar/multiplicar. Os limites da spec são aplicados ao final.
 */
export function computeStats(base: Stats, modifiers: readonly StatModifier[] = []): Stats {
  const groups: Record<StatName, ModifierGroup> = {
    hp: emptyGroup(),
    atk: emptyGroup(),
    def: emptyGroup(),
    attackSpeed: emptyGroup(),
    critChance: emptyGroup(),
    critMult: emptyGroup(),
  };

  for (const modifier of modifiers) {
    groups[modifier.stat][modifier.type].push(modifier.value);
  }

  return {
    hp: Math.max(MIN_HP, applyGroup(base.hp, groups.hp)),
    atk: Math.max(MIN_ATK, applyGroup(base.atk, groups.atk)),
    def: Math.max(MIN_DEF, applyGroup(base.def, groups.def)),
    attackSpeed: Math.max(MIN_ATTACK_SPEED, applyGroup(base.attackSpeed, groups.attackSpeed)),
    critChance: Math.min(
      MAX_CRIT_CHANCE,
      Math.max(MIN_CRIT_CHANCE, applyGroup(base.critChance, groups.critChance)),
    ),
    critMult: applyGroup(base.critMult, groups.critMult),
  };
}

/** Intervalo de ataque em segundos: `intervaloBase / attackSpeed`. */
export function attackIntervalSeconds(baseIntervalSeconds: number, attackSpeed: number): number {
  return baseIntervalSeconds / attackSpeed;
}

/** Frequência de ataque base de quem ainda não recebeu modificador. */
const BASE_ATTACK_SPEED = 1;

/**
 * Lê os stats base a partir da configuração de combate.
 *
 * A frequência de ataque base é 1.0 (ver specs/11-modificadores.md); os demais
 * valores vêm direto da configuração validada.
 */
export function statsFromCombatant(config: CombatantConfig): Stats {
  return {
    hp: config.maxHp,
    atk: config.atk,
    def: config.def,
    attackSpeed: BASE_ATTACK_SPEED,
    critChance: config.critChance,
    critMult: config.critMultiplier,
  };
}

/**
 * Converte stats finais de volta para a configuração do combate.
 *
 * O intervalo de ataque vira `intervaloBase / attackSpeed`, em ticks lógicos,
 * com o mínimo de 1 tick. Os demais campos são copiados dos stats finais.
 */
export function combatantFromStats(stats: Stats, base: CombatantConfig): CombatantConfig {
  const baseIntervalSeconds = base.attackIntervalTicks / TICKS_PER_SECOND;
  const intervalTicks = Math.max(
    1,
    secondsToTicks(attackIntervalSeconds(baseIntervalSeconds, stats.attackSpeed)),
  );

  return {
    ...base,
    maxHp: stats.hp,
    atk: stats.atk,
    def: stats.def,
    attackIntervalTicks: intervalTicks,
    critChance: stats.critChance,
    critMultiplier: stats.critMult,
  };
}

/**
 * Modificadores flat de crescimento por nível do herói.
 *
 * O nível 1 não gera modificadores. Cada nível acima soma `hpPerLevel` de HP e
 * `atkPerLevel` de ATK, ambos com fonte `"level"`.
 */
export function levelModifiers(growth: HeroGrowth, level: number): StatModifier[] {
  if (!Number.isInteger(level) || level < 1) {
    throw new Error('level deve ser um inteiro >= 1.');
  }

  const steps = level - 1;
  if (steps === 0) {
    return [];
  }

  return [
    { stat: 'hp', type: 'flat', value: growth.hpPerLevel * steps, source: 'level' },
    { stat: 'atk', type: 'flat', value: growth.atkPerLevel * steps, source: 'level' },
  ];
}

/** Aplica o grupo de um stat, ordenando antes para independer da ordem de entrada. */
function applyGroup(baseValue: number, group: ModifierGroup): number {
  const flat = group.flat
    .sort((left, right) => left - right)
    .reduce((sum, value) => sum + value, 0);
  const increased = group.increased
    .sort((left, right) => left - right)
    .reduce((sum, value) => sum + value, 0);
  const more = group.more
    .sort((left, right) => left - right)
    .reduce((product, value) => product * (1 + value), 1);

  return (baseValue + flat) * (1 + increased) * more;
}
