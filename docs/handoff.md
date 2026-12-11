## Handoff
- DIMO-19: adicionado `src/client/save.ts` (storage isolado, zod, versão) com load/save seguros; save inválido/versão antiga é descartado e removido.
- `src/sim` ganhou suporte a estado inicial (progressão/inventário) via config + validação (`types/validation/combat`), sem I/O.
- `src/client/app.ts` restaura save no mount (inclui nós alocados -> modifiers), mostra aviso no status quando descartado, e persiste periodicamente + ao ocultar/sair.
- Testes: `tests/save.test.ts` (round-trip, missing, JSON inválido, versão antiga, shape inválido, ids duplicados, erro de storage).
- Validação: `npm run typecheck`, `npm test`, `npm run lint` passaram.
- Commit sugerido: `feat: persist local save (DIMO-19)`
- Conferir manualmente: `npm run dev`; ganhar XP/drops, fechar/reabrir e confirmar estado; corromper/alterar versão da chave `duality-idle:save` no localStorage e confirmar aviso + jogo inicia zerado.
