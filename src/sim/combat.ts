import { rollDamage } from './damage';
import { addItems, createInventory, rollDrops, type Inventory } from './drops';
import { createHero, createMob, pickMob } from './entities';
import {
  applyXp,
  createProgressionState,
  heroStatsAtLevel,
  rollMobXp,
  type ProgressionState,
} from './progression';
import { mulberry32, type Rng } from './rng';
import type {
  CombatConfig,
  CombatantState,
  DropItem,
  EntityKind,
  HeroState,
  MobState,
  SimEvent,
  SimState,
} from './types';
import { assert, validateCombatConfig, validateProgressionState } from './validation';

/** Erro lançado quando uma luta ultrapassa o limite de segurança de ticks. */
export class CombatSafetyError extends Error {
  readonly elapsedTicks: number;
  readonly maxTicksPerFight: number;

  constructor(elapsedTicks: number, maxTicksPerFight: number) {
    super(`Luta excedeu o limite de segurança de ${maxTicksPerFight} ticks (${elapsedTicks} ticks).`);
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
  private progression: ProgressionState;
  private inventory: Inventory;

  constructor(config: CombatConfig) {
    validateCombatConfig(config);

    this.config = config;
    this.rng = mulberry32(config.seed);
    this.progression = config.initialProgression ?? createProgressionState();
    if (config.initialProgression) {
      validateProgressionState(config.xpCurve, this.progression);
    }
    this.inventory = config.initialInventory ?? createInventory();
    if (config.initialInventory) {
      for (const [id, count] of this.inventory.entries()) {
        assert(typeof id === 'string' && id.length > 0, 'inventory: id de item inválido.');
        assert(Number.isInteger(count) && count > 0, `inventory[${id}]: quantidade deve ser inteiro > 0.`);
      }
    }
    this.hero = createHero(
      heroStatsAtLevel(config.hero, config.heroGrowth, this.progression.level, config.heroModifiers),
    );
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
    assert(Number.isInteger(totalTicks) && totalTicks >= 0, 'totalTicks deve ser um inteiro >= 0.');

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
        const rewards = this.grantRewards(deadMob, tick);
        events.push({
          type: 'mobDeath',
          tick,
          mobId: deadMob.mobId,
          mobLevel: deadMob.level,
          xp: rewards.xp,
        });
        events.push(...rewards.events);
        this.mob = null;
        this.nextMobTick = tick + this.config.mobRespawnTicks;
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

    events.push({
      type: 'attack',
      tick: this.tick,
      source,
      target: targetKind,
      intervalTicks: attacker.attackIntervalTicks,
    });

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
      source,
    });
  }

  /**
   * Sorteia e aplica as recompensas da mob derrotada.
   *
   * A ordem de consumo do RNG é: primeiro os drops, depois o XP. O evento
   * `mobDeath` é emitido pelo chamador, antes dos eventos de drop e levelUp.
   */
  private grantRewards(deadMob: MobState, tick: number): { xp: number; events: SimEvent[] } {
    const events: SimEvent[] = [];
    const drops = rollDrops(this.dropsOf(deadMob.mobId), this.rng);
    for (const item of drops) {
      events.push({ type: 'drop', tick, itemId: item.id, rarity: item.rarity });
    }
    if (drops.length > 0) {
      this.inventory = addItems(
        this.inventory,
        drops.map((item) => item.id),
      );
    }

    const xpGained = rollMobXp(this.xpOf(deadMob.mobId), this.rng, this.config.xpVariation);
    const result = applyXp(this.config.xpCurve, this.progression, xpGained);
    this.progression = result.state;

    for (const newLevel of result.levelsGained) {
      events.push({ type: 'levelUp', tick, newLevel });
    }

    return { xp: xpGained, events };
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
