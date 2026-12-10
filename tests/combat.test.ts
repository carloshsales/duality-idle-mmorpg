import { describe, expect, it } from 'vitest';

import {
  CombatSafetyError,
  buildXpCurve,
  createSimulation,
  mulberry32,
  rollDamage,
  secondsToTicks,
  simulate,
  TICK_MS,
} from '../src/sim';
import type { CombatConfig, CombatantConfig, MobConfig, SimEvent } from '../src/sim';

const HERO: CombatantConfig = {
  maxHp: 100,
  atk: 10,
  def: 0,
  attackIntervalTicks: secondsToTicks(1),
  critChance: 0.1,
  critMultiplier: 1.5,
};

const SLIME: MobConfig = {
  id: 'slime',
  level: 1,
  maxHp: 30,
  atk: 5,
  def: 1,
  attackIntervalTicks: secondsToTicks(1),
  critChance: 0,
  critMultiplier: 1.5,
  weight: 1,
  xp: 10,
  drops: [],
};

const CONFIG: CombatConfig = {
  seed: 12345,
  hero: HERO,
  heroGrowth: { hpPerLevel: 12, atkPerLevel: 2 },
  mobs: [SLIME],
  mobRespawnTicks: 10,
  heroReviveTicks: 30,
  variationMin: 0.9,
  variationMax: 1.1,
  maxTicksPerFight: 10_000,
  xpCurve: buildXpCurve({ base: 30, exponent: 1.5 }, 10),
  xpVariation: 0,
};

function damagesOf(events: readonly SimEvent[]) {
  return events.filter((event) => event.type === 'damage');
}

describe('tempo', () => {
  it('converte segundos para ticks lógicos', () => {
    expect(TICK_MS).toBe(100);
    expect(secondsToTicks(1)).toBe(10);
    expect(secondsToTicks(0.55)).toBe(6);
  });
});

describe('RNG e dano', () => {
  it('mulberry32 repete a sequência para a mesma semente', () => {
    const a = mulberry32(42);
    const b = mulberry32(42);
    const sequenceA = Array.from({ length: 20 }, () => a());
    const sequenceB = Array.from({ length: 20 }, () => b());

    expect(sequenceA).toEqual(sequenceB);
  });

  it('aplica o mínimo de 1 antes do crítico', () => {
    const attacker: CombatantConfig = {
      ...HERO,
      atk: 10,
      critChance: 1,
    };

    const roll = rollDamage(attacker, 1_000, mulberry32(7), { min: 1, max: 1 });

    expect(roll.crit).toBe(true);
    expect(roll.amount).toBe(2);
  });
});

describe('combate', () => {
  it('gera exatamente a mesma lista de eventos para a mesma semente', () => {
    const first = simulate(CONFIG, 600);
    const second = simulate(CONFIG, 600);

    expect(first.length).toBeGreaterThan(0);
    expect(first).toEqual(second);
  });

  it('muda a sequência quando a semente muda', () => {
    const first = simulate({ ...CONFIG, seed: 1 }, 600);
    const second = simulate({ ...CONFIG, seed: 2 }, 600);

    expect(first).not.toEqual(second);
  });

  it('nunca gera dano negativo e mantém o HP em zero ou mais', () => {
    const simulation = createSimulation(CONFIG);
    const events = simulation.run(600);
    const damages = damagesOf(events);

    expect(damages.length).toBeGreaterThan(0);
    for (const damage of damages) {
      expect(damage.amount).toBeGreaterThanOrEqual(1);
    }

    expect(simulation.state.hero.hp).toBeGreaterThanOrEqual(0);
    expect(simulation.state.hero.hp).toBeLessThanOrEqual(HERO.maxHp);
    if (simulation.state.mob !== null) {
      expect(simulation.state.mob.hp).toBeGreaterThanOrEqual(0);
      expect(simulation.state.mob.hp).toBeLessThanOrEqual(simulation.state.mob.maxHp);
    }
  });

  it('emite attack antes do damage correspondente, em ordem de tick', () => {
    const events = simulate(CONFIG, 600);
    let previousTick = 0;

    for (const [index, event] of events.entries()) {
      expect(event.tick).toBeGreaterThanOrEqual(previousTick);
      previousTick = event.tick;

      if (event.type !== 'damage') {
        continue;
      }

      const previous = events[index - 1];
      expect(previous?.type).toBe('attack');
      if (previous?.type === 'attack') {
        expect(previous.tick).toBe(event.tick);
        expect(previous.target).toBe(event.target);
      }
    }
  });

  it('encerra cada luta e espera o respawn para o próximo mob', () => {
    const events = simulate(CONFIG, 1_000);
    const deaths = events.filter((event) => event.type === 'mobDeath');

    expect(deaths.length).toBeGreaterThan(1);

    for (const [index, death] of events.entries()) {
      if (death.type !== 'mobDeath') {
        continue;
      }

      // O próximo ataque (do mob seguinte) só pode acontecer após o respawn.
      const nextAttack = events
        .slice(index + 1)
        .find((event) => event.type === 'attack' && event.source === 'hero');
      if (nextAttack !== undefined) {
        expect(nextAttack.tick).toBeGreaterThanOrEqual(
          death.tick + CONFIG.mobRespawnTicks,
        );
      }
    }
  });

  it('revive o herói com HP cheio e descarta o mob atual', () => {
    const fragileHero: CombatantConfig = {
      ...HERO,
      maxHp: 10,
      atk: 0,
      attackIntervalTicks: 100,
    };
    const brute: MobConfig = {
      ...SLIME,
      maxHp: 1_000,
      atk: 100,
      def: 1_000,
      attackIntervalTicks: 10,
    };
    const config: CombatConfig = {
      ...CONFIG,
      hero: fragileHero,
      mobs: [brute],
    };
    const simulation = createSimulation(config);

    const deathEvents = simulation.run(10);
    expect(deathEvents.some((event) => event.type === 'heroDeath')).toBe(true);
    expect(simulation.state.mob).toBeNull();

    simulation.run(CONFIG.heroReviveTicks - 1);
    expect(simulation.state.hero.hp).toBe(0);

    simulation.run(1);
    expect(simulation.state.hero.hp).toBe(fragileHero.maxHp);
    expect(simulation.state.mob).not.toBeNull();
  });

  it('interrompe a luta que ultrapassa o limite de segurança', () => {
    const config: CombatConfig = {
      ...CONFIG,
      hero: { ...HERO, atk: 0, attackIntervalTicks: 100 },
      mobs: [
        {
          ...SLIME,
          maxHp: 1_000,
          def: 1_000,
          attackIntervalTicks: 1_000,
        },
      ],
      maxTicksPerFight: 5,
    };

    expect(() => simulate(config, 50)).toThrow(CombatSafetyError);
  });

  it('emite drop e levelUp quando a mob dá XP e itens', () => {
    const events = simulate(
      {
        ...CONFIG,
        mobs: [
          {
            ...SLIME,
            xp: 30,
            drops: [{ id: 'slime_gel', name: 'Gelo', rarity: 'comum', chance: 1 }],
          },
        ],
      },
      600,
    );

    expect(events.some((event) => event.type === 'drop')).toBe(true);
    expect(events.some((event) => event.type === 'levelUp')).toBe(true);
  });
});
