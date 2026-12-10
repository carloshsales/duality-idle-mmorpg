/**
 * Modo de depuração do cliente.
 *
 * Todo o código de depuração (cronômetro de teste, controles de velocidade)
 * fica atrás deste módulo. `import.meta.env.DEV` é substituído por `false` no
 * build de produção, o que permite ao bundler remover o código de depuração
 * inteiro do bundle publicado.
 */

/**
 * `true` apenas em builds de desenvolvimento.
 *
 * A constante é exportada para ser usada diretamente na condição que protege o
 * código de depuração: assim o bundler enxerga um literal `false` no build de
 * produção e descarta o bloco inteiro.
 */
export const DEV_MODE = import.meta.env.DEV;

/** Nome do parâmetro de URL que liga recursos extras de depuração. */
const DEBUG_PARAM = 'debug';

/**
 * Indica se a URL pede explicitamente os recursos extras de depuração.
 *
 * Só tem efeito dentro de um build de desenvolvimento: em produção o módulo
 * inteiro é removido do bundle, então o parâmetro `?debug` é ignorado.
 */
export function isDebugRequested(search: string): boolean {
  return DEV_MODE && new URLSearchParams(search).has(DEBUG_PARAM);
}
