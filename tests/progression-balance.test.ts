import { describe, expect, it } from 'vitest';

import { loadMobConfigs, loadXp, toXpCurve } from '../src/data';
import { createSimulation, secondsToTicks } from '../src/sim';
import type { CombatConfig } from '../src/sim';

const HERO = {
  maxHp: 100,
  atk: 10,
  def: 0,
  attackIntervalTicks: secondsToTicks(1),
  critChance: 0.1,
  critMultiplier: 1.5,
};

function realConfig(overrides: Partial<CombatConfig> = {}): CombatConfig {
  return {
    seed: 99,
    hero: HERO,
    heroGrowth: { hpPerLevel: 12, atkPerLevel: 2 },
    mobs: loadMobConfigs(),
    mobRespawnTicks: 10,
    heroReviveTicks: 30,
    variationMin: 0.9,
    variationMax: 1.1,
    maxTicksPerFight: 10_000,
    xpCurve: toXpCurve(loadXp()),
    xpVariation: 0,
    ...overrides,
  };
}

describe('progressão com os dados reais do projeto', () => {
  it('a curva de XP sai da fórmula do JSON', () => {
    const document = loadXp();
    const curve = toXpCurve(document);

    expect(curve.maxLevel).toBe(document.maxLevel);
    expect(curve.levels).toHaveLength(document.maxLevel);

    for (const entry of curve.levels) {
      const expected =
        entry.level === document.maxLevel
          ? 0
          : Math.round(document.curve.base * entry.level ** document.curve.exponent);
      expect(entry.xpToNext).toBe(expected);
    }
  });

  it('os mobs reais emitem levelUp e drops', () => {
    const simulation = createSimulation(realConfig());
    const events = simulation.run(10_000);

    const levelUps = events.filter((event) => event.type === 'levelUp');
    const drops = events.filter((event) => event.type === 'drop');

    expect(levelUps.length).toBeGreaterThan(0);
    expect(drops.length).toBeGreaterThan(0);
  });

  it('a mesma semente com os dados reais dá o mesmo nível e inventário', () => {
    const first = createSimulation(realConfig());
    const second = createSimulation(realConfig());
    first.run(5_000);
    second.run(5_000);

    expect(first.state.progression).toEqual(second.state.progression);
    expect([...first.state.inventory.entries()]).toEqual([
      ...second.state.inventory.entries(),
    ]);
  });
});
