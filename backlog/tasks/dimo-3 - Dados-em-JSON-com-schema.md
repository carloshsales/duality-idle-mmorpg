---
id: DIMO-3
title: Dados em JSON com schema
status: To Do
assignee: []
created_date: '2026-12-08T01:18:19Z'
updated_date: '2026-12-08T01:23:05Z'
labels: []
dependencies:
  - DIMO-2
ordinal: 3000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Leia specs/01-combate.md e specs/02-dados-e-progressao.md

data/mobs.json com 3 mobs (fácil, médio, difícil), schema zod e loader. A simulação passa a ler os mobs desse arquivo.

Fora de escopo: XP, drops, UI.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 dado inválido falha com mensagem clara; teste mostrando que mudar o HP de um mob no JSON altera o resultado da luta.
<!-- AC:END -->
