import type { ModifierType, StatModifier, StatName } from './stats';

/**
 * Alocação da árvore de habilidades.
 *
 * Tudo aqui é puro e determinístico: as funções recebem o grafo e o estado
 * atual e devolvem um novo estado, sem alterar os argumentos. A raiz
 * (`origem`) está sempre alocada, não custa ponto e não aparece em
 * `TreeState.allocated`.
 */

/** Id do nó raiz, sempre alocado. */
export const TREE_ROOT_ID = 'origem';

/** Um modificador como aparece em `data/tree.json`. */
export interface TreeModifier {
  readonly stat: StatName;
  readonly type: ModifierType;
  readonly value: number;
}

/** Nó da árvore. Posição e nome ficam para a tela; a sim só usa o grafo. */
export interface TreeNode {
  readonly id: string;
  readonly edges: readonly string[];
  readonly mods: readonly TreeModifier[];
}

/** Estado da alocação: ids dos nós pagos, sem contar a raiz. */
export interface TreeState {
  readonly allocated: readonly string[];
}

/** Motivo de uma alocação/remoção recusada. */
export type TreeError =
  | 'unknown-node'
  | 'root'
  | 'already-allocated'
  | 'not-allocated'
  | 'not-adjacent'
  | 'no-points'
  | 'disconnects';

/** Resultado de uma ação na árvore: novo estado ou o motivo da recusa. */
export type TreeResult =
  | { readonly ok: true; readonly state: TreeState }
  | { readonly ok: false; readonly error: TreeError };

/** Estado inicial: só a raiz, nenhum ponto gasto. */
export function createTreeState(): TreeState {
  return { allocated: [] };
}

/** `true` se o nó está alocado; a raiz conta como sempre alocada. */
export function isAllocated(state: TreeState, nodeId: string): boolean {
  return nodeId === TREE_ROOT_ID || state.allocated.includes(nodeId);
}

/**
 * Pontos disponíveis: `(nível - 1) - nós alocados`, sem contar a raiz.
 *
 * Nível 1 não concede pontos; cada nível acima concede um.
 */
export function availablePoints(level: number, state: TreeState): number {
  if (!Number.isInteger(level) || level < 1) {
    throw new Error('level deve ser um inteiro >= 1.');
  }
  return level - 1 - state.allocated.length;
}

/**
 * Aloca um nó, gastando 1 ponto.
 *
 * Só aceita nó existente, adjacente a um nó já alocado (a raiz conta) e com
 * ponto disponível para o nível informado.
 */
export function allocate(
  nodes: readonly TreeNode[],
  state: TreeState,
  nodeId: string,
  level: number,
): TreeResult {
  if (nodeId === TREE_ROOT_ID) {
    return reject('root');
  }
  if (state.allocated.includes(nodeId)) {
    return reject('already-allocated');
  }
  const node = findNode(nodes, nodeId);
  if (node === undefined) {
    return reject('unknown-node');
  }
  if (availablePoints(level, state) <= 0) {
    return reject('no-points');
  }
  if (!node.edges.some((edgeId) => isAllocated(state, edgeId))) {
    return reject('not-adjacent');
  }

  return accept([...state.allocated, nodeId]);
}

/**
 * Remove um nó alocado, devolvendo o ponto.
 *
 * A remoção só é permitida se todos os nós restantes continuarem ligados à
 * raiz por nós alocados. A raiz nunca pode ser removida.
 */
export function deallocate(
  nodes: readonly TreeNode[],
  state: TreeState,
  nodeId: string,
): TreeResult {
  if (nodeId === TREE_ROOT_ID) {
    return reject('root');
  }
  if (!state.allocated.includes(nodeId)) {
    return reject('not-allocated');
  }

  const remaining = state.allocated.filter((id) => id !== nodeId);
  if (!isConnectedToRoot(nodes, remaining)) {
    return reject('disconnects');
  }

  return accept(remaining);
}

/** Devolve todos os pontos: mantém só a raiz. */
export function respec(): TreeState {
  return createTreeState();
}

/**
 * Modificadores dos nós alocados, com fonte `tree:<id>`.
 *
 * A ordem segue a ordem dos nós no grafo, para ser determinística. A raiz não
 * tem modificadores, mas é incluída por completude.
 */
export function treeModifiers(
  nodes: readonly TreeNode[],
  state: TreeState,
): StatModifier[] {
  const allocated = new Set(state.allocated);
  const modifiers: StatModifier[] = [];

  for (const node of nodes) {
    if (node.id !== TREE_ROOT_ID && !allocated.has(node.id)) {
      continue;
    }
    for (const mod of node.mods) {
      modifiers.push({
        stat: mod.stat,
        type: mod.type,
        value: mod.value,
        source: `tree:${node.id}`,
      });
    }
  }

  return modifiers;
}

function findNode(nodes: readonly TreeNode[], nodeId: string): TreeNode | undefined {
  return nodes.find((node) => node.id === nodeId);
}

/** `true` se todos os ids estão ligados à raiz usando só nós do conjunto. */
function isConnectedToRoot(
  nodes: readonly TreeNode[],
  allocated: readonly string[],
): boolean {
  const remaining = new Set<string>([TREE_ROOT_ID, ...allocated]);
  const visited = new Set<string>([TREE_ROOT_ID]);
  const queue: string[] = [TREE_ROOT_ID];

  while (queue.length > 0) {
    const current = queue.shift();
    if (current === undefined) {
      break;
    }
    const node = findNode(nodes, current);
    if (node === undefined) {
      continue;
    }
    for (const edgeId of node.edges) {
      if (!remaining.has(edgeId) || visited.has(edgeId)) {
        continue;
      }
      visited.add(edgeId);
      queue.push(edgeId);
    }
  }

  return allocated.every((id) => visited.has(id));
}

function accept(allocated: readonly string[]): TreeResult {
  return { ok: true, state: { allocated } };
}

function reject(error: TreeError): TreeResult {
  return { ok: false, error };
}
