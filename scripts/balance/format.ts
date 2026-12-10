import type { BalanceCell } from './table';

/**
 * Formatação da tabela de balanceamento para o terminal.
 *
 * A saída tem no máximo ~25 linhas: cabeçalho + uma linha por combinação
 * mob × nível do herói.
 */

/** Formata uma taxa no intervalo [0, 1] como porcentagem. */
export function formatPercent(value: number): string {
  return `${(value * 100).toFixed(0)}%`;
}

/** Formata um número com uma casa decimal. */
export function formatNum(value: number): string {
  return value.toFixed(1);
}

/** Monta as linhas da tabela (cabeçalho, separador e uma linha por célula). */
export function formatBalanceTable(cells: readonly BalanceCell[]): string[] {
  const rows: string[] = [
    'mob         lvl   win%   avg_s',
    '----------  ---  -----  ------',
  ];

  for (const cell of cells) {
    rows.push(
      `${cell.mobId.padEnd(10)}  ${String(cell.heroLevel).padStart(3)}  ${formatPercent(
        cell.winRate,
      ).padStart(5)}  ${formatNum(cell.avgSeconds).padStart(6)}`,
    );
  }

  return rows;
}
