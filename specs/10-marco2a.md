# Marco 2A: stats, modificadores e árvore de habilidades

Objetivo: o jogador gasta pontos numa árvore de nós conectados (estilo PoE2) e
sente o efeito no combate. Com o mesmo herói, dá para montar builds diferentes.

## Decisões
- Um sistema só: a árvore é o sistema de pontos de status.
- Pontos: 1 por level up (níveis 2 a 10 = 9 pontos). Nível máximo continua 10.
- A árvore tem 18 nós; com 9 pontos o jogador toma ~metade: escolher importa.
- Respec gratuito e ilimitado (alpha).
- Persistência local (localStorage) neste marco; o servidor assume depois.
- Toda fonte de bônus emite modificadores no formato único (ver 11-modificadores).

## Fora de escopo
Itens, skills ativas, codex, pets, mapas, servidor, arte final.

## Pronto quando
1. Stats finais vêm só de computeStats; o combate usa esses stats.
2. Sem nenhum ponto alocado, a luta é idêntica à do Marco 1 (golden test).
3. Alocar e remover nós respeita adjacência e conectividade; respec funciona.
4. Tela da árvore mostra preview do efeito antes de confirmar.
5. Fechar e reabrir a página preserva nível, XP, inventário e árvore.
6. Três builds de exemplo (ofensivo, veloz, tanque) têm desempenho visivelmente
   diferente na tabela do balance.