# Dados e progressão

Todos os números de balanceamento ficam em `data/*.json`, validados por schema
zod. Nenhum valor de balanceamento fica hardcoded no código.

## Módulos (src/data)
- `errors.ts`: `DataValidationError` e `formatPath` (erro e caminho do campo).
- `mobs.ts`, `drops.ts`, `xp.ts`, `combat.ts`: um por arquivo de dados.
- `index.ts`: reexporta tudo, inclusive o erro do módulo próprio.

## data/mobs.json (valores iniciais)
slime:  Nv 1, HP 30,  ATK 4,  DEF 0, intervalo 1.5 s, xp 10, peso 60
goblin: Nv 3, HP 60,  ATK 8,  DEF 1, intervalo 1.2 s, xp 25, peso 30
orc:    Nv 5, HP 140, ATK 14, DEF 3, intervalo 1.5 s, xp 70, peso 10

Formato de cada mob (validado por zod):
{ "id": "slime", "name": "Slime", "level": 1, "hp": 30, "atk": 4, "def": 0,
  "attackSeconds": 1.5, "critChance": 0, "critMultiplier": 1, "xp": 10,
  "spawnWeight": 60, "drops": ["slime_gel"] }

## data/xp.json
{ "maxLevel": 10, "curve": { "base": 30, "exponent": 1.5 } }

A curva é derivada da fórmula, não escrita à mão:
xpParaProximo(nível) = round(curve.base * nível^curve.exponent), níveis 1 a
`maxLevel` (no nível máximo o XP para o próximo é 0).
Meta: nível 10 em ~10 a 15 minutos de jogo. O ajuste final vem do balance.

## data/combat.json
Dados do herói, crescimento por nível, semente padrão, variação de dano e
variação de XP:
{ "defaultSeed": 20261209, "hero": { "maxHp": 100, "atk": 10, "def": 0,
  "attackSeconds": 1, "critChance": 0.1, "critMultiplier": 1.5 },
  "heroGrowth": { "hpPerLevel": 12, "atkPerLevel": 2 },
  "mobRespawnSeconds": 1, "heroReviveSeconds": 3, "variationMin": 0.9,
  "variationMax": 1.1, "maxSecondsPerFight": 1000, "xpVariation": 0.1 }

## data/drops.json
Cada item: id, nome, grau (comum | incomum | raro), chance por morte do mob dono.
Valores iniciais: comum 30%, incomum 8%, raro 1%. Sorteio com o mesmo RNG da luta.
Inventário: mapa itemId -> quantidade. Sem equipamento ainda.

## Regras
- Nenhum número de balanceamento fora de data/.
- Dado inválido falha na carga com mensagem clara (arquivo, campo, motivo).
- O erro é sempre `DataValidationError`, vindo de `src/data/errors.ts`.
- Mudar um valor no JSON altera a simulação (travado em tests/balance-data.test.ts).
