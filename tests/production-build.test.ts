import { describe, expect, it } from 'vitest';
import { build } from 'vite';

import { stopwatchMarkup } from '../src/client/stopwatch';

/**
 * Verifica o critério de aceitação principal do DIMO-10: o build de produção
 * não contém o cronômetro de teste.
 *
 * O bundle é gerado em memória com a mesma configuração do projeto, e depois
 * procuramos por qualquer vestígio do cronômetro (o texto do painel, o rótulo
 * "Cronômetro" e o resultado "10 min").
 */

const STOPWATCH_MARKERS = ['Cronômetro', '10 min', 'stopwatch__time', 'stopwatch__result'];

/** Trecho de JavaScript gerado pelo build. */
interface ScriptChunk {
  readonly fileName: string;
  readonly code: string;
}

function isScriptChunk(chunk: unknown): chunk is ScriptChunk {
  return (
    typeof chunk === 'object' &&
    chunk !== null &&
    'type' in chunk &&
    chunk.type === 'chunk' &&
    'fileName' in chunk &&
    typeof chunk.fileName === 'string' &&
    chunk.fileName.endsWith('.js') &&
    'code' in chunk &&
    typeof chunk.code === 'string'
  );
}

async function buildProduction(): Promise<ScriptChunk[]> {
  // Dentro do Vitest, `NODE_ENV` é `test`, e o Vite usa essa variável para
  // decidir o valor de `import.meta.env.DEV`. Sem trocar para `production`, o
  // bundler não removeria o cronômetro e o teste não provaria nada.
  const previousNodeEnv = process.env.NODE_ENV;
  process.env.NODE_ENV = 'production';

  try {
    const output = await build({
      logLevel: 'error',
      mode: 'production',
      build: {
        write: false,
        minify: false,
      },
    });

    const result = Array.isArray(output) ? output[0] : output;
    const chunks: unknown[] =
      result === undefined ? [] : 'output' in result ? result.output : [];

    return chunks.filter(isScriptChunk);
  } finally {
    process.env.NODE_ENV = previousNodeEnv;
  }
}

describe('build de produção sem cronômetro', () => {
  it('não contém nenhum vestígio do cronômetro', async () => {
    const scripts = await buildProduction();

    expect(scripts.length).toBeGreaterThan(0);

    const bundle = scripts.map((chunk) => chunk.code).join('\n');

    for (const marker of STOPWATCH_MARKERS) {
      expect(bundle, `o build de produção não deveria conter "${marker}"`).not.toContain(
        marker,
      );
    }
  });

  it('não gera um chunk separado para o cronômetro', async () => {
    const scripts = await buildProduction();

    expect(scripts).toHaveLength(1);
    expect(scripts[0]?.fileName).not.toContain('stopwatch');
  });

  it('o markup do cronômetro existe no código-fonte do cliente', () => {
    expect(stopwatchMarkup()).toContain('Cronômetro (teste)');
  });
});