---
id: DIMO-2
title: Combate puro com semente
status: To Do
assignee: []
created_date: '2026-12-08T01:18:03Z'
updated_date: '2026-12-08T01:23:05Z'
labels: []
dependencies:
  - DIMO-1
ordinal: 2000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Leia specs/01-combate.md

Em src/sim: tipos, RNG com semente (mulberry32), herói vs 1 mob, tick fixo, eventos tipados (attack, damage com flag de crítico, mobDeath, drop, levelUp). Dano e crítico simples.

Fora de escopo: UI, dados em JSON, XP, drops.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 mesma semente gera exatamente a mesma lista de eventos; dano nunca negativo; toda luta termina; nenhum import de I/O em src/sim.
<!-- AC:END -->
