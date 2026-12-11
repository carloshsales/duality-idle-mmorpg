import { describe, expect, it } from 'vitest';

import {
  buildSaveData,
  deserializeInventory,
  loadSave,
  SAVE_KEY,
  SAVE_VERSION,
  saveGame,
  serializeInventory,
} from '../src/client/save';

function memoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(key: string) {
      return map.has(key) ? map.get(key)! : null;
    },
    key(index: number) {
      return Array.from(map.keys())[index] ?? null;
    },
    removeItem(key: string) {
      map.delete(key);
    },
    setItem(key: string, value: string) {
      map.set(key, value);
    },
  } as Storage;
}

describe('save/load', () => {
  it('round-trip: salvar e carregar mantém o estado', () => {
    const storage = memoryStorage();
    const inventory = new Map<string, number>([
      ['slime_gel', 3],
      ['wolf_fang', 1],
    ]);
    const data = buildSaveData({
      level: 4,
      xp: 120,
      xpInLevel: 20,
      inventory,
      allocatedNodeIds: ['atk_1', 'hp_1'],
    });

    saveGame(storage, data);
    const loaded = loadSave(storage);

    expect(loaded.ok).toBe(true);
    if (loaded.ok) {
      expect(loaded.data.version).toBe(SAVE_VERSION);
      expect(loaded.data.progression).toEqual({ level: 4, xp: 120, xpInLevel: 20 });
      expect(deserializeInventory(loaded.data.inventory)).toEqual(inventory);
      expect(loaded.data.allocatedNodeIds).toEqual(['atk_1', 'hp_1']);
    }
  });

  it('sem save retorna missing e não lança', () => {
    const storage = memoryStorage();
    const loaded = loadSave(storage);
    expect(loaded).toEqual({ ok: false, reason: 'missing' });
  });

  it('JSON inválido é descartado com aviso (remove a chave)', () => {
    const storage = memoryStorage();
    storage.setItem(SAVE_KEY, '{not json');
    const loaded = loadSave(storage);
    expect(loaded).toEqual({ ok: false, reason: 'invalid-json' });
    expect(storage.getItem(SAVE_KEY)).toBeNull();
  });

  it('save de versão antiga é descartado', () => {
    const storage = memoryStorage();
    storage.setItem(
      SAVE_KEY,
      JSON.stringify({ version: 0, progression: { level: 2, xp: 10, xpInLevel: 10 }, inventory: [], allocatedNodeIds: [] }),
    );
    const loaded = loadSave(storage);
    expect(loaded).toEqual({ ok: false, reason: 'old-version' });
    expect(storage.getItem(SAVE_KEY)).toBeNull();
  });

  it('save com shape inválido é descartado', () => {
    const storage = memoryStorage();
    storage.setItem(SAVE_KEY, JSON.stringify({ version: SAVE_VERSION, progression: { level: -1 } }));
    const loaded = loadSave(storage);
    expect(loaded.ok).toBe(false);
    if (!loaded.ok) expect(loaded.reason).toBe('invalid');
    expect(storage.getItem(SAVE_KEY)).toBeNull();
  });

  it('ids de nó duplicados são tratados como inválido', () => {
    const storage = memoryStorage();
    storage.setItem(
      SAVE_KEY,
      JSON.stringify({
        version: SAVE_VERSION,
        progression: { level: 3, xp: 0, xpInLevel: 0 },
        inventory: [],
        allocatedNodeIds: ['atk_1', 'atk_1'],
      }),
    );
    const loaded = loadSave(storage);
    expect(loaded).toEqual({ ok: false, reason: 'invalid' });
  });

  it('erros de storage não quebram saveGame', () => {
    const storage = memoryStorage();
    storage.setItem = () => {
      throw new Error('quota');
    };
    expect(() =>
      saveGame(storage, buildSaveData({ level: 1, xp: 0, xpInLevel: 0, inventory: new Map(), allocatedNodeIds: [] })),
    ).not.toThrow();
  });

  it('serializa e desserializa inventário', () => {
    const inv = new Map<string, number>([['a', 2], ['b', 5]]);
    expect(deserializeInventory(serializeInventory(inv))).toEqual(inv);
  });
});
