import { z } from 'zod';

import xpFile from '../../data/xp.json';
import { buildXpCurve, type XpCurve } from '../sim/progression';
import { DataValidationError } from './errors';

/** Onde fica o arquivo padrão de XP (usado nas mensagens de erro). */
export const XP_SOURCE = 'data/xp.json';

const xpDocumentSchema = z.strictObject({
  maxLevel: z.number().int('deve ser inteiro').positive('deve ser > 0'),
  curve: z.strictObject({
    base: z.number().nonnegative('deve ser >= 0'),
    exponent: z.number().nonnegative('deve ser >= 0'),
  }),
});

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

  return result.data;
}

/** Lê e valida o `data/xp.json` embutido no bundle. */
export function loadXp(): XpDocument {
  return parseXp(xpFile);
}

/**
 * Converte o documento validado para a curva consumida pela simulação.
 *
 * Os níveis saem da fórmula `curve` e de `maxLevel`: trocar `base` ou
 * `exponent` no JSON muda a curva inteira.
 */
export function toXpCurve(document: XpDocument): XpCurve {
  return buildXpCurve(document.curve, document.maxLevel);
}
