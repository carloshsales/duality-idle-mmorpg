import { z } from 'zod';

import type { Inventory } from '../sim';

/** Chave fixa no localStorage. */
export const SAVE_KEY = 'duality-idle:save';

/** Versão do formato de save. Bump ao mudar o shape; versões antigas são descartadas. */
export const SAVE_VERSION = 1;

const progressionSchema = z.strictObject({
  level: z.number().int().min(1),
  xp: z.number().int().min(0),
  xpInLevel: z.number().int().min(0),
});

const saveSchema = z.strictObject({
  version: z.literal(SAVE_VERSION),
  progression: progressionSchema,
  /** Inventário como pares [itemId, quantidade]. */
  inventory: z.array(z.tuple([z.string().min(1), z.number().int().positive()])),
  /** IDs dos nós alocados na árvore (sem a raiz). */
  allocatedNodeIds: z.array(z.string().min(1)),
});

/** Dados persistidos do jogador. */
export type SaveData = z.infer<typeof saveSchema>;

/** Motivo de descarte do save. */
export type SaveDiscardReason = 'missing' | 'invalid-json' | 'invalid' | 'old-version';

/** Resultado de uma leitura. */
export type LoadSaveResult =
  | { readonly ok: true; readonly data: SaveData }
  | { readonly ok: false; readonly reason: SaveDiscardReason };

interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/** Converte o inventário (Map) para a forma serializável. */
export function serializeInventory(inventory: Inventory): Array<[string, number]> {
  return Array.from(inventory.entries());
}

/** Reconstrói um inventário a partir da forma serializável. */
export function deserializeInventory(entries: ReadonlyArray<readonly [string, number]>): Inventory {
  return new Map(entries.map(([id, count]) => [id, count]));
}

/**
 * Lê e valida o save. Nunca lança: save ausente, inválido ou de versão antiga
 * é descartado (e removido) para não quebrar o jogo.
 */
export function loadSave(storage: StorageLike, key: string = SAVE_KEY): LoadSaveResult {
  let raw: string | null;
  try {
    raw = storage.getItem(key);
  } catch {
    return { ok: false, reason: 'missing' };
  }
  if (raw === null) {
    return { ok: false, reason: 'missing' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    discard(storage, key);
    return { ok: false, reason: 'invalid-json' };
  }

  if (isOldVersion(parsed)) {
    discard(storage, key);
    return { ok: false, reason: 'old-version' };
  }

  const result = saveSchema.safeParse(parsed);
  if (!result.success) {
    discard(storage, key);
    return { ok: false, reason: 'invalid' };
  }

  // Defesa extra: IDs de nó duplicados são tratados como save inválido.
  const ids = result.data.allocatedNodeIds;
  if (new Set(ids).size !== ids.length) {
    discard(storage, key);
    return { ok: false, reason: 'invalid' };
  }

  return { ok: true, data: result.data };
}

/** Salva o estado. Erros de storage (quota, bloqueio) são ignorados. */
export function saveGame(storage: StorageLike, data: SaveData, key: string = SAVE_KEY): void {
  try {
    storage.setItem(key, JSON.stringify(data));
  } catch {
    // Sem storage disponível: o jogo segue sem persistir.
  }
}

/** Monta o objeto de save a partir do estado atual do jogo. */
export function buildSaveData(args: {
  level: number;
  xp: number;
  xpInLevel: number;
  inventory: Inventory;
  allocatedNodeIds: readonly string[];
}): SaveData {
  return {
    version: SAVE_VERSION,
    progression: {
      level: args.level,
      xp: args.xp,
      xpInLevel: args.xpInLevel,
    },
    inventory: serializeInventory(args.inventory),
    allocatedNodeIds: [...args.allocatedNodeIds],
  };
}

function discard(storage: StorageLike, key: string): void {
  try {
    storage.removeItem(key);
  } catch {
    // Ignora: o objetivo é não quebrar o jogo.
  }
}

function isOldVersion(value: unknown): boolean {
  if (typeof value !== 'object' || value === null || !('version' in value)) {
    return false;
  }
  const version = (value as { version: unknown }).version;
  return typeof version === 'number' && Number.isInteger(version) && version !== SAVE_VERSION;
}
