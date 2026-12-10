/**
 * Erros de carga e validação de dados.
 *
 * Ficam em módulo próprio (`src/data/errors.ts`) para que `mobs`, `drops`, `xp`
 * e `combat` compartilhem o mesmo tipo de erro, sem depender uns dos outros.
 */

/** Problema encontrado em um documento de dados, com caminho e motivo. */
export interface ValidationIssue {
  readonly path: readonly PropertyKey[];
  readonly message: string;
}

/** Erro de carga de dados, com arquivo, campo e motivo na mensagem. */
export class DataValidationError extends Error {
  readonly source: string;

  constructor(source: string, issues: readonly ValidationIssue[]) {
    const details = issues
      .map((issue) => `${formatPath(issue.path)}: ${issue.message}`)
      .join('; ');
    super(`${source}: ${details}`);
    this.name = 'DataValidationError';
    this.source = source;
  }
}

/** Monta o caminho legível de um campo (`[0].hp`, `hero.maxHp`, `(raiz)`). */
export function formatPath(path: readonly PropertyKey[]): string {
  if (path.length === 0) {
    return '(raiz)';
  }

  return path.reduce<string>((formatted, segment) => {
    if (typeof segment === 'number') {
      return `${formatted}[${segment}]`;
    }
    return formatted.length === 0 ? String(segment) : `${formatted}.${String(segment)}`;
  }, '');
}
