import { describe, expect, it } from 'vitest';

import { loadTree } from '../src/data';
import {
  allocate,
  availablePoints,
  createTreeState,
  deallocate,
  isAllocated,
  respec,
  treeModifiers,
  TREE_ROOT_ID,
  type TreeNode,
  type TreeState,
} from '../src/sim';

const NODES = loadTree().nodes;

/** Aloca e falha o teste se a ação for recusada. */
function allocateOk(state: TreeState, nodeId: string, level = 10): TreeState {
  const result = allocate(NODES, state, nodeId, level);
  if (!result.ok) {
    throw new Error(`alocação de "${nodeId}" recusada: ${result.error}`);
  }
  return result.state;
}

/** Remove e falha o teste se a ação for recusada. */
function deallocateOk(state: TreeState, nodeId: string): TreeState {
  const result = deallocate(NODES, state, nodeId);
  if (!result.ok) {
    throw new Error(`remoção de "${nodeId}" recusada: ${result.error}`);
  }
  return result.state;
}

describe('pontos disponíveis', () => {
  it('nível 1 não concede pontos', () => {
    expect(availablePoints(1, createTreeState())).toBe(0);
  });

  it('cada nível acima do 1 concede um ponto', () => {
    expect(availablePoints(10, createTreeState())).toBe(9);
  });

  it('desconta os nós alocados e não conta a raiz', () => {
    const state = allocateOk(allocateOk(createTreeState(), 'A1'), 'A2');

    expect(availablePoints(10, state)).toBe(7);
  });

  it('rejeita nível inválido', () => {
    expect(() => availablePoints(0, createTreeState())).toThrowError(/inteiro >= 1/);
    expect(() => availablePoints(2.5, createTreeState())).toThrowError(/inteiro >= 1/);
  });
});

describe('alocação', () => {
  it('começa só com a raiz alocada', () => {
    const state = createTreeState();

    expect(state.allocated).toEqual([]);
    expect(isAllocated(state, TREE_ROOT_ID)).toBe(true);
    expect(isAllocated(state, 'A1')).toBe(false);
  });

  it('aloca nó adjacente à raiz', () => {
    const result = allocate(NODES, createTreeState(), 'A1', 2);

    expect(result).toEqual({ ok: true, state: { allocated: ['A1'] } });
    if (result.ok) {
      expect(isAllocated(result.state, 'A1')).toBe(true);
      expect(availablePoints(2, result.state)).toBe(0);
    }
  });

  it('aloca nó adjacente a outro nó alocado', () => {
    const state = allocateOk(createTreeState(), 'A1');

    expect(allocate(NODES, state, 'A2', 10)).toEqual({
      ok: true,
      state: { allocated: ['A1', 'A2'] },
    });
  });

  it('recusa nó não adjacente a nada alocado', () => {
    expect(allocate(NODES, createTreeState(), 'A2', 10)).toEqual({
      ok: false,
      error: 'not-adjacent',
    });
  });

  it('recusa nó inexistente', () => {
    expect(allocate(NODES, createTreeState(), 'Z9', 10)).toEqual({
      ok: false,
      error: 'unknown-node',
    });
  });

  it('recusa nó já alocado e não gasta outro ponto', () => {
    const state = allocateOk(createTreeState(), 'A1');

    expect(allocate(NODES, state, 'A1', 10)).toEqual({
      ok: false,
      error: 'already-allocated',
    });
    expect(availablePoints(10, state)).toBe(8);
  });

  it('recusa alocação sem pontos, mesmo adjacente', () => {
    expect(allocate(NODES, createTreeState(), 'A1', 1)).toEqual({
      ok: false,
      error: 'no-points',
    });
  });

  it('recusa alocar a raiz', () => {
    expect(allocate(NODES, createTreeState(), TREE_ROOT_ID, 10)).toEqual({
      ok: false,
      error: 'root',
    });
  });

  it('não altera o estado recebido', () => {
    const state = Object.freeze(createTreeState());
    const before = [...state.allocated];

    allocateOk(state, 'A1');

    expect(state.allocated).toEqual(before);
  });

  it('permite alocar pela ponte entre ramos', () => {
    // A2 -> B1 é uma ponte: B1 fica adjacente mesmo vindo do ramo A.
    let state = allocateOk(createTreeState(), 'A1');
    state = allocateOk(state, 'A2');
    state = allocateOk(state, 'B1');
    state = allocateOk(state, 'B2');

    expect(state.allocated).toEqual(['A1', 'A2', 'B1', 'B2']);
  });
});

