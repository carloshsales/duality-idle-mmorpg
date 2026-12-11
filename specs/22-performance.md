# Orçamento de desempenho (Marco 3)

## Dispositivos de referência
- Desktop: (definir o seu) | Celular: Android intermediário de 3 a 4 anos (definir).
- Medição sempre no build de produção (npm run build && npm run preview).

## Orçamento por frame (60 fps = 16,6 ms)
- Simulação <= 2 ms por frame (pico <= 4 ms). Render <= 8 ms. UI <= 2 ms.
- Nenhuma travada > 50 ms em 5 minutos de cenário de teste.
- Memória estável: sem crescimento contínuo em 10 minutos.

## Cenários de teste (data/bench/*.json, replay de comandos com semente)
- S1 "campo denso": 300 entidades visíveis (herói, 100 mobs, 200 figurantes
  simulando outros jogadores).
- S2 "luta de boss": boss + 20 adds, efeitos ligados.
- Meta: S1 e S2 a 60 fps no desktop e >= 30 estáveis no celular de referência.

## Regras de código
- Sem alocação no caminho quente (loop de desenho e step da sim): reuso de objetos e arrays.
- Pool para sprites, textos de dano e partículas, com teto.
- Culling por câmera para tiles e entidades. Chão em chunks pré-renderizados.
- Atlas por área; sem troca de textura desnecessária.
- Consultas espaciais por spatial hash. Pathfinding com orçamento por tick.
- Mobs longe de jogadores dormem.
- A sim roda em Web Worker via adaptador (comandos e eventos em lote por tick). A sim
  em si continua pura e testável no Node.
- Passo fixo de 10 ticks/s; máx. N ticks de recuperação por frame.
- HUD a ~10 Hz. Nenhum carregamento durante o jogo.

## Qualidade adaptativa
Níveis: Alto, Médio, Baixo, Auto. Auto reduz efeitos quando o frame médio passa do
orçamento por X segundos. O que cada nível desliga fica em data/quality.json.

## Instrumentação (só com ?debug)
Overlay: FPS, ms de frame, ms de sim, entidades visíveis, chamadas de desenho, heap.
Script `npm run bench`: roda a sim no Node com N entidades e imprime ticks/s e ms por tick.

## Aceite do marco
S1 e S2 dentro do orçamento nos dois dispositivos, com o relatório do overlay anexado.