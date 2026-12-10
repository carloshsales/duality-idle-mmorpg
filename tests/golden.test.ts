import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import {
  buildXpCurve,
  createSimulation,
  secondsToTicks,
  simulate,
  type CombatConfig,
  type CombatantConfig,
  type MobConfig,
  type SimEvent,
  type SimState,
} from '../src/sim';
import { createCombatConfig, loadXp, toXpCurve } from '../src/data';

/**
 * Teste golden: a mesma semente tem que produzir exatamente a mesma lista de
 * eventos, antes e depois de qualquer refatoração.
 *
 * O arquivo `tests/golden/events.json` foi gravado com a implementação
 * anterior à refatoração dos módulos de erro e validação (DIMO-9). Se alguém
 * mexer na ordem de consumo do RNG ou na lógica de combate, este teste falha.
 *
 * Para regerar o golden (só quando a mudança for intencional):
 *   node scripts/capture-golden.js
 */

const GOLDEN_PATH = fileURLToPath(new URL('./golden/events.json', import.meta.url));

interface Golden {
  readonly cases: Readonly<Record<string, readonly SimEvent[]>>;
  readonly state: Omit<SimState, 'inventory'> & {
    readonly inventory: Readonly<Record<string, number>>;
  };
  readonly xpCurve: ReturnType<typeof toXpCurve>;
}

const golden = JSON.parse(readFileSync(GOLDEN_PATH, 'utf8')) as Golden;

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

const FIXED: CombatConfig = {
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

describe('teste golden (mesma semente = mesma lista de eventos)', () => {
  it('reproduz a lista de eventos gravada para a seed 12345', () => {
    expect(simulate(FIXED, 600)).toEqual(golden.cases.fixed_seed_12345_600ticks);
  });

  it('reproduz a lista de eventos gravada para a seed 1', () => {
    expect(simulate({ ...FIXED, seed: 1 }, 600)).toEqual(
      golden.cases.fixed_seed_1_600ticks,
    );
  });

  it('reproduz a lista de eventos gravada para a seed 2', () => {
    expect(simulate({ ...FIXED, seed: 2 }, 1_200)).toEqual(
      golden.cases.fixed_seed_2_1200ticks,
    );
  });

  it('reproduz a lista de eventos gravada com a configuração real do jogo', () => {
    expect(simulate(createCombatConfig(), 1_500)).toEqual(
      golden.cases.real_config_1500ticks,
    );
  });

  it('reproduz o estado final gravado (herói, mob, progressão e inventário)', () => {
    const simulation = createSimulation({ ...FIXED, seed: 99 });
    simulation.run(800);

    const state = simulation.state;
    expect(state.hero).toEqual(golden.state.hero);
    expect(state.mob).toEqual(golden.state.mob);
    expect(state.progression).toEqual(golden.state.progression);
    expect(Object.fromEntries(state.inventory)).toEqual(golden.state.inventory);
  });

  it('reproduz a curva de XP derivada dos JSON', () => {
    expect(toXpCurve(loadXp())).toEqual(golden.xpCurve);
  });
});
