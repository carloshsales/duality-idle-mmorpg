## Codex de monstros

- Inspiração: MIR4
- Tiers por espécie: bronze, prata, ouro, platina, diamante (limites em data/codex.json)
- Tier por região: N de M espécies (permite pular parte das iniciais)
- Requisito reduzido por diferença de nível (jogador forte não volta pra área inicial)
- Bônus iniciais pequenos; teto global de bônus do codex
- Fit: fonte de modificadores; contador kills[mobId] no servidor
- Depende de: modificadores, itens, drops, persistência
- Fase prevista: Marco 3
- Em aberto: bônus por personagem ou por conta? offline conta?

## Kit do Guerreiro (ideia, nomes provisórios)

Slots: 1 passiva da classe, 4 ativas, 1 ultimate.

- Passiva "Berserk": ao receber dano, ganha stacks de ataque (máx. 10). Os stacks
  resetam após 5 s sem receber nenhum dano.
- Skill 1 "Estocada": avança até o alvo e causa dano. Aplica sangramento.
- Skill 2 "Avanço" (buff): aumenta velocidade de movimento e de ataque por um tempo.
- Skill 3 "Giro de Espada": gira a espada causando dano em área.
- Skill 4 "Destruição": golpe no chão que solta um ataque em linha reta e atinge
  todos os alvos no caminho.
- Ultimate: 10 ataques rápidos em sequência contra um único alvo, causando dano e
  recuperando vida. Se o alvo morrer antes do fim da sequência, a recarga é
  reduzida em X segundos.

## Efeito de status: Sangramento (decisões tomadas)
- Dano ao longo do tempo: 5 s de duração, 1 tick por segundo.
- Não empilha. O alvo só pode receber novo sangramento do mesmo personagem 15 s
  após o anterior (a contar da aplicação; confirmar na spec).
- O "2% da vida máxima" era só exemplo de alinhamento. A fórmula real fica para
  o balanceamento e deve ter proteção contra mobs de muito HP.
- Efeitos de status ficam em data/ (duração, tick, base de dano, regra de
  empilhamento). O código do sistema de status é escrito uma vez.

## Nós da árvore ligados às skills (ideias, nomes provisórios)
Pequenos: Músculos Rijos (+% vida), Pele Calejada (+defesa), Fio Afiado (+crítico).
Notáveis:
- Sede de Sangue: +dano e +duração do sangramento.
- Estocada Profunda: Estocada com mais dano e mais chance de aplicar sangramento.
- Mestre das Lâminas: skills com tag melee têm menos recarga.
- Passo Decisivo: Avanço com