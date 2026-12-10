import { z } from 'zod';

import combatFile from '../../data/combat.json';
import { secondsToTicks } from '../sim/time';
import type { CombatConfig, CombatantConfig, HeroGrowth } from '../sim/types';
import { DataValidationError } from './errors';
import { loadMobConfigs } from './mobs';
import { loadXp, toXpCurve } from './xp';

/** Onde fica o arquivo padrão de combate (usado nas mensagens de erro). */
export const COMBAT_SOURCE = 'data/combat.json';

const heroSchema = z.strictObject({
  maxHp: z.number().int('deve ser inteiro').positive('deve ser > 0'),
  atk: z.number().int('deve ser inteiro').nonnegative('deve ser >= 0'),
  def: z.number().int('deve ser inteiro').nonnegative('deve ser >= 0'),
  attackSeconds: z.number().positive('deve ser > 0'),
  critChance: z.number().min(0, 'deve ser >= 0').max(1, 'deve ser <= 1'),
  critMultiplier: z.number().positive('deve ser > 0'),
});

const heroGrowthSchema = z.strictObject({
  hpPerLevel: z.number().nonnegative('deve ser >= 0'),
  atkPerLevel: z.number().nonnegative('deve ser >= 0'),
});

const combatDocumentSchema = z
  .strictObject({
    defaultSeed: z.number().int('deve ser inteiro'),
    hero: heroSchema,
    heroGrowth: heroGrowthSchema,
    mobRespawnSeconds: z.number().nonnegative('deve ser >= 0'),
    heroReviveSeconds: z.number().nonnegative('deve ser >= 0'),
    variationMin: z.number().positive('deve ser > 0'),
    variationMax: z.number().positive('deve ser > 0'),
    maxSecondsPerFight: z.number().positive('deve ser > 0'),
    xpVariation: z.number().min(0, 'deve ser >= 0').max(1, 'deve ser <= 1'),
  })
  .superRefine((combat, context) => {
    if (secondsToTicks(combat.hero.attackSeconds) < 1) {
      context.addIssue({
        code: 'custom',
        path: ['hero', 'attackSeconds'],
        message: 'deve resultar em pelo menos 1 tick',
      });
    }

    if (secondsToTicks(combat.maxSecondsPerFight) < 1) {
      context.addIssue({
        code: 'custom',
        path: ['maxSecondsPerFight'],
        message: 'deve resultar em pelo menos 1 tick',
      });
    }

    if (combat.variationMax < combat.variationMin) {
      context.addIssue({
        code: 'custom',
        path: ['variationMax'],
        message: 'deve ser >= variationMin',
      });
    }
  });

/** Herói já validado, no formato do JSON. */
export type HeroData = z.infer<typeof heroSchema>;

/** Crescimento por nível do herói, no formato do JSON. */
export type HeroGrowthData = z.infer<typeof heroGrowthSchema>;

/** Documento completo de `data/combat.json`. */
export type CombatDocument = z.infer<typeof combatDocumentSchema>;

/** Schema zod do arquivo `data/combat.json`. */
export const combatSchema = combatDocumentSchema;

/**
 * Valida um documento de combate (já desserializado).
 *
 * Lança `DataValidationError` com arquivo, caminho do campo e motivo quando inválido.
 */
export function parseCombat(raw: unknown, source = COMBAT_SOURCE): CombatDocument {
  const result = combatSchema.safeParse(raw);
  if (!result.success) {
    throw new DataValidationError(source, result.error.issues);
  }
  return result.data;
}

/** Lê e valida o `data/combat.json` embutido no bundle. */
export function loadCombat(): CombatDocument {
  return parseCombat(combatFile);
}

/** Converte o herói validado para a configuração usada pela simulação. */
export function toHeroConfig(hero: HeroData): CombatantConfig {
  return {
    maxHp: hero.maxHp,
    atk: hero.atk,
    def: hero.def,
    attackIntervalTicks: secondsToTicks(hero.attackSeconds),
    critChance: hero.critChance,
    critMultiplier: hero.critMultiplier,
  };
}

/** Converte o crescimento por nível validado para o formato da simulação. */
export function toHeroGrowth(growth: HeroGrowthData): HeroGrowth {
  return {
    hpPerLevel: growth.hpPerLevel,
    atkPerLevel: growth.atkPerLevel,
  };
}

/** Ajustes opcionais ao montar a configuração real do jogo. */
export interface CombatConfigOverrides {
  /** Semente usada pela simulação; por padrão vem de `data/combat.json`. */
  readonly seed?: number;
}

/**
 * Monta a configuração completa do jogo a partir de `data/*.json`.
 *
 * Não contém regras de combate: apenas converte os dados validados para o
 * formato consumido por `createSimulation`.
 */
export function createCombatConfig(overrides: CombatConfigOverrides = {}): CombatConfig {
  const document = loadCombat();

  return {
    seed: overrides.seed ?? document.defaultSeed,
    hero: toHeroConfig(document.hero),
    heroGrowth: toHeroGrowth(document.heroGrowth),
    mobs: loadMobConfigs(),
    mobRespawnTicks: secondsToTicks(document.mobRespawnSeconds),
    heroReviveTicks: secondsToTicks(document.heroReviveSeconds),
    variationMin: document.variationMin,
    variationMax: document.variationMax,
    maxTicksPerFight: secondsToTicks(document.maxSecondsPerFight),
    xpCurve: toXpCurve(loadXp()),
    xpVariation: document.xpVariation,
  };
}
