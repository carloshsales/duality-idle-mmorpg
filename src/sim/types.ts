import type { Inventory } from './drops';
import type { ProgressionState, XpCurve } from './progression';
import type { StatModifier } from './stats';

/** Quem participa de um combate. */
export type EntityKind =
  'hero' | 'mob'; /** Definição de um item droppável (usada por `MobConfig`). */
export interface DropItem {
  /** Id único do item. */
  readonly id: string;
  /** Nome exibido do item. */
  readonly name: string;
  /** Grau do item. */
  readonly rarity: ItemRarity;
  /** Chance de drop por morte do mob dono, em [0, 1]. */
  readonly chance: number;
}

/** Grau de um item. */
export type ItemRarity = 'comum' | 'incomum' | 'raro';

/** Configuração imutável de um combatente (herói ou mob). */
export interface CombatantConfig {
  readonly maxHp: number;
  readonly atk: number;
  readonly def: number;
  /** Intervalo de ataque em ticks lógicos. */
  readonly attackIntervalTicks: number;
  /** Chance de crítico em [0, 1]. */
  readonly critChance: number;
  /** Multiplicador aplicado ao dano quando o ataque é crítico. */
  readonly critMultiplier: number;
}

/**
 * Crescimento dos atributos do herói a cada nível.
 *
 * Os valores vêm de `data/combat.json`; a simulação só aplica a fórmula.
 */
export interface HeroGrowth {
  /** HP ganho por nível acima do nível 1. */
  readonly hpPerLevel: number;
  /** ATK ganho por nível acima do nível 1. */
  readonly atkPerLevel: number;
}

/** Definição de um mob, incluindo o peso do sorteio de nascimento. */
export interface MobConfig extends CombatantConfig {
  readonly id: string;
  /** Nível do mob, exibido ao jogador junto do nome. */
  readonly level: number;
  readonly weight: number;
  /** XP base concedido ao herói quando o mob morre. */
  readonly xp: number;
  /** Itens que este mob pode dropar. */
  readonly drops: readonly DropItem[];
}

/** Entrada completa de uma simulação de combate. */
export interface CombatConfig {
  readonly seed: number;
  readonly hero: CombatantConfig;
  /** Crescimento dos atributos do herói a cada nível. */
  readonly heroGrowth: HeroGrowth;
  /**
   * Modificadores extras do herói (ex.: árvore de habilidades).
   *
   * São aplicados por cima do crescimento por nível, sempre via `computeStats`.
   */
  readonly heroModifiers?: readonly StatModifier[];
  readonly mobs: readonly MobConfig[];
  /** Ticks entre a morte de um mob e o nascimento do próximo. */
  readonly mobRespawnTicks: number;
  /** Ticks entre a morte do herói e o revive com HP cheio. */
  readonly heroReviveTicks: number;
  /** Menor multiplicador de variação de dano. */
  readonly variationMin: number;
  /** Maior multiplicador de variação de dano. */
  readonly variationMax: number;
  /** Limite de segurança de ticks por luta. */
  readonly maxTicksPerFight: number;
  /** Curva de XP usada para a progressão do herói. */
  readonly xpCurve: XpCurve;
  /** Variação aplicada ao XP base de cada mob, em [0, 1]. */
  readonly xpVariation: number;
}

export interface AttackEvent {
  readonly type: 'attack';
  readonly tick: number;
  readonly source: EntityKind;
  readonly target: EntityKind;
  /**
   * Intervalo de ataque do atacante, em ticks lógicos.
   *
   * O cliente usa este valor para deixar a animação do golpe proporcional ao
   * ritmo de cada combatente, sem precisar saber nada de combate.
   */
  readonly intervalTicks: number;
}

export interface DamageEvent {
  readonly type: 'damage';
  readonly tick: number;
  readonly target: EntityKind;
  readonly amount: number;
  readonly crit: boolean;
  /** Quem aplicou o dano. */
  readonly source: EntityKind;
}

export interface MobDeathEvent {
  readonly type: 'mobDeath';
  readonly tick: number;
  readonly mobId: string;
  /** XP concedido ao herói por esta morte. */
  readonly xp: number;
  /** Nível da mob derrotada. */
  readonly mobLevel: number;
}

export interface HeroDeathEvent {
  readonly type: 'heroDeath';
  readonly tick: number;
}

export interface DropEvent {
  readonly type: 'drop';
  readonly tick: number;
  readonly itemId: string;
  /** Grau do item, para o cliente colorir o popup. */
  readonly rarity: ItemRarity;
}

export interface LevelUpEvent {
  readonly type: 'levelUp';
  readonly tick: number;
  readonly newLevel: number;
}

/** Eventos emitidos pela simulação, em ordem de ocorrência. */
export type SimEvent =
  AttackEvent | DamageEvent | MobDeathEvent | HeroDeathEvent | DropEvent | LevelUpEvent;

export interface CombatantState {
  readonly kind: EntityKind;
  readonly maxHp: number;
  readonly atk: number;
  readonly def: number;
  readonly attackIntervalTicks: number;
  readonly critChance: number;
  readonly critMultiplier: number;
  hp: number;
  /** Ticks restantes até o próximo ataque. */
  ticksUntilAttack: number;
}

export interface HeroState extends CombatantState {
  readonly kind: 'hero';
}

export interface MobState extends CombatantState {
  readonly kind: 'mob';
  readonly mobId: string;
  /** Nível do mob, exibido ao jogador junto do nome. */
  readonly level: number;
}

/** Estado observável da simulação após um ou mais ticks. */
export interface SimState {
  readonly tick: number;
  readonly hero: HeroState;
  readonly mob: MobState | null;
  /** Progressão do herói (nível e XP). */
  readonly progression: ProgressionState;
  /** Inventário acumulado no heroic: `itemId` -> quantidade. */
  readonly inventory: Inventory;
}
