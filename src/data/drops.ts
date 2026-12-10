import { z } from 'zod';

import dropsFile from '../../data/drops.json';
import { DataValidationError } from './errors';

/** Onde fica o arquivo padrão de drops (usado nas mensagens de erro). */
export const DROPS_SOURCE = 'data/drops.json';

const raritySchema = z.enum(['comum', 'incomum', 'raro'], {
  message: 'deve ser comum, incomum ou raro',
});

const itemSchema = z.strictObject({
  id: z.string().min(1, 'não pode ser vazio'),
  name: z.string().min(1, 'não pode ser vazio'),
  rarity: raritySchema,
  chance: z.number().min(0, 'deve ser >= 0').max(1, 'deve ser <= 1'),
});

const dropsDocumentSchema = z.strictObject({
  items: z
    .array(itemSchema)
    .min(1, 'precisa de pelo menos um item')
    .superRefine((items, context) => {
      const seen = new Set<string>();

      items.forEach((item, index) => {
        if (seen.has(item.id)) {
          context.addIssue({
            code: 'custom',
            path: [index, 'id'],
            message: `id duplicado: "${item.id}"`,
          });
        }
        seen.add(item.id);
      });
    }),
});

/** Item já validado, no formato do JSON. */
export type DropItemData = z.infer<typeof itemSchema>;

/** Documento completo de `data/drops.json`. */
export type DropsDocument = z.infer<typeof dropsDocumentSchema>;

/** Schema zod do arquivo `data/drops.json`. */
export const dropsSchema = dropsDocumentSchema;

/**
 * Valida um documento de drops (já desserializado).
 *
 * Lança `DataValidationError` com arquivo, caminho do campo e motivo quando inválido.
 */
export function parseDrops(raw: unknown, source = DROPS_SOURCE): DropsDocument {
  const result = dropsSchema.safeParse(raw);
  if (!result.success) {
    throw new DataValidationError(source, result.error.issues);
  }
  return result.data;
}

/** Lê e valida o `data/drops.json` embutido no bundle. */
export function loadDrops(): DropsDocument {
  return parseDrops(dropsFile);
}

/** Converte os items validados para o formato usado pela simulação. */
export function toDropItems(document: DropsDocument): DropItemData[] {
  return document.items.map((item) => ({
    id: item.id,
    name: item.name,
    rarity: item.rarity,
    chance: item.chance,
  }));
}
