import { z } from 'zod';

import mobsFile from '../../data/mobs.json';
import { secondsToTicks } from '../sim/time';
import type { DropItem, MobConfig } from '../sim/types';
import { loadDrops } from './drops';

/** Onde fica o arquivo padrão de mobs (usado nas mensagens de erro). */
export const MOBS_SOURCE = 'data/mobs.json';

const mobSchema = z.strictObject({
  id: z.string().min(1, 'não pode ser vazio'),
  name: z.string().min(1, 'não pode ser vazio'),
  hp: z.number().int('deve ser inteiro').positive('deve ser > 0'),
  atk: z.number().int('deve ser inteiro').nonnegative('deve ser >= 0'),
  def: z.number().int('deve ser inteiro').nonnegative('deve ser >= 0'),
  attackSeconds: z.number().positive('deve ser > 0'),
  xp: z.number().int('deve ser inteiro').nonnegative('deve ser >= 0'),
  spawnWeight: z.number().positive('deve ser > 0'),
  drops: z.array(z.string().min(1, 'não pode conter id vazio')),
});

/** Schema zod do arquivo `data/mobs.json` (lista de mobs). */
export const mobsSchema = z
  .array(mobSchema)
  .min(1, 'precisa de pelo menos um mob')
  .superRefine((mobs, context) => {
    const seenIds = new Set<string>();

    mobs.forEach((mob, index) => {
      if (seenIds.has(mob.id)) {
        context.addIssue({
          code: 'custom',
          path: [index, 'id'],
          message: `id duplicado: "${mob.id}"`,
        });
      }
      seenIds.add(mob.id);

      if (secondsToTicks(mob.attackSeconds) < 1) {
        context.addIssue({
          code: 'custom',
          path: [index, 'attackSeconds'],
          message: 'deve resultar em pelo menos 1 tick',
        });
      }
    });
  });

/** Mob já validado, no formato do JSON (segundos, xp, drops). */
export type MobData = z.infer<typeof mobSchema>;

/** Documento completo de `data/mobs.json`. */
export type MobsDocument = z.infer<typeof mobsSchema>;

interface ValidationIssue {
  readonly path: readonly PropertyKey[];
  readonly message: string;
}

/** Erro de carga de dados, com arquivo, campo e motivo na mensagem. */
export class DataValidationError extends Error {
  readonly source: string;

  constructor(source: string, issues: readonly ValidationIssue[]) {
    const details = issues
      .map((issue) => `${formatPath(issue.path)}: ${issue.message}`)
      .join('; ');
    super(`${source}: ${details}`);
    this.name = 'DataValidationError';
    this.source = source;
  }
}

/**
 * Valida um documento de mobs (já desserializado).
 *
 * Lança `DataValidationError` com arquivo, caminho do campo e motivo quando inválido.
 */
export function parseMobs(raw: unknown, source = MOBS_SOURCE): MobsDocument {
  const result = mobsSchema.safeParse(raw);
  if (!result.success) {
    throw new DataValidationError(source, result.error.issues);
  }
  return result.data;
}

/** Lê e valida o `data/mobs.json` embutido no bundle. */
export function loadMobs(): MobsDocument {
  return parseMobs(mobsFile);
}

/** Converte um mob validado para a configuração usada pela simulação. */
export function toMobConfig(mob: MobData, items: readonly DropItem[] = []): MobConfig {
  return {
    id: mob.id,
    maxHp: mob.hp,
    atk: mob.atk,
    def: mob.def,
    attackIntervalTicks: secondsToTicks(mob.attackSeconds),
    // Mobs do Marco 1 não têm crítico; multiplicador neutro.
    critChance: 0,
    critMultiplier: 1,
    weight: mob.spawnWeight,
    xp: mob.xp,
    drops: mob.drops
      .map((itemId) => items.find((item) => item.id === itemId))
      .filter((item): item is DropItem => item !== undefined),
  };
}

/** Carrega o arquivo e devolve os mobs prontos para `createSimulation`. */
export function loadMobConfigs(): MobConfig[] {
  const items = loadDrops().items;
  return loadMobs().map((mob) => toMobConfig(mob, items));
}
function formatPath(path: readonly PropertyKey[]): string {
  if (path.length === 0) {
    return '(raiz)';
  }

  return path.reduce<string>((formatted, segment) => {
    if (typeof segment === 'number') {
      return `${formatted}[${segment}]`;
    }
    return formatted.length === 0 ? String(segment) : `${formatted}.${String(segment)}`;
  }, '');
}
