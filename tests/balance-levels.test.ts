import { describe, expect, it } from 'vitest';

import {
  buildBalanceTable,
  configForCell,
  HERO_LEVELS,
  runFight,
  seedForCell,
} from '../scripts/balance/table';
import { formatBalanceTable } from '../scripts/balance/format';
import { createCombatConfig, loadCombat } from '../src/data';
import { createSimulation, heroStatsAtLevel } from '../src/sim';
import type { CombatConfig } from '../src/sim';

/**
 * Contrato do script de balanceamento (DIMO-12).
 *
 * - A tabela sai da mesma simulação do jogo (`createSimulation` de `src/sim`)
 *   e da mesma configuração dos dados (`createCombatConfig`).
 * - A mesma semente gera exatamente a mesma tabela.
 * - A saída cabe em ~25 linhas.
 */

describe('tabela de balanceamento por nível do herói', () => {
  it('a saída cabe em ~25 linhas', () => {
    const base = createCombatConfig();
    const cells = buildBalanceTable(base, HERO_LEVELS, 20);
    const lines = formatBalanceTable(cells);

    // 2 linhas de cabeçalho + 1 por combinação mob × nível.
    expect(lines.length).toBe(2 + base.mobs.length * HERO_LEVELS.length);
    expect(lines.length).toBeLessThanOrEqual(25);
  });

  it('cobre cada mob nos níveis pedidos', () => {
    const base = createCombatConfig();
    const cells = buildBalanceTable(base, HERO_LEVELS, 5);

    expect([...new Set(cells.map((cell) => cell.heroLevel))]).toEqual([1, 3, 5, 7, 10]);
    for (const mob of base.mobs) {
      const rows = cells.filter((cell) => cell.mobId === mob.id);
      expect(rows.map((cell) => cell.heroLevel)).toEqual([...HERO_LEVELS]);
    }
  });

  it('a mesma semente gera a mesma tabela', () => {
    const base = createCombatConfig();
    const first = buildBalanceTable(base, [1, 10], 30);
    const second = buildBalanceTable(base, [1, 10], 30);

    expect(second).toEqual(first);
  });

  it('a semente base muda a tabela', () => {
    const base = createCombatConfig();
    const other = createCombatConfig({ seed: base.seed + 1 });
    const first = buildBalanceTable(base, [3], 30);
    const second = buildBalanceTable(other, [3], 30);

    expect(second).not.toEqual(first);
  });

  it('as taxas ficam dentro de [0, 1] e os tempos são positivos', () => {
    const base = createCombatConfig();
    const cells = buildBalanceTable(base, [1, 10], 20);

    for (const cell of cells) {
      expect(cell.winRate).toBeGreaterThanOrEqual(0);
      expect(cell.winRate).toBeLessThanOrEqual(1);
      expect(cell.avgSeconds).toBeGreaterThan(0);
    }
  });

  it('usa a mesma simulação do jogo: a luta do script bate com a da simulação', () => {
    const base = createCombatConfig();
    const mob = base.mobs[0]!;
    const seed = seedForCell(base, mob, 3);
    const config = configForCell(base, mob, 3, seed);

    // Mesma configuração, mesma semente: a simulação do jogo dá o mesmo
    // desfecho e o mesmo número de ticks que o script.
    const simulation = createSimulation(config);
    let ticks = 0;
    let mobDeathTick: number | null = null;
    let heroDeathTick: number | null = null;

    while (ticks < config.maxTicksPerFight) {
      const events = simulation.step();
      ticks += 1;
      if (events.some((event) => event.type === 'mobDeath')) {
        mobDeathTick = ticks;
        break;
      }
      if (events.some((event) => event.type === 'heroDeath')) {
        heroDeathTick = ticks;
        break;
      }
    }

    const result = runFight(config);
    expect(result.ticks).toBe(ticks);
    expect(result.win).toBe(mobDeathTick !== null);
    expect(heroDeathTick === null || mobDeathTick === null).toBe(true);
  });

  it('a configuração do herói cresce com o nível segundo os dados', () => {
    const base = createCombatConfig();
    const document = loadCombat();

    const level1 = heroStatsAtLevel(base.hero, base.heroGrowth, 1);
    const level5 = heroStatsAtLevel(base.hero, base.heroGrowth, 5);

    expect(level1.maxHp).toBe(base.hero.maxHp);
    expect(level1.atk).toBe(base.hero.atk);
    expect(level5.maxHp).toBe(base.hero.maxHp + document.heroGrowth.hpPerLevel * 4);
    expect(level5.atk).toBe(base.hero.atk + document.heroGrowth.atkPerLevel * 4);
  });

  it('a tabela do script sai da configuração real do jogo', () => {
    const base: CombatConfig = createCombatConfig();
    const cells = buildBalanceTable(base, [1], 5);

    expect(cells).toHaveLength(base.mobs.length);
    expect(cells[0]?.mobId).toBe(base.mobs[0]?.id);
  });
});
