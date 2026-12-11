import { z } from 'zod';

import treeFile from '../../data/tree.json';
import { DataValidationError } from './errors';

/** Onde fica o arquivo padrão da árvore (usado nas mensagens de erro). */
export const TREE_SOURCE = 'data/tree.json';

const statNameSchema = z.enum(['hp', 'atk', 'def', 'attackSpeed', 'critChance', 'critMult']);
const modifierTypeSchema = z.enum(['flat', 'increased', 'more']);
const nodeKindSchema = z.enum(['small', 'notable', 'keystone']);

const treeModSchema = z.strictObject({
  stat: statNameSchema,
  type: modifierTypeSchema,
  value: z.number().finite('deve ser um número finito'),
});

const treeNodeSchema = z.strictObject({
  id: z.string().min(1, 'não pode ser vazio'),
  name: z.string().min(1, 'não pode ser vazio'),
  kind: nodeKindSchema,
  x: z.number().finite('deve ser um número finito'),
  y: z.number().finite('deve ser um número finito'),
  edges: z.array(z.string().min(1, 'não pode conter id vazio')),
  mods: z.array(treeModSchema),
});

const treeDocumentSchema = z
  .strictObject({
    nodes: z.array(treeNodeSchema).min(1, 'precisa de pelo menos um nó'),
  })
  .superRefine((tree, context) => {
    const nodesById = new Map<string, (typeof tree.nodes)[number]>();
    tree.nodes.forEach((node, index) => {
      if (nodesById.has(node.id)) {
        context.addIssue({
          code: 'custom',
          path: ['nodes', index, 'id'],
          message: `id duplicado: "${node.id}"`,
        });
        return;
      }
      nodesById.set(node.id, node);
    });

    const roots = tree.nodes
      .map((node, index) => ({ node, index }))
      .filter(({ node }) => node.id === 'origem');
    if (roots.length !== 1) {
      context.addIssue({
        code: 'custom',
        path: ['nodes'],
        message:
          roots.length === 0
            ? 'deve conter exatamente uma raiz com id "origem"'
            : 'deve conter exatamente uma raiz com id "origem" (encontradas: ' +
              String(roots.length) +
              ')',
      });
    } else if (roots[0]!.node.mods.length > 0) {
      context.addIssue({
        code: 'custom',
        path: ['nodes', roots[0]!.index, 'mods'],
        message: 'a raiz "origem" não pode ter modificadores',
      });
    }

    tree.nodes.forEach((node, index) => {
      const seenEdges = new Set<string>();
      node.edges.forEach((edgeId, edgeIndex) => {
        if (edgeId === node.id) {
          context.addIssue({
            code: 'custom',
            path: ['nodes', index, 'edges', edgeIndex],
            message: `aresta não pode apontar para o próprio nó: "${edgeId}"`,
          });
          return;
        }
        if (seenEdges.has(edgeId)) {
          context.addIssue({
            code: 'custom',
            path: ['nodes', index, 'edges', edgeIndex],
            message: `aresta duplicada: "${edgeId}"`,
          });
          return;
        }
        seenEdges.add(edgeId);

        const target = nodesById.get(edgeId);
        if (!target) {
          context.addIssue({
            code: 'custom',
            path: ['nodes', index, 'edges', edgeIndex],
            message: `aresta para nó inexistente: "${edgeId}"`,
          });
          return;
        }
        if (!target.edges.includes(node.id)) {
          context.addIssue({
            code: 'custom',
            path: ['nodes', index, 'edges', edgeIndex],
            message: `aresta não é bidirecional: "${node.id}" -> "${edgeId}"`,
          });
        }
      });

      if (node.kind === 'keystone') {
        const hasNegative = node.mods.some((mod) => mod.value < 0);
        if (!hasNegative) {
          context.addIssue({
            code: 'custom',
            path: ['nodes', index, 'mods'],
            message: `keystone "${node.id}" deve ter pelo menos um efeito negativo`,
          });
        }
      }
    });

    const root = nodesById.get('origem');
    if (!root || roots.length !== 1) {
      return;
    }

    const reachable = new Set<string>();
    const queue: string[] = [root.id];
    reachable.add(root.id);
    while (queue.length > 0) {
      const current = queue.shift();
      if (current === undefined) {
        break;
      }
      const node = nodesById.get(current);
      if (!node) {
        continue;
      }
      for (const edgeId of node.edges) {
        if (reachable.has(edgeId) || !nodesById.has(edgeId)) {
          continue;
        }
        reachable.add(edgeId);
        queue.push(edgeId);
      }
    }

    tree.nodes.forEach((node, index) => {
      if (!reachable.has(node.id)) {
        context.addIssue({
          code: 'custom',
          path: ['nodes', index, 'id'],
          message: `nó inalcançável a partir da raiz: "${node.id}"`,
        });
      }
    });
  });

/** Nó da árvore já validado. */
export type TreeNodeData = z.infer<typeof treeNodeSchema>;
/** Modificador de um nó da árvore, já validado. */
export type TreeModData = z.infer<typeof treeModSchema>;
/** Documento completo de `data/tree.json`. */
export type TreeDocument = z.infer<typeof treeDocumentSchema>;

/** Schema zod do arquivo `data/tree.json`. */
export const treeSchema = treeDocumentSchema;

/**
 * Valida um documento da árvore (já desserializado).
 *
 * Lança `DataValidationError` com arquivo, caminho do campo e motivo quando inválido.
 */
export function parseTree(raw: unknown, source = TREE_SOURCE): TreeDocument {
  const result = treeSchema.safeParse(raw);
  if (!result.success) {
    throw new DataValidationError(source, result.error.issues);
  }
  return result.data;
}

/** Lê e valida o `data/tree.json` embutido no bundle. */
export function loadTree(): TreeDocument {
  return parseTree(treeFile);
}
