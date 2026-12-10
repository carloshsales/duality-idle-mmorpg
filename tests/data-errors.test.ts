import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { DataValidationError } from '../src/data';

/**
 * Trava a organização dos módulos de erro e validação (DIMO-9).
 *
 * - `DataValidationError` mora em `src/data/errors.ts` e é compartilhado por
 *   mobs, drops, xp e combate (ninguém deve importar de outro módulo de dados).
 * - A validação da configuração de combate mora em `src/sim/validation.ts`, e
 *   `src/sim/combat.ts` fica pequeno (só a simulação).
 */

const ROOT = fileURLToPath(new URL('../', import.meta.url));

function read(relativePath: string): string {
  return readFileSync(join(ROOT, relativePath), 'utf8');
}

function countLines(source: string): number {
  return source.split('\n').filter((line) => line.trim().length > 0).length;
}

describe('módulo de erros de dados', () => {
  it('DataValidationError vem de src/data/errors.ts', () => {
    const errors = read('src/data/errors.ts');

    expect(errors).toContain('export class DataValidationError');
    expect(errors).toContain('export function formatPath');
  });

  it('mobs, drops, xp e combate importam o erro do módulo próprio', () => {
    for (const module of ['mobs', 'drops', 'xp', 'combat']) {
      const source = read(`src/data/${module}.ts`);

      expect(source, `${module}.ts deve importar de ./errors`).toMatch(
        /from '\.\/errors'/,
      );
      expect(source, `${module}.ts não deve importar o erro de outro módulo`).not.toMatch(
        /DataValidationError[^\n]*from '\.\/(mobs|drops|xp|combat)'/,
      );
    }
  });

  it('mobs.ts não declara mais a classe de erro', () => {
    expect(read('src/data/mobs.ts')).not.toContain('export class DataValidationError');
  });

  it('o erro continua sendo uma instância de Error exportada pelo índice', () => {
    const error = new DataValidationError('data/teste.json', [
      { path: [0, 'hp'], message: 'deve ser > 0' },
    ]);

    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe('DataValidationError');
    expect(error.source).toBe('data/teste.json');
    expect(error.message).toBe('data/teste.json: [0].hp: deve ser > 0');
  });
});

describe('módulo de validação da simulação', () => {
  it('a validação vive em src/sim/validation.ts', () => {
    const validation = read('src/sim/validation.ts');

    expect(validation).toContain('export function validateCombatConfig');
    expect(validation).toContain('export function validateCombatant');
  });

  it('combat.ts usa o módulo de validação em vez de validar por conta', () => {
    const combat = read('src/sim/combat.ts');

    expect(combat).toMatch(/from '\.\/validation'/);
    expect(combat).toContain('validateCombatConfig(config)');
    expect(combat).not.toContain('function validateConfig');
    expect(combat).not.toContain('function validateCombatant');
  });

  it('combat.ts fica abaixo de 250 linhas', () => {
    const combat = read('src/sim/combat.ts');

    expect(countLines(combat)).toBeLessThan(250);
  });

  it('src/sim não importa nada de fora (continua puro)', () => {
    const files = ['combat.ts', 'validation.ts', 'entities.ts'];
    for (const file of files) {
      const source = read(`src/sim/${file}`);
      const specifiers = [...source.matchAll(/from\s+'([^']+)'/g)].map(
        (match) => match[1],
      );

      for (const specifier of specifiers) {
        expect(specifier, `${file} não deve importar "${specifier}"`).toMatch(/^\./);
      }
    }
  });
});
