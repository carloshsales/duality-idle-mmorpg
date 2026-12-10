import { rollDamage } from './damage';
import { addItems, createInventory, rollDrops, type Inventory } from './drops';
import { applyXp, createProgressionState, rollMobXp, type ProgressionState } from './progression';
import { mulberry32, type Rng } from './rng';
import type {
  CombatConfig,
  CombatantConfig,
  CombatantState,
  DropItem,
  EntityKind,
  HeroState,
  MobConfig,
  MobState,
  SimEvent,
  SimState,
} from './types';

/** Erro lançado quando uma luta ultrapassa o limite de segurança de ticks. */
export class CombatSafetyError extends Error {
  readonly elapsedTicks: number;
  readonly maxTicksPerFight: number;

  constructor(elapsedTicks: number, maxTicksPerFight: number) {
    super(
      `Luta excedeu o limite de segurança de ${maxTicksPerFight} ticks (${elapsedTicks} ticks).`,
    );
    this.name = 'CombatSafetyError';
    this.elapsedTicks = elapsedTicks;
    this.maxTicksPerFight = maxTicksPerFight;
  }
}

/** Simulação de combate com tick fixo. */
export interface Simulation {
  /** Estado atual, somente leitura para quem consome a simulação. */
  readonly state: SimState;
  /** Avança exatamente um tick e devolve os eventos gerados nele. */
  step(): SimEvent[];
  /** Avança `totalTicks` ticks e devolve todos os eventos gerados, em ordem. */
  run(totalTicks: number): SimEvent[];
}

class CombatSimulation implements Simulation {
  private readonly config: CombatConfig;
  private readonly rng: Rng;
  private readonly hero: HeroState;
  private mob: MobState | null = null;
  private tick = 0;
  private fightStartTick = 0;
  private nextMobTick: number | null = null;
  private heroReviveTick: number | null = null;
  private progression: ProgressionState = createProgressionState();
  private inventory: Inventory = createInventory();

  constructor(config: CombatConfig) {
    validateConfig(config);

    this.config = config;
    this.rng = mulberry32(config.seed);
    this.hero = createHero(config.hero);
    this.mob = this.spawnMob();
  }

  get state(): SimState {
    return {
      tick: this.tick,
      hero: { ...this.hero },
      mob: this.mob === null ? null : { ...this.mob },
      progression: { ...this.progression },
      inventory: new Map(this.inventory),
    };
  }

  run(totalTicks: number): SimEvent[] {
    assert(
      Number.isInteger(totalTicks) && totalTicks >= 0,
      'totalTicks deve ser um inteiro >= 0.',
    );

    const events: SimEvent[] = [];
    for (let i = 0; i < totalTicks; i += 1) {
      for (const event of this.step()) {
        events.push(event);
      }
    }
    return events;
  }

  step(): SimEvent[] {
    this.tick += 1;
    const tick = this.tick;
    const events: SimEvent[] = [];

    if (this.heroReviveTick !== null && tick >= this.heroReviveTick) {
      this.reviveHero(tick);
    } else if (this.nextMobTick !== null && tick >= this.nextMobTick) {
      this.startFight(tick);
    }

    if (this.mob !== null) {
      const elapsedTicks = tick - this.fightStartTick;
      if (elapsedTicks > this.config.maxTicksPerFight) {
        throw new CombatSafetyError(elapsedTicks, this.config.maxTicksPerFight);
      }

      this.advanceAttack(this.hero, 'hero', this.mob, events);
      if (this.mob.hp > 0) {
        this.advanceAttack(this.mob, 'mob', this.hero, events);
      }

      if (this.mob.hp <= 0) {
        const deadMob = this.mob;
        events.push({ type: 'mobDeath', tick, mobId: deadMob.mobId });
        this.mob = null;
        this.nextMobTick = tick + this.config.mobRespawnTicks;
        this.grantRewards(deadMob, tick, events);
      }

      if (this.hero.hp <= 0) {
        events.push({ type: 'heroDeath', tick });
        this.mob = null;
        this.nextMobTick = null;
        this.heroReviveTick = tick + this.config.heroReviveTicks;
      }
    }

    return events;
  }

  private advanceAttack(
    attacker: CombatantState,
    source: EntityKind,
    target: CombatantState,
    events: SimEvent[],
  ): void {
    attacker.ticksUntilAttack -= 1;
    if (attacker.ticksUntilAttack > 0) {
      return;
    }

    attacker.ticksUntilAttack = attacker.attackIntervalTicks;
    const targetKind: EntityKind = source === 'hero' ? 'mob' : 'hero';

    events.push({ type: 'attack', tick: this.tick, source, target: targetKind });

    const roll = rollDamage(attacker, target.def, this.rng, {
      min: this.config.variationMin,
      max: this.config.variationMax,
    });
    target.hp = Math.max(0, target.hp - roll.amount);
    events.push({
      type: 'damage',
      tick: this.tick,
      target: targetKind,
      amount: roll.amount,
      crit: roll.crit,
    });
  }

