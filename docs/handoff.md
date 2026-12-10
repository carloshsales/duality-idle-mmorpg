# Handoff — DIMO-4 (XP, nível e drops)

- `data/xp.json`: níveis 1..10 com `xpToNext` = round(30 * nível^1.5) (30, 85, 156, 240, 335, 441, 556, 679, 810, 0).
- `data/drops.json`: `slime_gel` (comum 30%), `goblin_ear` (incomum 8%), `orc_tusk` (raro 1%).
- `src/sim/progression.ts`: `applyXp` (sobe vários níveis de uma vez), `rollMobXp`, `defaultXpCurve`, `xpToNextLevel`.
- `src/sim/drops.ts`: `rollDrops` (1 valor de RNG por item, ordem fixa), inventário `Map<itemId, quantidade>`.
- `src/sim/combat.ts`: no `mobDeath` emite `drop` (um por item) e `levelUp` (um por nível ganho); estado expõe `progression` e `inventory`.
- `src/data/xp.ts` e `src/data/drops.ts`: schemas zod; `src/data/mobs.ts` resolve `drops` por id contra `data/drops.json`.
- `MobConfig` ganhou `xp` e `drops`; `CombatConfig` ganhou `xpCurve` e `xpVariation`.
- Testes novos em `tests/progression.test.ts` e `tests/progression-balance.test.ts` (XP→nível, semente→drops, ordem de eventos, dados reais).
- `npm test` (53), `npm run typecheck`, `npm run lint` e `npm run build` passam.
- Manual: rodar `npm run dev` e ver nível/XP subindo; alterar `chance` em `data/drops.json` muda o inventário.
- Commit sugerido: `feat: XP, nível e drops com curva e tabela em JSON (DIMO-4)`
