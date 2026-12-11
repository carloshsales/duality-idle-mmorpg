import { describe, expect, it } from 'vitest';
import { build } from 'vite';

import { createCombatConfig } from '../src/data';
import { createSimulation, type SimEvent } from '../src/sim';
import { speedControlMarkup, SPEED_OPTIONS } from '../src/client/speed-control';

/**
 * DIMO-14: velocidade de simulação em dev.
 *
 * - A velocidade só muda quantos ticks rodam por frame; a simulação é a mesma.
 * - Mesma semente => mesmos eventos, independente de quantos ticks por passo.
 * - O controle não existe no build de produção.
 */

const SPEED_MARKERS = ['speed-control', 'Velocidade', 'data-speed', 'speed__btn'];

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
  const previousNodeEnv = process.env.NODE_ENV;
  process.env.NODE_ENV = 'production';
  try {
    const output = await build({
      logLevel: 'error',
      mode: 'production',
      build: { write: false, minify: false },
    });
    const result = Array.isArray(output) ? output[0] : output;
    const chunks: unknown[] = result === undefined ? [] : 'output' in result ? result.output : [];
    return chunks.filter(isScriptChunk);
  } finally {
    process.env.NODE_ENV = previousNodeEnv;
  }
}

function runInBatches(totalTicks: number, ticksPerBatch: number): SimEvent[] {
  const sim = createSimulation(createCombatConfig());
  const events: SimEvent[] = [];
  let done = 0;
  while (done < totalTicks) {
    const n = Math.min(ticksPerBatch, totalTicks - done);
    for (let i = 0; i < n; i += 1) {
      events.push(...sim.step());
    }
    done += n;
  }
  return events;
}

describe('velocidade de simulação em dev', () => {
  it('expõe apenas x1, x2 e x4', () => {
    expect(SPEED_OPTIONS).toEqual([1, 2, 4]);
  });

  it('mesma semente gera os mesmos eventos em qualquer velocidade', () => {
    const totalTicks = 500;
    const baseline = runInBatches(totalTicks, 1);
    for (const speed of SPEED_OPTIONS) {
      expect(runInBatches(totalTicks, speed)).toEqual(baseline);
    }
  });

  it('o markup do controle de velocidade existe no código-fonte do cliente', () => {
    const markup = speedControlMarkup();
    expect(markup).toContain('data-speed="1"');
    expect(markup).toContain('data-speed="2"');
    expect(markup).toContain('data-speed="4"');
  });

  it('build de produção não contém o controle de velocidade', async () => {
    const scripts = await buildProduction();
    expect(scripts.length).toBeGreaterThan(0);
    const bundle = scripts.map((chunk) => chunk.code).join('\n');
    for (const marker of SPEED_MARKERS) {
      expect(bundle, `o build de produção não deveria conter "${marker}"`).not.toContain(marker);
    }
  });
});
