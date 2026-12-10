/**
 * Geometria e paleta do palco de combate.
 *
 * Este módulo só guarda constantes: nada aqui desenha ou calcula regra. Serve
 * como fonte única para o tamanho do palco, as posições dos combatentes e as
 * cores usadas pelo render.
 */

/** Resolução lógica usada para desenhar; o canvas é escalado para caber na tela. */
export const STAGE_WIDTH = 960;
/** Altura lógica do palco. */
export const STAGE_HEIGHT = 540;
/** Linha do chão, onde ficam as sombras dos combatentes. */
export const GROUND_Y = 440;

/** Retângulo do herói no palco. */
export const HERO_RECT = { x: 250, y: 290, width: 100, height: 150 } as const;
/** Retângulo do mob no palco. */
export const MOB_RECT = { x: 610, y: 310, width: 120, height: 130 } as const;

/** Cor do herói. */
export const HERO_COLOR = '#4f8cff';
/** Cor de cada tipo de mob; o valor de fallback fica em {@link mobColor}. */
export const MOB_COLORS: Readonly<Record<string, string>> = {
  slime: '#54d36a',
  goblin: '#e0a93f',
  orc: '#d05c4f',
};

/** Cor usada quando o tipo de mob não está no dicionário. */
export const DEFAULT_MOB_COLOR = '#9b8cff';
/** Cor dos rótulos de nome (herói e mob). */
export const LABEL_COLOR = '#cbd4f5';

/** Retângulo genérico usado pelo render. */
export interface Rect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** Estrela do céu, com posição e raio fixos. */
export interface Star {
  readonly x: number;
  readonly y: number;
  readonly radius: number;
}

/** Campo de estrelas do fundo, gerado uma única vez de forma determinística. */
export const STARS: readonly Star[] = Array.from({ length: 56 }, (_, index) => ({
  x: ((index * 137) % 953) + 4,
  y: ((index * 61) % 360) + 10,
  radius: index % 5 === 0 ? 1.8 : 1,
}));

/** Cor do mob pelo tipo, com fallback para mobs sem cor própria. */
export function mobColor(mobId: string): string {
  return MOB_COLORS[mobId] ?? DEFAULT_MOB_COLOR;
}
