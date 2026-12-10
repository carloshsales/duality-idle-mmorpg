import { describe, expect, it } from 'vitest';

import { TICK_MS } from '../src/sim';

describe('estrutura do projeto', () => {
  it('expõe um tick lógico positivo', () => {
    expect(TICK_MS).toBeGreaterThan(0);
    expect(Number.isInteger(TICK_MS)).toBe(true);
  });
});
