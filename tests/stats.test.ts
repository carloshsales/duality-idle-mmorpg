import { describe, expect, it } from 'vitest';

import {
  attackIntervalSeconds,
  computeStats,
  heroStatsAtLevel,
  levelModifiers,
  MAX_CRIT_CHANCE,
  MIN_ATK,
  MIN_ATTACK_SPEED,
  MIN_DEF,
  MIN_HP,
  type CombatantConfig,
  type ModifierType,
  type StatModifier,
  type StatName,
  type Stats,
} from '../src/sim';

/** Base do herói nível 1, conforme a spec e `data/combat.json`. */
const BASE: Stats = {
  hp: 100,
  atk: 10,
  def: 0,
  attackSpeed: 1,
  critChance: 0.1,
  critMult: 1.5,
};

const HERO_CONFIG: CombatantConfig = {
  maxHp: BASE.hp,
  atk: BASE.atk,
  def: BASE.def,
  attackIntervalTicks: 10,
  critChance: BASE.critChance,
  critMultiplier: BASE.critMult,
};

const GROWTH = { hpPerLevel: 12, atkPerLevel: 2 };

function modifier(
  stat: StatName,
  type: ModifierType,
  value: number,
  source = 'test',
): StatModifier {
  return { stat, type, value, source };
}

describe('computeStats', () => {
  it('sem modificadores devolve os stats base sem alterá-los', () => {
    const base = Object.freeze({ ...BASE });
    const result = computeStats(base);

    expect(result).toEqual(BASE);
    expect(base).toEqual(BASE);
  });

  it('flat soma ao valor base', () => {
    const result = computeStats(BASE, [
      modifier('atk', 'flat', 5),
      modifier('atk', 'flat', 2.5),
    ]);

    expect(result.atk).toBe(17.5);
  });

  it('increased somam entre si antes de multiplicar', () => {
    const result = computeStats(BASE, [
      modifier('atk', 'increased', 0.25),
      modifier('atk', 'increased', 0.25),
    ]);

    expect(result.atk).toBe(15);
  });

  it('more multiplicam entre si, um fator por modificador', () => {
    const result = computeStats(BASE, [
      modifier('atk', 'more', 0.5),
      modifier('atk', 'more', 0.25),
    ]);

    expect(result.atk).toBe(18.75);
  });

  it('aplica a fórmula (base + Σflat) × (1 + Σincreased) × Π(1 + more)', () => {
    const result = computeStats(BASE, [
      modifier('atk', 'flat', 5),
      modifier('atk', 'increased', 0.5),
      modifier('atk', 'increased', 0.5),
      modifier('atk', 'more', 0.5),
      modifier('atk', 'more', 0.5),
    ]);

    // (10 + 5) × (1 + 0.5 + 0.5) × (1.5 × 1.5) = 67.5
    expect(result.atk).toBe(67.5);
  });

  it('cada stat usa só os modificadores do próprio stat', () => {
    const result = computeStats(BASE, [
      modifier('atk', 'flat', 5),
      modifier('atk', 'increased', 0.5),
      modifier('atk', 'more', 0.5),
    ]);

    expect(result.hp).toBe(BASE.hp);
    expect(result.def).toBe(BASE.def);
    expect(result.attackSpeed).toBe(BASE.attackSpeed);
    expect(result.critChance).toBe(BASE.critChance);
    expect(result.critMult).toBe(BASE.critMult);
    expect(result.atk).not.toBe(BASE.atk);
  });

  it('a ordem das fontes não altera o resultado', () => {
    const modifiers: StatModifier[] = [
      modifier('atk', 'flat', 0.1),
      modifier('atk', 'flat', 0.2),
      modifier('atk', 'flat', 0.3),
      modifier('atk', 'increased', 0.1),
      modifier('atk', 'increased', 0.2),
      modifier('atk', 'increased', 0.3),
      modifier('atk', 'more', 0.1),
      modifier('atk', 'more', 0.2),
      modifier('atk', 'more', 0.3),
      modifier('hp', 'flat', -0.1),
      modifier('hp', 'more', 0.1),
      modifier('hp', 'more', 0.2),
      modifier('critChance', 'flat', 0.1),
      modifier('critChance', 'increased', 0.1),
    ];

    const reference = computeStats(BASE, modifiers);
    const permutation = [12, 3, 0, 9, 5, 1, 13, 7, 2, 11, 4, 10, 6, 8];

    expect(computeStats(BASE, [...modifiers].reverse())).toEqual(reference);
    expect(computeStats(BASE, [...modifiers.slice(7), ...modifiers.slice(0, 7)])).toEqual(
      reference,
    );
    expect(
      computeStats(
        BASE,
        permutation.map((index) => modifiers[index]!),
      ),
    ).toEqual(reference);
  });

  it('é determinística e não muta as entradas', () => {
    const base = Object.freeze({ ...BASE });
    const modifiers = Object.freeze([
      modifier('atk', 'increased', 0.3),
      modifier('atk', 'flat', 0.2),
      modifier('atk', 'more', 0.1),
    ]);
    const snapshot = modifiers.map((entry) => ({ ...entry }));

    const first = computeStats(base, modifiers);
    const second = computeStats(base, modifiers);

    expect(second).toEqual(first);
    expect(base).toEqual(BASE);
    expect(modifiers).toEqual(snapshot);
  });

  it('aplica os limites de attackSpeed, critChance, def, hp e atk', () => {
    const result = computeStats(
      { hp: 100, atk: 10, def: 0, attackSpeed: 1, critChance: 0.1, critMult: 1.5 },
      [
        modifier('hp', 'flat', -1_000),
        modifier('atk', 'increased', -1),
        modifier('def', 'flat', -10),
        modifier('attackSpeed', 'more', -1),
        modifier('critChance', 'flat', 1),
      ],
    );

    expect(result.hp).toBe(MIN_HP);
    expect(result.atk).toBe(MIN_ATK);
    expect(result.def).toBe(MIN_DEF);
    expect(result.attackSpeed).toBe(MIN_ATTACK_SPEED);
    expect(result.critChance).toBe(MAX_CRIT_CHANCE);
  });

  it('limita a chance de crítico também pelo piso zero', () => {
    const result = computeStats(BASE, [modifier('critChance', 'flat', -0.5)]);

    expect(result.critChance).toBe(0);
  });

  it('aplica os limites depois de todos os modificadores', () => {
    const result = computeStats(BASE, [
      modifier('hp', 'flat', 500),
      modifier('hp', 'more', -1),
      modifier('attackSpeed', 'increased', -0.9),
    ]);

    expect(result.hp).toBe(MIN_HP);
    expect(result.attackSpeed).toBe(MIN_ATTACK_SPEED);
  });
});

