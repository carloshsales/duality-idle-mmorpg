import { describe, expect, it } from 'vitest';

import combatJson from '../data/combat.json';
import mobsJson from '../data/mobs.json';
import xpJson from '../data/xp.json';
import {
  createCombatConfig,
  loadCombat,
  loadMobs,
  loadXp,
  parseCombat,
  parseMobs,
  parseXp,
  toMobConfig,
  toXpCurve,
} from '../src/data';
import { createSimulation, simulate, type CombatConfig } from '../src/sim';

/**
 * Alterar um número de balanceamento no `data/` precisa alterar a simulação.
 * Estes testes existem para travar essa contrato: se alguém voltar a hardcode
 * um valor no código, o teste falha.
 */

function configWith(
  overrides: {
    mobs?: ReturnType<typeof parseMobs>;
    xp?: ReturnType<typeof parseXp>;
    combat?: ReturnType<typeof parseCombat>;
  } = {},
): CombatConfig {
  const combat = overrides.combat ?? loadCombat();
  const mobs = (overrides.mobs ?? loadMobs()).map((mob) => toMobConfig(mob));
  const xp = overrides.xp ?? loadXp();

  return {
    seed: combat.defaultSeed,
    hero: {
      maxHp: combat.hero.maxHp,
      atk: combat.hero.atk,
      def: combat.hero.def,
      attackIntervalTicks: Math.round(combat.hero.attackSeconds * 10),
      critChance: combat.hero.critChance,
      critMultiplier: combat.hero.critMultiplier,
    },
    heroGrowth: {
      hpPerLevel: combat.heroGrowth.hpPerLevel,
      atkPerLevel: combat.heroGrowth.atkPerLevel,
    },
    mobs,
    mobRespawnTicks: Math.round(combat.mobRespawnSeconds * 10),
    heroReviveTicks: Math.round(combat.heroReviveSeconds * 10),
    variationMin: combat.variationMin,
    variationMax: combat.variationMax,
    maxTicksPerFight: Math.round(combat.maxSecondsPerFight * 10),
    xpCurve: toXpCurve(xp),
    xpVariation: combat.xpVariation,
  };
}

describe('mudar um valor no JSON altera a simulação', () => {
  it('mudar o HP do mob em data/mobs.json muda o resultado da luta', () => {
    const base = configWith();
    const tankyMobs = structuredClone(mobsJson);
    tankyMobs[0]!.hp = 300;
    const tanky = configWith({ mobs: parseMobs(tankyMobs) });

    const baseDeath = simulate(base, 400).find((event) => event.type === 'mobDeath');
    const tankyDeath = simulate(tanky, 400).find((event) => event.type === 'mobDeath');

    expect(baseDeath?.type).toBe('mobDeath');
    expect(tankyDeath?.type).toBe('mobDeath');
    if (baseDeath?.type === 'mobDeath' && tankyDeath?.type === 'mobDeath') {
      expect(tankyDeath.tick).toBeGreaterThan(baseDeath.tick);
    }
  });

  it('mudar o crítico do mob em data/mobs.json muda o dano', () => {
    const base = configWith();
    const critMobs = structuredClone(mobsJson);
    critMobs[0]!.critChance = 1;
    critMobs[0]!.critMultiplier = 3;
    const critty = configWith({ mobs: parseMobs(critMobs) });

    // O mob é a fonte do dano contra o herói: procuramos o evento de dano
    // cujo alvo é o herói.
    const baseDamage = simulate(base, 300).find(
      (event) => event.type === 'damage' && event.target === 'hero',
    );
    const critDamage = simulate(critty, 300).find(
      (event) => event.type === 'damage' && event.target === 'hero',
    );

    expect(baseDamage?.type).toBe('damage');
    expect(critDamage?.type).toBe('damage');
    if (baseDamage?.type === 'damage' && critDamage?.type === 'damage') {
      expect(critDamage.amount).toBeGreaterThan(baseDamage.amount);
      expect(critDamage.crit).toBe(true);
      expect(baseDamage.crit).toBe(false);
    }
  });

  it('mudar a fórmula da curva em data/xp.json muda o nível alcançado', () => {
    const base = configWith();
    const fasterXp = structuredClone(xpJson);
    fasterXp.curve.base = 5;
    const faster = configWith({ xp: parseXp(fasterXp) });

    const baseLevel = createSimulation(base)
      .run(2_000)
      .filter((e) => e.type === 'levelUp');
    const fasterLevel = createSimulation(faster)
      .run(2_000)
      .filter((e) => e.type === 'levelUp');

    expect(fasterLevel.length).toBeGreaterThan(baseLevel.length);
  });

  it('mudar o maxLevel em data/xp.json limita os níveis ganhos', () => {
    const limitedXp = structuredClone(xpJson);
    limitedXp.maxLevel = 3;
    const limited = configWith({ xp: parseXp(limitedXp) });

    const simulation = createSimulation(limited);
    const events = simulation.run(20_000);

    expect(simulation.state.progression.level).toBe(3);
    expect(events.some((event) => event.type === 'levelUp' && event.newLevel > 3)).toBe(
      false,
    );
  });

  it('mudar a variação de XP em data/combat.json muda o XP ganho', () => {
    const base = configWith();
    const noVariation = structuredClone(combatJson);
    noVariation.xpVariation = 0;
    const fixed = configWith({ combat: parseCombat(noVariation) });

    const baseSimulation = createSimulation(base);
    const fixedSimulation = createSimulation(fixed);
    baseSimulation.run(1_000);
    fixedSimulation.run(1_000);

    expect(baseSimulation.state.progression.xp).not.toBe(
      fixedSimulation.state.progression.xp,
    );
  });

  it('mudar o ATK do herói em data/combat.json muda o dano', () => {
    const base = configWith();
    const strongCombat = structuredClone(combatJson);
    strongCombat.hero.atk = 40;
    const strong = configWith({ combat: parseCombat(strongCombat) });

    const baseDamage = simulate(base, 200).find((event) => event.type === 'damage');
    const strongDamage = simulate(strong, 200).find((event) => event.type === 'damage');

    expect(baseDamage?.type).toBe('damage');
    expect(strongDamage?.type).toBe('damage');
    if (baseDamage?.type === 'damage' && strongDamage?.type === 'damage') {
      expect(strongDamage.amount).toBeGreaterThan(baseDamage.amount);
    }
  });

  it('a configuração montada pelo projeto usa os mesmos dados dos JSON', () => {
    const config = createCombatConfig();

    expect(config.hero.maxHp).toBe(loadCombat().hero.maxHp);
    expect(config.xpCurve.maxLevel).toBe(loadXp().maxLevel);
    expect(config.xpCurve.levels).toEqual(toXpCurve(loadXp()).levels);
    expect(config.mobs.map((mob) => mob.maxHp)).toEqual(loadMobs().map((mob) => mob.hp));
    expect(config.mobs.map((mob) => mob.critChance)).toEqual(
      loadMobs().map((mob) => mob.critChance),
    );
  });
});
