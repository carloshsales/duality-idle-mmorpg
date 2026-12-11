import { describe, expect, it } from 'vitest';

import {
  buildXpCurve,
  combatantFromStats,
  computeStats,
  createSimulation,
  heroStatsAtLevel,
  levelModifiers,
  secondsToTicks,
  simulate,
  statsFromCombatant,
  type CombatConfig,
  type CombatantConfig,
  type MobConfig,
  type StatModifier,
} from '../src/sim';

/**
 * Integração da camada de stats com o combate: o herói nasce a partir de
 * `computeStats` e os modificadores (crescimento, árvore) afetam o combate.
 *
 * O golden test continua garantindo que, sem modificadores extras, a luta é
 * idêntica à do Marco 1.
 */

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

function modifier(
  stat: StatModifier['stat'],
  type: StatModifier['type'],
  value: number,
): StatModifier {
  return { stat, type, value, source: 'test' };
}

describe('combate usa os stats finais de computeStats', () => {
  it('aplica os modificadores extras do herói', () => {
    const heroModifiers = [
      modifier('atk', 'flat', 5),
      modifier('atk', 'increased', 0.5),
      modifier('critChance', 'flat', 1),
    ];
    const simulation = createSimulation({ ...CONFIG, heroModifiers });
    const expected = computeStats(statsFromCombatant(HERO), heroModifiers);

    expect(simulation.state.hero.atk).toBe(expected.atk);
    expect(simulation.state.hero.critChance).toBe(expected.critChance);
  });

  it('sem modificadores extras, os stats são os do herói base', () => {
    const simulation = createSimulation(CONFIG);
    const expected = computeStats(statsFromCombatant(HERO));

    expect(simulation.state.hero.atk).toBe(expected.atk);
    expect(simulation.state.hero.maxHp).toBe(expected.hp);
    expect(simulation.state.hero.attackIntervalTicks).toBe(HERO.attackIntervalTicks);
  });

  it('attackSpeed encurta o intervalo de ataque do combate', () => {
    const simulation = createSimulation({
      ...CONFIG,
      heroModifiers: [modifier('attackSpeed', 'increased', 1)],
    });

    expect(simulation.state.hero.attackIntervalTicks).toBe(secondsToTicks(0.5));

    const events = simulation.run(60);
    const firstHeroAttack = events.find(
      (event) => event.type === 'attack' && event.source === 'hero',
    );
    expect(firstHeroAttack?.type).toBe('attack');
    if (firstHeroAttack?.type === 'attack') {
      expect(firstHeroAttack.intervalTicks).toBe(secondsToTicks(0.5));
    }
  });

  it('modificadores extras mudam a simulação de forma determinística', () => {
    const config: CombatConfig = {
      ...CONFIG,
      heroModifiers: [modifier('atk', 'more', 1)],
    };

    expect(simulate(config, 600)).toEqual(simulate(config, 600));
  });
});

describe('conversão entre stats e configuração', () => {
  it('ida e volta preserva os valores do herói sem modificadores', () => {
    const stats = computeStats(statsFromCombatant(HERO));
    expect(combatantFromStats(stats, HERO)).toEqual(HERO);
  });

  it('o crescimento por nível continua igual ao dos dados', () => {
    const level = 5;
    const stats = computeStats(statsFromCombatant(HERO), levelModifiers(CONFIG.heroGrowth, level));

    expect(heroStatsAtLevel(HERO, CONFIG.heroGrowth, level)).toMatchObject({
      maxHp: stats.hp,
      atk: stats.atk,
      attackIntervalTicks: HERO.attackIntervalTicks,
    });
  });
});
