---
id: DIMO-14
title: Velocidade de simulação em dev
status: To Do
assignee: []
created_date: '2026-12-10T13:22:19Z'
updated_date: '2026-12-10T13:23:07Z'
labels: []
dependencies:
  - DIMO-10
type: task
ordinal: 14000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Em modo dev (import.meta.env.DEV ou ?debug), controle de velocidade x1, x2, x4 que altera quantos ticks lógicos rodam por frame, sem alterar a simulação.

Fora de escopo: qualquer mudança de balanceamento.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 mesma semente gera os mesmos eventos em qualquer velocidade; o controle não existe no build de produção
<!-- AC:END -->
