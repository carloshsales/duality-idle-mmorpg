---
id: DIMO-22
title: '[M2A] Balance de builds'
status: To Do
assignee: []
created_date: '2026-12-11T03:27:27Z'
labels: []
dependencies:
  - DIMO-18
ordinal: 8000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
npm run balance também roda 3 builds de exemplo (ofensivo, veloz, tanque, definidos em data/builds.json como listas de nós) no nível 10 contra cada mob: taxa de vitória, tempo médio de luta e dano sofrido. Saída com no máximo ~25 linhas.

Fora de escopo: ajustar valores (só reportar).
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 usa a mesma simulação e a mesma árvore do jogo
- [ ] #2 mesma semente gera a mesma tabela
- [ ] #3 os builds diferem de forma visível nas métricas
<!-- AC:END -->
