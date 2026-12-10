import { describe, expect, it } from 'vitest';

import combatJson from '../data/combat.json';
import {
  COMBAT_SOURCE,
  createCombatConfig,
  DataValidationError,
  loadCombat,
  parseCombat,
  toHeroConfig,
} from '../src/data';
import { createSimulation, secondsToTicks } from '../src/sim';

describe('dados de combate (data/combat.json)', () => {
  it('carrega o herói, a semente e os parâmetros do arquivo', () => {
    const document = loadCombat();

    expect(document.defaultSeed).toBe(combatJson.defaultSeed);
    expect(document.hero).toEqual(combatJson.hero);
    expect(document.mobRespawnSeconds).toBe(1);
    expect(document.heroReviveSeconds).toBe(3);
    expect(document.variationMin).toBe(0.9);
    expect(document.variationMax).toBe(1.1);
    expect(document.maxSecondsPerFight).toBe(1000);
    expect(document.xpVariation).toBe(0.1);
  });

  it('converte os segundos do herói para ticks lógicos', () => {
    const hero = toHeroConfig(loadCombat().hero);

    expect(hero.maxHp).toBe(100);
    expect(hero.atk).toBe(10);
    expect(hero.def).toBe(0);
    expect(hero.attackIntervalTicks).toBe(secondsToTicks(1));
    expect(hero.critChance).toBe(0.1);
    expect(hero.critMultiplier).toBe(1.5);
  });

  it('monta a configuração completa com mobs e curva de XP dos JSON', () => {
    const document = loadCombat();
    const config = createCombatConfig();

    expect(config.seed).toBe(document.defaultSeed);
    expect(config.hero).toEqual(toHeroConfig(document.hero));
    expect(config.mobs.map((mob) => mob.id)).toEqual(['slime', 'goblin', 'orc']);
    expect(config.mobRespawnTicks).toBe(secondsToTicks(document.mobRespawnSeconds));
    expect(config.heroReviveTicks).toBe(secondsToTicks(document.heroReviveSeconds));
    expect(config.maxTicksPerFight).toBe(secondsToTicks(document.maxSecondsPerFight));
    expect(config.xpCurve.maxLevel).toBe(10);
    expect(config.xpCurve.levels).toHaveLength(10);
  });

  it('aceita uma semente explícita sem perder os demais dados', () => {
    const config = createCombatConfig({ seed: 7 });

    expect(config.seed).toBe(7);
    expect(config.mobs).toHaveLength(3);
  });

  it('monta uma simulação que emite eventos com os dados reais', () => {
    const simulation = createSimulation(createCombatConfig({ seed: 1 }));
    const events = simulation.run(500);

    expect(events.some((event) => event.type === 'attack')).toBe(true);
    expect(events.some((event) => event.type === 'damage')).toBe(true);
  });

  it('falha com arquivo, campo e motivo quando o dado é inválido', () => {
    const raw = structuredClone(combatJson);
    raw.hero.maxHp = 0;

    expect(() => parseCombat(raw, COMBAT_SOURCE)).toThrowError(DataValidationError);
    expect(() => parseCombat(raw, COMBAT_SOURCE)).toThrowError(
      /data\/combat\.json: hero\.maxHp: deve ser > 0/,
    );
  });

  it('rejeita variação invertida, segundos curtos e campos extras', () => {
    const inverted = structuredClone(combatJson);
    inverted.variationMax = 0.5;
    expect(() => parseCombat(inverted)).toThrowError(
      /variationMax: deve ser >= variationMin/,
    );

    const shortAttack = structuredClone(combatJson);
    shortAttack.hero.attackSeconds = 0.01;
    expect(() => parseCombat(shortAttack)).toThrowError(
      /hero\.attackSeconds: deve resultar em pelo menos 1 tick/,
    );

    const extra = structuredClone(combatJson) as Record<string, unknown>;
    extra.arena = 'floresta';
    expect(() => parseCombat(extra)).toThrowError(/data\/combat\.json/);
  });
});
