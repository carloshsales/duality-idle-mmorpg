# Árvore de habilidades (data/tree.json, src/sim/tree.ts)

## Estrutura
Nó: { id, name, kind: "small"|"notable"|"keystone", x, y, edges: [ids], mods: [...] }
Um nó raiz "origem" (sem modificadores, sempre alocado, custo zero).
Os nós têm posição (x, y) para a tela desenhar o grafo.

## Regras de alocação
- Custo: 1 ponto por nó.
- Só aloca nó adjacente a um nó já alocado (ou à raiz).
- Remover nó só se os restantes continuarem conectados à raiz.
- Respec: devolve todos os pontos, mantém só a raiz.
- Pontos disponíveis = (nível - 1) - nós alocados (sem contar a raiz).

## Conteúdo inicial (valores são chutes; o balance ajusta)
Ramo OFENSIVA (A): origem - A1 - A2 - A3 - A4 - A5 - A6
 A1 small: +0.04 increased atk
 A2 small: +0.03 flat critChance
 A3 small: +0.05 increased atk
 A4 notable "Carrasco": +0.10 increased atk, +0.15 flat critMult
 A5 small: +0.03 flat critChance
 A6 keystone "Golpe Pesado": +0.60 more atk, -0.25 more attackSpeed

Ramo RITMO (B): origem - B1 - B2 - B3 - B4 - B5 - B6
 B1 small: +0.04 increased attackSpeed
 B2 small: +0.04 increased attackSpeed
 B3 notable "Mãos Ágeis": +0.10 increased attackSpeed, +0.02 flat critChance
 B4 small: +0.04 increased attackSpeed
 B5 small: +0.05 increased atk
 B6 keystone "Frenesi": +0.35 more attackSpeed, -0.20 more atk

Ramo SOBREVIVÊNCIA (C): origem - C1 - C2 - C3 - C4 - C5 - C6
 C1 small: +0.06 increased hp
 C2 small: +2 flat def
 C3 small: +0.06 increased hp
 C4 notable "Pele Dura": +0.12 increased hp, +3 flat def
 C5 small: +2 flat def
 C6 keystone "Inabalável": +0.30 more hp, -0.15 more attackSpeed

Pontes entre ramos (arestas extras): A2-B1, B2-C1, C2-A1.

## Validação (zod + grafo, na carga)
Ids únicos; arestas bidirecionais e para nós existentes; todos os nós alcançáveis
a partir da raiz; exatamente uma raiz; keystones têm sempre um efeito negativo.

## Persistência (localStorage)
Salvar: version, level, xp, inventário, ids dos nós alocados.
Ler com validação; save inválido ou de versão antiga é descartado com aviso
(nunca quebra o jogo). Sem segredos nem lógica de jogo no save.