describe('attackIntervalSeconds', () => {
  it('divide o intervalo base pela velocidade de ataque', () => {
    expect(attackIntervalSeconds(1, 1)).toBe(1);
    expect(attackIntervalSeconds(1, 2)).toBe(0.5);
    expect(attackIntervalSeconds(1.5, 0.5)).toBe(3);
  });

  it('usa o attackSpeed final calculado por computeStats', () => {
    const stats = computeStats(BASE, [modifier('attackSpeed', 'increased', 1)]);

    expect(stats.attackSpeed).toBe(2);
    expect(attackIntervalSeconds(1, stats.attackSpeed)).toBe(0.5);
  });
});

describe('levelModifiers', () => {
  it('não gera modificadores no nível 1', () => {
    expect(levelModifiers(GROWTH, 1)).toEqual([]);
  });

  it('transforma o crescimento por nível em modificadores flat com fonte "level"', () => {
    expect(levelModifiers(GROWTH, 3)).toEqual([
      { stat: 'hp', type: 'flat', value: 24, source: 'level' },
      { stat: 'atk', type: 'flat', value: 4, source: 'level' },
    ]);
  });

  it('recusa nível inválido', () => {
    expect(() => levelModifiers(GROWTH, 0)).toThrowError(
      /level deve ser um inteiro >= 1/,
    );
    expect(() => levelModifiers(GROWTH, 1.5)).toThrowError(
      /level deve ser um inteiro >= 1/,
    );
  });

  it('gera os mesmos stats de hp e atk que heroStatsAtLevel', () => {
    for (const level of [1, 2, 5, 10]) {
      const stats = computeStats(BASE, levelModifiers(GROWTH, level));
      const expected = heroStatsAtLevel(HERO_CONFIG, GROWTH, level);

      expect(stats.hp).toBe(expected.maxHp);
      expect(stats.atk).toBe(expected.atk);
    }
  });
});
