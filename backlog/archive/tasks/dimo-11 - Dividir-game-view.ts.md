---
id: DIMO-11
title: Dividir game-view.ts
status: Done
assignee: []
created_date: '2026-12-10T13:15:47Z'
updated_date: '2026-12-10T15:36:02Z'
labels: []
dependencies:
  - DIMO-10
type: task
ordinal: 11000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Separar src/client/game-view.ts (418 linhas, 7 responsabilidades) em módulos por responsabilidade (ex.: render de entidades, barras, números de dano, log, efeitos). Sem mudar comportamento.

Fora de escopo: novas funcionalidades, mudanças visuais.
Dependências: DIMO-10.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 nenhum arquivo do cliente acima de ~250 linhas
- [ ] #2 o jogo se comporta igual ao abrir (verificação manual do usuário)
- [ ] #3 testes passam
<!-- AC:END -->
