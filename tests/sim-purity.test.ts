import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

const SIM_DIR = fileURLToPath(new URL('../src/sim', import.meta.url));

const FORBIDDEN_PATTERNS: ReadonlyArray<{ pattern: RegExp; label: string }> = [
  { pattern: /Math\.random\s*\(/, label: 'Math.random' },
  { pattern: /Date\.now\s*\(/, label: 'Date.now' },
  { pattern: /performance\.now\s*\(/, label: 'performance.now' },
  { pattern: /\bfetch\s*\(/, label: 'fetch' },
  { pattern: /\bdocument\./, label: 'document' },
  { pattern: /\bwindow\./, label: 'window' },
  { pattern: /\bsetTimeout\s*\(/, label: 'setTimeout' },
  { pattern: /\bsetInterval\s*\(/, label: 'setInterval' },
];

function listTypeScriptFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      return listTypeScriptFiles(path);
    }
    return entry.name.endsWith('.ts') ? [path] : [];
  });
}

function importSpecifiers(source: string): string[] {
  const specifiers: string[] = [];
  const patterns = [/from\s+['"]([^'"]+)['"]/g, /import\s*\(\s*['"]([^'"]+)['"]\s*\)/g];

  for (const pattern of patterns) {
    for (const match of source.matchAll(pattern)) {
      const specifier = match[1];
      if (specifier !== undefined) {
        specifiers.push(specifier);
      }
    }
  }

  return specifiers;
}

describe('pureza de src/sim', () => {
  const files = listTypeScriptFiles(SIM_DIR);

  it('encontra os arquivos da simulação', () => {
    expect(files.length).toBeGreaterThan(0);
  });

  it('não importa módulos de I/O ou de plataforma', () => {
    const violations: string[] = [];

    for (const file of files) {
      for (const specifier of importSpecifiers(readFileSync(file, 'utf8'))) {
        if (!specifier.startsWith('.')) {
          violations.push(`${file}: ${specifier}`);
        }
      }
    }

    expect(violations).toEqual([]);
  });

  it('não usa relógio real, aleatoriedade global ou APIs de I/O', () => {
    const violations: string[] = [];

    for (const file of files) {
      const source = readFileSync(file, 'utf8');
      for (const { pattern, label } of FORBIDDEN_PATTERNS) {
        if (pattern.test(source)) {
          violations.push(`${file}: ${label}`);
        }
      }
    }

    expect(violations).toEqual([]);
  });
});
