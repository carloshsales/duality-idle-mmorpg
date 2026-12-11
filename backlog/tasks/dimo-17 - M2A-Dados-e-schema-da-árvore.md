---
id: DIMO-17
title: '[M2A] Dados e schema da árvore'
status: To Do
assignee: []
created_date: '2026-12-11T03:27:21Z'
labels: []
dependencies:
  - DIMO-15
ordinal: 3000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Leia specs/12-arvore.md. Crie data/tree.json com os 18 nós, arestas e pontes descritos, mais schema zod e loader com a validação de grafo da spec.

Fora de escopo: alocação, UI.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 dado inválido falha com mensagem clara (arquivo, campo, motivo)
- [ ] #2 teste para cada regra de validação (id duplicado, aresta para nó inexistente, nó inalcançável, keystone sem efeito negativo)
<!-- AC:END -->
