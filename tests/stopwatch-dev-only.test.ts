import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { DEV_MODE, isDebugRequested } from '../src/client/dev-mode';

/**
 * Trava o cronômetro de teste como ferramenta de desenvolvimento (DIMO-10).
 *
 * - O código do cronômetro fica em `src/client/stopwatch.ts`.
 * - `src/client/app.ts` só o usa dentro de `if (DEV_MODE)`, e `DEV_MODE` vem
 *   de `import.meta.env.DEV`, que o bundler substitui por `false` no build de
 *   produção. Assim o bundle publicado não contém o cronômetro.
 * - O parâmetro `?debug` liga recursos extras de depuração, mas só vale em
 *   builds de desenvolvimento.
 */

const ROOT = fileURLToPath(new URL('../', import.meta.url));

function read(relativePath: string): string {
  return readFileSync(join(ROOT, relativePath), 'utf8');
}

describe('cronômetro só em modo dev', () => {
  it('o cronômetro fica num módulo próprio', () => {
    const source = read('src/client/stopwatch.ts');

    expect(source).toContain('export function createStopwatch');
    expect(source).toContain('export function stopwatchMarkup');
  });

  it('app.ts só monta o cronômetro dentro de DEV_MODE', () => {
    const source = read('src/client/app.ts');

    expect(source).toContain("import { DEV_MODE");
    expect(source).toMatch(/if \(DEV_MODE\)\s*\{[\s\S]*?createStopwatch\(/);
  });

  it('app.ts não usa import dinâmico, que geraria um chunk no build', () => {
    const source = read('src/client/app.ts');

    expect(source).not.toMatch(/\bimport\s*\(/);
  });

  it('DEV_MODE vem de import.meta.env.DEV', () => {
    const source = read('src/client/dev-mode.ts');

    expect(source).toContain('export const DEV_MODE = import.meta.env.DEV');
  });

  it('o parâmetro ?debug só vale em build de desenvolvimento', () => {
    expect(isDebugRequested('?debug')).toBe(DEV_MODE);
    expect(isDebugRequested('')).toBe(false);
    expect(isDebugRequested('?outro=1')).toBe(false);
  });
});
