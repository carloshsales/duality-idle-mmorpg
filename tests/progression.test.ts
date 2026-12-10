import { describe, expect, it } from 'vitest';

import dropsJson from '../data/drops.json';
import xpJson from '../data/xp.json';
import {
  DataValidationError,
  DROPS_SOURCE,
  dropsSchema,
  loadDrops,
  loadMobConfigs,
  loadXp,
  parseDrops,
  parseXp,
  toDropItems,
  toXpCurve,
  XP_SOURCE,
  xpSchema,
} from '../src/data';
import {
  addItem,
  addItems,
  applyXp,
  buildXpCurve,
  createInventory,
  createProgressionState,
  createSimulation,
  itemCount,
  rollDrops,
  rollMobXp,
  simulate,
  xpToNextLevel,
  type CombatConfig,
  type CombatantConfig,
  type DropItem,
  type MobConfig,
  type ProgressionState,
} from '../src/sim';

const HERO: CombatantConfig = {
  maxHp: 100,
  atk: 10,
  def: 0,
  attackIntervalTicks: 10,
  critChance: 0.1,
  critMultiplier: 1.5,
};

function mob(overrides: Partial<MobConfig> = {}): MobConfig {
  return {
    id: 'slime',
    level: 1,
    maxHp: 30,
    atk: 4,
    def: 0,
    attackIntervalTicks: 15,
    critChance: 0,
    critMultiplier: 1,
    weight: 1,
    xp: 10,
    drops: [],
    ...overrides,
  };
}

function combatConfig(mobs: readonly MobConfig[], overrides: Partial<CombatConfig> = {}) {
  return {
    seed: 4242,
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
    ...overrides,
  } satisfies CombatConfig;
}

describe('curva de XP (data/xp.json)', () => {
  it('carrega a fórmula e monta xpParaProximo = round(base * nivel^exponent)', () => {
    const document = loadXp();

    expect(document.maxLevel).toBe(10);
    expect(document.curve).toEqual({ base: 30, exponent: 1.5 });

    const curve = toXpCurve(document);
    expect(curve.levels.map((entry) => entry.level)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10,
    ]);

    for (const entry of curve.levels) {
      const expected = entry.level === 10 ? 0 : Math.round(30 * entry.level ** 1.5);
      expect(entry.xpToNext).toBe(expected);
    }
  });

  it('falha com arquivo, campo e motivo quando o dado é inválido', () => {
    const raw = structuredClone(xpJson);
    raw.curve.base = -1;

    expect(() => parseXp(raw, XP_SOURCE)).toThrowError(DataValidationError);
    expect(() => parseXp(raw, XP_SOURCE)).toThrowError(
      /data\/xp\.json: curve\.base: deve ser >= 0/,
    );
  });

  it('rejeita curva inválida e campos extras', () => {
    const badMaxLevel = structuredClone(xpJson);
    badMaxLevel.maxLevel = 0;
    expect(() => parseXp(badMaxLevel)).toThrowError(/maxLevel: deve ser > 0/);

    const badExponent = structuredClone(xpJson);
    badExponent.curve.exponent = -2;
    expect(() => parseXp(badExponent)).toThrowError(/curve\.exponent: deve ser >= 0/);

    const extra = structuredClone(xpJson) as Record<string, unknown>;
    extra.bonus = 10;
    expect(() => parseXp(extra)).toThrowError(/data\/xp\.json/);
  });

  it('mudar a fórmula no documento muda a curva', () => {
    const document = loadXp();
    const faster = toXpCurve({ ...document, curve: { ...document.curve, base: 15 } });

    expect(faster.levels[0]?.xpToNext).toBe(15);
    expect(faster.levels[0]?.xpToNext).toBeLessThan(
      toXpCurve(document).levels[0]?.xpToNext ?? 0,
    );
  });
});

