import { describe, expect, it } from 'vitest';

import mobsJson from '../data/mobs.json';
import {
  DataValidationError,
  loadMobConfigs,
  loadMobs,
  loadXp,
  MOBS_SOURCE,
  parseMobs,
  toMobConfig,
  toXpCurve,
} from '../src/data';
import {
  secondsToTicks,
  simulate,
  type CombatConfig,
  type CombatantConfig,
  type MobConfig,
} from '../src/sim';

const HERO: CombatantConfig = {
  maxHp: 100,
  atk: 10,
  def: 0,
  attackIntervalTicks: secondsToTicks(1),
  critChance: 0.1,
  critMultiplier: 1.5,
};

function combatConfig(mobs: readonly MobConfig[], seed = 12345): CombatConfig {
  return {
    seed,
    hero: HERO,
    heroGrowth: { hpPerLevel: 12, atkPerLevel: 2 },
    mobs,
    mobRespawnTicks: 10,
    heroReviveTicks: 30,
    variationMin: 0.9,
    variationMax: 1.1,
    maxTicksPerFight: 10_000,
    xpCurve: toXpCurve(loadXp()),
    xpVariation: 0,
  };
}

function slimeConfigs(raw: unknown): MobConfig[] {
  return parseMobs(raw)
    .filter((mob) => mob.id === 'slime')
    .map((mob) => toMobConfig(mob));
}

describe('dados dos mobs', () => {
  it('carrega os 3 mobs (fácil, médio, difícil) do JSON', () => {
    const mobs = loadMobs();
    const configs = loadMobConfigs();

    expect(mobs.map((mob) => mob.id)).toEqual(['slime', 'goblin', 'orc']);
    expect(mobs[0]).toMatchObject({
      name: 'Slime',
      level: 1,
      hp: 30,
      atk: 4,
      def: 0,
      attackSeconds: 1.5,
      xp: 10,
      spawnWeight: 60,
    });
    expect(mobs[1]).toMatchObject({ name: 'Goblin', level: 3, hp: 60, spawnWeight: 30 });
    expect(mobs[2]).toMatchObject({ name: 'Orc', level: 5, hp: 140, spawnWeight: 10 });

    expect(configs).toEqual([
      {
        id: 'slime',
        level: 1,
        maxHp: 30,
        atk: 4,
        def: 0,
        attackIntervalTicks: 15,
        critChance: 0,
        critMultiplier: 1,
        weight: 60,
        xp: 10,
        drops: [{ id: 'slime_gel', name: 'Gelo de Slime', rarity: 'comum', chance: 0.3 }],
      },
      {
        id: 'goblin',
        level: 3,
        maxHp: 60,
        atk: 8,
        def: 1,
        attackIntervalTicks: 12,
        critChance: 0,
        critMultiplier: 1,
        weight: 30,
        xp: 25,
        drops: [
          { id: 'goblin_ear', name: 'Orelha de Goblin', rarity: 'incomum', chance: 0.08 },
        ],
      },
      {
        id: 'orc',
        level: 5,
        maxHp: 140,
        atk: 14,
        def: 3,
        attackIntervalTicks: 15,
        critChance: 0,
        critMultiplier: 1,
        weight: 10,
        xp: 70,
        drops: [{ id: 'orc_tusk', name: 'Presa de Orc', rarity: 'raro', chance: 0.01 }],
      },
    ]);
  });

  it('falha com arquivo, campo e motivo quando o dado é inválido', () => {
    const raw = structuredClone(mobsJson);
    raw[0]!.hp = 0;

    expect(() => parseMobs(raw, 'data/mobs.json')).toThrowError(DataValidationError);
    expect(() => parseMobs(raw, 'data/mobs.json')).toThrowError(
      /data\/mobs\.json: \[0\]\.hp: deve ser > 0/,
    );
  });

  it('rejeita campos desconhecidos e ids duplicados', () => {
    const extraField = structuredClone(mobsJson) as Array<Record<string, unknown>>;
    extraField[0]!.velocidade = 3;
    expect(() => parseMobs(extraField)).toThrowError(/\[0\]/);

    const duplicated = structuredClone(mobsJson);
    duplicated[1]!.id = 'slime';
    expect(() => parseMobs(duplicated)).toThrowError(/id duplicado: "slime"/);
  });

  it('mudar o HP de um mob no JSON altera o resultado da luta', () => {
    const normal = slimeConfigs(mobsJson);

    const tankyRaw = structuredClone(mobsJson);
    tankyRaw[0]!.hp = 60;
    const tanky = slimeConfigs(tankyRaw);

    const normalEvents = simulate(combatConfig(normal), 200);
    const tankyEvents = simulate(combatConfig(tanky), 200);

    expect(normalEvents).not.toEqual(tankyEvents);

    const normalDeath = normalEvents.find((event) => event.type === 'mobDeath');
    const tankyDeath = tankyEvents.find((event) => event.type === 'mobDeath');

    expect(normalDeath).toBeDefined();
    expect(tankyDeath).toBeDefined();
    if (normalDeath?.type === 'mobDeath' && tankyDeath?.type === 'mobDeath') {
      expect(normalDeath.tick).toBeLessThan(tankyDeath.tick);
    }
  });

  it('usa o caminho padrão data/mobs.json na mensagem de erro', () => {
    expect(() => parseMobs({ mobs: [] })).toThrowError(new RegExp(MOBS_SOURCE));
  });
});
