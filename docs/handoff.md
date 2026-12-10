# Handoff – DIMO-12 (balance por nível do herói)

- `npm run balance` agora imprime mob × nível do herói (1, 3, 5, 7, 10): win% e tempo médio (17 linhas).
- `data/combat.json` ganhou `heroGrowth` ({ hpPerLevel: 12, atkPerLevel: 2 }), os valores de `specs/01-combate.md`.
- `src/sim/progression.ts`: função pura `heroStatsAtLevel(base, growth, level)` aplica o crescimento; `CombatConfig.heroGrowth` novo.
- `scripts/balance/` novo: `table.ts` (rodadas), `format.ts` (saída); `scripts/balance.ts` só orquestra.
- Usa a mesma simulação do jogo (`createSimulation` de src/sim) e a mesma config (`createCombatConfig`).
- `tests/balance-levels.test.ts` (8 testes): saída ≤ 25 linhas, cobertura dos níveis, mesma semente = mesma tabela, semente diferente = tabela diferente.
- Validação: `tsc --noEmit` ok, `eslint .` ok, `prettier --check` ok nos arquivos novos, `vitest run` 110 ok (15 arquivos), `vite build` ok.
- Resultado: orc é 0% no nível 1 e 98% no nível 3; slime/goblin 100% em todos os níveis.
- Manual: rodar `npm run balance` e conferir a tabela; o herói ainda não ganha HP/ATK no jogo (crescimento só usado pelo balance).
- Commit sugerido: `feat: balance table by hero level (DIMO-12)`