  private grantRewards(deadMob: MobState, tick: number, events: SimEvent[]): void {
    const drops = rollDrops(this.dropsOf(deadMob.mobId), this.rng);
    for (const itemId of drops) {
      events.push({ type: 'drop', tick, itemId });
    }
    if (drops.length > 0) {
      this.inventory = addItems(this.inventory, drops);
    }

    const xpGained = rollMobXp(this.xpOf(deadMob.mobId), this.rng, this.config.xpVariation);
    const result = applyXp(this.config.xpCurve, this.progression, xpGained);
    this.progression = result.state;

    for (const newLevel of result.levelsGained) {
      events.push({ type: 'levelUp', tick, newLevel });
    }
  }

  private dropsOf(mobId: string): readonly DropItem[] {
    return this.config.mobs.find((mob) => mob.id === mobId)?.drops ?? [];
  }

  private xpOf(mobId: string): number {
    return this.config.mobs.find((mob) => mob.id === mobId)?.xp ?? 0;
  }

  private reviveHero(tick: number): void {
    this.hero.hp = this.hero.maxHp;
    this.hero.ticksUntilAttack = this.hero.attackIntervalTicks;
    this.heroReviveTick = null;
    this.startFight(tick);
  }

  private startFight(tick: number): void {
    this.mob = this.spawnMob();
    this.fightStartTick = tick;
    this.nextMobTick = null;
  }

  private spawnMob(): MobState {
    return createMob(pickMob(this.config.mobs, this.rng));
  }
}

/** Cria uma simulação de combate determinística a partir da configuração. */
export function createSimulation(config: CombatConfig): Simulation {
  return new CombatSimulation(config);
}

/** Atalho: cria a simulação, roda `totalTicks` ticks e devolve os eventos. */
export function simulate(config: CombatConfig, totalTicks: number): SimEvent[] {
  return createSimulation(config).run(totalTicks);
}

function combatantBase(config: CombatantConfig) {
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

function createHero(config: CombatantConfig): HeroState {
  return { kind: 'hero', ...combatantBase(config) };
}

function createMob(config: MobConfig): MobState {
  return { kind: 'mob', mobId: config.id, ...combatantBase(config) };
}

function pickMob(mobs: readonly MobConfig[], rng: Rng): MobConfig {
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

function validateConfig(config: CombatConfig): void {
  assert(Number.isFinite(config.seed), 'seed deve ser um número finito.');
  assert(config.mobs.length > 0, 'O combate precisa de pelo menos um mob.');
  validateCombatant(config.hero, 'herói');

  for (const mob of config.mobs) {
    assert(mob.id.length > 0, 'Todo mob precisa de um id.');
    assert(
      Number.isFinite(mob.weight) && mob.weight > 0,
      `O mob "${mob.id}" precisa de peso positivo.`,
    );
    assert(
      Number.isFinite(mob.xp) && mob.xp >= 0,
      `O mob "${mob.id}" precisa de xp >= 0.`,
    );
    for (const drop of mob.drops) {
      assert(drop.id.length > 0, `Todo drop do mob "${mob.id}" precisa de um id.`);
      assert(
        Number.isFinite(drop.chance) && drop.chance >= 0 && drop.chance <= 1,
        `O drop "${drop.id}" precisa de chance em [0, 1].`,
      );
    }
    validateCombatant(mob, `mob "${mob.id}"`);
  }

  assert(
    Number.isInteger(config.mobRespawnTicks) && config.mobRespawnTicks >= 0,
    'mobRespawnTicks deve ser um inteiro >= 0.',
  );
  assert(
    Number.isInteger(config.heroReviveTicks) && config.heroReviveTicks >= 0,
    'heroReviveTicks deve ser um inteiro >= 0.',
  );
  assert(
    Number.isFinite(config.variationMin) && config.variationMin > 0,
    'variationMin deve ser > 0.',
  );
  assert(
    Number.isFinite(config.variationMax) && config.variationMax >= config.variationMin,
    'variationMax deve ser >= variationMin.',
  );
  assert(
    Number.isInteger(config.maxTicksPerFight) && config.maxTicksPerFight > 0,
    'maxTicksPerFight deve ser um inteiro > 0.',
  );
  assert(
    Number.isFinite(config.xpVariation) && config.xpVariation >= 0 && config.xpVariation <= 1,
    'xpVariation deve estar em [0, 1].',
  );
  assert(
    config.xpCurve.maxLevel >= 1 && config.xpCurve.levels.length === config.xpCurve.maxLevel,
    'A curva de XP precisa ter uma entrada por nível, até maxLevel.',
  );
}

function validateCombatant(config: CombatantConfig, label: string): void {
  assert(
    Number.isFinite(config.maxHp) && config.maxHp > 0,
    `${label}: maxHp deve ser > 0.`,
  );
  assert(Number.isFinite(config.atk) && config.atk >= 0, `${label}: atk deve ser >= 0.`);
  assert(Number.isFinite(config.def) && config.def >= 0, `${label}: def deve ser >= 0.`);
  assert(
    Number.isInteger(config.attackIntervalTicks) && config.attackIntervalTicks > 0,
    `${label}: attackIntervalTicks deve ser um inteiro > 0.`,
  );
  assert(
    Number.isFinite(config.critChance) &&
      config.critChance >= 0 &&
      config.critChance <= 1,
    `${label}: critChance deve estar em [0, 1].`,
  );
  assert(
    Number.isFinite(config.critMultiplier) && config.critMultiplier > 0,
    `${label}: critMultiplier deve ser > 0.`,
  );
}

function assert(condition: boolean, message: string): asserts condition {
  if (!condition) {
    throw new Error(message);
  }
}
