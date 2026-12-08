# Combate (src/sim)

## Tempo
- Tick lógico fixo: 10 ticks por segundo (100 ms). A sim nunca lê relógio real.
- Intervalo de ataque em ticks: round(segundos * 10).

## Entidades (valores iniciais)
Herói nível 1: HP 100, ATK 10, DEF 0, intervalo 1.0 s, crítico 10% x1.5
Crescimento por nível: +12 HP, +2 ATK

## Dano
dano = max(1, round(ATK * variação - DEF_alvo))
variação = valor aleatório com semente em [0.9, 1.1]
se crítico: dano = round(dano * 1.5)

## Ciclo de vida
1. Um mob nasce (sorteio ponderado por pesos em data) e o herói o ataca.
2. Cada lado ataca quando seu contador de ticks chega a zero.
3. Mob morre: evento mobDeath, depois drop e XP; próximo mob nasce após 10 ticks.
4. Herói morre: evento heroDeath, revive com HP cheio após 30 ticks, sem penalidade
   (Marco 1). O mob atual é descartado.

## Eventos (tipados, em ordem de ocorrência, com campo tick)
attack {tick, source, target}
damage {tick, target, amount, crit}
mobDeath {tick, mobId}
heroDeath {tick}
drop {tick, itemId}
levelUp {tick, newLevel}

## RNG
mulberry32 com semente. Um único RNG por simulação, sempre consumido na mesma ordem.

## Invariantes (viram testes)
- Mesma semente + mesmos dados = exatamente a mesma lista de eventos.
- Dano >= 1. HP nunca fica negativo nos eventos.
- Toda luta termina (limite de segurança de ticks por luta).
- Nenhum import de I/O, Date ou Math.random em src/sim.