---
id: DIMO-19
title: '[M2A] Persistência local'
status: Done
assignee: []
created_date: '2026-12-11T03:27:23Z'
updated_date: '2026-12-11T11:54:32Z'
labels: []
dependencies:
  - DIMO-18
ordinal: 5000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Leia a seção Persistência de specs/12-arvore.md. Salvar e carregar nível, XP, inventário e nós alocados em localStorage, com versão e validação (zod).

Fora de escopo: servidor, múltiplos personagens.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 fechar e reabrir mantém o estado
- [ ] #2 save inválido ou de versão antiga é descartado com aviso e o jogo abre normalmente
- [ ] #3 módulo de storage isolado (src/client/save.ts)
<!-- AC:END -->
