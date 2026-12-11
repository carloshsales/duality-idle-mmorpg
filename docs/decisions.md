# Decisões de projeto (só acrescentar)

## Marco 1
- Sorteio de mobs por peso (spawnWeight) é provisório. Na versão final o jogador
  escolhe o alvo no mapa, com indicador de perigo por diferença de nível.
- data/combat.json existe fora do plano original de tasks. Conteúdo: (preencher).
- Julgamento de profundidade do combate adiado para o fim do Marco 2.
  Perguntas: troquei equipamento por escolha própria? Quis testar outra build?
  A árvore mudou o jeito de jogar? Voltei para ver o efeito?

## Arquitetura
- Camadas separadas: combate (src/sim), mundo (mapa, posição, spawn, NPCs) e
  política de automação (função pura com configuração em data/).
- Itens, árvore, skills, codex, pets e relíquias são fontes de modificadores no
  mesmo formato (camada única).
- A árvore de nós é o sistema de pontos de status (não há atributos separados).
- Simulação no servidor; o cliente só exibe e se reconecta. Nenhuma lógica de
  jogo depende de frames ou de setInterval.
- Cliente neutro ao invólucro (browser agora; launcher só depois, com dados).

## Sessão e jogo
- Sem jogo offline: o personagem só joga com o navegador aberto e conectado.
  O servidor simula apenas jogadores conectados.
- Inatividade: desconectar após X minutos sem interação; limitar sessões
  simultâneas por conta.

## Morte e automação
- PvE: volta ao último spawn passado, sem penalidade.
- PvP: tem penalidade (ex.: perda de XP), regras ainda a definir.
- O automático desativa após N mortes seguidas (N em data/), com aviso ao jogador.

## Monetização
- Passe: não dá tempo offline. Opções em estudo: slots, perfis de automação,
  filtros de coleta, bônus pequenos de XP e drop. Sem poder bruto no PvP.
- Poder bruto vendável (pets e relíquias) só depois, com teto global de bônus.

## Em aberto
- Aba em segundo plano: continua lutando ou pausa após alguns minutos?
- Codex: por personagem ou por conta?
- Penalidade de PvP: teto, imunidade, proteção de iniciantes.
- Launcher (Tauri/Electron/Steam/Android): adiado.


## Marco 3: mundo e combate espacial (decisões)
- Lógica em tiles com visual interpolado e diagonais. Padrões de skill são conjuntos de tiles.
- Local (single-player) com arquitetura pronta para servidor: o cliente só envia
  comandos (mover, atacar, skill); um módulo "servidor local" roda a sim.
- Skills: automático por prioridade configurável + hotkeys opcionais para ultimate e
  buffs (comandos com tick, determinísticos).
- Vista top-down 3/4 estilo Tibia. Sprites com direções (4 no início). Ordem de
  desenho por posição vertical.
- Densidade de mobs é dado do mapa (grupos de spawn por tipo de área: campo, dungeon, boss).
- Loot vai direto ao inventário (sem item no chão, sem coleta). Filtro de auto-venda
  por grau descarta ou vende itens baixos. Padrão conservador (só comum).
- Mapas têm propriedade pvp (true/false). Lógica de PvP fica para depois do Marco 3.
- Dungeons PvE: instância privada por grupo. Dungeons PvP: compartilhadas, separadas.
- O mundo é um objeto instanciável (id, sem estado global) para suportar várias instâncias.
- Inventário tem capacidade; itens têm sellValue; existe uma moeda básica.
- Em aberto: comportamento do automático com inventário cheio (itens que passam do filtro).
- Mobs em campo: comuns passivos até serem atacados; elites e bosses agressivos
  (percepção em raio, perseguição, leash).
- Controle: clique/toque no chão move, no mob ataca. WASD opcional no desktop.
- Arte provisória (formas com indicador de direção) até definir quem produz sprites.
  Sprites finais: 4 direções.
  - Desempenho é requisito do Marco 3, com orçamento por frame e cenários de teste
  (specs/22-performance.md). Renderer decidido por teste de carga (P3).
- A sim roda em Web Worker via adaptador de comandos e eventos; golden tests no Node.
- Qualidade adaptativa (Alto, Médio, Baixo, Auto) como recurso do jogador.