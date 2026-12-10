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