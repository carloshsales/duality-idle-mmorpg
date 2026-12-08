# Handoff — DIMO-3 (dados em JSON com schema)

- `data/mobs.json`: slime (fácil), goblin (médio) e orc (difícil), com hp/atk/def/attackSeconds/xp/spawnWeight/drops.
- `src/data/mobs.ts`: schema zod (`mobsSchema`), loader (`loadMobs`, `loadMobConfigs`), conversão para `MobConfig` e `DataValidationError` com arquivo/campo/motivo.
- `zod` adicionado às dependências; `resolveJsonModule` habilitado no `tsconfig.json`.
- `src/sim` continua puro: o JSON é lido fora da simulação, que só recebe `MobConfig[]`.
- Testes novos em `tests/mobs-data.test.ts` (carga, erro claro, campo extra/id duplicado e HP alterado mudando a luta).
- `npm test` (20), `npm run typecheck`, `npm run lint` e `npm run build` passam.
- Manual: alterar `hp` de um mob em `data/mobs.json` e rodar `npm test -- mobs-data` para ver a luta mudar.
- Commit sugerido: `feat: mobs em JSON validados por zod (DIMO-3)`
