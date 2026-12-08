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