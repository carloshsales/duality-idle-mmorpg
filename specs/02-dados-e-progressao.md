# Dados e progressão

## data/mobs.json (valores iniciais)
slime:  HP 30,  ATK 4,  DEF 0, intervalo 1.5 s, xp 10, peso 60
goblin: HP 60,  ATK 8,  DEF 1, intervalo 1.2 s, xp 25, peso 30
orc:    HP 140, ATK 14, DEF 3, intervalo 1.5 s, xp 70, peso 10

Formato de cada mob (validado por zod):
{ "id": "slime", "name": "Slime", "hp": 30, "atk": 4, "def": 0,
  "attackSeconds": 1.5, "xp": 10, "spawnWeight": 60, "drops": ["slime_gel"] }

## XP (data/xp.json)
xpParaProximo(nível) = round(30 * nível^1.5), níveis 1 a 10 (nível máximo = 10)
Meta: nível 10 em ~10 a 15 minutos de jogo. O ajuste final vem do balance.

## Drops (data/drops.json)
Cada item: id, nome, grau (comum | incomum | raro), chance por morte do mob dono.
Valores iniciais: comum 30%, incomum 8%, raro 1%. Sorteio com o mesmo RNG da luta.
Inventário: mapa itemId -> quantidade. Sem equipamento ainda.

## Regras
- Nenhum número de balanceamento fora de data/.
- Dado inválido falha na carga com mensagem clara (arquivo, campo, motivo).