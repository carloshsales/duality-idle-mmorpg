---
id: DIMO-8
title: Balanceamento fora do código
status: Done
assignee: []
created_date: '2026-12-10T13:15:32Z'
updated_date: '2026-12-10T15:13:13Z'
labels: []
dependencies: []
type: task
ordinal: 8000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Mover para data/ os valores hardcoded: crítico dos mobs (src/data/mobs.ts:102-103), curva de XP default e maxLevel (src/sim/progression.ts:33,38) e variação de dano 0.1 (src/sim/progression.ts:101). Atualizar specs/01 e 02 para citar data/combat.json.

Fora de escopo: alterar valores, UI.
Dependências: nenhuma.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 nenhum número de balanceamento fora de data/
- [ ] #2 testes existentes passam
- [ ] #3 mudar um valor no JSON altera a simulação (teste)
<!-- AC:END -->
