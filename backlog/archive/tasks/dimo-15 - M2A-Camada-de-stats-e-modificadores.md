---
id: DIMO-15
title: '[M2A] Camada de stats e modificadores'
status: Done
assignee: []
created_date: '2026-12-11T03:27:04Z'
updated_date: '2026-12-11T11:21:24Z'
labels: []
dependencies: []
ordinal: 1000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Leia specs/11-modificadores.md. Implemente src/sim/stats.ts (computeStats e tipos) conforme a spec. Pura, sem I/O.

Fora de escopo: integrar ao combate, UI, árvore.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 ordem das fontes não altera o resultado
- [x] #2 fórmula flat/increased/more correta
- [x] #3 limites aplicados
- [x] #4 testes cobrem cada regra
<!-- AC:END -->
