---
id: DIMO-9
title: Erros e validação em módulo próprio
status: Done
assignee: []
created_date: '2026-12-10T13:15:38Z'
updated_date: '2026-12-10T15:19:21Z'
labels: []
dependencies:
  - DIMO-8
type: task
ordinal: 9000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Mover DataValidationError para src/data/errors.ts (usado por mobs, drops, xp) e tirar a validação embutida de src/sim/combat.ts:256 para um módulo separado.

Fora de escopo: mudar comportamento.
Dependências: DIMO-8.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 teste golden (mesma semente = mesma lista de eventos, antes e depois) passa
- [ ] #2 combat.ts abaixo de ~250 linhas
<!-- AC:END -->
