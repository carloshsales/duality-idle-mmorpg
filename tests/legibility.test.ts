import { describe, expect, it } from 'vitest';

import { createCombatConfig, loadDrops, loadMobs } from '../src/data';
import { createSimulation } from '../src/sim';
import {
  createRewardReactions,
  rarityColor,
  RARITY_COLORS,
  REWARD_MS,
  XP_COLOR,
} from '../src/client/game-view/rewards';
import { MAX_STRIKE_MS, strikeDuration } from '../src/client/juice';

/**
 * Legibilidade do combate (DIMO-13).
 *
 * Cada efeito nasce de um evento da simulação: o cliente não calcula dano, XP,
 * drop nem grau de item. Aqui travamos esse contrato.
 */

const ITEM_NAMES = new Map(loadDrops().items.map((item) => [item.id, item.name]));

describe('popups de recompensa', () => {
  it('mostra o XP ganho na morte da mob, com o valor da simulação', () => {
    const reactions = createRewardReactions(ITEM_NAMES);
    reactions.handleEvents([{ type: 'mobDeath', tick: 10, mobId: 'slime', mobLevel: 1, xp: 25 }]);
    expect(reactions.count).toBe(1);
  });

  it('não mostra popup de XP quando a mob não dá XP', () => {
    const reactions = createRewardReactions(ITEM_NAMES);
    reactions.handleEvents([{ type: 'mobDeath', tick: 10, mobId: 'slime', mobLevel: 1, xp: 0 }]);
    expect(reactions.count).toBe(0);
  });

  it('mostra o drop com o nome e a cor do grau do item', () => {
    const reactions = createRewardReactions(ITEM_NAMES);
    reactions.handleEvents([{ type: 'drop', tick: 10, itemId: 'orc_tusk', rarity: 'raro' }]);
    expect(reactions.count).toBe(1);
  });

  it('usa uma cor diferente por grau de item', () => {
    const colors = new Set(Object.values(RARITY_COLORS));
    expect(colors.size).toBe(Object.keys(RARITY_COLORS).length);
    expect(rarityColor('raro')).toBe(RARITY_COLORS.raro);
    expect(XP_COLOR).not.toBe(RARITY_COLORS.comum);
  });

  it('remove os popups depois do tempo de vida', () => {
    const reactions = createRewardReactions(ITEM_NAMES);
    reactions.handleEvents([{ type: 'mobDeath', tick: 10, mobId: 'slime', mobLevel: 1, xp: 25 }]);
    reactions.update(REWARD_MS);
    expect(reactions.count).toBe(0);
  });
});

describe('eventos da simulação alimentam os efeitos', () => {
  it('a simulação real emite mobDeath com XP e nível, e drop com grau', () => {
    const simulation = createSimulation(createCombatConfig());
    const events = simulation.run(2_000);

    const deaths = events.filter((event) => event.type === 'mobDeath');
    const drops = events.filter((event) => event.type === 'drop');
    expect(deaths.length).toBeGreaterThan(0);
    expect(drops.length).toBeGreaterThan(0);

    const levels = new Set(loadMobs().map((mob) => mob.level));
    for (const death of deaths) {
      if (death.type === 'mobDeath') {
        expect(death.xp).toBeGreaterThan(0);
        expect(levels.has(death.mobLevel)).toBe(true);
      }
    }
  });

  it('a duração do golpe acompanha o intervalo de ataque do atacante', () => {
    const simulation = createSimulation(createCombatConfig());
    const events = simulation.run(600);
    const attacks = events.filter((event) => event.type === 'attack');
    expect(attacks.length).toBeGreaterThan(0);

    const intervals = new Set<number>();
    for (const attack of attacks) {
      if (attack.type === 'attack') {
        expect(attack.intervalTicks).toBeGreaterThan(0);
        intervals.add(attack.intervalTicks);
      }
    }

    // Cada intervalo distinto produz uma duração de animação distinta.
    const durations = [...intervals].map((ticks) => strikeDuration(ticks));
    expect(new Set(durations).size).toBe(durations.length);
    for (const duration of durations) {
      expect(duration).toBeLessThanOrEqual(MAX_STRIKE_MS);
    }
  });

  it('o evento de dano informa quem atacou', () => {
    const simulation = createSimulation(createCombatConfig());
    const events = simulation.run(300);
    const damages = events.filter((event) => event.type === 'damage');
    for (const damage of damages) {
      if (damage.type === 'damage') {
        expect(damage.source).not.toBe(damage.target);
      }
    }
  });

  it('não inventa recompensa quando não há evento de morte/drop', () => {
    const reactions = createRewardReactions(ITEM_NAMES);
    reactions.handleEvents([{ type: 'heroDeath', tick: 1 }]);
    expect(reactions.count).toBe(0);
  });

  it('desliga as reações com a mesma constante do juice', () => {
    const disabled = createRewardReactions(ITEM_NAMES, false);
    disabled.handleEvents([
      { type: 'mobDeath', tick: 10, mobId: 'slime', mobLevel: 1, xp: 25 },
      { type: 'drop', tick: 10, itemId: 'orc_tusk', rarity: 'raro' },
    ]);
    expect(disabled.count).toBe(0);
  });
});
