import { describe, expect, it } from 'vitest';

import treeJson from '../data/tree.json';
import {
  DataValidationError,
  loadTree,
  parseTree,
  TREE_SOURCE,
} from '../src/data';

describe('dados da árvore (data/tree.json)', () => {
  it('carrega 18 nós (origem + 6 + 6 + 6) com as pontes da spec', () => {
    const tree = loadTree();

    expect(tree.nodes).toHaveLength(19);
    expect(tree.nodes.map((node) => node.id)).toEqual([
      'origem',
      'A1',
      'A2',
      'A3',
      'A4',
      'A5',
      'A6',
      'B1',
      'B2',
      'B3',
      'B4',
      'B5',
      'B6',
      'C1',
      'C2',
      'C3',
      'C4',
      'C5',
      'C6',
    ]);

    const byId = new Map(tree.nodes.map((node) => [node.id, node]));
    expect(byId.get('origem')?.mods).toEqual([]);
    expect(byId.get('A2')?.edges).toContain('B1');
    expect(byId.get('B2')?.edges).toContain('C1');
    expect(byId.get('C2')?.edges).toContain('A1');
    expect(byId.get('A6')?.kind).toBe('keystone');
    expect(byId.get('B6')?.kind).toBe('keystone');
    expect(byId.get('C6')?.kind).toBe('keystone');
  });

  it('falha com arquivo, campo e motivo quando o dado é inválido', () => {
    const raw = structuredClone(treeJson) as { nodes: Array<Record<string, unknown>> };
    raw.nodes[1]!.kind = 'gigante';

    expect(() => parseTree(raw, TREE_SOURCE)).toThrowError(DataValidationError);
    expect(() => parseTree(raw, TREE_SOURCE)).toThrowError(
      /data\/tree\.json: nodes\[1\]\.kind:/,
    );
  });

  it('rejeita id duplicado', () => {
    const raw = structuredClone(treeJson) as { nodes: Array<Record<string, unknown>> };
    raw.nodes[2]!.id = 'A1';

    expect(() => parseTree(raw)).toThrowError(/id duplicado: "A1"/);
  });

  it('rejeita aresta para nó inexistente', () => {
    const raw = structuredClone(treeJson) as { nodes: Array<Record<string, unknown>> };
    (raw.nodes[0]!.edges as string[]).push('Z9');

    expect(() => parseTree(raw)).toThrowError(/aresta para nó inexistente: "Z9"/);
  });

  it('rejeita nó inalcançável a partir da raiz', () => {
    const raw = structuredClone(treeJson) as { nodes: Array<Record<string, unknown>> };
    raw.nodes.push({
      id: 'X1',
      name: 'Perdido',
      kind: 'small',
      x: 99,
      y: 99,
      edges: ['X2'],
      mods: [{ stat: 'atk', type: 'flat', value: 1 }],
    });
    raw.nodes.push({
      id: 'X2',
      name: 'Perdido 2',
      kind: 'small',
      x: 100,
      y: 99,
      edges: ['X1'],
      mods: [],
    });

    expect(() => parseTree(raw)).toThrowError(/nó inalcançável a partir da raiz: "X1"/);
  });

  it('rejeita keystone sem efeito negativo', () => {
    const raw = structuredClone(treeJson) as { nodes: Array<Record<string, unknown>> };
    const a6 = raw.nodes.find((node) => node.id === 'A6');
    if (!a6) {
      throw new Error('A6 não encontrado no fixture');
    }
    a6.mods = [{ stat: 'atk', type: 'more', value: 0.6 }];

    expect(() => parseTree(raw)).toThrowError(
      /keystone "A6" deve ter pelo menos um efeito negativo/,
    );
  });

  it('rejeita aresta não bidirecional', () => {
    const raw = structuredClone(treeJson) as { nodes: Array<Record<string, unknown>> };
    // remove A2 from B1 edges but keep B1 in A2 edges
    const b1 = raw.nodes.find((node) => node.id === 'B1');
    if (!b1) {
      throw new Error('B1 não encontrado no fixture');
    }
    b1.edges = (b1.edges as string[]).filter((id) => id !== 'A2');

    expect(() => parseTree(raw)).toThrowError(/aresta não é bidirecional: "A2" -> "B1"/);
  });

  it('rejeita quando não há raiz "origem"', () => {
    const raw = structuredClone(treeJson) as { nodes: Array<Record<string, unknown>> };
    raw.nodes[0]!.id = 'inicio';

    expect(() => parseTree(raw)).toThrowError(/exatamente uma raiz com id "origem"/);
  });
});
