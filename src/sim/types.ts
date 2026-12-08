/** Quem participa de um combate. */
export type EntityKind = 'hero' | 'mob';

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

/** Definição de um mob, incluindo o peso do sorteio de nascimento. */
export interface MobConfig extends CombatantConfig {
  readonly id: string;
  readonly weight: number;
}

/** Entrada completa de uma simulação de combate. */
export interface CombatConfig {
  readonly seed: number;
  readonly hero: CombatantConfig;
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
}

export interface AttackEvent {
  readonly type: 'attack';
  readonly tick: number;
  readonly source: EntityKind;
  readonly target: EntityKind;
}

export interface DamageEvent {
  readonly type: 'damage';
  readonly tick: number;
  readonly target: EntityKind;
  readonly amount: number;
  readonly crit: boolean;
}

export interface MobDeathEvent {
  readonly type: 'mobDeath';
  readonly tick: number;
  readonly mobId: string;
}

export interface HeroDeathEvent {
  readonly type: 'heroDeath';
  readonly tick: number;
}

export interface DropEvent {
  readonly type: 'drop';
  readonly tick: number;
  readonly itemId: string;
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
}

/** Estado observável da simulação após um ou mais ticks. */
export interface SimState {
  readonly tick: number;
  readonly hero: HeroState;
  readonly mob: MobState | null;
}