describe('remoção', () => {
  it('remove folha e devolve o ponto', () => {
    let state = allocateOk(createTreeState(), 'A1');
    state = allocateOk(state, 'A2');

    const result = deallocate(NODES, state, 'A2');

    expect(result).toEqual({ ok: true, state: { allocated: ['A1'] } });
    expect(availablePoints(10, deallocateOk(state, 'A2'))).toBe(8);
  });

  it('recusa remover nó que desconecta os restantes da raiz', () => {
    let state = allocateOk(createTreeState(), 'A1');
    state = allocateOk(state, 'A2');
    state = allocateOk(state, 'A3');

    expect(deallocate(NODES, state, 'A2')).toEqual({
      ok: false,
      error: 'disconnects',
    });
  });

  it('permite remover nó interno quando os restantes têm outro caminho', () => {
    let state = allocateOk(createTreeState(), 'A1');
    state = allocateOk(state, 'A2');
    state = allocateOk(state, 'B1');

    // A2 continua ligado à raiz por B1 (ponte A2-B1).
    expect(deallocate(NODES, state, 'A1')).toEqual({
      ok: true,
      state: { allocated: ['A2', 'B1'] },
    });
  });

  it('recusa remover nó não alocado', () => {
    expect(deallocate(NODES, createTreeState(), 'A1')).toEqual({
      ok: false,
      error: 'not-allocated',
    });
  });

  it('recusa remover a raiz', () => {
    expect(deallocate(NODES, createTreeState(), TREE_ROOT_ID)).toEqual({
      ok: false,
      error: 'root',
    });
  });
});

describe('respec', () => {
  it('devolve todos os pontos e mantém só a raiz', () => {
    let state = allocateOk(createTreeState(), 'A1');
    state = allocateOk(state, 'A2');
    state = allocateOk(state, 'B1');

    const result = respec();

    expect(result).toEqual({ allocated: [] });
    expect(isAllocated(result, TREE_ROOT_ID)).toBe(true);
    expect(availablePoints(10, result)).toBe(9);
    expect(state.allocated).toEqual(['A1', 'A2', 'B1']);
  });
});

describe('modificadores dos nós alocados', () => {
  it('sem alocações não gera modificadores (raiz não tem mods)', () => {
    expect(treeModifiers(NODES, createTreeState())).toEqual([]);
  });

  it('usa a fonte "tree:<id>" e os valores do nó', () => {
    const state = allocateOk(createTreeState(), 'A1');

    expect(treeModifiers(NODES, state)).toEqual([
      { stat: 'atk', type: 'increased', value: 0.04, source: 'tree:A1' },
    ]);
  });

  it('inclui todos os modificadores de um nó notável', () => {
    let state = allocateOk(createTreeState(), 'A1');
    state = allocateOk(state, 'A2');
    state = allocateOk(state, 'A3');
    state = allocateOk(state, 'A4');

    const modifiers = treeModifiers(NODES, state);

    expect(modifiers).toContainEqual({
      stat: 'atk',
      type: 'increased',
      value: 0.1,
      source: 'tree:A4',
    });
    expect(modifiers).toContainEqual({
      stat: 'critMult',
      type: 'flat',
      value: 0.15,
      source: 'tree:A4',
    });
  });

  it('não inclui nós removidos', () => {
    let state = allocateOk(createTreeState(), 'A1');
    state = allocateOk(state, 'A2');
    state = deallocateOk(state, 'A2');

    expect(treeModifiers(NODES, state).map((mod) => mod.source)).toEqual(['tree:A1']);
  });

  it('não altera o estado recebido', () => {
    const state = Object.freeze(allocateOk(createTreeState(), 'A1'));

    treeModifiers(NODES, state);

    expect(state.allocated).toEqual(['A1']);
  });
});

describe('grafo de teste pequeno', () => {
  const chain: TreeNode[] = [
    { id: 'origem', edges: ['n1'], mods: [] },
    { id: 'n1', edges: ['origem', 'n2'], mods: [] },
    { id: 'n2', edges: ['n1', 'n3'], mods: [] },
    { id: 'n3', edges: ['n2'], mods: [] },
  ];

  it('percorre a cadeia e recusa pular nó', () => {
    const first = allocate(chain, createTreeState(), 'n1', 10);
    expect(first.ok).toBe(true);
    if (!first.ok) {
      return;
    }

    expect(allocate(chain, first.state, 'n3', 10)).toEqual({
      ok: false,
      error: 'not-adjacent',
    });
  });

  it('recusa remover o meio de uma cadeia alocada', () => {
    const result = deallocate(
      chain,
      { allocated: ['n1', 'n2', 'n3'] },
      'n2',
    );

    expect(result).toEqual({ ok: false, error: 'disconnects' });
  });
});
