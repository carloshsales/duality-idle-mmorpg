# Camada de stats e modificadores (src/sim/stats.ts)

## Stats
hp, atk, def, attackSpeed, critChance, critMult
Base do herói nível 1: hp 100, atk 10, def 0, attackSpeed 1.0, critChance 0.10, critMult 1.5
Crescimento por nível vira modificador flat: hp +12 e atk +2 por nível acima do 1.
Intervalo de ataque em segundos = intervaloBase / attackSpeed.

## Modificador
{ stat, type: "flat" | "increased" | "more", value }
- flat: soma ao valor base.
- increased: somam entre si (0.10 = +10%).
- more: multiplicam entre si (0.20 = x1.20; -0.20 = x0.80).

## Fórmula
final = (base + Σflat) x (1 + Σincreased) x Π(1 + more)
Limites: attackSpeed >= 0.2; critChance entre 0 e 0.75; def >= 0; hp >= 1; atk >= 1.

## Regras
- computeStats(base, modifiers[]) é função pura, sem I/O e sem aleatoriedade.
- Nenhum sistema altera stat diretamente. Só emite modificadores.
- Cada modificador carrega "source" (ex.: "tree:A1", "level") para o preview
  e a tela "o que mudou".

## Invariantes (viram testes)
- Ordem das fontes não altera o resultado.
- Sem modificadores além do nível, a simulação gera os mesmos eventos do Marco 1.
- Limites aplicados em todos os casos.