# Mobs, spawn, morte e automação

## Arquétipos (data/mobs.json ganha o campo)
- common: passivo; só reage ao ser atacado (persegue o agressor).
- elite e boss: agressivos; percebem o herói num raio (aggroRadius), perseguem,
  atacam e desistem ao passar de leashRadius do ponto de origem.
Mobs corpo a corpo neste marco.

## Máquina de estados do mob
idle -> chasing -> attacking -> returning -> idle | dead -> respawn
Leash: ao retornar, o mob recupera a vida e ignora o herói até chegar à origem.

## Spawn (data/maps)
spawnGroups: [{ id, mobId, count, area: {x, y, w, h}, respawnSec }]
Densidade é dado do mapa (campo: grupos de 2 a 4; dungeon: salas com bandos; boss: arena).

## Morte do herói
Volta ao último spawnPoint passado, vida cheia, sem penalidade. Mobs que o perseguiam
voltam à origem. (PvP e penalidade ficam para outro marco.)

## Automação (função pura, config em data/)
- Escolhe o alvo conforme prioridade (mais próximo, menor vida) dentro de uma faixa
  de nível (herói - X até herói + Y) e ataca.
- O jogador alterna manual/auto; clicar no chão ou em um mob assume o controle manual.
- Desativa-se após N mortes seguidas (N em data/), com aviso.

## Indicador de perigo
Cor do nome do mob por diferença de nível (verde, amarelo, vermelho), calculada
pela sim, não pelo cliente.

## Invariantes
- Mesma semente + mesmos comandos = mesmos eventos (inclusive IA e respawn).
- Mobs nunca ficam presos fora do leash; o herói morto nunca fica sem spawn.