describe('progressão de nível', () => {
  const curve = toXpCurve(loadXp());

  it('sobe de nível quando o XP acumulado alcanza o necessário', () => {
    const result = applyXp(curve, createProgressionState(), 30);

    expect(result.state.level).toBe(2);
    expect(result.state.xpInLevel).toBe(0);
    expect(result.levelsGained).toEqual([2]);
  });

  it('fica no mesmo nível quando o XP não basta', () => {
    const result = applyXp(curve, createProgressionState(), 29);

    expect(result.state.level).toBe(1);
    expect(result.state.xpInLevel).toBe(29);
    expect(result.levelsGained).toEqual([]);
  });

  it('sobe vários níveis de uma vez e emite cada level gained', () => {
    const result = applyXp(curve, createProgressionState(), 30 + 85 + 156);

    expect(result.state.level).toBe(4);
    expect(result.state.xpInLevel).toBe(0);
    expect(result.levelsGained).toEqual([2, 3, 4]);
  });

  it('respeita o nível máximo e ignora XP extra', () => {
    const total = curve.levels
      .filter((entry) => entry.xpToNext > 0)
      .reduce((sum, entry) => sum + entry.xpToNext, 0);

    const result = applyXp(curve, createProgressionState(), total + 5_000);

    expect(result.state.level).toBe(curve.maxLevel);
    expect(result.state.xpInLevel).toBe(0);
    expect(result.levelsGained).toEqual([2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });

  it('o XP acumulado leva ao nível correto em qualquer ordem de ganhos', () => {
    const chunks = [10, 20, 5, 60, 15, 100];
    let state: ProgressionState = createProgressionState();

    for (const chunk of chunks) {
      state = applyXp(curve, state, chunk).state;
    }

    const total = chunks.reduce((sum, chunk) => sum + chunk, 0);

    // O nível esperado é o maior alcançável somando os custos de nível em ordem.
    let expectedLevel = 1;
    let spent = 0;
    for (const entry of curve.levels) {
      if (entry.xpToNext <= 0) {
        break;
      }
      if (spent + entry.xpToNext > total) {
        break;
      }
      spent += entry.xpToNext;
      expectedLevel = entry.level + 1;
    }

    expect(state.level).toBe(expectedLevel);
    expect(state.xp).toBe(total);
    expect(state.xpInLevel).toBe(total - spent);
  });

  it('xpToNextLevel devolve o custo do nível e falha em nível inexistente', () => {
    expect(xpToNextLevel(curve, 1)).toBe(30);
    expect(xpToNextLevel(curve, 10)).toBe(0);
    expect(() => xpToNextLevel(curve, 11)).toThrowError(/[Nn]ível 11 não existe/);
  });

  it('rollMobXp usa a variação com semente de forma determinística', () => {
    const a = rollMobXp(100, () => 0.5, 0.1);
    const b = rollMobXp(100, () => 0.5, 0.1);

    expect(a).toBe(b);
    expect(a).toBe(100);
    expect(rollMobXp(100, () => 0, 0.1)).toBe(90);
    expect(rollMobXp(100, () => 1, 0.1)).toBe(110);
  });

  it('rollMobXp recusa base ou variação inválidas', () => {
    expect(() => rollMobXp(-1, () => 0.5, 0.1)).toThrowError(/baseXp deve ser >= 0/);
    expect(() => rollMobXp(100, () => 0.5, 2)).toThrowError(
      /variation deve estar em \[0, 1\]/,
    );
  });
});

describe('buildXpCurve', () => {
  it('gera uma entrada por nível e zera o nível máximo', () => {
    const curve = buildXpCurve({ base: 30, exponent: 1.5 }, 4);

    expect(curve.maxLevel).toBe(4);
    expect(curve.levels.map((entry) => entry.level)).toEqual([1, 2, 3, 4]);
    expect(curve.levels.map((entry) => entry.xpToNext)).toEqual([30, 85, 156, 0]);
  });

  it('recusa parâmetros inválidos', () => {
    expect(() => buildXpCurve({ base: 30, exponent: 1.5 }, 0)).toThrowError(
      /maxLevel deve ser um inteiro >= 1/,
    );
    expect(() => buildXpCurve({ base: -1, exponent: 1.5 }, 10)).toThrowError(
      /base da curva de XP deve ser >= 0/,
    );
    expect(() => buildXpCurve({ base: 30, exponent: -1 }, 10)).toThrowError(
      /expoente da curva de XP deve ser >= 0/,
    );
  });
});

describe('drops (data/drops.json)', () => {
  it('carrega os itens com id, nome, grau e chance', () => {
    const document = loadDrops();

    expect(document.items.map((item) => item.id)).toEqual([
      'slime_gel',
      'goblin_ear',
      'orc_tusk',
    ]);
    expect(document.items[0]).toEqual({
      id: 'slime_gel',
      name: 'Gelo de Slime',
      rarity: 'comum',
      chance: 0.3,
    });
    expect(document.items[1]?.rarity).toBe('incomum');
    expect(document.items[2]?.rarity).toBe('raro');
  });

  it('falha com arquivo, campo e motivo quando o dado é inválido', () => {
    const raw = structuredClone(dropsJson);
    raw.items[0]!.chance = 5;

    expect(() => parseDrops(raw, DROPS_SOURCE)).toThrowError(DataValidationError);
    expect(() => parseDrops(raw, DROPS_SOURCE)).toThrowError(
      /data\/drops\.json: items\[0\]\.chance: deve ser <= 1/,
    );
  });

  it('rejeita grau inválido, id duplicado e campos extras', () => {
    const badRarity = structuredClone(dropsJson.items) as Array<Record<string, unknown>>;
    badRarity[0]!.rarity = 'lendario';
    expect(() => parseDrops({ items: badRarity })).toThrowError(/comum, incomum ou raro/);

    const duplicated = structuredClone(dropsJson);
    duplicated.items[1]!.id = 'slime_gel';
    expect(() => parseDrops(duplicated)).toThrowError(/id duplicado: "slime_gel"/);

    const extra = structuredClone(dropsJson) as Record<string, unknown>;
    extra.itens = [];
    expect(() => parseDrops(extra)).toThrowError(/data\/drops\.json/);
  });

  it('a mesma semente gera exatamente os mesmos drops', () => {
    const items = loadDrops().items;

    const first = rollDrops(items, seeded(7));
    const second = rollDrops(items, seeded(7));

    expect(first).toEqual(second);
    expect(first.length).toBeGreaterThan(0);
  });

  it('sementes diferentes podem gerar drops diferentes', () => {
    const items = loadDrops().items;

    const results = new Set<string>();
    for (const seed of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) {
      results.add(rollDrops(items, seeded(seed)).join(','));
    }

    expect(results.size).toBeGreaterThan(1);
  });

  it('respeita a chance: chance 0 nunca dropa e chance 1 sempre dropa', () => {
    const never: DropItem = {
      id: 'never',
      name: 'Nunca',
      rarity: 'comum',
      chance: 0,
    };
    const always: DropItem = {
      id: 'always',
      name: 'Sempre',
      rarity: 'raro',
      chance: 1,
    };

    const dropped = rollDrops([never, always], seeded(3));

    expect(dropped).toEqual([{ id: 'always', rarity: 'raro' }]);
  });

  it('toDropItems converte o documento para o formato da simulação', () => {
    expect(toDropItems(loadDrops())).toEqual(loadDrops().items);
  });
});

describe('inventário', () => {
  it('soma quantidades por item', () => {
    let inventory = createInventory();

    inventory = addItem(inventory, 'slime_gel');
    inventory = addItem(inventory, 'slime_gel');
    inventory = addItems(inventory, ['goblin_ear', 'goblin_ear', 'orc_tusk']);

    expect(itemCount(inventory, 'slime_gel')).toBe(2);
    expect(itemCount(inventory, 'goblin_ear')).toBe(2);
    expect(itemCount(inventory, 'orc_tusk')).toBe(1);
    expect(itemCount(inventory, 'desconhecido')).toBe(0);
  });

  it('não muta o inventário original', () => {
    const original = addItem(createInventory(), 'slime_gel');
    const next = addItem(original, 'slime_gel');

    expect(itemCount(original, 'slime_gel')).toBe(1);
    expect(itemCount(next, 'slime_gel')).toBe(2);
  });
});

describe('progressão e drops dentro da simulação', () => {
  it('emite levelUp quando o XP acumulado cruza o limite do nível', () => {
    const events = simulate(
      combatConfig([mob({ xp: 30 })], { xpCurve: toXpCurve(loadXp()) }),
      300,
    );

    const levelUps = events.filter((event) => event.type === 'levelUp');
    expect(levelUps.length).toBeGreaterThan(0);

    const first = levelUps[0];
    expect(first?.type).toBe('levelUp');
    if (first?.type === 'levelUp') {
      expect(first.newLevel).toBe(2);
    }
  });

  it('emite mobDeath antes do drop e do levelUp', () => {
    const events = simulate(
      combatConfig([
        mob({
          xp: 30,
          drops: [{ id: 'slime_gel', name: 'Gelo', rarity: 'comum', chance: 1 }],
        }),
      ]),
      300,
    );

    const deathIndex = events.findIndex((event) => event.type === 'mobDeath');
    const dropIndex = events.findIndex((event) => event.type === 'drop');
    const levelIndex = events.findIndex((event) => event.type === 'levelUp');

    expect(deathIndex).toBeGreaterThanOrEqual(0);
    expect(dropIndex).toBeGreaterThan(deathIndex);
    expect(levelIndex).toBeGreaterThan(dropIndex);
  });

  it('o nível do herói no estado bate com os eventos levelUp', () => {
    const config = combatConfig([mob({ xp: 12 })]);
    const simulation = createSimulation(config);
    const events = simulation.run(2_000);

    const levelUps = events.filter((event) => event.type === 'levelUp');
    const lastLevel = levelUps[levelUps.length - 1];

    expect(lastLevel).toBeDefined();
    if (lastLevel?.type === 'levelUp') {
      expect(simulation.state.progression.level).toBe(lastLevel.newLevel);
    }
  });

  it('acumula XP e drops no estado da simulação', () => {
    const config = combatConfig([
      mob({
        xp: 25,
        drops: [{ id: 'slime_gel', name: 'Gelo', rarity: 'comum', chance: 1 }],
      }),
    ]);
    const simulation = createSimulation(config);
    simulation.run(1_000);

    expect(simulation.state.progression.level).toBeGreaterThan(1);
    expect(simulation.state.progression.xp).toBeGreaterThan(0);
    expect(itemCount(simulation.state.inventory, 'slime_gel')).toBeGreaterThan(0);
  });

  it('a mesma semente gera a mesma progressão e o mesmo inventário', () => {
    const config = combatConfig([
      mob({
        xp: 25,
        drops: [
          { id: 'slime_gel', name: 'Gelo', rarity: 'comum', chance: 0.5 },
          { id: 'orc_tusk', name: 'Presa', rarity: 'raro', chance: 0.2 },
        ],
      }),
    ]);

    const first = createSimulation(config);
    const second = createSimulation(config);
    first.run(2_000);
    second.run(2_000);

    expect(first.state.progression).toEqual(second.state.progression);
    expect([...first.state.inventory.entries()]).toEqual([
      ...second.state.inventory.entries(),
    ]);
  });

  it('mudar o XP no mob muda a progressão final', () => {
    const low = combatConfig([mob({ xp: 5 })]);
    const high = combatConfig([mob({ xp: 100 })]);

    const lowEvents = simulate(low, 1_000);
    const highEvents = simulate(high, 1_000);

    const lowLevels = lowEvents.filter((event) => event.type === 'levelUp').length;
    const highLevels = highEvents.filter((event) => event.type === 'levelUp').length;

    expect(highLevels).toBeGreaterThan(lowLevels);
  });
});

describe('dados completos de mobs, XP e drops', () => {
  it('os mobs do JSON referenciam itens que existem em data/drops.json', () => {
    const itemIds = new Set(loadDrops().items.map((item) => item.id));
    const configs = loadMobConfigs();

    for (const config of configs) {
      for (const drop of config.drops) {
        expect(itemIds.has(drop.id)).toBe(true);
      }
    }
  });

  it('todo mob tem XP e drop configurados', () => {
    const configs = loadMobConfigs();

    for (const config of configs) {
      expect(config.xp).toBeGreaterThan(0);
      expect(config.drops.length).toBeGreaterThan(0);
    }
  });

  it('os schemas aceitam os arquivos reais do projeto', () => {
    expect(xpSchema.safeParse(xpJson).success).toBe(true);
    expect(dropsSchema.safeParse(dropsJson).success).toBe(true);
  });
});

function seeded(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
