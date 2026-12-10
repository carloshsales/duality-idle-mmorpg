import { z } from 'zod';

import xpFile from '../../data/xp.json';
import { DataValidationError } from './mobs';

/** Onde fica o arquivo padrão de XP (usado nas mensagens de erro). */
export const XP_SOURCE = 'data/xp.json';

const xpEntrySchema = z.strictObject({
  level: z.number().int('deve ser inteiro').positive('deve ser > 0'),
  xpToNext: z.number().int('deve ser inteiro').nonnegative('deve ser >= 0'),
});

const xpDocumentSchema = z.strictObject({
  maxLevel: z.number().int('deve ser inteiro').positive('deve ser > 0'),
  levels: z
    .array(xpEntrySchema)
    .min(1, 'precisa de pelo menos um nível')
    .superRefine((levels, context) => {
      const seen = new Set<number>();

      levels.forEach((entry, index) => {
        if (seen.has(entry.level)) {
          context.addIssue({
            code: 'custom',
            path: [index, 'level'],
            message: `nível duplicado: ${entry.level}`,
          });
        }
        seen.add(entry.level);
      });

      const ordered = [...levels].sort((a, b) => a.level - b.level);
      for (const [index, entry] of ordered.entries()) {
        if (entry.level !== index + 1) {
          context.addIssue({
            code: 'custom',
            path: [index, 'level'],
            message: `esperava o nível ${index + 1}, veio ${entry.level}`,
          });
        }
      }
    }),
});

/** Entrada de XP já validada, no formato do JSON. */
export type XpEntry = z.infer<typeof xpEntrySchema>;

/** Documento completo de `data/xp.json`. */
export type XpDocument = z.infer<typeof xpDocumentSchema>;

/** Schema zod do arquivo `data/xp.json`. */
export const xpSchema = xpDocumentSchema;

/**
 * Valida um documento de XP (já desserializado).
 *
 * Lança `DataValidationError` com arquivo, caminho do campo e motivo quando inválido.
 */
export function parseXp(raw: unknown, source = XP_SOURCE): XpDocument {
  const result = xpSchema.safeParse(raw);
  if (!result.success) {
    throw new DataValidationError(source, result.error.issues);
  }

  const document = result.data;
  const lastEntry = document.levels[document.levels.length - 1];
  if (lastEntry !== undefined && lastEntry.xpToNext !== 0) {
    throw new DataValidationError(source, [
      {
        path: ['levels', document.levels.length - 1, 'xpToNext'],
        message: 'o nível máximo precisa ter xpToNext igual a 0',
      },
    ]);
  }

  return document;
}

/** Lê e valida o `data/xp.json` embutido no bundle. */
export function loadXp(): XpDocument {
  return parseXp(xpFile);
}
