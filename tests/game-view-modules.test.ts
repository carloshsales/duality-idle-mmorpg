import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

/**
 * Trava a divisão do cliente em módulos por responsabilidade (DIMO-11).
 *
 * - Nenhum arquivo do cliente passa de {@link MAX_CLIENT_FILE_LINES} linhas.
 * - A `game-view` ficou dividida em módulos: cada um com uma responsabilidade
 *   (cenário, combatentes, barras, números de dano, faixas, formas).
 * - `src/client/game-view.ts` continua sendo o ponto de entrada usado pelo
 *   `app.ts`, com a mesma API pública.
 */

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const CLIENT_DIR = join(ROOT, 'src', 'client');

/** Limite de linhas por arquivo do cliente. */
const MAX_CLIENT_FILE_LINES = 250;

/** Módulos que a `game-view` foi dividida em. */
const GAME_VIEW_MODULES = [
  'background.ts',
  'bars.ts',
  'banners.ts',
  'combatants.ts',
  'event-reactions.ts',
  'floaters.ts',
  'fx-config.ts',
  'rewards.ts',
  'shapes.ts',
  'stage.ts',
];

/** Lista recursiva dos arquivos `.ts` de um diretório. */
function listTypeScriptFiles(dir: string): string[] {
  const files: string[] = [];

  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...listTypeScriptFiles(full));
    } else if (entry.isFile() && entry.name.endsWith('.ts')) {
      files.push(full);
    }
  }

  return files;
}

/** Número de linhas de um arquivo. */
function countLines(path: string): number {
  return readFileSync(path, 'utf8').split('\n').length;
}

describe('divisão da game-view', () => {
  it('nenhum arquivo do cliente passa de ~250 linhas', () => {
    const oversized = listTypeScriptFiles(CLIENT_DIR)
      .map((file) => ({ file: relative(ROOT, file), lines: countLines(file) }))
      .filter((entry) => entry.lines > MAX_CLIENT_FILE_LINES)
      .map((entry) => `${entry.file} (${entry.lines} linhas)`);

    expect(oversized).toEqual([]);
  });

  it('a game-view foi dividida nos módulos esperados', () => {
    const dir = join(CLIENT_DIR, 'game-view');
    expect(statSync(dir).isDirectory()).toBe(true);

    const files = readdirSync(dir)
      .filter((name) => name.endsWith('.ts'))
      .sort();
    expect(files).toEqual([...GAME_VIEW_MODULES].sort());
  });

  it('game-view.ts continua sendo o ponto de entrada com a mesma API', () => {
    const source = readFileSync(join(CLIENT_DIR, 'game-view.ts'), 'utf8');

    expect(source).toContain('export function createGameView');
    expect(source).toContain('export interface GameView');
    expect(source).toContain('export interface GameViewOptions');
  });

  it('cada módulo de render expõe a sua responsabilidade', () => {
    const expectations: Array<[string, string]> = [
      ['background.ts', 'export function drawBackground'],
      ['combatants.ts', 'export function drawCombatant'],
      ['bars.ts', 'export function drawHpBar'],
      ['bars.ts', 'export function drawHeroHpBar'],
      ['bars.ts', 'export function drawLabel'],
      ['bars.ts', 'export function drawMobLabel'],
      ['floaters.ts', 'export function createFloaters'],
      ['banners.ts', 'export function createBanners'],
      ['event-reactions.ts', 'export function createEventReactions'],
      ['rewards.ts', 'export function createRewards'],
      ['rewards.ts', 'export function createRewardReactions'],
      ['shapes.ts', 'export function roundedRectPath'],
    ];

    for (const [file, marker] of expectations) {
      const source = readFileSync(join(CLIENT_DIR, 'game-view', file), 'utf8');
      expect(source, `${file} deveria conter "${marker}"`).toContain(marker);
    }
  });

  it('game-view.ts não desenha nada: delega aos módulos', () => {
    const source = readFileSync(join(CLIENT_DIR, 'game-view.ts'), 'utf8');

    // O orquestrador não deve repetir o desenho direto no canvas.
    expect(source).not.toContain('ctx.fillRect');
    expect(source).not.toContain('ctx.arc(');
    expect(source).not.toContain('ctx.fillText');
  });
});
