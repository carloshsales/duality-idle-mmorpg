# Dados de balanceamento

Arquivos JSON de balanceamento ficam aqui (`mobs.json`, `xp.json`, `drops.json`,
`combat.json`), validados por schema. Nenhum número de balanceamento deve ser
hardcoded no código.

| Arquivo       | Conteúdo                                                                                  |
| ------------- | ----------------------------------------------------------------------------------------- |
| `mobs.json`   | Nível, nome, HP, ATK, DEF, intervalo de ataque, crítico, XP, peso de spawn e drops de cada mob. |
| `xp.json`     | `maxLevel` e a fórmula da curva (`base`, `exponent`). Os níveis são derivados da fórmula. |
| `combat.json` | Herói, semente padrão, variação de dano, variação de XP, respawn e revive.                |
| `drops.json`  | Itens, grau e chance de drop.                                                             |

Para adicionar um número novo: crie o campo no JSON, valide no schema zod em
`src/data/` e use-o pela configuração. Se a simulação precisar dele, ele entra
em `CombatConfig` — nunca em constante no código.

Dado inválido falha na carga com `DataValidationError` (definido em
`src/data/errors.ts`), com arquivo, caminho do campo e motivo na mensagem.
