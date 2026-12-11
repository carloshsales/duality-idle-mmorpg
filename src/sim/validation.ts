import type { CombatConfig, CombatantConfig, HeroGrowth } from './types';
import type { ProgressionState, XpCurve } from './progression';

/**
 * Validação da configuração de combate.
 *
 * Vive em módulo próprio para que `combat.ts` cuide só da simulação. Todas as
 * regras abaixo já existiam em `combat.ts`; aqui ficam apenas movidas, sem
 * mudança de comportamento.
 */

/** Erro de configuração inválida, com o campo e o motivo na mensagem. */
export class CombatConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CombatConfigError';
  }
}

/** Valida a configuração inteira antes de a simulação começar. */
export function validateCombatConfig(config: CombatConfig): void {
  assert(Number.isFinite(config.seed), 'seed deve ser um número finito.');
  assert(config.mobs.length > 0, 'O combate precisa de pelo menos um mob.');
  validateCombatant(config.hero, 'herói');
  validateHeroGrowth(config.heroGrowth);

  for (const mob of config.mobs) {
    assert(mob.id.length > 0, 'Todo mob precisa de um id.');
    assert(
      Number.isFinite(mob.weight) && mob.weight > 0,
      `O mob "${mob.id}" precisa de peso positivo.`,
    );
    assert(Number.isFinite(mob.xp) && mob.xp >= 0, `O mob "${mob.id}" precisa de xp >= 0.`);
    for (const drop of mob.drops) {
      assert(drop.id.length > 0, `Todo drop do mob "${mob.id}" precisa de um id.`);
      assert(
        Number.isFinite(drop.chance) && drop.chance >= 0 && drop.chance <= 1,
        `O drop "${drop.id}" precisa de chance em [0, 1].`,
      );
    }
    validateCombatant(mob, `mob "${mob.id}"`);
  }

  assert(
    Number.isInteger(config.mobRespawnTicks) && config.mobRespawnTicks >= 0,
    'mobRespawnTicks deve ser um inteiro >= 0.',
  );
  assert(
    Number.isInteger(config.heroReviveTicks) && config.heroReviveTicks >= 0,
    'heroReviveTicks deve ser um inteiro >= 0.',
  );
  assert(Number.isFinite(config.variationMin) && config.variationMin > 0, 'variationMin deve ser > 0.');
  assert(
    Number.isFinite(config.variationMax) && config.variationMax >= config.variationMin,
    'variationMax deve ser >= variationMin.',
  );
  assert(
    Number.isInteger(config.maxTicksPerFight) && config.maxTicksPerFight > 0,
    'maxTicksPerFight deve ser um inteiro > 0.',
  );
  assert(
    Number.isFinite(config.xpVariation) && config.xpVariation >= 0 && config.xpVariation <= 1,
    'xpVariation deve estar em [0, 1].',
  );
  assert(
    config.xpCurve.maxLevel >= 1 && config.xpCurve.levels.length === config.xpCurve.maxLevel,
    'A curva de XP precisa ter uma entrada por nível, até maxLevel.',
  );
}

/** Valida os números de um combatente (herói ou mob). */
export function validateCombatant(config: CombatantConfig, label: string): void {
  assert(Number.isFinite(config.maxHp) && config.maxHp > 0, `${label}: maxHp deve ser > 0.`);
  assert(Number.isFinite(config.atk) && config.atk >= 0, `${label}: atk deve ser >= 0.`);
  assert(Number.isFinite(config.def) && config.def >= 0, `${label}: def deve ser >= 0.`);
  assert(
    Number.isInteger(config.attackIntervalTicks) && config.attackIntervalTicks > 0,
    `${label}: attackIntervalTicks deve ser um inteiro > 0.`,
  );
  assert(
    Number.isFinite(config.critChance) && config.critChance >= 0 && config.critChance <= 1,
    `${label}: critChance deve estar em [0, 1].`,
  );
  assert(
    Number.isFinite(config.critMultiplier) && config.critMultiplier > 0,
    `${label}: critMultiplier deve ser > 0.`,
  );
}

/** Valida o crescimento por nível do herói. */
export function validateHeroGrowth(growth: HeroGrowth): void {
  assert(
    Number.isFinite(growth.hpPerLevel) && growth.hpPerLevel >= 0,
    'heroGrowth.hpPerLevel deve ser >= 0.',
  );
  assert(
    Number.isFinite(growth.atkPerLevel) && growth.atkPerLevel >= 0,
    'heroGrowth.atkPerLevel deve ser >= 0.',
  );
}

/** Valida um estado de progressão restaurado (save). */
export function validateProgressionState(curve: XpCurve, state: ProgressionState): void {
  assert(Number.isInteger(state.level) && state.level >= 1, 'progression.level deve ser inteiro >= 1.');
  assert(state.level <= curve.maxLevel, 'progression.level acima do maxLevel da curva.');
  assert(Number.isInteger(state.xp) && state.xp >= 0, 'progression.xp deve ser inteiro >= 0.');
  assert(
    Number.isInteger(state.xpInLevel) && state.xpInLevel >= 0,
    'progression.xpInLevel deve ser inteiro >= 0.',
  );
  const entry = curve.levels.find((l) => l.level === state.level);
  if (entry) {
    if (state.level >= curve.maxLevel) {
      assert(state.xpInLevel === 0, 'progression.xpInLevel deve ser 0 no nível máximo.');
    } else {
      assert(state.xpInLevel < entry.xpToNext, 'progression.xpInLevel inconsistente com a curva.');
    }
  }
}

/** Lança `CombatConfigError` quando a condição é falsa. */
export function assert(condition: boolean, message: string): asserts condition {
  if (!condition) {
    throw new CombatConfigError(message);
  }
}
