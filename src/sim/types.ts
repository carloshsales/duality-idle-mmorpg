import type { Inventory } from './drops';
import type { ProgressionState, XpCurve } from './progression';
import type { StatModifier } from './stats';

/** Quem participa de um combate. */
export type EntityKind =
  'hero' | 'mob'; /** Defini��ǜo de um item droppǭvel (usada por `MobConfig`). */
export interface DropItem {
  /** Id ǧnico do item. */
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

/** Configura��ǜo imutǭvel de um combatente (her��i ou mob). */
export interface CombatantConfig {
  readonly maxHp: number;
  readonly atk: number;
  readonly def: number;
  /** Intervalo de ataque em ticks l��gicos. */
  readonly attackIntervalTicks: number;
  /** Chance de cr��tico em [0, 1]. */
  readonly critChance: number;
  /** Multiplicador aplicado ao dano quando o ataque Ǹ cr��tico. */
  readonly critMultiplier: number;
}

/**
 * Crescimento dos atributos do her��i a cada n��vel.
 *
 * Os valores vǦm de `data/combat.json`; a simula��ǜo s�� aplica a f��rmula.
 */
export interface HeroGrowth {
  /** HP ganho por n��vel acima do n��vel 1. */
  readonly hpPerLevel: number;
  /** ATK ganho por n��vel acima do n��vel 1. */
  readonly atkPerLevel: number;
}

/** Defini��ǜo de um mob, incluindo o peso do sorteio de nascimento. */
export interface MobConfig extends CombatantConfig {
  readonly id: string;
  /** N��vel do mob, exibido ao jogador junto do nome. */
  readonly level: number;
  readonly weight: number;
  /** XP base concedido ao her��i quando o mob morre. */
  readonly xp: number;
  /** Itens que este mob pode dropar. */
  readonly drops: readonly DropItem[];
}

/** Entrada completa de uma simula��ǜo de combate. */
export interface CombatConfig {
  readonly seed: number;
  readonly hero: CombatantConfig;
  /** Crescimento dos atributos do her��i a cada n��vel. */
  readonly heroGrowth: HeroGrowth;
  /**
   * Modificadores extras do her��i (ex.: ǭrvore de habilidades).
   *
   * Sǜo aplicados por cima do crescimento por n��vel, sempre via `computeStats`.
   */
  readonly heroModifiers?: readonly StatModifier[];
  readonly mobs: readonly MobConfig[];
  /** Ticks entre a morte de um mob e o nascimento do pr��ximo. */
  readonly mobRespawnTicks: number;
  /** Ticks entre a morte do her��i e o revive com HP cheio. */
  readonly heroReviveTicks: number;
  /** Menor multiplicador de varia��ǜo de dano. */
  readonly variationMin: number;
  /** Maior multiplicador de varia��ǜo de dano. */
  readonly variationMax: number;
  /** Limite de seguran��a de ticks por luta. */
  readonly maxTicksPerFight: number;
  /** Curva de XP usada para a progressǜo do her��i. */
  readonly xpCurve: XpCurve;
  /** Varia��ǜo aplicada ao XP base de cada mob, em [0, 1]. */
  readonly xpVariation: number;
  /** Estado de progressão inicial (restaurado de um save). */
  readonly initialProgression?: ProgressionState;
  /** Inventário inicial (restaurado de um save). */
  readonly initialInventory?: Inventory;
}

export interface AttackEvent {
  readonly type: 'attack';
  readonly tick: number;
  readonly source: EntityKind;
  readonly target: EntityKind;
  /**
   * Intervalo de ataque do atacante, em ticks l��gicos.
   *
   * O cliente usa este valor para deixar a anima��ǜo do golpe proporcional ao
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
  /** XP concedido ao her��i por esta morte. */
  readonly xp: number;
  /** N��vel da mob derrotada. */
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

/** Eventos emitidos pela simula��ǜo, em ordem de ocorrǦncia. */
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
  /** Ticks restantes atǦ o pr��ximo ataque. */
  ticksUntilAttack: number;
}

export interface HeroState extends CombatantState {
  readonly kind: 'hero';
}

export interface MobState extends CombatantState {
  readonly kind: 'mob';
  readonly mobId: string;
  /** N��vel do mob, exibido ao jogador junto do nome. */
  readonly level: number;
}

/** Estado observǭvel da simula��ǜo ap��s um ou mais ticks. */
export interface SimState {
  readonly tick: number;
  readonly hero: HeroState;
  readonly mob: MobState | null;
  /** Progressǜo do her��i (n��vel e XP). */
  readonly progression: ProgressionState;
  /** Inventǭrio acumulado no heroic: `itemId` -> quantidade. */
  readonly inventory: Inventory;
}
