# Marco 1: herói que luta sozinho no navegador

Objetivo: combate idle agradável de assistir, nível 1 a 10 em ~10-15 min.

## Decisões
- Cliente: Canvas 2D simples (retângulos coloridos no lugar de sprites).
- Simulação: src/sim, tick lógico fixo, RNG com semente (mulberry32).
- A simulação emite eventos tipados; o cliente apenas os toca:
  attack, damage(crit?), mobDeath, drop, levelUp.
- Dados em data/: mobs.json, xp.json, drops.json, validados com zod.
- 1 herói, 3 mobs (fácil/médio/difícil), 1 mapa.

## Fora de escopo
Servidor, contas, offline, skills, status, arena, correio, sprites finais.

## Pronto quando
1. Herói mata mobs sozinho e chega ao nível 10 em ~10-15 min.
2. Os 3 mobs têm dificuldade claramente diferente.
3. Mesma semente = mesma luta (teste automático).
4. Mudar HP de um mob no JSON altera o jogo sem tocar em código.
5. Combate satisfatório de olhar por 2 minutos.