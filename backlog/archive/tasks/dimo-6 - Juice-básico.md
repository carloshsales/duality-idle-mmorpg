---
id: DIMO-6
title: Juice básico
status: Done
assignee: []
created_date: '2026-12-08T01:18:32Z'
updated_date: '2026-12-10T02:46:47Z'
labels: []
dependencies:
  - DIMO-5
modified_files:
  - src/client/juice.ts
  - src/client/game-view.ts
  - tests/juice.test.ts
ordinal: 6000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Flash ao ser atingido, recuo curto, tremor leve em crítico, números de dano maiores em crítico.

Fora de escopo: partículas, som, sprites.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 cada efeito dispara a partir do evento correspondente; todos os efeitos podem ser desligados por uma constante.
<!-- AC:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Juice puro e determinístico criado a partir dos eventos da simulação, com interruptor global JUICE_ENABLED.
<!-- SECTION:FINAL_SUMMARY:END -->
