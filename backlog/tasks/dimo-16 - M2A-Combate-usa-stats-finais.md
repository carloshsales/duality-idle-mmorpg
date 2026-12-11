---
id: DIMO-16
title: '[M2A] Combate usa stats finais'
status: Done
assignee: []
created_date: '2026-12-11T03:27:20Z'
updated_date: '2026-12-11T11:30:23Z'
labels: []
dependencies:
  - DIMO-15
ordinal: 2000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Leia specs/11-modificadores.md e specs/01-combate.md. O herói passa a usar computeStats; crescimento por nível vira modificadores flat. Intervalo de ataque = intervaloBase / attackSpeed.

Fora de escopo: árvore, UI.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 sem outros modificadores, mesma semente gera exatamente os mesmos eventos do Marco 1 (teste golden)
- [x] #2 nenhum stat é alterado fora de computeStats
<!-- AC:END -->
