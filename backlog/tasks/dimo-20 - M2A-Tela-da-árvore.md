---
id: DIMO-20
title: '[M2A] Tela da árvore'
status: To Do
assignee: []
created_date: '2026-12-11T03:27:24Z'
labels: []
dependencies:
  - DIMO-19
ordinal: 6000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Leia specs/12-arvore.md. Tela que desenha o grafo (nós por kind, arestas, alocados em destaque), tooltip com modificadores, indicador de pontos disponíveis, botão de respec e preview do efeito nos stats (antes/depois) ao passar o mouse sobre um nó alocável. Nenhuma regra de alocação no cliente: usa src/sim/tree.ts.

Fora de escopo: arte final, animações, zoom e arraste do mapa.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 o jogador aloca, remove e faz respec pela tela
- [ ] #2 preview mostra a diferença de cada stat
- [ ] #3 arquivos do cliente abaixo de ~250 linhas
<!-- AC:END -->
