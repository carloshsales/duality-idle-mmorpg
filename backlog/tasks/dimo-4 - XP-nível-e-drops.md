---
id: DIMO-4
title: XP, nível e drops
status: To Do
assignee: []
created_date: '2026-12-08T01:18:25Z'
updated_date: '2026-12-08T01:23:05Z'
labels: []
dependencies:
  - DIMO-3
ordinal: 4000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Leia specs/01-combate.md e specs/02-dados-e-progressao.md

Curva de XP em data/xp.json (níveis 1 a 10), tabela de drops em data/drops.json com RNG com semente, inventário simples.

Fora de escopo: UI, skills, status.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 XP acumulado leva ao nível correto; mesma semente gera os mesmos drops; level up emite evento levelUp.
<!-- AC:END -->
