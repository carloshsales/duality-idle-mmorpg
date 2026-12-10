import { createCombatConfig } from '../src/data/index';
import { formatBalanceTable } from './balance/format';
import { buildBalanceTable } from './balance/table';

/**
 * `npm run balance`: imprime a tabela de balanceamento mob × nível do herói.
 *
 * Usa a mesma simulação do jogo (`createSimulation` de `src/sim`) e a mesma
 * configuração montada pelos dados (`createCombatConfig` de `src/data`).
 */
export async function main(): Promise<void> {
  const base = createCombatConfig();
  const cells = buildBalanceTable(base);

  console.log(formatBalanceTable(cells).join('\n'));
}
