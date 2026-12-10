# Combate (src/sim)

## Módulos
- `combat.ts`: o loop de combate e os eventos.
- `validation.ts`: validação da configuração (`validateCombatConfig`).
- `entities.ts`: criação do herói e das mobs, sorteio de spawn.
- `time.ts`, `rng.ts`, `damage.ts`, `drops.ts`, `progression.ts`, `types.ts`.

## Tempo
- Tick lógico fixo: 10 ticks por segundo (100 ms). A sim nunca lê relógio real.
- Intervalo de ataque em ticks: round(segundos * 10).

## Dados (data/combat.json)
Todos os números de balanceamento do combate vivem em `data/combat.json`,
validado por schema zod. Nenhum valor de balanceamento fica hardcoded no código.
- `defaultSeed`: semente padrão da simulação.
- `hero`: { maxHp, atk, def, attackSeconds, critChance, critMultiplier }.
- `heroGrowth`: { hpPerLevel, atkPerLevel }, crescimento do herói por nível.
- `mobRespawnSeconds`: espera até o próximo mob nascer.
- `heroReviveSeconds`: espera até o herói reviver.
- `variationMin` / `variationMax`: faixa da variação aleatória do dano.
- `maxSecondsPerFight`: limite de segurança de ticks por luta.
- `xpVariation`: variação do XP sorteado na morte da mob.
- `data/mobs.json`: HP, ATK, DEF, intervalo, crítico, XP, peso de spawn e drops por mob.
- `data/xp.json`: `maxLevel` e a fórmula `xpParaProximo(nivel) = round(base * nivel^exponent)`.

## Entidades (valores iniciais, em data/combat.json e data/mobs.json)
Herói nível 1: HP 100, ATK 10, DEF 0, intervalo 1.0 s, crítico 10% x1.5
Crescimento por nível: +12 HP, +2 ATK (em `heroGrowth` do data/combat.json).
A função pura `heroStatsAtLevel` (src/sim/progression.ts) aplica o crescimento.

## Dano
dano = max(1, round(ATK * variação - DEF_alvo))
variação = valor aleatório com semente em [variationMin, variationMax]
se crítico: dano = round(dano * critMultiplier)

## Ciclo de vida
1. Um mob nasce (sorteio ponderado por pesos em data/mobs.json) e o herói o ataca.
2. Cada lado ataca quando seu contador de ticks chega a zero.
3. Mob morre: evento mobDeath, depois drop e XP; próximo mob nasce após
   `mobRespawnSeconds`.
4. Herói morre: evento heroDeath, revive com HP cheio após `heroReviveSeconds`,
   sem penalidade (Marco 1). O mob atual é descartado.

## Eventos (tipados, em ordem de ocorrência, com campo tick)
attack {tick, source, target, intervalTicks}
damage {tick, target, amount, crit, source}
mobDeath {tick, mobId, mobLevel, xp}
heroDeath {tick}
drop {tick, itemId, rarity}
levelUp {tick, newLevel}

Os eventos carregam o que o cliente precisa para mostrar a luta: quem atacou
(`source`), o intervalo de ataque do atacante (`intervalTicks`), o XP concedido
(`xp`), o nível da mob (`mobLevel`) e o grau do item (`rarity`). Assim o
cliente não calcula regra de combate nenhuma.

## RNG
mulberry32 com semente. Um único RNG por simulação, sempre consumido na mesma ordem.

## Invariantes (viram testes)
- Mesma semente + mesmos dados = exatamente a mesma lista de eventos.
  Travado pelo teste golden: `tests/golden.test.ts` compara com a lista gravada
  em `tests/golden/events.json` (gerada por `node scripts/capture-golden.js`).
- Dano >= 1. HP nunca fica negativo nos eventos.
- Toda luta termina (limite de segurança de ticks por luta).
- Nenhum import de I/O, Date ou Math.random em src/sim.
- Nenhum número de balanceamento fora de data/ (ver tests/balance-data.test.ts).
- `combat.ts` fica abaixo de 250 linhas e não valida por conta
  (ver tests/data-errors.test.ts).

## Balanceamento (npm run balance)
- `scripts/balance.ts`: ponto de entrada; `scripts/balance/table.ts` roda as
  lutas; `scripts/balance/format.ts` monta a saída.
- Tabela mob × nível do herói (1, 3, 5, 7, 10): taxa de vitória e tempo médio.
- Saída máxima ~25 linhas (cabeçalho + 1 linha por combinação mob × nível).
- Usa a mesma simulação do jogo (`createSimulation` de src/sim) e a mesma
  configuração (`createCombatConfig` de src/data): sem lógica duplicada.
- Mesma semente gera a mesma tabela (ver tests/balance-levels.test.ts).