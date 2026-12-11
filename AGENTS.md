# Projeto: Idle MMO (web, TypeScript)

## Como usar o Backlog (CLI)
- Listar tasks: `backlog task list`
- Ver uma task: `backlog task <id>`
- Iniciar: `backlog task edit <id> -s "In Progress"`
- Concluir: `backlog task edit <id> -s Done`
- Em caso de dúvida sobre um comando: `backlog task --help`
- Edite tasks só pelo CLI, nunca editando o arquivo .md à mão.

## Regras do projeto
- TypeScript + Vite + Vitest. Marco 1 não tem backend.
- src/sim é puro e determinístico: sem I/O, sem Date.now, sem Math.random (use RNG com semente).
- Números de balanceamento ficam em data/*.json, validados por schema. Nunca hardcode.
- Uma task por sessão. Leia só: este arquivo, a task e os arquivos do escopo.
- Testes: `npm test`. Devolva só as falhas.
- Após 3 tentativas falhas: pare e descreva o bloqueio em docs/handoff.md.
- Ao terminar: atualize docs/handoff.md (máx 10 linhas), marque a task como Done, commit.

## Comandos
- Pode rodar: npm test, npm run lint, npm run typecheck, npm run build,
  git status --short, git diff --stat.
- Nunca rodar: git commit/push/reset/checkout/clean/stash, npm run dev
  ou qualquer processo que não termina.
- Perguntar antes: instalar ou remover dependências.
- Saída enxuta: use reporter compacto nos testes e limite logs
  (ex.: `npm test 2>&1 | tail -n 40`). Nunca cole logs inteiros.
- Não repita um comando que acabou de passar. Não rode a suíte inteira
  se só um arquivo mudou (rode o teste do arquivo).

## Ao terminar uma task
- Atualize docs/handoff.md (máx. 10 linhas) e marque a task como Done.
- NÃO faça commit. Escreva no handoff uma linha com a mensagem de commit sugerida.
- Avise o que preciso conferir manualmente (ex.: abrir `npm run dev`).

- Sem jogo offline: o personagem só joga com o navegador aberto e conectado.
  O servidor simula apenas jogadores conectados.
- Automático online desativa após N mortes seguidas (N em data/).
- Sim no servidor; cliente só exibe e reconecta. Nada de lógica por frame/setInterval.
- Inatividade: desconectar após X minutos sem interação; limitar sessões simultâneas por conta.
- Passe: não dá tempo offline. Opções em estudo: slots, perfis de automação, filtros
  de coleta, bônus pequenos de XP/drop (sem poder bruto no PvP).
- Launcher (Tauri/Electron/Steam/Android): adiado. Código do cliente neutro ao invólucro.
- Nunca arquive, apague nem edite tasks Done ou arquivadas.
- Ao listar tasks, filtre por status (ex.: só To Do e In Progress). Não leia tasks arquivadas.