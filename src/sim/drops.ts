import type { Rng } from './rng';

/** Grau de um item. */
export type ItemRarity = 'comum' | 'incomum' | 'raro';

/** Definição de um item que pode ser dropado. */
export interface DropItem {
  readonly id: string;
  readonly name: string;
  readonly rarity: ItemRarity;
  /** Chance de drop por morte do mob dono, em [0, 1]. */
  readonly chance: number;
}

/** Inventário simples: mapa `itemId` -> quantidade. */
export type Inventory = ReadonlyMap<string, number>;

/** Item sorteado num drop, com o grau que o cliente usa para colorir. */
export interface DroppedItem {
  readonly id: string;
  readonly rarity: ItemRarity;
}

/**
 * Sorteia os drops de uma mob.
 *
 * Consome o RNG uma vez por item elegível, sempre na ordem em que os items
 * foram declarados. A mesma semente gera exatamente os mesmos drops.
 */
export function rollDrops(items: readonly DropItem[], rng: Rng): DroppedItem[] {
  const dropped: DroppedItem[] = [];

  for (const item of items) {
    if (rng() < item.chance) {
      dropped.push({ id: item.id, rarity: item.rarity });
    }
  }

  return dropped;
}

/** Inventário vazio. */
export function createInventory(): Inventory {
  return new Map<string, number>();
}

/** Devolve um inventário novo com o item somado à quantidade. */
export function addItem(inventory: Inventory, itemId: string, amount = 1): Inventory {
  if (!Number.isInteger(amount) || amount <= 0) {
    throw new Error('amount deve ser um inteiro > 0.');
  }

  const next = new Map(inventory);
  next.set(itemId, (next.get(itemId) ?? 0) + amount);
  return next;
}

/** Devolve um inventário novo com vários itens somados de uma vez. */
export function addItems(inventory: Inventory, itemIds: readonly string[]): Inventory {
  let next = inventory;
  for (const itemId of itemIds) {
    next = addItem(next, itemId);
  }
  return next;
}

/** Quantidade de um item no inventário (0 quando ausente). */
export function itemCount(inventory: Inventory, itemId: string): number {
  return inventory.get(itemId) ?? 0;
}
