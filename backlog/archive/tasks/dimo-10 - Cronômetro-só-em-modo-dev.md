---
id: DIMO-10
title: Cronômetro só em modo dev
status: Done
assignee: []
created_date: '2026-12-10T13:15:42Z'
updated_date: '2026-12-10T15:33:00Z'
labels: []
dependencies:
  - DIMO-8
type: task
ordinal: 10000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
O cronômetro de teste (src/client/app.ts:11-12, 85-108) só roda em import.meta.env.DEV ou com ?debug na URL.

Fora de escopo: qualquer outra mudança no cliente.
Dependências: DIMO-8.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 build de produção não contém o cronômetro
- [ ] #2 em dev continua funcionando
<!-- AC:END -->
