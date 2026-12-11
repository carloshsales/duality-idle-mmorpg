---
id: DIMO-18
title: '[M2A] Alocação de nós'
status: Done
assignee: []
created_date: '2026-12-11T03:27:22Z'
updated_date: '2026-12-11T11:41:16Z'
labels: []
dependencies:
  - DIMO-16
  - DIMO-17
ordinal: 4000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Leia specs/12-arvore.md. Implemente src/sim/tree.ts: allocate, deallocate, respec, pontos disponíveis e lista de modificadores dos nós alocados (com source "tree:<id>"). Funções puras.

Fora de escopo: UI, persistência.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 só aloca nó adjacente
- [x] #2 remover não desconecta nada
- [x] #3 respec devolve tudo
- [x] #4 pontos = (nível - 1) - alocados
- [x] #5 testes cobrem cada regra e casos de borda (sem pontos, nó raiz, nó já alocado)
<!-- AC:END -->
