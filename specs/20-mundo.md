# Mundo, movimento e combate espacial (src/sim/world)

## Princípios
- Um World é um objeto instanciável: createWorld(mapData, seed). Sem estado global.
  Várias instâncias podem coexistir (dungeons privadas, mapa compartilhado).
- Estado serializável. step(world, commands) -> events. O cliente nunca altera o
  estado; só envia comandos.
- Tick lógico fixo de 10/s. RNG com semente, consumido sempre na mesma ordem.
  Entidades processadas em ordem de id.

## Mapa (data/maps/*.json)
{ id, width, height, type: "field"|"dungeon_instance"|"dungeon_pvp", pvp: bool,
  walkable: matriz ou camada, spawnPoints: [{id, x, y}], spawnGroups: [...] }
Validado por zod. Campo pvp existe, mas não há lógica de PvP neste marco.

## Entidades
{ id, kind: "hero"|"mob", x, y (tile), hp, stats (computeStats), facing, state }
Uma entidade por tile (não se sobrepõem).

## Movimento
- 8 direções; custo diagonal 1.4; sem cortar quina de parede.
- A* determinístico (desempate por ordem fixa).
- Velocidade em tiles/s; ticks por tile = round(10 / velocidade).
- Adjacência de combate corpo a corpo: tile vizinho, incluindo diagonal.
- Interpolação é só visual; o cliente recebe move{from, to, ticks}.

## Comandos (com tick)
move{entityId, x, y} | attack{entityId, targetId} | stop{entityId}
Validados pela sim (alcance, entidade viva, tile andável). Comando inválido é ignorado.

## Ataque
- attack: a entidade vai até ficar adjacente ao alvo e ataca no intervalo dado pelos
  stats (computeStats). Se o alvo anda, recalcula o caminho no máximo a cada 5 ticks.
- Alvo morto ou inalcançável: a entidade fica ociosa.
- Dano, crítico, XP e nível reaproveitam as regras do Marco 1/2.

## Eventos (todos com tick e ids)
move{id, from, to, ticks} | attack | damage | death | respawn | levelUp | targetLost

## Invariantes (viram testes)
- Mesma semente + mesmo log de comandos = exatamente a mesma lista de eventos.
- Nenhuma entidade ocupa um tile bloqueado ou ocupado.
- A* nunca atravessa parede; sem caminho, o comando falha sem travar o jogo.
- Duas instâncias do mesmo mapa não interferem entre si.
- Nenhum import de I/O, Date ou Math.random em src/sim.